# task.md — PotholeMap

## Handoff Notes

- **Current Phase:** Phase 1 (Skeleton, Auth & Vercel Skeleton Deploy — Phase 1 Gate)
- **Current Item:** Phase 1 Gate — Vercel skeleton deploy verification & owner approval before Phase 2
- **What is Done:**
  - Git initialized; `.gitignore`, `.env.example`, root `package.json`, `.eslintrc.cjs`, `.prettierrc`, `.prettierignore`, and `vercel.json` configured.
  - `client/` scaffolded with React 18, Vite, Tailwind CSS (approved WCAG AA design tokens, system font stack), `AuthContext` (`GET /api/auth/me` restore), accessible `Navbar`, `ProtectedRoute`, `HomePage`, `LoginPage`, `RegisterPage`, `AccountPage`, and `AdminPage` shell.
  - `server/` scaffolded as ES modules (`app.js`, `index.js`, `seed.js`, `config/db.js` global Mongoose cache, `config/env.js`, `User` & `RateLimitEvent` TTL models, `csrfMiddleware`, `rateLimitMiddleware`, `authMiddleware`, `roleMiddleware`, `validateMiddleware`, `errorMiddleware`, `/api/health`, and `/api/auth/*`) plus `api/index.js`.
  - Vitest + Supertest suite (`server/tests/auth.test.js`) passing all 15 tests against `mongodb-memory-server`; ESLint, Prettier, and Vite production build passing.
  - `docs/learning/phase-1.md` written.
- **What is In Progress:** Stopped at Phase 1 Gate for owner review, Vercel skeleton deploy verification (`GET /api/health` and live `bcrypt` register/login), and approval to start Phase 2.
- **Decisions Made & Why:**
  - HttpOnly cookie + `Origin` allowlist + `X-Requested-With` (Q1) to prevent XSS token theft while defending against CSRF on Vercel same-origin and preview URLs.
  - Direct-to-Cloudinary signed upload + post-upload verification (Q3) planned for Phase 2 to bypass Vercel's ~4.5 MB request body limit.
  - MongoDB TTL collections for rate limits and geocode cache (Q5) because Vercel serverless functions do not share in-memory state.
  - `server/tests/setup.js` auto-detects local `mongod` on `PATH` (or `MONGOMS_SYSTEM_BINARY`) for `mongodb-memory-server` when available, falling back to binary download otherwise (local fastdl download timed out/reset).
- **Open Questions:**
  - Confirm `bcrypt` works cleanly on live Vercel Linux runtime at the Phase 1 Gate deploy (Q8).
  - Nominatim `User-Agent` contact email/URL (needed when Phase 2 starts).
  - README "Why I built this" text (needed in Phase 4, Q11).
- **How to Run & Test Locally:**
  - Install: `npm run install:all`
  - Configure `.env` from `.env.example` (`MONGODB_URI`, `JWT_SECRET`, `CLIENT_ORIGIN`, `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`)
  - Seed admin: `npm run seed:admin`
  - Run dev (API + Vite): `npm run dev`
  - Run checks: `npm run lint`, `npm run format:check`, `npm test`, `npm run build`
- **Known Issues:** None blocking; `bcrypt` native build on Vercel still needs live deploy verification.
- **Exact Next Step:** Owner deploys Phase 1 skeleton to Vercel, verifies `GET /api/health` and live citizen registration/login (`bcrypt`), and approves moving to Phase 2.

---

## Phase 1: Skeleton, Auth & Vercel Skeleton Deploy (CURRENT PHASE)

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
- [ ] Deploy Phase 1 skeleton to Vercel and verify `/api/health` and live `bcrypt` register/login
- [x] Write `docs/learning/phase-1.md` (including CSRF strategy explanation) and update Handoff Notes
- [ ] **Phase 1 Gate:** Stop for owner review and approval

## Phase 2: Direct Uploads, Geocoding, Duplicate Detection & Map

- [ ] Request Nominatim `User-Agent` contact string from owner for `.env`
- [ ] Verify Cloudinary signing constraints vs. post-upload asset verification rules
- [ ] Create `Report` model (`2dsphere` index, `city`, `locationSource`) and `GeocodeCache` (TTL) model
- [ ] Implement `POST /api/uploads/sign` (rate-limited) and `uploadService.verifyAsset()`
- [ ] Implement `geocodingService.js` (Nominatim, 4s timeout, TTL cache, graceful `null` fallback)
- [ ] Implement `POST /api/reports`, `GET /api/reports/nearby` (`$geoNear`), `GET /api/reports` (paginated + slim `bbox`), and `GET /api/reports/:id`
- [ ] Build Leaflet map component with status/severity accessible icons, labels, and distinct pin shapes
- [ ] Build Report Submission flow (device geolocation + manual pin fallback, direct Cloudinary upload, duplicate warning modal) and Report Detail view
- [ ] Write Phase 2 Vitest + Supertest tests (creation, validation, geocoding fallback, `$geoNear` duplicates, `bbox`)
- [ ] Run lint & tests, write `docs/learning/phase-2.md` (explaining signed upload flow), and update Handoff Notes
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
