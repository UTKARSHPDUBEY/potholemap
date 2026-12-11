# Phase 1 Learning Note — Auth, Security Baseline & Vercel Skeleton

## 1. What Was Built in Phase 1

- **Monolith + Serverless Layout:** Root `package.json` (plain npm convenience scripts, no workspaces), `client/` (React 18 + Vite + Tailwind CSS with approved WCAG AA design tokens), `server/` (Express ES modules with routes -> controllers -> services -> models), `api/index.js`, and `vercel.json` (`/api/*` -> Express, `/*` -> SPA `/index.html`).
- **Database & Models:** `server/config/db.js` caching the Mongoose connection on `globalThis`, `User` model (`citizen` and `admin` roles only, `passwordHash` excluded from queries and JSON), and `RateLimitEvent` model with a MongoDB TTL index on `expireAt`.
- **Auth & Security API:** `GET /api/health` (`{"ok":true}` only), `POST /api/auth/register` (citizens only, 8 chars–72 UTF-8 bytes password rule), `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `server/seed.js` (`npm run seed:admin`), plus `csrfMiddleware`, `rateLimitMiddleware`, `authMiddleware`, `roleMiddleware`, and `errorMiddleware`.
- **Frontend Auth Shell:** Accessible `Navbar` (with skip link, landmarks, active-page styling, and sign-out), `AuthContext` (hydrating via `GET /api/auth/me`), `ProtectedRoute` role guard, `LoginPage`, `RegisterPage`, `AccountPage`, and `AdminPage` shell.

---

## 2. End-to-End Request Flow (Registration & Session Restore)

```text
Browser (RegisterPage)
  └─ fetch('/api/auth/register', { credentials: 'include', headers: { 'X-Requested-With': 'XMLHttpRequest' } })
       │
       ▼ (Local: Vite proxy -> server/index.js | Prod: Vercel rewrite -> api/index.js)
Express App (server/app.js)
  ├─ helmet() + cors() + express.json({ limit: '16kb' }) + cookieParser()
  ├─ csrfMiddleware        -> Verifies X-Requested-With + Origin allowlist (rejects 403 otherwise)
  ├─ rateLimitMiddleware   -> Counts active RateLimitEvent docs for `register:<req.ip>` (rejects 429 if >= 5)
  ├─ validateBody(schema)  -> Runs Zod validation (name, email, password >= 8 chars & <= 72 UTF-8 bytes)
  ├─ authController        -> Calls connectDb() (reuses cached Mongoose connection)
  ├─ authService           -> Checks duplicate email, hashes password with bcrypt (12 rounds), hardcodes role='citizen', signs 1h JWT
  └─ Response              -> Sets HttpOnly, SameSite=Lax cookie (`Secure` in prod) + returns 201 { user } (no passwordHash)

Page Reload / App Boot (AuthContext)
  └─ fetch('/api/auth/me', { credentials: 'include' })
       └─ authMiddleware reads cookie -> jwt.verify() -> User.findById(payload.sub) -> attaches req.user -> returns { user }
