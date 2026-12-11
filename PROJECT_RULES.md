# PROJECT_RULES.md — PotholeMap

Tool-agnostic rules for **any** AI coding agent working on this repository. They apply equally to every agent and tool; nothing here assumes a specific product.
The owner may switch agents mid-project. These rules and the docs listed below are the continuity.

---

## 1. Reading order (do this first, every session)

1. `requirements.md` — the spec. Source of truth for scope and behavior.
2. `PROJECT_RULES.md` — this file.
3. `implementation_plan.md` and `task.md` — if they exist (see section 12).
4. The actual code and `git log`. **Code is ground truth for what exists**; docs are ground truth for what is intended. Report any mismatch to the owner; do not silently pick one.

## 2. Ground rules

1. **Never invent** personal details, project details, scope, tech choices, API keys, passwords, URLs, or environment values. If something is missing or ambiguous, **ask the owner**.
2. Everything in `requirements.md` section 15 (open questions) must be answered by the owner (or approved by them) before the affected work starts.
3. Do not add features, pages, endpoints, or dependencies beyond the current phase and `requirements.md`. No "while I'm here" extras.
4. If a requirement seems wrong, infeasible, or conflicts with another, **stop and raise it** with options and a recommendation. Do not work around it silently.
5. Never claim something works without running it. Say what was and was not verified.

## 3. Fixed tech stack (no substitutions without owner approval)

Plain JavaScript (ES modules), React 18 + Vite + Tailwind, Leaflet/React-Leaflet, Node + Express monolith, MongoDB Atlas + Mongoose, JWT + password hashing (`bcrypt`, or `bcryptjs` if native builds fail on Vercel; owner approves any switch), Cloudinary with signed direct-to-Cloudinary uploads (default; Multer memory storage only if the owner chooses that in Q3), Nominatim behind `geocodingService.js`, Zod, ESLint + Prettier, Vitest + Supertest, hosted on Vercel (Express as one serverless function) + Atlas.

**Not used:** TypeScript, Docker/Compose, npm workspaces/Turborepo, OpenCage (future only), Render, any ORM other than Mongoose.

## 4. Deployment-aware coding rules (Vercel serverless)

