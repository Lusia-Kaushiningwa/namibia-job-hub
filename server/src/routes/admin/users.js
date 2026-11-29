import { Router } from "express";
import { query } from "../../db.js";
import { HttpError } from "../../middleware/errors.js";
import { validate } from "../../middleware/validate.js";
import { userUpdateSchema } from "../../lib/schemas.js";
import { parseId } from "../../lib/http.js";

const router = Router();

router.get("/", async (req, res) => {
  const r = await query(
    `SELECT u.id, u.name, u.email, u.role, u.is_active, u.created_at,
            (SELECT COUNT(*)::int FROM submissions s WHERE s.user_id = u.id) AS submissions
     FROM users u ORDER BY u.created_at DESC`
  );
  res.json({ users: r.rows });
});

// PATCH /api/admin/users/:id  { role?, is_active? }
router.patch("/:id", validate(userUpdateSchema), async (req, res) => {
  const id = parseId(req.params.id);
  if (id === req.user.id) {
    throw new HttpError(400, "You cannot change your own role or deactivate your own account.");
  }
  const { role, is_active } = req.body;
  const r = await query(
    `UPDATE users SET role = COALESCE($2, role), is_active = COALESCE($3, is_active)
     WHERE id = $1 RETURNING id, name, email, role, is_active, created_at`,
    [id, role ?? null, is_active ?? null]
  );
  if (!r.rows[0]) throw new HttpError(404, "User not found");
  res.json({ user: r.rows[0] });
});

export default router;
