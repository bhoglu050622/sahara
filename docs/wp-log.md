# Sahara work package log

## v2-P3.2 · Barge-in, latency, Gemini summary, compose, gateway fallback · Thu 10 Dec 2026 ~19:52 IST

- Partial STOP spotter (`stop-spotter` + `BargeInController`) cuts browser TTS; gateway shares spotter; `voice_to_voice_ms` → `data/latency.jsonl` + `/api/metrics/latency` + `npm run latency:report`; `/demo?debug=1` shows p50/p90 on `latency-debug-stats`.
- `llmProvider()` prefers Gemini (`GEMINI_MODEL`, 2.5 s timeout, template on 429/503/timeout); `scripts/make-audio-fixtures.mjs` + e2e `gateway-fallback` / `voice-sarvam` (skip without fixtures/gateway). Compose docs: `STT=sarvam` when key present.
- Tests: `barge-in`, `latency-stats`, `gemini-summary`, gateway connect timeout; gate **468** vitest + probes green; `npm run build` green.
- Open: Vobiz/Azure/Exotel/WhatsApp **needs key**; reviewer must run `make-audio-fixtures.mjs` for Sarvam WAV e2e.

## v2-P1b.2 · Reviewer imagery/motion + locale defaults · Thu 10 Dec 2026 ~17:50 IST

- Mobile hero crop (`object-[center_22%]`), landing bands on mobile (family-update, Punjabi/Gurmukhi band, exercise snap row, keypad-9 Ken Burns); call spoken-line single script + practice drawer `?debug=1`; route defaults via `default-ui-locale.ts` (marketing/family en-IN, elder/call hi); family dashboard en/hi-Latn escalation, consent, transcript `bola`.
- Tests: `tests/default-ui-locale.test.ts`, `escalation-display-i18n`; e2e mobile height 4800, one-language-ui demo reset on `/family`, `media-public` kept; transcript bubble via labels use `viaCaption`.
- Gate 444 vitest + safety probes; build green; Playwright 85/85 (`CI=1`). Evidence: `docs/plan-v2/evidence/p1b-r2.txt`.
- Open: Vobiz/Azure/Exotel/WhatsApp **needs key**; `south-indian`/courtyard assets still placeholders on some desktop bands.

## v2-P1.6 · English and Hinglish one language per screen · Thu 10 Dec 2026 ~17:10 IST

- Dropped legacy `*Sub` bilingual keys (357×14 parity); `scripts/p16-i18n-migrate.mjs`; en-IN / hi-Latn / pa real copy; components use single `t()` + `isLatinMarketingUi` (landing, safety, wordmark Latin, dashboard/transcript/persona dates).
- Tests: `tests/i18n-hindi-copy.test.ts` + baseline JSON; `e2e/one-language-ui.spec.ts` (en-IN + hi-Latn, 5 routes).
- Gate 440 vitest + i18n parity; build green; Playwright 83/83. Evidence: `docs/plan-v2/evidence/p1-6.txt`.
- Open: Vobiz/Azure/Exotel/WhatsApp **needs key**; Phase 5 drives regional Hindi-copy baseline counts to 0; fuller hi-Latn romanised dashboard strings follow-up.

## v2-P1b · Imagery and motion · Thu 10 Dec 2026 ~16:50 IST

- `public/media` wired via `src/lib/media.ts` + `HeroMedia`, landing bands, motion tokens/reveals in `globals.css`; call voice line + synchronous `dataset.safety=stop`; `e2e/motion.spec.ts`.
- Tests: gate 428 vitest, build green, Playwright 73/73; evidence `docs/plan-v2/evidence/p1b.txt`.
- Open: `south-indian` / courtyard assets **needs key** (Ken Burns placeholders on desktop bands); phone-ring/courtyard-loop video slots deferred.

## v2-P2.2 · Calendar, elder home, data-screen states · Thu 10 Dec 2026 ~16:01 IST

- Calendar: `rollingCalendarWindow` + legend from `stats.ts`; family grid = last 14 days + today (no future months).
- Elder home: primary `elder.exerciseNow`, today block, SOS/112; family code on `/elder/profile` (`elder.shareWithFamily`); elder typography/tap tokens.
- `?state=loading|empty|error` on five data routes via `DataScreenShell`; `e2e/states.spec.ts` 15/15; gate 417 tests, build green, Playwright states + no-dev-text 34/34.
- Open: Vobiz/Azure/Exotel/WhatsApp **needs key**.

## v2-P2.1 · Stats module, 14-day seed, history cards, transcript script · Thu 10 Dec 2026 ~15:55 IST

- `src/lib/stats.ts`: single source for 7d done/safe, streaks, pain pair, stops/missed, week strip, day status, transcript display helper, `statsFingerprint` / `demoElderStatsSnapshot`.
- `seed.ts`: 14 IST-relative demo days (pain arc, missed, बाद में, chakkar ack T+2, chest stop, keypad reps, family voice note); system silence → `call.noResponse` i18n key.
- `/elder/history`: collapsed summary + `aria-expanded` full transcript; Latin toggle; fixed clipped footer bar. Elder week strip + streak use stats safe-days.
- Tests: `stats.property.test.ts` (200 fast-check runs), `demo-seed-stats.test.ts`, sandbox demo-reset fingerprint; gate 410 tests green, build green.
- Open: Vobiz/Azure/Exotel/WhatsApp **needs key**.

