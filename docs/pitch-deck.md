---
title: Sahara Pitch Deck
---

# Slide 1 — Why · elders recover at home alone

After a hip or knee fracture, millions of Indians heal in a Tier-2 bedroom — not beside a daily hospital physiotherapist. Parents in Indore, Lucknow, or Vijayawada get a discharge sheet, follow it for days, then let it slide under the pillow.

Their children serve in Udhampur, pull IT night shifts in Bengaluru, or build careers in Dubai. Morning calls become weekly guilt. Adherence dies quietly; deconditioning and falls follow.

When chest tightness or dizziness appears, there is often no one in the room who knows. **We start here:** recovery at home should not mean invisible risk.

---

# Slide 2 — Why · voice beats apps here

Home exercise tools today demand smartphones, English labels, passwords, and fine motor typing. That excludes the parent on a ₹1,000 keypad phone who never used WhatsApp typing.

Tier-2 Bharat already solves life by **voice**: *haan ji*, *nahi*, *thoda dard hai*. No install, no app store, no literacy test — just a ring and a familiar language.

Our conviction: put coaching on the **ordinary phone they answer every day**, in Hindi, with keypad and button fallbacks. Technology should bend to the elder, not the reverse.

---

# Slide 3 — How · morning voice session

Sahara calls at the hour the family sets. She greets by name, asks pain and mood, then walks chair-safe reps — sit-to-stand, ankle pumps, back-friendly sets — seeded from onboarding condition.

The elder answers by voice; the engine classifies हाँ, नहीं, numbers, and pain phrases through a TypeScript state machine shared by browser demo and future Exotel webhooks.

If speech recognition fails, large taps, typed Hindi, keypad mode, DTMF 1-2-3, and an eight-second silence path still complete the session. Listening must never block movement.

---

# Slide 4 — How · safety stops & family signal

When phrases like *seene mein dard*, severe breathlessness, a fall, or sharp new pain appear, Sahara **halts** — no further repetitions, calm reassurance, guidance to seek emergency care and dial 112.

She does not diagnose or prescribe. Urgent WhatsApp and a red dashboard state reach the child in seconds; one-tap reply: *Main abhi call kar raha hoon*.

Judges see this path in Playwright: IVR **SAFETY HALT**, family alert, integration payload in sandbox — behaviour first, billing later.

---

# Slide 5 — What · Sahara

**Sahara (सहारा)** packages that why and how into a product: proactive Hindi voice कसरत for the elder, daily visibility for the family.

WhatsApp summaries, pain trends, session calendar, transcript, mock OTP auth, one-click बुज़ुर्ग demo on landing, family dashboard, integrations page showing real Twilio, Exotel, and Meta JSON shapes without committed secrets.

Namaste Taya ji, main Sahara bol rahi hoon. Scaler × Wispr · Build for Bharat · Healthcare · November 2026.

---

# Slide 6 — What · who we serve

**Elder** Shyam Sundar Prasad, seventy-two, Vijay Nagar Indore — chronic knee pain, wants spoken guidance while seated.

**Family buyer** Rohit, bhatija posted Udhampur — subscribes for proof Taya ji moved today and instant urgent signal, not another untracked phone call.

**Channel** orthopaedic physiotherapist at discharge — extends the home programme with QR, not competing for clinic revenue.

Wedge: post–fracture and knee cohorts in Tier-2 where the child lives elsewhere.

---

# Slide 7 — What · market

Roughly 149 million Indians aged sixty-plus (UNFPA 2023). **TAM [assumption]:** forty million phone-owning elders willing ~₹2,400 per year → about ₹9,600 crore.

**SAM:** six million elders whose primary child is in another city → about ₹1,440 crore at same willingness.

**SOM (24 months):** twenty-five thousand paying families plus fifty clinic B2B2C partners → about ₹6 crore ARR. TRAI wireless and WhatsApp penetration ground the funnel; ARPU validated in pilots, not asserted as census.

