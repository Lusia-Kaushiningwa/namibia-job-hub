import { XMLParser } from "fast-xml-parser";
import { query, withTransaction } from "../db.js";
import { HttpError } from "../middleware/errors.js";
import { safeFetch } from "./safeFetch.js";

// ------------------------------------------------------------------
// Parsers: turn a downloaded feed into [{ title, url, external_id, posted_at }]
// ------------------------------------------------------------------
const toText = (v) => {
  if (v == null) return "";
  if (typeof v === "object") return String(v["#text"] ?? "").trim();
  return String(v).trim();
};
const asArray = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);
const cleanUrl = (u) => (/^https?:\/\//i.test(u || "") ? u.slice(0, 500) : null);
const cleanDate = (d) => {
  const t = d ? new Date(d) : null;
  return t && !Number.isNaN(t.getTime()) ? t.toISOString() : null;
};

export function parseFeed(xml) {
  const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_" });
  const doc = parser.parse(xml);
  const items = [];

  // RSS 2.0
  for (const it of asArray(doc?.rss?.channel?.item)) {
    const url = cleanUrl(toText(it.link));
    items.push({
      title: toText(it.title),
      url,
      external_id: toText(it.guid) || url || toText(it.title),
      posted_at: cleanDate(toText(it.pubDate)),
    });
  }
  // Atom
  for (const en of asArray(doc?.feed?.entry)) {
    const links = asArray(en.link);
    const href = links.map((l) => l?.["@_href"]).find(Boolean);
    const url = cleanUrl(href);
    items.push({
      title: toText(en.title),
      url,
      external_id: toText(en.id) || url || toText(en.title),
      posted_at: cleanDate(toText(en.published) || toText(en.updated)),
    });
  }
  return items;
}

// JSON endpoint: either an array or { items: [...] } / { vacancies: [...] }
// of objects with title, url, id and (optionally) date / posted_at.
export function parseJsonItems(text) {
  const data = JSON.parse(text);
  const list = Array.isArray(data) ? data : data.items || data.vacancies || [];
  return list.map((it) => {
    const url = cleanUrl(it.url || it.link);
    return {
      title: toText(it.title || it.name),
      url,
      external_id: String(it.id ?? url ?? it.title ?? ""),
      posted_at: cleanDate(it.posted_at || it.date),
    };
  });
}

// ------------------------------------------------------------------
// Sync one website's source
// ------------------------------------------------------------------
export async function syncWebsiteSource(websiteId) {
  const r = await query("SELECT * FROM vacancy_sources WHERE website_id = $1", [websiteId]);
  const source = r.rows[0];
  if (!source) throw new HttpError(404, "No vacancy source is configured for this website.");
  if (source.method === "manual")
    throw new HttpError(400, "This website uses manual updates. Add vacancies by hand instead.");
  if (!source.is_active) throw new HttpError(400, "This source is switched off.");

  try {
    const res = await safeFetch(source.source_url, { readBody: true });
    if (!res.ok) throw new Error(`Source returned HTTP ${res.status}`);
    const items = (source.method === "rss" ? parseFeed(res.text) : parseJsonItems(res.text))
      .filter((i) => i.title && i.external_id)
      .slice(0, 100);

    const result = await withTransaction(async (c) => {
      // First-visit rule: the first automatic sync marks the moment tracking begins.
      // Vacancies found in that first batch share this exact timestamp, so they are
      // not counted as "new" for anyone (no backlog flood).
      await c.query(
        "UPDATE websites SET tracking_started_at = COALESCE(tracking_started_at, now()) WHERE id = $1",
        [websiteId]
      );
      let inserted = 0;
      for (const item of items) {
        const ins = await c.query(
          `INSERT INTO vacancies (website_id, title, url, external_id, posted_at, source, detected_at)
           VALUES ($1,$2,$3,$4,$5,$6, now())
           ON CONFLICT (website_id, external_id) WHERE external_id IS NOT NULL DO NOTHING`,
          [websiteId, item.title.slice(0, 300), item.url, item.external_id.slice(0, 500), item.posted_at, source.method]
        );
        inserted += ins.rowCount;
      }
      await c.query(
        "UPDATE vacancy_sources SET last_checked_at = now(), last_status = $2 WHERE id = $1",
        [source.id, `OK: ${items.length} found, ${inserted} new`]
      );
      return { found: items.length, inserted };
    });
    return result;
  } catch (err) {
    if (err instanceof HttpError) throw err;
    await query(
      "UPDATE vacancy_sources SET last_checked_at = now(), last_status = $2 WHERE id = $1",
      [source.id, `Error: ${err.message}`.slice(0, 300)]
    );
    throw new HttpError(502, `Could not read the source: ${err.message}`);
  }
}

// Used by the optional scheduler (SYNC_INTERVAL_MINUTES).
export async function syncAllSources() {
  const r = await query(
    "SELECT website_id FROM vacancy_sources WHERE is_active AND method <> 'manual'"
  );
  const summary = [];
  for (const row of r.rows) {
    try {
      summary.push({ website_id: row.website_id, ...(await syncWebsiteSource(row.website_id)) });
    } catch (err) {
      summary.push({ website_id: row.website_id, error: err.message });
    }
  }
  return summary;
}
