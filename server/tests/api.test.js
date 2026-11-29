// Integration tests. They run against a REAL PostgreSQL database.
//
//   1. Create an empty test database and run:  DATABASE_URL=<test db> npm run db:migrate
//   2. Run the tests:  TEST_DATABASE_URL=<test db> npm test
//
// The tests create their own uniquely named records and remove them afterwards.
import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import bcrypt from "bcryptjs";
import request from "supertest";

if (!process.env.TEST_DATABASE_URL) {
  console.log("Skipping API tests: set TEST_DATABASE_URL to a test database.");
  process.exit(0);
}
process.env.NODE_ENV = "test";
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret-test-secret-123";

const { config } = await import("../src/config.js");
const { createApp } = await import("../src/app.js");
const { pool, query } = await import("../src/db.js");
const { isPrivateIp } = await import("../src/lib/safeFetch.js");
const { parseFeed } = await import("../src/lib/vacancySync.js");
const { urlKey } = await import("../src/lib/urlUtils.js");

const app = createApp();
const RUN = `t${Date.now().toString(36)}`; // makes every record from this run unique
const PASSWORD = "Password123!";
const bearer = (token) => ({ Authorization: `Bearer ${token}` });

let adminToken;
const siteBody = (name, url, extra = {}) => ({
  name: `${RUN} ${name}`,
  url,
  description: "A test recruitment platform used by automated tests.",
  platform_type: "job_board",
  ...extra,
});

async function registerUser(label) {
  const res = await request(app)
    .post("/api/auth/register")
    .send({ name: `${RUN} ${label}`, email: `${RUN}.${label}@example.com`, password: PASSWORD });
  assert.equal(res.status, 201, JSON.stringify(res.body));
  return res.body;
}
async function createSite(name, url, extra) {
  const res = await request(app).post("/api/admin/websites").set(bearer(adminToken)).send(siteBody(name, url, extra));
  assert.equal(res.status, 201, JSON.stringify(res.body));
  return res.body.website;
}
const addVacancy = (websiteId, title) =>
  request(app).post("/api/admin/vacancies").set(bearer(adminToken)).send({ website_id: websiteId, title });
const listAs = async (token, q) =>
  (await request(app).get("/api/websites").query({ q }).set(bearer(token))).body.websites;

before(async () => {
  const hash = await bcrypt.hash(PASSWORD, 10);
  await query(`INSERT INTO users (name, email, password_hash, role) VALUES ($1,$2,$3,'admin')`, [
    `${RUN} Admin`, `${RUN}.admin@example.com`, hash,
  ]);
  const res = await request(app).post("/api/auth/login").send({ email: `${RUN}.admin@example.com`, password: PASSWORD });
  assert.equal(res.status, 200);
  adminToken = res.body.token;
});

after(async () => {
  await query("DELETE FROM users WHERE email LIKE $1", [`${RUN}.%`]);
  await query("DELETE FROM websites WHERE name LIKE $1", [`${RUN}%`]);
  await query("DELETE FROM submissions WHERE name LIKE $1", [`${RUN}%`]);
  await query("DELETE FROM categories WHERE name LIKE $1", [`${RUN}%`]);
  await query("DELETE FROM organizations WHERE name LIKE $1", [`${RUN}%`]);
  await query("DELETE FROM contact_messages WHERE email LIKE $1", [`${RUN}.%`]);
  await pool.end();
});

