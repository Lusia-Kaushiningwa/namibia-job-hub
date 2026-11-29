import { Router } from "express";
import { query } from "../../db.js";
import { requireAdmin } from "../../middleware/auth.js";
import websites from "./websites.js";
import submissions from "./submissions.js";
import categories from "./categories.js";
import vacancies from "./vacancies.js";
import users from "./users.js";
import messages from "./messages.js";

const router = Router();

// Every route under /api/admin requires a logged-in administrator.
router.use(requireAdmin);

router.get("/stats", async (req, res) => {
  const r = await query(`
    SELECT
      (SELECT COUNT(*)::int FROM websites)                                  AS websites,
      (SELECT COUNT(*)::int FROM websites WHERE is_active)                  AS active_websites,
      (SELECT COUNT(*)::int FROM websites WHERE link_status = 'broken')     AS broken_links,
      (SELECT COUNT(*)::int FROM submissions WHERE status = 'pending')      AS pending_submissions,
      (SELECT COUNT(*)::int FROM users)                                     AS users,
      (SELECT COUNT(*)::int FROM vacancies WHERE is_active)                 AS vacancies,
      (SELECT COUNT(*)::int FROM contact_messages WHERE NOT is_read)        AS unread_messages,
      (SELECT COUNT(*)::int FROM categories)                                AS categories`);
  res.json({ stats: r.rows[0] });
});

router.use("/websites", websites);
router.use("/submissions", submissions);
router.use("/categories", categories);
router.use("/", vacancies); // /vacancies and /websites/:id/source|sync
router.use("/users", users);
router.use("/messages", messages);

export default router;
