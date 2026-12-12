# Phase 2 Learning Note — Direct Uploads, Geocoding, Duplicate Detection & Map

## 1. What Was Built in Phase 2

- **Models & Constants:** [`Report`](../../server/models/Report.js) (GeoJSON `Point` with a `2dsphere` index, `issueType`, `severity`, `status`, `photoUrl`, `areaName`, `city`, `locationSource`, `submittedBy`, `upvotes`, `resolvedAt`) and [`GeocodeCache`](../../server/models/GeocodeCache.js) (30-day MongoDB TTL index on `expireAt`), backed by named limits in [constants.js](../../server/config/constants.js).
- **Signed Direct Upload API:** `POST /api/uploads/sign` (authenticated, Mongo TTL rate-limited) and `uploadService.verifyAsset()` in [uploadService.js](../../server/services/uploadService.js).
- **Reverse Geocoding Service:** [geocodingService.js](../../server/services/geocodingService.js) querying Nominatim once per submission with an env-configured `User-Agent`, a 4-second `AbortSignal.timeout`, Mongo TTL caching on rounded coordinates, and a non-blocking `null` fallback.
- **Reports API:** `GET /api/reports/nearby` (`$geoNear` duplicate check, declared before `/:id`), `POST /api/reports`, `GET /api/reports` (paginated list max 50 + slim `bbox` query capped at 200 markers), and `GET /api/reports/:id`.
- **Frontend Map & Flows:** [`IssueMap`](../../client/src/components/IssueMap.jsx) (Leaflet + OpenStreetMap attribution + distinct status shapes/icons and severity pips), [`SubmitReportPage`](../../client/src/pages/SubmitReportPage.jsx) (GPS + manual pin fallback, direct Cloudinary upload, native `<dialog>` duplicate modal), and [`ReportDetailPage`](../../client/src/pages/ReportDetailPage.jsx).

---

## 2. Signed Direct-to-Cloudinary Upload Flow (Why & How)

Vercel serverless functions enforce a ~4.5 MB request body payload limit, whereas PotholeMap allows photos up to **5 MB**. Sending photos through Express would fail near the limit and waste serverless execution time.

```text
1. Client validates file type (JPG/PNG/WebP) & size (<= 5 MB) for instant UX feedback.
2. Client calls POST /api/reports/nearby to warn about duplicates BEFORE uploading any image.
3. Client calls POST /api/uploads/sign -> Express verifies JWT + rate limit and returns:
   { cloudName, apiKey, timestamp, signature, folder, allowedFormats, maxBytes }
   (API secret stays strictly on the server; only the HMAC signature is sent.)
4. Browser POSTs FormData directly to https://api.cloudinary.com/v1_1/<cloudName>/image/upload.
5. Client sends JSON (< 1 KB) to POST /api/reports with the returned `photoUrl`.
6. Server calls uploadService.verifyAsset(photoUrl, 'potholemap/reports'):
   - Parses URL to confirm https://res.cloudinary.com/<our_cloud_name>/image/upload/...
   - Confirms public_id starts with `potholemap/reports/` (prevents using completion or external URLs).
   - Queries Cloudinary's Resource API (`cloudinary.api.resource`) with an 8s timeout to
     verify `resource_type === 'image'`, allowed format, and `bytes <= 5 MB` outside the browser.
```

- **What signing enforces vs. what post-upload verification enforces:** The signed upload parameters constrain `folder`, `allowed_formats`, and `timestamp` on Cloudinary's Upload API. Without a server-configured upload preset clamping size, `max_file_size` is not enforced by raw signed params alone—so `verifyAsset()` authoritatively verifies `bytes <= 5 MB`, format, and folder ownership via `cloudinary.api.resource` before saving to MongoDB.

---

## 3. Geospatial Data, `2dsphere` Index & `$geoNear`

- **Coordinate Order (`[lng, lat]` vs `[lat, lng]`):** MongoDB GeoJSON `Point` stores `[longitude, latitude]`, while Leaflet UI components use `[latitude, longitude]`. Swapping them puts markers in the wrong hemisphere!
- **Why `$geoNear` Must Be First:** `GET /api/reports/nearby` uses `Report.aggregate([{ $geoNear: ... }])` to find `open` and `in_progress` reports within 25 m (max 1,000 m) and compute `distanceMeters`. MongoDB requires `$geoNear` to be the **very first** stage of an aggregation pipeline and requires a `2dsphere` index on `location`. `resolved` reports are filtered inside `$geoNear.query` so fixed potholes do not trigger duplicate warnings.
- **Slim `bbox` Query vs. Paginated List:** `GET /api/reports?bbox=minLng,minLat,maxLng,maxLat` uses `$geoWithin: { $box: ... }` and projects only `{ _id, location.coordinates, status, severity, issueType }` capped at `200` markers, keeping map pan/zoom payloads lightweight while leaving paginated lists capped at `50`.

