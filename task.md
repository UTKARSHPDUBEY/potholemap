# task.md — PotholeMap

## Handoff Notes

- **Current Phase:** Phase 4 (Production Hardening, Documentation & Interview Prep — Final Phase 4 Gate)
- **Current Item:** Phase 4 Gate — Final owner review and sign-off
- **What is Done:**
  - **Phases 1–3 Complete & Approved (Verified Live on Vercel):** Auth + security baseline, signed direct Cloudinary uploads, Nominatim reverse geocoding + TTL cache, `$geoNear` duplicate detection, Leaflet live map + accessible list, shared filters, admin dashboard + `$facet` stats + completion photos, and `$addToSet` citizen upvotes.
  - **Phase 4 Completed & Verified:**
    - Production hardening audit & fixes: removed localhost CORS/CSRF fallback in production `env.js`, enforced `Secure` cookies on Vercel (`IS_PROD || IS_VERCEL`), added `400 INVALID_JSON` handling for malformed JSON bodies, and fixed `AdminPage` pagination when deleting the last item on `page > 1`.
    - Completed WCAG 2.1 AA accessibility review across forms, native `<dialog>` modals, focus-visible indicators, contrast pairs, and non-color status/severity cues.
    - Wrote `docs/api.md`, `README.md` (with architecture diagram, setup steps, deployment checklist, and draft "Why I Built This"), `docs/learning/phase-4.md`, and `docs/interview-prep.md`.
- **What is In Progress:** Stopped at the final Phase 4 Gate for owner review and approval.
- **Decisions Made & Why:**
  - Removed `http://localhost:5173` fallback from `ALLOWED_ORIGINS` when `NODE_ENV === 'production'` so production origin checks only trust explicit `CLIENT_ORIGIN` or Vercel same-host HTTPS.
  - Kept v1 documentation and resume bullets strictly scoped to implemented and verified v1 features (no v1.5 or stretch claims).
- **Open Questions:**
  - Owner to add live screenshots/GIFs into `docs/screenshots/` and approve/edit the draft "Why I Built This" and resume bullets.
- **How to Run & Test Locally:**
  - Install: `npm run install:all`
  - Configure `.env` from `.env.example` (populate `MONGODB_URI`, `JWT_SECRET`, `CLOUDINARY_*`, `NOMINATIM_USER_AGENT`, `ADMIN_*`)
  - Seed admin: `npm run seed:admin`
  - Run dev: `npm run dev`
  - Run checks: `npm run lint`, `npm run format:check`, `npm test`, `npm run build`
- **Known Issues:** None.
- **Exact Next Step:** Owner performs final review, pushes `main` to deploy Phase 4 hardening to Vercel, ensures production env vars (`NODE_ENV=production`, `CLIENT_ORIGIN`, `MONGODB_URI`, `JWT_SECRET`, `CLOUDINARY_*`, `NOMINATIM_USER_AGENT`) and least-privilege Atlas user are set, and signs off at the Phase 4 Gate.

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

## Phase 3: Admin Dashboard, Filters, Completion Photos, Stats & Upvotes

- [x] Implement `GET /api/reports/stats` (admin aggregation: status counts, top areas, this month)
- [x] Implement `PATCH /api/reports/:id/status` (admin status transitions, reopen, optional verified `completionPhotoUrl`)
- [x] Implement `DELETE /api/reports/:id` (admin only)
- [x] Build Filter bar (area, issueType, status, severity) synced with both Map and accessible List view
- [x] Build Admin Dashboard UI (stat cards, report queue, status/completion photo modal, delete confirmation)
- [x] Implement `POST /api/reports/:id/upvote` (`$addToSet`, no self-upvotes) and accessible Upvote button UI
- [x] Write Phase 3 Vitest + Supertest tests (admin status/reopen, RBAC enforcement, delete, stats, upvote uniqueness & self-upvote block)
- [x] Run lint & tests, write `docs/learning/phase-3.md`, and update Handoff Notes
- [x] **Phase 3 Gate:** Owner reviewed and approved (verified live on Vercel)

## Phase 4: Production Hardening, Documentation & Interview Prep (CURRENT PHASE)

- [x] Harden MongoDB Atlas user permissions and production Vercel environment variables / `CORS_ORIGIN` (audited & documented checklist + production origin/cookie hardening in code)
- [x] Run `seed:admin` against production database and verify live end-to-end flow (already seeded & verified live during Phase 1–3; production checklist documented)
- [x] Perform final WCAG 2.1 AA accessibility and security review
- [x] Ask owner for Q11 ("Why I built this") wording and complete `README.md` (architecture diagram, setup steps, screenshots/GIF placeholders) and `docs/api.md`
- [x] Write `docs/interview-prep.md` (architecture Q&A, trade-offs, and verified draft resume bullets) and `docs/learning/phase-4.md`
- [x] Run final lint & test suite and update Handoff Notes
- [ ] **Phase 4 Gate:** Final owner review and sign-off
