# Sahara · सहारा

Voice-first daily exercise calls for elders at home, with WhatsApp updates for family in another city. Built for **Scaler × Wispr · Build for Bharat (Healthcare access)**.

## Live demo (no login wall)

**https://sahara-woad-eight.vercel.app** — hosted on Vercel, sandbox mode, no keys.

- Elder: `+919800011001` · Family: `+919800011002` · OTP `123456`
- Best in desktop Chrome: allow the microphone when you answer the call. The call screen shows "Mic is on. Speak now." or a card that explains how to fix the mic; the tap buttons and keypad always work.
- Sahara speaks in the most natural female Hindi / Indian-English voice your browser offers.
- New sign-ups on the live site are demo data and may be reset; the two demo accounts are always there.
- The live site keeps shared state (accounts, family codes, sessions, alerts) in a free Upstash Redis store attached on Vercel, so every serverless instance sees the same data. `docker compose up` needs no keys and uses the local file store.

## Quickstart (one command)

```bash
docker compose up --build
```

Open **http://localhost:3000** — no `.env` file required.

### Evaluator fast path (1 click, no OTP)

On the landing page, tap **बुज़ुर्ग के रूप में आज़माएँ** → voice exercise session (`/elder/session?start=1`). Use Chrome with speaker + mic for the hackathon voice requirement.

### Demo accounts (sandbox OTP `123456` or any 6 digits)

| Role | Phone | After login |
|------|-------|-------------|
| Elder (Taya ji, Indore) | `+919800011001` | `/elder` |
| Family (Rohit) | `+919800011002` | `/family` |

Family link code for new sign-ups: **482916** (seed data).

## What is mocked (and why)

| Area | Sandbox behaviour | Live fallback |
|------|-------------------|---------------|
| Login | OTP shown on screen; no SMS | Real SMS provider in production |
| Phone calls | Browser call UI + optional mock Twilio/Exotel payloads | Twilio or Exotel when env set |
| WhatsApp | In-app inbox + mock Graph/Twilio bodies | Meta Cloud API or Twilio WhatsApp |
| LLM summaries | Template text; optional OpenAI polish | `OPENAI_*` env vars |
| Integrations log | Settings → Integrations (family) | Same wire format as production |

## Local dev (without Docker)

```bash
npm ci
npm test && npm run build
npm start
```

Data file: `./data/sahara.json` (auto-created). Docker uses `DATA_DIR=/data` volume.

## Environment variables

Copy `.env.example` → `.env` only if you need live providers. Every variable is optional.

Key sandbox variable:

- `SAHARA_SESSION_SECRET` — cookie signing (default built-in for demo)

See `.env.example` for Twilio, Exotel, Meta WhatsApp, and OpenAI.

## Voice-first session

Elder flow: **Speak aloud** + **Mic on** (Chrome/Edge, `hi-IN`). Sahara reads Hindi via Web Speech API; answers by voice, with large tap buttons and keypad as backup.

## Tests

```bash
npm test
```

## Pitch & demo video

- `docs/demo-script.md` — ≤3:00 YouTube script (sign-up → voice session → red flag → family reply)
- `docs/pitch-deck.pdf` — the pitch deck (12 slides); `docs/pitch-deck.md` has its text

## License

Hackathon prototype · not medical advice.