---

# Slide 8 — What · business model

B2C family subscription ₹199–299 per month per elder: daily call minutes, WhatsApp, dashboard seats, red-flag alerts.

B2B2C clinic revenue share ₹80–120 per patient per month for adherence reporting, branded discharge materials, and monthly export for the doctor visit.

Upsell extra family logins and printable reports. At ten thousand active elders, model ₹120–180 fully loaded delivery cost against ₹249 blended ARPU.

---

# Slide 9 — What · competition & moat

Fitness apps: English UI and scroll UX — Sahara is conversational Hindi on any phone.

Unstructured family calls: no pain log or completion proof — Sahara records both.

Home nurse: ₹15,000 or more monthly — Sahara is software plus telephony at a fraction.

Hospital tele-rehab: appointment slots — Sahara outbound every morning.

Moat: Hindi intent catalogue, red-flag taxonomy, India telephony and WhatsApp adapters, adherence data improving prompts over time.

---

# Slide 10 — Dependencies · voice

Browser STT costs zero in prototype; Safari is weak — fall back to tap, type, DTMF, silence timer.

Production STT via Wispr Flow or Sarvam: usage per minute; access risk — self-hosted Whisper or pure keypad.

TTS via Web Speech today; Sarvam, Bhashini, or Grok in production; cache Hindi rep audio if APIs lag.

Voice latency is primary UX risk; mitigated with pre-recorded cues per condition.

---

# Slide 11 — Dependencies · comms & data

Exotel and Twilio roughly fifty paise to one rupee per minute; dual provider plan; browser demo always works without PSTN.

WhatsApp Cloud roughly thirty to eighty paise per conversation; template approval delay — SMS for urgent, in-app family inbox meanwhile.

Light LLM for summaries — Hindi templates on downtime. JSON persistence now, Postgres later without engine rewrite.

---

# Slide 12 — Trust · not a doctor

Coach only — never diagnosis, prescription, or medical device claim in this scope. Repeated copy on 112 and emergency rooms.

DPDP 2023: OTP consent, elder WhatsApp opt-in, invite-code family linking, transcript minimisation, privacy policy before paid pilots.

Family quick-reply today; human callback workflow on roadmap.

---

# Slide 13 — Plan · go-to-market

Months one to three: physiotherapy pilots in Indore and Nagpur via discharge QR; RWA senior-colony demos; NRI groups sponsoring parents in India.

Months four to six: Indian Exotel numbers, approved Meta templates, Sarvam or Grok voice on PSTN, clinic adherence dashboard.

Priority: physician and physio referral, then NRI word of mouth, then measured Hindi creative on Meta and YouTube.

---

# Slide 14 — Plan · traction & 90 days

**Shipped now:** mock OTP, onboarding, responsive elder session, collapsed practice scenarios, red-flag halt, family WhatsApp quick reply, integrations sandbox.

Day thirty: fifty elder–family pairs and Net Promoter Score. Day sixty: one hundred PSTN calls per day, under five percent keypad fallback.

Day ninety: three paying clinics, fifty thousand rupees MRR. North stars: session completion, pain trend, family weekly actives.

---

# Slide 15 — Team & ask

Aman Bhogal leads product and engineering — elder and family apps, Hindi conversation engine, telephony and WhatsApp mocks, Docker one-command evaluator demo.

**Ask:** Build for Bharat mentorship; Wispr voice ecosystem intro; Exotel or Meta BSP for templates; two hospital physio pilot slots in MP or Maharashtra.

Try tonight: `docker compose up`, बुज़ुर्ग के रूप में आज़माएँ, OTP **123456**.

---

# Slide 16 — Thank you

**Start with why** elders recover alone. **Build how** voice and safety behave. **Deliver what** families can subscribe to.

Sahara · सहारा — कसरत on the phone; भरोसा on WhatsApp. Dhanyavaad.