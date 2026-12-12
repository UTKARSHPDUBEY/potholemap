# PotholeMap — Interview Prep & Architecture Trade-Offs (v1)

> Strictly grounded in implemented and verified **v1** features. Do not claim v1.5 or stretch items (email notifications, `ward_admin`, ward microservice, GeoJSON polygon detection, clustering) as built.

---

## 1. 60-Second Project Pitch

"I built **PotholeMap**, a mobile-first civic-tech web app using React 18, Leaflet, Express, MongoDB Atlas, and Cloudinary so citizens can photograph and pin road hazards on a live map and track repairs from `Open` to `In Progress` to `Resolved` with admin completion photos. I deployed the frontend and Express API as a single Vercel project, which forced real serverless architecture decisions: caching Mongoose connections across invocations, bypassing Vercel's ~4.5 MB request body limit with signed direct-to-Cloudinary uploads plus post-upload asset verification, replacing in-memory rate limiters with MongoDB TTL collections, and using GeoJSON `2dsphere` indexes for `$geoNear` duplicate detection and bounded `bbox` map queries."

---

## 2. Architecture & Trade-Off Q&A

### Q1: Why start with a monolith on Vercel instead of microservices?

- **Answer:** A single Express monolith (`server/app.js`) deployed via one Vercel function (`api/index.js`) keeps latency, deployment, and debugging simple while cleanly separating `routes -> controllers -> services -> models`. Business logic (such as `geocodingService.js` and `uploadService.js`) is isolated in service modules so external providers or future services can be extracted later without rewriting routes or UI.

### Q2: How did Vercel's serverless runtime shape your backend code?

1. **Separated `app` from `app.listen`:** `server/app.js` exports the Express app for Vercel (`api/index.js`), while `server/index.js` starts an HTTP listener for local dev.
2. **Global Mongoose connection caching:** `server/config/db.js` caches `{ conn, promise }` on `globalThis._mongooseCache` with `maxPoolSize: 5` and explicit timeouts so warm serverless containers reuse connections instead of exhausting Atlas connection limits.
3. **No local disk & ~4.5 MB body limit:** Reports allow `5 MB` photos, which exceeds Vercel's ~4.5 MB request payload limit. Instead of streaming images through Express, the browser requests a short-lived signature from `POST /api/uploads/sign` and uploads directly to Cloudinary.
4. **No shared in-memory state:** Serverless instances do not share RAM, so `RateLimitEvent` and `GeocodeCache` use MongoDB **TTL collections** (`expireAfterSeconds: 0`) rather than in-memory `Map` objects.

### Q3: How do you prevent someone from bypassing the 5 MB / folder upload rules in direct uploads?

- **Answer:** Two layers:
  1. `POST /api/uploads/sign` requires authentication, enforces role-based folder separation (`potholemap/reports` for citizens, `potholemap/completions` for admins), and signs `timestamp`, `folder`, and `allowed_formats` (`jpg,jpeg,png,webp`) with the server's `CLOUDINARY_API_SECRET`.
  2. Before `POST /api/reports` or `PATCH /api/reports/:id/status` saves a URL, `uploadService.verifyAsset()` parses the URL to verify it belongs to our Cloudinary cloud and expected folder prefix, then calls Cloudinary's Resource API (`cloudinary.api.resource`) with an 8s timeout to verify `resource_type === 'image'`, format, and `bytes <= 5 MB` outside the browser.
- **Honest limitation:** If a user uploads directly to Cloudinary and abandons the form, that image remains orphaned in Cloudinary (no scheduled cleanup job in v1).

### Q4: Why store JWTs in `HttpOnly` cookies instead of `localStorage`, and how do you handle CSRF?

- **Answer:** `localStorage` is readable by any JavaScript on the page, making tokens vulnerable to XSS exfiltration. Storing the 1-hour JWT in an `HttpOnly`, `SameSite=Lax` (`Secure` in production/Vercel) cookie prevents JS access. Because browsers attach cookies automatically on requests, `csrfMiddleware` protects `POST`/`PUT`/`PATCH`/`DELETE` routes with an `Origin` allowlist check (plus same-host HTTPS verification on Vercel) and a required `X-Requested-With` custom header, which plain HTML `<form>` submissions cannot send.

