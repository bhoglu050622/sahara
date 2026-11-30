# Sahara — Round 2 Hackathon Execution Plan

**Hackathon:** Scaler × Wispr *Build for Bharat* (Round 2 — Healthcare Access)  
**Deadline:** Monday, 30 Nov 2026, 11:59 PM IST *(exactly one submission allowed — target final submit by 9:00 PM IST for a 3-hour safety buffer)*  
**Plan Created:** Sunday, 29 Nov 2026, 3:45 PM IST (~32 hours remaining)  
**Repo Target:** `https://github.com/bhoglu050622/sahara` *(waiting on user approval to publish)*  
**Live Host Target:** Railway free tier *(optional bonus — waiting on user approval to deploy)*

---

## 1. Gap Check Against Round 2 Requirements

### 1.1 Hard Submission Requirements

| Requirement | Current Status | Evidence / Specifics | Gap to Close |
| --- | --- | --- | --- |
| **Public GitHub repo** (`bhoglu050622/sahara`) | **NOT YET PUBLISHED** | Clean `main` branch at commit `413faca`, verified locally with Docker and plain npm | Needs user approval to create/push public repo `bhoglu050622/sahara` and attach final README links. |
| **One-command `docker compose up`** with no keys / no `.env` | **PASS** | `docker-compose.yml` exposes `3000:3000`, uses optional env passthrough with `:-` defaults, mounts `sahara-data:/data`. Verified on Linux clean clone and user's Mac (`/api/health` → `200 ok`, all 3 providers `mock`). | Re-verify `docker compose down -v && docker compose up --build` from a clean clone after mock-feature additions. |
| **`.env.example`** with documented placeholders | **PASS** | 50 lines covering all 16 optional vars (Twilio Voice/WhatsApp, Exotel, Meta WhatsApp Cloud API, OpenAI, `DATA_DIR`), all commented out by default. | Keep in sync if any new demo/mock toggle env vars are added. |
| **300+ lines of own code** | **PASS (18× over)** | **5,155 lines** of own TS/TSX app code (`src/` excluding `src/components/ui/`) + **334 lines** of Vitest tests = **5,489 lines** (excluding 439 lines of shadcn primitives, `package-lock.json`, and docs). | No gap; will grow cleanly with judge-demo features & tests. |
| **`README.md`** | **PASS (needs final links)** | Covers problem, Docker & non-Docker quick start, 3-min demo walkthrough, conversation table, architecture diagram, mocked vs real table, Chrome/Edge speech note, safety scope. | Add: (1) YouTube demo URL, (2) screenshots from `/opt/cursor/artifacts` or repo `docs/`, (3) Judge Demo & Provider Event Log guide, (4) Railway live URL if deployed. |
| **YouTube demo (<= 3:00, public/unlisted)** | **GAP** | Not yet recorded or uploaded. | Record on MacBook Chrome (with real Hindi TTS + mic if available, or clean fallback), keep <= 2:50, upload unlisted/public, verify playback in incognito. |
| **Text-based pitch deck PDF** (4 required topics) | **GAP** | Not yet authored or exported. | Build 10-slide text-selectable PDF covering Problem/Solution, Users/Market Size, Dependencies/Fallbacks, and Launch Plan. Verify text selection + Devanagari glyphs. |
| **Optional live link (Railway free tier)** | **GAP (Approval-Gated)** | `Dockerfile` currently hardcodes `PORT=3000` and `HEALTHCHECK` curls `127.0.0.1:3000`. | **Wait for user approval.** Before deploying, ensure `HEALTHCHECK` respects `${PORT:-3000}` (or pin `PORT=3000` in Railway env) and test cold-start seeding without a persistent volume if on free tier. |

### 1.2 Differentiator Check: Zero-Key Convincing Mocks & Scripted Flows

| Capability | Already Built | What's Missing for Maximum Judge Impact |
| --- | --- | --- |
| Browser phone call + Hindi TTS/STT | Yes (`/call`, Web Speech API `hi-IN`, tap/typed/keypad fallbacks, 8s silence timer, 2-strike keypad mode) | No **auto-playing scripted elder persona**; a judge has to click through 8+ prompts manually to see every branch. |
| WhatsApp family preview | Yes (`/whatsapp`, WhatsApp-styled green/red bubbles, double-blue ticks, date dividers, All/Urgent tabs) | Delivery ticks are static (always blue immediately); no family quick-reply simulation to close the loop on an alert. |
| Provider abstraction | Yes (`src/lib/server/providers.ts` supports Twilio, Exotel, Meta, OpenAI, with "Demo mode: key not set" header popover) | **No visible Provider Event Log / Wire Inspector.** Judges can't *see* the exact Twilio TwiML, Exotel ExoML, Meta Cloud API JSON, or OpenAI prompt payload that would be dispatched in production. |
| IVR / Telecom timeline | Partial (transcript shows `spoken`/`tapped`/`typed`/`keypad` chips) | No telecom/IVR state timeline showing webhook hops (`POST /Calls.json` → `<Gather input="speech dtmf">` → ASR confidence → intent match → WhatsApp webhook). |
| Seeded demo data | Yes (15 sessions over 14 days for Taya ji via `runScript()`, plus Dashboard "Reset demo") | No **one-click Judge Demo launcher** on Home/Call to pick a scenario (Happy Path, High Pain Gentle, Red-Flag Stop, Keypad Fallback) and watch it run end-to-end. |

