# task.md — PotholeMap

## Handoff Notes

- **Current Phase:** Phase 2 (Direct Uploads, Geocoding, Duplicate Detection & Map — Phase 2 Gate)
- **Current Item:** Phase 2 Gate — Owner review and approval before Phase 3
- **What is Done:**
  - **Phase 1 Complete & Approved:** Auth, security baseline, live Vercel skeleton deploy (`/api/health` + `bcrypt`).
  - **Phase 2 Implemented & Verified:**
    - Added `Report` (`2dsphere` index, `city`, `locationSource`, `upvotes`, `resolvedAt`), `GeocodeCache` (30-day TTL), and Phase 2 limits/timeouts in `server/config/constants.js` + `env.js`.
    - Implemented `POST /api/uploads/sign` (rate-limited, auth-gated) + `uploadService.verifyAsset()` (`cloudinary.api.resource` ownership, folder, format, 5 MB verification).
    - Implemented `geocodingService.js` (Nominatim `User-Agent`, 4s timeout, Mongo TTL cache on rounded coords, non-blocking `null` fallback).
    - Implemented `/api/reports` (`GET /nearby` `$geoNear` before `/:id`, `POST /` citizen-only, `GET /` paginated max 50 + `bbox` slim payload capped at 200 markers, `GET /:id`).
    - Built `IssueMap` (Leaflet + OSM attribution + distinct status shapes/icons & severity pips), `SubmitReportPage` (GPS + manual pin fallback, direct Cloudinary upload, native `<dialog>` duplicate modal), and `ReportDetailPage` (`"Unknown area"` fallback).
    - Added `server/tests/reports.test.js` (8 tests) alongside `server/tests/auth.test.js` (15 tests).
    - Wrote `docs/learning/phase-2.md`.
- **What is In Progress:** Stopped at Phase 2 Gate for owner review and approval before starting Phase 3.
- **Decisions Made & Why:**
  - HttpOnly cookie + `Origin` allowlist + `X-Requested-With` (Q1).
  - Direct-to-Cloudinary signed upload + post-upload verification via `cloudinary.api.resource` (Q3) to bypass Vercel's ~4.5 MB request body limit.
  - MongoDB TTL collections for `RateLimitEvent` and `GeocodeCache` (Q5).
  - Native `<dialog>` (`showModal()`) for the duplicate-issue modal for built-in top-layer, inert background, `Esc` dismissal, and focus restoration.
  - Check `/api/reports/nearby` before uploading to Cloudinary on submit to reduce orphaned uploads when a user chooses an existing report.
- **Open Questions:**
  - README "Why I built this" text (needed in Phase 4, Q11).
- **How to Run & Test Locally:**
  - Install: `npm run install:all`
  - Configure `.env` from `.env.example` (populate `MONGODB_URI`, `JWT_SECRET`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `NOMINATIM_USER_AGENT`, `ADMIN_*`)
  - Run dev: `npm run dev` | Run checks: `npm run lint`, `npm run format:check`, `npm test`, `npm run build`
- **Known Issues:** None blocking (remember to add `CLOUDINARY_*` and `NOMINATIM_USER_AGENT` env vars to Vercel before testing Phase 2 live).
- **Exact Next Step:** Owner reviews Phase 2, verifies live upload/map if desired, and approves moving to Phase 3 (Admin Dashboard, Filters, Completion Photos, Stats & Upvotes).

---

## Phase 1: Skeleton, Auth & Vercel Skeleton Deploy

