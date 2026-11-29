# Sahara · सहारा

**A voice-first exercise companion for elders, in Hindi, on any phone.**
Built for the Scaler × Wispr *Build for Bharat* hackathon, Round 2 (theme: Healthcare access).

Sahara phones an elder every morning, even on a keypad phone. It guides a 10-minute home exercise session by voice in Hindi or Hinglish, then sends a WhatsApp update to a family member in another city. It is a **coach, not a doctor**: it never gives medical advice, and it stops the session the moment anything sounds unsafe.

> "Namaste Taya ji, main Sahara bol rahi hoon. Aaj ke 10 minute ki kasrat karein?"

---

## The problem

In Tier 2 cities like Jamshedpur, many parents aged 60–80 live alone while their children work in metros or are posted far away (for example a son in the Army). Knee and back pain, and slow recovery after a hand fracture, need **daily** gentle exercise. In practice, this is what happens:

- Physiotherapy visits are expensive and hard to reach, so the home exercise sheet gets forgotten after a week.
- Fitness apps assume a smartphone, English, small text and typing. Many elders have a keypad phone, or a smartphone they only use for calls.
- Family far away has no idea whether Papa did his exercises, or whether he felt dizzy yesterday.

Sahara fits into a habit elders already have: **answering a phone call**. The family gets the visibility they want without nagging.

## Quick start

Requirements: Docker with Compose. No API keys, no `.env` file, and no network calls at startup.

```bash
docker compose up
# or, after code changes:
docker compose up --build
```

Open **http://localhost:3000**. Two weeks of demo data for "Taya ji" are seeded on first start, so the dashboard has history straight away.

> **Use Chrome or Edge for in-browser speech.** They support Hindi speech recognition (`hi-IN`) and usually ship a Hindi voice. Firefox and Safari work too: Sahara still speaks, or shows captions if no voice is available, and you answer with the big on-screen buttons, by typing, or with the keypad.

Data is stored as a JSON file in the `sahara-data` Docker volume (`/data/sahara.json`). Use **Dashboard → Reset demo** to restore the demo data, or `docker compose down -v` to wipe the volume.

### Run without Docker

Requirements: **Node.js 20.19 or newer** (Node 22 LTS recommended; the Docker image uses 22) and npm 10+. No API keys and no `.env` file needed.

```bash
npm ci
npm run build
npm start          # http://localhost:3000
```

- Data is stored in `./data/sahara.json`, created automatically on first start (and gitignored). Delete that folder, or use **Dashboard → Reset demo**, to restore the seeded demo data.
- To use another folder or port: `DATA_DIR=/some/path PORT=4000 npm start`.
- Optional real services: `cp .env.example .env`, fill in one service's variables, then rebuild/restart. Next.js reads `.env` automatically.
- Development: `npm run dev -- -p 3000`, `npm test` (conversation-logic tests), `npm run lint`.
- macOS: if the call screen can't hear you, allow the microphone for the site in Chrome or Edge (lock icon → Site settings).

## Judge tour (90 seconds, start here)

Open **http://localhost:3000** and click **Start the 90-second judge tour** (or go straight to `/tour`). One screen shows the elder's phone, the family's WhatsApp and the dashboard side by side, while six short chapters play: the problem, Sahara's call, a safety stop on "chakkar aa raha hai", the urgent WhatsApp and Rohit's one-tap reply, the dashboard marking the alert handled, and the exact Meta WhatsApp JSON and Twilio TwiML that were "sent". It runs the real conversation engine and real API routes (it saves a real session), so nothing is pre-recorded. Pause and Restart are top right.

## Judge Demo personas (no keys, no mic)

1. From the home page's **Try the judge demo** card, or `/call?demo=happy-path`.
2. On `/call`, pick a persona under **Judge Demo · जज डेमो**: Happy Path, Red-Flag Stop, High-Pain Gentle Routine, or Keypad Fallback + Silence.
3. Sahara rings, auto-accepts, and plays the elder's replies. Use **Pause**, **1× / 1.5× / 2×**, or tap any reply to take over.
4. When the call ends, scroll to **Provider Event Log** — Twilio TwiML, Exotel ExoML reference, Meta WhatsApp JSON, and OpenAI payloads with **Demo mode: this is exactly what would be sent** and **Copy payload**.
5. Check `/whatsapp` (animated delivery ticks; **Reply: Main abhi call kar raha hoon** on urgent alerts) and `/dashboard` (alert acknowledged).

