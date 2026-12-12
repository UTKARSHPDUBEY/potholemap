# Phase 3 Learning Note — Admin Dashboard, Filters, Stats & Upvotes

## 1. What Was Built in Phase 3

- **Admin & Stats Endpoints ([reportRoutes.js](../../server/routes/reportRoutes.js), [reportService.js](../../server/services/reportService.js)):**
  - `GET /api/reports/stats` (declared before `/:id`, admin-only): MongoDB `$facet` aggregation returning `countsByStatus`, `topAreas` (excluding `null` / `''`), `thisMonth`, and `total`, with optional `?area=` display filter.
  - `PATCH /api/reports/:id/status` (admin-only, Zod-validated): updates status (`open`, `in_progress`, `resolved`), verifies optional `completionPhotoUrl` against `potholemap/completions` via `uploadService.verifyAsset()`, sets `resolvedAt` when resolved, and clears `resolvedAt = null` when reopened.
  - `DELETE /api/reports/:id` (admin-only): deletes spam or invalid reports.
- **Upvotes Endpoint:** `POST /api/reports/:id/upvote` (citizen-only): blocks self-upvotes on the server and uses MongoDB `$addToSet` for atomic single-vote-per-user uniqueness.
- **Frontend UI:**
  - [`ReportFilterBar`](../../client/src/components/ReportFilterBar.jsx) synced across both [`IssueMap`](../../client/src/components/IssueMap.jsx) (`bbox`) and the paginated report list on [`HomePage`](../../client/src/pages/HomePage.jsx).
  - [`AdminPage`](../../client/src/pages/AdminPage.jsx) with summary stat cards, Top Areas list, semantic accessible `<table>`, [`AdminStatusModal`](../../client/src/components/AdminStatusModal.jsx) (with optional direct Cloudinary completion photo upload), and [`AdminDeleteModal`](../../client/src/components/AdminDeleteModal.jsx).
  - [`UpvoteButton`](../../client/src/components/UpvoteButton.jsx) on list cards and [`ReportDetailPage`](../../client/src/pages/ReportDetailPage.jsx) (which now also displays the admin's "after" completion photo when resolved).

---

## 2. MongoDB `$facet` Aggregation (`GET /api/reports/stats`)

Instead of running four separate `countDocuments` / `aggregate` round-trips from Vercel to MongoDB Atlas, `getReportStats()` runs a single `$facet` pipeline:

```text
Optional $match (area filter on areaName / city)
  └─ $facet:
       ├─ byStatus   -> $group by $status -> { open, in_progress, resolved }
       ├─ topAreas   -> $match areaName not null/empty -> $group -> $sort desc -> $limit 5
       ├─ thisMonth  -> $match createdAt >= UTC start of month -> $count
       └─ total      -> $count
```

- **Why exclude `null` and `''` in `topAreas`?** If Nominatim failed on several submissions, grouping `null` together would make `"Unknown"` appear as a bogus "top area".
- **Why is `?area=` only a display filter?** `areaName` comes from free-text reverse geocoding and can vary in spelling or be `null`. In v1 there is one seeded `admin` tier across all reports; per-ward permissions belong to v1.5 using stable ward IDs (`PROJECT_RULES.md`).

---

## 3. Atomic `$addToSet` Upvotes & Self-Upvote Enforcement

- **Why `$addToSet` instead of read-check-save?** If a citizen double-clicks Upvote rapidly, two concurrent requests could both read `upvotes` before either saves, appending their `userId` twice. `Report.findByIdAndUpdate(id, { $addToSet: { upvotes: userId } }, { new: true })` executes atomically on the MongoDB server—guaranteed idempotent even under concurrency.
- **Why enforce no self-upvotes on the server?** Hiding the button in `UpvoteButton.jsx` is only UX; a user could still `POST /api/reports/:id/upvote` with `curl` or DevTools. `reportService.upvoteReport` checks `existing.submittedBy.toString() === userId` and returns `403 SELF_UPVOTE_FORBIDDEN`.

---

## 4. State Transitions & Folder Isolation

- **Status & `resolvedAt`:** Moving to `resolved` sets `resolvedAt = new Date()`. Reopening to `open` or `in_progress` explicitly resets `resolvedAt = null` so stale resolution dates do not linger.
- **Completion Photo Verification:** Citizens upload to `potholemap/reports`, while admins signing `purpose: 'completion'` upload to `potholemap/completions`. `updateReportStatus` calls `uploadService.verifyAsset(completionPhotoUrl, 'potholemap/completions')` so citizen upload URLs or external URLs cannot be masqueraded as admin repair proof.

---

## 5. Files to Read First

1. [server/services/reportService.js](../../server/services/reportService.js) — `$facet` stats aggregation, `updateReportStatus`, `deleteReport`, and `$addToSet` `upvoteReport`.
2. [server/routes/reportRoutes.js](../../server/routes/reportRoutes.js) — Fixed paths (`/nearby`, `/stats`) declared before `/:id` and role guards (`citizen` vs `admin`).
3. [client/src/pages/AdminPage.jsx](../../client/src/pages/AdminPage.jsx) & [AdminStatusModal.jsx](../../client/src/components/AdminStatusModal.jsx) — Stat cards, accessible table, and completion photo upload flow.
4. [client/src/components/ReportFilterBar.jsx](../../client/src/components/ReportFilterBar.jsx) & [UpvoteButton.jsx](../../client/src/components/UpvoteButton.jsx) — Shared map/list filtering and citizen upvote UI.

---

## 6. Known v1 Limitations (Honest Trade-Offs)

1. **Cloudinary cleanup on delete:** `DELETE /api/reports/:id` removes the MongoDB document, while the associated photo(s) remain in Cloudinary (no background asset cleanup job in v1).
2. **One-way upvotes:** Citizens can upvote a report once (`$addToSet`), with no toggle/un-upvote endpoint in v1.
3. **Single admin scope:** All seeded admins manage all reports; scoped `ward_admin` roles are deferred to v1.5.

---

## 7. Self-Check Questions & Answers

1. **Q:** Why must `GET /api/reports/stats` be registered before `GET /api/reports/:id` in Express?  
   **A:** Otherwise Express matches `/api/reports/stats` against `/:id` with `req.params.id = "stats"`, which fails `mongoose.isValidObjectId("stats")` with `400`.

2. **Q:** How does `$addToSet` prevent duplicate upvotes better than `if (!report.upvotes.includes(userId))` in Node.js?  
   **A:** A JavaScript check-then-save has a race window if two requests arrive simultaneously. `$addToSet` is an atomic MongoDB update operator that inserts the element only if it is not already in the array.

3. **Q:** Why does `PATCH /api/reports/:id/status` clear `resolvedAt` when an admin moves a `resolved` report back to `open` or `in_progress`?  
   **A:** Because a reopened issue is no longer resolved; keeping an old `resolvedAt` timestamp would corrupt resolution metrics and mislead citizens.

4. **Q:** Why do we validate `completionPhotoUrl` against `potholemap/completions` instead of `potholemap/reports`?  
   **A:** Separating folders enforces that completion photos come from an admin-signed upload (`purpose: 'completion'`) rather than reusing an arbitrary citizen report image.