## v2-P1.5 · Reviewer fixes round 2 (screenshots 1440/390) · Thu 10 Dec 2026 ~15:45 IST

- Landing mobile: compact vertical call timeline + 2-col safety flow (STOP visible); no empty sections e2e; hi ledger/safety labels; single Play icon on सुनिए; demo Punjabi card in Hindi UI copy.
- Dates: `formatDateTimeIST` / consent chip / safety eval table / WhatsApp bubbles use UI locale + Asia/Kolkata (सुबह/दोपहर/शाम); removed visible `v1`; `findEnglishCalendarLeaks` in one-language e2e.
- Tests: `dates-locale`, `latin-runs`, `e2e/no-empty-sections.spec.ts`; gate + build + Playwright 49/49. Evidence: `docs/plan-v2/evidence/p1-r3.txt`.
- Open: Vobiz/Azure/Exotel/WhatsApp **needs key**.

## v2-P1.4 · Reviewer fixes Phase 1 (screenshots 1440/390) · Thu 10 Dec 2026 ~15:17 IST

- One locale per screen: landing/demo/safety copy, `SpokenLine` scriptOnly, duplicate mobile disclaimer removed; hi.json truth pass; `persona-display` for demo names/places/times on elder/family/profile/call headers.
- Language switcher: `uiStatusTagKey` → hi/pa/en-IN **लाइव**, others **बीटा** (plain); demo scenario i18n; mic-test perm/device summary; banned STT/TTS/गेट/क्रेडिट in e2e.
- Tests: `language-switcher`, `persona-display`, `latin-runs`, one-language e2e; `npm run gate` green; `npm run build` green; Playwright 47/47. Evidence: `docs/plan-v2/evidence/p1-r2.txt`.
- Open: Vobiz/Azure/Exotel/WhatsApp **needs key**; transcript spoken lines Phase 2.

## v2-P1.3 · Truth pass tasks 7–12 · Thu 10 Dec 2026 ~14:56 IST

- Tasks 7–12: demo hydration/pageerror sweep; family alert title + localized escalation ladder; call STOP from call locale + Punjabi e2e; profile locales from registry; mic-test i18n/chrome; landing one-language + mobile height.
- Unit: `alert-display`, `escalation-display-i18n`, `call-locale-profile`; e2e fixes in `no-dev-text` (debug exemption), `call-hero-locales` (accept call before PTT).
- `npm run gate` green; `npm run build` green; vitest 391/391; Playwright e2e 39/39. Evidence: `docs/plan-v2/evidence/p1-green.txt`.
- Open: Vobiz/Azure/Exotel/WhatsApp still mock (**needs key** for live).

## WP 12-p1-dev-text-chrome · lint gate fix · Thu 10 Dec 2026 ~14:15 IST

- `eslint.config.mjs`: ignore Playwright HTML report dirs (`e2e-report`, `playwright-report`, `test-results`, `e2e-artifacts`) so trace-viewer bundles are not linted as app source.
- Root cause: prior e2e run left `e2e-report/` on disk; flat `eslint` scanned minified JS → 133 `react-hooks` errors.
- `npm run gate` green (385 unit tests); `npm run build` green.
- No product copy changes; P1 dev-text chrome work unchanged.
- Open: none for this fix.

## v2-P1.1 · Banned-string e2e (TDD red) · Thu 10 Dec 2026 ~13:50 IST

- Added `e2e/no-dev-text.spec.ts`: 21 routes × anonymous/elder/family banned visible-text scan, `?debug=1` exemption test, runtime error sweep, header language control, `/safety` public, mobile landing height ≤4000px.
- Playwright red evidence: `docs/plan-v2/evidence/p1-red.txt` (10 failed / 1 passed on port 44321).
- `npm run gate` green (381 unit tests); `npm run build` green. E2e not in vitest gate.
- Open: task P1.2+ to fix copy/chrome until `no-dev-text` spec is green.

## R5 leftovers · Thu 10 Dec 2026 ~13:10 IST

- Removed committed `.playwright-mcp/` (git rm --cached + `.gitignore`); landing hero uses `publicPhotoExists` + `manifest.json` (no 404 for missing `hero-chair.jpg`); `public/photos/README.md` + `CREDITS.md`.
- STOP overlay: `ui.stop.*` in all 14 prompt packs; `SafetyStop` buttons/quote label from call locale; dashboard demo reset → `POST /api/demo/reset` (session + demo users only); `authz` tests for 403/404/200.
- `ur`/`as` UI catalogs translated (≤5% hi-identical); `GEMINI_SAFETY_TIMEOUT_MS` in env + llm-net + `.env.example`; gate + build green.
- Open: none for R5.

## WP-21 · Rehearsal + demo assets · Thu 10 Dec 2026 ~12:35 IST

