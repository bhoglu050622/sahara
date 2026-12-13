# Agent A: Foundation + Core (agent id: a-foundation-core)

You run first, in the main checkout `~/sahara-local/sahara-v3` (branch `main`). Port 3100, gateway 8180. The other five agents start from your tag `v3-foundation`, so speed and correctness of phase 1 matter most.

## You own
Repo setup; `next.config.ts`; `src/middleware.ts`; `src/lib/server/security-headers.ts`; `src/lib/server/migrate.ts`; the `StoreData` v3 fields in `src/lib/types.ts` (additive only); `src/v3/contracts/**`; `src/v3/core/**`; `src/app/api/v3/{demo,setup,state,elders,calls/route.ts,calls/[id],live,internal,health}/**`; `scripts/v3/{sync-frontend.sh,inject-bridge.mjs,scheduler.mjs}`; `scripts/start-all.mjs`; `docker-compose.yml`; `.env.example`; `AGENTS.md`; `public/fonts/**`; `tests/v3/core/**`; `docs/v3/baseline-failures.md`. During phase 1 only, you also create **stub files** at every path in plan §8 "ports" table and every route in §5. Once you tag, those belong to their owners.

## Phase 1 (target 75 min). Tag `v3-foundation` at the end.
1. `npm ci`. Run `npm run gate` once **before any change** and write the failing tests, if any, to `docs/v3/baseline-failures.md`. Then `git commit`.
2. `git remote -v` must be empty, and `.git/hooks/pre-push` must exit 1. Check both.
3. **Contracts:** create `src/v3/contracts/index.ts` with the exact TypeScript in plan §8, verbatim. Create `src/v3/contracts/ports.ts` re-exporting the function signatures listed in the §8 ports table as types.
4. **Stubs:** at every port path in §8 (`src/v3/domain/flow.ts`, `plan.ts`, `prompts.ts`, `safety.ts`, `src/v3/telephony/index.ts`, `src/v3/messaging/subscriber.ts`, `src/v3/insights/ask.ts`, `src/v3/programs/library.ts`, `src/v3/context/index.ts`, `src/v3/jobs/index.ts`), write a working stub that type-checks and returns deterministic fixture data.
   - The `stepFlow` stub must already honour `dtmf 9` → `phase:"stopped"` + `stop.keypad` event + a `calm_check` timer of 30000.
   - Mark each stub file's header `// STUB by A — owner: <agent>`.
5. **Store v3:** add the §4 fields to `StoreData` as optional, plus `version: 2 | 3`.
   - Write an additive `migrate.ts` step 2→3 that fills empty arrays and maps.
   - Write `src/v3/core/repo.ts` (typed accessors for every v3 collection) and `src/v3/core/seed-v3.ts` (plan §4 seed: Papa ji, his son Rohit as primary family (WhatsApp recipient), Dr. Neha Mehta, knee program week 3 of 6, BP tablet 08:00, 14 days of history matching the dashboard copy "6 of 7 mornings, 54 min, knee mentions Tue/Sat/Mon").
   - Every v3 call must also be able to write a legacy `SessionRecord`.
6. **Event bus:** `src/v3/core/events.ts` with `emit(callId, carrier, draft)`, which appends to `callEvents` (cap 5000), notifies subscribers, and calls `onCallEvent` from `@/v3/messaging/subscriber` inside try/catch so it never throws into the call path. Also `subscribe(fn)` and `recent(elderId, n)`.
7. **Routes:** create every `/api/v3/*` route in plan §5 as a typed stub returning seed fixtures, with zod validation of inputs. Fully implement your own routes:
   - `demo/session`: role family|clinician; `stage:true` binds to the canonical store only if `SAHARA_MODE=demo`, or with the admin token and `SAHARA_STAGE_ALLOW=1`. Reuse `src/app/api/auth/demo/route.ts` logic without editing it.
   - `demo/reset`.
   - `demo/advance {ms}` (demo mode only): moves the demo clock forward and runs due timers and jobs through `runDueJobs`.
   - `setup`: map every localStorage key in plan §3 exactly; tests per key.
   - `state` → `DashboardState`.
   - `elders/[id]` PATCH.
   - `calls`, `calls/[id]`.
   - `live`: SSE with a 15 s heartbeat and replay of the last 20 events.
   - `internal/call-events`: admin-token auth, the same as the existing `withAdmin`.
   - `health`.
