import { Router } from "express";
import bcrypt from "bcryptjs";
import rateLimit from "express-rate-limit";
import { query } from "../db.js";
import { config } from "../config.js";
import { HttpError } from "../middleware/errors.js";
import { authenticate, signToken } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { registerSchema, loginSchema } from "../lib/schemas.js";

const router = Router();

// Slow down password guessing.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => config.nodeEnv === "test",
  message: { error: "Too many attempts. Please try again in a few minutes." },
});

const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role, created_at: u.created_at });

// A valid-looking hash used so "unknown email" takes as long as "wrong password".
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 12);

// Anyone can register, but ONLY as a normal user. Admin accounts are created
// with `npm run create-admin` (see README).
router.post("/register", authLimiter, validate(registerSchema), async (req, res) => {
  const { name, email, password } = req.body;
  const exists = await query("SELECT 1 FROM users WHERE lower(email) = $1", [email]);
  if (exists.rows[0]) throw new HttpError(409, "An account with this email already exists.");

  const hash = await bcrypt.hash(password, 12);
  const r = await query(
    `INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, 'user')
     RETURNING id, name, email, role, created_at`,
    [name, email, hash]
  );
  const user = r.rows[0];
  res.status(201).json({ token: signToken(user), user: publicUser(user) });
});

router.post("/login", authLimiter, validate(loginSchema), async (req, res) => {
  const { email, password } = req.body;
  const r = await query("SELECT * FROM users WHERE lower(email) = $1", [email]);
  const user = r.rows[0];
  const ok = await bcrypt.compare(password, user ? user.password_hash : DUMMY_HASH);
  if (!user || !ok) throw new HttpError(401, "Incorrect email or password.");
  if (!user.is_active) throw new HttpError(403, "This account has been deactivated.");
  res.json({ token: signToken(user), user: publicUser(user) });
});

router.get("/me", authenticate, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

export default router;
