# Agent E: Programs, clinician view, context and jobs (agent id: e-programs-context-jobs)

Worktree `~/sahara-local/sahara-v3-wt/e-programs-context-jobs`, branch `v3/e-programs-context-jobs`. Port 3104. No network calls in tests. Open-Meteo is free and needs no key, but tests use fixtures only.

## You own
`src/v3/programs/**`; `src/v3/context/**`; `src/v3/jobs/**`; `src/app/api/v3/{programs,clinician,reports,context,jobs}/**`; `tests/v3/programs/**`; `tests/v3/context/**`; `tests/v3/jobs/**`.

## Build
1. **Exercise library** (`src/v3/programs/library.ts`, `EXERCISE_LIBRARY: ExerciseDef[]`):
   - Include all existing `EXERCISES` from `src/lib/conversation/exercises.ts`, mapped by id, plus standard home-exercise moves for every `ProgramKind`:
     - knee/hip: quad sets, heel slides, ankle pumps, straight-leg raise, sit-to-stand, step-ups (`load_bearing`), mini squats with a chair;
     - spine: pelvic tilts, gentle knee rocks lying (`lying`);
     - stroke: assisted arm raise, hand squeeze, finger taps, plus a speech practice repeat-after-me line (`speech`);
     - fall prevention: sit-to-stand, heel raises holding a chair, side steps (`balance`);
     - arthritis/back pain: range-of-motion moves;
     - cardiac/pulmonary: paced breathing, pursed-lip breathing, timed indoor walk (`walking`, `breathing`);
     - diabetes/BP: walk nudge.
   - Each entry has `name`/`cue` in en/hi/pa (cues short and plain), tags, `defaultReps`, optional `holdSec`, `kinds`, and `reviewNote: "Demo library — needs clinician review before real use"`.
   - Never add medical claims.
2. **Programs API:**
   - `GET /api/v3/programs/library`.
   - `GET|POST /api/v3/programs`, `GET|PATCH /api/v3/programs/[id]`. Clinician role (from A's demo session `role:"clinician"`) required to write.
   - zod: exercise ids must exist in the library; reps 1–30; sets 1–5; holdSec 0–60; `painRules` default to `DEFAULT_PAIN_RULES`.
   - Changing reps keeps `minReps` ≤ reps.
   - `clinicianCode` lookup for setup (`program:"physio"`).
   - `GET /api/v3/clinician/people` feeds the `app/physio.html` list (Papa ji, Sharma ji, Kaur aunty, Biji). Seed the extra people in your own seed extension, `src/v3/programs/seed-programs.ts`, called by A's seed through a request, or lazily on first read.
   - `POST /api/v3/clinician/notes`.
3. **Physio weekly report:**
   - `GET /api/v3/reports/physio/[programId]?week=&format=json|html|csv`. The numbers come from `calls`, `painScores` and `callEvents`: sessions, reps done, holds, pain trend per day, skipped exercises with reason, notes.
   - The html is a clean printable page using `/shared/tokens.css`. The csv backs the "CSV exported" button on `physio.html`.
   - `POST …/send` emits an event or calls D's notifier for `physio_report`. Request the exact hook from D in `docs/v3/requests/`; until then emit `alert.raised` info with `data.kind="physio_report"`.
4. **Context:**
   - `getContext(elderId, date)`. With `SAHARA_CONTEXT_PROVIDER=open-meteo`, use the Open-Meteo geocoding API for the city, then the air-quality API `us_aqi` (daily max), then the forecast `temperature_2m_max`, with a 4 s timeout. Cache per city per day in `contextSnapshots`.
   - With `fixture` (the default in demo), read `src/v3/context/fixtures/*.json`: `normal`, `bad-air` (AQI 250), `heat` (41 °C). Pick the fixture with `?fixture=` on `GET /api/v3/context` in demo mode only, for stage demos.
   - **Festival/fast calendar:** `src/v3/context/calendar-2026-27.json`, entries `{date, key, kind, name:{en,hi,pa}, source}`, for Dec 2026–Mar 2027: Ekadashi dates, Lohri, Makar Sankranti, Republic Day (not a fast), Maha Shivaratri, Ramzan start (approximate, labelled).
     - **Every entry needs a `source`** (a URL or "approx — verify"). Don't invent precise dates without one. Mark unknowns `"verify": true` and exclude them from the live plan unless verified.
   - Add `SAHARA_DEMO_CLOCK` support through a shared `now()` helper in your folder.
5. **Jobs** (`src/v3/jobs/index.ts` + `POST /api/v3/jobs/tick` admin-only + `GET /api/v3/jobs`):
   - Implement the plan §7 table: `context.refresh`, `plan.resolve` (calls B's `resolvePlan`), `call.place` (C's `startCall`; reuse `isCallDue` from `src/lib/server/call-scheduler.ts`), `call.retry`, `missedcall.callback`, the persisted `calm.timeout` delivery (C's `deliverInput` with `timer`), `escalation.tick` (D), `medicine.followup` (D), `summary.weekly` (D), `report.physio.weekly` (yours), `memory.check.flag`.
   - Jobs are idempotent per key + date and recorded in `jobs` (last 200).
   - Each job is a function in a registry, so `tick` runs due ones and never throws: errors are recorded per job.
   - Until other agents merge, call their port functions; A's stubs return fixtures.
6. **Tests:**
   - library integrity: unique ids, every kind has at least 3 moves, all tags valid, en/hi present;
   - program validation (unknown ids rejected; a clinician can't add above the caps);
   - report numbers equal the seed (3 sessions in week 3, pain 4 on day X, step-ups skipped);
   - the Open-Meteo parsers on saved fixture JSON;
   - fixture switching;
   - calendar: every entry has a source, and the `verify` ones are excluded;
   - jobs idempotency;
   - `call.retry` fires once at +15 min under the demo clock;
   - the tick never throws when a job throws.

Done: gate + build green, real output pasted, log updated, committed.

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