- Export the Express `app` separately from `listen`; local dev has its own entry file.
- Cache the Mongoose connection across invocations.
- No filesystem writes; memory storage for any server-side upload handling.
- **Photos that can exceed ~4 MB never pass through the Express function** (Vercel's request body limit is about 4.5 MB; verify in official docs before designing around it). Default: signed direct-to-Cloudinary upload.
- Verify `bcrypt` on a real Vercel deploy (Phase 1 skeleton deploy, Q8). If native build fails, propose `bcryptjs` and get approval; stored hashes stay compatible.
- Timeouts on every external call (Nominatim, Cloudinary, DB).
- Never rely on in-memory state being shared between requests.
- Check current Vercel limits (request body size, execution time) against official docs before designing around them; state what you verified.

## 5. Coding standards

- Structure: routes -> controllers -> services -> models. No business logic in routes.
- Small, single-purpose functions and files. Descriptive names. No dead code, no commented-out code.
- **Readable over clever.** Prefer the plain, common approach a learner can follow.
- Comments explain **why**, not what.
- Validate all external input with Zod on the server (authoritative) and client. Consistent JSON error shape; correct HTTP status codes; no stack traces in production responses.
- Fixed routes (`/nearby`, `/stats`) declared **before** `/:id`.
- Config (duplicate radius, page size, limits) in named constants or env, never magic numbers scattered in code.
- ESLint + Prettier must pass before every commit.
- Design system: use the approved one only. Follow the accessibility bar in `requirements.md` section 11 on every component.

## 6. Learning-first rules (the owner must fully understand the project)

This is a resume project. The owner must be able to explain every part in an interview.

1. **Phase teaching note.** At the end of each phase, write `docs/learning/phase-N.md` (short, about one page): what was built; the request/data flow end to end (for example browser -> route -> middleware -> controller -> service -> DB); key concepts used (JWT, password hashing, 2dsphere index, `$geoNear`, `$addToSet`, signed direct upload, etc.) explained simply; **why** each significant choice was made and what the alternative was; the files to read first; 3-5 self-check questions **with answers**. Also summarize it briefly in chat.
2. **Interview prep at the end.** After Phase 4, write `docs/interview-prep.md`: Q&A on architecture, design decisions and trade-offs (monolith first, serverless constraints, geocoding limits, why admin scoping was deferred), security choices, testing, problems hit and how they were solved. Include draft resume bullets **only for features actually built and verified**; mark them as drafts for the owner's approval.
3. Explain each new library or concept in one or two plain sentences **when first introduced**. Every new dependency needs a one-line justification in the plan.
4. No unexplained "magic". If code relies on a non-obvious behavior, say so in a comment or the phase note.
5. Prefer small, focused commits so the owner can follow the history.
6. Do not build ahead of the current phase, so the owner is never asked to understand code from a later phase.
7. Teaching notes must be honest: include known limitations (for example serverless rate limiting) rather than hiding them.

## 7. Working process

1. Read the docs (section 1). Ask **all** remaining questions in one consolidated batch (not one at a time). Wait for answers.
2. Produce `implementation_plan.md` and `task.md`. **Write no application code before the owner approves them.** Stop and wait.
3. `implementation_plan.md` must contain: phases matching `requirements.md` section 12; file-level plan per phase; dependency list with one-line justifications; how each open question was resolved; serverless risks and mitigations; test plan per phase; the Vercel layout proposal (Q4).
4. `task.md` is a checklist by phase with status per item, a "current phase" marker, and a **Handoff notes** section at the top (see section 12).
5. Implement one phase at a time. At each **phase gate**: run lint and tests, update `task.md`, write the learning note, summarize what changed and what to verify manually, then **stop for owner approval** before the next phase.
6. **Also stop and ask before:** choosing the auth token storage method (Q1), proposing/using the design system (Q2), the photo upload approach (Q3), adding a dependency not in the plan, changing the data model or API, or deviating from `requirements.md`.
7. Keep `task.md` current as work happens, not just at the end.

## 8. Git conventions

- **Conventional Commits** (`feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`).
- Feature branches for significant changes (for example `feature/auth`, `feature/report-submission`, `feature/map`, `feature/admin-dashboard`); not one branch per week.
- Focused, descriptive commits; merge to the main branch only after owner review.
- Never commit `.env` files, secrets, or `node_modules`.

## 9. Testing rules

- Vitest for unit tests, Supertest for API integration tests, against an isolated test database (never the production database).
- Minimum coverage: registration and login; unauthorized access to protected endpoints; report creation and validation; admin status updates; duplicate detection query; upvote uniqueness.
- Add tests in the phase where the feature is built. A phase gate does not pass with failing tests.
- No Lighthouse score gate; measure performance after the core works.

## 10. Security rules

- Never hardcode or invent secrets. `.env.example` holds placeholder names only.
- No server credentials in frontend code. Only intentionally public values reach the client.
- Passwords hashed with bcrypt (or approved bcryptjs); `passwordHash` never returned or logged.
- Direct uploads: sign only for authenticated users; constrain folder, formats, and size in the signing parameters/upload preset; validate the returned asset (own account, folder, type, size) before saving its URL; rate limit the signing endpoint.
- Admin accounts created **only** by the seed script; registration endpoint can only create citizens.
- Role middleware on every protected route; validate ownership and role on the server, never trust the client.
- Rate limit sensitive endpoints within serverless limits (Q5); document the limitation.
- Nominatim usage policy: identifiable User-Agent, max 1 request/second, no per-map-move requests, caching where appropriate.
- Enforce upload size and type outside the browser (signing parameters/upload preset and returned-asset validation, or server checks if Multer is used); never trust extensions or client checks alone.
- Do not treat free-text `areaName` as an authorization boundary.

## 11. Things to avoid

- Inventing data, keys, copy, statistics, or personal details (statistics need a source the owner has verified).
- Claiming official ward detection anywhere in code, UI, or docs.
- TypeScript, Docker, workspaces, or any tool-specific config files or syntax in shared docs.
- Building v1.5 or stretch features (email, ward microservice, `ward_admin`, GeoJSON wards, heatmap, PWA, ML, Twilio, CI/CD) unless the owner explicitly opens that phase.
- Storing JWTs in `localStorage` as a long-lived credential unless the owner chose it in Q1 with the trade-offs documented.
- Relying on color alone to communicate status.
- Large unreviewable commits, or rewriting working code without a stated reason and approval.
- Restarting from scratch when taking over (section 12).

## 12. Agent switching and handoff

The owner switches between agents. When you **start** in an existing repo:
1. Read all docs and inspect the code, `git status`, and `git log`.
2. Treat existing code and docs as ground truth. **Do not restart, re-plan from scratch, or rewrite working code.**
3. Reconcile `task.md` against the code (mark what is actually done), report discrepancies, and continue from the current phase.
4. Confirm your understanding of the current state with the owner in a short summary before making changes.

When you **stop** (phase gate, session end, or being switched out), update the **Handoff notes** at the top of `task.md`: current phase and item, what is done, what is in progress, decisions made and why, open questions, how to run and test locally, known issues, and the exact next step.

## 13. Definition of done (per phase)

- Phase scope in `requirements.md` section 12 fully met, nothing beyond it.
- Lint and tests pass; features manually verified and stated as such.
- Accessibility and security rules applied to new code.
- `task.md` and Handoff notes updated; `docs/learning/phase-N.md` written.
- Owner has reviewed and approved.
