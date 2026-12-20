import { Router } from "express";
import { query } from "../db.js";
import { wrap } from "../utils/helpers.js";

const router = Router();

// Categories with the number of APPROVED platforms in each.
router.get("/", wrap(async (_req, res) => {
  const { rows } = await query(
    `SELECT c.id, c.name, c.hub, COUNT(p.id) FILTER (WHERE p.status = 'approved')::int AS count
     FROM categories c LEFT JOIN platforms p ON p.category_id = c.id
     GROUP BY c.id ORDER BY c.id`
  );
  res.json(rows);
}));

export default router;
