# Sahara demo runbook: finale day, Sun 13 Dec 2026

Venue: Scaler campus, Electronic City, Bengaluru. Check-in from 7:30 AM in an assigned slot, which Scaler shares 1–2 days before. The day wraps by 8:00 PM. Bring a laptop and charger, government photo ID and the acknowledgement email, which is due by end of Fri 11 Dec (Finale FAQ email, 9 Dec). There are 500 teams, so expect noise. Scaler recommends a headset with a mic.

Freeze rule: **code freeze Sat 12 Dec, 18:00 IST. No deploys or code changes on Sunday.** Only data resets.

---

## 1. Hardware checklist (pack Sat night)

| # | Item | Why | Owner / status |
|---|---|---|---|
| 1 | MacBook + charger + **power strip / extension** | The tables may have one socket | Aman |
| 2 | **USB-C → HDMI adapter** (and a USB-C → VGA if you have one) + 2 m HDMI cable | Projector or judge screen | **[AMAN: check you own one]** |
| 3 | **Phone A, "Papa's phone"**: keypad phone if you can borrow one, else your second phone. Active SIM, charged, **ringer at full, vibrate on, no DND** | The elder phone. Its number must be **whitelisted on Exotel [IF GO]** | **[AMAN: which phone/number?]** |
| 4 | **Phone B, "Rohit's phone"**: smartphone with WhatsApp, open on the Sahara test chat | The family phone | Aman's main phone works |
| 5 | **Mobile hotspot**: a phone with ≥5 GB data left, on a *different* carrier from Phone A if possible | Venue Wi-Fi will be loaded with 500 teams | **[AMAN]** |
| 6 | **Headset with boom mic** (USB or 3.5 mm) | The browser-call fallback in a noisy room. Scaler recommends one | **[AMAN: own one?]** |
| 7 | 3.5 mm audio cable / small Bluetooth speaker | If the projector has no audio, so the room can hear Sahara | Optional |
| 8 | Power bank + cables for both phones | | |
| 9 | USB stick with: the backup MP4, the deck PDF, a 60-s clip | If the laptop dies | |
| 10 | Printed one-pager: QR to the public repo + YouTube link, hero line, 3 numbers | Judges at tables | **[AMAN: only after the GitHub OK]** |
| 11 | ID + acknowledgement email (printed and on phone) | Entry | Aman |
| 12 | Phone stand for Phone B | So the WhatsApp is visible | Optional |

---

## 2. Before Sunday (Fri–Sat)

- [ ] **Fri by 18:00, real-call GO/NO-GO.** Exotel trial signup (needs company + PAN, up to 10 numbers whitelisted by OTP). Whitelist **Phone A, Phone B and a spare**. Run 5 test calls. GO if 5 out of 5 connect, keypad 9 stops, and audio is clear. **[AMAN: signup + OTPs]**
- [ ] WhatsApp: decide whether it's live (Meta Cloud API test number + template) or shown on the dashboard only. Write that decision into the pitch branch.
- [ ] **Docker fresh-clone run** at freeze: `git clone` into a new folder, then `cp .env.example .env`, then `docker compose up`. Confirm demo mode works with **no keys**.
- [ ] Record the **L4 backup video** (about 90 s: call, STOP, WhatsApp, 9-key) on Sat after freeze. Label it on screen as "Recording, 12 Dec". Save it to the laptop desktop, Phone B and the USB stick.
- [ ] Check Sarvam credit balance on Sat. Pre-rendered clips are already cached (`public/clips/hi`, `public/clips/pa`).
- [ ] Laptop: macOS updates **off** till Monday, notifications off (Focus mode), auto-sleep off (`caffeinate -dims` in a terminal), browser bookmarks bar with only the demo URLs, extensions off in the demo profile.
- [ ] Rehearse 10× (see `pitch-scripts.md` §E).

---

## 3. T-60 to T-0 preflight (run before each judging slot)

