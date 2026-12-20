# Namibia Industry Opportunity Connect

A public directory of Namibia’s recruitment and job vacancy websites. Visitors discover platforms in one place; platform owners list their sites and respond to reviews; administrators approve everything before it goes public.

**Stack:** React (Vite) · Node.js + Express · PostgreSQL · JWT · bcrypt · Cloudinary · Claude API (interview prep)

## Features
- Directory with search and category filters. Only **admin-approved** platforms are shown.
- Two public roles: **job seeker** and **platform owner**. Admins are created by the developer only (no public admin signup).
- **Ratings & reviews**: only logged-in job seekers can review (one per platform, editable). Platform owners see ratings and **reply** to reviews of their own platforms.
- **“N new” badge** on a platform card when its owner posts a vacancy; opening the platform clears it for that viewer.
- Platform logos uploaded to **Cloudinary**.
- **Interview preparation AI**: prep pack or mock interview with feedback.
- Separate **Admin console** (approve / reject with reason / remove / add platforms).

## Project structure
```
backend/   Express API (src/routes, src/middleware, src/utils), db/schema.sql, scripts/create-admin.js
frontend/  React app (src/pages, src/components, src/context)
```

## Setup
Requirements: Node 18+, PostgreSQL 14+, a Cloudinary account, an Anthropic API key (for interview prep).

```bash
# 1. Database
createdb namibia_job_hub

# 2. Backend
cd backend
cp .env.example .env        # fill in DATABASE_URL, JWT_SECRET, Cloudinary and Anthropic keys
npm install
npm run db:init             # creates tables and categories
ADMIN_EMAIL=you@example.com ADMIN_NAME="Your Name" ADMIN_PASSWORD='a-strong-passphrase' npm run admin:create
npm run dev                 # http://localhost:5000

# 3. Frontend (new terminal)
cd frontend
npm install
npm run dev                 # http://localhost:5173 (proxies /api to the backend)
```
Log in with the admin account to reach `/admin`. Add platforms there, or register a platform owner and approve their submission.

## API
| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | /api/auth/register | public | Create job seeker or platform owner account |
| POST | /api/auth/login | public | Log in, returns JWT |
| GET | /api/auth/me | logged in | Current user |
| GET | /api/categories | public | Categories with approved counts |
| GET | /api/platforms?category=&q= | public | Approved platforms (+ new-vacancy badge if logged in) |
| GET | /api/platforms/:id | public | Platform detail + vacancies (clears badge) |
| GET | /api/platforms/mine | owner | Own platforms, any status |
| POST | /api/platforms | owner, admin | Submit (owner: pending, admin: approved). multipart with optional `logo` |
| POST | /api/platforms/:id/vacancies | owner of platform | Post a vacancy update |
| GET | /api/platforms/:id/reviews | public | List reviews |
| POST | /api/platforms/:id/reviews | job seeker | Create or update own review |
| PUT | /api/reviews/:id/reply | owner of platform | Reply to a review |
| GET | /api/admin/platforms?status= | admin | List by status |
| PUT | /api/admin/platforms/:id/approve | admin | Approve |
| PUT | /api/admin/platforms/:id/reject | admin | Reject with optional reason |
| DELETE | /api/admin/platforms/:id | admin | Remove (also deletes Cloudinary logo) |
| POST | /api/interview | logged in | `mode: "pack" \| "mock"` interview preparation |

## Security notes
- Passwords hashed with bcrypt (cost 12). JWTs are signed with `JWT_SECRET` (server refuses to start without a 32+ character secret).
- The user’s **current role is re-read from the database on every protected request**, so role changes apply immediately.
- Admin accounts can only be created with `npm run admin:create`; the register endpoint accepts only `job_seeker` and `platform_owner`.
- Helmet, CORS limited to `CLIENT_URL`, rate limits on auth and interview routes, parameterised SQL, https-only external links, image type/size checks (2 MB).
- The frontend stores the JWT in `localStorage` for simplicity. For stricter protection, move it to an httpOnly cookie with CSRF protection.
- Never commit `.env`.

## Project rules
- We list websites; we don’t copy their vacancies or branding without permission.
- Every listing has `last_verified_at`, set when an admin approves it. Re-verify links periodically.
- Verify each platform’s URL before approving it.

## Roadmap
Link monitoring (periodic checks that updates `last_verified_at`), email notifications and follow/subscribe, review moderation, analytics, featured listings, automated tests (Jest + Supertest).

## Deployment hints
Frontend: Vercel/Netlify (`npm run build`, set `VITE_API_URL` to the API address). Backend: Render/Railway/Fly (set all `.env` values and `DB_SSL=true` for hosted Postgres). Set `CLIENT_URL` to the deployed frontend origin.
