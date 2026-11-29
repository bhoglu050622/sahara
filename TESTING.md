# Sahara manual testing checklist

Run after `npm ci && npm test && npm run build` or `docker compose up --build`.

## Boot

- [ ] No `.env` — all providers mock (`GET /api/health`, header badge).
- [ ] Home loads with Judge Demo CTA.

## Judge Demo (no mic)

- [ ] `/call` → **Happy Path** autoplay completes, WhatsApp summary, event log entries.
- [ ] **Red-Flag Stop** stops session + urgent message.
- [ ] **High-Pain** switches to gentle routine.
- [ ] **Keypad + Silence** shows keypad after mishears; Pause / 2× speed / manual takeover work.

## Wire inspector

- [ ] Header badge → Open Provider Event Log.
- [ ] Telephony event shows TwiML + Exotel tab + demo notice + Copy payload.
- [ ] After session: WhatsApp Meta JSON + LLM payload.

## Call (manual)

- [ ] Tap flow, keypad, 8s silence, abhi nahi reschedule.

## WhatsApp

- [ ] New messages animate ticks to blue within ~2s.
- [ ] Urgent alert → **Reply: Main abhi call kar raha hoon** → inbound bubble + dashboard alert acknowledged.

## Dashboard

- [ ] Reset demo clears events and restores seed.

## Docker

- [ ] `docker compose up --build` healthy; HEALTHCHECK uses `${PORT:-3000}`.

## Not verified in CI

- [ ] Real MacBook microphone / Hindi STT (use Judge Demo or tap/keypad in automation).