---

## 2. Prioritized Mock & Scripted-Response Features

Ranked by **Judge Impact ÷ Implementation Effort**. Build P0 and P1 first; P2 only if ahead of schedule; skip P3 if time gets tight.

### P0 — Provider Event Log ("Under the Hood" Wire Inspector)
- **Impact:** Very High | **Effort:** Medium (~60–90 min)
- **Why:** Directly proves Sahara isn't just a frontend mock — judges see the exact HTTP method, endpoint URL, headers (redacted auth), and real Twilio TwiML / Exotel ExoML / Meta WhatsApp Cloud API / OpenAI JSON payloads generated for every call and message, right inside the UI.
- **Scope:**
  - Add `ProviderEvent` records to `StoreData` (`src/lib/types.ts`, `src/lib/server/store.ts`) + `GET /api/events` (and include in `/api/state`).
  - Refactor `src/lib/server/providers.ts` so payload builders (`buildTwilioCallPayload`, `buildExotelCallPayload`, `buildTwilioWhatsAppPayload`, `buildMetaWhatsAppPayload`, `buildOpenAIPolishPayload`) are pure functions used by **both** live calls and mock mode.
  - In mock mode, log the exact outbound request + realistic synthetic provider response (`201 Created`, fake `SM...`/`CA...` SID, simulated latency in ms, and `"mode": "mock"`).
  - Add a collapsible **"Provider Event Log · एपीआई लॉग"** drawer/tab (accessible from the Demo Mode badge, `/whatsapp`, and `/call` result screen) with provider filter (Telephony / WhatsApp / LLM), pretty-printed JSON/TwiML, and a "Copy payload" button.
- **Acceptance Criteria:**
  1. Starting a call records a `telephony` event showing the exact Twilio `POST .../Calls.json` form payload (with Hindi `<Say>`/`<Gather>` TwiML) and an alternative Exotel tab/preview, without making any network call.
  2. Completing a call or triggering a red flag records `whatsapp` event(s) showing the exact Meta Cloud API JSON (and Twilio form body) plus an `llm` event showing the prompt & deterministic template fallback.
  3. Events persist across page reloads in `/data/sahara.json` and reset cleanly via **Dashboard → Reset demo**.
  4. Real keys still use the exact same payload builders (zero drift between mock and live).

### P1 — One-Click "Judge Demo" Autoplay Personas (Scripted Elder Simulator)
- **Impact:** Very High | **Effort:** Medium (~60–90 min)
- **Why:** Judges often spend <2 minutes testing a repo. A "Judge Demo" bar on `/call` (and quick-launch buttons on `/`) lets them click one scenario and watch Sahara run a complete, realistic call hands-free — or take over at any turn.
- **Four built-in scenarios:**
  1. **Happy Path (Taya ji · Knee Pain):** `haan ji` → `thoda` → 4 exercises (`theek hai` / `haan`) → `kam` → `haan` → Completed + WhatsApp summary + Dashboard update.
  2. **Red-Flag Stop (Taya ji · Safety):** `haan ji` → `kam` → Exercise 1 → `chakkar aa raha hai` → Immediate `"Ruk jaiye, baith jaiye"` + Urgent WhatsApp Alert + Red Dashboard Alert.
  3. **High-Pain Adaptive Routine:** `haan ji` → `aaj bahut dard hai` → Switches automatically to gentle breathing & stretching routine → Completed with family note.
  4. **Keypad Fallback + Silence:** Unclear speech ×2 (`hmm`, `kya bola`) → Auto-switches to DTMF keypad (`1`, `2`, `1`…) → optional silence demo (`aap wahan hain?`).
- **Scope:**
  - Add `src/lib/conversation/demo-scenarios.ts` defining scripted turns (with optional simulated ASR confidence scores, e.g. `0.94`, `0.28` for low-confidence demo).
  - In `src/components/call/call-screen.tsx`, add a **"Judge Demo · जज डेमो"** strip on the idle screen (and a Pause / Stop Autoplay / Speed 1×–2× pill during playback) that automatically feeds the next scripted elder turn ~1.2s after Sahara finishes speaking.
  - Clicking any manual reply button or typing immediately cancels autoplay so the judge can take over seamlessly.
- **Acceptance Criteria:**
  1. From `/call`, clicking **Run "Red-Flag Stop" demo** rings, auto-accepts, plays Sahara's lines, auto-replies as the elder, triggers `"Ruk jaiye, baith jaiye"`, saves the session, shows the urgent WhatsApp alert, and logs provider events — all with one click and under 25 seconds.
  2. All 4 scenarios complete end-to-end with zero console errors and update `/whatsapp` and `/dashboard`.
  3. Pressing "Pause" or tapping a manual reply hands control back to the user cleanly.

