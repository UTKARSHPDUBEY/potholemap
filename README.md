# PotholeMap — Crowdsourced Road Issue Reporter

![React 18](https://img.shields.io/badge/React-18-1769AA?style=flat-square)
![Vite](https://img.shields.io/badge/Vite-6-123047?style=flat-square)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-1769AA?style=flat-square)
![Leaflet](https://img.shields.io/badge/Leaflet-OpenStreetMap-15803D?style=flat-square)
![Express](https://img.shields.io/badge/Express-Monolith-123047?style=flat-square)
![MongoDB Atlas](https://img.shields.io/badge/MongoDB-Atlas_2dsphere-15803D?style=flat-square)
![Cloudinary](https://img.shields.io/badge/Cloudinary-Direct_Uploads-1769AA?style=flat-square)
![Vitest](https://img.shields.io/badge/Vitest-Supertest-123047?style=flat-square)

A mobile-first civic-tech web application where citizens photograph and pin road issues (potholes, broken streetlights, open manholes, waterlogging) on a live map, track repairs publicly (`Open` -> `In Progress` -> `Resolved`), and hold repairs accountable with admin completion ("after") photos.

**Live Demo:** [https://potholemap.vercel.app](https://potholemap.vercel.app) _(update if your Vercel project URL differs)_

---

## Why I Built This _(Draft for Owner Review)_

> "I chose this topic because road and infrastructure issues are an everyday, practical problem that benefits directly from transparent public tracking. Building PotholeMap let me combine geospatial queries, direct cloud media uploads, and role-based accountability into a real-world full-stack workflow rather than another generic CRUD app."

---

## Key Features (v1)

- **Geospatial Live Map & Accessible List:** Interactive Leaflet + OpenStreetMap map querying bounded `bbox` payloads (capped at 200 slim markers) synced with a keyboard- and screen-reader-accessible paginated list. Status and severity always pair color with distinct shapes, icons, and text labels.
- **Citizen Reporting Flow:** Browser GPS capture with manual map-pin fallback (`locationSource` recorded as `device` or `manual`), duplicate detection within 25 m using MongoDB `$geoNear` before submission, and signed direct-to-Cloudinary photo uploads (`JPG`, `PNG`, `WebP`, up to `5 MB`) that bypass Vercel's ~4.5 MB body limit.
- **Resilient Reverse Geocoding:** Server-side Nominatim lookup (`areaName` and `city`) with a 4-second timeout and 30-day MongoDB TTL `GeocodeCache`; timeouts never block report submission (`"Unknown area"` fallback).
- **Accountability & Admin Dashboard:** Seeded-only admin accounts view `$facet` aggregation stats, filter reports, transition statuses (setting/clearing `resolvedAt`), attach verified completion ("after") photos, and remove spam reports.
- **Security & Upvotes:** `HttpOnly` JWT cookies (1h expiry), `Origin` + `X-Requested-With` CSRF protection, MongoDB TTL rate limiting, `bcrypt` with 72 UTF-8 byte bounds, and atomic `$addToSet` citizen upvotes blocking self-upvotes on the server.

---

## Architecture

```mermaid
flowchart LR
    Browser["React 18 + Vite + Tailwind + Leaflet<br/>(client/dist on Vercel CDN)"]
    API["Express Monolith Serverless Function<br/>(api/index.js -> server/app.js)"]
    DB[("MongoDB Atlas<br/>Users, Reports 2dsphere,<br/>RateLimitEvent TTL, GeocodeCache TTL")]
    Cloud["Cloudinary<br/>(Direct Browser Upload +<br/>Server Resource Verification)"]
    Nom["OpenStreetMap Nominatim<br/>(Server-Side Reverse Geocoding)"]

    Browser -- "JSON API + HttpOnly Cookie + CSRF Header (/api/*)" --> API
    Browser -- "Signed Direct Image Upload (<= 5 MB)" --> Cloud
    API -- "Mongoose (Global Cached Connection)" --> DB
    API -- "Sign Params & Verify Uploaded Asset" --> Cloud
    API -- "Reverse Geocode (4s timeout)" --> Nom
```

---

## Screenshots / Demo

Add screenshots or screen-recording GIFs to `docs/screenshots/` and link them here before publishing your portfolio:

- `docs/screenshots/map-view.png` — Live map with non-color status shapes, severity pips, and filters
- `docs/screenshots/report-submission.gif` — GPS/manual pin placement, duplicate warning modal, and direct upload
- `docs/screenshots/admin-dashboard.png` — Stat cards, report management queue, and completion photo modal

---

## Local Setup (Plain npm Scripts — No Docker)

### Prerequisites

- Node.js 18+ (tested on Node 26)
- MongoDB Atlas connection string (or local MongoDB instance)
- Cloudinary account (cloud name, API key, API secret)

### 1. Install Dependencies

```bash
npm run install:all
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` at the repository root and fill in your values:

```bash
cp .env.example .env
```

Required variables:

- `NODE_ENV=development`
- `PORT=5000`
- `MONGODB_URI` — MongoDB connection string
- `JWT_SECRET` — Random secret (32+ characters)
- `CLIENT_ORIGIN=http://localhost:5173`
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- `NOMINATIM_USER_AGENT` — Identifiable User-Agent (e.g., `PotholeMap/1.0 (https://github.com/your-handle/potholemap)`)
- `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` — Used only by `npm run seed:admin`
- _(Optional)_ `VITE_MAP_CENTER_LAT`, `VITE_MAP_CENTER_LNG`, `VITE_MAP_ZOOM` — Configurable initial map viewport

### 3. Seed the Admin Account

```bash
npm run seed:admin
```

### 4. Run Locally

Starts both the Express API (`http://localhost:5000`) and Vite client (`http://localhost:5173` with `/api` proxy):

```bash
npm run dev
```

### 5. Quality Checks & Tests

```bash
npm run lint
npm run format:check
npm test
npm run build
```

> Tests use Vitest + Supertest against an isolated `mongodb-memory-server` instance and never touch your Atlas database.

---

## Vercel Deployment & Production Hardening Checklist

1. Connect the repository to a single Vercel project (root `vercel.json` builds `client/` to `client/dist`, routes `/api/(.*)` to `api/index.js`, and rewrites SPA routes to `/index.html`).
2. Create a dedicated least-privilege MongoDB Atlas database user (`readWrite` on the PotholeMap database only, strong password) and allow Vercel's dynamic IPs in Atlas Network Access (`0.0.0.0/0`).
3. Set production Environment Variables in Vercel:
   - `NODE_ENV=production`
   - `MONGODB_URI`, `JWT_SECRET` (new production secret), `CLIENT_ORIGIN=https://<your-production-domain>`
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
   - `NOMINATIM_USER_AGENT`
4. Run `npm run seed:admin` once locally pointing `MONGODB_URI` + `ADMIN_*` at your production Atlas cluster (or run via a temporary local `.env`, then clear production secrets from local disk).
5. Smoke test `GET /api/health`, citizen registration/login, report submission + Cloudinary upload, and admin status/completion photo flow.

---

## Further Documentation

- [API Reference](docs/api.md)
- [Interview Prep & Design Trade-offs](docs/interview-prep.md)
- Learning Notes: [Phase 1](docs/learning/phase-1.md) · [Phase 2](docs/learning/phase-2.md) · [Phase 3](docs/learning/phase-3.md) · [Phase 4](docs/learning/phase-4.md)
