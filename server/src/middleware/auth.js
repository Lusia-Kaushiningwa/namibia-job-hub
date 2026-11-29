import jwt from "jsonwebtoken";
import { config } from "../config.js";
import { query } from "../db.js";
import { HttpError } from "./errors.js";

export function signToken(user) {
  return jwt.sign({ sub: user.id }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
}

// Reads the Bearer token and loads the CURRENT user from the database, so a
// deactivated account or changed role takes effect immediately.
async function loadUser(req) {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) return null;
  try {
    const payload = jwt.verify(header.slice(7), config.jwtSecret);
    const r = await query(
      "SELECT id, name, email, role, is_active, created_at FROM users WHERE id = $1",
      [payload.sub]
    );
    const user = r.rows[0];
    return user && user.is_active ? user : null;
  } catch {
    return null;
  }
}

// Must be logged in.
export async function authenticate(req, res, next) {
  const user = await loadUser(req);
  if (!user) throw new HttpError(401, "Please log in to continue.");
  req.user = user;
  next();
}

// Works for visitors too; req.user is set only when a valid token is sent.
export async function optionalAuth(req, res, next) {
  req.user = (await loadUser(req)) || null;
  next();
}

// Must be logged in AND be an administrator.
export async function requireAdmin(req, res, next) {
  const user = await loadUser(req);
  if (!user) throw new HttpError(401, "Please log in to continue.");
  if (user.role !== "admin") throw new HttpError(403, "Administrator access required.");
  req.user = user;
  next();
}
