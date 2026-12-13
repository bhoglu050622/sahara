# Agent D: Family messaging + AI insights (agent id: d-family-ai)

Worktree `~/sahara-local/sahara-v3-wt/d-family-ai`, branch `v3/d-family-ai`. Port 3103. No Meta, Gemini or Sarvam keys here. Everything must work as "simulated" and fall back cleanly.

## You own
`src/v3/messaging/**`; `src/v3/insights/**`; `src/app/api/v3/{messages,voice-notes,ask,summaries,dictate}/**`; `src/app/api/webhooks/whatsapp/**`; `src/lib/server/whatsapp/**`; `tests/v3/messaging/**`; the existing WhatsApp tests (keep them green).

## Reuse
- `src/lib/server/whatsapp/client.ts`: `sendMetaWhatsApp`, `shouldSendRealWhatsApp`, `sendFakeMetaWhatsApp`.
- `src/lib/server/escalation.ts`: `enqueueEscalationLadder`, `tickEscalation`, `acknowledgeEscalation`.
- `src/lib/summary.ts`: render helpers, `PAIN_LABEL`.
- The Gemini usage in `src/lib/conversation/safety/llm-net.ts` and `env.ts`.
- `src/lib/server/bulbul-tts.ts` / `tts.ts`.

## Build
1. **`src/v3/messaging/subscriber.ts`:** `onCallEvent(e)` maps events to `WaKind` and sends to the family (primary, then secondary per the escalation ladder) and, for program events, to the clinician.
   - Mapping: answered; stop; calm_ok; calm_not_ok (urgent + ladder); red_flag (urgent + ladder + the 108 mention); rest; partial; missed (first no-answer), then missed_final (after the retry); pain_slow; pain_cancel (family + clinician); medicine_missed; early_warning (pain trend).
   - Bodies come in en and hi. **Use the exact wording of the `WA` object in `public/calls/calls.js`**, with names and times filled from the store, so the site and real messages match.
   - Emit `whatsapp.queued/sent/failed`.
   - It must never throw. It must never block the call path: queue with `setImmediate`/a promise and return.
2. **Delivery modes:**
   - `meta` when configured and the recipient is allow-listed: free-form text in the 24 h window. On error 131047, or with no window, send the `hello_world` template and mark the message `needs_wa_link`.
   - `wa_me`: build `https://wa.me/<digits>?text=<urlencoded>`. `POST /api/v3/messages/[id]/wa-link` returns it.
   - `simulated` (default here): stored with delivery stages that animate sending → sent → delivered → read over about 3 s, the same as the prototype.
   - `GET /api/v3/messages?elderId`.
3. **Voice notes:**
   - `POST /api/v3/voice-notes`: multipart, audio/webm|ogg|mpeg ≤ 20 s and ≤ 1 MB. Save under `DATA_DIR/voice-notes/`.
   - If `ffmpeg` is available (`SAHARA_FFMPEG`, or found on PATH), convert to mp3 22.05 kHz mono, so `playable` includes `exotel_ivr`. Otherwise `playable` = `["browser","fake"]`.
   - `GET /api/v3/voice-notes?elderId` and `GET /api/v3/voice-notes/[id]/audio` (range requests OK).
   - The WhatsApp webhook: an inbound `audio` message from a known family number → download through the Graph media API (only when configured) → VoiceNote → emit `voicenote.received`.
   - Mark a note played when the flow emits `voicenote.played`.
4. **Ask Sahara** (`src/v3/insights/ask.ts` + `POST /api/v3/ask`):
   - Build deterministic facts from the store for the last 7–30 days: sessions done, minutes, best day, rest days, pain mentions per body part and date, red flags, mood signals, tomorrow's plan, program week, last pain score.
   - Rules mode (default) answers the dashboard's suggested questions: week, knee, tomorrow, happy/mood, pain. These are the ANS patterns in `public/app/app.js`, but computed from real data.
   - Gemini mode (if `GEMINI_API_KEY`) may only rephrase the given facts. The prompt forbids medical advice. Use an 8 s timeout, falling back to rules.
   - Always return `sources`.
   - Refuse dosage, medicine and diagnosis questions politely (`refused:"medical"`). For chest pain, dizziness or falls, say to call the doctor or 108.
   - Answer in en or hi to match `lang`.
5. **Weekly summary:**
   - `POST /api/v3/summaries/weekly/generate` (admin or job): text in hi + en (Gemini, else the template, labelled `mode`).
   - Audio: Sarvam TTS only if `SARVAM_API_KEY` is set **and** `SAHARA_ALLOW_TTS_SPEND=1`. Otherwise there's no audio file and the page uses the browser voice.
   - `GET /api/v3/summaries/weekly?elderId`, `GET /api/v3/summaries/[id]/audio`.
   - Send it as WhatsApp `weekly_summary`, with the audio as a Meta media message only when live.
   - **Medicine follow-up:** a `medicine.ack taken:false` → an info message to the family.
6. **Wispr Flow dictation (D7):** `POST /api/v3/dictate` `{audio: base64 16kHz WAV ≤ 30 s, lang:"en"|"hi", purpose:"ask"|"physio_note"}`.
   - With `WISPR_API_KEY` set: POST `https://platform-api.wisprflow.ai/api/v1/dash/api` with `Authorization: Bearer <key>` (server-side only; never sent to the browser) and the body `{audio, language:[lang], context:{app:{type: purpose==="ask"?"ai":"other"}, dictionary_context:["Papa ji","Rohit","Dr. Neha Mehta","Sahara","physio"]}}`. Use a 10 s timeout and return `{text, mode:"wispr"}`.
   - Without a key, or on error: return `{text:"", mode:"stub", reason}`, and the UI falls back to typing.
   - Unit-test it with a mocked `fetch`. Never call the real API in tests.
7. **D5:** keep the Meta path code-complete, but the default mode is `simulated` + `wa_me`. Every family message on the dashboard needs a working wa.me link to Rohit's number.
8. **Tests:**
   - a snapshot of every `WaKind` body in en and hi;
   - the critical path: stop → calm_ok and calm_not_ok produce the right messages and ladder entries;
   - red flag → urgent within one tick;
   - no send to a non-allow-listed number in live mode (mock `fetch`);
   - Meta 131047 → template + wa-link;
   - the Ask golden questions against seed data, and the medical refusals;
   - voice-note size and type validation;
   - the WhatsApp audio webhook with a fixture payload (no network).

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
