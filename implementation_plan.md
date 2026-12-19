# implementation_plan.md — PotholeMap (v1)

**Owner:** Utkarsh Dubey  
**Specs:** `requirements.md` (v1) & `PROJECT_RULES.md`  
**Status:** Approved by Owner — v1 Complete + UI/UX Redesign (Q2 Override Active)

---

## 1. Resolved Decisions Summary (Q1–Q13)

| #       | Decision & Implementation Impact                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Q1**  | **Auth & CSRF:** JWT stored in an `HttpOnly` cookie (`Secure` in prod, `SameSite=Lax`, `maxAge: 3600000` / 1 hr). No refresh tokens in v1; session restored on page load via `GET /api/auth/me`. State-changing requests (`POST`, `PATCH`, `DELETE`) enforce an `Origin` header allowlist check (plus custom header `X-Requested-With` fallback/defense-in-depth). Explained in `docs/learning/phase-1.md`.                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| **Q2**  | **Design System & Accessibility (Overridden via `ui-ux-pro-max`):** Civic Slate & Cobalt Glass — `#F8FAFC` canvas, `#FFFFFF` elevated cards (`12px`–`16px` radius) and frosted glass nav/map HUD (`backdrop-blur-md`), `#0F172A` primary ink, `#475569` muted ink, `#2563EB` primary cobalt (`hover #1D4ED8`), `#C2410C` accent CTA (`hover #9A3412`). `Plus Jakarta Sans` typography with system-ui fallback and `tabular-nums`. `4px`/`8px` spacing scale, high-contrast `:focus-visible` rings, `scroll-padding-top`, and `prefers-reduced-motion` support. WCAG 2.1 AA contrast verified for every foreground/background pair; status (`#DC2626` rose-red / `#D97706` amber / `#059669` emerald) and severity (`sky` -> `indigo` -> `orange` -> `crimson`) always differentiated by SVG icon, text label, and distinct map pin shapes—never color alone. |
| **Q3**  | **Uploads:** Signed direct-to-Cloudinary upload. `/api/uploads/sign` generates a short-lived signature constrained to an upload folder (`potholemap/reports` or `potholemap/completions`), allowed formats (`jpg,png,webp`), and max file size (`5242880` bytes). Server also validates the returned Cloudinary asset metadata (account cloud name, folder prefix, format, byte size) via Cloudinary Resource API before persisting `photoUrl` / `completionPhotoUrl`. Rate-limited via Mongo TTL. Orphaned uploads are documented as a known v1 limitation.                                                                                                                                                                                                                                                                                                 |
| **Q4**  | **Vercel Monolith Layout:** Single Vercel project. `client/` builds to `client/dist`. Root `vercel.json` routes `/api/(.*)` to `api/index.js` (which imports the exported Express `app` from `server/app.js`), and rewrites all other routes `/(.*)` to `/index.html` (SPA fallback). Verified via skeleton deploy at Phase 1 gate.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| **Q5**  | **Serverless State & Rate Limiting:** Two MongoDB TTL collections: `RateLimitEvent` (expires automatically via TTL index) for `/api/auth/login`, `/api/auth/register`, `/api/uploads/sign`, and `POST /api/reports`; `GeocodeCache` (TTL 30 days) for rounded coordinates. Client IP extracted safely using `trust proxy` (`1` hop on Vercel) + `req.ip`. No distributed lock for Nominatim's 1 req/s rate limit (documented limitation).                                                                                                                                                                                                                                                                                                                                                                                                                    |
| **Q6**  | **Roles:** `citizen` and seeded `admin` only (`seed:admin` script reading env vars).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| **Q7**  | **Location Metadata:** Store both `city` (nullable string from Nominatim) and `locationSource` (`'device'` or `'manual'`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| **Q8**  | **Bcrypt Verification:** Test native `bcrypt` on Vercel during the Phase 1 skeleton deploy. Do not switch to `bcryptjs` without explicit owner approval.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| **Q9**  | **Passwords & Upvotes:** Password length: min **8 characters**, max **72 bytes** (enforced in Zod via `Buffer.byteLength(val, 'utf8') <= 72` to prevent silent bcrypt truncation). Self-upvotes blocked on the server (`report.submittedBy.toString() !== req.user.id`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| **Q10** | **Testing DB:** `mongodb-memory-server` for all Vitest + Supertest suites; never connects to Atlas.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| **Q11** | **README Motivation:** Placeholder section in Phase 4 README until the owner writes their personal motivation.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| **Q12** | **Query Caps & Bbox Proposal:** `/api/reports/nearby` default `25m`, max `1000m`. List endpoint (`GET /api/reports`) default `20`, max `50`. **Proposed `bbox` map query cap:** **200 markers** (`MAP_BBOX_MAX_LIMIT = 200`), sorted by newest/highest severity, returning a slim payload: `{ _id, location: { coordinates }, status, severity, issueType }` (~120 bytes/item, <25 KB total).                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| **Q13** | **Geocoding Resilience:** Nominatim timeout (4s) or error never fails report creation; sets `areaName: null, city: null`, and UI displays `"Unknown area"`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |

---

## 2. Repository & Vercel Layout (Q4)

```text
potholemap/
├── api/
│   └── index.js                 # Vercel serverless entry: imports & exports server/app.js
├── client/                      # Vite + React 18 + Tailwind CSS (JSX)
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── index.css            # Tailwind directives + focus-visible accessibility rules
│       ├── api/                 # Fetch wrapper (credentials: 'include', Origin/X-Requested-With)
│       ├── context/             # AuthContext (session restore via GET /api/auth/me)
│       ├── components/          # Layout, Navbar, ProtectedRoute, Badges, Modals, Map, Forms
│       └── pages/               # Home/Map, Login, Register, SubmitReport, ReportDetail, AdminDashboard
├── server/                      # Express monolith (ES Modules)
│   ├── package.json
│   ├── app.js                   # Express app factory/export (no app.listen)
│   ├── index.js                 # Local dev entry (connects DB + app.listen)
│   ├── seed.js                  # CLI script (npm run seed:admin)
│   ├── config/
│   │   ├── db.js                # Global cached Mongoose connection for serverless
│   │   ├── constants.js         # Radii, page limits, bbox cap (200), file limits, timeouts
│   │   └── env.js               # Startup validation of required environment variables
│   ├── middleware/
│   │   ├── authMiddleware.js    # Verify HttpOnly JWT cookie, attach req.user
│   │   ├── roleMiddleware.js    # Require 'citizen' or 'admin'
│   │   ├── csrfMiddleware.js    # Verify Origin / X-Requested-With on state-changing routes
│   │   ├── rateLimitMiddleware.js # Mongo TTL-backed limiter per IP + route key
│   │   ├── validateMiddleware.js  # Zod schema validation wrapper
│   │   └── errorMiddleware.js   # Consistent JSON error handler (no stack traces in prod)
│   ├── models/
│   │   ├── User.js
│   │   ├── Report.js            # Includes 2dsphere index on location
│   │   ├── RateLimitEvent.js    # TTL index on expireAt
│   │   └── GeocodeCache.js      # TTL index on expireAt
│   ├── services/
│   │   ├── authService.js
│   │   ├── uploadService.js     # Cloudinary signature generation + post-upload asset verification
│   │   ├── geocodingService.js  # Nominatim reverse geocoding + Mongo cache + 4s timeout
│   │   └── reportService.js     # Create, $geoNear nearby check, bbox slim query, filters, stats, upvote
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── uploadController.js
│   │   └── reportController.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── uploadRoutes.js
│   │   └── reportRoutes.js      # Fixed routes (/nearby, /stats) declared BEFORE /:id
│   ├── validators/
│   │   ├── authValidators.js
│   │   ├── uploadValidators.js
│   │   └── reportValidators.js
│   └── tests/
│       ├── setup.js             # mongodb-memory-server lifecycle
│       ├── auth.test.js
│       ├── reports.test.js
│       └── admin.test.js
├── docs/
│   ├── learning/
│   │   ├── phase-1.md
│   │   ├── phase-2.md
│   │   ├── phase-3.md
│   │   └── phase-4.md
│   ├── interview-prep.md
│   ├── api.md
│   └── screenshots/
├── .env.example
├── .eslintrc.cjs
├── .prettierrc
├── package.json                 # Root convenience scripts (dev, test, lint, seed:admin)
├── vercel.json                  # Build config + /api/* rewrite + SPA fallback rewrite
├── requirements.md
├── PROJECT_RULES.md
├── implementation_plan.md
└── task.md
```

---

## 3. Dependencies & One-Line Justifications

### Root (Dev & Orchestration)

- `concurrently`: Run Vite frontend and Express backend together in local dev with one command.
- `eslint` & `prettier` & `eslint-config-prettier` & `eslint-plugin-react`: Enforce code formatting and catch syntax/React bugs before commits.

### Server (`server/package.json`)

- `express`: Web framework for the REST API and Vercel serverless handler.
- `mongoose`: MongoDB ODM for schemas, validation, `2dsphere` indexes, and aggregations.
- `jsonwebtoken`: Sign and verify 1-hour JWTs stored in HttpOnly cookies.
- `bcrypt`: Hash and compare user passwords securely (to be verified on Vercel in Phase 1).
- `cookie-parser`: Parse incoming `Cookie` headers for JWT extraction.
- `cors`: Restrict cross-origin access to the configured client origin in local dev/prod.
- `helmet`: Set baseline security HTTP headers.
- `zod`: Authoritative runtime schema validation for request bodies, params, and query strings.
- `cloudinary`: Official SDK for generating upload signatures and verifying uploaded asset metadata.
- `dotenv`: Load `.env` variables during local development and CLI seed runs.
- `vitest` (dev): Fast unit and integration test runner.
- `supertest` (dev): HTTP assertion library for testing Express endpoints without binding a port.
- `mongodb-memory-server` (dev): Spin up an isolated in-memory MongoDB instance for tests.

### Client (`client/package.json`)

- `react` & `react-dom` (v18): UI component library.
- `react-router-dom`: Client-side routing for map, auth, submission, detail, and admin views.
- `leaflet` & `react-leaflet`: Interactive OpenStreetMap rendering and custom status/severity pins.
- `zod`: Client-side form validation matching server rules for immediate user feedback.
- `tailwindcss`, `postcss`, `autoprefixer` (dev): Utility-first CSS configured with approved design tokens.
- `vite` & `@vitejs/plugin-react` (dev): Fast frontend bundler and dev server.

---

## 4. Phased Implementation Plan

### Phase 1: Skeleton, Auth, Security Baseline & Vercel Skeleton Deploy (Week 1)

- **Scope:**
  - Initialize root, `client/`, `server/`, `api/index.js`, `vercel.json`, `.env.example`, ESLint, Prettier, and Vitest + `mongodb-memory-server`.
  - Configure Tailwind with approved design tokens (`#F8FAFC` slate canvas, `#0F172A` ink, `#2563EB` cobalt primary, `#C2410C` accent CTA, frosted glass surfaces, status/severity badge utilities with verified WCAG AA contrast).
  - Build `server/config/db.js` (cached global Mongoose connection), `User` model, `RateLimitEvent` TTL model, `csrfMiddleware` (`Origin` check), `rateLimitMiddleware`, `authMiddleware`, and `roleMiddleware`.
  - Implement `/api/health`, `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`, and `server/seed.js` (`seed:admin`).
  - Build minimal React shell: accessible Navbar, Login page, Register page, `AuthContext` (hydrating via `GET /api/auth/me`), and role-aware route guards.
  - **Phase 1 Gate:** Run Vitest auth & RBAC tests, run lint, deploy skeleton to Vercel, verify `GET /api/health`, verify `bcrypt` registration/login on live Vercel function, write `docs/learning/phase-1.md`, and stop for owner approval.

### Phase 2: Direct Uploads, Geocoding, Duplicate Detection & Live Map (Week 2)

- **Scope:**
  - Verify Cloudinary signed upload parameters vs. server-side post-upload asset verification (`cloudinary.api.resource`).
  - Build `Report` model (`2dsphere` index on `location`, `city`, `locationSource`, `issueType`, `severity`, `status`, `photoUrl`) and `GeocodeCache` TTL model.
  - Implement `POST /api/uploads/sign` (auth-gated, rate-limited) and `uploadService.verifyAsset()`.
  - Implement `geocodingService.js` (Nominatim reverse geocode, `User-Agent` from env var—**ask owner before starting Phase 2**, 4s timeout, Mongo TTL cache, graceful `null` fallback).
  - Implement `POST /api/reports`, `GET /api/reports/nearby` (`$geoNear`, default 25m, max 1000m), `GET /api/reports` (paginated list default 20/max 50 + slim `bbox` mode capped at 200), and `GET /api/reports/:id`.
  - Build Frontend: Leaflet map with distinct status/severity SVG markers + non-color badges, Report Submission form (browser geolocation + manual pin fallback, client validation, direct Cloudinary upload, duplicate warning modal), and Report Detail page.
  - **Phase 2 Gate:** Add report creation, validation, and `$geoNear` duplicate tests; run lint/tests; write `docs/learning/phase-2.md`; stop for owner approval.

### Phase 3: Admin Dashboard, Filters, Completion Photos, Stats & Upvotes (Week 3)

- **Scope:**
  - Implement `GET /api/reports/stats` (admin-only Mongo aggregation: counts by status, top areas, current month count).
  - Implement `PATCH /api/reports/:id/status` (admin-only, optional `completionPhotoUrl` verified via `uploadService`, sets/clears `resolvedAt`, allows reopening).
  - Implement `DELETE /api/reports/:id` (admin-only).
  - Implement `POST /api/reports/:id/upvote` (citizen-only, `$addToSet`, blocks self-upvotes on server) — built last after dashboard and filters work.
  - Build Frontend: Filter bar (area, issueType, status, severity) synced with both Map and accessible List view; Admin Dashboard (stat cards, report management table, status update + completion photo upload modal, delete confirmation modal); Upvote button with accessible count.
  - **Phase 3 Gate:** Add admin status update, delete, stats, and upvote uniqueness/self-upvote tests; run lint/tests; write `docs/learning/phase-3.md`; stop for owner approval.

### Phase 4: Production Hardening, Docs & Interview Prep (Week 4)

- **Scope:**
  - Production Vercel + Atlas checklist: least-privilege DB user, strict production `CORS_ORIGIN`, `NODE_ENV=production` secure cookies, run `seed:admin` against production DB.
  - Accessibility & security audit (keyboard focus traps on modals, contrast check, error response sanitization).
  - Write `docs/api.md` and `README.md` (architecture diagram, local setup steps, badges, screenshots, and placeholder for Q11 "Why I built this" for owner input).
  - Write `docs/interview-prep.md` (architecture Q&A, serverless trade-offs, security decisions, and draft resume bullets strictly matching verified v1 features).
  - **Phase 4 Gate:** Final test & lint pass, live deployment smoke test, owner review.

---

## 5. Serverless Risks & Mitigations

1. **Cold-start DB connection spikes:** Mitigated by caching the Mongoose connection promise on `globalThis._mongooseCache` in `server/config/db.js`.
2. **Vercel ~4.5 MB body payload limit:** Mitigated by direct browser-to-Cloudinary uploads; Express only handles lightweight JSON payloads (<10 KB).
3. **Ephemeral memory across serverless instances:** Mitigated by storing rate-limit counters and geocode cache entries in MongoDB TTL collections instead of in-memory `Map` objects.
4. **Nominatim 1 req/s policy without distributed locks:** Mitigated by caching rounded coordinates (`~11m` precision) in MongoDB for 30 days, enforcing a 4s `AbortSignal.timeout`, and documenting single-instance rate limits as a known v1 trade-off.
5. **Native `bcrypt` compilation mismatch on Vercel Linux runtime:** Mitigated by deploying a live skeleton at the Phase 1 gate and testing registration/login immediately before proceeding to Phase 2.

---

## 6. Test Plan (Vitest + Supertest + `mongodb-memory-server`)

- **Phase 1 (`auth.test.js`):**
  - Register citizen succeeds; `passwordHash` omitted from response; registering with `role: 'admin'` is rejected or stripped to `citizen`.
  - Password < 8 chars or > 72 UTF-8 bytes rejected.
  - Login sets `HttpOnly` cookie; `GET /api/auth/me` returns user; `POST /api/auth/logout` clears cookie.
  - State-changing request with disallowed `Origin` is rejected (`403`).
  - Protected routes reject unauthenticated (`401`) and non-admin (`403`) requests.
- **Phase 2 (`reports.test.js`):**
  - Create report succeeds with valid mocked/verified Cloudinary URL and stores GeoJSON `[lng, lat]`, `city`, and `locationSource`.
  - Invalid coordinates, unverified external image URLs, or missing required fields return `400`.
  - Nominatim failure/timeout still creates report with `areaName: null, city: null`.
  - `GET /api/reports/nearby` returns `open`/`in_progress` reports within 25m and excludes `resolved` or distant reports.
  - `GET /api/reports?bbox=...` returns slim payload capped at 200 items.
- **Phase 3 (`admin.test.js`):**
  - Admin can update status (`open` -> `in_progress` -> `resolved` with `completionPhotoUrl`) and `resolvedAt` populates; reopening clears `resolvedAt`.
  - Citizen attempting `PATCH /:id/status` or `DELETE /:id` receives `403`.
  - `POST /:id/upvote` increments once per user (`$addToSet` idempotency) and returns `400`/`403` on self-upvote.