8. **Static site:**
   - Write `scripts/v3/sync-frontend.sh [drop-dir]`, defaulting to `~/sahara-local/sahara-site-drop/site`. It rsyncs into `public/`, never deleting `public/clips`, `public/audio`, `public/media` or `public/fonts`, and excludes `_src/` folders. Before overwriting, it prints any path collision with existing prototype `public/` files.
   - Write `scripts/v3/inject-bridge.mjs`. It idempotently adds `<script src="/shared/sahara-api.js" defer></script>` before `</body>` on every `.html` under `public/`, and replaces the Google Fonts `<link>`s with `<link rel="stylesheet" href="/fonts/fonts.css">`.
   - Run both. Create `public/shared/sahara-api.js` as an empty stub (`/* owner: F */`).
   - Self-host the fonts into `public/fonts/` with a `fonts.css`: Baloo 2 500–800, Mukta 400–700, and Mukta Mahee or Baloo Paaji 2 for Gurmukhi. Copy them from `@fontsource` packages: request the devDeps by writing them into `package.json` yourself (you own it in phase 1), or download the woff2 files once.
9. **`next.config.ts`:**
   - A `beforeFiles` rewrite `/` → `/index.html`.
   - Redirects (non-permanent) `/dashboard` → `/app/dashboard.html` and `/setup` → `/app/setup-1.html`.
   - Keep `/call` and `/demo`.
10. **`src/middleware.ts`:** add the public prefixes listed in plan §2.2. Write tests showing that static pages load without a session and that `/api/v3/state` returns 401 without one.
11. **CSP:** keep it strict. Add a test that no `fonts.googleapis.com` reference remains in `public/**/*.html`.
12. **D8:** update `scripts/check-banned-phrases.mts` (you own it for this change) so `therapy` is allowed only inside "physiotherapy", and `patient` only inside `data-patient` attributes and the `public/app/physio.html` copy. Keep `diagnos` and `treatment` banned. Add a test.
13. **`AGENTS.md`:** append a "v3 rules" section with the ownership table from plan §9 and the rules block above.
14. **Verify:** `npm run gate && npm run build` green. `npm run dev -- -p 3100`, then curl `/`, `/app/dashboard.html`, `/calls/index.html`, `/api/v3/health` and `/api/v3/demo/session` (all 200). Commit, then `git tag v3-foundation`. Write in your log: "FOUNDATION READY".

## Phase 2 (until merge 1, Fri 09:30)
- **SSE robustness:** reconnect works, and events from `/api/v3/internal/call-events` appear on `/api/v3/live`.
- **`scripts/v3/scheduler.mjs`:** every 20 s it POSTs `/api/v3/jobs/tick` with the admin token from env. When the token is missing it logs a clear message and exits 0. Hook it into `scripts/start-all.mjs` behind `SAHARA_SCHEDULER` (default on).
- **`docker-compose.yml`** (P0-2 in `docs/v3/backend-repo-plan.md`):
  - Pass through all env names from plan §13 with empty defaults.
  - `env_file` optional.
  - A fresh clone with no `.env` must start healthy.
  - Update `.env.example` and `scripts/check-env-example.mts` expectations so the gate diffs compose, `.env.example` and the README table. Coordinate the gateway Dockerfile through C's request file; that file is C's.
- **Seed history** realistic enough for the dashboard numbers, plus a `tests/v3/core/seed.test.ts` asserting those numbers.

