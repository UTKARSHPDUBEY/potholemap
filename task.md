# task.md — PotholeMap

## Handoff Notes

- **Current Phase:** Phase 3 (Admin Dashboard, Filters, Completion Photos, Stats & Upvotes — Phase 3 Gate)
- **Current Item:** Phase 3 Gate — Owner review and approval before Phase 4
- **What is Done:**
  - **Phase 1 & Phase 2 Complete & Approved** (both verified live on Vercel).
  - **Phase 3 Implemented & Verified:**
    - Added `GET /api/reports/stats` (before `/:id`, admin-only MongoDB `$facet` aggregation for status counts, top areas excluding null/empty, this month, total, optional `?area=` filter).
    - Added `PATCH /api/reports/:id/status` (admin-only, sets/clears `resolvedAt`, verifies optional `completionPhotoUrl` against `potholemap/completions`) and `DELETE /api/reports/:id` (admin-only).
    - Added `POST /api/reports/:id/upvote` (citizen-only, server-enforced self-upvote block, atomic `$addToSet`).
    - Built shared `ReportFilterBar` synced across `IssueMap` and `HomePage` list, `UpvoteButton` on list & detail views, "after" completion photo display on `ReportDetailPage`, and full `AdminPage` dashboard (`AdminStatusModal`, `AdminDeleteModal`, stat cards, semantic accessible table).
    - Added `server/tests/admin.test.js` (6 tests) alongside `auth.test.js` (15) and `reports.test.js` (8).
    - Wrote `docs/learning/phase-3.md`.
- **What is In Progress:** Stopped at Phase 3 Gate for owner review and approval before Phase 4.
- **Decisions Made & Why:**
  - Single `$facet` aggregation in `getReportStats` to compute status counts, top areas, monthly count, and total in one DB round-trip.
  - Atomic `$addToSet` on `upvotes` + server-side `submittedBy` check so concurrent clicks and direct API calls cannot double-vote or self-upvote.
  - Native `<dialog>` (`showModal()`) for `AdminStatusModal` and `AdminDeleteModal` (`autoFocus` on Cancel).
- **Open Questions:**
  - README "Why I built this" text (needed in Phase 4, Q11).
- **How to Run & Test Locally:**
  - Install: `npm run install:all`
  - Seed admin: `npm run seed:admin`
  - Run dev: `npm run dev` | Run checks: `npm run lint`, `npm run format:check`, `npm test`, `npm run build`
- **Known Issues:** None.
- **Exact Next Step:** Owner reviews Phase 3 and provides Q11 ("Why I built this") wording when ready to start Phase 4 (Production Hardening, Documentation & Interview Prep).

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

## Phase 2: Direct Uploads, Geocoding, Duplicate Detection & Map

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
- [x] **Phase 2 Gate:** Owner reviewed and approved (verified live on Vercel)

## Phase 3: Admin Dashboard, Filters, Completion Photos, Stats & Upvotes (CURRENT PHASE)

- [x] Implement `GET /api/reports/stats` (admin aggregation: status counts, top areas, this month)
- [x] Implement `PATCH /api/reports/:id/status` (admin status transitions, reopen, optional verified `completionPhotoUrl`)
- [x] Implement `DELETE /api/reports/:id` (admin only)
- [x] Build Filter bar (area, issueType, status, severity) synced with both Map and accessible List view
- [x] Build Admin Dashboard UI (stat cards, report queue, status/completion photo modal, delete confirmation)
- [x] Implement `POST /api/reports/:id/upvote` (`$addToSet`, no self-upvotes) and accessible Upvote button UI
- [x] Write Phase 3 Vitest + Supertest tests (admin status/reopen, RBAC enforcement, delete, stats, upvote uniqueness & self-upvote block)
- [x] Run lint & tests, write `docs/learning/phase-3.md`, and update Handoff Notes
- [ ] **Phase 3 Gate:** Stop for owner review and approval

## Phase 4: Production Hardening, Documentation & Interview Prep

- [ ] Harden MongoDB Atlas user permissions and production Vercel environment variables / `CORS_ORIGIN`
- [ ] Run `seed:admin` against production database and verify live end-to-end flow
- [ ] Perform final WCAG 2.1 AA accessibility and security review
- [ ] Ask owner for Q11 ("Why I built this") wording and complete `README.md` (architecture diagram, setup steps, screenshots/GIF) and `docs/api.md`
- [ ] Write `docs/interview-prep.md` (architecture Q&A, trade-offs, and verified draft resume bullets)
- [ ] Run final lint & test suite and update Handoff Notes
- [ ] **Phase 4 Gate:** Final owner review and sign-off
