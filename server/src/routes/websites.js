import { Router } from "express";
import { query } from "../db.js";
import { HttpError } from "../middleware/errors.js";
import { optionalAuth } from "../middleware/auth.js";
import { parseId, str } from "../lib/http.js";
import { WEBSITE_COLUMNS, trackingSql } from "../lib/websiteQueries.js";

const router = Router();

// GET /api/websites?q=&type=&category=&sector=&coverage=&sort=
// Public. When a valid token is sent, each website also carries that user's
// personal `new_vacancies` count and `last_visited_at`.
router.get("/", optionalAuth, async (req, res) => {
  const params = [];
  const add = (v) => {
    params.push(v);
    return `$${params.length}`;
  };
  const where = ["w.is_active"];

  const q = str(req.query.q);
  if (q) {
    const p = add(`%${q.replace(/[\\%_]/g, "\\$&")}%`);
    where.push(`(w.name ILIKE ${p} OR w.url ILIKE ${p} OR w.description ILIKE ${p} OR o.name ILIKE ${p})`);
  }
  const type = str(req.query.type);
  if (type) where.push(`w.platform_type = ${add(type)}`);
  const sector = str(req.query.sector);
  if (sector) where.push(`w.sector = ${add(sector)}`);
  const coverage = str(req.query.coverage);
  if (coverage) where.push(`w.coverage = ${add(coverage)}`);
  const category = str(req.query.category);
  if (category) {
    where.push(`EXISTS (SELECT 1 FROM website_categories wc JOIN categories c ON c.id = wc.category_id
                        WHERE wc.website_id = w.id AND c.slug = ${add(category)})`);
  }

  let select = "";
  let join = "";
  if (req.user) {
    params.push(req.user.id, req.user.created_at);
    const t = trackingSql(params.length - 1, params.length);
    select = t.select;
    join = t.join;
  }

  const sort = str(req.query.sort);
  const orderBy = sort === "az" ? "lower(w.name) ASC" : sort === "za" ? "lower(w.name) DESC" : "w.id ASC";

  const r = await query(
    `SELECT ${WEBSITE_COLUMNS} ${select}
     FROM websites w
     LEFT JOIN organizations o ON o.id = w.organization_id
     ${join}
     WHERE ${where.join(" AND ")}
     ORDER BY ${orderBy}`,
    params
  );
  res.json({ websites: r.rows });
});

// GET /api/websites/facets – counts used by the filter sidebar
router.get("/facets", async (req, res) => {
  const r = await query(
    "SELECT platform_type, COUNT(*)::int AS count FROM websites WHERE is_active GROUP BY platform_type"
  );
  const types = Object.fromEntries(r.rows.map((x) => [x.platform_type, x.count]));
  const total = r.rows.reduce((sum, x) => sum + x.count, 0);
  res.json({ total, types });
});

// GET /api/websites/:id – details plus the latest vacancies
router.get("/:id", optionalAuth, async (req, res) => {
  const id = parseId(req.params.id);
  const params = [id];
  let select = "";
  let join = "";
  if (req.user) {
    params.push(req.user.id, req.user.created_at);
    const t = trackingSql(2, 3);
    select = t.select;
    join = t.join;
  }
  const r = await query(
    `SELECT ${WEBSITE_COLUMNS} ${select}
     FROM websites w
     LEFT JOIN organizations o ON o.id = w.organization_id
     ${join}
     WHERE w.id = $1 AND w.is_active`,
    params
  );
  const website = r.rows[0];
  if (!website) throw new HttpError(404, "Website not found");

  const vacancies = await query(
    `SELECT id, title, url, posted_at, detected_at
     FROM vacancies
     WHERE website_id = $1 AND is_active AND (expires_at IS NULL OR expires_at > now())
     ORDER BY detected_at DESC, id DESC LIMIT 10`,
    [id]
  );
  res.json({ website, vacancies: vacancies.rows });
});

export default router;