- L3 on `/demo`: `ReplayPlayer` + simulated `public/demo/replay-call.{json,mp3}` from `npm run replay:export` (call-sim `chest-pain` persona); banner **सिम्युलेटेड रीप्ले · Simulated replay**; `docs/demo-runbook.md` + consent slot notes in `public/demo/CONSENTED-RECORDING.md`.
- Tests: `tests/demo-replay.test.ts` (manifest + sync index); hydration family-link timeout 15s under parallel vitest.
- Gate + build green (371 unit tests). Time ~12:35 IST.
- Open: **needs consented real recording** (Aman + family); rehearsals table in runbook for Aman only; replay MP3 is silence placeholder until real audio.

## R2 frontend fidelity · Thu 10 Dec 2026 ~03:40 IST

- Landing: fixed duplicate Hindi hero body (`hi.json` `landing.bodySecondary` → English); `PhotoSlot` chair-plate SVG + top-left dashed label; hero call card uses animated `ExercisePlate` (sit-to-stand loop) and Eczar `/5` counter.
- Call UI: dark surface top row (कॉल चालू + timer + laal मदद · 112), exercise plate pose loop + `RepCounter`, ledger `Transcript` variant with pain pips; `SafetyStop` on `laal-600`; ringing copy uses honest today/next (no “rings your phone”).
- App chrome: elder/family headers use inline `Wordmark` + paper/sheet tokens; elder home greet window-light aligned per mockup.
- Gate + build green (358 tests). Time ~03:40 IST.
- Open: `phone-stool.jpg` slot still minimal placeholder; full call idle pre-call panel still carries some legacy teal styling inside device frame.
## R4 offline recall · Thu 10 Dec 2026 ~12:32 IST

- Independent probe fixture `tests/fixtures/safety-probe-dev2.json` (14 locales × 30 pos + 30 neg, colloquial STT style); generator `scripts/generate-safety-probe-dev2.mts`.
- Lexicon/concept layer: inflection-tolerant stems (stroke face/slur/numb, breath distress, dizzy spin, sharp pain), stop phrases, negation (`strokeAffirmativeContext`, inability vs denial, TV-band benign), concept rules for as/or/ta/te/ml/mr patterns; `matchesStopPhrase` TV/khabar exempt.
- `scripts/safety-probe-report.mts` + `tests/safety-probe.test.ts`: dev + dev2 thresholds (dev2 ≥92% overall, ≥85%/locale recall; ≤5% false-stop overall).
- Offline probe (`detect` ‖ `detectStopUtterance`): **dev** recall **0.906→0.995**, false-stop any **0.037→0.030**; **dev2** recall **1.000**, false-stop any **0.026** (negated-chest hard FP 0).
- Gate green (359 tests). No network; keypad 9 untouched.

## R3 · Multilingual placeholders · Thu 10 Dec 2026 ~03:35 IST

- `content/<locale>/terms.json` (14 locales): greetings, salutations, body parts, exercises, ordinals, counts 1–20, intents, time phrases; engine fills `{*Deva}` from call locale via `terms.ts` + placeholder wiring in `engine.ts`.
- Locale intents (`intents.ts` + terms), TTS `speak` per `speechLocale`, STOP/halt copy + gather chip from call locale; `check-content.mts` after-fill script purity (pa/bn/ta/ur); `tests/multilingual-r3.test.ts` (pa full call + chest stop, i18n ≤5% hi-identical).
- Punjabi/bn/ur consent lines native-script; regional prompts/i18n patches (pa/bn/ta/ur strongest; te/gu/kn/ml/or/as still share some hi lines).
- Gate + build green (358 tests). Time ~03:35 IST.
- Open: finish non-Hindi prompt parity for te/gu/kn/ml/or/as; ur i18n still partly romanised hacks; safety probe recall 0.906 (threshold 0.9) borderline.

## WP-22 · Go-live local readiness (no deploy) · Thu 10 Dec 2026 ~12:40 IST

- Added `scripts/go-live-check.mts` + `src/lib/go-live/checks.ts` (env names only, boot guard, security headers, health, forged cookie, OTP rate limit, mock providers); tightened `preflight.mts` live secret/admin/phones checks; `docs/GO-LIVE.md` + `docs/go-live-runbook.md`; `npm run go-live-check`.
- Tests: `tests/go-live-check.test.ts` (+5); gate + build green (376 unit).
- Time IST ~12:40.
- Open: **needs key** Vobiz, Azure, Exotel, Meta WhatsApp on hosts; actual Vercel/Railway deploy blocked until Aman's GO (D1–D3).

## WP-20 · Compose gate, e2e, preflight · Thu 10 Dec 2026 ~03:05 IST

- `docker-compose.yml`: `gateway` (fake/stub, healthcheck) + web `GATEWAY_INTERNAL_URL`, demo defaults for admin/stream secrets; `/api/health` probes gateway; `scripts/compose-smoke.sh`, `scripts/preflight.mts` (rung + RED on live gaps), `scripts/gate-full.sh`; Playwright `e2e/*` (auth, hero locales, judge probe + family ack, offline L2, axe + 6×14 screenshots).
- Tests: `tests/preflight.test.ts`, `tests/gateway-probe.test.ts`; devDeps `@playwright/test`, `@axe-core/playwright`; `npm run e2e`, `preflight`, `gate:full`.
- Gate + build green; e2e 26 passed chromium. Time ~03:05 IST.
- Open: compose smoke skipped here (Docker daemon down); **needs key** Vobiz/WhatsApp/Railway WSS for L0/L1 preflight green on stage.

