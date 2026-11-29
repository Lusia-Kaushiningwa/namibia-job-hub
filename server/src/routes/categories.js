import { Router } from "express";
import { query } from "../db.js";

const router = Router();

// GET /api/categories – public list with how many active websites each has
router.get("/", async (req, res) => {
  const r = await query(
    `SELECT c.id, c.name, c.slug, c.description, c.is_general,
            COUNT(w.id)::int AS website_count
     FROM categories c
     LEFT JOIN website_categories wc ON wc.category_id = c.id
     LEFT JOIN websites w ON w.id = wc.website_id AND w.is_active
     GROUP BY c.id
     ORDER BY c.is_general, c.name`
  );
  res.json({ categories: r.rows });
});

export default router;