Full hand-test steps: [TESTING.md](./TESTING.md). Video shot list: [docs/demo-script.md](./docs/demo-script.md). Pitch deck: [docs/pitch-deck.md](./docs/pitch-deck.md) / [docs/pitch-deck.pdf](./docs/pitch-deck.pdf). Judge-perspective audit and UI plan: [docs/JUDGE-REVIEW.md](./docs/JUDGE-REVIEW.md).

## Try the demo (about 3 minutes)

1. **Family setup** (`/setup`): see Taya ji's profile. Change how Sahara addresses him (Taya ji / Mama ji / Papa …), the language (Hindi, Hinglish, Bengali-Hindi, Punjabi-Hindi), the call time, the condition (knee pain, back pain, hand fracture, general strength) and the family WhatsApp number. Press **Hear it** to listen to the opening line, then **Save**. Invalid phone numbers are caught with bilingual messages.
2. **Start call now** (`/call`): the phone rings, and you press **Accept**, playing the elder. Sahara speaks in Hindi at a slower rate and listens in `hi-IN`. A live transcript runs alongside.
   - Say or tap **"Haan ji"**. Sahara asks *"Aaj ghutne mein dard kitna hai? Kam, thoda, ya bahut?"* (the body part follows the condition).
   - Answer **"thoda"**. You get four knee exercises with spoken counting (*"Ek… Do… Teen…"*), each followed by *"Theek laga? Koi dard?"*. **Short demo** (on by default) uses 3 reps per exercise; turn it off for the full counts.
   - Finish with the pain-after question and tomorrow's time. You will see the **WhatsApp summary** that was sent, e.g. *"Taya ji ne aaj ka session kiya. 4 mein se 4 exercise. Dard pehle 'thoda', baad mein 'kam'."*
3. **Safety stop**: start a new call and, after an exercise, say or tap **"Chakkar aa raha hai"** (or "seene mein dard", "saans phool rahi hai", "gir gaya", "tees uthi", "dukhta hai"). Sahara says *"Ruk jaiye, baith jaiye. Main ghar walon ko bata rahi hoon."*, stops at once, and an **urgent alert** goes to the family before the summary.
4. **Keypad fallback**: type something unclear twice (e.g. "hmm", then "arey"). Sahara first repeats more simply (*"Maaf kijiye, phir se boliye. Haan ya na?"*), then switches to keypad mode: **1 = haan, 2 = na** (for pain: 1 kam, 2 thoda, 3 bahut). Use the on-screen keypad or your keyboard's 1/2/3 keys.
5. **Silence**: say nothing for 8 seconds and Sahara asks *"Taya ji, aap wahan hain?"*. After a second silence it ends politely and marks **no response**. The **Simulate 8s silence** button skips the wait.
6. **"Abhi nahi" / "baad mein"** at the start: Sahara offers *"Aadhe ghante baad call karoon?"* and marks the call **rescheduled** (or **skipped** if declined).
7. **WhatsApp** (`/whatsapp`): the family member's view, with daily updates and urgent alerts in a simulated WhatsApp chat.
8. **Dashboard** (`/dashboard`): a calendar marked completed / stopped / skipped / rescheduled / no response, a pain trend (before vs after), the last call's transcript (tap any day to see that call), and alerts with "I've called them".

## What the conversation handles

