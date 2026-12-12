# PotholeMap API Documentation (v1)

Base path: `/api`

## Conventions, Auth & Security

- **Authentication:** Successful `POST /api/auth/register` or `POST /api/auth/login` sets an `HttpOnly`, `SameSite=Lax` (`Secure` in production/Vercel) JWT cookie named `potholemap_token` with a **1-hour** expiry (`maxAge: 3600000` ms). Browser clients must send `credentials: 'include'`.
- **CSRF Protection:** All state-changing requests (`POST`, `PUT`, `PATCH`, `DELETE`) under `/api/*` require:
  1. `Origin` (or `Referer` origin) matching `CLIENT_ORIGIN` (or same-host HTTPS on Vercel).
  2. Custom header `X-Requested-With` (e.g., `XMLHttpRequest`).
- **Rate Limiting:** Backed by the MongoDB TTL `RateLimitEvent` collection (`req.ip` resolved with `trust proxy = 1`):
  - `POST /api/auth/register`: `5` requests / 60 min per IP
  - `POST /api/auth/login`: `10` requests / 15 min per IP
  - `POST /api/uploads/sign`: `30` requests / 15 min per IP
  - `POST /api/reports`: `20` requests / 60 min per IP
- **Error Format:** All errors return JSON with a consistent structure and never expose stack traces in production:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable error summary",
    "details": [{ "field": "email", "message": "Please enter a valid email address" }]
  }
}
```

### Common Error Codes

| HTTP Status   | Code                                                                                     | Meaning                                                                    |
| ------------- | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `400`         | `VALIDATION_ERROR`, `INVALID_ID`, `INVALID_JSON`                                         | Invalid request body, query params, ObjectId, or malformed JSON            |
| `400`         | `INVALID_PHOTO_URL`, `INVALID_PHOTO_ASSET`, `INVALID_PHOTO_FORMAT`, `INVALID_PHOTO_SIZE` | Cloudinary asset failed server-side folder, format, or `5 MB` verification |
| `401`         | `UNAUTHORIZED`, `INVALID_CREDENTIALS`                                                    | Missing/expired auth cookie or wrong email/password                        |
| `403`         | `CSRF_ERROR`, `FORBIDDEN`, `SELF_UPVOTE_FORBIDDEN`                                       | Failed CSRF check, insufficient role, or citizen attempted self-upvote     |
| `404`         | `NOT_FOUND`, `REPORT_NOT_FOUND`                                                          | Route or report ID does not exist                                          |
| `409`         | `EMAIL_EXISTS`, `DUPLICATE_KEY`                                                          | Duplicate account email                                                    |
| `429`         | `RATE_LIMITED`                                                                           | Rate limit exceeded (`Retry-After` header included)                        |
| `500` / `504` | `INTERNAL_ERROR`, `UPLOAD_CONFIG_ERROR`, `UPSTREAM_TIMEOUT`                              | Unexpected server error or upstream timeout                                |

---

## System

### `GET /api/health`

- **Auth:** None (no database access, no secrets, no version/env info)
- **Response `200`:** `{ "ok": true }`

---

## Auth (`/api/auth`)

### `POST /api/auth/register`

- **Auth:** None (CSRF-checked, rate-limited). Public registration always creates `citizen` accounts; any supplied `role` field is stripped.
- **Body:** `{ "name": string (1..100), "email": string, "password": string (min 8 chars, max 72 UTF-8 bytes) }`
- **Response `201`:** Sets `potholemap_token` cookie and returns `{ "user": { "id", "name", "email", "role": "citizen", "createdAt" } }` (`passwordHash` omitted).

### `POST /api/auth/login`

- **Auth:** None (CSRF-checked, rate-limited).
- **Body:** `{ "email": string, "password": string }`
- **Response `200`:** Sets `potholemap_token` cookie and returns `{ "user": { "id", "name", "email", "role", "createdAt" } }`.

### `POST /api/auth/logout`

- **Auth:** JWT cookie (`citizen` or `admin`), CSRF-checked.
- **Response `200`:** Clears `potholemap_token` cookie and returns `{ "ok": true }`.

### `GET /api/auth/me`

- **Auth:** JWT cookie (`citizen` or `admin`).
- **Response `200`:** `{ "user": { "id", "name", "email", "role" } }`.

---

## Uploads (`/api/uploads`)

### `POST /api/uploads/sign`

- **Auth:** JWT cookie (`citizen` or `admin`), CSRF-checked, rate-limited.
- **Body:** `{ "purpose": "report" | "completion" }` (`completion` requires `admin` role).
- **Response `200`:**
  ```json
  {
    "cloudName": "...",
    "apiKey": "...",
    "timestamp": 1734000000,
    "signature": "...",
    "folder": "potholemap/reports",
    "allowedFormats": "jpg,jpeg,png,webp",
    "maxBytes": 5242880
  }
  ```

---

## Reports (`/api/reports`)

> Fixed routes `/nearby` and `/stats` are registered before `/:id`.

### `GET /api/reports/nearby`

- **Auth:** None
- **Query:** `lat` (required, `-90..90`), `lng` (required, `-180..180`), `radius` (optional, default `25`, max `1000` meters).
- **Behavior:** Runs MongoDB `$geoNear` aggregation (first pipeline stage) matching `open` and `in_progress` reports within `radius`, returning up to 10 results with `distanceMeters`.
- **Response `200`:** `{ "reports": [...] }`

### `GET /api/reports/stats`

- **Auth:** `admin` only
- **Query:** `area` (optional locality/city display filter)
- **Behavior:** Single-query MongoDB `$facet` aggregation.
- **Response `200`:**
  ```json
  {
    "stats": {
      "total": 42,
      "thisMonth": 14,
      "countsByStatus": { "open": 20, "in_progress": 10, "resolved": 12 },
      "topAreas": [{ "areaName": "Indiranagar", "count": 9 }]
    }
  }
  ```

### `POST /api/reports`

- **Auth:** `citizen` only, CSRF-checked, rate-limited.
- **Body:**
  ```json
  {
    "issueType": "pothole | streetlight | manhole | waterlogging | other",
    "severity": "low | medium | high | critical",
    "description": "optional, max 500 chars",
    "photoUrl": "https://res.cloudinary.com/<cloud>/image/upload/.../potholemap/reports/...",
    "lat": 12.9716,
    "lng": 77.6412,
    "locationSource": "device | manual"
  }
  ```
- **Behavior:** Verifies `photoUrl` via Cloudinary Resource API (`potholemap/reports`, `<= 5 MB`, allowed format), runs server-side Nominatim reverse geocoding (4s timeout, cached in `GeocodeCache`, falls back to `areaName: null, city: null` without blocking), and saves GeoJSON Point `[lng, lat]`.
- **Response `201`:** `{ "report": { ... } }`

### `GET /api/reports`

- **Auth:** None
- **Shared Filters:** `status`, `issueType`, `severity`, `area`
- **Mode A — Map Bounding Box (`bbox=minLng,minLat,maxLng,maxLat`):**
  - Capped at **200** markers (`MAP_BBOX_MAX_LIMIT`).
  - Slim payload: `{ _id, location: { coordinates }, status, severity, issueType }`.
  - **Response `200`:** `{ "reports": [...], "meta": { "count", "limit": 200, "capped": boolean } }`
- **Mode B — Paginated List (no `bbox`):**
  - `page` (default `1`), `limit` (default `20`, hard max `50`).
  - **Response `200`:** `{ "reports": [...], "pagination": { "page", "limit", "total", "totalPages" } }`

### `GET /api/reports/:id`

- **Auth:** None
- **Response `200`:** `{ "report": { ... } }` (populates `submittedBy` with `name` only).

### `PATCH /api/reports/:id/status`

- **Auth:** `admin` only, CSRF-checked.
- **Body:** `{ "status": "open" | "in_progress" | "resolved", "completionPhotoUrl"?: string | null }`
- **Behavior:** If `completionPhotoUrl` is supplied, verifies it against `potholemap/completions`. Sets `resolvedAt = new Date()` when `status === "resolved"`, or clears `resolvedAt = null` if reopened.
- **Response `200`:** `{ "report": { ... } }`

### `POST /api/reports/:id/upvote`

- **Auth:** `citizen` only, CSRF-checked.
- **Behavior:** Rejects self-upvotes (`403 SELF_UPVOTE_FORBIDDEN`) and uses atomic `$addToSet` so each citizen upvotes at most once.
- **Response `200`:** `{ "reportId", "upvoteCount", "upvoted": true, "upvotes": [...] }`

### `DELETE /api/reports/:id`

- **Auth:** `admin` only, CSRF-checked.
- **Response `200`:** `{ "ok": true, "deletedId": "..." }`
