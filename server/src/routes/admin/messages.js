import { Router } from "express";
import { query } from "../../db.js";
import { HttpError } from "../../middleware/errors.js";
import { parseId } from "../../lib/http.js";

const router = Router();

router.get("/", async (req, res) => {
  const r = await query("SELECT * FROM contact_messages ORDER BY created_at DESC LIMIT 200");
  res.json({ messages: r.rows });
});

router.patch("/:id/read", async (req, res) => {
  const r = await query("UPDATE contact_messages SET is_read = TRUE WHERE id = $1 RETURNING *", [
    parseId(req.params.id),
  ]);
  if (!r.rows[0]) throw new HttpError(404, "Message not found");
  res.json({ message: r.rows[0] });
});

export default router;
