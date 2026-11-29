import { query } from "../db.js";
import { HttpError } from "../middleware/errors.js";
import { urlKey } from "./urlUtils.js";

// Columns returned for every website (plus its categories as JSON).
export const WEBSITE_COLUMNS = `
  w.id, w.name, w.url, w.description, w.platform_type, w.sector, w.coverage,
  w.geographic_coverage, w.application_method, w.registration_required,
  w.cv_upload_supported, w.last_verified_at, w.link_status, w.is_active,
  w.organization_id, o.name AS organization_name, w.created_at,
  COALESCE((
    SELECT json_agg(json_build_object('id', c.id, 'name', c.name, 'slug', c.slug) ORDER BY c.name)
    FROM website_categories wc JOIN categories c ON c.id = wc.category_id
    WHERE wc.website_id = w.id
  ), '[]'::json) AS categories`;

// Per-user "NEW vacancies" logic.
//
// A vacancy counts as NEW for a user when it was detected AFTER their baseline:
//   * if the user has opened this website through the portal -> their last visit time
//   * otherwise (FIRST-VISIT RULE) -> the later of
//        - the day the user registered, and
//        - the day tracking started for the website
//     so new users never receive a huge backlog of "historical" vacancies.
export function trackingSql(userIdParam, userCreatedParam) {
  return {
    select: `,
      uv.last_visited_at,
      (SELECT COUNT(*)::int FROM vacancies v
        WHERE v.website_id = w.id
          AND v.is_active
          AND (v.expires_at IS NULL OR v.expires_at > now())
          AND v.detected_at > COALESCE(
                uv.last_visited_at,
                GREATEST($${userCreatedParam}::timestamptz, COALESCE(w.tracking_started_at, w.created_at))
              )
      ) AS new_vacancies`,
    join: `LEFT JOIN user_website_visits uv ON uv.website_id = w.id AND uv.user_id = $${userIdParam}`,
  };
}

// Saves (insert or update) a website with its organization and categories.
// `client` is a transaction client so everything succeeds or fails together.
export async function saveWebsite(client, data, userId, existingId = null) {
  let key;
  try {
    key = urlKey(data.url);
  } catch {
    throw new HttpError(400, "Invalid website URL");
  }

  const dup = await client.query(
    "SELECT id FROM websites WHERE url_key = $1 AND ($2::int IS NULL OR id <> $2)",
    [key, existingId]
  );
  if (dup.rows[0]) throw new HttpError(409, "A website with this URL is already listed.");

  let orgId = null;
  if (data.organization_name) {
    const org = await client.query(
      `INSERT INTO organizations (name) VALUES ($1)
       ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name RETURNING id`,
      [data.organization_name]
    );
    orgId = org.rows[0].id;
  }

  const values = [
    orgId, data.name, data.url, key, data.description, data.platform_type, data.sector,
    data.coverage, data.geographic_coverage, data.application_method,
    data.registration_required, data.cv_upload_supported, data.is_active ?? true,
  ];

  let id = existingId;
  if (existingId) {
    const r = await client.query(
      `UPDATE websites SET organization_id=$1, name=$2, url=$3, url_key=$4, description=$5,
         platform_type=$6, sector=$7, coverage=$8, geographic_coverage=$9, application_method=$10,
         registration_required=$11, cv_upload_supported=$12, is_active=$13, updated_at=now()
       WHERE id=$14 RETURNING id`,
      [...values, existingId]
    );
    if (!r.rows[0]) throw new HttpError(404, "Website not found");
  } else {
    const r = await client.query(
      `INSERT INTO websites (organization_id, name, url, url_key, description, platform_type, sector,
         coverage, geographic_coverage, application_method, registration_required,
         cv_upload_supported, is_active, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) RETURNING id`,
      [...values, userId]
    );
    id = r.rows[0].id;
    // Every listing starts with a manual vacancy source; admins can switch it to RSS/API.
    await client.query(
      "INSERT INTO vacancy_sources (website_id, method) VALUES ($1, 'manual') ON CONFLICT DO NOTHING",
      [id]
    );
  }

  await client.query("DELETE FROM website_categories WHERE website_id = $1", [id]);
  if (data.category_ids?.length) {
    await client.query(
      `INSERT INTO website_categories (website_id, category_id)
       SELECT $1, unnest($2::int[]) ON CONFLICT DO NOTHING`,
      [id, data.category_ids]
    );
  }
  return id;
}

export async function getWebsiteById(id, { onlyActive = false } = {}) {
  const r = await query(
    `SELECT ${WEBSITE_COLUMNS}
     FROM websites w LEFT JOIN organizations o ON o.id = w.organization_id
     WHERE w.id = $1 ${onlyActive ? "AND w.is_active" : ""}`,
    [id]
  );
  return r.rows[0] || null;
}
