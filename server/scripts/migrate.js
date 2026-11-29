// Creates all tables. Usage: npm run db:migrate
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { config } from "../src/config.js";
import { pool } from "../src/db.js";

if (!config.databaseUrl) {
  console.error("DATABASE_URL is not set. Copy .env.example to .env and fill it in first.");
  process.exit(1);
}

const here = path.dirname(fileURLToPath(import.meta.url));
const sql = readFileSync(path.join(here, "../db/schema.sql"), "utf8");

try {
  await pool.query(sql);
  console.log("Database schema is up to date.");
} catch (err) {
  console.error("Migration failed:", err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
