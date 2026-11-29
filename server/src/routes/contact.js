import { Router } from "express";
import rateLimit from "express-rate-limit";
import { query } from "../db.js";
import { config } from "../config.js";
import { validate } from "../middleware/validate.js";
import { contactSchema } from "../lib/schemas.js";

const router = Router();

const limiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => config.nodeEnv === "test",
  message: { error: "Too many messages. Please try again later." },
});

router.post("/", limiter, validate(contactSchema), async (req, res) => {
  const { name, email, message } = req.body;
  await query("INSERT INTO contact_messages (name, email, message) VALUES ($1,$2,$3)", [name, email, message]);
  res.status(201).json({ ok: true });
});

export default router;