### Q5: Explain your geospatial queries (`$geoNear` and `bbox`).

- **Answer:** `Report.location` is a GeoJSON `Point` (`[lng, lat]`) with a `2dsphere` index.
  - **Duplicate detection (`GET /api/reports/nearby`):** Uses `$geoNear` as the **first** stage of a MongoDB aggregation pipeline to return `open` and `in_progress` reports within `25 m` (configurable up to `1000 m`) along with `distanceMeters`, excluding `resolved` reports.
  - **Map viewport (`GET /api/reports?bbox=...`):** Uses `$geoWithin: { $box: ... }` and projects a slim payload (`_id`, `location.coordinates`, `status`, `severity`, `issueType`) capped at **200** markers so panning the map stays fast while paginated list views remain capped at `50`.

### Q6: How do you handle Nominatim's 1 req/s rate limit and potential outages?

- **Answer:** Nominatim is called **once per report submission** on the server (never on map pan/zoom), with an identifiable `User-Agent` and a 4-second `AbortSignal.timeout`. Successful results are cached in `GeocodeCache` for 30 days keyed by 4-decimal rounded coordinates (`~11 m`). If Nominatim times out or fails, `geocodingService.reverseGeocode()` returns `{ areaName: null, city: null }` so submission succeeds and the UI displays `"Unknown area"`.
- **Honest limitation:** There is no distributed mutex across serverless instances for Nominatim's 1 req/s limit; `GeocodeCache` only deduplicates repeat lookups near previously geocoded coordinates.

### Q7: How did you enforce atomic upvote uniqueness and prevent self-upvotes?

- **Answer:** `POST /api/reports/:id/upvote` checks `report.submittedBy.toString() === req.user.id` on the server (`403 SELF_UPVOTE_FORBIDDEN`) and uses MongoDB's atomic `$addToSet` operator on `upvotes`, preventing duplicate votes even under concurrent double-clicks.

### Q8: Why aren't admins scoped by area/ward in v1?

- **Answer:** `areaName` comes from free-text reverse geocoding and can vary in spelling or be `null`. Using free-text locality strings as an authorization boundary is unsafe. In v1, `area=` is strictly a display filter for stats/search, and seeded `admin` accounts manage all reports. Scoped `ward_admin` permissions belong in v1.5 using stable ward IDs.

### Q9: How did you test the backend without hitting MongoDB Atlas or Cloudinary?

- **Answer:** All 30 Vitest + Supertest integration tests (`auth.test.js`, `reports.test.js`, `admin.test.js`) run against an isolated `mongodb-memory-server` instance (`NODE_ENV=test` skips loading `.env`), while `cloudinary.api.resource` and `global.fetch` (Nominatim) are stubbed per test case.

---

## 3. Draft Resume Bullets _(For Owner Approval)_

- **Built PotholeMap**, a full-stack civic issue tracker (**React 18, Tailwind CSS, Leaflet, Node/Express, MongoDB Atlas**) where citizens submit geotagged road hazard photos and admins manage repair lifecycles (`Open` -> `In Progress` -> `Resolved`) with completion photo proof.
- **Engineered signed direct-to-Cloudinary photo uploads** with server-side asset verification (`cloudinary.api.resource`) to enforce 5 MB / format / folder constraints while bypassing Vercel's ~4.5 MB serverless function body limit.
- **Implemented MongoDB `2dsphere` geospatial queries** (`$geoNear` duplicate detection within 25 m, `bbox` viewport queries capped at 200 slim markers) and a `$facet` aggregation pipeline for admin statistics, plus resilient Nominatim reverse geocoding backed by a 30-day MongoDB TTL cache.
- **Secured the REST API** with `HttpOnly` JWT cookies, `Origin` + custom-header CSRF protection, Zod validation (including 72-byte UTF-8 bcrypt bounds), MongoDB TTL rate limiting, RBAC middleware, and **30 Vitest + Supertest integration tests** using `mongodb-memory-server`.
