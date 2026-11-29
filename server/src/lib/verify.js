import { query } from "../db.js";
import { safeFetch } from "./safeFetch.js";

// Checks that a listed website still responds, records the result in
// verification_logs and updates the website's link_status.
export async function verifyWebsite(website, checkedBy = null) {
  const started = Date.now();
  let statusCode = null;
  let ok = false;
  let message;

  try {
    const res = await safeFetch(website.url, { timeoutMs: 10000 });
    statusCode = res.status;
    ok = res.ok;
    message = ok ? "Website responded normally" : `Website returned HTTP ${res.status}`;
  } catch (err) {
    message = err.name === "AbortError" ? "Request timed out" : `Could not connect: ${err.message}`;
  }

  const responseMs = Date.now() - started;
  await query(
    `INSERT INTO verification_logs (website_id, checked_by, status_code, ok, response_ms, message)
     VALUES ($1,$2,$3,$4,$5,$6)`,
    [website.id, checkedBy, statusCode, ok, responseMs, message.slice(0, 300)]
  );
  await query(
    `UPDATE websites SET last_verified_at = now(), link_status = $2 WHERE id = $1`,
    [website.id, ok ? "ok" : "broken"]
  );
  return { website_id: website.id, name: website.name, ok, status_code: statusCode, response_ms: responseMs, message };
}
