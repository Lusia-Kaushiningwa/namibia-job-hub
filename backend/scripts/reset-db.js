// DESTRUCTIVE: deletes EVERYTHING in the public schema, then recreates the Namibia Job Hub tables.
// Only use on a database that holds nothing you need.
// Usage (PowerShell):  $env:CONFIRM_RESET="yes"; npm run db:reset
import "dotenv/config";
import fs from "node:fs";
import { pool } from "../src/db.js";

if (process.env.CONFIRM_RESET !== "yes") {
  console.error('This deletes all data in the database. To continue set CONFIRM_RESET to "yes" and run again.');
  process.exit(1);
}
const schema = fs.readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8");
try {
  await pool.query("DROP SCHEMA public CASCADE; CREATE SCHEMA public; GRANT ALL ON SCHEMA public TO public;");
  await pool.query(schema);
  console.log("Database reset. Fresh tables created.");
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
