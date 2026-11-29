# Judge review: Sahara, cold-open audit

How the audit was done: fresh `rm -rf .next data && npm run build && npm start`, no `.env`. I opened `http://localhost` with no context and walked every route at 1280px (desktop) and 390px (mobile): home, setup, call (idle, all four judge-demo personas, manual), the Provider Event Log, WhatsApp, dashboard, a forced server error (`/api/state` returning 500) and the dashboard's "Reset demo". `scripts/judge-audit.mjs` does the walk and also checks for horizontal overflow, text under 12px and console errors. Its screenshots are `/opt/cursor/artifacts/before-*.png`.

Scores are out of 5, as a judge who has a few minutes per entry would give them.

## Scores (before)

| Area | Score | One-line verdict |
| --- | --- | --- |
| First impression in 10 seconds | 3 | The headline is warm and clear, but there are five buttons of similar weight and no single "start here". |
| Clarity of story (problem, elder, family) | 3 | Elder and family come through. The *problem* (why Bharat needs this) is never stated with a number. |
| Proof it works | 3.5 | The mocks are strong, but the proof is spread across three pages and the call page's log hides the TwiML call event. |
| Visual polish and consistency | 3 | The warm palette works. Status chips, code blocks and the telecom bar use ad-hoc sizes, and some states look wrong. |
| Accessibility (elder-first type, contrast, Hindi) | 3.5 | Devanagari renders cleanly and the body type is large. The technical panels drop to 10px. |
| Mobile | 2.5 | The home hero overflows 53px sideways. The judge personas sit far below the fold on `/call`. |
| Bugs | 2.5 | Several visible bugs, listed below. |

## Findings

