import { Router } from "express";
import { query } from "../db.js";
import { HttpError } from "../middleware/errors.js";
import { authenticate } from "../middleware/auth.js";
import { parseId } from "../lib/http.js";
import { WEBSITE_COLUMNS, trackingSql } from "../lib/websiteQueries.js";

const router = Router();
router.use(authenticate); // personalised tracking needs an account

// GET /api/tracking – every active website with this user's NEW count
router.get("/", async (req, res) => {
  const t = trackingSql(1, 2);
  const r = await query(
    `SELECT ${WEBSITE_COLUMNS} ${t.select}
     FROM websites w
     LEFT JOIN organizations o ON o.id = w.organization_id
     ${t.join}
     WHERE w.is_active
     ORDER BY new_vacancies DESC, lower(w.name)`,
    [req.user.id, req.user.created_at]
  );
  const totalNew = r.rows.reduce((sum, w) => sum + w.new_vacancies, 0);
  res.json({ websites: r.rows, total_new: totalNew });
});

// POST /api/tracking/visit/:websiteId
// Called when the user opens a recruitment website through the portal.
// Each (user, website) pair has ONE row, which is updated independently.
// Because it lives in the database, it follows the user across devices.
router.post("/visit/:websiteId", async (req, res) => {
  const websiteId = parseId(req.params.websiteId);
  const site = await query("SELECT url FROM websites WHERE id = $1 AND is_active", [websiteId]);
  if (!site.rows[0]) throw new HttpError(404, "Website not found");

  const r = await query(
    `INSERT INTO user_website_visits (user_id, website_id, last_visited_at)
     VALUES ($1, $2, now())
     ON CONFLICT (user_id, website_id) DO UPDATE SET last_visited_at = now()
     RETURNING last_visited_at`,
    [req.user.id, websiteId]
  );
  res.json({ website_id: websiteId, last_visited_at: r.rows[0].last_visited_at, url: site.rows[0].url });
});

export default router;
