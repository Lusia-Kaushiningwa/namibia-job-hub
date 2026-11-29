import { Router } from "express";
import { query } from "../db.js";
import { HttpError } from "../middleware/errors.js";
import { authenticate } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { submissionSchema } from "../lib/schemas.js";
import { urlKey } from "../lib/urlUtils.js";

const router = Router();
router.use(authenticate); // only registered users can submit

// POST /api/submissions
// 1. user submits  2. input is validated  3. saved with status "pending"
// (an administrator then approves or rejects it)
router.post("/", validate(submissionSchema), async (req, res) => {
  const s = req.body;
  const key = urlKey(s.url);

  const listed = await query("SELECT 1 FROM websites WHERE url_key = $1", [key]);
  if (listed.rows[0]) throw new HttpError(409, "This website is already listed in the directory.");
  const pending = await query("SELECT 1 FROM submissions WHERE url_key = $1 AND status = 'pending'", [key]);
  if (pending.rows[0]) throw new HttpError(409, "This website has already been submitted and is awaiting review.");

  const r = await query(
    `INSERT INTO submissions
       (user_id, name, url, url_key, description, platform_type, sector, coverage, geographic_coverage,
        application_method, registration_required, cv_upload_supported, organization_name, category_ids, notes)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
     RETURNING id, name, url, status, created_at`,
    [
      req.user.id, s.name, s.url, key, s.description, s.platform_type, s.sector, s.coverage,
      s.geographic_coverage, s.application_method, s.registration_required, s.cv_upload_supported,
      s.organization_name, s.category_ids, s.notes,
    ]
  );
  res.status(201).json({ submission: r.rows[0] });
});

// GET /api/submissions/mine – the user's submission history and status
router.get("/mine", async (req, res) => {
  const r = await query(
    `SELECT id, name, url, platform_type, status, admin_notes, created_at, reviewed_at, website_id
     FROM submissions WHERE user_id = $1 ORDER BY created_at DESC`,
    [req.user.id]
  );
  res.json({ submissions: r.rows });
});

export default router;
