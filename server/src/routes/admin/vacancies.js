import { Router } from "express";
import { query } from "../../db.js";
import { HttpError } from "../../middleware/errors.js";
import { validate } from "../../middleware/validate.js";
import { vacancySchema, vacancyUpdateSchema, sourceSchema } from "../../lib/schemas.js";
import { parseId } from "../../lib/http.js";
import { syncWebsiteSource } from "../../lib/vacancySync.js";

const router = Router(); // mounted at /api/admin

// ---------------- vacancies ----------------
router.get("/vacancies", async (req, res) => {
  const websiteId = req.query.website_id ? parseId(req.query.website_id) : null;
  const r = await query(
    `SELECT v.*, w.name AS website_name
     FROM vacancies v JOIN websites w ON w.id = v.website_id
     WHERE ($1::int IS NULL OR v.website_id = $1)
     ORDER BY v.detected_at DESC, v.id DESC LIMIT 200`,
    [websiteId]
  );
  res.json({ vacancies: r.rows });
});

// Adding a vacancy by hand: it is stamped with the current time, so it counts
// as NEW for every user who has not opened that website since.
router.post("/vacancies", validate(vacancySchema), async (req, res) => {
  const v = req.body;
  const site = await query("SELECT 1 FROM websites WHERE id = $1", [v.website_id]);
  if (!site.rows[0]) throw new HttpError(400, "Website not found");
  const r = await query(
    `INSERT INTO vacancies (website_id, title, url, posted_at, expires_at, is_active, source, created_by)
     VALUES ($1,$2,$3,$4,$5,$6,'manual',$7) RETURNING *`,
    [v.website_id, v.title, v.url, v.posted_at, v.expires_at, v.is_active, req.user.id]
  );
  res.status(201).json({ vacancy: r.rows[0] });
});

router.patch("/vacancies/:id", validate(vacancyUpdateSchema), async (req, res) => {
  const id = parseId(req.params.id);
  const allowed = ["title", "url", "posted_at", "expires_at", "is_active"];
  const sets = [];
  const params = [id];
  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      params.push(req.body[key]);
      sets.push(`${key} = $${params.length}`);
    }
  }
  if (!sets.length) throw new HttpError(400, "Nothing to update");
  const r = await query(`UPDATE vacancies SET ${sets.join(", ")} WHERE id = $1 RETURNING *`, params);
  if (!r.rows[0]) throw new HttpError(404, "Vacancy not found");
  res.json({ vacancy: r.rows[0] });
});

router.delete("/vacancies/:id", async (req, res) => {
  const r = await query("DELETE FROM vacancies WHERE id = $1", [parseId(req.params.id)]);
  if (!r.rowCount) throw new HttpError(404, "Vacancy not found");
  res.status(204).end();
});

// ---------------- vacancy sources ----------------
router.get("/websites/:id/source", async (req, res) => {
  const id = parseId(req.params.id);
  const r = await query("SELECT * FROM vacancy_sources WHERE website_id = $1", [id]);
  res.json({ source: r.rows[0] || { website_id: id, method: "manual", source_url: null, is_active: true } });
});

router.put("/websites/:id/source", validate(sourceSchema), async (req, res) => {
  const id = parseId(req.params.id);
  const { method, source_url, is_active } = req.body;
  const site = await query("SELECT 1 FROM websites WHERE id = $1", [id]);
  if (!site.rows[0]) throw new HttpError(404, "Website not found");
  const r = await query(
    `INSERT INTO vacancy_sources (website_id, method, source_url, is_active)
     VALUES ($1,$2,$3,$4)
     ON CONFLICT (website_id) DO UPDATE SET method=$2, source_url=$3, is_active=$4
     RETURNING *`,
    [id, method, method === "manual" ? null : source_url, is_active]
  );
  res.json({ source: r.rows[0] });
});

// Pull vacancies from the configured RSS/API source right now.
router.post("/websites/:id/sync", async (req, res) => {
  const result = await syncWebsiteSource(parseId(req.params.id));
  res.json(result);
});

export default router;
