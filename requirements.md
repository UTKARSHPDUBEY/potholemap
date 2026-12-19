# PotholeMap — Crowdsourced Road Issue Reporter
## requirements.md (v1 spec)

**Owner:** Utkarsh Dubey | **Sources:** PotholeMap Roadmap v2.0 + implementation decisions made after review
**Read together with:** `PROJECT_RULES.md` (tool-agnostic rules for whichever AI coding agent is used)

> Where this file and the roadmap differ, **this file wins**. Every deviation is listed in section 4.
> Anything not specified here, or listed in section 15, must be **asked, never invented**.

---

## 1. Concept

A civic-tech web app where citizens photograph and pin road issues (potholes, broken streetlights, open manholes, waterlogging) on a live map. Reports are tracked publicly (Open → In Progress → Resolved). A seeded admin manages reports and closes them with an "after" photo, creating an accountability loop.

Works from any mobile browser (no app install). City-agnostic: configurable map center, no hardcoded city or ward system.

## 2. Goals and non-goals

**Goals**
1. A deployed, working, public v1 (Phases 1–4 below).
2. **The owner must fully understand every part of the project.** This is a resume project; the owner must be able to explain and defend all of it in an interview. Understanding is a first-class requirement, not a nice-to-have (see `PROJECT_RULES.md` section 6).
3. Clean, readable, conventional code and a strong README.

**Non-goals (v1):** official municipal ward detection, per-ward admin permissions, email notifications, microservices, Docker, PWA/offline, ML, heatmaps, SMS, CI/CD.

## 3. Users and roles

| Role | v1 | Can do |
|---|---|---|
| Visitor | Yes | View public map, report list, report detail |
| Citizen | Yes | Register/login, create report, view own reports, upvote (if built) |
| Admin | Yes (seeded only) | See all reports, update status (including reopen), upload completion photo, delete spam/invalid reports, view stats |
| Ward admin | **v1.5** | Scoped by stable ward ID (not free-text area) |

Citizens **cannot** edit, delete, or reopen reports in v1. No public admin registration; admins are created only by the seed script.

## 4. Changes from Roadmap v2.0

| Roadmap v2.0 | This spec | Reason |
|---|---|---|
| Docker + Docker Compose (Week 4) | **Removed** from v1 | Hosting on Vercel; local dev via npm scripts |
| Deploy on Render | **Vercel** (frontend + Express as one serverless function) + MongoDB Atlas | Owner's hosting choice |
| Photos uploaded through Express (Multer + Cloudinary) | **Default: signed direct-to-Cloudinary upload** (Q3) | Vercel's ~4.5 MB request body limit is below the 5 MB photo rule |
| Roles: citizen / ward_admin / superadmin | v1: **citizen / admin** (seeded, all reports); `ward_admin` in v1.5 | Free-text area matching is not a safe authorization boundary |
| `User.areaName` | Removed from v1 | Only needed for `ward_admin` |
| `DELETE /:id` needs superadmin | Needs **admin** | Only one admin tier in v1 |
| Nodemailer email (Week 4) | **v1.5** | Must not delay the deploy |
| Ward microservice (Week 4, "if time") | **v1.5** | Deploy the monolith first |
| "Ward routing" wording | Field is `areaName` (a locality label). **Never claim official ward detection** | Nominatim returns an address, not a ward assignment |
| README "`docker-compose up`" | README gives plain local setup steps | No Docker |
| Interview talking points about 3-level roles and microservice extraction | **Only usable once those are actually built** | Resume claims must match reality |

## 5. Tech stack (fixed — no substitutions without approval)

| Layer | Choice |
|---|---|
| Language | **Plain JavaScript (ES modules)**, no TypeScript |
| Frontend | React 18 + Vite, JSX, Tailwind CSS |
| Map | Leaflet + React-Leaflet (OpenStreetMap tiles, with required attribution) |
| Backend | Node.js + Express, single monolith |
| Database | MongoDB Atlas + Mongoose (2dsphere index) |
| Auth | JWT + password hashing (`bcrypt`; **`bcryptjs` if native builds fail on Vercel**, see Q8), role-based middleware |
| Uploads | Cloudinary via **signed direct upload from the browser** (default, see Q3). Multer (memory storage) only if Q3 is resolved differently |
| Geocoding | Nominatim (behind `geocodingService.js`) |
| Validation | Zod (or equivalent), client and server |
| Quality | ESLint + Prettier; Vitest + Supertest |
| Hosting | Vercel (static frontend + Express as one serverless function) + MongoDB Atlas |
| VCS | Git + GitHub, Conventional Commits |

