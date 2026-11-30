# Sahara — hackathon demo script (~10 min, matches pitch deck)

**Deck order:** hook + landing → problem → elder session → safety + WhatsApp → family dashboard + language → architecture + integrations → dependencies → build proof → market/GTM → next steps.

## Pre-recording checklist

- [ ] **Server:** `docker compose up --build` or `PORT=43124 npm start` after `npm run build` (restart if auth buttons stay disabled on a stale process).
- [ ] **Browser:** Google Chrome (latest); allow microphone for voice demo.
- [ ] **Language:** Show **हिंदी | English** in the header on landing, then switch once on family chrome (deck slide 5).
- [ ] **Data:** Reset sandbox if you already fired a red-flag — Family dashboard → reset, or `POST /api/reset`.
- [ ] **Viewport:** 1280×720 or 1920×1080; elder grid stacks below 1024px width.
- [ ] **Demo phones:** Elder `+919800011001` · family `+919800011002` · OTP `123456`.

## Slide 1 — Hook + team (0:00–0:45)

| Screen | Say |
|--------|-----|
| Landing `/` with **हिंदी** UI and language toggle | "I'm Aman — solo builder on Sahara · सहारा: a morning Hindi coach on the phone elders already use, and WhatsApp when something sounds wrong. Voice-first daily कसरत, family को भरोसा." |

## Slide 2 — Why / problem (0:45–1:30)

Voice only on title card or B-roll of home phone.

- After discharge, elders recover at home; children are in other cities.
- Apps need English and typing — skipped on keypad phones.
- **149M** Indians **60+** (UNFPA India Ageing Report **2023**) — the gap is daily check-ins, not another PDF.

## Slide 3 — Solution + elder session (1:30–3:00)

| Screen | Say |
|--------|-----|
| `/elder/session?start=1` — phone UI + transcript | "Four steps: schedule → Hindi dialogue → session log → family digest. Sahara greets by name, asks pain, runs chair-safe reps with *theek laga?* Mic first; keypad backup." |

**Speak to Sahara:** "Haan ji, chalo." · "Thoda dard hai." · "Theek hai." after reps.

## Slide 4 — Safety (3:00–4:15)

| Screen | Say |
|--------|-----|
| Red-flag halt on elder session | "I say *seene mein dard* — session **stops**. Coach, not doctor. No diagnosis." |
| `/family/whatsapp` — quick reply tapped | "Family gets urgent WhatsApp; child taps **Main abhi call kar raha hoon**. Everything here runs in the sandbox, no live keys needed." |

## Slide 5 — Family + language (4:15–5:15)

| Screen | Say |
|--------|-----|
| `/family` dashboard | "Pain trend, calendar, last session — no chasing PDFs." |
| Header **हिंदी \| English** | "UI switches today; regional languages are listed coming soon — same hooks for voice locale." |

## Slide 6 — Architecture + integrations (5:15–6:15)

| Screen | Say |
|--------|-----|
| `/family/settings/integrations` | "Web Speech hi-IN/en-IN in browser; Next.js app; Exotel/Twilio and WhatsApp Cloud payload mirrors; LLM summaries mockable. `docker compose up` — no vendor secrets in repo." |

## Slides 7–10 — Narration (6:15–9:30)

- **Dependencies:** approximate public pricing; Web Speech fallback, SARVAM/Bhashini, carrier DLT risk.
- **Built this hackathon:** silence, keypad, high pain and red-flag handling; Hindi/English UI; responsive elder layout.
- **Market/GTM:** Tier-2 clinics, RWAs, NRI payers — TAM/SAM/SOM labelled **[assumption]** in deck; no fake traction.
- **Next 30/60/90:** real Exotel pilot, regional STT, three clinic partners.

## Close (9:30–10:00)

Landing + optional terminal `docker compose up`.

"Dhanyavaad — clone, run local, try elder and family demos. Sahara keeps family in the loop."

## YouTube metadata (optional cut-down)

**Title:** `Sahara hackathon demo — Hindi voice coach + family WhatsApp (हिंदी | English UI)`

**Description:** Matches deck slide order; cites UNFPA 2023 for 149M 60+; sandbox OTP 123456; not medical advice.