describe("authentication", () => {
  test("health check", async () => {
    const res = await request(app).get("/api/health");
    assert.equal(res.body.status, "ok");
  });

  test("register creates a normal user and cannot self-assign admin", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ name: `${RUN} Sneaky`, email: `${RUN}.sneaky@example.com`, password: PASSWORD, role: "admin" });
    assert.equal(res.status, 201);
    assert.equal(res.body.user.role, "user");
    assert.ok(res.body.token);
    assert.equal(res.body.user.password_hash, undefined);
  });

  test("rejects duplicate emails (any letter case) and weak passwords", async () => {
    const dup = await request(app)
      .post("/api/auth/register")
      .send({ name: "Dup", email: `${RUN}.SNEAKY@example.com`, password: PASSWORD });
    assert.equal(dup.status, 409);
    const weak = await request(app)
      .post("/api/auth/register")
      .send({ name: "Weak Pass", email: `${RUN}.weak@example.com`, password: "short" });
    assert.equal(weak.status, 400);
  });

  test("login succeeds with the right password and fails with the wrong one", async () => {
    const ok = await request(app).post("/api/auth/login").send({ email: `${RUN}.sneaky@example.com`, password: PASSWORD });
    assert.equal(ok.status, 200);
    const me = await request(app).get("/api/auth/me").set(bearer(ok.body.token));
    assert.equal(me.body.user.email, `${RUN}.sneaky@example.com`);
    const bad = await request(app).post("/api/auth/login").send({ email: `${RUN}.sneaky@example.com`, password: "nope-nope" });
    assert.equal(bad.status, 401);
    const unknown = await request(app).post("/api/auth/login").send({ email: "nobody@example.com", password: "whatever1" });
    assert.equal(unknown.status, 401);
  });

  test("protected routes need a valid token", async () => {
    assert.equal((await request(app).get("/api/auth/me")).status, 401);
    assert.equal((await request(app).get("/api/auth/me").set(bearer("garbage"))).status, 401);
  });
});

describe("role-based access control", () => {
  test("visitors get 401 and normal users get 403 on admin routes", async () => {
    assert.equal((await request(app).get("/api/admin/stats")).status, 401);
    const { token } = await registerUser("rbac");
    assert.equal((await request(app).get("/api/admin/stats").set(bearer(token))).status, 403);
    assert.equal((await request(app).post("/api/admin/websites").set(bearer(token)).send({})).status, 403);
    assert.equal((await request(app).get("/api/admin/stats").set(bearer(adminToken))).status, 200);
  });

  test("a deactivated account is locked out immediately; admin cannot demote themselves", async () => {
    const { token, user } = await registerUser("deact");
    const patch = await request(app).patch(`/api/admin/users/${user.id}`).set(bearer(adminToken)).send({ is_active: false });
    assert.equal(patch.status, 200);
    assert.equal((await request(app).get("/api/auth/me").set(bearer(token))).status, 401);
    const login = await request(app).post("/api/auth/login").send({ email: user.email, password: PASSWORD });
    assert.equal(login.status, 403);

    const adminMe = await request(app).get("/api/auth/me").set(bearer(adminToken));
    const self = await request(app).patch(`/api/admin/users/${adminMe.body.user.id}`).set(bearer(adminToken)).send({ role: "user" });
    assert.equal(self.status, 400);
  });
});