### P2 — Live IVR & Intent-Match Timeline on the Call Screen
- **Impact:** High | **Effort:** Small (~30–45 min)
- **Why:** Shows *why* Sahara works on a ₹1,000 keypad phone and why it's safe: every turn displays the matched intent (`yes`, `pain:medium`, `red_flag:dizzy`), ASR confidence bar, DTMF digit, and simulated telecom stage (`RINGING → ANSWERED → GATHER(hi-IN) → SAFETY_HALT → HANGUP → WA_DISPATCH`).
- **Scope:**
  - Return structured metadata from `step()` in `src/lib/conversation/engine.ts` (`matchedIntent`, `ivrStage`, `dtmfAllowed`).
  - Render compact inline badges on elder transcript bubbles (e.g., `voice · 94% · intent: pain=medium` or `RED FLAG: dizzy`) and a horizontal 5-step telecom status bar above the transcript.
- **Acceptance Criteria:**
  1. Every elder turn in the live transcript shows the detected intent badge (or `misheard #1` / `keypad fallback` / `RED FLAG`).
  2. The 5-step IVR timeline highlights the active phase in real time and marks `SAFETY HALT` in red on a red-flag stop.
  3. Existing 108 Vitest tests continue to pass untouched (additive fields on `StepResult`).

### P3 — Simulated WhatsApp Delivery Ticks + Family Quick-Reply Loop (Nice-to-Have)
- **Impact:** Medium | **Effort:** Small (~30 min)
- **Why:** Makes `/whatsapp` feel alive in the demo video: newly sent messages animate `sending → sent (✓) → delivered (✓✓) → read (blue ✓✓)` over ~2 seconds, and an urgent alert has a **"Reply: Main abhi call kar raha hoon"** button inside the WhatsApp phone frame that posts a family reply bubble and acknowledges the alert on `/dashboard`.
- **Acceptance Criteria:**
  1. New messages arriving in `/whatsapp` animate from single tick to blue double-tick within 2 seconds.
  2. Clicking the family quick-reply on an urgent alert adds an incoming grey bubble on the left side of the WhatsApp chat and marks the corresponding dashboard alert as `acknowledged: true`.

---

## 3. Testing Plan

### 3.1 Manual Verification Checklist (Run by Hand Before Recording & Submitting)

#### A. Clean-Room Boot & Health
- [ ] Run `docker compose down -v && docker compose up --build` with **no `.env` file present**.
- [ ] Confirm build output runs Vitest (`108+ passed`) and container reaches `(healthy)` status.
- [ ] Open `http://localhost:3000/api/health` → verify `status: "ok"`, `storage.writable: true`, all providers `demo: true`.
- [ ] Open `http://localhost:3000` in **Chrome** → verify warm Sahara home page loads (no default Next.js page), "Demo mode: key not set" badge is visible in header.
- [ ] Click "Demo mode: key not set" badge → verify popover lists Phone calls, WhatsApp, and Summary wording with required env var names.
- [ ] Verify plain npm path still works: `npm ci && npm run build && npm start` (no standalone warning, data in `./data/sahara.json`).

#### B. Family Setup (`/setup`)
- [ ] Load `/setup` → verify pre-seeded Taya ji (Shyam Sundar Prasad, Jamshedpur, knee pain, Hindi, 7:30 AM, Rohit Prasad).
- [ ] Enter invalid phone `12345` → press Save → verify inline bilingual error appears and focus jumps to the field.
- [ ] Change condition to **Hand fracture**, click **Hear it · सुनिए** → confirm Hindi/Hinglish greeting speaks aloud on MacBook Chrome.
- [ ] Fix phone, save, reload page → confirm persistence survives hard refresh.
- [ ] Switch back to **Knee pain** (or hit Dashboard → Reset demo) before recording.

#### C. Core Voice Call Flows (`/call`)
- [ ] **Real Speech (MacBook Chrome):** Turn on Speaker + Mic, click **Start call now** → **Accept**, speak `"Haan ji"` → `"Thoda"` → verify Hindi TTS speaks slowly and `hi-IN` SpeechRecognition captures the reply.
- [ ] **Happy Path (Full Session):** Complete all 4 exercises (`theek hai`), answer pain-after (`kam`), confirm tomorrow (`haan ji`) → verify completion card shows `4/4`, `Some → Low`, and exact Hinglish WhatsApp summary.
- [ ] **High-Pain Adaptive Routine:** Answer `"bahut"` to opening pain check → verify Sahara says *"halki saans aur stretching"* and runs Deep Breathing first.
- [ ] **Red-Flag Stop:** After Exercise 1, say/tap `"Chakkar aa raha hai"` → verify immediate `"Ruk jaiye, baith jaiye. Main ghar walon ko bata rahi hoon."`, red urgent banner, urgent WhatsApp alert + summary, and open urgent alert on Dashboard.
- [ ] **Keypad Fallback:** Type `"hmm"` (Sahara asks simpler *"Maaf kijiye, phir se boliye. Haan ya na?"*) → type `"arey"` → verify keypad opens automatically with `1 Haan` / `2 Na` highlighted → press physical keyboard `1` then `2` to advance.
- [ ] **8s Silence ×2:** Wait 8s (or click **Simulate 8s silence**) → verify `"Taya ji, aap wahan hain?"` → wait/click second silence → verify polite hangup and `No response` status.
- [ ] **"Abhi nahi" Reschedule/Skip:** Reply `"abhi nahi"` at opening → verify `"Aadhe ghante baad call karoon?"` → `"haan"` marks `Rescheduled` (test `"nahi"` marks `Skipped`).
- [ ] **Judge Demo Autoplay (once P1 built):** Run Happy Path & Red-Flag Stop via one-click launcher; verify hands-free completion and manual takeover.

