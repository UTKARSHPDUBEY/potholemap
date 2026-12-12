# Phase 4 Learning Note — Production Hardening, Audit & Documentation

## 1. What Was Completed in Phase 4

- **Production Hardening Audit & Fixes:**
  - Updated [`getEnv`](../../server/config/env.js) so `ALLOWED_ORIGINS` no longer falls back to `http://localhost:5173` in production when `CLIENT_ORIGIN` is unset, and supports `CORS_ORIGIN` as an alias.
  - Updated [`getCookieOptions`](../../server/controllers/authController.js) to set `Secure` cookies whenever `IS_PROD || IS_VERCEL`, protecting Vercel preview and production deployments alike.
  - Updated [`errorMiddleware`](../../server/middleware/errorMiddleware.js) to return `400 INVALID_JSON` (without stack traces) on malformed JSON request bodies (`entity.parse.failed`) instead of falling through to `500`.
  - Fixed pagination edge case in [`AdminPage`](../../client/src/pages/AdminPage.jsx) when deleting the final report on `page > 1`.
- **Accessibility Review (WCAG 2.1 AA):**
  - Verified landmarks (`<header>`, `<nav aria-label="Primary">`, `<main id="main-content">`, `<footer>`), skip link, single `<h1>` per route, `document.title` updates, `:focus-visible` outlines (`#1769AA` on light, `#F59E0B` on dark navy), native `<dialog>` `showModal()` focus containment and `Esc` handling across all 3 modals, non-color status/severity cues, and `44px–48px` touch targets.
- **Documentation & Interview Prep:**
  - Wrote [docs/api.md](../api.md), [README.md](../../README.md), and [docs/interview-prep.md](../interview-prep.md).

---

## 2. Production Security Checklist (Why Each Item Matters)

1. **Strict Production `Origin` Allowlist:** In dev, falling back to `http://localhost:5173` is convenient; in production, allowing `localhost` as an origin would let a local process or misconfigured proxy pass CSRF origin checks.
2. **Least-Privilege Atlas DB User:** Because Vercel Serverless Functions run from dynamic IPs (requiring `0.0.0.0/0` in Atlas IP access), security relies on a strong password, TLS, and restricting the database user to `readWrite` on only the application database rather than Atlas admin privileges.
3. **Never Trust Client-Side Validation Alone:** Zod schemas on `client/` give fast inline feedback, while Zod schemas + `uploadService.verifyAsset()` + `requireRole()` on `server/` are authoritative.

---

## 3. Files to Read First

1. [server/config/env.js](../../server/config/env.js) & [server/middleware/errorMiddleware.js](../../server/middleware/errorMiddleware.js) — Production origin parsing and error sanitization.
2. [docs/api.md](../api.md) — Complete REST contract, limits, and error codes.
3. [README.md](../../README.md) — Architecture diagram, setup steps, and deployment checklist.
4. [docs/interview-prep.md](../interview-prep.md) — Architecture Q&A and verified draft resume bullets.

---

## 4. Self-Check Questions & Answers

1. **Q:** Why did we remove the `http://localhost:5173` fallback from `ALLOWED_ORIGINS` when `NODE_ENV === 'production'`?  
   **A:** Leaving a localhost origin in a production CORS/CSRF allowlist weakens origin validation unnecessarily. In production, only explicitly configured origins (`CLIENT_ORIGIN`) or same-host HTTPS requests on Vercel should be accepted.

2. **Q:** Why does MongoDB Atlas need `0.0.0.0/0` when hosting Express on Vercel, and how do we mitigate that risk?  
   **A:** Vercel serverless functions do not have static outbound IPs on standard plans. We mitigate `0.0.0.0/0` by using TLS, a strong database password stored only in Vercel environment variables, and a least-privilege DB user scoped strictly to the PotholeMap database.

3. **Q:** How does native `<dialog>.showModal()` help satisfy WCAG 2.1 AA for modals compared to a custom `<div>` overlay?  
   **A:** `showModal()` promotes the dialog to the browser's top layer, automatically makes background content inert to keyboard and screen readers, handles `Esc` dismissal, and returns focus to the triggering button on close.