## WP-19 · /safety page + claim ledger · Thu 10 Dec 2026 ~02:49 IST

- Public `/safety` trust page: hanging-rule sections (Tier 1/2, STOP×3, escalation ladder, words-only limits), eval table + verbatim misses from `public/safety-eval.json`, data practices, emergency numbers, Live/Beta/Next; `docs/claim-ledger.md` for deck-vs-code.
- Tests: `tests/safety-page.test.ts`, `tests/claim-ledger.test.ts`; i18n `safety.*` × 14 locales (253 keys).
- Gate + build green (341 unit tests).
- Time ~02:49 IST.
- Open: emergency helpline copy marked [verify]; Punjabi live row still gate-dependent.

## WP-18 · Judge Mode + browser via gateway (L1) · Thu 10 Dec 2026 ~02:44 IST

- `/demo` Judge desk: rung chip (`/api/health?deep=1`), four scenario cards (L1 gateway / L2 local), offline safety probe (14 locales); `gateway-client` WSS + 16 kHz AudioWorklet mic, L2 fallback message on disconnect; gateway `/browser` uses `BrowserCarrierSession` + mirror events; `POST /api/demo/gateway-stream` signed WSS URLs.
- Tests: `tests/judge-mode.test.ts`, `tests/health-deep.test.ts` (337 vitest total); gate + build green.
- Time ~02:44 IST.
- Open: L1 golden with live Sarvam still needs local gateway + `GATEWAY_PUBLIC_WSS_URL` on stage; monitor SSE unchanged. **needs key** Railway/tunnel deploy for venue WSS.
- Punjabi persona stub added in `tools/call-sim/personas.ts` for offline gateway sim.

## WP-16 · Exotel keypad IVR fallback (NO-GO) · Thu 10 Dec 2026 ~03:45 IST

- Keypad-only IVR: `src/lib/server/exotel-ivr.ts` (clip flow, DTMF 2/9 → `POST /api/internal/alerts`, `telecomSteps` staging), `POST /api/webhooks/exotel`, fake `placeExotelIvrOutboundCall`; L0 chip `prototype.chip.keypad` when `SAHARA_VOBIZ_FINALE_GO` ≠ go; `providers` uses `exotel_ivr` in live NO-GO.
- Tests: `tests/exotel-ivr.test.ts`, `tests/exotel-webhook.test.ts`, `tests/exotel-place-call.test.ts`; `docs/real-call-runbook.md` NO-GO section; uses existing `public/clips/hi/*.mp3`.
- Gate + build green (368 unit tests). Time ~03:45 IST.
- Open: real trial call needs Exotel applet + whitelisted numbers **[verify]**; skipped entirely when WP-15 GO (`SAHARA_VOBIZ_FINALE_GO=go`).
- **needs key:** `EXOTEL_SID`, `EXOTEL_API_KEY`, `EXOTEL_API_TOKEN`, `EXOTEL_CALLER_ID`, `EXOTEL_APP_ID` (no PSTN in CI).

## WP-15 · Vobiz real call (L0) · Thu 10 Dec 2026 ~02:45 IST

- Vobiz L0: `services/voice-gateway` `/vobiz` WSS leg (`VobizCarrierSession`, μ-law `playAudio`/`clearAudio`/`stop`), signed stream URLs, turn-gap + stop latency logs; `POST /api/webhooks/vobiz` + `/answer` (V3 signature); `placeVobizOutboundCall` + allow-list on web and gateway; call-attempt states + 5 min no-answer retries; `docs/real-call-runbook.md`.
- Tests: `tests/vobiz-carrier.test.ts`, `tests/vobiz-place-call.test.ts`, `tests/vobiz-webhook.test.ts` (mock fetch / no PSTN).
- Gate + build green (see run below). Time ~02:45 IST.
- Open: three real calls + Fri GO/NO-GO still manual with tunnel + keys. **needs key** `VOBIZ_AUTH_ID`, `VOBIZ_AUTH_TOKEN`, `VOBIZ_FROM_NUMBER`, `GATEWAY_PUBLIC_WSS_URL`, `STREAM_SIGNING_SECRET` (live).
- GO/NO-GO recorded **NO-GO (pending)** in `docs/test-log.md` until Aman runs L0 on allow-list.

## WP-13 · Voice gateway core + call-sim · Thu 10 Dec 2026 ~02:27 IST

- `services/voice-gateway`: Node 22 WSS (`/fake`, `/browser`, `/health`), shared `engine.step` runner, stub STT, fake/browser carriers, HMAC stream URLs (`STREAM_SIGNING_SECRET`), Upstash/in-memory `call:{sid}` turns; `POST/GET /api/internal/sessions` (admin) for elder context + idempotent phone sessions; `tools/call-sim` + `npm run callsim`.
- Tests: `services/voice-gateway/test/runner-hi.test.ts` (3), `tests/voice-gateway-internal.test.ts` (2); acceptance — hi golden, ruko clear ≤300 ms sim clock, hang-up `incomplete`, local call screen still offline.
- Gate + build green (307 unit tests). Time ~02:27 IST.
- Open: Sarvam/Azure live STT + browser gateway WSS wire-up on call screen (WP-18); Vobiz carrier adapter (WP-15). **needs key** `SAHARA_GATEWAY_WS_URL`, `STREAM_SIGNING_SECRET` (live HMAC), Railway deploy.
- Added session status `incomplete` for dropped PSTN calls.

