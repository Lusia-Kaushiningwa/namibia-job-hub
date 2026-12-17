// Applies every file in db/migrations in order. All migrations are safe to re-run.
// Usage: npm run db:migrate
import "dotenv/config";
import fs from "node:fs";
import { pool } from "../src/db.js";

const dir = new URL("../db/migrations/", import.meta.url);
try {
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
    await pool.query(fs.readFileSync(new URL(file, dir), "utf8"));
    console.log("Applied", file);
  }
  console.log("Database is up to date.");
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
