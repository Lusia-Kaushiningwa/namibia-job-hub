import { Router } from "express";
import { query, withTransaction } from "../../db.js";
import { HttpError } from "../../middleware/errors.js";
import { validate } from "../../middleware/validate.js";
import { websiteSchema } from "../../lib/schemas.js";
import { parseId } from "../../lib/http.js";
import { WEBSITE_COLUMNS, saveWebsite, getWebsiteById } from "../../lib/websiteQueries.js";
import { verifyWebsite } from "../../lib/verify.js";

const router = Router();

// GET /api/admin/websites – ALL listings, including hidden ones
router.get("/", async (req, res) => {
  const r = await query(
    `SELECT ${WEBSITE_COLUMNS}
     FROM websites w LEFT JOIN organizations o ON o.id = w.organization_id
     ORDER BY w.id`
  );
  res.json({ websites: r.rows });
});

router.post("/", validate(websiteSchema), async (req, res) => {
  const id = await withTransaction((c) => saveWebsite(c, req.body, req.user.id));
  res.status(201).json({ website: await getWebsiteById(id) });
});

router.put("/:id", validate(websiteSchema), async (req, res) => {
  const id = parseId(req.params.id);
  await withTransaction((c) => saveWebsite(c, req.body, req.user.id, id));
  res.json({ website: await getWebsiteById(id) });
});

router.delete("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  const r = await query("DELETE FROM websites WHERE id = $1", [id]);
  if (!r.rowCount) throw new HttpError(404, "Website not found");
  res.status(204).end();
});

// POST /api/admin/websites/verify-all – check every active listing, a few at a time
router.post("/verify-all", async (req, res) => {
  const r = await query("SELECT id, name, url FROM websites WHERE is_active ORDER BY id");
  const results = [];
  const queue = [...r.rows];
  const worker = async () => {
    while (queue.length) {
      const site = queue.shift();
      results.push(await verifyWebsite(site, req.user.id));
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  res.json({
    checked: results.length,
    ok: results.filter((x) => x.ok).length,
    broken: results.filter((x) => !x.ok).length,
    results,
  });
});

// POST /api/admin/websites/:id/verify – check one listing
router.post("/:id/verify", async (req, res) => {
  const id = parseId(req.params.id);
  const r = await query("SELECT id, name, url FROM websites WHERE id = $1", [id]);
  if (!r.rows[0]) throw new HttpError(404, "Website not found");
  res.json({ result: await verifyWebsite(r.rows[0], req.user.id) });
});

// GET /api/admin/websites/:id/logs – verification history
router.get("/:id/logs", async (req, res) => {
  const id = parseId(req.params.id);
  const r = await query(
    `SELECT l.id, l.status_code, l.ok, l.response_ms, l.message, l.checked_at, u.name AS checked_by
     FROM verification_logs l LEFT JOIN users u ON u.id = l.checked_by
     WHERE l.website_id = $1 ORDER BY l.checked_at DESC LIMIT 20`,
    [id]
  );
  res.json({ logs: r.rows });
});

export default router;