## WP-12 · Call screen + elder surfaces · Thu 10 Dec 2026 ~02:22 IST

- Call device restyle: consent/gate plates, `ExercisePlate` + `RepCounter`, `SpokenLine`, always-on `CallKeypad` (1/2/3/9/0), `SafetyStop` overlay (0 ms), judge rail (n-best, intent, latency); `CallScreen` `mode` local|gateway|monitor + `gateway-client.ts` mock transport (**needs key** `NEXT_PUBLIC_SAHARA_GATEWAY_WS_URL` / monitor SSE for WP-18).
- Elder `/elder` sheet (no phone on today tile, week boxes, SOS copy) and `/elder/sos` via `SafetyStop` variant.
- Tests: `tests/call-screen.test.ts` (4) — golden hi L2, STOP ≤16 ms check, red-flag overlay, offline local transport.
- Gate + build green (300 unit tests). Time ~02:22 IST.
- Open: Playwright golden call + visual shots vs `design/call*.png` still manual; gateway/monitor use mocks until voice-gateway WSS/SSE ships.

## WP-11 · Family dashboard 3×3 + timeline · Thu 10 Dec 2026 ~02:18 IST

- `threeByThree()` safe-morning metric (7-day window, target 3); `FiguresRow` + `ThreeByThreeTile` + `AlertTimeline`; alert/session copy via `code`/`params` + `renderAlertMessage`/`renderSummaryMessage` per `msgLocale`; seed urgent alerts get demo ladder + `ackedAt`.
- Tests: `tests/stats.test.ts` (7); `tests/sandbox.test.ts` updated for north-star stats.
- Gate + build green (296 unit tests). Time ~02:18 IST.
- Open: `msgLocale` on `User` is optional (defaults `uiLocale`); dedicated family message-language picker is Tier B; TodayLine + full DESIGN-PLAN restyle still WP-10/12.
- Mobile 390px: layout checked against `docs/design/design/shots/family-dashboard_mobile.png` (2×2 figures grid).

## WP-08 · Escalation ladder · Thu 10 Dec 2026 ~02:13 IST

- Tier-1 ladder `open → notified → acked|exhausted` with T+0/2/5/10 steps, dedupe `elderId:category:date`, Upstash `q:escalate` + in-memory demo queue; ack via `/api/alerts/[id]/ack`, PATCH alert, WhatsApp quick reply; family dashboard timeline (`data-testid="escalation-timeline"`); internal `POST/PATCH /api/internal/alerts`; gateway poller stub `services/voice-gateway/src/escalation-worker.ts`.
- Tests: `tests/escalation.test.ts` (5) — fake clock ladder, dedupe, IST timeline, no dial-112 guard.
- Gate + build green (289 unit tests). Time ~02:13 IST.
- Open: real Vobiz family/elder outbound needs keys + WP-13 carrier adapter (mock wire logs today); clinician step skipped when `clinicianWhatsapp` unset.
- needs key: `VOBIZ_AUTH_ID`, `VOBIZ_AUTH_TOKEN`, `VOBIZ_FROM_NUMBER` for L0 voice (escalation uses mock until then).

## WP-17 · WhatsApp Meta test number · Thu 10 Dec 2026 ~02:06 IST

- Meta adapter: `hello_world` + free-form sends (`templates.ts`), live allow-list gate, `providerMessageId` / delivery stages; webhook `GET` verify + signed `POST` with idempotency and quick-reply → alert ack; inbox failure banner + bubbles use real `deliveryStage` from webhooks.
- Tests: `tests/whatsapp.test.ts` (7) — signature 401, ack fixture, idempotency, status mapping, allow-list send failure.
- Gate + build green (280 unit tests). Time ~02:06 IST.
- Open: Meta keys not in local env — mock path only until `META_WHATSAPP_*` + `META_APP_SECRET` + `META_VERIFY_TOKEN`; custom templates need approval (`META_WHATSAPP_TEMPLATES_APPROVED=1`); real round-trip on Aman's phone is live-only after keys.
- needs key: `META_WHATSAPP_TOKEN`, `META_WHATSAPP_PHONE_NUMBER_ID`, `META_APP_SECRET`, `META_VERIFY_TOKEN` (see `whatsapp/templates/README.md`).

## WP-07 · Consent ledger · Thu 10 Dec 2026 ~02:03 IST

- Elder-first consent ledger (`ConsentRecord` on store, migrate `consents[]`); first-call `consent_ledger` flow + disclosure every call; grant/decline/revoke (0 / “ab phone mat karna”, `mat batana` routine opt-out); `schedulerTick` gates outbound calls; `/api/elder/consent`, session POST persists ledger; family `data-testid="consent-chip"` + call `consent-ledger-step`.
- Content: `disclosure.short` + consent v1 prompts in all 14 packs; master entries; hi / hi-Latn / en-IN `reviewed` (pa pack still `draft` until Gurmukhi spoken pass).
- Tests: `tests/consent.test.ts` (6). Gate + build green (273 unit tests).
- Open: Punjabi hero locale needs Gurmukhi `spoken` pass before `STATUS.json` → `reviewed`; production scheduler wire-up stays with voice-gateway WP.
- needs key: none.
## R1b safety precision · Thu 10 Dec 2026 ~02:52 IST