describe("directory", () => {
  test("admin creates a website; public can search and filter it", async () => {
    const cat = await request(app).post("/api/admin/categories").set(bearer(adminToken)).send({ name: `${RUN} Tourism` });
    assert.equal(cat.status, 201);
    const site = await createSite("Dir Site", "https://dir-site.example.com", {
      organization_name: `${RUN} Org`,
      category_ids: [cat.body.category.id],
      cv_upload_supported: true,
    });
    assert.equal(site.organization_name, `${RUN} Org`);
    assert.equal(site.categories[0].name, `${RUN} Tourism`);

    const bySearch = await request(app).get("/api/websites").query({ q: `${RUN} Dir` });
    assert.equal(bySearch.body.websites.length, 1);
    const byCategory = await request(app).get("/api/websites").query({ category: cat.body.category.slug });
    assert.equal(byCategory.body.websites.length, 1);
    const none = await request(app).get("/api/websites").query({ q: `${RUN} Dir`, type: "government" });
    assert.equal(none.body.websites.length, 0);

    const detail = await request(app).get(`/api/websites/${site.id}`);
    assert.equal(detail.status, 200);
    assert.equal(detail.body.website.cv_upload_supported, true);

    const facets = await request(app).get("/api/websites/facets");
    assert.ok(facets.body.total >= 1);
    const cats = await request(app).get("/api/categories");
    assert.ok(cats.body.categories.some((c) => c.id === cat.body.category.id && c.website_count === 1));
  });

  test("duplicate URLs are rejected even when written differently", async () => {
    await createSite("Dup A", "https://www.dup-site.example.com/");
    const res = await request(app).post("/api/admin/websites").set(bearer(adminToken)).send(siteBody("Dup B", "http://dup-site.example.com"));
    assert.equal(res.status, 409);
  });

  test("hidden websites are not public; invalid input is rejected", async () => {
    const site = await createSite("Hidden", "https://hidden.example.com", { is_active: false });
    assert.equal((await request(app).get(`/api/websites/${site.id}`)).status, 404);
    assert.equal((await request(app).get("/api/websites").query({ q: `${RUN} Hidden` })).body.websites.length, 0);
    const bad = await request(app).post("/api/admin/websites").set(bearer(adminToken)).send({ name: "x", url: "javascript:alert(1)" });
    assert.equal(bad.status, 400);
  });

  test("search text is treated as data, not SQL", async () => {
    const res = await request(app).get("/api/websites").query({ q: "'; DROP TABLE websites; --" });
    assert.equal(res.status, 200);
    assert.equal(res.body.websites.length, 0);
    assert.equal((await request(app).get("/api/websites/abc")).status, 404);
  });

  test("admin can edit and delete a website", async () => {
    const site = await createSite("Editable", "https://editable.example.com");
    const put = await request(app)
      .put(`/api/admin/websites/${site.id}`)
      .set(bearer(adminToken))
      .send(siteBody("Editable v2", "https://editable.example.com", { platform_type: "agency" }));
    assert.equal(put.status, 200);
    assert.equal(put.body.website.platform_type, "agency");
    assert.equal((await request(app).delete(`/api/admin/websites/${site.id}`).set(bearer(adminToken))).status, 204);
    assert.equal((await request(app).get(`/api/websites/${site.id}`)).status, 404);
  });
});

describe("submissions", () => {
  test("pending -> approved appears in the directory, with history for the user", async () => {
    const { token } = await registerUser("submitter");
    const body = siteBody("Submitted Site", "https://submitted-site.example.com");

    assert.equal((await request(app).post("/api/submissions").send(body)).status, 401);
    const created = await request(app).post("/api/submissions").set(bearer(token)).send(body);
    assert.equal(created.status, 201);
    assert.equal(created.body.submission.status, "pending");

    // not public yet; duplicate pending is refused
    assert.equal((await request(app).get("/api/websites").query({ q: `${RUN} Submitted` })).body.websites.length, 0);
    assert.equal((await request(app).post("/api/submissions").set(bearer(token)).send(body)).status, 409);

    const id = created.body.submission.id;
    const approve = await request(app).post(`/api/admin/submissions/${id}/approve`).set(bearer(adminToken)).send({});
    assert.equal(approve.status, 200);
    assert.equal((await request(app).get("/api/websites").query({ q: `${RUN} Submitted` })).body.websites.length, 1);

    // cannot be reviewed twice
    assert.equal((await request(app).post(`/api/admin/submissions/${id}/approve`).set(bearer(adminToken)).send({})).status, 409);
    assert.equal((await request(app).post(`/api/admin/submissions/${id}/reject`).set(bearer(adminToken)).send({})).status, 409);
    // and is now "already listed"
    assert.equal((await request(app).post("/api/submissions").set(bearer(token)).send(body)).status, 409);

    const mine = await request(app).get("/api/submissions/mine").set(bearer(token));
    assert.equal(mine.body.submissions[0].status, "approved");
  });

  test("rejection stores the admin's reason and keeps the site private", async () => {
    const { token } = await registerUser("rejected");
    const created = await request(app).post("/api/submissions").set(bearer(token)).send(siteBody("Rejected Site", "https://rejected-site.example.com"));
    const id = created.body.submission.id;
    const rej = await request(app).post(`/api/admin/submissions/${id}/reject`).set(bearer(adminToken)).send({ admin_notes: "Not a recruitment site" });
    assert.equal(rej.status, 200);
    const mine = await request(app).get("/api/submissions/mine").set(bearer(token));
    assert.equal(mine.body.submissions[0].status, "rejected");
    assert.equal(mine.body.submissions[0].admin_notes, "Not a recruitment site");
    assert.equal((await request(app).get("/api/websites").query({ q: `${RUN} Rejected` })).body.websites.length, 0);

    const pendingList = await request(app).get("/api/admin/submissions").query({ status: "pending" }).set(bearer(adminToken));
    assert.ok(!pendingList.body.submissions.some((s) => s.id === id));
  });
});