OpenCage is a possible future provider only; not a dependency now.

## 6. Architecture

```
React (Vite)  ->  Express API (one Vercel serverless function)  ->  MongoDB Atlas
                        |-> Cloudinary (photos)
                        |-> Nominatim (reverse geocoding, server-side only)
```

Layers in `server/`: routes -> controllers -> services -> models. Business logic (geocoding, duplicate check, stats) lives in services, not in route handlers.

### 6.1 Serverless constraints (must shape the code)
These are real consequences of hosting Express on Vercel functions:

1. **Export the Express `app` separately from `app.listen`.** Local dev starts a normal server; Vercel imports the exported app.
2. **Cache the Mongoose connection** across invocations (global), or every request reconnects.
3. **No persistent disk:** any server-side file handling must use memory storage. The default plan avoids sending photos through the function at all (Q3).
4. **Request body limit (about 4.5 MB on Vercel Functions; verify current docs).** This conflicts with a 5 MB photo limit. **Photos that can exceed ~4 MB must never pass through the Express function.** See Q3 and 9.2.
5. **Execution time limits:** every external call (Nominatim, Cloudinary) needs a timeout; handlers must stay fast.
6. **In-memory state is per-instance** (rate-limit counters, caches). It is not shared across invocations. See Q5.
7. **Atlas network access:** Vercel uses dynamic IPs, so Atlas will need to allow all IPs (`0.0.0.0/0`). Compensate with a strong DB user password, a least-privilege DB user, and secrets only in environment variables.
8. **Same-origin API** (`/api/*` on the same Vercel domain) is preferred; it simplifies CORS and cookies. Final layout is Q4.

## 7. Data model

### Report
| Field | Type | Rules |
|---|---|---|
| `_id` | ObjectId | auto |
| `issueType` | String enum | pothole, streetlight, manhole, waterlogging, other. Required |
| `severity` | String enum | low, medium, high, critical. Set by citizen. Required |
| `description` | String | Optional, max 500 chars |
| `photoUrl` | String | Cloudinary URL. Required. Server must validate it belongs to the app's Cloudinary account and expected folder |
| `completionPhotoUrl` | String | Optional; admin, on resolve |
| `location` | GeoJSON Point | `[lng, lat]`. Required. **2dsphere index** |
| `areaName` | String | From Nominatim, auto-filled. A locality label, not an official ward |
| `city` | String | From Nominatim, auto-filled. Null if geocoding fails |
| `locationSource` | String enum | `device` or `manual`. Set by the location flow; server validates the enum |
| `status` | String enum | open, in_progress, resolved. Default open |
| `submittedBy` | ObjectId -> User | Required |
| `upvotes` | ObjectId[] -> User | Default []. Unique per user via `$addToSet` |
| `createdAt` / `updatedAt` | Date | Mongoose timestamps |
| `resolvedAt` | Date | Null unless status is resolved |

`city` and `locationSource` are approved (Q7). If geocoding fails, `areaName` and `city` are null and the UI shows "Unknown area".

### User
`name` (required), `email` (unique, validated), `passwordHash` (bcrypt/bcryptjs hash; never returned in any response), `role` (enum: citizen, admin; default citizen), `createdAt`.

## 8. API (base `/api`)

**Auth — `/api/auth`**
| Method | Path | Auth | Notes |
|---|---|---|---|
| POST | `/register` | none | `{name,email,password}` -> citizen only |
| POST | `/login` | none | Sets the HttpOnly JWT cookie (1 hour expiry), per Q1 |
| POST | `/logout` | JWT | Clears the auth cookie. Required because JavaScript cannot clear an HttpOnly cookie. State-changing, so CSRF-checked |
| GET | `/me` | JWT | Current user |