- Morpheme fallback now requires category symptom anchors (`morphemeAnchored`); clause-scoped negation (`symptomClauseDenied`), distress inability vs denial (`utteranceHasDistressInability`, weight-bearing + breath-activity + suffix `లేదు`/… patterns), fall benign/third-person guards, subsiding/mild-limb pain handling; expanded `boost-terms` / `stop-phrases`.
- Probe dev (`safety-probe-report.mts` reports hard vs confirm false-stops): recall **0.934 → 0.906** (hard+confirm), false-stop **any 0.061 → 0.037**, false-stop **hard 0.029 → 0.018**; critical hard recall **0.829**; **0** hard false-stops on negated chest; per-locale false-stop ≤10% (incl. ta **0.10**, ml **0.10**, mr **0.10**).
- Gate probe thresholds: overall recall ≥90%, critical hard ≥80%, false-stop any ≤5% / locale ≤10%. Circular `redflag-eval.csv` / `safety-eval.json` regenerate and pass (fixes `pair par bojh nahi`, Telugu `ఊపిరి ఆడటం లేదు` as inability-not-denial). `npm run gate` green; keypad **9** untouched.

## R1 safety recall · Thu 10 Dec 2026 ~02:15 IST

- Replaced exact-phrase-only matching with concept co-occurrence (token + char windows), locale negation, expanded STOP phrases, `boost-terms`, and discriminative morpheme signals; `scripts/safety-probe-report.mts` + `tests/safety-probe.test.ts` in gate.
- Raise-only `safety/llm-net.ts` (Gemini REST, 1.5s timeout, demo-safe); live hook `src/lib/server/voice-safety.ts` for gateway STT path.
- Independent probe dev: recall **0.202 → 0.939**, false-stop **0.007 → 0.036**; circular `redflag-eval.csv` still passes; keypad **9** unchanged.
- Morpheme signal file is symptom-token discrimination (not full utterances); ambiguous negation → `needsConfirm` (e.g. `chakkar nahi hai` test kept).

## WP-06 · Readiness gate + elder limits · Thu 10 Dec 2026 ~01:56 IST

- Daily `gate_q1` / `gate_q2` (and Monday `gate_fall`) before pain check; yes → skip or tier-1 stop; unsure → one retry then yes; keypad 1/2; `ElderLimits` on elder + exercise `requires`/`contraindications` filtering; family schedule UI + limits change events on `PUT /api/elder`.
- Prompt ids added to all 14 packs (`question.gate_*`, `response.gate_skip_rest`, `response.limit_omitted`); `src/lib/conversation/limits.ts` helper.
- Tests: `tests/readiness.test.ts`; engine/demo/seed scripts updated for gate clears; seeded sessions use fixed `sessionDate` for deterministic replay.
- Gate + build green (266 unit tests). Time ~01:56 IST.
- Open: standing-move chair confirmation (PLAN §5.5) not in this WP; dashboard “clinician sign-off pending” chip deferred; weekly fall only on live `sessionDate` (seed uses Thursday).
- needs key: none.

## WP-10 · Design tokens, chrome, landing · Thu 10 Dec 2026 ~01:50 IST

- Paper/ink/neem/laal/dhoop/pen tokens + Eczar/Atkinson/Mukta fonts in `globals.css` and `fonts.ts`; `Wordmark`, `SpokenLine`, `VoiceClipButton`; landing §5.0–5.2/5.4/5.6/5.7; `PrototypeStrip` with rung chip from `/api/health`; ~120 `landing.*` / `honest.*` catalog keys (14 locales).
- Tests: `tests/demo-rung.test.ts`, `tests/landing-voice.test.ts`; `scripts/check-banned-phrases.mts` added to gate; honesty copy fixes on call ringing + setup form.
- Gate + build green (258 unit tests). `check-banned-phrases.mts` walks `src/` in Node (no `rg` on PATH). Time ~01:51 IST.
- Open: landing §5.3 exercises + §5.5 family blocks deferred (WP cut line); visual diff vs `design/shots/landing_*` for Aman; real `hero-chair.jpg` still illustrative slot; Lighthouse a11y not automated in gate.
- needs key: none for this WP (Vobiz/Exotel/WhatsApp unchanged behind mocks).

## WP-09 · UI i18n, per-script fonts, RTL · Thu 10 Dec 2026 ~01:43 IST

- `UiLocale` widened to 14 modes (aligned with content `LOCALES`); `t()` fallback `locale → hi → en-IN`; legacy cookie `en` → `en-IN`; `<html lang dir>`, Noto per-script via `next/font` + `:lang()` / body font classes; Urdu `dir=rtl` with non-mirrored chrome icons.
- JSON catalogs `src/lib/i18n/messages/*.json` (83 keys × 14); language picker native names + Live/Beta tags from `content/*/STATUS.json`; `scripts/check-i18n.mts` in gate; extended `tests/i18n.test.ts`.
- Gate + build green (254 unit tests). Time ~01:43 IST.
- Open: most non-hero UI strings are still hi-derived drafts (run Gemini + native review before claiming translated); inline `pick()` remains in session/dashboard components (chrome uses catalogs); Playwright 390px × 14 locale screenshot matrix not run in CI (needs key).
- Open: Eczar display face from DESIGN-PLAN not wired yet (Mukta/Inter/Noto only).

