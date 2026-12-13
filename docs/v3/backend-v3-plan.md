# Sahara v3: backend plan for parallel Grok Build agents (to Sat 12 Dec, 18:00 IST freeze)

Prepared Fri 11 Dec 2026, about 02:30 IST, for Aman Bhogal. **Planning only.** Nothing has been run on the Mac, nothing touched on GitHub or Vercel, Higgsfield not used, ₹0 spent.

Inputs read (box copies):
- the new hand-coded site: `/workspace/sahara-site/site/` (still being finished; `programs.html` not there yet)
- `backend-repo-plan.md`, `frontend-build-spec.md`, `demo-runbook.md` and `validation.md` in this folder
- the prototype source copy `plan/_src` (Next.js 16.4.6, React 19.3, vitest + Playwright, zod, fast-check). The voice gateway (`services/voice-gateway`) and `public/` are **not** in the box copy; they exist only in `~/sahara-local/sahara` on the Mac.

Legend: **[CODE]** means seen in the prototype copy. **[DOC]** means from a vendor doc cited in `backend-repo-plan.md`. **[EST]** means my estimate or recommendation. **[VERIFY]** means an agent must check it on the Mac before relying on it.

---

## 0. TL;DR

1. **Stack: port the prototype, don't rewrite it.** Make a new local repo, `~/sahara-local/sahara-v3`, from a `git archive` of prototype commit `4308058`. The prototype itself is read-only. Keep the Next.js 16 app, the voice gateway, the safety engine, the Sarvam clips, the Exotel/Vobiz/WhatsApp clients and the 484 + 93 tests.
   - Ship the new hand-coded site **as static files in `public/`**, unchanged.
   - Wire it to real APIs with one bridge script, `public/shared/sahara-api.js`. It works as progressive enhancement: with no server, the pages still run on their localStorage demo.
   - All new backend code lives in `src/v3/**` and `src/app/api/v3/**`. Old routes and tests stay as they are.
   - Converting the site to React components would cost a day and risk the visuals, so we don't.
2. **Six agents:**
   - **A, Foundation + Core**, goes first (about 75 min). It writes the shared types file and the route stubs.
   - **B, Call brain:** the pure call flow, plan resolver and pain rules.
   - **C, Telephony:** Exotel IVR, Vobiz/gateway, missed call and the fake carrier.
   - **D, Family + AI:** WhatsApp, voice notes, Ask Sahara and the weekly summary.
   - **E, Programs + clinician + context + jobs.**
   - **F, Frontend bridge + end-to-end QA.**
   - B–F run in parallel in separate git worktrees, each in folders it owns.
3. **No keys in the agent worktrees.** Everything builds and tests in stub mode (`SAHARA_MODE=demo`, fake carrier, fake WhatsApp, fixture AQI). Live keys exist only in the main integration checkout, and real calls and WhatsApp go only to allow-listed numbers, with Aman present.
4. **Critical path, first and always green:** ring → guided session → press 9 → stop line → 30 s calm check → family WhatsApp. Then red flag → stop + alert + 108. Then physio pain 4 → slower pace and step-ups skipped; pain 5 → no exercise, physio and family told.
5. **Gates:**
   - Merge 1, Fri 09:30.
   - Live Exotel keypad call, Fri 10:00–12:00.
   - Go/no-go, Fri 18:00.
   - Punjabi, Sat 12:00.
   - Feature freeze Sat 14:00, code freeze Sat 18:00 (tagged locally `finale-freeze`).

---

## 1. Folders, repo and safety rules

| Thing | Path / rule |
|---|---|
| Prototype (read-only reference) | `~/sahara-local/sahara`, branch `local-build`, commit `4308058`. **Never write, commit, checkout or run `npm install` inside it.** Read with `git -C … show/archive/ls-files`, `cat` and `rg` only |
| v3 repo (new, local, no remote) | `~/sahara-local/sahara-v3`, branch `main` |
| Agent worktrees | `~/sahara-local/sahara-v3-wt/<agent>` on branches `v3/<agent>` |
| Frontend drop from the box | `~/sahara-local/sahara-site-drop/site/`. The parent copies it over with CopyFromBox as a tar.gz. Agents never edit the drop |
| Logs and PIDs | `~/sahara-local/logs/v3-<agent>.log`, `~/sahara-local/logs/v3-pids.txt` (only PIDs we started) |
| Plan docs on the Mac | `~/sahara-local/sahara-v3/docs/v3/` (this file plus `agent-prompts/`) |

Hard rules, repeated in every prompt:
- Local only:
  - No `git remote add`, no `git push`, no GitHub, no Vercel, no Railway, no deploy.
  - A `pre-push` hook that always exits 1 is installed in v3.
- Never use Higgsfield. Spend ₹0: no signups, purchases or upgrades by agents.
- Never print, `cat`, copy into a prompt or commit secrets.
  - `.env.local` exists only in the main checkout, and Aman copies it there himself.
  - Agents work in stub mode.
- No real phone calls or WhatsApp sends from agents. Live tests are run by the orchestrator with Aman, to `SAHARA_ALLOWED_PHONES` only.
- Never kill processes you didn't start. Aman's own Grok Build workers stay up.
- Stay in your owned folders (§9). Need a change elsewhere? Write it up in `docs/v3/requests/<agent>.md` and keep going with a local adapter.
- TDD: failing test first. Paste the real `npm run gate` output in your final message.

---

## 2. Stack decision and why

**Choice:** a Next.js 16 app (ported) plus the static site in `public/` plus the `src/v3` domain modules plus the existing voice gateway service.

| Option | Time to ship | Risk | Verdict |
|---|---|---|---|
| **A. Port the prototype; static site in `public/`; bridge script** | about 1 h to boot | Low: proven call/safety code and 577 tests come along; the site's look is untouched | **Chosen** |
| B. Port, then convert every static page to React | +10–14 h | High: animations, day/night, Hindi toggle and the simulator all re-done under deadline | No |
| C. New backend (Express/Fastify) next to the static site | +8 h | High: re-porting the safety, Sarvam and Exotel code loses test coverage | No |

Integration details Agent A must handle. All of these are **[CODE]** facts from `_src`:
1. **Routing.** `src/app/page.tsx` owns `/`.
   - Add a `beforeFiles` rewrite `/ → /index.html` in `next.config.ts`.
   - Add non-permanent redirects `/dashboard → /app/dashboard.html` and `/setup → /app/setup-1.html`.
   - Keep `/call` as the **live browser call** (fallback rung L2: mic + gateway WebSocket) and `/demo` (stage drawer and safety tester).
   - Other legacy React routes stay reachable but get no links.
2. **Middleware.** `src/middleware.ts` sends anything outside `PUBLIC_PREFIXES` to login. Its matcher only skips images, audio and fonts, not `.html`, `.css` or `.js`.
   - Add the public prefixes `/index.html`, `/how-it-works.html`, `/ai-features.html`, `/programs.html`, `/pricing.html`, `/safety.html`, `/about.html`, `/faq.html`, `/contact.html`, `/app`, `/calls`, `/shared`, `/assets`, `/kit`, `/info` and `/fonts`.
   - Also add `/api/v3/demo`, `/api/v3/health` and `/api/v3/telephony`. Exotel signatures and allow-listing apply inside those routes.
   - `/app/*.html` are static and public. Their data comes from APIs that need a session, which the bridge gets from `/api/v3/demo/session`.
3. **CSP.** `security-headers.ts` sets `style-src 'self'` and `font-src 'self'`, which blocks the site's Google Fonts.
   - **Self-host the fonts:** Baloo 2, Mukta, and a Gurmukhi face for Punjabi (Mukta Mahee or Baloo Paaji 2). Get them from the `@fontsource/*` packages into `public/fonts/`.
   - Rewrite the `<link>` tags with the sync script. This also makes the venue demo work offline.
   - Don't loosen the CSP.
4. **Sandbox vs stage store.** `/api/auth/demo` clones a 24 h sandbox per visitor. The gateway, though, writes to the canonical store.
   - `/api/v3/demo/session {stage:true}` binds the cookie to the **canonical** store. It's allowed only when `SAHARA_MODE=demo`, or with the admin token in live mode.
   - The stage laptop uses stage; public visitors get sandboxes.
