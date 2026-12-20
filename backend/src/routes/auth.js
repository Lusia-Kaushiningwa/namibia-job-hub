import { Router } from "express";
import bcrypt from "bcrypt";
import { OAuth2Client } from "google-auth-library";
import { query } from "../db.js";
import { signToken, requireAuth } from "../middleware/auth.js";
import { wrap, clean, HttpError } from "../utils/helpers.js";

const router = Router();
const googleClient = new OAuth2Client();
const PUBLIC_ROLES = ["job_seeker", "platform_owner"]; // admin accounts are never created through the API
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post("/register", wrap(async (req, res) => {
  const name = clean(req.body.name, 80);
  const email = clean(req.body.email, 160).toLowerCase();
  const password = String(req.body.password ?? "");
  const role = req.body.role;

  if (!name) throw new HttpError(400, "Enter your display name.");
  if (!EMAIL.test(email)) throw new HttpError(400, "Enter a valid email address.");
  if (password.length < 8 || password.length > 72) throw new HttpError(400, "Password must be 8–72 characters.");
  if (password !== String(req.body.confirmPassword ?? "")) throw new HttpError(400, "Passwords don’t match.");
  if (!PUBLIC_ROLES.includes(role)) throw new HttpError(400, "Choose job seeker or platform owner.");

  const exists = await query("SELECT 1 FROM users WHERE lower(email) = $1", [email]);
  if (exists.rowCount) throw new HttpError(409, "An account with this email already exists.");

  const hash = await bcrypt.hash(password, 12);
  const { rows } = await query(
    "INSERT INTO users (name, email, password_hash, role) VALUES ($1,$2,$3,$4) RETURNING id, name, email, role",
    [name, email, hash, role]
  );
  res.status(201).json({ token: signToken(rows[0]), user: rows[0] });
}));

router.post("/login", wrap(async (req, res) => {
  const email = clean(req.body.email, 160).toLowerCase();
  const { rows } = await query("SELECT * FROM users WHERE lower(email) = $1", [email]);
  const user = rows[0];
  const ok = user && user.password_hash && (await bcrypt.compare(String(req.body.password ?? ""), user.password_hash));
  if (!ok) throw new HttpError(401, "Incorrect email or password.");
  const { password_hash, ...safe } = user;
  res.json({ token: signToken(safe), user: { id: safe.id, name: safe.name, email: safe.email, role: safe.role } });
}));

// Google sign-in: the browser sends the Google ID token; we verify it server-side.
// Existing users are logged in; new users must also send a role (job_seeker | platform_owner).
router.post("/google", wrap(async (req, res) => {
  if (!process.env.GOOGLE_CLIENT_ID) throw new HttpError(503, "Google sign-in isn’t configured yet.");
  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({ idToken: String(req.body.credential ?? ""), audience: process.env.GOOGLE_CLIENT_ID });
    payload = ticket.getPayload();
  } catch {
    throw new HttpError(401, "Google sign-in failed. Please try again.");
  }
  if (!payload?.email || !payload.email_verified) throw new HttpError(401, "Your Google email address isn’t verified.");
  const email = payload.email.toLowerCase();

  const found = await query("SELECT id, name, email, role, google_id FROM users WHERE google_id = $1 OR lower(email) = $2", [payload.sub, email]);
  let user = found.rows[0];
  if (user) {
    // Admin accounts are password-only and created by the developer.
    if (user.role === "admin") throw new HttpError(403, "Admin accounts must log in with email and password.");
    if (!user.google_id) await query("UPDATE users SET google_id = $1 WHERE id = $2", [payload.sub, user.id]);
  } else {
    if (!PUBLIC_ROLES.includes(req.body.role)) {
      return res.status(409).json({ error: "Choose your account type to finish signing up.", needsRole: true });
    }
    const name = clean(payload.name || email.split("@")[0], 80);
    const ins = await query(
      "INSERT INTO users (name, email, google_id, role) VALUES ($1,$2,$3,$4) RETURNING id, name, email, role",
      [name, email, payload.sub, req.body.role]
    );
    user = ins.rows[0];
  }
  res.json({ token: signToken(user), user: { id: user.id, name: user.name, email: user.email, role: user.role } });
}));

router.get("/me", requireAuth, (req, res) => res.json({ user: req.user }));

export default router;
