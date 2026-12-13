# Agent B: Call brain (agent id: b-call-brain)

Worktree `~/sahara-local/sahara-v3-wt/b-call-brain`, branch `v3/b-call-brain` (from `v3-foundation`). Port 3101. You write **pure TypeScript with no I/O**: no fetch, no fs, no store access, no Date.now (time comes in as input). Everyone else's call logic depends on you.

## You own
`src/v3/domain/**` and `tests/v3/domain/**`. You replace A's stubs in `flow.ts`, `plan.ts`, `prompts.ts` and `safety.ts`, keeping the exported signatures from `@/v3/contracts`.

## Reuse (import, don't copy or edit)
- `src/lib/conversation/safety/detect.ts` (`detect`, `detectStopUtterance`, `detectRedFlag`, `safetyToRedFlag`)
- `src/lib/conversation/stop-spotter.ts`
- `src/lib/conversation/exercises.ts` (`routineFor`, `skippedForLimits`, `EXERCISES`, `COUNT_WORDS`)
- the `src/lib/conversation/engine.ts` patterns (Expect, keypadOptions)
- `content/hi`, `content/pa` and `content/en-IN` packs for existing lines
- `calls/calls.js` in `public/calls/` for the exact demo wording in hi/pa/en. Use the same sentences so the site and the real call match.

## Build
1. **`prompts.ts`:** `PROMPTS: Record<PromptId, Tri>` covering:
   - greet, consent, sit (mentions "press 9 any time to stop"), feel (1 fine, 2 tired, 3 unwell), rest, the exercise cue templates, count words, good;
   - stopped, in30, check, thanks, callingSon (calm not fine), the red-flag line + the 108 line;
   - pain (1–5), slow, okpain, pain5, physioDone, plan intro ("Today: Dr Mehta's knee plan, week {week}");
   - medicine ("Did you take your {medicine}? 1 yes, 2 no"), voice-note intro ("{name} sent you a message");
   - bad-air line, heat line, fast line, festival wish;
   - memory-check lines (say 3 digits, ask them back; orientation yes/no), done, tomorrow, repeat.
   Add `renderPrompt(id, lang, params)`. Use a stable promptId naming scheme (`v3.stop`, `v3.pain.ask` …) so C can render clips `public/clips/{lang}/{promptId}.mp3`. Export `promptIdsUsed()` for C's manifest.
2. **`safety.ts`:** `classifySpeech(text, lang)` → `{stop, redFlag?}`. Plain "ruko"/"रुको"/"ਰੁਕੋ" means stop, not a red flag. Chest, breath, dizzy, fall, sharp pain and bleeding mean a red flag. Negation handling comes from the existing lexicon ("dard nahi hai" must not flag).
3. **`plan.ts`:** `resolvePlan(input)` → `CallPlan` with `adjustments` explaining every change. Rules (plan §7):
   - Program source if `ext.programId` is active, else general `routineFor(condition, routine, limits)`. Screening heart/fall → gentle + seated.
   - **Pain** (applied at call time by `flow.ts` once the score is known; `plan.ts` exports `applyPain(plan, score, rules)`): 1–3 unchanged; ≥ `slowAt` (4) → `paceFactor = slowFactor` (0.7) and skip exercises tagged `skipTagsWhenSlow` (step-ups / load_bearing); ≥ `cancelAt` (5) → no exercises.
   - A pain trend over the last `trendDays` with avg ≥ `trendAvgAlert` → `pain_trend_alert` adjustment.
   - Context: `aqi > 200` → indoor seated (drop walking/standing) + `bad_air_indoor`. `tempMaxC >= 40` → gentle + `heat_gentle`. A fast in `ext.observes` → gentle, no load_bearing, `fasting_gentle`. Festival → `festival_wish` line.
   - Adaptive (general only): 3 consecutive completed, pain-free, "fine" calls → +1 rep capped at `limits.maxReps` (`adaptive_up`). An exercise linked to pain mentions in the last 3 days → skipped (`adaptive_pause`).
   - **Programs never gain exercises or reps.** Exercise ids must come from the program or `routineFor`; throw on unknown ids.
   - Steps order: greeting → consent (first call only) → family_voice_note (if any) → context_line (if any) → feel_check (general) or pain_score (program) → exercises → medicine_check (medicine time within ±3 h) → memory_check (weekly on Sun, or if `memoryCheck`) → closing.
4. **`flow.ts`:** `startFlow(plan, callId)` and `stepFlow(state, input)`, both pure. Keypad: 1 yes, 2 no/skip, 3 repeat, **9 stop**, 0 family.
   - **Invariant A:** in every phase except `ended`, `dtmf "9"` (and `classifySpeech().stop`) returns `phase:"stopped"`, `say[0]` = the stop prompt, then in30, the event `stop.keypad` (or `stop.voice`), `timers:[{name:"calm_check",ms:30000}]`, and no further exercise prompts.
   - **Invariant B:** a red-flag speech → `phase:"red_flag"`, say red-flag + 108, events `redflag.detected` + `alert.raised`, `hangup:true` after the lines, never continuing an exercise.
   - Calm check: `timer calm_check` → say check, expect yes_no. 1 → `calm.result fine` → thanks → end. 2 → `calm.result not_fine` → callingSon → `alert.raised` urgent → end. Timeout ×2 → `no_response` → treated as not_fine.
   - Feel: 2 → rest day (`tired_rest`), end politely. 3 → gentle plus a family info event.
   - Pain step: digits 1–5 → `pain.scored` + `applyPain` → `plan.adjusted` if changed. 5 → pain5 line, end (`pain_cancel`), events for the physio + family.
   - Exercise loop: counted reps using count words, holds by `holdSec × 1/paceFactor`. 2 during an exercise skips it (partial). 3 repeats the cue.
   - Medicine: 1/2/timeout → `medicine.ack` taken true/false/null.
   - Memory: say 3 digits from a seeded generator in the plan (pure); expect `digits_3`; plus one orientation yes/no → `memory.result` score 0–4.
   - Mood: export `moodFrom({feelDigit?, wordsPerSec?, rmsDb?, pauseRatio?})` → `MoodSignal` fields, a documented heuristic, with "not a diagnosis" in a comment and in the output basis.
   - Hangup at any time → `call.ended` with `stopReason:"hangup"`. Silence → `timeout`, repeat once, then move on (or end on yes_no for consent).
5. **Tests** (vitest + fast-check, already devDeps):
   - property tests for invariants A and B over random input sequences in all three languages;
   - table tests for pain 1–5 × the two program kinds;
   - AQI 150/250, temp 38/41, fast/no-fast, adaptive up/pause, unknown exercise id throws;
   - snapshot tests of the say-text for the critical path in hi and pa (they must equal the `calls.js` sentences).
   - Target ≥ 60 tests.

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