| Situation | What Sahara does |
| --- | --- |
| Yes words: haan, ha, hau, ji, theek hai, chalo, ok, हाँ, जी, hanji, hya … | continues |
| "Abhi nahi", "baad mein", "thodi der" | offers a call back in 30 minutes; marks rescheduled or skipped |
| Pain check: kam / thoda / bahut (and कम, थोड़ा, बहुत, zyada, halka …) | low / medium / high; **high** switches to a gentle breathing and stretching routine |
| After each exercise: theek / koi dard nahi | next exercise |
| "Thoda dard" | continues more slowly and notes it for the family |
| "Dard hai" (no severity) | asks *"Dard thoda hai ya bahut?"*; "bahut" stops the session |
| "Theek nahi laga", "bas", "ruko" | gentle stop, family informed |
| **Red flags**: chakkar, seene mein dard, saans phool, gir gaya/giri, khoon (in any phase); tees, dukhta hai, bahut dard (during exercise) | immediate stop: *"Ruk jaiye, baith jaiye…"* plus an **urgent family alert** |
| Unclear or low-confidence speech | repeats once more simply, then switches to keypad (1/2/3) |
| 8 s silence | *"aap wahan hain?"*; a second silence ends the call as **no response** |

Red flags are deliberately safety-first: even a negated mention ("chakkar nahi hai") stops the session, because a coach should err towards telling the family. Devanagari and Roman input are both understood, and spelling variants (हाँ / हां, थोड़ा with or without nukta) are normalised.

Exercise sets per condition:

- **Knee pain**: chair sit-to-stand, seated leg raises, ankle circles, standing balance holding a chair
- **Hand fracture**: finger bends, fist open-close, wrist rotation, soft ball squeeze
- **Back pain**: seated pelvic tilt, seated cat-camel, seated side bend, wall posture hold
- **General strength**: marching in place holding a chair, wall push-ups, heel raises, arm raises
- **Gentle routine** (pain "bahut"): deep breathing, shoulder rolls, slow neck turns, plus one condition-specific gentle movement

## Architecture

```
Browser (Next.js React UI)                         Server (Next.js route handlers, Node 22)
┌──────────────────────────────────┐                ┌─────────────────────────────────────┐
│ /call  phone-style call screen   │  POST /api/    │ sessions: validate → store →        │
│   SaharaVoice: speechSynthesis   │  sessions ───▶ │   build summary + alerts →          │
│   (hi-IN) + SpeechRecognition    │                │   LLM polish (optional) →           │
│   tap / typed / keypad fallback  │                │   WhatsApp provider (mock|Twilio|   │
│   ▼                              │                │   Meta)                             │
│ Conversation engine (pure TS)    │  POST /api/    │ calls: telephony provider           │
│   intents.ts  yes/no/pain/       │  calls ──────▶ │   (mock|Twilio|Exotel)              │
│               red-flag matching  │                │ elder, state, alerts, reset, health │
│   engine.ts   state machine      │  GET /api/     │                                     │
│   exercises.ts routines          │  state ◀────── │ JSON store /data/sahara.json        │
│ /setup  /whatsapp  /dashboard    │                │   (atomic writes, seeded demo data) │
└──────────────────────────────────┘                └─────────────────────────────────────┘
```

- **`src/lib/conversation/`**: the heart of Sahara, with no framework dependencies.
  - `intents.ts`: Hindi/Hinglish/Devanagari normalisation plus yes/no/later, pain level, feedback and red-flag matchers.
  - `engine.ts`: a pure state machine, `step(state, event) → { state, lines }`. Events are `start`, `utterance` (with alternatives and confidence), `keypad`, `silence` and `hangup`. Each line has Roman text, Devanagari text and what the TTS should read. The same engine generates the seeded demo transcripts.
  - `exercises.ts`, `language.ts`: routines, counting words, salutations and spoken times ("saade saat baje").
- **`src/lib/client/voice.ts`**: Web Speech API wrapper. It picks a Hindi voice (falling back to en-IN and Roman text), never hangs if `onend` doesn't fire, simulates speaking time when muted or voiceless, and handles recognition restarts and errors. The ringtone is generated with Web Audio.
- **`src/lib/server/`**: `store.ts` (JSON file, atomic rename, in-memory fallback if the volume is read-only), `seed.ts` (two weeks of varied sessions), `artifacts.ts` (alerts and messages per session), `providers.ts` (provider layer).
- **API**: `GET /api/health`, `GET /api/state`, `GET|PUT /api/elder`, `GET|POST /api/sessions`, `GET /api/messages`, `POST /api/messages/reply`, `GET /api/alerts`, `PATCH /api/alerts/:id`, `POST /api/calls`, `GET /api/events`, `POST /api/reset`, `GET /api/providers`.
- **UI**: Next.js 16 App Router, TypeScript, Tailwind CSS v4, shadcn/ui (Base UI) primitives, lucide icons. Large text (18 px base), high contrast, bilingual labels, and a bottom tab bar on mobile.
- **Docker**: a multi-stage build. Tests and the build run in a Debian stage, and the runtime is `node:22-alpine` with Next's standalone output only (about 24 MB of app on top of Node), running as a non-root user with a healthcheck on `/api/health`.

