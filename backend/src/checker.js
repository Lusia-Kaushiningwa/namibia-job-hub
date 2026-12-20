// Looks at each approved platform's public website and turns NEW items into posts,
// which drives the "N new" badge. Uses a feed (RSS/Atom) when one exists, otherwise
// watches the page's links. Polite: obeys robots.txt, identifies itself, small requests.
import dns from "node:dns/promises";
import net from "node:net";
import * as cheerio from "cheerio";
import { query } from "./db.js";

const UA = "NIOCBot/1.0 (directory notifications; obeys robots.txt)";
const PRIVATE = [/^10\./, /^127\./, /^169\.254\./, /^192\.168\./, /^172\.(1[6-9]|2\d|3[01])\./, /^0\./, /^::1$/, /^f[cd]/i, /^fe80/i];
const SKIP = /login|log-in|sign|register|contact|about|privacy|terms|cookie|policy|subscribe|facebook|twitter|linkedin|instagram|whatsapp/i;

export async function assertPublic(u) {
  const { protocol, hostname } = new URL(u);
  if (protocol !== "https:" && protocol !== "http:") throw new Error("Only web addresses can be checked.");
  const addrs = net.isIP(hostname) ? [{ address: hostname }] : await dns.lookup(hostname, { all: true });
  if (addrs.some((a) => PRIVATE.some((r) => r.test(a.address)))) throw new Error("That address is not public.");
}

async function get(u) {
  await assertPublic(u);
  const r = await fetch(u, { headers: { "User-Agent": UA, Accept: "text/html,application/rss+xml,application/atom+xml,application/xml;q=0.9,*/*;q=0.5" }, signal: AbortSignal.timeout(10000) });
  await assertPublic(r.url);
  if (!r.ok) throw new Error(`Site answered ${r.status}`);
  return { text: (await r.text()).slice(0, 2_000_000), url: r.url };
}

export async function allowedByRobots(u) {
  try {
    const { origin, pathname } = new URL(u);
    const r = await fetch(`${origin}/robots.txt`, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(6000) });
    if (!r.ok) return true;
    let applies = false;
    for (const raw of (await r.text()).split("\n")) {
      const line = raw.split("#")[0].trim();
      if (/^user-agent:/i.test(line)) applies = line.slice(11).trim() === "*" || /niocbot/i.test(line);
      else if (applies && /^disallow:/i.test(line)) {
        const rule = line.slice(9).trim();
        if (rule && pathname.startsWith(rule)) return false;
      }
    }
    return true;
  } catch { return true; }
}

export function findFeedUrl(html, base) {
  const $ = cheerio.load(html);
  const href = $('link[rel="alternate"]').filter((_, el) => /rss|atom/i.test($(el).attr("type") || "")).first().attr("href");
  try { return href ? new URL(href, base).href : null; } catch { return null; }
}

export function parseFeed(xml) {
  const $ = cheerio.load(xml, { xmlMode: true });
  return $("item, entry").map((_, el) => {
    const e = $(el);
    const title = e.children("title").first().text().trim();
    const url = e.children("link").first().text().trim() || e.children("link").first().attr("href") || e.children("guid").first().text().trim();
    return /^https?:\/\//.test(url) && title ? { title: title.slice(0, 140), url } : null;
  }).get().slice(0, 30);
}

export function extractLinks(html, base) {
  const $ = cheerio.load(html);
  $("nav, header, footer, script, style").remove();
  const host = new URL(base).hostname.replace(/^www\./, "");
  const seen = new Map();
  $("a[href]").each((_, el) => {
    const text = $(el).text().replace(/\s+/g, " ").trim();
    let u; try { u = new URL($(el).attr("href"), base); } catch { return; }
    if (!/^https?:$/.test(u.protocol) || u.hash && u.pathname === new URL(base).pathname) return;
    if (u.hostname.replace(/^www\./, "") !== host || text.length < 15 || text.length > 140 || SKIP.test(text) || SKIP.test(u.pathname)) return;
    u.hash = "";
    if (!seen.has(u.href)) seen.set(u.href, { title: text, url: u.href });
  });
  return [...seen.values()].slice(0, 200);
}

export async function checkPlatform(p) {
  if (!(await allowedByRobots(p.url))) throw new Error("The site's robots.txt asks bots not to check this page.");
  const page = await get(p.url);
  let feedUrl = p.feed_url || findFeedUrl(page.text, page.url);
  let items = [], method = "page";
  if (feedUrl) {
    try { items = parseFeed((await get(feedUrl)).text); } catch { items = []; }
    if (items.length) method = "feed"; else feedUrl = null;
  }
  if (!items.length) items = extractLinks(page.text, page.url);

  const known = new Set((await query("SELECT link FROM seen_items WHERE platform_id = $1", [p.id])).rows.map((r) => r.link));
  const fresh = items.filter((i) => !known.has(i.url));
  const baseline = known.size === 0;
  // A big jump in a page-watched site usually means its layout changed, not 10+ real posts.
  const real = baseline || (method === "page" && fresh.length > 10) ? [] : fresh.slice(0, 10);
  if (fresh.length) {
    await query("INSERT INTO seen_items (platform_id, link) SELECT $1, unnest($2::text[]) ON CONFLICT DO NOTHING", [p.id, fresh.map((i) => i.url)]);
  }
  if (real.length) {
    await query("INSERT INTO vacancies (platform_id, title, url) SELECT $1, unnest($2::text[]), unnest($3::text[])", [p.id, real.map((i) => i.title), real.map((i) => i.url)]);
  }
  await query("UPDATE platforms SET last_checked_at = now(), watch_method = $2, feed_url = $3, check_error = NULL WHERE id = $1", [p.id, method, feedUrl]);
  return { name: p.name, method, found: items.length, added: real.length, baseline };
}

// Checks the platforms that were checked longest ago first, within a time budget.
export async function runChecks({ limit = 20, budgetMs = 40000 } = {}) {
  const { rows } = await query("SELECT id, name, url, feed_url FROM platforms WHERE status = 'approved' ORDER BY last_checked_at NULLS FIRST LIMIT $1", [limit]);
  const out = [], start = Date.now();
  for (const p of rows) {
    if (Date.now() - start > budgetMs) break;
    try { out.push(await checkPlatform(p)); }
    catch (e) {
      await query("UPDATE platforms SET last_checked_at = now(), check_error = $2 WHERE id = $1", [p.id, String(e.message).slice(0, 200)]);
      out.push({ name: p.name, error: e.message });
    }
  }
  return out;
}
