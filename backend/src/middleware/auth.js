import jwt from "jsonwebtoken";
import { query } from "../db.js";
import { wrap } from "../utils/helpers.js";

export const signToken = (user) =>
  jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "2h" });

const readToken = (req) => {
  const h = req.headers.authorization || "";
  return h.startsWith("Bearer ") ? h.slice(7) : null;
};

// Attaches req.user when a valid token is present; never blocks the request.
export function optionalAuth(req, _res, next) {
  const token = readToken(req);
  if (token) {
    try {
      req.user = { id: jwt.verify(token, process.env.JWT_SECRET).sub };
    } catch {
      /* ignore invalid token on public routes */
    }
  }
  next();
}

// Requires a valid token, then loads the CURRENT role from the database,
// so a changed or revoked role takes effect immediately.
export const requireAuth = wrap(async (req, res, next) => {
  const token = readToken(req);
  if (!token) return res.status(401).json({ error: "Please log in to continue." });
  let id;
  try {
    id = jwt.verify(token, process.env.JWT_SECRET).sub;
  } catch {
    return res.status(401).json({ error: "Your session has expired. Please log in again." });
  }
  const { rows } = await query("SELECT id, name, email, role FROM users WHERE id = $1", [id]);
  if (!rows[0]) return res.status(401).json({ error: "Account not found." });
  req.user = rows[0];
  next();
});

export const requireRole = (...roles) => [
  requireAuth,
  (req, res, next) =>
    roles.includes(req.user.role) ? next() : res.status(403).json({ error: "You don’t have permission to do that." }),
];
