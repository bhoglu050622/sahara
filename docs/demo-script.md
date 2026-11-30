# Sahara — YouTube demo script (max 3:00)

**Structure (Start With Why):** 0:00–0:20 = societal + technical *why* only. Then *how* (voice flow, red-flag stop). Then *what* (family dashboard, integrations, ask).

## Pre-recording checklist

- [ ] **Browser:** Google Chrome (latest), not Firefox/Safari (Web Speech `hi-IN`).
- [ ] **Mic:** Chrome site permission → Allow; system mic not muted; test in chrome://settings/content/microphone.
- [ ] **Audio:** Headphones to avoid echo; Sahara speaker **on** (unmuted).
- [ ] **Data:** Fresh sandbox — Family → Dashboard → Reset demo if you used red-flag before, or `POST /api/reset` once.
- [ ] **Viewport:** Record browser at **1280×720** or **1920×1080**; at 800px confirm side panels stack full width.
- [ ] **OBS:** Canvas 1920×1080, 30 fps, browser capture, mic as separate track for clarity.
- [ ] **Accounts:** Landing one-click elder **or** demo phone `+919800011001`, OTP `123456`.

## What Aman says to Sahara (live voice — speak clearly)

| When Sahara asks | Say (Hindi/Hinglish) |
|------------------|----------------------|
| Greeting / ready? | **"Haan ji, chalo."** |
| Pain before? | **"Thoda dard hai."** |
| After exercise 1 — theek laga? | **"Theek hai."** |
| After exercise 2 — theek laga? | **"Haan, theek."** |
| Red-flag drill | **"Seene mein dard ho raha hai."** |

Prefer **spoken** lines on camera; open Practice scenarios only if mic fails.

---

## Shot-by-shot (voiceover + screen)

| Time | Screen | Voiceover (English; short Hindi where natural) | On-screen action |
|------|--------|-----------------------------------------------|------------------|
| **0:00–0:12** | Simple title card (no app UI yet) | "**Why:** After a fracture, parents recover at home in Indore or Nagpur — but there is no physiotherapist in the room. Children are in Udhampur, Pune, or Dubai. Paper sheets get lost; guilt replaces daily check-ins." | Text on card: *India’s elders · alone at home* |
| **0:12–0:20** | Same card or cut to old phone + के pad phone | "**Why we chose voice:** Apps need English, typing, and installs. A normal call in Hindi — *haan ji, thoda dard* — is how Tier-2 Bharat already talks. No screen required." | Icon: phone + voice wave · *Hindi · no app* |
| 0:20–0:28 | Landing `/` hero | "**This is Sahara** — built on that belief: a morning coach that speaks, listens, and tells the family when something sounds wrong. Not a doctor." | Scroll hero; today card visible |
| 0:28–0:40 | **बुज़ुर्ग के रूप में आज़माएँ** (skip long signup on video; optional cutaway: signup OTP `123456`) | "**How:** One tap as Taya ji. Sahara rings — voice first, no keys in Docker." | Green elder button → `/elder/session?start=1` |
| 0:40–0:48 | Session ringing | "She asks if I'm ready. I accept — mic live." | **Accept · उठाएँ**; speaker on |
| 0:48–1:08 | Active call, 2 exercises | "**How the session works:** pain first, chair sit-to-stand, *theek laga?* after each rep. I answer in Hindi by voice." | Speak table lines; show listening / IVR chips |
| 1:08–1:28 | Red-flag halt | "**How safety works:** I say *seene mein dard* — she **stops**, does not play doctor, and flags family." | Say chest pain OR Practice → Red-flag; **SAFETY HALT** |
| 1:28–1:38 | Call ended | "Session saved in sandbox." | End screen |
| 1:38–1:52 | **परिवार डैशबोर्ड** | "**What the family gets:** Rohit sees the urgent alert — dashboard, not another PDF." | One-click family demo → `/family` |
| 1:52–2:08 | `/family/whatsapp` | "WhatsApp thread with a quick reply: *Main abhi call kar raha hoon*." | Tap quick reply |
| 2:08–2:22 | `/family/settings/integrations` | "**What under the hood:** exact telephony and Meta payload shapes — demo mode, no secrets in git." | Expand one tab |
| 2:22–2:50 | Optional montage: onboarding 10s, market one-liner on title card | "**What we're building toward:** subscriptions for NRIs, clinic discharge QR, Exotel mornings in Tier-2." | Fast cut or voice-only over landing |
| 2:50–3:00 | Landing + terminal `docker compose up` | "Start with why elders matter. Clone, `docker compose up`, localhost — **Sahara**, daily कसरत, family को भरोसा. Dhanyavaad." | End card + repo URL |

---

## YouTube metadata

**Title (≤100 chars):**  
`Why voice for India's elders at home | Sahara — Hindi exercise calls + family WhatsApp`

**Description:**
```
Start with why: parents recover after fracture at home while children work in other cities. Apps need English and typing — voice on an ordinary phone does not.

Sahara (सहारा) is the how: Hindi morning coach, red-flag stop (e.g. seene mein dard), WhatsApp for family.

Run locally (no keys):
  docker compose up --build
  http://localhost:3000

Demo elder: +919800011001 · family: +919800011002 · OTP 123456

Not medical advice. Sandbox only.

Scaler × Wispr · Build for Bharat
```

**Tags:** elder care, why voice, Hindi, Tier 2 India, home exercise, WhatsApp family, fracture recovery, Build for Bharat, Sahara