import { Router } from "express";
import { query } from "../db.js";
import { requireRole } from "../middleware/auth.js";
import { deleteLogo } from "../utils/cloudinary.js";
import { wrap, clean, HttpError } from "../utils/helpers.js";

const router = Router();
router.use(...requireRole("admin"));

router.get("/platforms", wrap(async (req, res) => {
  const status = ["pending", "approved", "rejected"].includes(req.query.status) ? req.query.status : "pending";
  const { rows } = await query(
    `SELECT p.id, p.name, p.url, p.description, p.coverage, p.logo_url, p.status, p.created_at,
            c.name AS category, c.hub, u.name AS owner_name, u.email AS owner_email
     FROM platforms p JOIN categories c ON c.id = p.category_id LEFT JOIN users u ON u.id = p.owner_id
     WHERE p.status = $1 ORDER BY p.created_at DESC`,
    [status]
  );
  res.json(rows);
}));

router.put("/platforms/:id/approve", wrap(async (req, res) => {
  const { rowCount } = await query(
    `UPDATE platforms SET status = 'approved', approved_by = $1, approved_at = now(),
            last_verified_at = now(), rejection_reason = NULL WHERE id = $2`,
    [req.user.id, req.params.id]
  );
  if (!rowCount) throw new HttpError(404, "Platform not found.");
  res.json({ ok: true });
}));

router.put("/platforms/:id/reject", wrap(async (req, res) => {
  const reason = clean(req.body.reason, 300) || null;
  const { rowCount } = await query("UPDATE platforms SET status = 'rejected', rejection_reason = $1 WHERE id = $2", [reason, req.params.id]);
  if (!rowCount) throw new HttpError(404, "Platform not found.");
  res.json({ ok: true });
}));

router.delete("/platforms/:id", wrap(async (req, res) => {
  const { rows } = await query("DELETE FROM platforms WHERE id = $1 RETURNING logo_public_id", [req.params.id]);
  if (!rows[0]) throw new HttpError(404, "Platform not found.");
  await deleteLogo(rows[0].logo_public_id);
  res.json({ ok: true });
}));

export default router;
