# Sahara · सहारा

Voice-first daily exercise calls for elders at home, with WhatsApp updates for family in another city. Built for **Scaler × Wispr · Build for Bharat (Healthcare access)**.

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
- `docs/pitch-deck.md` / `docs/pitch-deck.pdf` — text-rich pitch deck (generate PDF with `node scripts/generate-pitch-pdf.mjs`)

## License

Hackathon prototype · not medical advice.