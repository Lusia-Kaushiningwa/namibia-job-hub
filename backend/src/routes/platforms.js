import { Router } from "express";
import multer from "multer";
import { query } from "../db.js";
import { optionalAuth, requireRole } from "../middleware/auth.js";
import { uploadLogo } from "../utils/cloudinary.js";
import { wrap, clean, isHttpsUrl, HttpError } from "../utils/helpers.js";

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) =>
    ["image/png", "image/jpeg", "image/webp"].includes(file.mimetype)
      ? cb(null, true)
      : cb(new HttpError(400, "Logo must be a PNG, JPG or WebP image.")),
});

// Shared SELECT: rating summary + "new vacancies" badge for the current viewer.
// Badge = vacancies posted since the viewer last opened the platform (max 7 days back).
const PLATFORM_SELECT = `
  SELECT p.id, p.owner_id, p.name, p.url, p.description, p.coverage, p.tags, p.logo_url, p.status,
         p.rejection_reason, p.last_verified_at, p.created_at, c.id AS category_id, c.name AS category, c.hub,
         COALESCE(r.avg, 0)::float AS avg_rating, COALESCE(r.cnt, 0)::int AS review_count,
         (SELECT COUNT(*) FROM vacancies v
           WHERE v.platform_id = p.id
             AND v.created_at > GREATEST(COALESCE(vv.last_seen_at, 'epoch'::timestamptz), now() - interval '7 days'))::int
           AS new_vacancies,
         (SELECT COALESCE(json_agg(v.created_at ORDER BY v.created_at DESC), '[]'::json) FROM vacancies v
           WHERE v.platform_id = p.id AND v.created_at > now() - interval '30 days') AS post_times
  FROM platforms p
  JOIN categories c ON c.id = p.category_id
  LEFT JOIN (SELECT platform_id, AVG(rating) AS avg, COUNT(*) AS cnt FROM reviews GROUP BY platform_id) r
         ON r.platform_id = p.id
  LEFT JOIN vacancy_views vv ON vv.platform_id = p.id AND vv.user_id = $1::int`;

router.get("/", optionalAuth, wrap(async (req, res) => {
  const category = Number(req.query.category) || null;
  const q = clean(req.query.q, 80) || null;
  const hub = req.query.hub === "tenders" ? "tenders" : "jobs";
  const { rows } = await query(
    `${PLATFORM_SELECT}
     WHERE p.status = 'approved' AND c.hub = $4
       AND ($2::int IS NULL OR p.category_id = $2::int)
       AND ($3::text IS NULL OR p.name ILIKE '%' || $3 || '%' OR p.description ILIKE '%' || $3 || '%')
     ORDER BY p.name`,
    [req.user?.id ?? null, category, q, hub]
  );
  res.json(rows);
}));

router.get("/mine", ...requireRole("platform_owner"), wrap(async (req, res) => {
  const { rows } = await query(`${PLATFORM_SELECT} WHERE p.owner_id = $1::int ORDER BY p.created_at DESC`, [req.user.id]);
  res.json(rows);
}));

router.get("/:id", optionalAuth, wrap(async (req, res) => {
  const { rows } = await query(`${PLATFORM_SELECT} WHERE p.id = $2::int`, [req.user?.id ?? null, req.params.id]);
  const p = rows[0];
  if (!p || (p.status !== "approved" && p.owner_id !== req.user?.id)) throw new HttpError(404, "Platform not found.");

  const vacancies = await query(
    "SELECT id, title, url, created_at FROM vacancies WHERE platform_id = $1 ORDER BY created_at DESC LIMIT 10",
    [p.id]
  );
  // Opening the platform clears its badge for this viewer.
  if (req.user) {
    await query(
      `INSERT INTO vacancy_views (user_id, platform_id) VALUES ($1,$2)
       ON CONFLICT (user_id, platform_id) DO UPDATE SET last_seen_at = now()`,
      [req.user.id, p.id]
    );
  }
  res.json({ ...p, vacancies: vacancies.rows });
}));

