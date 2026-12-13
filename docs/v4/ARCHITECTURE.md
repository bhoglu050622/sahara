# Sahara v4 — Architecture & Parallel Build Contract

Repo: `~/sahara-local/sahara-v4` (local only, no remote, pre-push hook blocks pushes). Seeded from v3 tag `v3-merge3` (`3cc0e9d`).
Baseline (measured on seed): 125 vitest files / **685 tests passing**. Next 16.4.6, React 19.3, Zod 4, Tailwind 4.

## 0. Ground truth about the v3 codebase (read before coding)
- **Marketing + app frontend is static HTML in `public/`** (`public/index.html`, `public/*.html`, `public/app/*.html`) with shared assets in `public/shared/` (`tokens.css` already has Chalk/Haldi/Neel/Call/Stop, `site.js` builds the nav via a `links` array, `sahara-api.js` bridge, `audio-player.js`, `voice-input.js`, `ai-badge.css`, `marketing-p3.js`). `next.config.ts` rewrites `/` → `/index.html`.
- React/Next pages live in `src/app/**` (login, onboarding, call, dashboard, elder, family, …) and API routes in `src/app/api/**` incl. the full v3 API `src/app/api/v3/**` and v3 domain in `src/v3/**` (events, `live-sse.ts`, `p3-sse.ts`, `call-trace.ts`, `seed-v3.ts`, `demo-ids.ts`).
- Security today: `src/middleware.ts`, `src/lib/server/security-headers.ts` (Permissions-Policy currently `camera=()` — must allow `camera=(self)` for `/app/video-call`), `src/lib/server/admin.ts` (`adminAuthorized`), `src/lib/server/ratelimit.ts`, `src/lib/auth/*`.
- **Audio:** 64 Hindi + 64 Punjabi Sarvam clips in `public/clips/{hi,pa}` with a manifest; `public/demo/replay-call.mp3`. **7 clips per locale (incl. the greeting) literally SAY "Taya ji" in the audio.** Text can be changed, audio cannot without re-render (`npm run clips:render`, needs `SARVAM_API_KEY` — operator step, do NOT run it; it spends Aman's credits). Until re-rendered: players/demo must skip those clips (mark them `legacyName: true` in the manifest/index and filter them out).
- Path note: `public/app/` is static; a Next route at `src/app/app/video-call/page.tsx` serves `/app/video-call` without conflict (no `public/app/video-call*` file may be created).

## 1. Shared contracts (already on `main`, do not edit in tracks)
Created on `main` before branching, so every worktree starts with byte-identical copies (no add/add conflicts):
- `src/v4/contracts/index.ts` — CAST (Papa ji / Rohit in Bengaluru / Dr. Neha Mehta), `RECOVERY_14D`, `WEEK_METRICS` (6 of 7, 54 min), `WHATSAPP_MORNING_DONE`, safety constants (`STOP_KEY`, `STOP_BUDGET_MS=300`, `PAIN_HALT_THRESHOLD=4`, `CALM_CHECKIN_SECONDS=30`), `Mode`, `ProviderId`, `ProviderConfigMap`, `ProviderPublicStatus`, `ModeStatus`, `V4Event` types, `API` paths, CSRF/cookie names, `VideoSessionRequest/Response`, `V4_MEDIA`, `CAMERA_PRIVACY_LABEL`.
- `src/v4/runtime/bus.ts` — `publishEvent()`, `subscribe()`, `recentEvents()`, `clearEvents()` (in-memory globalThis singleton).
- `src/v4/runtime/mode.ts` — `getModeSync()`, `getModeStatus()`, `isKilled()`, `getProviderMode()`.
- `src/v4/runtime/providers.ts` (server-only) — `getProviderConfig(id)`, `reserveSpend(id, units)`.
- Deps already installed on main: `motion` 15 (MIT), `@mediapipe/tasks-vision` 1.3 (Apache-2.0), `server-only` (MIT). `vitest.config.mts` aliases `server-only` to a stub.
**Runtime files (`src/v4/runtime/*`) are owned by Track A**: A may change internals (back them with the vault/store) but must keep every exported name and signature. B and C only import. Contract change needed? Write it under "Contract change requests" in STATE.md and code against the existing signature.

## 2. File ownership (strict — edit only your own paths)
| Path | Owner |
|---|---|
| `src/v4/runtime/**`, `src/v4/server/**` (vault, auth, rbac, csrf, ratelimit, ssrf, store, seed, sse) | A |
| `src/app/admin/**` (React `/admin` Key & Control Panel), `src/app/api/admin/**` | A |
| `src/app/api/v4/**` **except** `src/app/api/v4/video/**` | A |
| All other `src/app/api/**` (incl. `v3`), `src/v3/**`, `src/lib/server/**`, `src/lib/auth/**`, `src/middleware.ts` | A |
| `next.config.ts`, `package.json`, `package-lock.json`, `.env.example`, `vitest.config.mts`, `playwright.config.ts`, `Dockerfile`, `services/**` | A |
| Legacy `tests/*.test.ts`, `tests/v3/**` (+ snapshots), `tests/v4/security/**`, `tests/v4/backend/**`, `e2e/v4/admin-*.spec.ts` | A |
| `src/app/app/video-call/**`, `src/v4/video/**`, `src/app/api/v4/video/**`, `public/v4-media/mediapipe/**`, `scripts/v4/mediapipe-*`, `tests/v4/video/**`, `e2e/v4/video-*.spec.ts` | B |
| `public/**` (except `public/v4-media/**`), `src/app/layout.tsx`, `src/app/globals.css`, `src/app/page.tsx`, all other `src/app/**` React pages, `src/components/**`, `src/lib/**` except `server`/`auth`, `content/**`, `scripts/**` except `scripts/v4/mediapipe-*`, `e2e/**` except A/B v4 specs, `tests/v4/frontend/**`, `docs/**` except `docs/v4/ARCHITECTURE.md` | C |
| `public/v4-media/*.png|mp4|jpg` (generated assets) | frozen (nobody edits) |
| `docs/v4/STATE.md` | shared: each track edits ONLY its own section |

Exceptions / cross-track rules:
- **Legacy tests with copy assertions** ("Taya ji" etc.) that test C-owned code (`src/lib` non-server, `src/components`, `content`, `public`): C may edit them; list each such file in C's STATE section. A edits all other legacy tests. Expect at most trivial merge conflicts there; the integrator resolves.
- **No new npm deps** without being A; B/C needing one: record it in STATE (prefer vendor-free code or the already-installed packages).
- **Static pages using motion:** C vendors `node_modules/motion/dist/*` ESM/UMD into `public/shared/vendor/motion/` via a C-owned copy script (or uses CSS/Web Animations where enough). React pages import `motion/react`.
- **Nav:** C adds `/app/video-call` (and the Live/Demo pill) in `public/shared/site.js` and React layout/nav.
- **Routes A adds in `next.config.ts`:** keep `/`→`/index.html`; add rewrites `/app/live`→`/app/live.html`, `/app/dashboard`→`/app/dashboard.html`, `/app/physio`→`/app/physio.html`, `/app/weekly-report`→`/app/weekly-report.html` (existing `/dashboard` redirect stays). `/robots.txt` and `/sitemap.xml` stay static files owned by C.
- **Taya ji sweep:** each track sweeps its own paths. Target: `grep -rni "taya" src content public/*.html public/app public/shared tests e2e scripts docs` → 0 hits, except the clips manifest `legacyName` flags and a single note in STATE.md.

## 3. API contracts
All JSON, Zod-validated, `Cache-Control: no-store`. Errors: `{ error: { code, message } }` with no stack/secret.

### Public / v4 (Track A unless noted)
- `GET /api/v4/stream` — SSE. Sends `retry: 3000`, then the last 20 `recentEvents()` as `event: v4` frames, then live events; `: ping` heartbeat every 15 s; unsubscribe on abort. Public in demo mode (demo events only); real elder events require Family/Clinician/Admin session. Also forwards v3 live events (bridge from `src/v3/core/live-sse.ts`) so `/app/dashboard` and `/app/physio` see both.
- `GET /api/v4/mode` — `ModeStatus` + `ProviderPublicStatus[]` (no secrets). Public.
- `POST /api/v4/events` — client-originated events (types: `call.*`, `video.*`, `pain.reported`, `guardrail.audit`), body `V4EventInput` validated by Zod, same-origin check, rate-limited 60/min/IP; server re-publishes with `publishEvent`. Pain ≥ 4 auto-publishes `alert.raised` + `whatsapp.queued` to Rohit and Dr. Neha.
- `POST /api/v4/video/session` (**Track B**) — `VideoSessionRequest` → `VideoSessionResponse`. Logic: kill switch `video` → demo/`kill_switch`; provider mode demo → `demo_mode`; `getProviderConfig("muse")` null → `not_configured`; `reserveSpend("muse", 1)` false → `spend_cap`; else POST to `${endpoint}` (5 s timeout, HTTPS only, SSRF guard: no private IPs) with server-held key, return only short-lived `embedUrl`/`token`; any failure → demo/`provider_error`. Publishes `video.session_started`. Same-origin + rate limit.

### Admin (Track A) — every route: server-side session check + role `admin` + CSRF on mutations + rate limit
- `POST /api/admin/login` `{ password, totp? }` → sets `sahara_admin` (HMAC-SHA256 signed, HttpOnly, SameSite=Strict, Secure in prod, idle 15 min, absolute 8 h) + `sahara_csrf` cookie; returns `{ ok, csrfToken }`. Lockout: 5 failures/15 min per IP+account, progressive backoff (1, 2, 4… min, max 60).
- `POST /api/admin/logout`, `GET /api/admin/session` → `{ authenticated, role, expiresAt }`.
- `GET /api/admin/providers` → `ProviderPublicStatus[]`. `PUT /api/admin/providers` `{ id, fields }` (fields per `ProviderConfigMap`) → encrypts and stores, returns `ProviderPublicStatus` (masked last-4 only). `DELETE ?id=`.
- `POST /api/admin/providers/test` `{ id }` → `{ ok, latencyMs, message }` (server-side probe, demo-safe; never echoes key).
- `GET|PUT /api/admin/settings` → `{ mode, providerModes, killSwitches, allowedPhones: string[] (E.164), spendCaps: Record<ProviderId, { dailyUnits: number }> }`.
- `POST /api/admin/reset` → re-seeds demo store, `clearEvents()`, publishes `demo.reset`.
- Wrong role → 403, no session → 401, bad CSRF/origin → 403, bad body → 400, locked → 429.

## 4. Vault & auth (Track A)
- Store file `data/v4/vault.json` (gitignored `/data`, `DATA_DIR` respected): `{ version: 1, alg: "aes-256-gcm", entries: { [providerId]: { iv: b64(12B), tag: b64(16B), ct: b64, last4, updatedAt } } }`. AAD = providerId. Key = `ADMIN_MASTER_KEY` (32 bytes base64/hex). Missing in dev → derive from a fixed dev salt with a loud warning; missing in production → Live mode and key writes refused.
- Settings (non-secret) in `data/v4/settings.json`; demo store in `data/v4/demo-store.json` seeded from `CAST`/`RECOVERY_14D`.
- Admin password: `ADMIN_PASSWORD_HASH` (`scrypt$N$r$p$salt$hash`); dev-only default password documented in `.env.example`, refused when `NODE_ENV=production`. Optional `ADMIN_TOTP_SECRET` (base32, RFC 6238, ±1 step). Session secret `ADMIN_SESSION_SECRET`.
- Headers (all routes): CSP (default-src 'self'; script-src 'self' 'wasm-unsafe-eval' (+ existing needs); media/img self data blob; frame-src/connect-src add the origin of `MUSE_ENDPOINT` if set), HSTS (prod), XFO DENY, nosniff, Referrer-Policy strict-origin-when-cross-origin, Permissions-Policy `camera=(self), microphone=(self), geolocation=()`.

## 5. Seed (single source of truth)
Everything reads `src/v4/contracts` CAST / WEEK_METRICS / RECOVERY_14D. A updates v3 server seeds (`seed-v3.ts`, `p3-seed-series.ts`, `src/lib/server` seeds, WhatsApp templates) to these values/names. C updates static pages + `public/shared/*` copy and `/api/v4/mode`-driven pills. Numbers shown anywhere must equal: 6 of 7 mornings, 54 minutes this week, today 10 min pain 1/5.

## 6. Tests & verification
- Vitest picks up `tests/**/*.test.ts`. New: `tests/v4/security/*` (A), `tests/v4/backend/*` (A), `tests/v4/video/*` (B), `tests/v4/frontend/*` (C). Must keep 685 legacy tests green (update copy assertions only).
- Playwright: `e2e/v4/admin-*.spec.ts` (A), `e2e/v4/video-*.spec.ts` (B), `e2e/v4/story-*.spec.ts`, `e2e/v4/no-taya.spec.ts` (C). Run against `npm run build && npm start`.
- Integrator (after merge): `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npx playwright test e2e/v4 e2e/v3/p3-stop9-latency.spec.ts …`, grep for Taya, secret-leak grep over `.next/static`.