- [x] Initialize Git repository, `.gitignore`, `.env.example`, root `package.json`, ESLint, and Prettier
- [x] Scaffold `client/` (Vite + React 18 + Tailwind CSS) with approved WCAG AA design tokens & system font stack
- [x] Scaffold `server/` (ES modules) and `api/index.js` + `vercel.json` (API routing + SPA fallback)
- [x] Implement `server/config/db.js` (cached global Mongoose connection) and `server/config/env.js`
- [x] Create `User` and `RateLimitEvent` (TTL) models
- [x] Implement `csrfMiddleware` (`Origin` check), `rateLimitMiddleware`, `authMiddleware`, `roleMiddleware`, and `errorMiddleware`
- [x] Implement `/api/health` and `/api/auth` (`register`, `login`, `logout`, `me`) with Zod validation (min 8 chars, max 72 bytes password)
- [x] Implement `server/seed.js` (`npm run seed:admin`) reading admin credentials from env
- [x] Build basic React layout, `AuthContext` (`GET /api/auth/me` restore), Login page, and Register page
- [x] Write Phase 1 Vitest + Supertest suite (`mongodb-memory-server`) and verify all tests + ESLint pass
- [x] Deploy Phase 1 skeleton to Vercel and verify `/api/health` and live `bcrypt` register/login
- [x] Write `docs/learning/phase-1.md` (including CSRF strategy explanation) and update Handoff Notes
- [x] **Phase 1 Gate:** Owner reviewed and approved

## Phase 2: Direct Uploads, Geocoding, Duplicate Detection & Map (CURRENT PHASE)

- [x] Request Nominatim `User-Agent` contact string from owner for `.env`
- [x] Verify Cloudinary signing constraints vs. post-upload asset verification rules
- [x] Create `Report` model (`2dsphere` index, `city`, `locationSource`) and `GeocodeCache` (TTL) model
- [x] Implement `POST /api/uploads/sign` (rate-limited) and `uploadService.verifyAsset()`
- [x] Implement `geocodingService.js` (Nominatim, 4s timeout, TTL cache, graceful `null` fallback)
- [x] Implement `POST /api/reports`, `GET /api/reports/nearby` (`$geoNear`), `GET /api/reports` (paginated + slim `bbox`), and `GET /api/reports/:id`
- [x] Build Leaflet map component with status/severity accessible icons, labels, and distinct pin shapes
- [x] Build Report Submission flow (device geolocation + manual pin fallback, direct Cloudinary upload, duplicate warning modal) and Report Detail view
- [x] Write Phase 2 Vitest + Supertest tests (creation, validation, geocoding fallback, `$geoNear` duplicates, `bbox`)
- [x] Run lint & tests, write `docs/learning/phase-2.md` (explaining signed upload flow), and update Handoff Notes
- [ ] **Phase 2 Gate:** Stop for owner review and approval

## Phase 3: Admin Dashboard, Filters, Completion Photos, Stats & Upvotes

- [ ] Implement `GET /api/reports/stats` (admin aggregation: status counts, top areas, this month)
- [ ] Implement `PATCH /api/reports/:id/status` (admin status transitions, reopen, optional verified `completionPhotoUrl`)
- [ ] Implement `DELETE /api/reports/:id` (admin only)
- [ ] Build Filter bar (area, issueType, status, severity) synced with both Map and accessible List view
- [ ] Build Admin Dashboard UI (stat cards, report queue, status/completion photo modal, delete confirmation)
- [ ] Implement `POST /api/reports/:id/upvote` (`$addToSet`, no self-upvotes) and accessible Upvote button UI
- [ ] Write Phase 3 Vitest + Supertest tests (admin status/reopen, RBAC enforcement, delete, stats, upvote uniqueness & self-upvote block)
- [ ] Run lint & tests, write `docs/learning/phase-3.md`, and update Handoff Notes
- [ ] **Phase 3 Gate:** Stop for owner review and approval

## Phase 4: Production Hardening, Documentation & Interview Prep

- [ ] Harden MongoDB Atlas user permissions and production Vercel environment variables / `CORS_ORIGIN`
- [ ] Run `seed:admin` against production database and verify live end-to-end flow
- [ ] Perform final WCAG 2.1 AA accessibility and security review
- [ ] Ask owner for Q11 ("Why I built this") wording and complete `README.md` (architecture diagram, setup steps, screenshots/GIF) and `docs/api.md`
- [ ] Write `docs/interview-prep.md` (architecture Q&A, trade-offs, and verified draft resume bullets)
- [ ] Run final lint & test suite and update Handoff Notes
- [ ] **Phase 4 Gate:** Final owner review and sign-off
