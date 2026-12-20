// Runs db/schema.sql using the pg driver, so psql is not needed (works on Windows).
// Usage: npm run db:init
import "dotenv/config";
import fs from "node:fs";
import { pool } from "../src/db.js";

const sql = fs.readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8");
try {
  await pool.query(sql);
  console.log("Database tables created.");
} catch (err) {
  console.error(err.code === "42710" || err.code === "42P07" ? "Tables already exist. Nothing to do." : err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