describe("personalised new-vacancy tracking", () => {
  test("first-visit rule, per-website visits, independence between users and devices", async () => {
    const siteA = await createSite("Track A", "https://track-a.example.com");
    const siteB = await createSite("Track B", "https://track-b.example.com");

    // Vacancy that exists BEFORE the user registers must not count (no backlog flood).
    await addVacancy(siteA.id, "Old vacancy before registration");

    const u1 = await registerUser("tracker1");
    const u2 = await registerUser("tracker2");
    const count = async (token, name) => (await listAs(token, `${RUN} ${name}`))[0].new_vacancies;

    assert.equal(await count(u1.token, "Track A"), 0);

    await addVacancy(siteA.id, "New vacancy 1");
    await addVacancy(siteA.id, "New vacancy 2");
    await addVacancy(siteB.id, "New vacancy for B");
    assert.equal(await count(u1.token, "Track A"), 2);
    assert.equal(await count(u1.token, "Track B"), 1);
    assert.equal(await count(u2.token, "Track A"), 2);

    // Visitors without an account get no personal counts.
    const anon = (await request(app).get("/api/websites").query({ q: `${RUN} Track A` })).body.websites[0];
    assert.equal(anon.new_vacancies, undefined);

    // u1 opens site A: only A resets, and only for u1.
    const visit = await request(app).post(`/api/tracking/visit/${siteA.id}`).set(bearer(u1.token));
    assert.equal(visit.status, 200);
    assert.equal(visit.body.url, "https://track-a.example.com");
    assert.equal(await count(u1.token, "Track A"), 0);
    assert.equal(await count(u1.token, "Track B"), 1);
    assert.equal(await count(u2.token, "Track A"), 2);

    // A vacancy detected after the visit counts again.
    await addVacancy(siteA.id, "New vacancy 3");
    assert.equal(await count(u1.token, "Track A"), 1);

    // Same account on "another device" (fresh login) sees the same state.
    const again = await request(app).post("/api/auth/login").send({ email: u1.user.email, password: PASSWORD });
    assert.equal(await count(again.body.token, "Track A"), 1);

    // Exactly one visit row per (user, website), no matter how often they visit.
    await request(app).post(`/api/tracking/visit/${siteA.id}`).set(bearer(u1.token));
    const rows = await query("SELECT COUNT(*)::int AS n FROM user_website_visits WHERE user_id=$1 AND website_id=$2", [u1.user.id, siteA.id]);
    assert.equal(rows.rows[0].n, 1);

    // Dashboard endpoint
    const dash = await request(app).get("/api/tracking").set(bearer(u1.token));
    assert.equal(dash.status, 200);
    assert.ok(dash.body.total_new >= 1);
    assert.equal((await request(app).get("/api/tracking")).status, 401);
    assert.equal((await request(app).post(`/api/tracking/visit/999999`).set(bearer(u1.token))).status, 404);
  });

  test("expired or hidden vacancies are not counted", async () => {
    const site = await createSite("Track Expiry", "https://track-expiry.example.com");
    const u = await registerUser("expiry");
    const past = new Date(Date.now() - 60_000).toISOString();
    await request(app).post("/api/admin/vacancies").set(bearer(adminToken)).send({ website_id: site.id, title: "Expired one", expires_at: past });
    const hidden = await request(app).post("/api/admin/vacancies").set(bearer(adminToken)).send({ website_id: site.id, title: "Hidden one" });
    await request(app).patch(`/api/admin/vacancies/${hidden.body.vacancy.id}`).set(bearer(adminToken)).send({ is_active: false });
    assert.equal((await listAs(u.token, `${RUN} Track Expiry`))[0].new_vacancies, 0);
  });
});