### First 10 seconds
- The hero has five CTAs ("Try the judge demo", "Start call", "Family setup", "Dashboard", plus the card's own "Start call now"). A judge doesn't know which one tells the story fastest.
- There's no sourced Bharat fact. The pitch deck cites ~149M Indians aged 60+ (UNFPA India Ageing Report 2023), but the product never says it.
- "How it works without keys" (our main originality edge) is only explained inside a header popover.

### Story
- Elder (Taya ji, knee pain, Jamshedpur) and family (Rohit, Army, Udhampur) are well drawn on setup and the dashboard, but a judge has to visit three pages to see call, WhatsApp and dashboard connect. Nothing shows cause and effect side by side.

### Proof it works
- The call page's event log filtered by the new session id, so the **outbound call event (Twilio TwiML / Exotel ExoML) never showed up there**, only WhatsApp and LLM. That's the most convincing payload, and it was missing where judges look first.
- Event log variant tabs: tab 0 was hard-coded "Twilio" and the variants list also had "twilio", so telephony showed **duplicate Twilio tabs**. For WhatsApp, the primary request is Meta but tab 0 still said "Twilio" (**mislabeled**). The Exotel ExoML reference appeared on any non-first tab, including Twilio's.
- Event-log timestamps used the browser's timezone (11:12 AM UTC here) while WhatsApp bubbles use IST (4:42 pm). The same event showed two different times.

### Bugs
1. **WhatsApp family quick-reply never appeared.** `latestUrgent` reversed a newest-first array and picked the *oldest* alert (a seeded one from 23 Nov), so the reply button never rendered on today's alert. This broke the "family acknowledges on WhatsApp, the dashboard updates" loop.
2. **The Keypad Fallback + Silence persona never finishes.** Its script answered a feedback question with "kam" (a pain word), wasted a turn, ran out of turns, and the call ended as "No response". A judge clicking it would see a failure.
3. **The telecom bar showed SAFETY HALT in green on a happy path.** Every stage up to the current one lit up, so a normal call looked like it had a safety halt.
4. The demo's `pauseAfterSaharaMs` was divided by the speed factor twice, so the silence turn ran too fast at 1.5× and 2×.
5. Mobile home overflowed sideways by 53px. The long CTA button had `shrink-0` and no wrapping.
6. "1 alert need your attention" should be "needs".
7. Found while building: expanding the Twilio tab of a call event pushed the call page's right column several thousand pixels wide, because the one-line TwiML in the payload block didn't wrap.
8. Found while building: the synthetic Twilio response said `"to": "+91", "from": "+91"`, and the Meta one used a fake `wa_id`. A judge reading the "exact" payload would notice.

### Visual polish and accessibility
- The telecom status bar and the code/JSON blocks used 0.65rem (about 10px). They're hard to read on a projector and below the 12px floor.
- Status colors were consistent (emerald/red/amber), but the section headings, card paddings and chip sizes drifted between pages.
- Hindi: Devanagari shaping is correct everywhere (Noto Sans Devanagari fallback). Bilingual labels are consistent.

### Mobile
- The bottom tab bar works well. On `/call` the four judge personas are about 1.5 screens down, inside the phone frame.
- Dashboard stat tiles wrap nicely, and the calendar fits.

### Empty, error and reset states
- Forced 500 on the dashboard gives a clear "Could not load the dashboard · Try again". OK.
- The WhatsApp empty state ("No messages yet. Finish a call…") is present.
- "Reset demo" restores the seed (15 sessions, 6/7 week) correctly.

## Prioritized UI/UX plan

Ranked by judge impact for the minutes they have.

| # | Change | Why it matters to a judge | Status |
| --- | --- | --- | --- |
| P0 | Fix bugs 1–8 above, plus the event-log tabs, call-page log scope and IST times | "Clearly works end to end" is a judging criterion, and every bug is visible in the first two minutes | Done |
| P0 | **Guided 90-second judge tour** (`/tour`): one screen, three panes (elder's phone, family's WhatsApp, dashboard) driven by a chaptered script: problem → the call → safety stop → urgent WhatsApp → family replies → dashboard acknowledges → exact payload | Tells the whole story with cause and effect side by side, without the judge clicking around. It uses the real engine and APIs, so it's proof, not a video. | Done |
| P1 | **Hero rewrite**: one primary CTA ("Start the 90-second judge tour"), one sourced stat (~149M Indians 60+, UNFPA India Ageing Report 2023), secondary links demoted | Clear hierarchy and a reason to care in 10 seconds | Done |
| P1 | **"How it works without keys" explainer** on home: browser plays the phone → mock providers record the exact Twilio/Exotel/Meta/OpenAI payloads → add keys and the same code goes live | Makes the originality edge visible instead of hidden in a popover | Done |
| P2 | Consistent tokens: 12px floor for technical text, shared fade/slide-in transition for new transcript lines, WhatsApp bubbles and tour chapters | Polish and trust | Done |
| P2 | "Judge tour" in the header and mobile nav | Always one tap away | Done |
| P3 | On mobile `/call`, persona grid above the toggles | Less scrolling | Done |
| Later | Real-mic walkthrough video, dark mode, persona picker on the tour | Nice to have; not worth the risk now | Not done |

## Scores (after)

Re-scored from the same walk on the final build (`after-*.png`). The automated checks now report no horizontal overflow and no text under 12px on any route at either width. The only console errors left are the two 500s the audit forces on purpose. All four personas complete in the browser: Happy Path, High-Pain and Keypad + Silence finish 4/4, and Red-Flag stops on "chakkar".

| Area | Before | After | What changed |
| --- | --- | --- | --- |
| First impression | 3 | 4.5 | One primary CTA, sourced stat, keys-free explainer above the fold on desktop |
| Story | 3 | 4.5 | The tour shows phone → WhatsApp → dashboard side by side in about 90s |
| Proof it works | 3.5 | 4.5 | The tour ends on the real Meta JSON it just "sent". The call page shows the TwiML call event. Tabs are labeled correctly. |
| Polish | 3 | 4 | Fixed misleading states, consistent sizing, transitions |
| Accessibility | 3.5 | 4 | No technical text under 12px. Tour captions are large and bilingual. |
| Mobile | 2.5 | 4 | No overflow. The tour stacks panes with the active pane first. Personas sit higher on `/call`. |
| Bugs | 2.5 | 4.5 | All eight fixed, with regression tests where the logic is pure (personas, telecom steps, event tabs, latest alert, synthetic responses) |

## Still open

- Real microphone and Hindi speech recognition can't be exercised headless. The tour and personas use taps and keypad presses, so judges without a mic see everything.
- The tour writes a real "stopped" session and alert each time it plays, so the dashboard's week view gains a red day. Dashboard → **Reset demo** restores the seed.
- On a 1280×800 screen, the bottom of the phone pane's transcript sits just below the fold during chapters 2–3. The caption and the red stop line stay visible.
