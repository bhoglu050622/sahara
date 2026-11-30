---
title: Sahara Pitch Deck
---

# Slide 1 — Sahara · सहारा

Daily Hindi voice exercise calls for elders, on any phone.

Scaler × Wispr Build for Bharat · Round 2 · Healthcare access

Hook: *"Namaste Taya ji, main Sahara bol rahi hoon. Aaj ke 10 minute ki kasrat karein?"*

---

# Slide 2 — Problem

- **Persona:** Shyam Sundar Prasad (72, Indore Vijay Nagar, knee OA) & Rohit (bhatija, Army, Udhampur).
- Clinic physio is costly and hard to reach; home exercise sheets abandoned in 1–2 weeks.
- Apps need smartphones, English, and remembering to open them.
- Distant children lack daily visibility without nagging calls.

---

# Slide 3 — Solution

- Outbound morning call — works on a ₹1,000 keypad phone.
- Hindi/Hinglish coach: pain check → 4 condition-specific exercises → *Theek laga?* after each.
- Red-flag stop + *Ruk jaiye, baith jaiye* + 108 reminder + urgent WhatsApp.
- Family WhatsApp summary + dashboard calendar, pain trend, transcripts.

---

# Slide 4 — Architecture

Phone / browser Web Speech → TypeScript engine (`intents.ts` + `engine.ts`) → Provider layer (Twilio/Exotel, Meta/Twilio WhatsApp, OpenAI) → JSON store + dashboard.

Built-in: mock phone OTP sign-up, elder + family apps, Devanagari normalization, voice-first Web Speech (`hi-IN`) with keypad fallback, 8s silence check-in, family sandbox Integrations log for Twilio/Meta wire proofs.

Demo: `docker compose up` with zero keys; landing one-click elder voice session for evaluators.

---

# Slide 5 — Users

- **Elder:** 60–80, knee/back pain or post-fracture rehab, Tier 2/3 cities, phone-first.
- **Buyer:** Adult children 28–48 in metros / defence / NRI — WhatsApp-native, pays for peace of mind.
- **Channel:** Ortho clinics & physiotherapists recommending home exercise adherence.

---

# Slide 6 — Market size

**Cited base:**

- ~149M Indians aged 60+ in 2022 (UNFPA India Ageing Report 2023 / NSO Elderly in India).
- 22–39% knee OA prevalence in adults 50–60 (Pal et al., Indian Journal of Orthopaedics, 2016).
- ~1.15B wireless subscribers (TRAI); ~500M+ WhatsApp users in India (industry estimates).

**[Estimate] sizing:**

- TAM: ~40M elders × ₹2,400/yr ≈ ₹9,600 Cr/yr.
- SAM: ~6M elders with distant children × ₹2,400/yr ≈ ₹1,440 Cr/yr.
- SOM (24 mo): 25,000 families + 50 clinic partners ≈ ₹6 Cr ARR.

---

# Slide 7 — Dependencies & fallbacks

| Dependency | Risk | Fallback |
| --- | --- | --- |
| Twilio / Exotel voice | PSTN cost, outage | Dual adapter; domestic SIP; browser demo at ₹0 |
| WhatsApp (Twilio / Meta) | Pricing, templates | Dual adapter; SMS for urgent; mock inbox |
| STT/TTS | Accent, cost | Web Speech; Sarvam/Whisper; DTMF keypad |
| OpenAI polish | Cost/latency | Deterministic templates — LLM optional |
| Docker / JSON store | Concurrency | SQLite/Postgres behind `store.ts` |

---

# Slide 8 — Unit economics [Estimate]

- Price: ₹199–₹299/mo via UPI AutoPay.
- COGS (~160 min/mo calls): telephony ₹55–80, STT/TTS ₹10–20, WhatsApp ₹3–8, infra ₹5 → total ₹75–115/mo.
- ~55–65% gross margin at ₹249/mo with pre-recorded Hindi exercise audio.

---

# Slide 9 — Launch plan

- **Phase 0 (Jamshedpur):** Physio sign-off; 30–50 families via clinics/RWA; >65% 14-day completion.
- **Phase 1:** Full IVR webhooks + UPI early bird ₹199/mo.
- **Phase 2:** Hospital discharge bundles in Tier 2 cities; physio portal.

---

# Slide 10 — Working today

- Next.js prototype, 123+ Vitest tests, one-command Docker, Judge Demo autoplay, Provider Event Log, WhatsApp mock + dashboard.

**Try it:** `docker compose up` → http://localhost:3000 → **Try the judge demo, no keys needed**.