## WP-05 · Safety engine v2 + eval set · Thu 10 Dec 2026 ~01:38 IST

- Multilingual two-tier `safety/detect` (14 CSV lexicons + bundled `lexicon-data.ts`), locale `normalizeText`, STOP spotter (weak `bas` mid-utterance → classifier), confirm-on-ambiguous-negation; engine runs safety before dialog, keypad **9** stops everywhere, sharp tier-2 stops during exercise.
- Eval: `tests/fixtures/redflag-eval.csv` (492 rows), `scripts/redflag-report.mts` → `public/safety-eval.json` (gate `--check` thresholds), `scripts/seed-safety-lexicons.mts` / `generate-redflag-eval.mts`.
- Tests: `tests/safety.test.ts`, `tests/engine.property.test.ts` (fast-check); engine/intents cases for BP false negatives and chest stop.
- Gate + build green (252 unit tests). Time ~01:38 IST.
- Open: native review still required on draft lexicon strings (PLAN §5.2); LLM raise-only hook and Saaras English net are not wired yet.

## WP-04 · Locale content packs (14 modes) · Thu 10 Dec 2026 ~01:29 IST

- Added `Locale` type, `content/<locale>/prompts.json` + `STATUS.json` (14 packs), `content/en/master.json` (43 prompt ids), bundled loader `src/lib/content/*`, engine `t(locale, id)` for all spoken lines, `scripts/check-content.mts` in gate, simulator call-locale picker with draft-only-on-real-call guard.
- Tests: `tests/content-packs.test.ts` (golden hi opening, parity, pa Latin fixture, draft/simulator); all 231 unit tests green.
- Gate + build green.
- Open: eleven `draft` packs still use hi-derived spoken text in places — run `scripts/translate-packs-gemini.mts` + native review before `voiced`/`live`; exercise copy still in `exercises.ts` (next wave).

## WP-03 · Sandboxes + demo data · Thu 10 Dec 2026 ~01:18 IST

- Rolling golden seed (7-day window: 5 completed, 1 missed, chest red-flag yesterday); showcase elders hi/pa/en with `callLocale`; per-visitor sandbox clones via `sbx` cookie and `SAHARA_REDIS_PREFIX`/`…:sbx:{id}`; `scripts/reseed.mts` for local/live (live needs `--i-have-amans-ok`).
- Tests: `tests/sandbox.test.ts` (isolation, reseed shape, live refusal, 3×3 stats); store slot cache fixes in `api`/`account-hydration` tests; shared-store Redis prefix `sahara:demo`.
- Gate + build green (227 unit tests).
- Open: OTP/ratelimit keys still default `sahara:v1` (separate from store prefix); live reseed POST uses existing `/api/reset` + admin token only when Aman OK (D3).

## WP-02 · Authz, rate limits, security headers · Thu 10 Dec 2026 ~01:13 IST

- Edge HMAC cookie verification in `middleware.ts` / `session-edge.ts`; `withAuth` / `withAdmin` on API routes; elder scope + primary-family phone rules; admin token on reset/events/providers with live reset 404; Upstash `@upstash/ratelimit` + memory fallback; zod bodies in `validation.ts`; CSP/HSTS headers in `next.config.ts`.
- Tests: `tests/authz.test.ts` (route glob contract), `tests/ratelimit.test.ts`, OTP flood in `otp-route.test.ts`; onboarding/shared-store cookies updated.
- Gate + build green (223 unit tests).
- Open: family dashboard “Reset demo” still POSTs `/api/reset` without `SAHARA_ADMIN_TOKEN` (wire server-side token or UI in a later WP); full Upstash RL only when `UPSTASH_REDIS_REST_*` is set (compose uses memory fallback).

## WP-14 · Speech providers + clip render · Fri 11 Dec 2026 ~02:33 IST

- Voice gateway: Sarvam Saaras v4 WebSocket STT (`stt/sarvam.ts`), Azure REST STT fallback, spend guard (`SARVAM_MAX_INR` → Azure → keypad-only), `resolveSttAdapter`, Bulbul v4 Flash + Azure dynamic TTS with hash cache; `content/*/voices.json` + `scripts/render-clips.mts` (Azure or Edge/msedge fallback, `--stub` for CI-sized clips) and `scripts/stt-bakeoff.mts`; stub clips/manifests for 14 locales under `public/clips/`.
- Tests: `tests/stt-adapters.test.ts`, `tests/clips-manifest.test.ts`, bake-off fixtures in `tests/fixtures/stt-bakeoff.json`; G6 ≥90% on hero locales (offline fixture transcripts); gate + build green (319 tests).
- Time IST ~02:33.
- Open: **needs key** `AZURE_SPEECH_KEY` + `AZURE_SPEECH_REGION` for production-quality clip render (currently Edge fallback + stub μ-law); live 8 kHz audio bake-off via `npx tsx scripts/stt-bakeoff.mts --live` (Sarvam REST spend ~₹3.4).