| T-minus | Step | Pass condition |
|---|---|---|
| **T-60** | Laptop on the **hotspot** (not venue Wi-Fi) and charging. Phones charged above 70% | Wi-Fi icon shows the hotspot name |
| T-55 | In `~/sahara-local/sahara`: `npm run start:all` | Site on its port **[VERIFY: 44320 or 3000 at freeze]** and the voice gateway healthy |
| T-50 | `npm run preflight` then `npm run go-live-check` | All green, or only expected "telephony not configured" warnings **[IF NO-GO]** **[VERIFY what each script checks]** |
| T-45 | Reset demo data: the drawer's **Reset**, or `POST /api/demo/reset` | Family dashboard shows the clean seeded state, with no alerts from rehearsal |
| T-40 | **Warm-up browser call** with the headset: answer, say "हाँ", say "रुको" | STOP fires and the stop line plays in full |
| T-35 | **[IF GO]** warm-up **PSTN call** to Phone A: answer, press 9 | Rings within 8 s; 9 stops instantly |
| T-30 | Check WhatsApp on Phone B: the test message arrived **[IF live]** | Message visible |
| T-25 | Reset demo data again (warm-ups create alerts) | Clean state |
| T-20 | Open windows: **(1)** Stage mode (or `/call` + `/family` side by side), **(2)** the deck in presenter mode, **(3)** the backup MP4 paused at 0:00 in QuickTime. Browser zoom 125% | Cmd-Tab cycles exactly these 3 |
| T-15 | Plug in HDMI and check projector resolution. **Sound check:** play 3 s of a clip through the PA | The back of the room can hear it |
| T-10 | Phone A: ringer full, DND off, screen unlocked or lock-screen answer works. Phone B: WhatsApp chat open, DND off **only for WhatsApp** | |
| T-5 | Run `npm run latency:report` or glance at the gateway log; no errors | |
| T-2 | Drink water. Deck on Slide 1. Phone A in hand | |
| **T-0** | Start: "This is a keypad phone…" | |

---

## 4. Demo order (3-minute slot)

1. **Slide 1** (hero line), with Phone A in hand.
2. **Stakes**, one story or three numbers.
3. **Stage mode → live call** to Phone A, held by a judge. Greeting, disclosure, consent ("हाँ"), first exercise with counted reps.
4. **Judge says "ruko, seene mein dard hai"**. Red STOP, stop line, family alert on the right panel and Phone B.
5. **Keypad 9 beat**: a second short call, judge presses 9. Cut this if past 1:30.
6. **How it works** slide.
7. **Business** slide.
8. **Close**.
9. **Reset** (section 6) while thanking the judges.

5-minute slot: add the judge-chosen pain word after step 4, a Punjabi switch after step 5, and the safety/privacy, validation and Wispr Flow beats (`pitch-scripts.md` §C).

---

## 5. Fallback ladder (drop exactly one level at a time)

| Level | What | When to use it | How to switch (≤5 s) |
|---|---|---|---|
| **L1** | **Live phone call** (Exotel → Phone A) | Default **[IF GO]** | Drawer → "Call Papa" |
| **L2** | **Live browser call** (laptop + headset mic, same Sarvam voice and safety rules) | Default **[IF NO-GO]**. Or L1 doesn't ring in 8 s, or there's no audio in the room | Hand the headset to the judge, then click "Answer the call" on the hero or `/call`. Line: "Same call, same voice, in the browser." |
| **L3** | **Guided / offline mode**: pre-recorded Sarvam clips with the same transcript timing; the safety tester still runs locally | Sarvam slow (>4 s twice) or errors, or the hotspot dies | Drawer → fallback / replay **[VERIFY name: Phase 3 "mid-call fallback" and the old demo desk "Replay" mode]**. Line: "Switching to our pre-recorded voice; same script, same safety rules." |
| **L4** | **Recorded video** (local MP4, labelled "Recording") | Laptop, projector or app failure | Cmd-Tab to QuickTime, or play from Phone B / the USB stick on the judges' screen |

**Rules:**
- Never fake live. If you're on L3 or L4, *say so*.
- The 9-key beat works on L1 and L2. On L3/L4 just say it.
- Judges' typed phrases can always go into the **offline safety tester** (drawer). It's a useful Q&A prop even when the network's down. **[VERIFY it's still in the drawer after the redesign]**

---

## 6. Reset steps (between judges, under 60 s)

1. End any live call (hang up Phone A; close the call in the browser).
2. Drawer → **Reset demo** (or `curl -X POST http://localhost:<port>/api/demo/reset` **[VERIFY method and port]**).
3. Reload Stage mode / `/call` and `/family`. Confirm no red banner and no alerts from the last run.
4. Phone B: if a real WhatsApp went out, leave it (it's proof) but scroll to the bottom.
5. Phone A: back to the home screen, ringer on.
6. Deck back to Slide 1.
7. Every 3rd judge, or every 45 min, re-run the T-40 warm-up call.

## 7. If something weird happens on the day
- App won't start: `npm run start:all` again. If that fails, `docker compose up` (the same app). If both fail, go to L4 and fix during the break. Don't change code; it's frozen.
- Port in use: check what's holding it before killing anything (`lsof -i :<port>`). Only stop Sahara's own processes.
- Sarvam 402 (credits out): L3 for the rest of the day.
- Exotel trial expired (7 days) or the number got un-whitelisted: L2 for the rest of the day.
