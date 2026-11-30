# Sahara pitch deck (text)

`docs/pitch-deck.pdf` is the source of truth. This file is its text, slide by slide, for
reading and search. Sources are cited on the slides themselves.

# Slide 1 — Sahara
A Hindi voice that calls your parent every morning, guides their recovery exercises, and tells
you the moment something sounds wrong.
Aman Bhogal, solo builder · github.com/bhoglu050622/sahara · `docker compose up`

# Slide 2 — Why this matters
After discharge, recovery moves home, and often no one younger is there to help.
- 149M Indians aged 60+ in 2022, projected 347M by 2050 (UNFPA & IIPS, India Ageing Report 2023).
- 26% of Indians 60+ live alone or only with a spouse (LASI Wave 1, 2017–18).
- Discharge brings an exercise sheet; then it's up to the patient. Children in other cities
  can't check in every morning. Most health apps need English, typing and an install.

# Slide 3 — Our insight
Sahara doesn't ask elders to learn an app. It talks to them, in Hindi.
- **Voice, not typing:** Sahara speaks and listens. Tap buttons and a keypad are the backup.
- **Hindi first:** understands "haan ji", "thoda dard", "bas". Hindi is the mother tongue of
  52.8 crore Indians (Census 2011).
- **Nothing to install:** today a browser tab; next, an ordinary phone call.

# Slide 4 — How it works
Every morning, one short call ends with an update for the family.
1. Calls and greets by name: "Namaste Taya ji, main Sahara bol rahi hoon."
2. Asks about pain first: kam, thoda or bahut. High pain, gentler moves.
3. Guides 4 chair-safe exercises, counts every rep aloud, asks "theek laga?"
4. Logs it and tells the family: pain before and after, plus a WhatsApp summary.

# Slide 5 — Safety by design
If an elder says "seene mein dard", the session stops at once and family is alerted.
- **Hear:** detects a red flag, even when speech is unclear.
- **Stop:** halts the exercise. No diagnosis, no advice.
- **Alert:** urgent WhatsApp quotes the elder's exact words.
- **Reply:** family taps "Main abhi call kar raha hoon".
Also stops on breathlessness, dizziness, a fall or bleeding. The elder sees a red banner and a
112 button. Coach, not doctor: every message is signed "exercise coach, doctor nahi".

# Slide 6 — The family side
Family follows every session from another city and answers alerts in one tap.
- WhatsApp: daily summaries, urgent alerts and a one-tap reply.
- Dashboard: open alerts, pain trend and call transcripts.

# Slide 7 — Architecture
One Next.js app, with every outside provider behind a swappable adapter.
- Voice layer: Web Speech hi-IN / en-IN, keypad fallback.
- Conversation engine: rule-based intents and red-flag stop. Red flags never wait on an LLM
  or the network.
- Adapters (sandbox): telephony (Exotel, Twilio), WhatsApp (Meta Cloud API, Twilio), optional
  OpenAI-compatible LLM, summary builder (Hinglish templates), JSON session store on a Docker volume.
- Zero keys needed; each adapter logs the exact request it would send live.

# Slide 8 — Dependencies: voice
Voice is free in the browser today. A real phone call needs an Indian carrier.
- Web Speech API: free in Chrome and Edge; behaviour varies by browser. Fallback: tap and keypad.
- Exotel (planned): rate not public, plans from ₹9,999 + GST; TRAI consent rules.
- Twilio Voice: blocks calls from +91 numbers since Aug 2024; Exotel is the India carrier.
- Illustrative: a 10-minute daily call at ₹0.38/min ≈ ₹114 per elder a month, before speech-AI costs.

# Slide 9 — Dependencies: messages and AI
Messages cost paise per family, and nothing critical depends on an LLM.
- WhatsApp Cloud API: ₹0.115 per utility message; templates need Meta approval. Fallback: in-app inbox.
- OpenAI gpt-4o-mini (optional): ≈ ₹0.02 per summary. Fallback: fixed Hinglish templates.
- Next.js and Docker: open source. The JSON file store is for demos only; next is a managed database.
- Per family, per month: 30 WhatsApp summaries ≈ ₹3.45, plus 30 optional LLM polishes ≈ ₹0.60.

# Slide 10 — Built in this hackathon
A working product, not a mockup.
- Silence: asks again after 8 s; ends politely after two.
- Mishearing: repeats once, then offers the keypad.
- High pain: switches to a gentle routine.
- Red flag: stops, even on unclear speech, and shows the elder a safety banner.
- Cut-off reps: not counted if stopped mid-count.
Shipped: mock phone-OTP sign-up and onboarding, elder voice session, red-flag halt, urgent
WhatsApp with quick reply, family dashboard, Hindi/English UI, one-command Docker start.

# Slide 11 — Users, market and launch
Start with one city's clinics, and let children in other cities pay.
- The elder: healing at home after a fracture or joint pain. The family: an adult child in
  another city, the payer.
- ~39M elders live alone or only with a spouse (our estimate: 26% × 149M).
- Launch: pilot with one clinic (QR code on the discharge sheet), family pays monthly
  (test ₹199–299, unvalidated), grow clinic by clinic.
- No users, revenue or partners yet.

# Slide 12 — What's next
Put Sahara on a real phone line and test it with real elders.
- 30 days: Exotel morning calls to a few consenting families; measure Hindi speech accuracy.
- 60 days: DPDP-ready consent and deletion, approved WhatsApp templates, SMS fallback.
- 90 days: a physiotherapist signs off routines; test Sarvam or Bhashini for Marathi.
सहारा, so no one recovers alone.
