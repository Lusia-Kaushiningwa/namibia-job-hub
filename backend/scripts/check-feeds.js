// Runs the new-post check once from your computer: npm run check:feeds
import "dotenv/config";
import { pool } from "../src/db.js";
import { runChecks } from "../src/checker.js";
console.table(await runChecks({ limit: 100, budgetMs: 300000 }));
await pool.end();
