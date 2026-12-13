# Agent F: Frontend bridge + end-to-end QA (agent id: f-bridge-e2e)

Worktree `~/sahara-local/sahara-v3-wt/f-bridge-e2e`, branch `v3/f-bridge-e2e`. Port 3105. Your job is to make the hand-coded static site in `public/` (from the box, synced by A's `scripts/v3/sync-frontend.sh`) talk to the real `/api/v3/*`, **without changing its look**, and to own the end-to-end proof of the critical path.

## You own
`public/shared/sahara-api.js`; `public/shared/BINDINGS.md`; **additive-only** `data-bind="…"` attributes in `public/app/**` and `public/calls/**`; one small hook in `public/calls/calls.js` (expose the simulator instance as `window.__saharaSim` and add an `applyLiveEvent(evt)` method that reuses its existing `say/wa/state/log/chip` methods); a new `public/app/live.html` (the stage view, built only from existing CSS classes in `/shared/base.css`, `/app/app.css` and `/calls/calls.css`); `e2e/v3/**`; `scripts/v3/critical-path.mts`; `docs/v3/verification.md`.

Don't restyle anything. Don't remove markup. Don't edit `site.js`, `tokens.css` or `base.css`. If a visual fix is needed, write it in `docs/v3/requests/f-bridge-e2e.md`, and the parent passes it to the frontend builders.

## Build
1. **`public/shared/sahara-api.js`:** plain ES2020 with no build step, defer-loaded on every page by A's inject script.
   - On load, probe `GET /api/v3/health` with a 1.5 s timeout. If it fails, do nothing: the localStorage demo keeps working, which is the static-file mode.
   - If it succeeds:
     - Get a session: `POST /api/v3/demo/session` with `{role:"family"}`, or `{role:"clinician"}` on `physio.html`. Pass `stage:true` when `?stage=1` is in the URL or `localStorage.sahara-stage==="1"`.
     - Expose `window.Sahara = { api, state, live }`.
2. **Setup:** on `/app/setup-4.html` submit (and when `setup-done` loads with an unsynced `sahara-setup`), `POST /api/v3/setup` with the exact `sahara-setup` object.
   - Store the returned `elderId` in `localStorage.sahara-elder`.
   - Show inline errors returned by the API using the page's existing error styles.
   - `setup-done` fills `[data-sum=*]` / `[data-done-title]` from the API response.
3. **Dashboard** (`/app/dashboard.html`), using `GET /api/v3/state`:
   - Fill today's plan, the streak, the last-14 chart, mood/energy, the early-warning card, the program card (`[data-rehab]`, `[data-prog-label]`, `[data-physio-name]`) and the next-call countdown.
   - Override the app.js `[data-ask]` handler. Bind in the capture phase or replace the node with a clone, and document which you chose. It should call `POST /api/v3/ask` and render `answer` + "From N calls · Sahara is not a doctor".
   - Subscribe to `/api/v3/live` (SSE) and prepend new WhatsApp bubbles to `[data-wa]` phones.
4. **`parents.html`:** `[data-parent-settings]` submit → `PATCH /api/v3/elders/:id`. **`weekly-report.html`:** `GET /api/v3/summaries/weekly`; `[data-voicenote]` plays the summary audio if present, else keeps the existing browser voice. **`physio.html`:**
   - `[data-patients]` comes from `GET /api/v3/clinician/people`;
   - `[data-plan-form]` / `[data-stepper]` → `PATCH /api/v3/programs/:id`;
   - `[data-note-form]` → `POST /api/v3/clinician/notes`;
   - the CSV button → `GET …/reports/physio/:id?format=csv`.
   **`situations.html`:** fill real past examples per `[data-sit]` when they exist.
5. **Voice-note recorder:** on the dashboard, add a "Record a 10-second hello" control *only if* the page already has a voice-note card. Otherwise put it on `live.html`. Use MediaRecorder → `POST /api/v3/voice-notes`.
6. **`public/app/live.html` (stage):**
   - Left: the keypad/smartphone simulator, reused through the `calls.js` hook.
   - Right: the WhatsApp feed and the event log.
   - Top: a "Call Papa ji" button → `POST /api/v3/calls/start` (carrier auto).
   - It shows the honest rung chip from `/api/v3/health` ("Real phone call · Exotel", "Browser call", "Simulated").
   - When the carrier is `fake`/`browser`, keypad presses on the simulator POST `/api/v3/telephony/fake/:callId/input`.
   - Every SSE event drives `__saharaSim.applyLiveEvent`.
   - Reset button → `POST /api/v3/demo/reset`.
   - Hindi/English and day/night keep working through `site.js`.
7. **Wispr Flow dictation (D7):**
   - Add a small mic button beside the Ask Sahara input and the physio note textarea. Reuse the existing `.btn--ghost .btn--sm` classes; no new styles beyond one inline icon.
   - Hold-to-talk or a tap toggle, up to 30 s. Capture with WebAudio, downsample to 16 kHz mono 16-bit WAV, base64 it, then `POST /api/v3/dictate`. Put the returned text in the field.
   - Show a "Dictation by Wispr Flow" caption.
   - If the mode is `stub`, show "Dictation needs the Wispr key, type instead" and do nothing else.
   - E2E: mock the route.
   - Every WhatsApp bubble gets a "Send on WhatsApp" `wa.me` link (D5).
8. **`public/shared/BINDINGS.md`:** list every selector you bind and the endpoint behind it, so the frontend builders know what not to rename.
9. **E2E** (`e2e/v3/*.spec.ts`; import `test`/`expect` from `../fixtures`; Chromium muted; stub mode):
   - `setup-to-dashboard`;
   - `critical-path-stop-calm` (live.html: call → 1 → 9 → the stop line visible within 1 s → demo-clock or test hook advancing 30 s → calm check → 1 → WhatsApp "calm ok" bubble; the variant with 2 → urgent);
   - `red-flag` (speech input via the fake API → red banner + WhatsApp + 108 text);
   - `physio-pain-4` (step-ups shown skipped, pace note);
   - `physio-pain-5`;
   - `ask-sahara`;
   - `static-mode` (open the pages with the API down: no console errors, the localStorage demo still works);
   - `no-external-fonts`;
   - `lang-hi-night` (`?lang=hi&theme=night` on dashboard and live);
   - mobile viewport 390×844 for setup, dashboard and live.
   - Use `SAHARA_DEMO_CLOCK`, or `POST /api/v3/demo/advance {ms}` (A implements it), rather than real 30 s waits where possible. One real 30 s wait test is allowed.
10. **`scripts/v3/critical-path.mts --base <url>`:** the same path over HTTP only, prints a PASS/FAIL table with timings (stop latency, WhatsApp latency). It's used at every merge and in Sunday's preflight.
11. **`docs/v3/verification.md`:** the plan §15 checklist with how to run each item and the expected output.

Done: gate + build + `npx playwright test e2e/v3` green, real output pasted, log updated, committed.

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