**System — `/api`**
| Method | Path | Auth | Notes |
|---|---|---|---|
| GET | `/health` | none | Liveness check for deploy verification. Returns `{"ok":true}` only; no DB access, no secrets, no version or environment info |

**Reports — `/api/reports`** (declare fixed paths **before** `/:id`)
| Method | Path | Auth | Notes |
|---|---|---|---|
| GET | `/nearby` | none | `?lat=&lng=&radius=` — duplicate check. `radius` defaults to **25 m**, hard max **1,000 m**; validate lat/lng/radius |
| GET | `/stats` | admin | `?area=` — counts by status, top areas, this month (aggregation) |
| POST | `/` | citizen | JSON: `photoUrl` (from a completed direct upload), lat, lng, issueType, severity, description. (If Q3 is resolved as Multer instead: multipart with the photo.) |
| GET | `/` | none | `?status=&issueType=&area=&severity=&bbox=&page=&limit=` — default page size **20**, hard max **50**. The map's `bbox` query is separate: slim payload (id, coordinates, status, severity) with its own cap, proposed in the plan |
| GET | `/:id` | none | Report detail |
| PATCH | `/:id/status` | admin | `{status}` + optional `completionPhotoUrl` (from a direct upload). Sets/clears `resolvedAt` |
| POST | `/:id/upvote` | citizen | `$addToSet`; one upvote per user |
| DELETE | `/:id` | admin | Spam/invalid only |

**Uploads — `/api/uploads`** (only if Q3 = direct upload)
| Method | Path | Auth | Notes |
|---|---|---|---|
| POST | `/sign` | citizen or admin | Returns a short-lived Cloudinary upload signature. Constrains folder, allowed formats, and max size. Rate limited |

`area=` is a display filter only, **never** an authorization boundary.

Ward service (`/api/ward/detect`) is v1.5, not in v1.

## 9. Feature rules

### 9.1 Location capture
1. Request browser geolocation first.
2. If denied or unavailable, the user **drops a pin manually** and confirms it.
3. The UI must state clearly whether the location came from the device or from a manual pin.
4. **No EXIF GPS extraction in v1.** Never force location permission.