// Owners submit for approval; admins publish immediately.
router.post("/", ...requireRole("platform_owner", "admin"), upload.single("logo"), wrap(async (req, res) => {
  const name = clean(req.body.name, 100);
  const url = clean(req.body.url, 300);
  const description = clean(req.body.description, 500);
  const coverage = clean(req.body.coverage, 80) || "Nationwide";
  const categoryId = Number(req.body.categoryId);
  // Up to 5 short topic tags, entered as a comma-separated list.
  const tags = clean(req.body.tags, 200).split(",").map((t) => t.trim().slice(0, 24)).filter(Boolean).slice(0, 5);

  if (!name || !description) throw new HttpError(400, "Name and description are required.");
  if (!isHttpsUrl(url)) throw new HttpError(400, "Enter a full website address starting with https://");
  const cat = await query("SELECT 1 FROM categories WHERE id = $1", [categoryId]);
  if (!cat.rowCount) throw new HttpError(400, "Choose a category.");
  const dup = await query("SELECT 1 FROM platforms WHERE lower(url) = lower($1) AND status <> 'rejected'", [url]);
  if (dup.rowCount) throw new HttpError(409, "This website is already listed or awaiting approval.");

  const logo = req.file ? await uploadLogo(req.file.buffer) : null;
  const isAdmin = req.user.role === "admin";
  const { rows } = await query(
    `INSERT INTO platforms (owner_id, category_id, name, url, description, coverage, logo_url, logo_public_id,
                            status, approved_by, approved_at, last_verified_at, tags)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$11,$12) RETURNING id, status`,
    [req.user.id, categoryId, name, url, description, coverage, logo?.url ?? null, logo?.publicId ?? null,
     isAdmin ? "approved" : "pending", isAdmin ? req.user.id : null, isAdmin ? new Date() : null, tags]
  );
  res.status(201).json(rows[0]);
}));

// Owner posts a vacancy update: this is what triggers the "new" badge for visitors.
router.post("/:id/vacancies", ...requireRole("platform_owner", "admin"), wrap(async (req, res) => {
  const title = clean(req.body.title, 140);
  const url = clean(req.body.url, 300);
  if (!title) throw new HttpError(400, "Enter the vacancy title.");
  if (url && !isHttpsUrl(url)) throw new HttpError(400, "The vacancy link must start with https://");
  const own = req.user.role === "admin"
    ? await query("SELECT 1 FROM platforms WHERE id = $1 AND status = 'approved'", [req.params.id])
    : await query("SELECT 1 FROM platforms WHERE id = $1 AND owner_id = $2 AND status = 'approved'", [req.params.id, req.user.id]);
  if (!own.rowCount) throw new HttpError(403, "You can only post to your own approved platforms.");
  const { rows } = await query(
    "INSERT INTO vacancies (platform_id, title, url) VALUES ($1,$2,$3) RETURNING id, title, url, created_at",
    [req.params.id, title, url || null]
  );
  res.status(201).json(rows[0]);
}));

// ----- Reviews -----
router.get("/:id/reviews", wrap(async (req, res) => {
  const { rows } = await query(
    `SELECT r.id, r.rating, r.comment, r.owner_reply, r.replied_at, r.created_at, r.user_id, u.name AS user_name
     FROM reviews r JOIN users u ON u.id = r.user_id
     WHERE r.platform_id = $1 ORDER BY r.created_at DESC`,
    [req.params.id]
  );
  res.json(rows);
}));

// Only logged-in job seekers can review; one review per platform (re-posting updates it).
router.post("/:id/reviews", ...requireRole("job_seeker"), wrap(async (req, res) => {
  const rating = Number(req.body.rating);
  const comment = clean(req.body.comment, 600);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new HttpError(400, "Choose a rating from 1 to 5.");
  if (!comment) throw new HttpError(400, "Write a short review.");
  const ok = await query("SELECT 1 FROM platforms WHERE id = $1 AND status = 'approved'", [req.params.id]);
  if (!ok.rowCount) throw new HttpError(404, "Platform not found.");
  const { rows } = await query(
    `INSERT INTO reviews (platform_id, user_id, rating, comment) VALUES ($1,$2,$3,$4)
     ON CONFLICT (platform_id, user_id) DO UPDATE SET rating = EXCLUDED.rating, comment = EXCLUDED.comment
     RETURNING id`,
    [req.params.id, req.user.id, rating, comment]
  );
  res.status(201).json(rows[0]);
}));

export default router;
