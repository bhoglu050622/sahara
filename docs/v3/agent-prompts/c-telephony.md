# Agent C: Telephony (agent id: c-telephony)

Worktree `~/sahara-local/sahara-v3-wt/c-telephony`, branch `v3/c-telephony`. Web port 3102, gateway port 8182. No carrier keys exist here: build against the documented contracts with fixtures, and the orchestrator runs live tests later with Aman.

## You own
`src/v3/telephony/**`; `src/app/api/v3/telephony/**`; `src/app/api/v3/calls/start/**`; `src/app/api/v3/clips/**`; `src/lib/server/exotel/**`; `src/lib/server/exotel-ivr.ts`; `src/lib/server/vobiz/**`; `services/voice-gateway/**`; `scripts/render-clips.mts`; `public/clips/common/**`; `tests/v3/telephony/**`; the existing `tests/exotel-*.test.ts` and `tests/vobiz-carrier.test.ts` (update them only if behaviour intentionally changes); `docs/v3/exotel-flow.md`.

## Background
Read `docs/v3/backend-v3-plan.md` §6 and `docs/v3/backend-repo-plan.md` P0-1, P0-3, P0-4 and P1-10. Here are the facts:
- **Exotel Gather (dynamic URL):** Exotel sends a GET with `CallSid`, `CallFrom`, `CallTo`, `CustomField`. You reply with `application/json` `{"gather_prompt":{"audio_url":"https://…mp3"},"max_input_digits":1,"finish_on_key":"#","input_timeout":6,"repeat_menu":1}`. You have 5 s before Exotel falls back.
- **Exotel Passthru:** you receive `digits`, wrapped in quotes, so trim them. You reply **200**, which follows branch A, or **302**, which follows branch B (STOP). Nothing else.
- **Outgoing call to a flow:** `Calls/connect` with `Url=http://my.exotel.com/{sid}/exoml/start_voice/{app_id}`. The existing client is in `src/lib/server/exotel/client.ts`.
- **Prototype bugs:**
  - **P0-1:** the gateway feeds a persona script to the STT on phone carriers. A script is allowed only for `fake`, or for `?sim=1` with `SAHARA_MODE=demo`.
  - **P0-3:** the gateway Docker image runs `npx tsx` with `tsx` in devDeps. Pre-bundle it with esbuild, or move tsx to deps (request the `package.json` change from A).
  - **P1-10:** wait for `clearedAudio` (or 300 ms) before `playAudio` after `clearAudio`.
  - **P0-5:** browser sessions are saved as `source:"phone"`. Send the carrier with each session.

## Build
1. **`src/v3/telephony/index.ts`** (replace A's stub). It exports:
   - `getAdapter(carrier?)` with `SAHARA_TELEPHONY` selection: `auto` = `vobiz_stream` if `SAHARA_VOBIZ_FINALE_GO` and Vobiz is configured, else `exotel_ivr` if Exotel is configured, else `fake`;
   - `startCall(elderId, reason)`, which loads the plan via `resolvePlan`, creates a `CallRecordV3`, emits `call.ringing`, and enforces `SAHARA_ALLOWED_PHONES` whenever a real carrier is used;
   - `deliverInput(callId, input)`, which loads `FlowState` from the store, calls `stepFlow`, saves it, emits `output.events` through `@/v3/core/events`, and schedules timers. The calm check uses `setTimeout` in-process plus a persisted due time, so the jobs tick can deliver it after a restart.
   - It also writes the legacy `SessionRecord` at the end (carrier → `source`: browser → `"browser"`, others → `"phone"`).
2. **Fake carrier**, which is also the browser keypad:
   - `POST /api/v3/telephony/fake/start {elderId}` → `{callId, output}`.
   - `POST /api/v3/telephony/fake/[callId]/input` with a `FlowInput` body → `FlowOutput`. It must answer in < 50 ms locally.
3. **Exotel IVR on the real contract** (P0-4):
   - `GET /api/v3/telephony/exotel/gather?step=` returns the JSON above, with `audio_url` = an absolute public clip URL from `SAHARA_WEB_URL`.
   - `GET /api/v3/telephony/exotel/passthru?step=` maps `digits` to a `FlowInput` and returns 200 or 302 (302 on stop, red-flag path, pain 5 or calm not-fine). It must answer in < 300 ms: no LLM and no outbound network inside it.
   - `POST /api/v3/telephony/exotel/status` handles answered, no-answer and completed. No-answer emits `call.no_answer` and schedules the retry (+15 min, once) through the job table: request the job kind from E, and until then write `jobs` entries via A's repo.
   - `GET /api/v3/telephony/exotel/incoming` is the missed-call Passthru. It checks the allow-list and the 3-per-day limit, emits `missedcall.received`, returns 200 (the flow then hangs up), and schedules the callback at +20 s (`callback.scheduled`).
   - State is keyed by CallSid in the store and survives a restart.
   - Write **`docs/v3/exotel-flow.md`**: an exact App Bazaar recipe Aman can click through in 10 minutes, covering the applet order, each URL with its `step` param, the STOP branch with `public/clips/common/silence-30s.mp3` (generate it as a valid silent mp3 without any network service, e.g. with a tiny static base64 asset or ffmpeg if present) followed by the calm-check gather, and the incoming missed-call flow.
4. **Vobiz + gateway:**
   - Fix P0-1, P0-3, P1-10 and P0-5 with tests.
   - Make the gateway post every flow event to `POST /api/v3/internal/call-events` with the admin token. Keep its ≤ 300 ms local barge-in/STOP fast path, and still post `stop.voice`/`stop.keypad`.
   - Bridge STT finals and DTMF into `deliverInput`. Map the `say` items to cached clips first, then Sarvam TTS, then the existing fallback.
   - Compute `wordsPerSec`, `rmsDb` and `pauseRatio` per elder utterance and post `mood.signal` using B's `moodFrom`.
5. **Clips:**
   - `GET /api/v3/clips/manifest` returns promptId → `{hi,pa,en}` URL or `missing`, using B's `promptIdsUsed()`.
   - Extend `scripts/render-clips.mts` with a `--v3 --dry-run` mode that prints the missing lines and the total character count. **Do not run a real render.** It spends Sarvam credit, and that's Aman's decision D3.
6. **`POST /api/v3/calls/start`** `{elderId, carrier?, reason}`.
7. **Tests:**
   - Exotel contract: the JSON shape; 200/302 only; the quote trimming; 9 → 302 with a timing assertion < 300 ms; CallSid persistence.
   - Fake carrier critical path: ring → consent 1 → exercise → 9 → stopped → timer → 1 → fine.
   - Red flag via speech.
   - Pain 4 and pain 5 on the program.
   - No-answer → retry job.
   - Missed call → callback job.
   - The gateway: no script on phone carriers; the `clearedAudio` wait.
   - `docker run --network none` health for the gateway image, if Docker is available. Otherwise document it as **[VERIFY]**.

Done: gate + build green, gateway tests green, real output pasted, log updated, committed.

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
