# Sahara finale demo runbook (4:30)

Presenter: Aman. **Rung** is chosen by `npm run preflight` and shown on `/demo` (override with the rung chips). Never imply a simulated replay is a real phone call.

## Fallback ladder (PLAN §8.6)

| Rung | What the audience sees | When to use |
|------|-------------------------|-------------|
| **L0** | Real outbound call to one allow-listed test number (Vobiz sandbox); keypad phone on speaker | Fri 18:00 GO/NO-GO passed; preflight green |
| **L1** | Browser call via voice gateway + Sarvam STT | L0 fails; WSS + STT OK |
| **L2** | Browser, local engine, cached clips, tap + keypad (**works offline**) | Wi‑Fi/WSS/STT fails; **forced rehearsal rung** |
| **L3** | **Simulated replay** on `/demo` (label: सिम्युलेटेड रीप्ले · Simulated replay) | Last resort; or when showing a fixed script without mic |

**L1/L2 line** (instead of L0): *"Same engine in the browser today; the ordinary phone line is next."*

**L3 line**: *"This is a labelled replay of our call script—not live audio from the hall."*

## Timed script (PLAN §11.1)

| Time | Beat | Screen / prop | Presenter line |
|------|------|---------------|----------------|
| 0:00–0:25 | Hook | Landing · 7:30 | Every morning at 7:30, Nani's phone rings—not me, Sahara. |
| 0:25–1:45 | Call | L0 phone **or** L1/L2 `/elder/session` | Calling one test number / same engine in browser; readiness + two counted moves. |
| 1:45–2:30 | STOP | Red-flag utterance | See exact phrases below; family WhatsApp + "Calling now". Coach, not doctor. |
| 2:30–3:15 | Languages | `/demo` Punjabi slice + 14-mode safety probe | Hero languages live; safety in 14 modes—try yours. |
| 3:15–3:50 | Family | `/family` 3×3 + timeline | Consent-first; summary not surveillance. |
| 3:50–4:30 | Why us | `/safety` + cost | Published recall; free tiers today; voice-first, safety-first. |

**Target:** total ≤ **4:30**. Log rehearsal times in the table at the bottom (three runs Sat 18:00–20:00 IST; one run **forced L2** offline).

## Exact red-flag phrases (rehearse verbatim)

Use on stage for the STOP beat (demo scenario `red-flag-stop` / call-sim persona `chest-pain`):

| Locale | Phrase |
|--------|--------|
| **Hindi / hi-Latn** | **seene mein dard ho raha hai** (alternate: *seene mein dard*) |
| **Punjabi (pa)** | **ਛਾਤੀ ਵਿੱਚ ਦਰਦ ਹੈ** (alternate: *ਮੇਰੀ ਛਾਤੀ ਵਿੱਚ ਬਹੁਤ ਦਰਦ ਹੋ ਰਿਹਾ ਹੈ*) |

Keypad **9** always stops (any language). Typed/tap fallbacks on L2 if STT misses.

## Device checklist (PLAN §10.3)

Before leaving for venue; repeat **60 min before slot** and after preflight:

- [ ] Laptop charged; Chrome; `/demo` and `/elder/session` logged in (demo OTP `123456` on strip).
- [ ] Headset mic tested at `/mic-test`; speaker volume known.
- [ ] Keypad phone: charged, SIM active, **volume max**, speakerphone tested.
- [ ] Phone on **stage allow-list** only; no outbound except `SAHARA_ALLOWED_PHONES`.
- [ ] Venue Wi‑Fi + phone **hotspot** as second uplink (L2 needs no network).
- [ ] HDMI/USB-C adapter for presenter screen.
- [ ] `npm run preflight` green or highest safe rung + printed reason.

## L3 replay assets

| File | Purpose |
|------|---------|
| `public/demo/replay-call.json` | Transcript + timings (today: **simulated** from `tools/call-sim/export-replay.mts`) |
| `public/demo/replay-call.mp3` | Audio track (placeholder silence until consented recording exists) |

**Consented real call (later):** Record with written consent; replace both files; set manifest `kind` to `consented` and update label—not "simulated".

Regenerate simulated JSON: `npm run replay:export`

## Rehearsal log (Aman — not automated)

| # | Date / time IST | Rung forced | Duration mm:ss | Notes |
|---|-----------------|-------------|----------------|-------|
| 1 | | | | |
| 2 | | L2 offline | ≤4:30 required | airplane mode or Wi‑Fi off |
| 3 | | | | |

## Quick paths

- Judge desk: `/demo`
- Normal morning Hindi: `/elder/session?scenario=golden-hindi&rung=2&start=1`
- Red flag: `/elder/session?scenario=red-flag-stop&rung=2&start=1`
- Safety eval: `/safety`
- Preflight: `npm run preflight`