---

## 4. Reverse Geocoding Resilience & Accessibility

- **Nominatim Policy & Fallback:** `geocodingService` rounds coordinates to 4 decimal places (`~11 m` grid) and checks `GeocodeCache` (30-day TTL) before calling Nominatim with the configured `User-Agent` and a 4s timeout. If Nominatim times out or errors, `reverseGeocode()` returns `{ areaName: null, city: null }` so submission succeeds and the UI displays `"Unknown area"`.
- **Non-Color Signals & Accessibility:** Map pins and badges pair color with distinct shapes and SVG icons (`Open` = circle + `!`, `In Progress` = diamond + clock, `Resolved` = rounded square + `✓`, severity = 1–4 bar pips). `HomePage` renders a keyboard-navigable list of recent reports alongside the map, and `DuplicateWarningModal` uses native `<dialog>` with `showModal()` for built-in top-layer focus containment and `Esc` dismissal.

---

## 5. Files to Read First

1. [server/config/constants.js](../../server/config/constants.js) & [server/models/Report.js](../../server/models/Report.js) — Geospatial schema, enums, and query/upload caps.
2. [server/services/uploadService.js](../../server/services/uploadService.js) — Signature creation and post-upload Cloudinary verification.
3. [server/services/geocodingService.js](../../server/services/geocodingService.js) — Nominatim caching, timeout, and null fallback.
4. [server/services/reportService.js](../../server/services/reportService.js) & [server/routes/reportRoutes.js](../../server/routes/reportRoutes.js) — `$geoNear`, `$geoWithin` `bbox`, and fixed route ordering before `/:id`.
5. [client/src/pages/SubmitReportPage.jsx](../../client/src/pages/SubmitReportPage.jsx) & [client/src/components/IssueMap.jsx](../../client/src/components/IssueMap.jsx) — GPS/manual pin flow, duplicate modal, and accessible map pins.

---

## 6. Known v1 Limitations (Honest Trade-Offs)

1. **Orphaned Cloudinary uploads:** If a citizen uploads a photo directly to Cloudinary and then closes the tab or `POST /api/reports` fails validation, that image stays in Cloudinary (`potholemap/reports`). Scheduled cleanup is out of scope for v1.
2. **No distributed lock for Nominatim's 1 req/s limit:** Across multiple concurrent Vercel function invocations, `GeocodeCache` reduces duplicate lookups for nearby coordinates, but two uncached submissions in different areas at the same second do not share a global mutex.
3. **200-marker `bbox` cap without clustering:** Very dense city views show the newest 200 markers and prompt the user to zoom in rather than clustering markers on the client/server in v1.

---

## 7. Self-Check Questions & Answers

1. **Q:** Why do we call `GET /api/reports/nearby` before uploading the photo to Cloudinary in `SubmitReportPage`?  
   **A:** Checking for duplicates first avoids uploading an image to Cloudinary if the user decides to click **View existing** and cancel their duplicate submission, reducing orphaned uploads.

2. **Q:** Why can't we just accept any `photoUrl` string sent by the browser without calling `cloudinary.api.resource()`?  
   **A:** A malicious client could skip `/api/uploads/sign` and submit an arbitrary external URL, a URL from another Cloudinary folder, or a >5 MB file. `verifyAsset()` checks our cloud name, expected folder prefix, format, and byte size directly with Cloudinary before saving.

3. **Q:** Why must `GET /api/reports/nearby` be declared before `GET /api/reports/:id` in `reportRoutes.js`?  
   **A:** Express matches routes in registration order. If `/:id` came first, a request to `/api/reports/nearby` would be captured with `req.params.id === 'nearby'` and fail ObjectId validation with `400`.

4. **Q:** What happens if Nominatim takes 6 seconds to respond when a citizen submits a report?  
   **A:** `AbortSignal.timeout(4000)` aborts the request at 4 seconds, `geocodingService.reverseGeocode` catches the timeout and returns `{ areaName: null, city: null }`, the report still saves (`201`), and the UI displays `"Unknown area"`.
