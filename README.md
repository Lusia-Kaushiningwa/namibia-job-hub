# Namibia Job Hub

**Every recruitment platform. One destination.**

A full-stack web application that brings Namibia's recruitment websites (job boards, government portals,
agencies, company career pages and international platforms) into one searchable directory, with
personalised "NEW vacancy" badges for registered users and an administrator dashboard.

| Layer | Technology |
|---|---|
| Frontend | React 18 (Vite), React Router, Bootstrap 5 |
| Backend | Node.js, Express 5 REST API |
| Database | PostgreSQL (Supabase or any hosted PostgreSQL) |
| Auth | bcrypt password hashing, JWT bearer tokens, role-based access control |
| Testing | Node test runner + Supertest against a real PostgreSQL database, Postman collection |

```
namibia-job-hub/
├── client/                 React frontend
│   └── src/ pages/ components/ context/ hooks/ lib/
├── server/                 Express API
│   ├── db/schema.sql       PostgreSQL tables
│   ├── scripts/            migrate, seed, create-admin
│   ├── src/                app, routes, middleware, lib
│   └── tests/              automated API tests
├── docs/                   Postman collection
└── README.md
```

---

## 1. Run it on your computer

You need **Node.js 18+** and a **PostgreSQL** database (a free Supabase project works, or install PostgreSQL locally).

### Step 1 – Database

*Supabase:* create a project, then **Project Settings → Database → Connection string → URI**. Copy it (replace
`[YOUR-PASSWORD]`). Hosted databases need SSL, so set `DATABASE_SSL=true`.

*Local PostgreSQL:* create an empty database, for example `createdb namibia_job_hub`.

### Step 2 – Backend

```bash
cd server
npm install
cp .env.example .env        # Windows: copy .env.example .env
```

Open `server/.env` and set:

- `DATABASE_URL` – your connection string
- `DATABASE_SSL` – `true` for Supabase, `false` for local
- `JWT_SECRET` – a long random string. Generate one with
  `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

Then create the tables, load the starter data and create your administrator account:

```bash
npm run db:setup
npm run create-admin -- you@example.com "Your Name" "AStrongPassword123"
npm run dev                 # API on http://localhost:4000
```

### Step 3 – Frontend

In a second terminal:

```bash
cd client
npm install
npm run dev                 # app on http://localhost:5173
```

Open http://localhost:5173. Register a normal account, or log in with the administrator you just created and
open **Admin** in the menu.

> **Administrators cannot register themselves.** Public registration always creates a normal user. Admin
> accounts are created with `npm run create-admin`, or by an existing administrator promoting a user in
> **Admin → Users**. This is the "controlled process" from the project proposal.

---

## 2. What is included (mapped to the project description)

| Proposal section | Where it is |
|---|---|
| 5.1 Directory with all listed fields (name, URL, description, category, organisation, coverage, application method, registration, CV uploads, last verified) | `websites` table, `Explore` and `Details` pages |
| 5 .2 Search and filtering (name, agency, industry, government/private, local/international) | `GET /api/websites`, filter sidebar |
| 5.3 Website submission: validate → pending → admin approves/rejects → public | `POST /api/submissions`, `Admin → Submissions` |
| 5.4 Personalised NEW vacancy badges, independent per website, synced across devices | `user_website_visits`, `GET /api/websites`, `POST /api/tracking/visit/:id` |
| 5.5 Registration, login/logout, hashed passwords, roles, protected admin pages, submission history | `routes/auth.js`, `middleware/auth.js`, `RequireAuth` |
| 4.3 Admin: review submissions, add/update websites, manage categories, verify links, manage vacancies, manage users | `Admin` area (7 pages) |
| 9 All listed pages: Home, Explore, Categories, Details, About, Contact, Login/Register, User dashboard, Submit, My submissions, all admin pages | `client/src/pages` |
| 11 Security considerations | see section 6 |
| 12 Deliverables: hosted DB, responsive React app, Express backend, auth, approval workflow, tracking, admin dashboard, deployment, documentation | this repository |

### How the NEW badge works

1. A logged-in user clicks **Visit website** on a platform. The portal saves `last_visited_at` for that
   *(user, website)* pair (one row, enforced by a `UNIQUE (user_id, website_id)` constraint) and opens the site.
2. A vacancy is **new for that user** if it was detected *after* their last visit to *that* platform.
   Opening another platform only updates that platform's row.
3. Because it lives in PostgreSQL, the state follows the user to any device.
4. **First-visit rule:** if the user has never opened a platform, vacancies older than the later of
   *(the day the user registered, the day tracking started for that platform)* are ignored, so a new user does
   not see a huge historical count.
5. Expired or hidden vacancies are never counted.

The portal can only know that a user **opened the link**, not that they read the vacancies.

### How vacancies are detected

Not every website offers a feed, so each website has a **vacancy source** (Admin → Websites → *Vacancy source*):

| Method | How it works |
|---|---|
| **Manual** (default) | An administrator adds vacancies in **Admin → Vacancies**. Each is time-stamped when added. |
| **RSS / Atom** | Paste a feed URL; **Check now** (or the optional scheduler) imports new items. Duplicates are skipped. |
| **JSON API** | Point to an endpoint returning an array (or `{ "items": [...] }`) of `{ id, title, url }`. |

The first automatic import for a website is treated as the baseline (not "new"), so enabling a feed does not
flood users. Only use feeds and APIs that a website's terms allow. To check sources automatically, set
`SYNC_INTERVAL_MINUTES` (for example `60`) in `server/.env`.

---

## 3. Database

Nine tables from the proposal plus two supporting tables (`vacancy_sources`, `contact_messages`).
The full SQL is in `server/db/schema.sql`.

```mermaid
erDiagram
  users ||--o{ submissions : submits
  users ||--o{ user_website_visits : has
  users ||--o{ verification_logs : runs
  organizations ||--o{ websites : owns
  websites ||--o{ website_categories : tagged
  categories ||--o{ website_categories : groups
  websites ||--o{ vacancies : lists
  websites ||--o| vacancy_sources : "collected via"
  websites ||--o{ user_website_visits : visited
  websites ||--o{ verification_logs : checked
  submissions }o--o| websites : "becomes"
```

Key design points: foreign keys with sensible `ON DELETE` rules, CHECK constraints for roles/status/types,
a unique case-insensitive email index, a normalised `url_key` so the same site cannot be listed twice
(`https://www.Example.com/` equals `http://example.com`), and a unique `(website_id, external_id)` index to
avoid duplicate imported vacancies.

---

## 4. REST API

All routes are under `/api`. Send the token as `Authorization: Bearer <token>`.
Import `docs/NamibiaJobHub.postman_collection.json` into Postman to try every endpoint
(the **Login** requests save the token automatically).

| Method | Route | Access | Purpose |
|---|---|---|---|
| POST | `/auth/register` | public | Create a normal user account |
| POST | `/auth/login` | public | Log in, returns a token |
| GET | `/auth/me` | user | Current user |
| GET | `/websites` | public* | List/search/filter (`q`, `type`, `category`, `sector`, `coverage`, `sort`). *With a token each item includes `new_vacancies` |
| GET | `/websites/facets` | public | Counts per platform type |
| GET | `/websites/:id` | public* | Details + latest vacancies |
| GET | `/categories` | public | Categories with website counts |
| POST | `/contact` | public | Contact form |
| GET | `/tracking` | user | Every platform with the user's NEW count |
| POST | `/tracking/visit/:websiteId` | user | Record that the user opened a platform |
| POST | `/submissions` | user | Submit a platform (status `pending`) |
| GET | `/submissions/mine` | user | The user's submissions and status |
| GET | `/admin/stats` | admin | Dashboard numbers |
| GET/POST/PUT/DELETE | `/admin/websites[/:id]` | admin | Manage listings |
| POST | `/admin/websites/:id/verify`, `/admin/websites/verify-all` | admin | Check links |
| GET | `/admin/websites/:id/logs` | admin | Verification history |
| GET/PUT | `/admin/websites/:id/source` | admin | Vacancy source settings |
| POST | `/admin/websites/:id/sync` | admin | Import vacancies from RSS/API now |
| GET/POST/PATCH/DELETE | `/admin/vacancies[/:id]` | admin | Manage vacancies |
| GET | `/admin/submissions?status=` | admin | Review queue |
| POST | `/admin/submissions/:id/approve` / `/reject` | admin | Review a submission |
| POST/PUT/DELETE | `/admin/categories[/:id]` | admin | Manage categories |
| GET/PATCH | `/admin/users[/:id]` | admin | Change role / deactivate |
| GET/PATCH | `/admin/messages[/:id/read]` | admin | Contact messages |

Errors are JSON: `{ "error": "message", "details": [{ "field", "message" }] }` with the right HTTP status
(400 validation, 401 not logged in, 403 not allowed, 404, 409 duplicate).

---

## 5. Testing

**Automated API tests** run against a real PostgreSQL database (26 tests: authentication, role-based access,
directory search, duplicate prevention, submissions workflow, the first-visit rule, per-website and per-user
tracking, RSS/JSON import, link verification, SQL-injection and SSRF checks).

```bash
# create an empty test database first, then:
cd server
DATABASE_URL=postgresql://user:pass@localhost:5432/njh_test npm run db:migrate
TEST_DATABASE_URL=postgresql://user:pass@localhost:5432/njh_test npm test
```

(On Windows PowerShell: `$env:TEST_DATABASE_URL="..."; npm test`.) The tests create uniquely named records
and delete them afterwards. **Never point `TEST_DATABASE_URL` at your live database.**

**Manual API testing:** import the Postman collection from `docs/`.

**Responsive design:** the layout was checked at desktop and phone widths (no horizontal scrolling).

---

## 6. Security measures (proposal section 11)

- Passwords hashed with **bcrypt** (cost 12); never returned by the API
- **JWT** authentication; the user is re-loaded from the database on every request, so a deactivated account or
  changed role takes effect immediately
- **Role-based access control**: every `/api/admin` route requires an administrator; users cannot self-register as admin
- **Input validation** on the server with Zod; unknown fields are ignored
- **Parameterised SQL** everywhere (no string-built queries from user input)
- Database credentials and secrets only in `server/.env` (git-ignored), never in frontend code
- **CORS** limited to `CLIENT_URL`; **Helmet** security headers; request size limit
- **Rate limiting** on login/registration, the contact form and the API in general
- Login does not reveal whether an email exists
- **SSRF protection**: link checks and feed imports refuse private/internal addresses and re-check redirects
- External links open with `rel="noopener noreferrer"`
- Respect for external sites: only feeds/APIs you are permitted to use are imported
- HTTPS and backups: provided by the hosting (Render/Netlify/Supabase); see below

---

## 7. Deploying online

### Option A – one service (simplest)

The Express server also serves the built React app, so you only host one thing (for example on **Render** or
**Railway**) plus the database on **Supabase**.

1. Push this repository to GitHub.
2. On Supabase, create a project and copy the connection URI.
3. On Render create a **Web Service** from the repo:
   - **Build command:** `npm run build`
   - **Start command:** `npm start`
   - **Environment variables:** `NODE_ENV=production`, `DATABASE_URL`, `DATABASE_SSL=true`,
     `JWT_SECRET` (long random string), `CLIENT_URL` (your Render URL, e.g. `https://namibia-job-hub.onrender.com`)
4. Once, from your computer (with `server/.env` pointing to the Supabase database):
   `npm run db:setup` and `npm run create-admin -- ...` (inside `server/`).

The root `package.json` provides `npm run build` (installs and builds both parts) and `npm start`.

### Option B – separate frontend and backend

- **Backend** on Render as above, but set **Root directory** to `server`, build `npm install`, start `npm start`;
  set `CLIENT_URL` to the frontend's URL.
- **Frontend** on Netlify/Vercel: root directory `client`, build `npm run build`, publish `dist`, environment
  variable `VITE_API_URL=https://your-api.onrender.com/api`. Add a redirect rule so every path serves
  `index.html` (Netlify: a file `client/public/_redirects` containing `/*  /index.html  200`).

Free hosting plans may "sleep" when idle, so the first request after a break can take about 30 seconds.

---

## 8. Ideas for later (from the proposal's roadmap)

Email or browser alerts for new vacancies, favourite platforms, advanced vacancy search, analytics on popular
platforms, verified badges, premium listings.
