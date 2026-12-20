import crypto from "node:crypto";
import { Router } from "express";
import { runChecks } from "../checker.js";
import { wrap } from "../utils/helpers.js";

const router = Router();
const same = (a, b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

// Called by an outside scheduler. Needs: Authorization: Bearer <CRON_SECRET>
router.post("/check", wrap(async (req, res) => {
  const key = process.env.CRON_SECRET || "";
  if (key.length < 24 || !same(req.get("authorization") || "", `Bearer ${key}`)) return res.status(401).json({ error: "Not allowed." });
  res.json(await runChecks());
}));
export default router;
