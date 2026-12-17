import { Router } from "express";
import { query } from "../db.js";
import { requireRole } from "../middleware/auth.js";
import { wrap, clean, HttpError } from "../utils/helpers.js";

const router = Router();

// A platform owner replies to a review of their own platform.
router.put("/:id/reply", ...requireRole("platform_owner"), wrap(async (req, res) => {
  const reply = clean(req.body.reply, 500);
  if (!reply) throw new HttpError(400, "Write a reply.");
  const { rowCount } = await query(
    `UPDATE reviews r SET owner_reply = $1, replied_at = now()
     FROM platforms p WHERE r.id = $2 AND p.id = r.platform_id AND p.owner_id = $3`,
    [reply, req.params.id, req.user.id]
  );
  if (!rowCount) throw new HttpError(403, "You can only reply to reviews of your own platforms.");
  res.json({ ok: true });
}));

export default router;
