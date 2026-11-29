import { Router } from "express";
import { query } from "../../db.js";
import { HttpError } from "../../middleware/errors.js";
import { validate } from "../../middleware/validate.js";
import { categorySchema } from "../../lib/schemas.js";
import { parseId } from "../../lib/http.js";
import { slugify } from "../../lib/urlUtils.js";

const router = Router();

router.post("/", validate(categorySchema), async (req, res) => {
  const { name, description, is_general } = req.body;
  const r = await query(
    `INSERT INTO categories (name, slug, description, is_general) VALUES ($1,$2,$3,$4) RETURNING *`,
    [name, slugify(name), description, is_general]
  );
  res.status(201).json({ category: r.rows[0] });
});

router.put("/:id", validate(categorySchema), async (req, res) => {
  const id = parseId(req.params.id);
  const { name, description, is_general } = req.body;
  const r = await query(
    `UPDATE categories SET name=$2, slug=$3, description=$4, is_general=$5 WHERE id=$1 RETURNING *`,
    [id, name, slugify(name), description, is_general]
  );
  if (!r.rows[0]) throw new HttpError(404, "Category not found");
  res.json({ category: r.rows[0] });
});

router.delete("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  const r = await query("DELETE FROM categories WHERE id = $1", [id]);
  if (!r.rowCount) throw new HttpError(404, "Category not found");
  res.status(204).end();
});

export default router;
