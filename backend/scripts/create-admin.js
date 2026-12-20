// Developer-only: admin accounts cannot be created through the public API.
// Usage:
//   ADMIN_EMAIL=you@example.com ADMIN_NAME="Your Name" ADMIN_PASSWORD='a-strong-password' npm run admin:create
import "dotenv/config";
import bcrypt from "bcrypt";
import { pool, query } from "../src/db.js";

const { ADMIN_EMAIL, ADMIN_NAME = "Administrator", ADMIN_PASSWORD } = process.env;
if (!ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 12) {
  console.error("Set ADMIN_EMAIL and ADMIN_PASSWORD (12+ characters).");
  process.exit(1);
}
const hash = await bcrypt.hash(ADMIN_PASSWORD, 12);
await query(
  `INSERT INTO users (name, email, password_hash, role) VALUES ($1, lower($2), $3, 'admin')
   ON CONFLICT (lower(email)) DO UPDATE SET password_hash = EXCLUDED.password_hash, role = 'admin', name = EXCLUDED.name`,
  [ADMIN_NAME, ADMIN_EMAIL, hash]
);
console.log(`Admin account ready: ${ADMIN_EMAIL}`);
await pool.end();
