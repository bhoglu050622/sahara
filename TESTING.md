# Sahara manual testing checklist

Run after `npm ci && npm test && npm run build` or `docker compose up --build`.

## Boot

- [ ] No `.env` — all providers mock (`GET /api/health`, header badge).
- [ ] Home loads with **Start the 90-second judge tour**, the UNFPA stat and the "How it works without keys" panel.
- [ ] At 390px wide, the home page has no sideways scroll.

## Judge tour (`/tour`)

- [ ] Autostarts; chapters advance 1 → 6 in about 80–90 seconds.
- [ ] Phone pane: telecom bar, Hindi captions, transcript scrolls inside its box (page doesn't jump).
- [ ] Safety chapter: "chakkar aa raha hai" → red "Ruk jaiye…" caption, SAFETY HALT red.
- [ ] WhatsApp pane: urgent alert, then summary, then "Main abhi call kar raha hoon" reply.
- [ ] Dashboard pane: Stopped 2/4, "Alert handled — Rohit Prasad replied on WhatsApp".
- [ ] Proof: Meta JSON and Call · TwiML tabs; "Open the full Provider Event Log" opens the drawer.
- [ ] Pause freezes the countdown; Restart replays from chapter 1.

## Judge Demo personas (no mic)

- [ ] `/call` → **Happy Path** autoplay completes 4/4; telecom bar shows SAFETY HALT struck through (skipped), not green.
- [ ] **Red-Flag Stop** stops session + urgent message; SAFETY HALT red.
- [ ] **High-Pain** switches to gentle routine.
- [ ] **Keypad + Silence** shows keypad after mishears, one "aap wahan hain?" prompt, then completes 4/4 via keypad. Pause / 2× speed / manual takeover work.

## Wire inspector

- [ ] Header badge → Open Provider Event Log.
- [ ] After a call, the call page log lists **Outbound morning call** (telephony) as well as WhatsApp and LLM.
- [ ] Telephony event tabs read **Twilio · default** and **Exotel** (no duplicates); TwiML is indented; ExoML only on the Exotel tab.
- [ ] WhatsApp event tabs read **Meta Cloud API · default** and **Twilio**; times are in IST and match the WhatsApp bubbles.
- [ ] Expanding the Twilio tab doesn't widen the page.

## Call (manual)

- [ ] Tap flow, keypad, 8s silence, abhi nahi reschedule.

## WhatsApp

- [ ] New messages animate ticks to blue within ~2s.
- [ ] Urgent alert → **Reply: Main abhi call kar raha hoon** → inbound bubble + dashboard alert acknowledged.

## Dashboard

- [ ] Reset demo clears events and restores seed.

## Docker

- [ ] `docker compose up --build` healthy; HEALTHCHECK uses `${PORT:-3000}`.

## Automated walk

- [ ] `npm i --no-save playwright && npx playwright install chromium`, then with the server running: `BASE_URL=http://127.0.0.1:3000 node scripts/judge-audit.mjs`. It writes screenshots to `audit-screenshots/` and should print only the two intentional 500s from the forced error-state check. Takes about 5 minutes, since it plays real calls and the full tour.

## Not verified in CI

- [ ] Real MacBook microphone / Hindi STT (use Judge Demo or tap/keypad in automation).