## What's mocked and how

Everything external is optional. A real provider is used **only when all of its variables are set**. Otherwise the mock is used, and the header shows **"Demo mode: key not set"** (click it to open the **Provider Event Log**). Mock mode still records the exact HTTP payloads that would fire in production (TwiML, Meta JSON, OpenAI chat body) in `/data/sahara.json` → `events[]`. Live mode uses the same builders — no drift. Missing or failing keys never crash the app.

| Service | Default (no keys) | Real provider | Variables |
| --- | --- | --- | --- |
| Phone call | Browser call simulator | Twilio Voice (outbound call with a Hindi greeting) | `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_CALL_FROM` |
| | | or Exotel (India) | `EXOTEL_SID`, `EXOTEL_API_KEY`, `EXOTEL_API_TOKEN`, `EXOTEL_CALLER_ID`, `EXOTEL_APP_ID` (optional `EXOTEL_SUBDOMAIN`) |
| WhatsApp | In-app inbox at `/whatsapp`, plus the server log | Twilio WhatsApp | `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_WHATSAPP_FROM` |
| | | or Meta WhatsApp Cloud API | `META_WHATSAPP_TOKEN`, `META_WHATSAPP_PHONE_NUMBER_ID` (optional `META_GRAPH_VERSION`) |
| Summary wording | Built-in Hinglish templates | OpenAI-compatible LLM (rewords; facts kept) | `OPENAI_API_KEY` (optional `OPENAI_MODEL`, `OPENAI_BASE_URL`) |
| Speech (TTS/STT) | Browser Web Speech API | none needed | none |

To enable a service:

```bash
cp .env.example .env      # uncomment and fill in one service's variables
docker compose up --build
```

`docker-compose.yml` passes these variables through from `.env`; empty values keep the mock. Every variable is documented in `.env.example`.

Notes on the real integrations in this prototype:

- With telephony keys, **Start call now** places a real outbound call that greets the elder in Hindi, while the full interactive session still runs in the browser simulator. A full phone IVR (Twilio `<Gather>` or an Exotel flow driving the same `engine.ts` over webhooks) is the next step; the engine is already event-based for this.
- Meta's Cloud API only delivers free-form text inside a 24-hour customer-service window. Production use needs an approved message template.

## Project layout

```
src/app/                 pages (/, /tour, /setup, /call, /whatsapp, /dashboard) and api/* route handlers
src/components/          judge tour, call screen, setup form, WhatsApp inbox, dashboard, event log (ui/ = shadcn)
src/lib/conversation/    intents, engine, exercises, judge personas, telecom status steps
src/lib/server/          store, seed, providers, provider payloads and event log, artifacts
src/lib/client/          Web Speech wrapper, data hook
src/lib/tour.ts          judge tour chapters and timed call plan (pure)
tests/                   Vitest: intents, engine, providers, API store/events, personas, tour, event tabs
scripts/judge-audit.mjs  Playwright walk of every route at 1280px and 390px (screenshots + checks)
docs/                    demo-script.md, pitch-deck.md/.pdf, JUDGE-REVIEW.md
TESTING.md               hand-test checklist
Dockerfile, docker-compose.yml, .env.example
```

## Safety and scope

Sahara is an exercise coach. It does not diagnose, change medication or advise treatment. Red-flag symptoms stop the session immediately, tell the elder to sit down, suggest calling 108 if things get worse, and alert the family. Exercise sets are generic and gentle, and are meant to be reviewed by the elder's physiotherapist before real-world use.