#### D. WhatsApp, Provider Log & Dashboard (`/whatsapp`, `/dashboard`)
- [ ] Open `/whatsapp` → verify latest session summary & urgent alert appear under **Today · आज**; toggle **Urgent · ज़रूरी** filter.
- [ ] Open **Provider Event Log** (once P0 built) → inspect Twilio TwiML, Meta WhatsApp JSON, and OpenAI fallback payloads.
- [ ] Open `/dashboard` → verify today's date tile updated on Calendar, Pain Trend chart reflects today's before/after dot, Last Call Transcript matches, and clicking **"I've called them · बात कर ली"** drops Open Alerts count by 1.
- [ ] Tap a seeded past day on Calendar (e.g., the red stopped day or `×2` rescheduled day) → confirm transcript switches to that day's call.
- [ ] Click **Reset demo** → confirm dialog works and restores fresh 15-session seed.
- [ ] Resize to mobile width (390 px) → verify bottom 5-tab bar works and no text overflows.

### 3.2 Automated Tests to Add

| Test File | What It Verifies | Priority |
| --- | --- | --- |
| `tests/providers.test.ts` | Pure payload builders for Twilio Voice (valid XML TwiML with Hindi `<Say>`/`<Gather>`), Exotel, Twilio WhatsApp, Meta Cloud API JSON, and OpenAI chat payload; confirms `mock` is selected when any single env var is missing; confirms E.164 normalization. | P0 |
| `tests/api.test.ts` | Direct route-handler tests (using a temp `DATA_DIR`) for `GET /api/health`, `PUT /api/elder` (valid + 422 invalid phone), `POST /api/sessions` (completed + red-flag alert + provider event logging), `PATCH /api/alerts/[id]`, `POST /api/reset`. | P1 |
| `tests/demo-scenarios.test.ts` | Runs every built-in Judge Demo scenario through `runScript()` to guarantee each ends in its expected `SessionStatus`, `routine`, `redFlag`, and `keypadUsed` state. | P1 |
| `tests/e2e/smoke.spec.ts` *(optional Playwright script)* | Boots against `http://localhost:3000`, verifies `/api/health`, runs Judge Demo Happy Path + Red-Flag Stop, checks `/whatsapp` and `/dashboard`, asserts zero console/page errors. | P2 |

---

## 4. Demo Video Plan (Target: 2:45 — Hard Cap: 3:00)

