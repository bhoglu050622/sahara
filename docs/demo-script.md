# Sahara demo video script (≤ 3:00)

**Target runtime:** 2:45 (hard cap 3:00)  
**Recording:** Chrome on desktop, Short demo ON, Dashboard → Reset demo before record.

## Shot list

| Time | Screen | Action | Voiceover |
| --- | --- | --- | --- |
| 0:00–0:20 | Home `/` | Hero, Today card, **Demo mode: key not set**, Judge Demo CTA | Meet **Sahara** — daily Hindi exercise calls for elders in Tier 2 India. Parents with knee pain live in Jamshedpur while children work far away. No app: a morning phone call + WhatsApp to family. Runs with `docker compose up` and zero API keys. |
| 0:20–0:45 | Setup `/setup` | Taya ji profile, toggle condition, **Hear it** (3s Hindi) | Family sets salutation, language, call time, condition, family WhatsApp once. Hear the greeting — every condition maps to four safe exercises. Sahara coaches; it never plays doctor. |
| 0:45–1:30 | Call `/call` | **Judge Demo → Happy Path** or Accept + haan/thoda; show counting, intent badges, IVR bar; end 4/4 | Sahara calls at 7:30. Browser uses Web Speech `hi-IN` with tap, text, keypad fallbacks. Checks pain, guides four exercises, counts aloud, asks after each. High pain would switch to gentle routine. |
| 1:30–2:00 | Call | **Red-Flag Stop** demo → chakkar; cut to keypad misheard ×2 | Safety first: chakkar, chest pain, breathlessness, fall, sharp pain → *Ruk jaiye, baith jaiye* + urgent WhatsApp. After two mishears, DTMF keypad: 1 haan, 2 na. |
| 2:00–2:30 | WhatsApp + Wire log | Scroll summary + alert; ticks animate; open **Provider Event Log** (TwiML + Meta JSON) | Rohit gets Hinglish updates and red alerts. Mock mode is local; Event Log shows exact Twilio TwiML and Meta Cloud API payloads with `.env` keys. |
| 2:30–2:50 | Dashboard `/dashboard` | Calendar, pain trend, acknowledge alert, transcript; end on repo card | Dashboard shows adherence, pain before/after, transcripts, alert ack. One command: `docker compose up`. Thanks for watching Sahara. |

## Pre-flight checklist

- [ ] `docker compose up --build` healthy on `:3000`
- [ ] Reset demo on Dashboard
- [ ] Short demo ON
- [ ] Do Not Disturb, bookmarks hidden, 1280×720 or 1440×900