```

---

## 3. Key Concepts & Design Choices

### HttpOnly Cookies vs `localStorage` + Why CSRF Protection Is Required

- **Choice:** Store the 1-hour JWT in an `HttpOnly`, `SameSite=Lax` (`Secure` in production) cookie, and pair it with `csrfMiddleware` checking `Origin` + `X-Requested-With` on `POST`/`PUT`/`PATCH`/`DELETE`.
- **Why not `localStorage`?** Any JavaScript running on the page (including an XSS payload from a third-party script or bug) can read `localStorage` and exfiltrate the JWT. An `HttpOnly` cookie cannot be read by `document.cookie` or JavaScript at all.
- **Why does a cookie need CSRF protection?** Browsers automatically attach cookies on cross-site requests. `SameSite=Lax` blocks cookies on most cross-site subrequests and `fetch` calls from other domains, and `csrfMiddleware` adds defense-in-depth:
  1. **Origin allowlist check:** Confirms the browser's `Origin` (or `Referer` origin) matches `CLIENT_ORIGIN` (or same-host HTTPS on Vercel). Attackers cannot spoof `Origin` in a browser.
  2. **`X-Requested-With` custom header:** Plain HTML `<form method="POST">` submissions cannot set custom headers, and cross-origin `fetch` calls with custom headers are blocked unless CORS explicitly allows them.
- **Why `POST /api/auth/logout` exists:** Because `HttpOnly` cookies cannot be deleted by frontend JavaScript (`document.cookie`), the server must clear the cookie via `res.clearCookie(...)`.

### Password Length & UTF-8 Byte Limit (8 chars min, 72 bytes max)

- `bcrypt` operates on at most **72 bytes** of input and silently ignores any bytes after byte 72.
- In JavaScript, `str.length` counts UTF-16 code units, **not** UTF-8 bytes. A 20-character emoji string (`"🔐".repeat(20)`) has `.length === 40` (`< 72`), yet encodes to **80 UTF-8 bytes** (`> 72`).
- **Choice:** Both client (`TextEncoder` in `client/src/validators/authSchemas.js`) and server (`Buffer.byteLength(val, 'utf8')` in `server/validators/authValidators.js`) enforce `<= 72` UTF-8 bytes so users are never given a false sense of security from truncated suffixes.

### Serverless Mongoose Connection Caching (`globalThis`)

- On Vercel, each serverless invocation may reuse a warm Node.js container or spin up a cold one. Calling `mongoose.connect()` unconditionally on every request quickly exhausts MongoDB Atlas connection limits.
- **Choice:** `server/config/db.js` stores `{ conn, promise }` on `globalThis._mongooseCache` and uses `maxPoolSize: 5` plus explicit connection/socket timeouts. If a connection attempt fails, `cache.promise` is reset to `null` so the next request can retry cleanly.

### MongoDB TTL Rate Limiting Behind Vercel's Proxy

- In-memory rate limiters (`Map`) fail on serverless because each function instance has isolated memory.
- **Choice:** `RateLimitEvent` stores `{ key, expireAt }` with a MongoDB TTL index (`expireAfterSeconds: 0`).
- **Proxy IP handling:** `app.set('trust proxy', 1)` tells Express to read the client IP from Vercel's `X-Forwarded-For` header (trusting 1 proxy hop so clients cannot spoof arbitrary headers).
- **Why query `expireAt: { $gt: now }`?** MongoDB's background TTL monitor sweeps expired docs roughly every 60 seconds, so expired docs can linger briefly. Filtering by `expireAt: { $gt: now }` ensures accurate rate-limit windows right to the millisecond.

---

## 4. Files to Read First (Recommended Order)

1. [server/app.js](../../server/app.js) & [api/index.js](../../api/index.js) — Express wiring, trust proxy, CORS, `/api/health`, and Vercel entry point.
2. [server/config/db.js](../../server/config/db.js) & [server/config/env.js](../../server/config/env.js) — Serverless DB caching and env parsing.
3. [server/middleware/csrfMiddleware.js](../../server/middleware/csrfMiddleware.js), [rateLimitMiddleware.js](../../server/middleware/rateLimitMiddleware.js), [authMiddleware.js](../../server/middleware/authMiddleware.js), and [roleMiddleware.js](../../server/middleware/roleMiddleware.js) — Request security pipeline.
4. [server/services/authService.js](../../server/services/authService.js) & [server/models/User.js](../../server/models/User.js) — Password hashing, citizen-only registration, JWT signing.
5. [client/src/context/AuthContext.jsx](../../client/src/context/AuthContext.jsx) & [client/src/api/client.js](../../client/src/api/client.js) — Cookie-backed session restoration and CSRF header injection.

---

## 5. Known v1 Limitations (Honest Trade-Offs)

1. **No refresh tokens or JWT revocation list:** Tokens last 1 hour (`JWT_EXPIRES_IN = '1h'`). If an account is compromised before the hour expires, logging out clears the cookie on that browser, but an already-copied token remains valid until expiry.
2. **Non-atomic rate-limit check-then-insert:** `countDocuments` followed by `create` is simple and readable, but two concurrent requests arriving at the exact same millisecond could both pass the count check. Acceptable for a v1 civic app.
3. **Mongo TTL sweep granularity:** Expired `RateLimitEvent` documents are purged by MongoDB roughly once per minute, not instantaneously.
4. **Native `bcrypt` on Vercel Linux runtime:** Must be verified on the Phase 1 skeleton deploy (Q8); if native compilation fails on Vercel, we will ask before switching to `bcryptjs`.

---

## 6. Self-Check Questions & Answers

1. **Q:** Why can't frontend JavaScript simply delete the auth cookie with `document.cookie = ...` on logout?  
   **A:** Because the cookie is marked `HttpOnly`, which prevents client-side JavaScript from reading or modifying it. The browser only deletes it when the server sends a `Set-Cookie` header expiring it via `POST /api/auth/logout`.

2. **Q:** Why do we check `Buffer.byteLength(password, 'utf8') <= 72` instead of `password.length <= 72`?  
   **A:** JavaScript's `.length` counts UTF-16 code units, whereas `bcrypt` hashes raw UTF-8 bytes and silently ignores anything past byte 72. Multi-byte characters (such as emojis or non-ASCII scripts) can exceed 72 bytes even when `.length` is under 72.

3. **Q:** What stops a malicious website at `https://evil.example` from submitting a hidden `<form>` to `POST /api/auth/logout` on behalf of a logged-in user?  
   **A:** Three layers: `SameSite=Lax` prevents the cookie from being sent on cross-site `POST` requests, `csrfMiddleware` rejects any `Origin` not on the allowlist with `403`, and an HTML `<form>` cannot attach the required `X-Requested-With` header.

4. **Q:** Why does `server/app.js` export `app` without calling `app.listen()`?  
   **A:** Vercel serverless functions import the Express request handler (`api/index.js` -> `server/app.js`) and manage HTTP listening themselves, whereas `server/index.js` calls `app.listen()` only for local development.