### Recording Setup
- **Browser:** Desktop Chrome on MacBook (1440×900 or 1280×720, zoom 100%, bookmarks bar hidden, Do Not Disturb ON).
- **Audio:** Record system audio (for Sahara's Hindi voice) + clean mic voiceover. Use **QuickTime + BlackHole** or **OBS** / **Loom**. Keep **Short demo (3 reps)** toggled ON so exercises don't drag.
- **Pre-flight:** Click **Dashboard → Reset demo** right before recording so Taya ji's dashboard is spotless.

### Shot List & Voiceover Script (~365 words ≈ 2:40 at ~135 wpm)

| Time | Duration | Screen / Action | Voiceover Script |
| --- | --- | --- | --- |
| **0:00–0:20** | 20s | **Home (`/`)** — hover over hero & Today card, point to *"Demo mode: key not set"* badge. | "Meet **Sahara** — a voice-first exercise companion for elders in Tier 2 India. Millions of parents with knee pain or recovering from a fracture live alone in cities like Jamshedpur while their children work far away. Fitness apps need smartphones and English. Sahara just phones them every morning — even on a ₹1,000 keypad phone — and updates family on WhatsApp. Everything you're about to see runs locally via `docker compose up` with zero API keys." |
| **0:20–0:45** | 25s | **Family Setup (`/setup`)** — show Taya ji's profile, click condition chips (Knee pain / Hand fracture), click **Hear it · सुनिए** (let 3s of Hindi voice play). | "Family sets it up once in two minutes: how to address their parent — *Taya ji*, *Papa*, *Mama ji* — language, call time, condition, and family WhatsApp number. Let's hear how Sahara greets him… *[audio: Namaste Taya ji…]*. Every condition maps to a safe, four-exercise home routine. Sahara is a coach, never a doctor." |
| **0:45–1:30** | 45s | **Call Screen (`/call`) — Happy Path** — click **Start call now** (or Judge Demo Happy Path), Accept ringing call, hear Hindi opening, answer *"Haan ji"* → *"Thoda"*, show Exercise 1 counting (`Ek… Do… Teen…`) + live bilingual transcript + intent badges, jump/speed to completion card (`4/4`, `Some → Low`). | "At 7:30 AM, Sahara calls. Here in the browser we simulate the phone using Web Speech `hi-IN`, with tap, text, and keypad fallbacks so it works everywhere. Sahara asks about knee pain first — if pain is *bahut*, it automatically switches to gentle breathing and stretching. Today pain is *thoda*, so it guides four exercises, counting slowly aloud and checking *'Theek laga? Koi dard?'* after each one. At the end, it records pain-after and confirms tomorrow's call." |
| **1:30–2:00** | 30s | **Call Screen — Safety Stop & Keypad Fallback** — trigger **Red-Flag Stop** (say/tap *"Chakkar aa raha hai"* after Exercise 1) → red `"Ruk jaiye, baith jaiye"` banner + urgent WhatsApp card. Quick 8s cut showing **2× misheard → Keypad Mode** (`1 = Haan, 2 = Na`). | "Safety comes first. If Taya ji mentions *chakkar*, chest pain, breathlessness, a fall, or sharp pain like *tees*, Sahara stops immediately — *'Ruk jaiye, baith jaiye'* — advises calling 112 if it worsens, and fires an urgent family alert. And if voice recognition mishears twice — or on a noisy line — Sahara automatically falls back to phone keypad digits: 1 for *haan*, 2 for *na*." |
| **2:00–2:30** | 30s | **WhatsApp (`/whatsapp`) + Provider Event Log** — scroll simulated chat showing today's summary + red urgent alert with blue ticks; open **Provider Event Log** showing exact Twilio TwiML & Meta Cloud API JSON payloads. | "On the family side, Rohit — posted in the Army — gets a clear Hinglish WhatsApp summary and instant red alerts. Because no keys are set, Sahara mocks delivery locally — and in our Provider Event Log, you can inspect the exact Twilio TwiML and Meta WhatsApp API payloads that fire the moment you drop keys into `.env`." |
| **2:30–2:50** | 20s | **Dashboard (`/dashboard`)** — show 2-week calendar (green/red/amber/grey tiles), Pain Trend before-vs-after chart, click **"I've called them"**, tap a past day's transcript. End on Home / GitHub URL card. | "Finally, the Family Dashboard tracks adherence on a color-coded calendar, plots pain before versus after each session, stores every transcript, and lets family acknowledge alerts. One command — `docker compose up` — zero keys needed. Thanks for watching Sahara." |

---

## 5. Pitch Deck Outline (Text-Based PDF — 10 Slides)

*Format note:* Author in Markdown (Marp) or clean HTML/CSS and export via Chrome **Print → Save as PDF** (with Noto Sans + Noto Sans Devanagari loaded) so every word is selectable text, compact (<2 MB), and crisp.

### Slide 1 — Title & Hook
- **Sahara · सहारा** — *Daily Hindi voice exercise calls for elders, on any phone.*
- Subtitle: Scaler × Wispr *Build for Bharat* (Round 2 · Healthcare Access)
- Visual/stat callout: `"Namaste Taya ji, main Sahara bol rahi hoon. Aaj ke 10 minute ki kasrat karein?"`
- Footer: GitHub link (`bhoglu050622/sahara`), Demo Video link, optional Live link.

### Slide 2 — The Problem (Tier 2 Bharat Reality)
- **Persona:** Shyam Sundar Prasad (68, Jamshedpur, knee osteoarthritis) & Rohit (son/nephew posted away in the Indian Army).
- **Three broken links in chronic pain & post-fracture rehab:**
  1. **Adherence drop-off:** Clinic physiotherapy costs ₹400–₹800/visit plus travel; printed home exercise sheets are abandoned within 1–2 weeks.
  2. **Interface mismatch:** Health/fitness apps require smartphones, English literacy, small touch targets, and remembering to open an app.
  3. **Caregiver blind spot:** Distant adult children worry daily but have no lightweight visibility without nagging calls.

### Slide 3 — The Solution: Sahara
- **Zero-friction channel:** An outbound morning phone call — works on a ₹1,000 keypad feature phone or any smartphone.
- **Warm, slow Hindi/Hinglish voice coach:** Checks pain before starting → adapts routine (`bahut` pain = gentle breathing/stretching) → counts 4 condition-specific exercises aloud → checks `"Theek laga? Koi dard?"` after each.
- **Hard safety boundary:** Never diagnoses or gives medical advice. Red-flag words (*chakkar, seene mein dard, saans phool, gir gaya, tees*) trigger immediate stop + `"Ruk jaiye, baith jaiye"` + 112 reminder + urgent WhatsApp alert.
- **Family loop:** Concise Hinglish WhatsApp summary after every call + web dashboard with calendar, pain trend, and transcripts.

### Slide 4 — How It Works (Architecture & Zero-Key Mock Design)
- Clean text architecture diagram: `Phone / Browser Web Speech` → `Pure TS Conversation Engine (intents + state machine + DTMF fallback)` → `Provider Layer (Twilio/Exotel, Meta/Twilio WhatsApp, OpenAI)` → `JSON/SQLite Store + Family Dashboard`.
- Highlight resilience built into the engine: Devanagari + Roman normalization, 2-strike automatic DTMF keypad fallback (`1 = haan, 2 = na`), 8-second silence check-in (`aap wahan hain?`), safety-first red-flag override even at low ASR confidence.
- Mention zero-key local demo mode (`docker compose up`) with Provider Event Log showing production payloads.

### Slide 5 — Target Users (Dual-Sided Family Model)
- **Beneficiary (User):** Elders 60–80 with knee/back pain or adults recovering from hand/limb fractures in Tier 2/3 Indian cities (e.g., Jamshedpur, Ranchi, Patna, Indore, Nagpur). Low tech comfort; high comfort with phone calls.
- **Buyer / Setup Owner (Payer):** Adult children (28–48) working in Tier 1 metros, defence/government postings, or NRI diaspora — high smartphone/WhatsApp adoption, strong willingness to pay for parents' peace of mind.
- **Clinical Recommender (Channel):** Local orthopaedic clinics & physiotherapists who want patients to actually do post-discharge home exercises.

### Slide 6 — Market Size (TAM / SAM / SOM — Sources & Explicit Estimates)
- **India's ageing & MSK base (cited public data):**
  - **~149M Indians aged 60+** (~10.5% of population in 2022, projected to double to ~347M / 20.8% by 2050 — *UNFPA India Ageing Report 2023* / *NSO Elderly in India*).
  - **22%–39% knee osteoarthritis prevalence** in Indian adults over 50–60 (*Pal et al., Indian Journal of Orthopaedics, 2016*; community epidemiology surveys), plus high burden of chronic low-back pain and fragility fractures.
  - **1.15B+ wireless telecom subscribers** (*TRAI*), including an **estimated ~250–300M feature-phone users** and **500M+ WhatsApp users** in India *(widely cited industry estimates)*.
- **Bottom-up sizing (clearly marked estimates):**
  - **TAM `[Estimate]`:** ~40M Indian elders (60+) with chronic knee/back pain or post-fracture rehab needs × ₹2,400/yr (₹200/mo family subscription) ≈ **₹9,600 Cr/yr (~$1.1B)**.
  - **SAM `[Estimate]`:** ~6M elders in Tier 1–3 cities whose adult children live in another city, use WhatsApp, and can afford ₹200/mo ≈ **₹1,440 Cr/yr (~$170M)**.
  - **SOM (24-month target) `[Estimate]`:** 25,000 active paying families across 15 Tier 2 cities + 50 ortho/physio clinic partners ≈ **₹6 Cr ARR (~$700K)**.

### Slide 7 — Dependencies, Cost Risk & Concrete Fallbacks
*(Directly answers Round 2 prompt requirement: "dependencies with fallbacks if they get costly or stop working")*

| Dependency | Role in Production | Cost / Outage Risk | Built-in / Planned Fallback |
| --- | --- | --- | --- |
| **Telephony (Twilio / Exotel)** | Daily 10-min outbound voice calls | Twilio international/India PSTN rates (~₹1.5–₹3/min) eat margins; API outages | **Dual-provider adapter** (already wired for Twilio + Exotel). At scale, swap to domestic SIP trunking (BSNL/Airtel/Tata Tele + Asterisk/FreeSWITCH) at ~₹0.30–₹0.50/min. Browser call mode works with zero telephony cost. |
| **WhatsApp API (Twilio / Meta Cloud)** | Daily summary & urgent alerts | Meta per-conversation pricing changes; template rejection; 24h window limits | **Dual-provider adapter** (Twilio + Meta). Fallback to **transactional SMS (DLT-registered)** for urgent alerts + web dashboard link for summaries. Zero-cost mock inbox for testing. |
| **Speech STT/TTS (Cloud / Web Speech)** | Hindi/regional speech recognition & synthesis | Cloud ASR/TTS per-minute bills; noisy Indian homes or dialect accents | **Tiered fallback already implemented:** (1) Web Speech API (`hi-IN`) at ₹0 in browser; (2) on telephony, Sarvam AI / AI4Bharat / self-hosted Whisper + Piper Indic TTS; (3) **automatic 2-strike DTMF keypad fallback (`1/2/3`)** so calls still complete even if ASR fails completely. |
| **LLM (OpenAI `gpt-4o-mini`)** | Optional warm Hinglish wording polish | API rate limits, latency spikes, or price hikes | **Non-critical by design:** entire conversation state machine and intent matcher are 100% deterministic TypeScript (`intents.ts` + `engine.ts`). Summaries fall back instantaneously to built-in Hinglish templates if LLM is unset, slow (>10s), or fails. |
| **Hosting & Storage (Docker / Railway / JSON)** | App server + session store | Free-tier sleep, container restarts, single-file concurrency | Stateless Next.js container + portable volume. Upgrade path from JSON file to SQLite (`better-sqlite3`) or managed Postgres (Supabase/Neon) behind `src/lib/server/store.ts` with zero UI/engine changes. |

### Slide 8 — Unit Economics (Transparent Estimate)
- **Target price `[Estimate]`:** ₹199–₹299/month per elder (~$2.50–$3.50/mo), billed to the adult child via UPI AutoPay.
- **Estimated monthly COGS per active elder (20 completed 8-min calls = 160 min/mo) `[Estimate]`:**
  - Domestic telephony (Exotel / SIP trunk): ₹55–₹80
  - Indic STT/TTS (batch/cached exercise audio + short utterance ASR — ~80% of call is pre-recorded static prompts!): ₹10–₹20
  - WhatsApp utility messages (20–30/mo): ₹3–₹8
  - Hosting & infra share: ₹5
  - **Total COGS:** ~₹75–₹115/month → **~55%–65% gross margin** at ₹249/mo.
- *Key cost insight:* Pre-recording exercise instructions & counting audio in Hindi/regional accents cuts TTS cost by ~80% and makes the voice warmer than real-time TTS.

### Slide 9 — Launch Plan (Jamshedpur → Tier 2 Bharat)
- **Phase 0 — Clinical Safety & Pilot (First 30 days, Jamshedpur):**
  - Get 2 local physiotherapists to review and sign off on all 4 exercise scripts & red-flag thresholds.
  - Enroll 30–50 families via 2 orthopaedic clinics (e.g., Kadma/Bistupur) and local RWA / Army welfare word-of-mouth.
  - Measure: 14-day call completion rate (target >65%), keypad fallback rate, zero missed red flags.
- **Phase 1 — Paid Beta & Regional Languages (Months 2–4):**
  - Wire full Exotel/Twilio webhook IVR to existing `engine.ts` + pre-recorded studio Hindi/Bengali-Hindi/Punjabi-Hindi prompts.
  - Launch UPI AutoPay (₹199/mo early bird) targeting metro children via WhatsApp referral loops ("Gift Sahara to your parents").
- **Phase 2 — Clinic & Hospital Discharge Channel (Months 5–12):**
  - Partner with Tier 2 ortho hospitals (Ranchi, Patna, Indore, Lucknow, Nagpur) to bundle a 60-day Sahara recovery plan at fracture discharge.
  - Add physiotherapist portal for custom rep progression & weekly adherence PDFs.

### Slide 10 — What's Working Today & Ask
- **Live prototype highlights:** 5,400+ lines of own TypeScript/Next.js code, 108+ automated tests, one-command `docker compose up`, full voice/keypad/silence/red-flag engine, WhatsApp preview, Provider Event Log, 14-day dashboard.
- **Call to action:** Try `docker compose up` → open `localhost:3000` → click Judge Demo.

---

## 6. Publishing & Deployment Steps *(WAITING ON USER APPROVAL)*

> **APPROVAL GATE:** Do **NOT** create/push the public GitHub repo or deploy to Railway until the user explicitly confirms.

### 6.1 Publish to Public GitHub (`bhoglu050622/sahara`) — *Needs User Approval*
1. **Pre-publish hygiene check:**
   - Run `git status` and `git ls-files` to verify `.env`, `data/`, `node_modules/`, `.next/`, and personal secrets are NOT tracked.
   - Run `npm test`, `npm run lint`, and `npx tsc --noEmit`.
   - Confirm `README.md` has the final YouTube demo URL (and live link if deployed).
2. **Create & push public repository** (either via GitHub UI or `gh` on the user's machine / approved run):
   ```bash
   git remote add public https://github.com/bhoglu050622/sahara.git
   git push -u public main
   ```
3. **Verify as a judge would (clean clone test):**
   ```bash
   git clone https://github.com/bhoglu050622/sahara.git /tmp/sahara-judge-check
   cd /tmp/sahara-judge-check
   docker compose up --build
   # Confirm http://localhost:3000 loads and http://localhost:3000/api/health returns 200 ok
   ```
4. **Polish repo metadata on GitHub:** Set description (*"Voice-first Hindi exercise companion for elders with family WhatsApp updates"*), topics (`healthcare`, `voice-ai`, `india`, `hindi`, `nextjs`, `docker`), and ensure repo visibility is **Public**.

### 6.2 Optional Live Deploy on Railway Free Tier — *Needs User Approval*
1. **Small Dockerfile readiness check (before deploy):**
   - Railway injects a dynamic `PORT` environment variable. Currently `Dockerfile` sets `ENV PORT=3000` and `HEALTHCHECK` probes `127.0.0.1:3000`.
   - Fix before deploy: change `HEALTHCHECK` to `wget -qO- "http://127.0.0.1:${PORT:-3000}/api/health"` and configure Railway service variable `PORT=3000` (or let Next's standalone `server.js` read Railway's `PORT` automatically).
   - Storage note: On Railway free/trial tier without a volume attached, `/data` falls back cleanly to ephemeral container disk (or memory if read-only) and reseeds Taya ji's 15 sessions on boot — acceptable for a judge demo link. Mention in README that live demo data resets on redeploy/restart.
2. **Deploy steps (once approved):**
   - Connect public GitHub repo `bhoglu050622/sahara` in Railway → **New Project → Deploy from GitHub repo**.
   - Railway detects `Dockerfile` automatically. Do **not** add any API keys so it boots in safe Demo Mode.
   - Set healthcheck path to `/api/health` in Railway Service Settings.
   - Generate a public `*.up.railway.app` domain and verify:
     - `GET https://<domain>/api/health` → `200 ok`
     - HTTPS enables Chrome `SpeechRecognition` (`hi-IN`) directly on the live URL! *(Bonus: Web Speech mic works even better on HTTPS than plain HTTP.)*
   - Add the live URL to `README.md` and the hackathon submission form.

---

## 7. Risks & Time Budget (Finishing Before 30 Nov 2026, 11:59 PM IST)

### 7.1 Top Risks & Mitigations

| Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- |
| **One-shot submission mistake** (broken link, private repo, private YouTube video) | Medium | Fatal | Submit by **9:00 PM IST on 30 Nov** (3h buffer). Open every link (GitHub, YouTube, PDF, Railway) in a logged-out incognito window before clicking Submit. |
| **Demo video runs over 3:00** | Medium | High (rule violation) | Target **2:45**. Use Short Demo (3 reps) + Judge Demo autoplay. Check exact YouTube duration after upload (must show `2:xx`, never `3:01`). |
| **No Hindi voice or mic issue during Mac recording** | Medium | Medium | Test Chrome `speechSynthesis.getVoices()` on Mac before recording; install macOS Hindi voice (*Lekha* in System Settings → Accessibility → Spoken Content) if missing, or showcase tap/keypad fallback smoothly. |
| **Judge runs `docker compose up` on ARM64/x86 and hits a build issue** | Low | Fatal | Keep multi-stage `Dockerfile` free of native addons (pure JS/TS + JSON store — already true). Re-test `docker compose down -v && docker compose up --build` from a clean clone after final commit. |
| **Scope creep on mock features eats deck/video time** | High | High | Strict cutoff: finish all code changes (P0 + P1 + P2 + tests) on **29 Nov night**. Reserve **30 Nov** strictly for video, pitch deck PDF, publish/deploy, and final QA. |
| **Devanagari text garbled or rasterized in Pitch Deck PDF** | Medium | Medium | Export HTML/Marp via Chrome Print-to-PDF with embedded Google/system Noto Sans Devanagari; open PDF in Preview & copy-paste a Hindi + English line to verify text is selectable. |
| **Railway free-tier cold start or port mismatch** | Medium | Low (optional bonus) | Only deploy if approved and completed by 6:00 PM IST on 30 Nov; if flaky, omit live link rather than submitting a broken URL. |

### 7.2 Time Budget (IST — 32 Hours Total Available, ~8.5 Active Hours Planned)

| Window (IST) | Block | Tasks | Owner | Exit Criteria |
| --- | --- | --- | --- | --- |
| **Sun 29 Nov, 4:00 – 6:30 PM** | **1. Code: High-Impact Mocks (2.5h)** | Implement **P0** (Provider Event Log + pure payload builders), **P1** (Judge Demo 4 autoplay personas), and **P2** (IVR timeline + intent badges). Skip P3 unless <15m left. | Agent (after user says go) | All 3 features live, `npm run lint` & `tsc` clean. |
| **Sun 29 Nov, 6:30 – 7:30 PM** | **2. Automated & Clean Docker QA (1h)** | Add `tests/providers.test.ts`, `tests/api.test.ts`, `tests/demo-scenarios.test.ts`. Run full `docker compose down -v && docker compose up --build` from clean clone. Update `README.md` with new features. | Agent | 130+ tests green, clean Docker container healthy on `:3000`. |
| **Sun 29 Nov, 7:30 – 8:30 PM** | **3. Hand Testing on MacBook (1h)** | Aman runs Section 3.1 checklist on MacBook Chrome (including real Hindi voice + mic test). File any small polish tweaks. | User (Aman) | Every flow verified on Mac; code frozen for demo. |
| **Mon 30 Nov, 10:00 AM – 12:30 PM** | **4. Pitch Deck PDF (2.5h)** | Draft final 10 slides from Section 5, verify market numbers & citations, export text-based PDF, verify selectable text & Devanagari rendering. | Agent + User review | `Sahara-Pitch-Deck.pdf` reviewed and finalized. |
| **Mon 30 Nov, 2:00 – 4:00 PM** | **5. Demo Video Record & Upload (2h)** | Rehearse once, record 2:45 walkthrough following Section 4 shot list, trim cleanly, upload to YouTube (Unlisted or Public), verify audio & duration <= 3:00 in incognito. | User (Aman) | YouTube URL verified (`<= 2:55`), audio crisp. |
| **Mon 30 Nov, 4:30 – 6:30 PM** | **6. Publish GitHub + Optional Railway (2h)** | *(After explicit user approval)* Push to public `bhoglu050622/sahara`, update `README.md` with YouTube URL + screenshots, clean-clone `docker compose up` check; optionally deploy Railway & verify `/api/health`. | Agent + User approval | Public repo passes clean-clone Docker test; optional live URL returns 200. |
| **Mon 30 Nov, 7:30 – 9:00 PM** | **7. Final Incognito Check & Submit (1.5h)** | Open GitHub URL, YouTube URL, PDF, and optional live URL in incognito. Double-check every form field (only 1 submission allowed!). Submit before **9:00 PM IST**. | User (Aman) | Submission confirmation screenshot saved (**3h before 11:59 PM IST cutoff**). |

---

## 8. Immediate Next Decision Points for User

1. **Approve code implementation scope:** Proceed with **P0 (Provider Event Log) + P1 (Judge Demo Autoplay) + P2 (IVR/Intent Timeline) + automated tests**? (Optionally include P3 WhatsApp tick animation + quick reply.)
2. **Pitch deck format:** Want the agent to generate an HTML/Marp deck and export the text-based PDF directly for your review?
3. **Approval gates (confirm when ready):**
   - Publish repo to public GitHub `bhoglu050622/sahara`?
   - Deploy optional live preview to Railway free tier?
