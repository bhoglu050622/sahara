# Sahara v4 — 3-minute stage runbook (Grand Finale)

Story cast: **Papa ji** at home after knee surgery · **Rohit** in Bengaluru on WhatsApp · **Dr. Neha Mehta** on clinical alerts.

## Night before

- [ ] Laptop charged; charger labeled **Sahara stage**.
- [ ] Clone verified at `~/sahara-local/sahara-v4` on `main` (local only — no push).
- [ ] `npm ci` once; confirm `npx vitest run` and `npm run build` green.
- [ ] Copy `.env.example` → `.env.local` only if you need Live keys; **Demo mode needs no secrets**.
- [ ] Optional Live: `ADMIN_MASTER_KEY` (`openssl rand -base64 32`), `ADMIN_PASSWORD_HASH` (`node scripts/v4/hash-admin-password.mjs '…'`), `ADMIN_SESSION_SECRET`, provider keys via `/admin` vault.
- [ ] Do **not** run `npm run clips:render` (spends Sarvam credits). Seven hi/pa clips still say the old spoken name in **audio**; UI skips them (`legacyName` in manifest).

## 30 minutes before

- [ ] Wi‑Fi + phone hotspot tested; know hotspot SSID/password.
- [ ] Browser: one window **stage projector** (fullscreen), one **backup** on localhost.
- [ ] Run gate on machine:

```bash
cd ~/sahara-local/sahara-v4
npm run build
PORT=3100 npm start
```

- [ ] Open `http://127.0.0.1:3100/` — home loads, Live/Demo pill shows **Demo**.
- [ ] Open `/admin` — login with dev password **only in development** (`sahara-admin-dev-only`); production uses your hashed password.
- [ ] Click **Reset Demo State** in admin if you rehearsed earlier.

## Start commands (show time)

```bash
cd ~/sahara-local/sahara-v4
npm run build && PORT=3100 npm start
```

Keep terminal visible; `PORT=3100` avoids clashing with other local apps.

---

## Minute-by-minute script (~3:00)

| Time | What you show | What you say (short) |
|------|---------------|----------------------|
| **0:00** | Home hero — Papa ji veranda image, Rohit Bengaluru card | “Rohit lives in Bengaluru. Papa ji is home in Ludhiana, two weeks after knee surgery. Sahara calls every morning in Hindi.” |
| **0:30** | `/app/live` — start simulated call, keypad visible | “Tier 1: a real phone call experience — keypad, Press 9 to stop instantly.” |
| **0:50** | Press **9** on keypad; point at latency readout (&lt; 300 ms) | “Stop is a hardware habit — nine stops audio in under three hundred milliseconds.” |
| **1:10** | `/app/dashboard` — live feed line + WhatsApp card updates (SSE) | “Rohit’s dashboard updates live — same events as the family WhatsApp card.” |
| **1:35** | Trigger **pain 4** on live or video (or narrate alert from seed) | “When pain is four or higher, movement halts and Rohit plus Dr. Neha get an alert — not a diagnosis, just what we heard.” |
| **1:55** | `/app/video-call` — start **Demo** session, optional posture toggle | “Tier 2: video companion in Demo mode — illustrated coach plus on-device posture hints; camera stays on device.” |
| **2:25** | `/admin` — masked last-4 keys, Demo/Live switch | “Keys live in an encrypted vault — operators see last four only. Flip Live only when keys and allow-list are set.” |
| **2:50** | Return home — Live/Demo pill | “Today you saw Demo paths that work offline from this laptop. Live mode uses the same UI with real providers when keys are configured.” |

---

## Fallbacks

| Issue | Action |
|-------|--------|
| Venue Wi‑Fi drops | Switch to phone hotspot or **`http://127.0.0.1:3100`** on localhost (Demo mode is self-contained). |
| Muse/video fails | Stay on `/app/video-call` **Demo** — broker never exposes API keys. |
| SSE quiet | Post a test event from live page keyboard demo; dashboard shows `data-v4-sse-feed` line within seconds. |
| Admin login fails | Dev: `sahara-admin-dev-only`. Prod: use your `ADMIN_PASSWORD_HASH`. |

## Honest Demo vs Live

- **Demo**: simulated call/video, in-memory events, no PSTN/WhatsApp/Muse spend.
- **Live**: requires `SAHARA_MODE=live`, `SAHARA_ALLOWED_PHONES`, vault keys, and production `ADMIN_MASTER_KEY` / password hash — refused otherwise.

After the show: stop the server (`Ctrl+C`) or kill the `PORT=3100` process only.