describe("vacancy sources, link verification", () => {
  let server;
  let base;
  let feedItems = ["Welder", "Accountant"];

  before(async () => {
    config.allowPrivateFetch = true; // tests talk to a local mock server
    server = http.createServer((req, res) => {
      if (req.url === "/feed.xml") {
        res.setHeader("Content-Type", "application/rss+xml");
        res.end(`<?xml version="1.0"?><rss version="2.0"><channel><title>Jobs</title>${feedItems
          .map((t) => `<item><title>${t}</title><link>http://example.com/${t}</link><guid isPermaLink="false">id-${t}</guid><pubDate>Mon, 02 Nov 2026 10:00:00 GMT</pubDate></item>`)
          .join("")}</channel></rss>`);
      } else if (req.url === "/api.json") {
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify({ items: [{ id: 7, title: "Driver", url: "https://example.com/driver" }] }));
      } else if (req.url === "/ok") {
        res.end("hello");
      } else if (req.url === "/redirect") {
        res.statusCode = 302;
        res.setHeader("Location", "/ok");
        res.end();
      } else {
        res.statusCode = 500;
        res.end("boom");
      }
    });
    await new Promise((r) => server.listen(0, "127.0.0.1", r));
    base = `http://127.0.0.1:${server.address().port}`;
  });
  after(async () => {
    config.allowPrivateFetch = false;
    await new Promise((r) => server.close(r));
  });

  test("RSS sync: first batch is baseline, later items are NEW, no duplicates", async () => {
    const site = await createSite("Feed Site", "https://feed-site.example.com");
    const u = await registerUser("feeduser");
    const put = await request(app).put(`/api/admin/websites/${site.id}/source`).set(bearer(adminToken)).send({ method: "rss", source_url: `${base}/feed.xml` });
    assert.equal(put.status, 200);

    const first = await request(app).post(`/api/admin/websites/${site.id}/sync`).set(bearer(adminToken));
    assert.deepEqual([first.body.found, first.body.inserted], [2, 2]);
    assert.equal((await listAs(u.token, `${RUN} Feed Site`))[0].new_vacancies, 0);

    const repeat = await request(app).post(`/api/admin/websites/${site.id}/sync`).set(bearer(adminToken));
    assert.equal(repeat.body.inserted, 0);

    feedItems = ["Welder", "Accountant", "Electrician"];
    const third = await request(app).post(`/api/admin/websites/${site.id}/sync`).set(bearer(adminToken));
    assert.equal(third.body.inserted, 1);
    assert.equal((await listAs(u.token, `${RUN} Feed Site`))[0].new_vacancies, 1);

    const src = await request(app).get(`/api/admin/websites/${site.id}/source`).set(bearer(adminToken));
    assert.match(src.body.source.last_status, /OK/);
  });

  test("JSON API sync, and manual sources refuse to sync", async () => {
    const site = await createSite("Api Site", "https://api-site.example.com");
    assert.equal((await request(app).post(`/api/admin/websites/${site.id}/sync`).set(bearer(adminToken))).status, 400);
    await request(app).put(`/api/admin/websites/${site.id}/source`).set(bearer(adminToken)).send({ method: "api", source_url: `${base}/api.json` });
    const res = await request(app).post(`/api/admin/websites/${site.id}/sync`).set(bearer(adminToken));
    assert.equal(res.body.inserted, 1);
    const bad = await request(app).put(`/api/admin/websites/${site.id}/source`).set(bearer(adminToken)).send({ method: "rss" });
    assert.equal(bad.status, 400);
  });

  test("a failing source reports an error and records it", async () => {
    const site = await createSite("Broken Feed", "https://broken-feed.example.com");
    await request(app).put(`/api/admin/websites/${site.id}/source`).set(bearer(adminToken)).send({ method: "rss", source_url: `${base}/missing` });
    const res = await request(app).post(`/api/admin/websites/${site.id}/sync`).set(bearer(adminToken));
    assert.equal(res.status, 502);
    const src = await request(app).get(`/api/admin/websites/${site.id}/source`).set(bearer(adminToken));
    assert.match(src.body.source.last_status, /Error/);
  });

  test("link verification records results and follows redirects", async () => {
    const good = await createSite("Link Good", `${base}/redirect`);
    const bad = await createSite("Link Bad", `${base}/nothing-here`);
    const r1 = await request(app).post(`/api/admin/websites/${good.id}/verify`).set(bearer(adminToken));
    assert.equal(r1.body.result.ok, true);
    const r2 = await request(app).post(`/api/admin/websites/${bad.id}/verify`).set(bearer(adminToken));
    assert.equal(r2.body.result.ok, false);
    assert.equal(r2.body.result.status_code, 500);

    const list = await request(app).get("/api/admin/websites").set(bearer(adminToken));
    assert.equal(list.body.websites.find((w) => w.id === good.id).link_status, "ok");
    assert.equal(list.body.websites.find((w) => w.id === bad.id).link_status, "broken");
    const logs = await request(app).get(`/api/admin/websites/${bad.id}/logs`).set(bearer(adminToken));
    assert.equal(logs.body.logs.length, 1);
  });

  test("private network addresses are blocked (SSRF protection)", async () => {
    config.allowPrivateFetch = false;
    try {
      const site = await createSite("Link Private", "http://127.0.0.1:9/");
      const res = await request(app).post(`/api/admin/websites/${site.id}/verify`).set(bearer(adminToken));
      assert.equal(res.body.result.ok, false);
      assert.match(res.body.result.message, /not allowed/);
    } finally {
      config.allowPrivateFetch = true;
    }
  });
});

describe("contact messages and helpers", () => {
  test("contact form stores a message for the admin to read", async () => {
    const res = await request(app).post("/api/contact").send({ name: "Visitor", email: `${RUN}.visitor@example.com`, message: "Hello, please list my site." });
    assert.equal(res.status, 201);
    assert.equal((await request(app).post("/api/contact").send({ name: "V", email: "bad", message: "x" })).status, 400);
    const list = await request(app).get("/api/admin/messages").set(bearer(adminToken));
    const msg = list.body.messages.find((m) => m.email === `${RUN}.visitor@example.com`);
    assert.ok(msg);
    const read = await request(app).patch(`/api/admin/messages/${msg.id}/read`).set(bearer(adminToken));
    assert.equal(read.body.message.is_read, true);
  });

  test("unknown API routes return JSON 404", async () => {
    const res = await request(app).get("/api/nope");
    assert.equal(res.status, 404);
    assert.equal(res.body.error, "Not found");
  });

  test("private IP detection", () => {
    for (const ip of ["127.0.0.1", "10.0.0.5", "192.168.1.1", "172.16.0.1", "169.254.169.254", "::1", "fd00::1", "::ffff:10.0.0.1"])
      assert.equal(isPrivateIp(ip), true, ip);
    for (const ip of ["8.8.8.8", "1.1.1.1", "172.32.0.1", "2606:4700:4700::1111"])
      assert.equal(isPrivateIp(ip), false, ip);
  });

  test("urlKey normalises equivalent URLs", () => {
    assert.equal(urlKey("https://www.Example.com/"), "example.com");
    assert.equal(urlKey("http://example.com"), "example.com");
    assert.equal(urlKey("https://example.com/jobs/?x=1#top"), "example.com/jobs");
  });

  test("feed parser reads RSS and Atom", () => {
    const rss = parseFeed(`<rss><channel><item><title>A</title><link>https://x.com/a</link></item></channel></rss>`);
    assert.equal(rss[0].title, "A");
    assert.equal(rss[0].external_id, "https://x.com/a");
    const atom = parseFeed(`<feed><entry><title>B</title><id>tag:b</id><link href="https://x.com/b"/></entry></feed>`);
    assert.equal(atom[0].url, "https://x.com/b");
    assert.equal(atom[0].external_id, "tag:b");
  });
});
