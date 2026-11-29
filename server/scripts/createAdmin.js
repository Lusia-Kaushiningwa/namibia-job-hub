// Creates (or promotes) an administrator account.
// Administrators can NOT register themselves through the website; this script
// is the controlled process described in the project proposal.
//
// Usage:
//   npm run create-admin -- you@example.com "Your Name" "AStrongPassword123"
import bcrypt from "bcryptjs";
import { config } from "../src/config.js";
import { pool } from "../src/db.js";

const [email, name, password] = process.argv.slice(2);

if (!config.databaseUrl) {
  console.error("DATABASE_URL is not set. Copy .env.example to .env and fill it in first.");
  process.exit(1);
}
if (!email || !name || !password) {
  console.error('Usage: npm run create-admin -- <email> "<name>" "<password>"');
  process.exit(1);
}
if (password.length < 8) {
  console.error("Password must be at least 8 characters.");
  process.exit(1);
}

try {
  const hash = await bcrypt.hash(password, 12);
  const r = await pool.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, lower($2), $3, 'admin')
     ON CONFLICT (lower(email))
     DO UPDATE SET role = 'admin', is_active = TRUE, password_hash = EXCLUDED.password_hash, name = EXCLUDED.name
     RETURNING id, email`,
    [name, email, hash]
  );
  console.log(`Administrator ready: ${r.rows[0].email} (id ${r.rows[0].id})`);
} catch (err) {
  console.error("Could not create administrator:", err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