## v2-P1.2 · Dev text, single switcher, mode chip, public /safety · Thu 10 Dec 2026 ~14:10 IST

- `?debug=1` via `src/lib/debug.ts`; product copy + collapsed “How this works” for wire/WhatsApp env detail; demo rung → Live/Browser/Replay chips; telecom rail + judge rail + integrations/WhatsApp surfaces cleaned.
- One `language-switcher` combobox (`data-testid`); `PrototypeModeChip` replaces black sandbox bar; hero caption sr-only; `/safety` in `PUBLIC_PREFIXES`; 297-key i18n; tests `debug.test.ts`, `language-switcher.test.ts`.
- Gate + build green (385 tests); e2e `no-dev-text` 7/11 pass — remaining: `/mic-test` SpeechRecognition (P1.11), mobile landing height (P1.12), optional mic-test on family scan.
- Open: mic-test + landing height owned by later P1 tasks; reseeded store may need reset for alert copy without `(sandbox)`.

## WP-01 · Real OTP + session secret · Thu 10 Dec 2026 ~01:09 IST

- Replaced mock “any 6 digits” OTP with HMAC-stored challenges (5 min TTL, 4-attempt lock, 5 sends/hour per phone/IP), demo-only `123456` for seeded demo phones; login/signup/otp routes async; `getSessionSecret()` + `assertSaharaBootEnv()` + `src/instrumentation.ts` for live boot fail-fast.
- Tests: `tests/auth-otp.test.ts`, `tests/boot-guard.test.ts`; updated `auth.test.ts`, `otp-route.test.ts`, `account-hydration.test.ts`, `shared-store.test.ts`, mock Upstash GET.
- Gate + build green (201 unit tests).
- Open: live OTP delivery uses mock WhatsApp until WP-17 Meta test number is wired (**needs key** for production WhatsApp template).

## v2-P2.3 · Phase 2 reviewer fixes (data + elder UI) · Thu 10 Dec 2026 ~16:25 IST

- Seed: 2 safety stops only (chakkar ack T+2, chest open), keypad day, missed/reschedule, pain trend; Devanagari elder alts; header `formatWeekMornings` 5/7; alert card de-duped; integrations title hi/en.
- Tests: `tests/demo-seed-stats.test.ts`, `e2e/elder-tap-targets.spec.ts`; tap tokens in `globals.css`; elder nav/logout/wordmark min-heights.
- Gate + build + `npx playwright test` (67) green; evidence `docs/plan-v2/evidence/p2-r1.txt`.
- Open: none (**needs key** unchanged for Vobiz/Azure/Exotel/WhatsApp).

## v2-P3.3 · L1 browser call (gateway + Sarvam) · Thu 10 Dec 2026 ~20:30 IST

- Gateway WSS opens once after Accept; `play` queue → `/clips` or `/api/tts` (Bulbul + `audio-cache/`); internal session POST fixed (no `source`); browser `voice_to_voice_ms` → `/api/metrics/latency` (`browser-l1`).
- Tests: gateway/internal payload, Bulbul TTS fallback, transcript script, `e2e/voice-sarvam.spec.ts` (hi) + pa spec; `scripts/pad-audio-fixtures.mjs` lead/tail silence on fake-mic WAVs.
- Gate + build green; `npx playwright test e2e/voice-sarvam.spec.ts` passed against `start:all`.
- Open: Vobiz/Azure/Exotel/WhatsApp still mock (**needs key**).

## v2-P3.1 · One command start, L1 default, Sarvam clips path · Thu 10 Dec 2026 ~19:55 IST

- `scripts/start-all.mjs` + `dev:all` / `start:all` (web :44320, gateway :8080, prefixed logs, shared SIGTERM); gateway loads `.env.local` without logging secrets; `STT=sarvam` when key present.
- `/api/health?deep=1` probes gateway (default `127.0.0.1:8080`) + Sarvam balance; L1 when both ok; elder session auto `gateway` mode; calm “Offline voice” chip on L2 fallback (no error banner).
- `clips:render` prefers Sarvam Bulbul, skip unchanged hashes, spend-guard char log; gateway `/health` includes Sarvam probe.
- Tests: `tests/sarvam-probe.test.ts`, judge deep-health L2 when Sarvam down; gate + build (paste in PR).
- Open: reviewer runs `npm run clips:render` + live Sarvam/STT bake-off locally (**needs key** only for Azure clip fallback if Bulbul skipped).

## WP-00 · Baseline & guardrails · Thu 10 Dec 2026 ~01:02 IST

- Added pre-push hook, `scripts/gate.sh`, `npm run typecheck` / `gate`, `AGENTS.md`, `.env.example` (39 PLAN §3.5 keys), `src/lib/env.ts`, `scripts/check-env-example.mts`, `docs/test-log.md`.
- Tests: `tests/env.test.ts` (+3); baseline 187→190 tests, 19→20 files; gate and build green.
- Open: `redflag-report.mts` and `authz.test.ts` not present yet — gate skips them until later WPs land.