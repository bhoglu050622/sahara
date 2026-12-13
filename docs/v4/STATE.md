# Sahara v4 — STATE (living tracker)

Last updated: Phase 4 integrator — 11 Dec 2026 IST.

## Decisions
- Local-only repo `~/sahara-local/sahara-v4`, seed commit `seed: v3-merge3`, no remote, pre-push hook blocks pushes.
- Planner model: `claude-opus-5-5-high` (frontier). Executor model: `composer-2.5`. Integration/review: Grok Bot.
- Home + app screens stay static HTML in `public/`; React for `/admin` and `/app/video-call`.
- Shared contracts + runtime stubs on main before branching (ARCHITECTURE §1).
- **7 clips per locale (hi/pa)** still say the old spoken name in **audio** only → `legacyName: true` in manifests; players/video/demo skip them. Manifest **text** uses Papa ji; re-render is operator-only (`npm run clips:render`, do not run in agents).

## Asset inventory (`public/v4-media/`, illustrative)
- hero-papaji-veranda.png · papaji-gentle-mobility.png · rohit-bengaluru-whatsapp.png · video-companion-physio.png · hero-papaji-motion.mp4 + poster

## Baseline
- Seed vitest: 685 legacy tests.

## Track A — security-backend
- [x] Vault, admin auth, `/admin`, `/api/admin/*`, v4 mode/stream/events, headers, middleware, tests (see Phase 4 below).

## Track B — muse-video
- [x] Video broker, `/app/video-call`, MediaPipe under `/v4-media/mediapipe/`, stop-9, video tests.

## Track C — frontend-story
- [x] Cast sweep, static story, v4-media, badges, SEO, legacy clip flags.

## Contract change requests
(none)

## Verification (integrator) — Phase 4
- [x] `npx tsc --noEmit`
- [x] `npx eslint --quiet .`
- [x] `npx vitest run` → **137 files / 743 tests** green
- [x] `npm run build`
- [x] Playwright (`E2E_PORT=3100`, `npm run build` + `next start`): **28 passed**, **1 skipped** (`e2e/v3/p3-sse-trace.spec.ts` stream alias — intentional skip guard)
- [x] Security suite `tests/v4/security/**` → **33 tests**
- [x] Middleware edge gate on `/api/admin/*` (HMAC `sahara_admin` at edge); public `/v4-media`, `/robots.txt`, `/sitemap.xml`, `/api/v4/video/session`
- [x] `docs/v4/STAGE-DEMO.md` runbook
- [x] `.env.example` + `scripts/v4/hash-admin-password.mjs`

### Playwright (28 passed)
- `e2e/v4/admin-panel.spec.ts`
- `e2e/v4/integration-stage.spec.ts` (404 sweep, v4-media, badges, SSE bridge, admin mask, stop-9)
- `e2e/v4/no-taya.spec.ts`
- `e2e/v4/story-home.spec.ts`
- `e2e/v4/video-call.spec.ts`
- `e2e/v3/p3-calls-zero-404.spec.ts` (8 pages)
- `e2e/v3/p3-stop9-latency.spec.ts`
- `e2e/v3/p3-sse-trace.spec.ts` (trace only; stream test skipped)
- `e2e/media-public.spec.ts`

### Measured stop-9 latency (e2e integration, keyboard on `/app/video-call`)
- **0 ms** reported in UI (`data-testid="video-stop9-ms"`); budget **< 300 ms** (Playwright asserts pass).

### Known gaps
- Seven hi/pa Sarvam clips: audio says old name until operator re-render.
- Stable demo id strings still contain `demo-elder-papa-ji` for session compatibility (display copy is Papa ji).
- `public/images/hero-papaji-phone.*` duplicated from legacy filenames for dashboard srcset (frozen photo assets).
## Integrator review (Grok Bot, 12 Dec 2026 IST)
- Renamed the last internal demo IDs (`demo-elder-taya-ji` → `demo-elder-papa-ji`, `demo-link-rohit-taya-ji` → `demo-link-rohit-papa-ji`, `prog-taya-knee-w3` → `prog-papaji-knee-w3`) plus README / gateway test / fixtures. Old local store moved to `data/sahara.json.pre-v4-rename` so the demo reseeds with the new IDs.
- Re-verified on main: tsc 0 errors · eslint --quiet 0 errors · vitest 137 files / 743 tests passing (tests/v4/security: 6 files / 34 tests) · `npm run build` passing · Playwright (E2E_PORT=3100, workers=1) 28 passed / 1 skipped (`p3-sse-trace` stream alias guard) · video-call Stop-9 in-page latency reported 0 ms (under 1 ms, keypress to media pause).
- Only remaining "Taya" mentions: Hindi word "bataya" (false positive), the clip manifest `legacyName` flags, test assertions that check the name is absent, the one-off sweep script, and historic docs.
- Known gap: 7 Hindi + 7 Punjabi Sarvam clips still SAY the old name in the audio. They are flagged `legacyName` and filtered out of players. Re-render needs `SARVAM_API_KEY` + `npm run clips:render` (an operator step that spends Sarvam credits).

## v4-build2 (12 Dec 2026 IST) — judge features
- Executor: 3 parallel `cursor-agent` workers on `composer-2.5-fast` (git worktrees wt1/wt2/wt3), integrated by Grok Bot.
- wt1: honest AI badges (no Wispr API claim, per Scaler 12 Dec FAQ), Round 2 Jury Q&A modal (`public/shared/v4-jury-*`, Shift+J), judge sandbox link on home.
- wt2: Off-script Judge Voice Sandbox on `/app#judge-sandbox` + `POST /api/v4/sandbox/interrupt` (SSE event, Gemini <=2.5 s else deterministic fallback), "Under the Hood" telemetry drawer (Shift+T).
- wt3: `GET /api/v4/health` (no secrets), `/admin` Pre-Stage Readiness checklist, provider timeouts (voice/LLM <=2.5 s, Muse <=3 s) via `src/v4/server/fetch-with-timeout.ts`.
- Integrator: `/app` rewrite to `/app/index.html`; video-call pose loop publishes FPS to the drawer; pinned clock in two date-dependent v3 seed tests; Playwright escapes `$` in the e2e hash when `.env.local` defines it; `e2e/v4/build2-features.spec.ts`; `docs/v4/LOCAL-TEST-GUIDE.md`.
- Legacy specs outside the v4 gate (hero-layout, motion, no-dev-text, one-language-ui, a11y cookie) target the pre-v4 React landing and fail against the static home; not part of the stage gate.
