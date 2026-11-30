# Slide 1

## Sahara · सहारा — voice कसरत, family को भरोसा

:::shot
landing-hi-2x.png
:::

- Daily Hindi phone coach for elders healing at home; WhatsApp alerts for children in other cities.
- **Why:** recovery happens on the pillow, not in an English-first app.
- **Builder:** Aman Bhogal — product, voice flow, full stack (solo this hackathon).
- Screenshot: landing with **हिंदी | English** switcher in the header.

# Slide 2

## Why now — invisible risk after discharge

- Hospital sends elders home with paper sheets; children cannot ring every morning from Udhampur or Dubai.
- Apps need installs, typing, and English — skipped on keypad phones and low-literacy households.
- Coaching must meet elders where they are: spoken Hindi on the handset they already trust.
- **149M** Indians aged **60+** (UNFPA India Ageing Report **2023**) — largest ageing cohort in our lifetime.

# Slide 3

## Solution — one voice-first daily call

:::shot
elder-session-2x.png
:::

- Sahara rings on schedule, greets by name, checks pain, runs chair-safe reps with *theek laga?*
- **Step 1** schedule · **Step 2** Hindi dialogue · **Step 3** log session · **Step 4** family digest.
- Browser demo mirrors telephony; keypad and practice panel are fallbacks when mic fails.
- Screenshot: phone UI plus live transcript — **coach, not doctor**.

# Slide 4

## Safety by design — stop, alert, consent

:::shot
elder-red-flag-2x.png
:::

:::shot2
family-whatsapp-reply-2x.png
:::

- *Seene mein dard* or red-flag phrases **halt** the session immediately — no diagnosis.
- Family gets urgent WhatsApp plus dashboard alert; child taps **Main abhi call kar raha hoon**.
- DPDP consent on signup; sandbox for judges without live API keys.
- On-screen: **SAFETY HALT** plus WhatsApp quick-reply (see right).

# Slide 5

## Family side — see, reply, switch language

:::shot
family-dashboard-2x.png
:::

:::shot2
language-menu-2x.png
:::

- Dashboard: pain trend, calendar, last session summary — no PDF chase.
- Daily WhatsApp digest; one-tap urgent replies when red-flag fires.
- **हिंदी | English** UI today; regional languages listed as **coming soon** (same voice locale hooks).
- Screenshot: family dashboard · header language control visible on marketing and in-app chrome.

# Slide 6

## Architecture — adapters, sandbox, one compose file

:::shot
integrations-2x.png
:::

- **Browser + app:** Web Speech `hi-IN`/`en-IN` · Next.js session APIs.
- **Adapters:** Exotel/Twilio + WhatsApp Cloud payload mirrors; LLM summaries mockable.
- **`docker compose up`** — demo OTP, no vendor secrets in git (integrations screenshot →).

# Slide 7

## Third-party dependencies — cost, risk, fallback

:::table
| Dependency | Unit cost (approx.) | Risk | Fallback |
| Web Speech STT/TTS | ₹0 | Chrome; uneven hi-IN | Keypad + typed IVR |
| Cloud voice APIs | credits [approx.] | quota / latency | Web Speech fallback |
| Exotel / Twilio | ~₹0.5–2/min [approx.] | DLT templates | Browser demo first |
| WhatsApp Cloud | ~₹0.3–1/msg [approx.] | template approval | SMS [not built] |
| LLM summaries | ~₹0.1–1/call [approx.] | tone drift | Rule-based digest |
:::

- All costs marked **approximate** from public price pages — not contracted rates.
- Hackathon build runs **without** live telephony or Meta keys; adapters are interface-tested only.

# Slide 8

## What we built and tested this hackathon

- **Shipped:** elder session, red-flag halt, family dashboard, WhatsApp sandbox, OTP, i18n, integrations, `compose.yaml`.
- **Tests:** **144** automated tests (vitest) — auth, call flow, i18n, safety, APIs.
- **Edge cases:** silence/timeouts, keypad fallback, high pain reporting, red-flag stop, locale cookie sync.
- **Hard parts:** reliable `hi-IN` Web Speech, elder layout under 1024px, bilingual UI vs voice locale.

# Slide 9

## Users, market, go-to-market (compact)

- **Personas:** elder in Tier-2 home rehab; NRI/bhatija payer; physio clinic discharge coordinator.
- **TAM [assumption]:** 40M elders with smartphone + child elsewhere × **₹2,400/yr** ≈ **₹9,600 Cr**.
- **SAM [assumption]:** ~6M post-fracture elders ≈ **₹1,440 Cr**; SOM 25k families ≈ **₹6 Cr ARR**.
- **GTM [assumption]:** clinic QR, RWAs, NRI ads; **₹199–499/mo** family plan.

# Slide 10

## Next 30 / 60 / 90 days

- **30d:** Exotel morning-call pilot with one Indore clinic; record real `hi-IN` utterances for eval set.
- **60d:** Marathi / Punjabi STT experiments via Sarvam; family digest templates in English for NRIs.
- **90d:** 3 clinic partners, weekly pain report PDF optional export, DPDP audit checklist for prod keys.
- **Close:** Elders matter at home — **Sahara** is the daily call keeping family in the loop.