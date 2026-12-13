# Sahara · सहारा

Sahara is a voice-first daily exercise check-in for elders recovering at home, with WhatsApp updates for family who live in another city. Built for Scaler × Wispr Build for Bharat (Healthcare access).

## Live demo

https://sahara-woad-eight.vercel.app (no login wall, demo mode, no keys)

- Elder: `+919800011001`, family: `+919800011002`, OTP `123456`
- Use desktop Chrome and allow the microphone. Tap **बोलिए / Tap to speak** and answer in Hindi. The tap buttons and keypad always work if the mic doesn't. `/mic-test` checks your mic on its own.
- Sahara speaks with neural voices: Hindi (hi-IN Swara) and Indian English (en-IN Neerja). Common lines are pre-generated clips in `public/audio`, other lines come from `/api/tts`, and the browser's own voice is only a fallback.
- Sign-ups on the live site are demo data and may be reset. The two demo accounts are always there.
- The live site keeps accounts, family codes, sessions and alerts in a free Upstash Redis store on Vercel, so every serverless instance sees the same data. Docker uses a local file store and needs no keys.

## Quickstart

```bash
docker compose up --build
```

Open http://localhost:3000. No `.env` file is needed.

To skip login, tap **बुज़ुर्ग के रूप में आज़माएँ** on the landing page. It opens the elder's voice session (`/elder/session?start=1`).

### Demo accounts (OTP `123456`, or any 6 digits)

| Role | Phone | After login |
|------|-------|-------------|
| Elder (Papa ji, Ludhiana) | `+919800011001` | `/elder` |
| Family (Rohit) | `+919800011002` | `/family` |

Family link code for new sign-ups: `482916`.

## What is mocked

| Area | Demo mode | With keys |
|------|-----------|-----------|
| Login | OTP shown on screen, no SMS | SMS provider |
| Phone calls | Call screen in the browser, Twilio/Exotel payloads logged | Twilio or Exotel |
| WhatsApp | In-app inbox, Meta/Twilio message bodies logged | Meta Cloud API or Twilio WhatsApp |
| Summaries | Template text | OpenAI (`OPENAI_*`) |
| Integrations log | Family → Settings → Integrations | Same payload format |

## Local dev without Docker

```bash
npm ci
npm run build
npm start
```

Data is saved to `./data/sahara.json` (created on first run). Docker stores it in the `/data` volume.

## Environment variables

All optional. Copy `.env.example` to `.env` only if you want real providers. `SAHARA_SESSION_SECRET` signs the session cookie and has a demo default. A provider is used only when all of its variables are set.

## Tests

```bash
npm test
```

## Pitch and demo video

- `docs/demo-script.md`: the 3-minute video script
- `docs/pitch-deck.pdf`: the pitch deck (`docs/pitch-deck.md` has its text)

## License

Hackathon prototype. Not medical advice.