5. **Store.** Keep the JSON file store (`DATA_DIR/sahara.json`, optional Upstash).
   - Bump it to `version: 3` with an **additive** migration in `migrate.ts`: new arrays and maps only. Existing `Elder`, `SessionRecord` and `Alert` shapes are untouched.
   - Every v3 call also writes a legacy `SessionRecord` (source `phone`/`browser`), so the old dashboard, stats and tests keep working.
6. **Frontend sync.** The site is still being finished on the box.
   - `scripts/v3/sync-frontend.sh` copies the drop into `public/` (rsync, no delete of `public/clips`, `audio`, `media` or `fonts`).
   - Then `scripts/v3/inject-bridge.mjs` idempotently adds `<script src="/shared/sahara-api.js" defer></script>` and rewrites the font links.
   - The final drop is taken at **Fri 12:00** (decision D4). After that, frontend fixes go only through Agent F as small patches.

---

## 3. What the site expects (from `/workspace/sahara-site/site`)

**Pages:**
- marketing: `index`, `how-it-works`, `ai-features`, `programs` (coming), `pricing`, `safety`, `about`, `faq`, `contact`, plus `info/`;
- app: `app/index`, `setup-1..4`, `setup-done`, `dashboard`, `empty`, `parents`, `physio`, `situations`, `weekly-report`;
- calls: `calls/index` (simulator), `active`, `stop`, `calm-check`, `red-flag`, `rest-day`, `physio`, `first-call-done`, `keypad-vs-smartphone`.

