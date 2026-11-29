import { Router } from "express";
import { query, withTransaction } from "../../db.js";
import { HttpError } from "../../middleware/errors.js";
import { validate } from "../../middleware/validate.js";
import { websiteSchema, rejectSchema } from "../../lib/schemas.js";
import { parseId, str } from "../../lib/http.js";
import { saveWebsite } from "../../lib/websiteQueries.js";

const router = Router();

// GET /api/admin/submissions?status=pending|approved|rejected
router.get("/", async (req, res) => {
  const status = str(req.query.status);
  const r = await query(
    `SELECT s.*, u.name AS submitted_by, u.email AS submitted_by_email
     FROM submissions s JOIN users u ON u.id = s.user_id
     WHERE ($1 = '' OR s.status = $1)
     ORDER BY (s.status = 'pending') DESC, s.created_at DESC`,
    [status]
  );
  res.json({ submissions: r.rows });
});

// POST /api/admin/submissions/:id/approve
// The website becomes visible in the public directory. The administrator may
// send corrected fields in the body; anything not sent is taken from the submission.
router.post("/:id/approve", validate(websiteSchema.partial()), async (req, res) => {
  const id = parseId(req.params.id);
  const websiteId = await withTransaction(async (c) => {
    const r = await c.query("SELECT * FROM submissions WHERE id = $1 FOR UPDATE", [id]);
    const sub = r.rows[0];
    if (!sub) throw new HttpError(404, "Submission not found");
    if (sub.status !== "pending") throw new HttpError(409, `This submission was already ${sub.status}.`);

    const stored = {
      name: sub.name, url: sub.url, description: sub.description, platform_type: sub.platform_type,
      sector: sub.sector, coverage: sub.coverage, geographic_coverage: sub.geographic_coverage,
      application_method: sub.application_method, registration_required: sub.registration_required,
      cv_upload_supported: sub.cv_upload_supported, organization_name: sub.organization_name,
      category_ids: sub.category_ids, is_active: true,
    };
    const data = websiteSchema.parse({ ...stored, ...req.body });
    const newId = await saveWebsite(c, data, req.user.id);

    await c.query(
      `UPDATE submissions SET status='approved', reviewed_by=$2, reviewed_at=now(), website_id=$3 WHERE id=$1`,
      [id, req.user.id, newId]
    );
    return newId;
  });
  res.json({ status: "approved", website_id: websiteId });
});

// POST /api/admin/submissions/:id/reject
router.post("/:id/reject", validate(rejectSchema), async (req, res) => {
  const id = parseId(req.params.id);
  const r = await query(
    `UPDATE submissions SET status='rejected', reviewed_by=$2, reviewed_at=now(), admin_notes=$3
     WHERE id=$1 AND status='pending' RETURNING id`,
    [id, req.user.id, req.body.admin_notes]
  );
  if (!r.rows[0]) {
    const exists = await query("SELECT status FROM submissions WHERE id = $1", [id]);
    if (!exists.rows[0]) throw new HttpError(404, "Submission not found");
    throw new HttpError(409, `This submission was already ${exists.rows[0].status}.`);
  }
  res.json({ status: "rejected" });
});

export default router;