### 9.2 Photos
- Report: **1 required** photo. Completion: **1 optional** photo (admin, on resolve).
- Max **5 MB**, formats **JPG, PNG, WebP**. Check type and size on the client for fast feedback, and **enforce them again outside the browser** (signed-upload parameters / Cloudinary upload preset, plus validating the returned asset's metadata). Never trust the file extension alone.
- **Default upload flow (pending Q3):** (1) browser requests a signature from `/api/uploads/sign` (authenticated users only); (2) browser uploads the photo straight to Cloudinary; (3) browser sends the report with the returned URL; (4) server validates the URL/asset (own account, expected folder, allowed type, size) before saving. Photos never pass through the Express function.
- The agent must explain this flow in the Phase 2 learning note.

### 9.3 Reverse geocoding (Nominatim)
- All calls in `server/services/geocodingService.js` so the provider is replaceable.
- Follow the usage policy: identifiable `User-Agent`, max 1 request/second, **no request per map movement**, cache where appropriate, keep OpenStreetMap attribution visible.
- Called once, on report submission, server-side.
- Result is stored as `areaName` and `city`. Geocoding failure or timeout **must not block a submission** (store null, show "Unknown area"). Confirmed (Q13).

### 9.4 Duplicate detection
- On submit, call `/api/reports/nearby` before the final POST.
- MongoDB `$geoNear` aggregation (must be the **first** stage; needs the 2dsphere index): open and in_progress reports within **25 m** (configurable constant).
- If found: modal "Similar issue reported Xm away" with **View existing** or **Submit anyway**. If none: submit normally.

### 9.5 Lifecycle and permissions
`open -> in_progress -> resolved`. Admin may also change or reopen a status when operationally necessary. Citizens: create and view own reports only (see section 3).

### 9.6 Search, filters, upvote, stats
- Filters: area, issue type, status, severity. Results also viewable as a list (map-only data must be reachable without the map).
- Upvote: v1 feature, **non-blocking**, built after the admin dashboard and filters work.
- Stats: admin only; open/in-progress/resolved counts, top areas, this month.

## 10. Design system
The agent **proposes** one (palette, typography, spacing, status and severity treatments) and **waits for approval** before building UI beyond a bare skeleton. Requirements:
- Mobile-first; works on mobile, tablet, desktop.
- Status colors (illustrative: open red, in progress amber, resolved green) must pass contrast checks and **never be the only signal** (also use icon or text).
- Distinct severity badges; clear map marker icons; consistent look across citizen and admin views; visible loading, empty, and error states.

## 11. Quality bars

**Accessibility (WCAG 2.1 AA-oriented):** labeled form fields, full keyboard navigation, visible focus, sufficient contrast, alt text, non-color status cues, accessible modal (focus trap, Esc to close).

**Performance:** no arbitrary Lighthouse gate. Start with pagination and a bounded map query (bbox). Add marker clustering only when visible report counts need it. Measure after the core works.

**Security:** input validation on server (authoritative) and client; role middleware on every protected route; password hashing (bcrypt/bcryptjs); passwords and tokens never logged or returned; rate limiting on sensitive endpoints (login, register, submit) within serverless limits (Q5); CORS restricted to the app's origin; secrets only via environment variables.

**Testing (Vitest + Supertest, isolated test DB):** at minimum
1. Registration and login
2. Unauthorized access to protected endpoints
3. Report creation and validation
4. Admin status updates
5. Duplicate detection query
6. Upvote uniqueness

**Errors:** consistent JSON error shape, meaningful HTTP status codes, no stack traces in production responses.

## 12. Phases (match Roadmap v2.0 weeks)

| Phase | Roadmap label | Scope | Exit criteria |
|---|---|---|---|
| **1 (Week 1)** | Auth Done | Vite + Express + Atlas setup; Git repo, ESLint/Prettier/Vitest config; approved design tokens in Tailwind; User schema + password hashing (bcrypt, or bcryptjs if it fails on Vercel); register/login/logout/`/me` with HttpOnly cookie + CSRF checks; role middleware (citizen/admin); rate limiting on login/register (Mongo TTL); `seed:admin` script (credentials from env); basic React layout + auth pages; **skeleton deploy** at the gate (`vercel.json`, `api/index.js`, SPA fallback) | Auth works end to end; protected routes enforced; seeded admin can log in; skeleton live on Vercel and bcrypt verified there |
| **2 (Week 2)** | Map Live | Report schema (GeoJSON, severity, issueType); create/list/detail APIs + `/nearby`; Cloudinary signed direct upload (`/api/uploads/sign` + asset validation; Multer only if Q3 says so); Nominatim integration; duplicate detection; submission form (geolocation + manual pin); Leaflet map with status-colored markers | Citizen submits a report with photo + GPS; map shows all reports; duplicate warning works |
| **3 (Week 3)** | Dashboard | Admin dashboard API and UI; status PATCH; completion photo on resolve; search/filter endpoints + UI; delete; stats aggregation + stat cards; upvote (last, non-blocking) | Admin manages reports; filters work; stats visible; upvotes work |
| **4 (Week 4)** | Deployed | Production deploy hardening (Atlas access and least-privilege DB user, production env vars, production Origin allowlist, seed the production admin from env credentials); README with demo GIF/screenshots and architecture diagram; API documentation; final security and accessibility pass; `docs/interview-prep.md` | Live URL; README complete; tests pass |
| **v1.5** | (post-deploy) | Nodemailer status emails; `ward_admin` with stable ward IDs; ward-routing microservice extraction | Only after Phase 4 is accepted |
| **Stretch** | | GeoJSON ward detection (turf.js), heatmap, PWA, ML tagging, Twilio, CI/CD, superadmin user-management UI | Not planned |

Each phase ends with a **phase gate**: tests pass, `task.md` updated, learning note written, owner review and approval (see `PROJECT_RULES.md`).

## 13. Repository and configuration

```
potholemap/
├── client/
├── server/            # routes, controllers, services, models, middleware, seed.js
├── docs/              # architecture diagram, screenshots, learning/, interview-prep.md, api docs
├── requirements.md
├── PROJECT_RULES.md
├── implementation_plan.md   # created by the agent
├── task.md                  # created by the agent
├── .env.example       # placeholder names only
├── package.json       # convenience scripts only (no workspaces, no Turborepo)
└── README.md
```

Vercel config files and any root `api/` entry are decided in Q4. `ward-service/` appears only in v1.5. Environment variable names go in `.env.example` with **placeholders only**; real values are never invented or committed.

## 14. Documentation deliverables and resume alignment

- **README must-haves:** live demo link, demo GIF/screenshots (map, submission flow, admin dashboard), architecture diagram, local setup steps, tech badges, "Why I built this" (short draft for the owner's approval; the owner's real motivation is Q11).
- **Statistics** (for example road-death figures from the roadmap) may appear in the README or UI **only with a source the owner has verified**; otherwise omit them.
- **Learning notes:** `docs/learning/phase-N.md` after each phase, and `docs/interview-prep.md` at the end (details in `PROJECT_RULES.md`).
- **Resume claims** must match what is built and verified. Talking points from the roadmap that depend on v1.5 features are off-limits until those features exist.

## 15. Resolved decisions and remaining open items

All of Q1-Q13 were answered by the owner. **Do not re-open them; changing one needs owner approval.**

| # | Decision |
|---|---|
| Q1 | **HttpOnly cookie** (`Secure` in production, `SameSite=Lax`) plus an Origin check or required custom header on state-changing requests (CSRF). 1-hour expiry, no refresh in v1; the session is restored via `GET /me` |
| Q2 | **Approved design system (updated per owner override via `ui-ux-pro-max`):** Civic Slate & Cobalt Glass — light canvas `#F8FAFC`, elevated white `#FFFFFF` cards (`12px`–`16px` radius) and frosted glass surfaces (`rgba(255,255,255,0.86)` + backdrop blur), primary ink `#0F172A`, muted ink `#475569`, brand primary cobalt `#2563EB` (`hover #1D4ED8`), accent CTA `#C2410C` (`hover #9A3412`); `Plus Jakarta Sans` font with system-ui fallback; `4px`/`8px` spacing rhythm; high-contrast focus rings (`#2563EB` light / `#60A5FA` dark) + `scroll-padding-top`; status rose-red/amber/emerald and severity sky->indigo->orange->crimson always paired with distinct SVG icons, text labels, and map pin shapes. **Conditions:** verify WCAG 2.1 AA contrast (`>= 4.5:1` text) for every color pair on its real background; respect `prefers-reduced-motion`; status and severity must also differ by icon, text and marker shape |
| Q3 | **Signed direct-to-Cloudinary upload.** Vercel's 4.5 MB limit verified. Before coding, confirm what signing/preset can enforce vs what needs post-upload asset validation; rate limit the sign endpoint; orphaned uploads are a documented v1 limitation |
| Q4 | **One Vercel project:** `client/` Vite app (output `client/dist`), root `vercel.json` routing `/api/*` to `api/index.js` (imports the exported app from `server/app.js`), plus an SPA fallback for non-API routes |
| Q5 | **Mongo TTL collections** for rate-limit events (login, register, sign, submit) and the geocode cache. No distributed lock for Nominatim's 1 req/s (documented limitation). Handle client IP correctly behind Vercel's proxy |
| Q6 | Roles: **citizen** and seeded **admin** only |
| Q7 | Store **both** `city` and `locationSource` |
| Q8 | Skeleton deploy at the **Phase 1 gate**; test `bcrypt` on Vercel; ask before switching to `bcryptjs` |
| Q9 | Password minimum 8 and a maximum (bcrypt uses only the first 72 bytes); **no self-upvotes**, enforced on the server |
| Q10 | **mongodb-memory-server** for tests; never Atlas |
| Q11 | **Open (placeholder).** README "Why I built this" is written by the owner in Phase 4; do not invent it |
| Q12 | `/nearby` default 25 m, max 1,000 m; list pages default 20, max 50; map bbox query has its own cap and slim payload |
| Q13 | Geocoding failure never blocks submission; `areaName`/`city` null, UI shows "Unknown area" |

**Still open:** Q11 (README motivation, Phase 4); the Nominatim User-Agent contact value (env var; owner supplies it when Phase 2 configuration starts); any `bcrypt` -> `bcryptjs` switch (owner approval after the Vercel test).