**localStorage and sessionStorage keys:**
- `sahara-theme`: `day` | `night`.
- `sahara-lang`: `en` | `hi`.
- `sahara-setup`: a JSON object with these fields:
  - step 1: `rel`, `yname`, `ywa`;
  - step 2: `callname`, `city`, `pphone`, `ptype` (`keypad` | `smartphone`);
  - step 3: `lang` (`hi` | `pa` | `en`), `time` (e.g. `"7:30 AM"`), `days` (`["Mon",…]`);
  - step 4: `q_heart`, `q_fall`, `q_joint` (`yes` | `no`), `q_avoid` (free text).
  - **Expected soon** (the parent said it's adding a "plan from my physio" option): `program` (`none` | `physio`) and `clinicianCode`. The bridge tolerates either being missing.
- `sahara-dir` (sessionStorage): UI only.

**Hooks the bridge will use** (existing attributes):
- `[data-setup-step]` forms, `[data-sum=*]` and `[data-done-title]` on setup-done;
- `[data-today]`, `[data-rehab]`, `[data-prog-label]`, `[data-physio-name]` and `[data-ask]` / `[data-ask-form]` / `[data-ask-log]` on the dashboard;
- `[data-parent-settings]` on parents;
- `[data-plan-form]`, `[data-stepper]`, `[data-patients]` / `[data-patient]`, `[data-note-form]` and `[data-notes]` on physio;
- `[data-wa]` WhatsApp phones, `[data-voicenote]` players, `[data-print]` and the toasts on the weekly report;
- `[data-sit]` tabs on situations, and the `calls.js` scenes `ring, active, stop, calm, redflag, rest, partial, physio, missed, done`.

**Behaviour the backend must match exactly** (from `calls/calls.js`):
- Keypad: **1** = yes / fine, **2** = no / skip / tired, **3** = repeat, **9** = stop, **0** = family.
- After a stop: "We'll check on you in 30 seconds". Then "Is everything alright? 1 yes, 2 no".
  - 1 → family told "fine".
  - 2 → family told "call him now".
- Red flag (e.g. "सीने में दर्द"): the session ends, the family is alerted and 108 is offered.
- Feel check: 1 fine, 2 tired → rest day, 3 unwell.
- Missed call: retry after 15 min (7:30 → 7:45), then WhatsApp the family.
- **Physio pain 1–5:**
  - 1–3: full plan.
  - **4:** pace slowed 30% (factor 0.7) and step-ups (load-bearing) skipped.
  - **5:** no exercise today; physio and family told; report sent.
- Names in the demo: Papa ji; the physio is "Dr Mehta" in calls but "Dr. Neha" on `app/physio.html`. **Seed the clinician as "Dr. Neha Mehta"** so both are true. The weekly report mentions "Chachi ji".

---

## 4. Data model (store v3, additive)

All new types live in `src/v3/contracts/` (owned by A; full text in §8). New store fields:

| Field | Type | Notes |
|---|---|---|
| `elderExt` | `Record<elderId, ElderExt>` | phoneType, callLang, callDays, screening, observes (fasting keys), programId, medicines, city for weather |
| `clinicians` | `Clinician[]` | seed: Dr. Neha Mehta, physio |
| `programs` | `Program[]` | clinician-set plan: kind, week/totalWeeks, exercises (from the library only), painRules |
| `callPlans` | `CallPlan[]` | today's resolved plan + adjustments (why it changed) |
| `calls` | `CallRecordV3[]` | carrier, phase, stopReason, calmResult, painScore, legacy sessionId |
| `callEvents` | `CallEvent[]` (cap 5,000; trimmed oldest) | the single event log; it feeds SSE, WhatsApp, the dashboard and reports |
| `painScores` | `PainScore[]` | per call, per program; trend for the physio |
| `medicineAcks` | `MedicineAck[]` | taken / not taken / no answer |
| `voiceNotes` | `VoiceNote[]` | family recordings (dashboard upload or WhatsApp inbound); played at the next call |
| `contextSnapshots` | `ContextSnapshot[]` | AQI, max temp, heat/bad-air flags, festival/fast of the day |
| `moodSignals` | `MoodSignal[]` | from the keypad feel check + voice prosody (gateway); labelled "not a diagnosis" |
| `memoryChecks` | `MemoryCheck[]` | weekly 3-digit recall + orientation; score 0–4; trend only |
| `weeklySummaries` | `WeeklySummary[]` | text (Gemini or template, labelled), audio clip path, sentAt |
| `physioReports` | `PhysioReport[]` | weekly, per program: reps, holds, pain trend, skipped items, notes |
| `clinicianNotes` | `ClinicianNote[]` | from `[data-note-form]` |
| `missedCallRequests` | `MissedCallRequest[]` | inbound missed call → callback scheduled/placed |
| `jobs` | `JobRun[]` (last 200) | scheduler bookkeeping |

**The seed** (`src/v3/core/seed-v3.ts`, A) builds on the existing seed:
- Papa ji: Hindi, keypad phone, 7:30 AM Mon–Sun, Bengaluru (so the AQI and weather lookups work);
- a nephew as primary family (name from setup; demo "Rohit");
- Chachi ji as secondary;
- Dr. Neha Mehta;
- a knee program, week 3 of 6 (quad sets, heel slides, step-ups);
- a BP tablet at 08:00;
- 14 days of history matching the dashboard copy (6 of 7 mornings, 54 min, knee mentions Tue/Sat/Mon);
- one sample family voice note (a pre-rendered clip; no TTS spend).

---

## 5. API routes

All are under `/api/v3`, plus the existing webhooks. Owners are in brackets. **Agent A ships every route below as a typed stub returning seed fixtures by 04:30**, so F can integrate immediately. Each owner then replaces the body of its own routes.

**Core [A]:**
- `POST /api/v3/demo/session` `{role:"family"|"clinician", stage?:boolean}` → cookie and `{elderId}`.
- `POST /api/v3/demo/reset`: reseeds v3 (stage reset < 2 s).
- `POST /api/v3/demo/advance {ms}` (demo mode only): moves `SAHARA_DEMO_CLOCK` forward and fires due timers and jobs. Used by e2e and stage rehearsals instead of real waits.
- `POST /api/v3/setup` `SetupPayload` (the exact localStorage keys) → `{elderId, firstCallAt, summary}`. It maps to `Elder` + `ElderExt`:
  - `pphone` → `+91…`;
  - `lang` → `language`/`callLocale`;
  - `"7:30 AM"` → `"07:30"`;
  - `q_heart`/`q_fall` yes → gentle routine + seatedOnly;
  - `q_joint` yes → noOverhead;
  - `q_avoid` → `doctorLimits`.
  It validates with zod and checks phones are 10 digits.
- `GET /api/v3/state?elderId` → `DashboardState`: today's plan, streak, last 14 calls, mood/energy, early-warning, program summary, messages, alerts, next call time.
- `PATCH /api/v3/elders/:id`: time, days, lang, medicines, observes, phoneType (parents page).
- `GET /api/v3/calls?elderId&limit`, `GET /api/v3/calls/:id`: a call with its events.
- `GET /api/v3/live?elderId`: **SSE** of `CallEvent`. A heartbeat every 15 s; it replays the last 20 on connect.
- `POST /api/v3/internal/call-events` (admin token): the gateway's way in.
- `GET /api/v3/health`: modes, providers, telephony rung, store, `stub:true/false` per provider.

**Telephony [C]:**
- `POST /api/v3/calls/start` `{elderId, carrier?:"auto"|Carrier, reason}` → `{callId, carrier, placed}`.
  - Enforces `SAHARA_ALLOWED_PHONES` when live.
  - Picks the carrier with `SAHARA_TELEPHONY` (`auto` = vobiz if `SAHARA_VOBIZ_FINALE_GO`, else exotel_ivr if configured, else fake).
- **Exotel IVR** ([DOC] contracts):
  - `GET /api/v3/telephony/exotel/gather?step=` → JSON `{gather_prompt:{audio_url}, max_input_digits, finish_on_key, input_timeout, repeat_menu}`;
  - `GET /api/v3/telephony/exotel/passthru?step=&digits=` → **200** to continue, or **302** to the STOP branch on 9, a red-flag digit path or pain 5;
  - `POST /api/v3/telephony/exotel/status` for the status callback;
  - `GET /api/v3/telephony/exotel/incoming`, the missed-call Passthru. It records the call and returns 200 so the flow hangs up, then schedules a callback in 20 s.
- **Vobiz:** keep `/api/webhooks/vobiz/answer` and the gateway WebSocket. The gateway posts events to `/api/v3/internal/call-events`.
- **Fake / browser keypad:**
  - `POST /api/v3/telephony/fake/start {elderId}` → `{callId, output}`;
  - `POST /api/v3/telephony/fake/:callId/input` `{type:"dtmf",digit}|{type:"speech",text}|{type:"timer",name}|{type:"hangup"}` → `FlowOutput`.
  Used by tests, the stage keypad on `/calls` and the scheduler in stub mode.
- `GET /api/v3/clips/manifest`: promptId → clip URL per language, and which ones are missing.

**Family + AI [D]:**
- `GET /api/v3/messages?elderId`: WhatsApp log with delivery stages.
- `POST /api/v3/messages/:id/wa-link` → a `wa.me` URL (fallback when Meta isn't set up or the 24 h window is closed).
- Voice notes:
  - `POST /api/v3/voice-notes`: multipart audio ≤ 20 s, from the dashboard recorder;
  - `GET /api/v3/voice-notes?elderId`;
  - `GET /api/v3/voice-notes/:id/audio`.
- `POST /api/v3/ask` `{elderId, question, lang}` → `AskAnswer`. Answers are grounded only in stored calls, plans and programs. It refuses medical advice; red-flag questions get "call 108 / the doctor".
- Weekly summaries:
  - `GET /api/v3/summaries/weekly?elderId`;
  - `POST /api/v3/summaries/weekly/generate` (admin or job);
  - `GET /api/v3/summaries/:id/audio`.
- Existing `POST /api/webhooks/whatsapp`, extended: inbound **audio** → VoiceNote (Graph media download), plus statuses.

**Programs / clinician / context / jobs [E]:**
- `GET /api/v3/programs/library`: exercise library with tags and the program kinds.
- `GET|POST /api/v3/programs`, `GET|PATCH /api/v3/programs/:id`: reps, sets, holds, painRules; clinician only.
- `GET /api/v3/clinician/people` (the physio page list), `POST /api/v3/clinician/notes`.
- `GET /api/v3/reports/physio/:programId?week=&format=json|html|csv`, `POST …/send` (WhatsApp to the clinician via D's notifier).
- `GET /api/v3/context?elderId&date`: AQI, heat, festival/fast.
- `POST /api/v3/jobs/tick` (admin token) runs due jobs. `GET /api/v3/jobs` gives their status.

---

## 6. Telephony and call flow

**Rungs** (unchanged from `backend-repo-plan.md` §2.5): live phone voice (Vobiz) → keypad phone call (Exotel trial IVR) → browser call (`/call`, live Sarvam) → labelled recording. **Key 9 works on every rung.**

**One brain, three transports.** B's `stepFlow(state, input)` is the only place call logic lives.
- **Exotel IVR:** each Gather/Passthru request is one `stepFlow` call. State is keyed by `CallSid` in the store. Prompts are clip URLs.
- **Vobiz/gateway:** the gateway's STT finals and DTMF become inputs; the outputs' `say` items become TTS or clips. The gateway keeps its own barge-in/STOP fast path (≤ 300 ms, [CODE] `stop-spotter.ts`). Then it posts `stop.voice`/`stop.keypad` so the brain and the store agree.
- **Fake/browser:** HTTP inputs, as above.

**The Exotel App Bazaar flow** is built once by Aman (10 min), following P0-4 in `backend-repo-plan.md`:
1. `Passthru(start)` → Gather(greet + consent).
2. Passthru → Gather(feel or pain) → Passthru → … → about 7 gather/passthru pairs.
3. **STOP branch:** Greeting(stop clip) → Greeting(a 30 s silent mp3, `public/clips/common/silence-30s.mp3`) → Gather(calm check) → Passthru(calm result) → Hangup.
4. **RED branch:** Greeting(red-flag + 108 clip) → Hangup.

The 302 handlers fire events immediately, and D's subscriber sends WhatsApp. Each Passthru must answer within 300 ms: no LLM calls and no network calls inside it.

**Missed call to start.**
- Elder calls the ExoPhone → the incoming Passthru logs `missedcall.received` → the flow hangs up (free for the elder) → a callback job places the outbound call in about 20 s.
- Allow-listed numbers only; at most 3 a day. Exotel trial inbound **[VERIFY]**. Vobiz trial numbers are outbound only [DOC], so missed calls go through Exotel or are shown on the fake carrier.

**Family voice note in the call.** At the next call, the `family_voice_note` step plays the latest unplayed note after the greeting.
- On Exotel it's played as the clip URL. Formats:
  - The dashboard recorder makes webm/ogg. Convert it to mp3 with `ffmpeg` if installed **[VERIFY `which ffmpeg`]**.
  - If there's no ffmpeg, voice notes play only on the browser/fake rung, and the dashboard says so.
  - WhatsApp audio is ogg/opus and needs the same conversion.

**Mood/energy from voice.**
- The gateway computes per-utterance RMS, speech rate (words/sec from STT timing) and the pause ratio, and posts `mood.signal`.
- On keypad calls, mood comes from the feel-check digit only.
- The score is a simple, documented heuristic, labelled "from voice tone and answers, not a diagnosis".

---

## 7. Jobs and schedules

A scheduler loop with no cron service: `scripts/v3/scheduler.mjs` is started by `npm run start:all` (A adds it to `scripts/start-all.mjs`). Every 20 s it POSTs `/api/v3/jobs/tick` with the admin token. Jobs are idempotent (job key + date). The demo clock is `SAHARA_DEMO_CLOCK` (an ISO string) for stage rehearsals.

| Job | When (IST) | Owner | Effect |
|---|---|---|---|
| `context.refresh` | 05:30 daily, + on demand | E | Open-Meteo air quality (`us_aqi`) and forecast (max temp) for the elder's city; fixtures in stub mode |
| `plan.resolve` | 10 min before call time | E calls B | builds today's `CallPlan` (program/general + pain trend + context + festival/fast + adaptive) |
| `call.place` | at call time (`callDays`) | E calls C | `POST /api/v3/calls/start` (reuses `schedulerTick` / `isCallDue` [CODE]) |
| `call.retry` | +15 min after no answer, once | E calls C | the second attempt; then a `missed` WhatsApp to the family |
| `missedcall.callback` | +20 s after an inbound missed call | E calls C | outbound call |
| `calm.timeout` | stop +30 s (fake/browser; the Exotel flow uses the silent clip) | C | delivers the `timer` input |
| `escalation.tick` | every tick | D | reuses `tickEscalation` [CODE] |
| `medicine.followup` | after the call, if not taken | D | info WhatsApp to the family |
| `summary.weekly` | Sun 19:00 | D | Gemini/template text → Sarvam TTS clip (if credit allowed, else browser voice) → WhatsApp + dashboard |
| `report.physio.weekly` | Sun 18:00 | E | builds the `PhysioReport` → D sends to the clinician |
| `memory.check.flag` | weekly call (Sun) | B decides, E schedules | adds a `memory_check` step; trend flag if the score drops ≥ 2 two weeks running |
| `festival.wish` | festival days | B (plan step) | a greeting line + gentle plan on fasts the elder observes |

**Rules owned by B** (pure, table-tested):
- **Pain:** see §3. Also, a 3-day average ≥ 4 raises an `early_warning` alert to the physio.
- **Bad air or heat:** AQI > 200 → indoor seated routine plus a reason line. Max temp ≥ 40 °C → call moved 30 min earlier if possible, gentle routine plus a water reminder.
- **Fasting** (Ekadashi / Navratri / Ramzan, only if listed in `observes`): gentle routine, no standing load. **Festival:** a wish line.
  - The dates file `src/v3/context/calendar-2026-27.json` (E) must be marked **[VERIFY against a panchang/Hijri source]**.
  - Agents must not guess dates silently: each entry needs a `source` field.
- **Adaptive (general routine only):**
  - 3 completed calls with no pain and "fine" → +1 rep (capped at `limits.maxReps`).
  - A pain mention tied to an exercise → that exercise paused for 3 days.
  - "Tired" → rest day.
- **Clinician programs are never auto-progressed.** The pain rules may only slow or skip; never add.
- **Medicine:** a `medicine_check` step after the exercises if a medicine's time is within ±3 h of the call: "Did you take your BP tablet? 1 yes, 2 no".
- **Never invented exercises:** the plan can only contain library ids that are on the clinician's program, or on `routineFor()` [CODE] for the general routine.

---

## 8. Interface contracts (Agent A writes these first, verbatim, then nobody else edits them)

`src/v3/contracts/index.ts`. Others import only from `@/v3/contracts`. If something is missing, the agent adds a local type, notes it in `docs/v3/requests/<agent>.md`, and A merges it at the next merge window.

```ts
// src/v3/contracts/index.ts — OWNER: Agent A. Additive changes only, at merge windows.
export type CallLang = "hi" | "pa" | "en";
export type UiLang = "en" | "hi";
export type PhoneType = "keypad" | "smartphone";
export type Weekday = "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat" | "Sun";
export type Carrier = "exotel_ivr" | "vobiz_stream" | "exotel_stream" | "browser" | "fake";
export type Digit = "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "*" | "#";
export interface Tri { en: string; hi: string; pa?: string }

export const KEYS = { YES: "1", NO: "2", REPEAT: "3", STOP: "9", FAMILY: "0" } as const;
export const CALM_CHECK_DELAY_MS = 30_000;
export const STOP_ACK_DEADLINE_MS = 300;
export const RETRY_AFTER_MS = 15 * 60_000;
export const MISSED_CALL_CALLBACK_MS = 20_000;

/* ---------- setup (exact localStorage keys from /app/setup-*.html) ---------- */
export interface SetupPayload {
  rel?: string; yname: string; ywa: string;                 // step 1
  callname: string; city?: string; pphone: string; ptype: PhoneType; // step 2
  lang: CallLang; time: string; days: Weekday[];            // step 3, time like "7:30 AM"
  q_heart?: "yes" | "no"; q_fall?: "yes" | "no"; q_joint?: "yes" | "no"; q_avoid?: string; // step 4
  program?: "none" | "physio"; clinicianCode?: string;      // coming
}
export interface ElderExt {
  elderId: string; phoneType: PhoneType; callLang: CallLang; callDays: Weekday[]; city?: string;
  screening: { heart: boolean; fall: boolean; joint: boolean; avoid?: string };
  observes: FastKey[]; programId?: string; medicines: Medicine[];
}
export type FastKey = "ekadashi" | "navratri" | "ramzan" | "karva_chauth" | "other";
export interface Medicine { id: string; name: string; spoken: Tri; time: string /* HH:MM */; days?: Weekday[] }

/* ---------- programs ---------- */
export type ProgramKind =
  | "general" | "physio_home" | "post_fracture" | "post_surgery_knee" | "post_surgery_hip" | "post_surgery_spine"
  | "stroke" | "fall_prevention" | "arthritis" | "back_pain" | "cardiac" | "pulmonary" | "diabetes_bp";
export type ExerciseTag = "seated" | "standing" | "load_bearing" | "balance" | "breathing" | "walking" | "hand" | "speech" | "overhead" | "lying";
export interface ExerciseDef { id: string; name: Tri; cue: Tri; tags: ExerciseTag[]; defaultReps: number; holdSec?: number; kinds: ProgramKind[]; reviewNote: string }
export interface Clinician { id: string; name: string; nameHi?: string; role: "physio" | "doctor"; whatsapp?: string; clinic?: string; code: string }
export interface ProgramExercise { exerciseId: string; reps: number; sets: number; holdSec?: number; side?: "left" | "right" | "both"; minReps?: number; note?: string }
export interface PainRules { slowAt: number; cancelAt: number; slowFactor: number; skipTagsWhenSlow: ExerciseTag[]; trendAvgAlert: number; trendDays: number }
export const DEFAULT_PAIN_RULES: PainRules = { slowAt: 4, cancelAt: 5, slowFactor: 0.7, skipTagsWhenSlow: ["load_bearing"], trendAvgAlert: 4, trendDays: 3 };
export interface Program {
  id: string; elderId: string; clinicianId: string; kind: ProgramKind; title: Tri; week: number; totalWeeks: number;
  exercises: ProgramExercise[]; painRules: PainRules; startDate: string; reviewDate?: string;
  status: "active" | "paused" | "done"; updatedAt: string;
}
export interface PainScore { id: string; elderId: string; programId?: string; callId: string; score: 1 | 2 | 3 | 4 | 5; at: string }

/* ---------- context ---------- */
export interface ContextSnapshot {
  elderId: string; date: string; city?: string; aqi?: number; tempMaxC?: number; badAir: boolean; heat: boolean;
  day?: { key: string; kind: "festival" | "fast"; name: Tri; source: string };
  source: "open-meteo" | "fixture" | "none"; fetchedAt: string;
}

/* ---------- plan ---------- */
export type AdjustmentCode =
  | "pain_slow" | "pain_cancel" | "pain_trend_alert" | "bad_air_indoor" | "heat_gentle" | "fasting_gentle" | "festival_wish"
  | "tired_rest" | "adaptive_up" | "adaptive_pause" | "screening_gentle" | "limits_skip";
export interface PlanAdjustment { code: AdjustmentCode; detail: Tri; exerciseIds?: string[] }
export interface PlannedExercise { exerciseId: string; reps: number; sets: number; holdSec?: number; paceFactor: number; skipped?: AdjustmentCode }
export type CallStepKind =
  | "greeting" | "consent" | "family_voice_note" | "context_line" | "feel_check" | "pain_score" | "exercise"
  | "medicine_check" | "memory_check" | "closing";
export interface CallPlan {
  id: string; elderId: string; date: string; lang: CallLang; source: "general" | "program"; programId?: string;
  steps: CallStepKind[]; exercises: PlannedExercise[]; adjustments: PlanAdjustment[];
  voiceNoteId?: string; medicineIds: string[]; memoryCheck: boolean; createdAt: string;
}

/* ---------- call flow (B implements; C/F drive) ---------- */
export type CallPhase = "ringing" | "in_session" | "stopped" | "calm_check" | "red_flag" | "rest" | "ended" | "no_answer";
export type StopReason = "keypad_9" | "voice_stop" | "red_flag" | "pain_cancel" | "hangup" | "no_answer" | "tired_rest";
export type FlowInput =
  | { type: "answered" } | { type: "dtmf"; digit: Digit } | { type: "speech"; text: string; confidence?: number; final: boolean }
  | { type: "timeout" } | { type: "timer"; name: "calm_check" } | { type: "hangup" };
export type ExpectKind = "none" | "yes_no" | "feel_1_3" | "pain_1_5" | "digits_3" | "any";
export interface SayItem { promptId: PromptId; text: string; clipUrl?: string; params?: Record<string, string | number> }
export interface FlowState {
  callId: string; plan: CallPlan; phase: CallPhase; stepIndex: number; exerciseIndex: number; rep: number;
  expect: ExpectKind; painScore?: PainScore["score"]; calmTries: number; stopReason?: StopReason; memoryDigits?: string;
}
export interface FlowOutput {
  next: FlowState; say: SayItem[]; expect: ExpectKind;
  events: CallEventDraft[]; timers: { name: "calm_check" | "silence"; ms: number }[]; hangup: boolean;
}
export type PromptId = string; // canonical list lives in src/v3/domain/prompts.ts (B); clip files public/clips/{lang}/{promptId}.mp3

/* ---------- events (single log; SSE; subscribers) ---------- */
export type CallEventKind =
  | "call.ringing" | "call.answered" | "call.no_answer" | "call.ended"
  | "step.started" | "step.completed" | "input.dtmf" | "input.speech"
  | "stop.keypad" | "stop.voice" | "redflag.detected" | "calm.started" | "calm.result"
  | "pain.scored" | "plan.adjusted" | "medicine.ack" | "memory.result" | "mood.signal" | "voicenote.played"
  | "whatsapp.queued" | "whatsapp.sent" | "whatsapp.failed" | "alert.raised"
  | "missedcall.received" | "callback.scheduled" | "voicenote.received";
export interface CallEventDraft { kind: CallEventKind; data?: Record<string, unknown> }
export interface CallEvent extends CallEventDraft { id: string; callId: string; elderId: string; carrier: Carrier; at: string }
export interface CallRecordV3 {
  id: string; elderId: string; carrier: Carrier; providerCallSid?: string; planId: string; phase: CallPhase;
  startedAt: string; endedAt?: string; stopReason?: StopReason; calmResult?: "fine" | "not_fine" | "no_response";
  painScore?: PainScore["score"]; legacySessionId?: string; reason: "scheduled" | "retry" | "callback" | "manual";
}

/* ---------- adapters (C) ---------- */
export interface TelephonyAdapter {
  carrier: Carrier; capabilities: { liveVoice: boolean; dtmf: boolean; inboundMissedCall: boolean };
  placeCall(i: { elderId: string; to: string; callId: string; planId: string }): Promise<{ placed: boolean; providerCallSid?: string; error?: string }>;
}

/* ---------- family / AI (D) ---------- */
export type WaKind =
  | "answered" | "summary" | "stop" | "calm_ok" | "calm_not_ok" | "red_flag" | "rest" | "partial" | "missed" | "missed_final"
  | "pain_slow" | "pain_cancel" | "medicine_missed" | "weekly_summary" | "physio_report" | "early_warning";
export interface VoiceNote { id: string; elderId: string; from: string; durationSec: number; path: string; mime: string; playable: Carrier[]; playedAt?: string; createdAt: string }
export interface MoodSignal { id: string; elderId: string; callId: string; mood: "bright" | "calm" | "low"; energy: "high" | "ok" | "low"; basis: ("keypad" | "voice_rate" | "voice_energy")[]; at: string }
export interface MemoryCheck { id: string; elderId: string; callId: string; score: 0 | 1 | 2 | 3 | 4; at: string }
export interface MedicineAck { id: string; elderId: string; callId: string; medicineId: string; taken: boolean | null; at: string }
export interface WeeklySummary { id: string; elderId: string; weekStart: string; text: Tri; mode: "gemini" | "template"; audioPath?: string; sentAt?: string }
export interface PhysioReport { id: string; programId: string; week: number; sessions: number; repsDone: number; holdsDone: number; painTrend: number[]; skipped: { exerciseId: string; reason: AdjustmentCode }[]; notes: string[]; createdAt: string; sentAt?: string }
export interface AskAnswer { answer: string; lang: UiLang; sources: { kind: "call" | "plan" | "program"; id: string; date: string }[]; mode: "rules" | "gemini"; refused?: "medical" | "out_of_scope" }

/* ---------- dashboard ---------- */
export interface DashboardState {
  elder: { id: string; callname: string; lang: CallLang; phoneType: PhoneType; nextCallAt: string; city?: string };
  family: { name: string; relation?: string; whatsapp: string };
  today?: CallPlan; streakDays: number; last14: { date: string; status: string; minutes: number; painScore?: number }[];
  mood?: MoodSignal; earlyWarning?: { code: string; detail: Tri }; program?: { id: string; title: Tri; week: number; totalWeeks: number; clinician: string; lastPain?: number };
  messages: { id: string; kind: WaKind | "summary" | "alert"; body: string; stage: string; at: string }[];
  alerts: { id: string; severity: "urgent" | "info"; reason: string; at: string; acked: boolean }[];
  live?: { callId: string; phase: CallPhase };
  modes: { telephony: Carrier; whatsapp: "meta" | "wa_me" | "simulated"; llm: "gemini" | "template"; stub: boolean };
}
```

Plus `src/v3/contracts/ports.ts` (A). These are the function signatures each owner must export at a fixed path. A creates each file as a working stub on day one, so imports always resolve:

| Path (owner) | Export |
|---|---|
| `src/v3/domain/flow.ts` (B) | `startFlow(plan: CallPlan, callId: string): FlowOutput`, `stepFlow(s: FlowState, i: FlowInput): FlowOutput` |
| `src/v3/domain/plan.ts` (B) | `resolvePlan(input: { elder; ext: ElderExt; program?: Program; library: ExerciseDef[]; history: CallRecordV3[]; pain: PainScore[]; context?: ContextSnapshot; voiceNote?: VoiceNote; date: string }): CallPlan` |
| `src/v3/domain/prompts.ts` (B) | `PROMPTS: Record<PromptId, Tri>`, `renderPrompt(id, lang, params)` |
| `src/v3/domain/safety.ts` (B) | `classifySpeech(text, lang): { stop: boolean; redFlag?: RedFlag }` (wraps `detect.ts` [CODE]) |
| `src/v3/telephony/index.ts` (C) | `getAdapter(carrier?)`, `startCall(elderId, reason)`, `deliverInput(callId, input)` |
| `src/v3/messaging/subscriber.ts` (D) | `onCallEvent(e: CallEvent): Promise<void>` |
| `src/v3/insights/ask.ts` (D) | `ask(elderId, question, lang): Promise<AskAnswer>` |
| `src/v3/programs/library.ts` (E) | `EXERCISE_LIBRARY: ExerciseDef[]` |
| `src/v3/context/index.ts` (E) | `getContext(elderId, date): Promise<ContextSnapshot>` |
| `src/v3/jobs/index.ts` (E) | `runDueJobs(now: Date): Promise<JobRun[]>` |
| `src/v3/core/events.ts` (A) | `emit(callId, carrier, draft)`, `subscribe(fn)`, `recent(elderId, n)` |
| `src/v3/core/repo.ts` (A) | typed get/put helpers over the store for every v3 collection (the only code that touches `StoreData` v3 fields) |

---

## 9. Agent workstreams and strict ownership

Each agent may **read** anything. It may **write** only these paths (plus its own tests and `docs/v3/log/<agent>.md`):

| Agent | Owns (write) | Delivers |
|---|---|---|
| **A, Foundation + Core** | repo setup; `next.config.ts`; `src/middleware.ts`; `src/lib/server/security-headers.ts`; `src/lib/server/migrate.ts`; `src/lib/types.ts` (only the `StoreData` v3 fields); `src/v3/contracts/**`; `src/v3/core/**`; `src/app/api/v3/{demo,setup,state,elders,calls/route.ts,calls/[id],live,internal,health}/**`; `scripts/v3/{sync-frontend.sh,inject-bridge.mjs,scheduler.mjs}`; `scripts/start-all.mjs`; `docker-compose.yml`; `.env.example`; `AGENTS.md`; `public/fonts/**`; `tests/v3/core/**` | the contracts; store v3 + seed; **all v3 route stubs**; SSE; event bus; static site served; compose with no keys; env table |
| **B, Call brain** | `src/v3/domain/**`; `tests/v3/domain/**` | pure `startFlow`/`stepFlow`; `resolvePlan`; prompts (hi/pa/en); pain, context, fast, adaptive, medicine, memory and mood rules; property tests |
| **C, Telephony** | `src/v3/telephony/**`; `src/app/api/v3/telephony/**`; `src/app/api/v3/calls/start/**`; `src/app/api/v3/clips/**`; `src/lib/server/exotel/**`; `src/lib/server/exotel-ivr.ts`; `src/lib/server/vobiz/**`; `services/voice-gateway/**`; `scripts/render-clips.mts`; `public/clips/common/**`; `tests/v3/telephony/**`; `docs/v3/exotel-flow.md` | fake carrier; Exotel IVR on the real applet contract (P0-4); Vobiz fixes (P0-1, P0-3, P1-10); gateway → events; missed-call inbound; clip manifest; list of missing clips |
| **D, Family + AI** | `src/v3/messaging/**`; `src/v3/insights/**`; `src/app/api/v3/{messages,voice-notes,ask,summaries}/**`; `src/app/api/webhooks/whatsapp/**`; `src/lib/server/whatsapp/**`; `tests/v3/messaging/**` | event → WhatsApp (Meta / wa.me / simulated) in hi/en; escalation reuse; voice notes; Ask Sahara (rules + optional Gemini, grounded); weekly summary + audio; medicine follow-up |
| **E, Programs + context + jobs** | `src/v3/programs/**`; `src/v3/context/**`; `src/v3/jobs/**`; `src/app/api/v3/{programs,clinician,reports,context,jobs}/**`; `tests/v3/programs/**`; `tests/v3/context/**`; `tests/v3/jobs/**` | exercise library (rehab moves for every program kind, with `reviewNote`); programs CRUD; physio report json/html/csv; Open-Meteo + fixtures; festival/fast calendar with sources; the scheduler jobs table |
| **F, Bridge + E2E** | `public/shared/sahara-api.js`; `public/shared/BINDINGS.md`; **additive** `data-bind` attributes and the one-line `calls.js` hook in `public/app/**` and `public/calls/**`; `public/app/live.html` (stage view built from existing CSS); `e2e/v3/**`; `scripts/v3/critical-path.mts`; `docs/v3/verification.md` | setup → real elder; dashboard/parents/physio/weekly/situations on live data; simulator driven by `/api/v3/live`; browser keypad → fake carrier; Playwright critical-path suite; smoke script |

**Shared files nobody edits without A at a merge window:** `package.json` / `package-lock.json` (send requests for new deps to A; prefer no new deps), `src/v3/contracts/**`, and `tsconfig.json`.

**Legacy code:** B, D and E may *import* from `src/lib/**`. They must not edit it, apart from the files C and D own above. If a legacy fix is needed, write a request.

---

## 10. Order and dependencies

```
02:45  Step 0 (orchestrator, with Aman's OK): model id, repo import, worktree scaffolding
03:00  A phase 1 ─────────────── contracts + stubs + site served + gate green ── tag v3-foundation (≈04:15)
04:15  B ─┐  C ─┐  D ─┐  E ─┐  F ─┐   (all branch from v3-foundation, stub mode, no keys)
          │     │     │     │     │
09:30  MERGE 1 (A integrates): order A → B → E → C → D → F; gate + e2e/v3 critical path green
10:00  round 2: C live Exotel with Aman; D live WhatsApp; F final frontend drop (12:00); B/E fixes
13:00  MERGE 2 → 13:30 round 3: Vobiz/gateway live voice, voice notes, weekly summary, physio report
16:30  dry-run go/no-go ×2 → 18:00 GO/NO-GO
18:30  round 4 (hardening, Punjabi clips, honesty) → 22:30 MERGE 3
Sat 08:00 MERGE 4 → 12:00 Punjabi gate → 14:00 FEATURE FREEZE → 18:00 CODE FREEZE
```

Dependencies:
- B needs only the contracts.
- C needs B's `stepFlow`; until merge 1 it uses A's stub, which always returns the scripted happy path plus the 9-stop.
- D needs events (A) and `WaKind`.
- E needs B's `resolvePlan` (stub until merge) and C's `startCall` (stub).
- F needs the A stubs only.

Nobody waits on anyone after 04:15.

---

## 11. Launch (on Aman's Mac, after he approves this plan)

**Step 0, run by the orchestrator. Every command is read-only on the prototype.**
```bash
# 0a. confirm CLI + exact model id (do NOT guess): pick the Composer 2.5 Fast id from the list
cursor-agent --version && (cursor-agent --list-models || cursor-agent models) | tee ~/sahara-local/logs/v3-models.txt
export MODEL="<id from the list, expected something like composer-2.5-fast>"   # [VERIFY]
cursor-agent status || true            # must already be logged in (Aman); never paste keys

# 0b. new repo from the prototype commit (source untouched)
git -C ~/sahara-local/sahara status --porcelain | head -20     # report uncommitted work; it is NOT carried over
mkdir -p ~/sahara-local/sahara-v3 ~/sahara-local/sahara-v3-wt ~/sahara-local/logs
git -C ~/sahara-local/sahara archive --format=tar 4308058 | tar -x -C ~/sahara-local/sahara-v3
cd ~/sahara-local/sahara-v3
git -C ~/sahara-local/sahara ls-files public/clips | head -3   # [VERIFY] clips tracked? if not: rsync -a ~/sahara-local/sahara/public/clips/ public/clips/
git init -b main && printf '#!/bin/sh\necho "push disabled (local only)"; exit 1\n' > .git/hooks/pre-push && chmod +x .git/hooks/pre-push
git add -A && git commit -qm "v3: import prototype 4308058 (read-only source)"
mkdir -p docs/v3 && cp -R <plan dir copied from box>/{backend-v3-plan.md,backend-repo-plan.md,demo-runbook.md,validation.md,agent-prompts} docs/v3/   # via CopyFromBox
mkdir -p ~/sahara-local/sahara-site-drop && tar -xzf <site.tar.gz from box> -C ~/sahara-local/sahara-site-drop
git remote -v    # must print nothing
```

**Step 1: Agent A, in the main checkout** (it runs `npm ci` itself):
```bash
cd ~/sahara-local/sahara-v3
nohup cursor-agent --print --force --trust --model "$MODEL" --output-format text \
  "$(cat docs/v3/agent-prompts/a-foundation-core.md)" > ~/sahara-local/logs/v3-a.log 2>&1 &
echo "a $!" >> ~/sahara-local/logs/v3-pids.txt
```

**Step 2: after A tags `v3-foundation`,** B–F in worktrees:
```bash
cd ~/sahara-local/sahara-v3
for AG in b-call-brain c-telephony d-family-ai e-programs-context-jobs f-bridge-e2e; do
  git worktree add ../sahara-v3-wt/$AG -b v3/$AG v3-foundation
  ( cd ../sahara-v3-wt/$AG && npm ci --prefer-offline --no-audit --no-fund >/dev/null 2>&1
    nohup cursor-agent --print --force --trust --model "$MODEL" --output-format text \
      "$(cat ~/sahara-local/sahara-v3/docs/v3/agent-prompts/$AG.md)" > ~/sahara-local/logs/v3-$AG.log 2>&1 &
    echo "$AG $!" >> ~/sahara-local/logs/v3-pids.txt )
done
```

Notes:
- **Ports per worktree:**
  - web: A 3100, B 3101, C 3102, D 3103, E 3104, F 3105;
  - gateway: 8180–8185;
  - `DATA_DIR=./data`.
- **`--force` lets the agent run shell commands unattended.** This is acceptable here only because:
  - the worktrees hold no secrets;
  - there's no git remote and the pre-push hook blocks pushes;
  - real calls and WhatsApp are impossible without keys.
- **Re-runs:** an agent ending early is normal. Re-launch it with the same prompt plus `"Continue from docs/v3/log/<agent>.md"`.
- **Monitoring:** `tail -f ~/sahara-local/logs/v3-*.log`. Stop only PIDs listed in `v3-pids.txt`.

---

## 12. Merge and integration (A runs it, or the orchestrator with A's prompt §Merge)

At each window (09:30, 13:00, 22:30, Sat 08:00, plus Sat 13:30 if needed):
1. In each worktree, the agent's branch must have `npm run gate` green, with the output in `docs/v3/log/<agent>.md`.
2. On `main`, in order A → B → E → C → D → F: `git merge --no-ff v3/<agent>`.
   - A conflict in an owned path means the owner wins.
   - A conflict in contracts or `package.json` means A resolves it.
3. On `main`: `npm ci && npm run gate && npm run build && npx playwright test e2e/v3 && npx tsx scripts/v3/critical-path.mts --base http://127.0.0.1:3100`.
4. If red, revert that agent's merge (`git revert -m 1`), file the failure in its log, and re-launch the agent. Don't fix other agents' code on `main`.
5. Tag `v3-merge-N`. Then each worktree runs `git merge main` to rebase onto the integrated state before continuing.
6. Legacy suite: 484 unit + 93 e2e must stay green. Any test that is red at import time (before v3 changes) is listed in `docs/v3/baseline-failures.md` by A in phase 1, and doesn't block.

---

## 13. Env vars (names only; Docker/stub mode works with none set)

**Existing [CODE]:**
- `SAHARA_MODE`, `SAHARA_SESSION_SECRET`, `SAHARA_ADMIN_TOKEN`, `SAHARA_ALLOWED_PHONES`
- `SAHARA_WEB_URL`, `WEB_INTERNAL_URL`, `GATEWAY_INTERNAL_URL`, `GATEWAY_PUBLIC_WSS_URL`, `NEXT_PUBLIC_SAHARA_GATEWAY_WS_URL`, `NEXT_PUBLIC_SAHARA_MONITOR_SSE_URL`
- `STREAM_SIGNING_SECRET`, `DATA_DIR`
- `SARVAM_API_KEY`, `SARVAM_STT_MODEL`, `SARVAM_TTS_MODEL`, `SARVAM_MAX_INR`
- `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_SAFETY_TIMEOUT_MS`
- `EXOTEL_SID`, `EXOTEL_API_KEY`, `EXOTEL_API_TOKEN`, `EXOTEL_SUBDOMAIN`, `EXOTEL_CALLER_ID`, `EXOTEL_APP_ID`, `SAHARA_EXOTEL_IVR_FALLBACK`
- `VOBIZ_AUTH_ID`, `VOBIZ_AUTH_TOKEN`, `VOBIZ_FROM_NUMBER`, `SAHARA_VOBIZ_FINALE_GO`
- `META_WHATSAPP_TOKEN`, `META_WHATSAPP_PHONE_NUMBER_ID`, `META_WABA_ID`, `META_APP_SECRET`, `META_VERIFY_TOKEN`, `META_GRAPH_VERSION`
- `KV_REST_API_URL`, `KV_REST_API_TOKEN`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `SAHARA_REDIS_PREFIX`
- `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION` (fallback TTS), `SAHARA_DEMO_RUNG`
- `WISPR_API_KEY`: present in `env.ts` [CODE]; see decision D7.

**New (v3):**

| Name | Values | Default |
|---|---|---|
| `SAHARA_TELEPHONY` | `auto` \| `exotel_ivr` \| `vobiz_stream` \| `browser` \| `fake` | `auto` |
| `SAHARA_CONTEXT_PROVIDER` | `open-meteo` \| `fixture` | `fixture` in demo |
| `SAHARA_DEMO_CLOCK` | ISO time | unset |
| `SAHARA_MISSED_CALL` | `on` \| `off` | `off` |
| `SAHARA_STAGE_ALLOW` | `1` lets `/api/v3/demo/session {stage:true}` work in live mode with the admin token | unset |
| `SAHARA_FFMPEG` | path to ffmpeg for voice-note conversion | auto-detect |
| `SAHARA_SCHEDULER` | `on` \| `off` | `on` with `start:all` |
| `SAHARA_ALLOW_TTS_SPEND` | `1` allows new Sarvam TTS renders (weekly summary audio, new clips); otherwise only cached clips and the browser voice | unset (decision D3) |

Gate checks (from `backend-repo-plan.md` P0-2): `scripts/check-env-example.mts` diffs `docker-compose.yml`, `.env.example` and the README table. Agent A adds the v3 names to all three.

---

## 14. Testing strategy

| Layer | Tool | Owner | Must cover |
|---|---|---|---|
| Pure domain | vitest + fast-check | B | **"9 always stops":** for any reachable state and any input sequence, a `dtmf 9` before `ended` yields `phase=stopped`, the stop prompt first, the `stop.keypad` event and a `calm_check` timer of 30,000 ms. Red-flag phrases from the existing lexicon in hi/pa/en end in `red_flag`, never continuing an exercise. Pain table 1–5. AQI/heat/fast/adaptive tables. Program plans never gain exercises or reps |
| Telephony contracts | vitest | C | Exotel Gather JSON shape; Passthru 200/302 only; 9 → 302 in < 300 ms (timed); quotes trimmed from `digits`; CallSid state survives a restart (store-backed); Vobiz `clearedAudio` wait; gateway never gets a script on phone carriers (P0-1) |
| Messaging | vitest | D | each `CallEventKind` → correct `WaKind` and hi/en body snapshot; Meta 131047 → template + wa.me fallback; no send to non-allow-listed numbers; Ask refuses medical advice and cites sources |
| Programs/jobs/context | vitest | E | CRUD validation (only library ids; reps within the clinician's min/max); report numbers equal the seed history; jobs idempotent per day; the Open-Meteo parser on a fixture JSON; every calendar entry has a `source` |
| Core/API | vitest route tests | A | setup mapping of every localStorage key; SSE replay; middleware lets static pages through and blocks `/api/v3/state` without a session; CSP has no external fonts |
| E2E | Playwright (silent, `e2e/fixtures`) | F | §15 critical path in stub mode, desktop + mobile, `?lang=hi` and `?theme=night` |
| Smoke | `scripts/v3/critical-path.mts` | F | the same path over HTTP against a running server; used at every merge and on Sunday preflight |
| Legacy | existing 484 + 93 | all | stay green |

---

## 15. Final verification checklist (run Sat 15:00 and 17:00; again at Sunday T-50)

Stub mode, fresh clone (`git clone ~/sahara-local/sahara-v3 /tmp/v3check && cd /tmp/v3check && cp .env.example .env && docker compose up --build`):
1. [ ] `/` shows the new site; EN↔हिं and day↔night work; no external font requests (DevTools network or the Playwright assertion).
2. [ ] Setup 1–4 with "Papa ji", keypad, Hindi, 7:30 → `setup-done` shows them → the dashboard shows the same names from `/api/v3/state` (not localStorage).
3. [ ] **Ring → guided session:** `/app/live.html` (stage). "Call Papa ji" → fake carrier → greeting, consent (1), arm raises counted.
4. [ ] **Press 9** mid-exercise → stop line within 300 ms (log timestamp) → "30 seconds" line → after 30 s, the calm check → press 1 → WhatsApp "calm ok". Repeat with press 2 → urgent alert + escalation ladder entry.
5. [ ] **Red flag:** speech "सीने में दर्द है" (fake input, and voice on the browser rung) → session ends → red-flag WhatsApp + alert + the 108 line; no further exercise prompts.
6. [ ] **Physio pain 4** → `plan.adjusted pain_slow` → step-ups skipped, pace factor 0.7 visible on the live view → session completes → the physio report shows pain 4 and the skip.
7. [ ] **Pain 5** → no exercise; physio + family messages; report sent.
8. [ ] No answer → retry +15 min (demo clock) → `missed_final` WhatsApp.
9. [ ] Medicine "2 = not taken" → family info message. Voice note plays after the greeting (browser/fake rung).
10. [ ] Bad-air fixture (AQI 250) → indoor seated plan + reason line; fast day fixture → gentle plan.
11. [ ] Ask Sahara: "How was his week?" answers with numbers from the store and cites calls; "what medicine should he take?" is refused politely.
12. [ ] `POST /api/v3/demo/reset` → clean state in < 2 s.
13. [ ] `npm run gate`, `npm run build`, `npx playwright test` all green; `git remote -v` empty; `gitleaks dir --redact .` clean if installed **[VERIFY]**.

Live (with Aman, allow-listed phones only):

14. [ ] Exotel keypad call to Phone A: Hindi clip, 1/2 work, **9 → stop clip** → 30 s silence → calm check → 1 → WhatsApp on Phone B within 30 s. 5/5.
15. [ ] Pain 4 and pain 5 by keypad on the real call.
16. [ ] (If Vobiz GO) live voice: "ruko" stops 4/5; "chakkar aa raha hai" → red flag.
17. [ ] **Punjabi (Sat 12:00):** one `pa` call end to end, with stop and calm check.
18. [ ] Fallback ladder: kill the carrier env → `auto` falls back to browser/fake, and the dashboard says which rung, honestly.

---

## 16. Hour-by-hour (IST)

| When | Agents | Orchestrator / Aman |
|---|---|---|
| **Fri 02:30–03:00** | — | Aman reads and approves this plan. Parent copies the plan and the site tar to the Mac; Step 0 |
| 03:00–04:15 | **A** phase 1 | watch the A log; Aman sleeps (`caffeinate -dims`) |
| 04:15–09:30 | **B C D E F** in parallel (stub mode); A phase 2 (SSE, seed history, compose) | overnight, unattended; re-launch any agent that exits early |
| 09:00–10:00 | — | **Aman:** Exotel trial (whitelist Phones A/B/spare), Meta test number (verify the family phone), Vobiz KYC started, `brew install cloudflared` (free) |
| **09:30–10:15** | **Merge 1** (A) | review the critical-path e2e video |
| 10:15–12:00 | C: live Exotel with a tunnel; D: Meta live; B/E: fixes; F: bindings | Aman builds the App Bazaar flow (`docs/v3/exotel-flow.md`), holds the phone |
| **12:00** | F takes the **final frontend drop** | parent sends the final site tar |
| 12:00–13:00 | all: fix round-1 issues | lunch |
| **13:00–13:30** | **Merge 2** | — |
| 13:30–16:30 | C: Vobiz/gateway live voice (if KYC), PSTN latency; D: voice notes + weekly summary; E: physio report + jobs on a demo clock; F: e2e mobile/hi/night | answer test calls |
| 16:30–17:45 | freeze features for the test; go/no-go dry run ×2 (`backend-repo-plan.md` §2.5) | Aman runs the phones like on stage |
| **18:00** | **GO / NO-GO** | pick the Sunday rung |
| 18:30–22:30 | hardening: failure modes, honesty labels, Punjabi clip check (`render-clips` only if D3 OK), docs | rest; deck numbers |
| **22:30–23:00** | **Merge 3** | — |
| Sat 23:00–07:30 | low-risk only: F extends tests; no feature merges | sleep |
| **Sat 08:00** | **Merge 4** | — |
| **12:00** | **Punjabi gate** (checklist 17) | one pa call |
| **14:00** | **Feature freeze.** Bug fixes only, each with a test | record the YouTube walkthrough |
| 15:00 | checklist §15 run 1 (fresh-clone Docker, stub) | — |
| 17:00 | checklist §15 run 2 + live 14–16 | — |
| **18:00** | **Code freeze:** `git tag finale-freeze` (local) | no pushes; the GitHub/public-repo step stays Aman's separate decision |

---

## 17. Open decisions for Aman

- **D1. Approve this plan and the Step 0 commands on your Mac.** That covers the `cursor-agent` runs with `--force` in no-secret worktrees, and the main checkout getting your `.env.local` copied by you.
- **D2. Composer 2.5 Fast model id.** I'll take it from `cursor-agent --list-models` on your Mac. If Fast isn't covered by your plan, the fallback is `composer-2.5` (or `auto`). OK?
- **D3. Sarvam free credit for new clips.** That's pain 1–5, medicine, calm check, AQI/heat, festival and memory-check lines in hi + pa: about 4–6k characters ≈ ₹8–12 of *free* credit, no cash. The alternative is browser/edge voice for the new lines.
- **D4. Frontend final drop at Fri 12:00.** After that, page changes go only through Agent F.
- **D5. WhatsApp:** Meta test number live (needs your 20–30 min of setup) or the dashboard + wa.me only.
- **D6. Missed-call-to-start:** live on Exotel (needs an inbound flow on the ExoPhone; trial inbound **[VERIFY]**) or shown on the fake carrier only.
- **D7. Wispr Flow** (the hackathon's sponsor; `WISPR_API_KEY` is already in `env.ts`): add "dictate with Wispr" to Ask Sahara and the physio notes? Small and on-theme, but it needs your Wispr key, and nothing is built for it yet.
- **D8. Copy guard.** `AGENTS.md` bans "therapy", "patient" and "treatment" in `src/`. Programs now say "physiotherapy" and the physio page uses "patients". OK to allow "physio" and "physiotherapy" (clinician-set) while keeping "diagnosis" and "treatment" banned and the "Sahara is not a doctor" line everywhere?
- **D9. Demo family name and relation.** The site says "your son", the setup default is "Nephew", the runbook says "Rohit's phone" and the weekly report says "Chachi ji". Pick one primary (I suggest Rohit, nephew; Chachi ji secondary). The physio is seeded as "Dr. Neha Mehta".
- **D10. Rehab exercise library.** The exercise names and cues are standard home-exercise moves, marked "demo library, needs clinician review". OK to show them on stage with that label?

---

## 18. Aman's decisions (approved Fri 11 Dec, 03:01 IST). These override anything above.
- **D1:** approved, including `--force --trust` in the worktrees, which hold no secrets. Aman copies his own `.env.local` into the main checkout; agents never read it.
- **D2:** Composer 2.5 Fast. The exact id comes from `cursor-agent --list-models`. Fallbacks: `composer-2.5`, then `auto`.
- **D3:** the free Sarvam credit may be used for the new hi/pa clips (no cash). `SAHARA_ALLOW_TTS_SPEND=1` only in the main checkout, set by the orchestrator at integration.
- **D4:** frontend copy freeze Fri 12:00.
- **D5:** **no live Meta number.** WhatsApp is shown on the dashboard (simulated delivery) plus `wa.me` click-to-send links. The Meta code stays in place but is not configured.
- **D6:** missed-call-to-start is **simulated** (fake carrier + a stage button). The Exotel inbound route is still built, but isn't used live.
- **D7:** **add Wispr Flow dictation** to Ask Sahara and the physio notes.
  - D owns `POST /api/v3/dictate`. It takes base64 16 kHz WAV and calls Wispr's REST API server-side (`https://platform-api.wisprflow.ai/api/v1/dash/api`, `Authorization: Bearer $WISPR_API_KEY`, body `{audio, language:["en"|"hi"], context:{app:{type:"ai"|"other"}, dictionary_context:["Papa ji","Rohit","Dr. Neha Mehta","Sahara"]}}`) and returns `{text, mode:"wispr"|"stub"}`. With no key it returns a labelled stub.
  - F adds the mic buttons and does the 16 kHz WAV capture in the browser, with a "Dictation by Wispr Flow" label.
- **D8:** "physio" and "physiotherapy" are allowed in copy (clinician-set programs). Agent A updates `AGENTS.md` and `scripts/check-banned-phrases.mts` so `therapy` is allowed only as part of "physiotherapy". "diagnos" and "treatment" stay banned, and "Sahara is not a doctor" stays everywhere.
- **D9:** the cast is **Papa ji** (elder), **Rohit, his nephew** (primary family; the WhatsApp recipient) and **Dr. Neha Mehta** (physio). Chachi ji is an optional secondary contact. Copy that says "your son" becomes "Rohit", or "your son Rohit" in the hi/pa call lines.
- **D10:** the exercise library is shown with its "Demo library, needs clinician review" label, visibly, on the physio page and in the programs API.
