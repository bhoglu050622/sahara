# Sahara demo video script (≤ 3:00)

**Target runtime:** 2:50 (hard cap 3:00)  
**Recording:** Chrome on desktop at 1440×900 (or 1280×800). Before recording: Dashboard → **Reset demo**, so the tour starts from clean data.

The backbone is the **90-second judge tour** (`/tour`): it tells the whole story on one screen, so the video needs few cuts. The rest shows depth: the personas, the payloads, and setup.

## Shot list

| Time | Screen | Action | Voiceover |
| --- | --- | --- | --- |
| 0:00–0:12 | Home `/` | Hold on the hero: the stat line, then the dark **How it works without keys** panel. Hover **Start the 90-second judge tour**. | About 149 million Indians are over sixty. Many have knee pain and a doctor's advice to exercise daily, while their children work far away. Meet Sahara: a daily Hindi exercise call on any phone. |
| 0:12–0:22 | `/tour`, chapter 1 | Click the CTA. The tour starts and the problem caption shows. | This tour is live, not a video. It runs our real conversation engine and APIs with zero API keys. |
| 0:22–0:55 | Tour, chapter 2 (phone pane lit) | Let it play: ringing → answered → pain question → exercise 1 counting. | At 7:30 Sahara calls Taya ji in Jamshedpur. It asks about pain first, then counts every rep aloud and checks in after each exercise. On a real phone this is the same call over Twilio or Exotel. |
| 0:55–1:08 | Tour, chapter 3 (red caption) | "chakkar aa raha hai" → **Ruk jaiye, baith jaiye** → SAFETY HALT pulses red. | After the second exercise he says he feels dizzy. Sahara stops at once. It's a coach, not a doctor: it never diagnoses, it escalates. |
| 1:08–1:25 | Tour, chapter 4 (WhatsApp pane lit) | Urgent alert lands, then the summary, then Rohit's reply. | Rohit, posted in Udhampur, gets an urgent WhatsApp in seconds, then the daily summary. One tap: "Main abhi call kar raha hoon." |
| 1:25–1:35 | Tour, chapter 5 (dashboard pane lit) | Stopped 2/4, quote, **Alert handled**. | The family dashboard logs the stopped session and marks the alert handled. |
| 1:35–1:50 | Tour, chapter 6 | Click **Call · TwiML**, then back to **WhatsApp · Meta**. | No keys are set, so mock providers record the exact request Twilio, Exotel, Meta and OpenAI would get. Add keys to `.env` and the same code goes live. |
| 1:50–2:20 | `/call` → **Keypad Fallback + Silence** at 2× | Show two mishears → keypad mode, the "aap wahan hain?" silence prompt, then tap **Manual** and answer one question yourself. | Real elders mumble, go quiet, or use old keypad phones. After two unclear replies Sahara switches to the keypad: 1 for haan, 2 for na. If there's silence, it checks in. You can take over any demo by hand, by voice in Chrome or Edge, or with big buttons. |
| 2:20–2:35 | Call result → **Provider Event Log** | Expand **Outbound morning call**: the **Twilio · default** tab with indented TwiML, then the **Exotel** tab with ExoML. Click **Copy payload**. | Every provider event is inspectable: Twilio or Exotel for calls, Meta or Twilio for WhatsApp. |
| 2:35–2:50 | `/setup` | Switch salutation to **Papa**, condition to **Back pain**, click **Hear it**. | A family sets this up once: how to address their parent, the language, the time and the condition. Each condition maps to four safe exercises. |
| 2:50–3:00 | Home or terminal | Show `docker compose up`. | One command, no keys. Sahara: har subah, ek pyaar bhari awaaz. |

## Pre-flight checklist

- [ ] `docker compose up --build` is healthy on `:3000` (or `npm run build && npm start`)
- [ ] Dashboard → **Reset demo**
- [ ] Browser zoom 100%, Do Not Disturb on, bookmarks bar hidden
- [ ] Do a dry run of `/tour` once, then **Reset demo** again before the real take