## Merge duty (at each window: Fri 09:30, 13:00, 22:30, Sat 08:00)
On `main`:
1. `git merge --no-ff v3/<agent>` in the order b-call-brain → e-programs-context-jobs → c-telephony → d-family-ai → f-bridge-e2e. The owner's version wins in owned paths. You resolve contracts and `package.json`.
2. After each merge: `npm ci && npm run gate`. At the end: `npm run build && npx playwright test e2e/v3 && npx tsx scripts/v3/critical-path.mts --base http://127.0.0.1:3100`.
3. If an agent's merge breaks main, revert it (`git revert -m 1 <merge>`) and record why in `docs/v3/log/<agent>.md`.
4. Apply contract requests from `docs/v3/requests/*.md`, additive only.
5. Tag `v3-merge-N`. Never push.

## Aman's decisions (03:01 IST; these override the plan)
- WhatsApp: no live Meta number. Use simulated delivery on the dashboard plus `wa.me` links.
- Missed-call-to-start is simulated.
- Wispr Flow dictation goes on Ask Sahara and the physio notes (D owns `/api/v3/dictate`; F owns the mic UI).
- "physio/physiotherapy" are allowed in copy.
- Cast: Papa ji (elder), Rohit (his son, the primary family member), Dr. Neha Mehta (physio).
- The exercise library is shown with the label "Demo library, needs clinician review".
- See plan §18.

## Rules (read first, apply always)
- You are one of 6 parallel Grok Build agents building Sahara v3 for the Scaler HackOS × Wispr Flow finale (Sun 13 Dec 2026). Code freeze is Sat 12 Dec 18:00 IST.
- What Sahara is: a phone-call voice exercise companion for Indian elders on any phone, keypad phones included. Hindi and Punjabi speech go through Sarvam. **Keypad 9 always stops the session instantly**, followed 30 s later by a calm check (1 fine, 2 not fine). Red-flag words stop the session, alert the family and offer 108. Families get WhatsApp updates. Clinician-set physio programs ask a keypad pain score 1–5: 4 slows the pace ×0.7 and skips load-bearing moves; 5 means no exercise today and the physio and family are told. The demo elder is "Papa ji"; the physio is "Dr. Neha Mehta".
- The full plan is in `docs/v3/backend-v3-plan.md`. Read §3 (frontend facts), §4–§8 (data, APIs, contracts) and your row in §9 before coding.
- **LOCAL ONLY.**
  - Never run `git push` or `git remote add`. Don't touch GitHub, Vercel, Railway or any hosted service, and never deploy.
  - Never use Higgsfield. Don't sign up for anything or spend money.
  - Never modify `~/sahara-local/sahara`; it is the read-only prototype. Reading it with `cat`/`rg`/`git show` is fine.
- **No secrets.**
  - This worktree has no `.env.local` and must stay that way. Never create, print or commit keys or tokens.
  - Work in stub mode (`SAHARA_MODE=demo`, fake carrier, simulated WhatsApp, fixture weather).
  - Never place a real phone call or send a real WhatsApp message.
- **Ownership is strict.** Write only inside the paths listed under "You own".
  - You may read everything.
  - If you need a change elsewhere (contracts, `package.json`, another agent's folder), don't make it. Append the exact request to `docs/v3/requests/<your-agent-id>.md` and work around it with a local adapter or type.
  - Don't add npm dependencies; request them instead.
  - Don't rename or remove existing routes, `data-testid`s, i18n keys or tests.
- Import shared types only from `@/v3/contracts`. Don't edit `src/v3/contracts/**` (Agent A owns it).
- **TDD.** Write the failing vitest first, then the code. Tests must be silent: e2e imports `test`/`expect` from `./fixtures`, and nothing plays audio through the speakers.
- **Processes.** Only start dev servers on your assigned port and kill only processes you started. Other agents and Aman's own Grok Build workers must never be killed.
- **Honesty in copy.** Sahara is "an exercise coach, not a doctor". No diagnosis claims, no invented users or testimonials. Mood and memory signals are "not a diagnosis".
- **Commits.** Commit to your branch with clear messages. Keep a running log in `docs/v3/log/<your-agent-id>.md`: what changed, tests run, time in IST, open issues.
- **Done means:** `npm run gate` and `npm run build` are green (or the only failures are listed in `docs/v3/baseline-failures.md`). Paste the real command output at the end of your log and in your final message. Never claim green without that output.
- If you finish early, harden your own area with more tests. Don't wander into other folders.
