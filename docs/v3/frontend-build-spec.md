# Sahara v3 frontend build spec: "Subah ka phone"

Written Thu 10 Dec 2026, about 10:30 PM IST. Planning only: no code changed, no server started, nothing touched on GitHub or Vercel, and /workspace/sahara-redesign plus the opencode folders were left alone.

- **Base:** `~/sahara-local/sahara` on Aman's Mac, branch `local-build`, commit `4308058` (working tree clean when read). I read a copy of `src/`, `e2e/`, `tests/`, `scripts/` and `docs/` taken at that commit.
- **Direction:** `/workspace/sahara-research/redesign-plan.md` (approved). Judging context: `/workspace/sahara-research/winning-hackathons.md`.
- **Stack facts that shape this spec:**
  - Next.js 16.4.6 app router with `src/middleware.ts`.
  - React 19.3.
  - Tailwind v4 via `@theme` in `src/app/globals.css`. There is no `tailwind.config.*`.
  - shadcn/base-ui primitives in `src/components/ui`.
  - Fonts load through `next/font/google` in `src/lib/i18n/fonts.ts`.
  - i18n uses 14 JSON catalogs with `en-IN.json` as the key master, and `scripts/check-i18n.mts` enforces key parity.
  - Vitest runs in the **node** environment, with no jsdom and no React Testing Library, so React behaviour is covered by Playwright.
  - Playwright has 20 spec files and about 93 tests on port 44320 with `SAHARA_MODE=demo`.
- **Deadlines:** real-call GO/NO-GO Fri 11 Dec 18:00; Punjabi gate Sat 12:00; code freeze Sat 18:00 IST.

---

## 0. Ground rules for this build (read first)

### 0.1 Branching and commits
- Work on a new local branch `v3-frontend`, cut from `4308058`. Never push, and touch no remotes (`upstream-readonly` already has push disabled).
- Each Composer package ends in **one local commit** named `v3 P<n>: <title>`. Only commit after the package's acceptance checks pass and the review is signed off. If review fails, fix on top and amend before moving to the next package.
- Packages run **strictly one after another** on one working tree. Don't run v3 packages in parallel: P2, P5 and P6 all touch the call code.

### 0.2 Repo rules this build deliberately overrides
Add these overrides to the repo's (gitignored) `AGENTS.md` in P1 as a "v3 rules" section, so Composer doesn't refuse or work around them:

| Existing rule (AGENTS.md / docs/plan-v2/DESIGN-RULES.md) | v3 override |
|---|---|
| "Do not remove or rename existing routes" | Old routes stay **reachable as redirects** (§1). Page files may be swapped for redirects; nothing may 404. |
| "Do not remove … `data-testid` attributes" | Testids the e2e suite uses must survive on the new components (§2.6 lists them). Testids on deleted components may go **only in P10**, together with their tests. |
| "Do not remove … i18n keys" | Keys may be **marked dead** in P7. They're deleted only in P10, and only if P10 has time. Dead keys are harmless. |
| DESIGN-RULES: paper/ink/neem palette, Eczar/Atkinson/Atkinson Mono, cards ≤ 10px radius, "Ledger honesty for Today vs Next" on the landing page | Replaced by `docs/plan-v3/DESIGN.md` (written in P1 from §4 and §5). The Today/Next honesty table moves to `/safety` and the README. |
| "Prototype/sandbox strip on app routes" | One honest line stays on each screen (footer on `/`, the WhatsApp mock caption on `/family`, `/safety`). The strip and chips go. |

**Rules that still apply unchanged:**
- The banned-phrase grep (`scripts/check-banned-phrases.mts`). Never write the words `rings`, `real-time`, `calls your` or `calls this` anywhere in `src/`, including comments and class names; use `ringing` instead.
- The banned dev text (`e2e/no-dev-text.spec.ts`).
- Silent tests: import from `./fixtures` and keep `--mute-audio`.
- TDD.
- Paste real command output before claiming anything is green.
- No secrets in git.

### 0.3 Review screenshots: one mechanism for every package
P1 creates `e2e/review-shots.spec.ts`. It's skipped unless `SHOTS=1` is set, so the normal gate stays fast.
- Each package adds `test("@p<n> …")` blocks that call `shot(page, "p<n>", "<name>")`, which writes `e2e-artifacts/v3/p<n>/<name>.png`.
- Run: `SHOTS=1 npx playwright test e2e/review-shots.spec.ts --grep @p<n>`.
- The reviewer (parent agent) opens those PNGs. File names in §8 are exact.

### 0.4 Standard acceptance commands (every package)
```bash
npm run gate            # lint + typecheck + vitest + safety eval + i18n parity + banned phrases
npm run build
npx playwright test     # full e2e, muted (needs the build; webServer starts next start on :44320)
SHOTS=1 npx playwright test e2e/review-shots.spec.ts --grep @p<n>
```
Port 44320 must be free first. Aman stopped the dev servers, and Playwright's `webServer` starts `next start` itself.

---

## 1. Route map

21 page routes today. The target has **4 public screens** (`/`, `/call`, `/family`, `/safety`), **2 judge-only screens** (`/stage`, `/mic-test`), plus `/login`, `/signup` and `/onboarding`, which stay alive but unlinked. Everything else redirects.

**Where redirects live:** page-level redirects use `redirect()` in the page file, for the ones that are already one-liners. Session-aware ones live in `src/middleware.ts` via a new pure helper `src/lib/routing/v3-redirects.ts` (unit-tested). The `/demo` redirect must match **exactly** `pathname === "/demo"`. `public/demo/replay-call.json` and `.mp3` live under `/demo/`, the middleware matcher doesn't exclude `.json`, and a prefix match would break the offline replay.

| # | Route | File(s) today | Decision | Target / notes |
|---|---|---|---|---|
| 1 | `/` | `src/app/page.tsx` → `components/landing-content.tsx` (583 lines) | **KEEP, rebuild** | New `components/home/home-page.tsx`. `landing-content.tsx` is deleted in P7. |
| 2 | `/call` | `src/app/call/page.tsx` (redirects to `/elder/session`) plus a middleware legacy map | **KEEP, becomes the elder screen** | New `src/app/call/page.tsx` plus `src/app/call/layout.tsx` (full-bleed, no chrome). Drop `/call` from the middleware `legacy` map. |
| 3 | `/family` | `src/app/family/page.tsx` → `components/dashboard/dashboard.tsx`; `src/app/family/layout.tsx` → `FamilyChrome` | **KEEP, rebuild** | New `components/family/family-page.tsx`. `FamilyChrome` becomes slim: wordmark, language switcher, Settings, log out (logged-in live mode only). |
| 4 | `/safety` | `src/app/safety/page.tsx` → `components/safety/safety-trust-page.tsx` | **KEEP, restyle** | Same file, plain document styling. Gains the "Live today vs next" table moved off the landing page. |
| 5 | `/demo` | `src/app/demo/page.tsx` (judge desk) | **REDIRECT** | `/?judge=1`, exact match. Its contents move into `JudgeDrawer`. |
| 6 | `/elder` | `src/app/elder/page.tsx` → `ElderHome`; `src/app/elder/layout.tsx` → `ElderChrome` | **REDIRECT** | `/call` |
| 7 | `/elder/session` | `src/app/elder/session/page.tsx` → `CallScreen` | **REDIRECT, keeping the query** | `/call?<same query>`. The `mode`, `start`, `persona`, `scenario` and `lang` params carry over. |
| 8 | `/elder/sos` | `src/app/elder/sos/page.tsx` | **REDIRECT** | `/call?sos=1`. `/call` opens `StopScreen variant="sos"`. |
| 9 | `/elder/history` | `src/app/elder/history/page.tsx` (137 lines) | **REDIRECT** | `/family#history`. History lives in the family view; the elder doesn't need it. |
| 10 | `/elder/profile` | `src/app/elder/profile/page.tsx` | **REDIRECT** | `/family?sheet=settings` |
| 11 | `/family/whatsapp` | `src/app/family/whatsapp/page.tsx` → `WhatsAppInbox` | **REDIRECT** | `/family#whatsapp` |
| 12 | `/family/schedule` | `src/app/family/schedule/page.tsx` → `ScheduleEditor` | **REDIRECT** | `/family?sheet=settings&tab=time` |
| 13 | `/family/settings` | `src/app/family/settings/page.tsx` (98 lines) | **REDIRECT** | `/family?sheet=settings` |
| 14 | `/family/settings/integrations` | `src/app/family/settings/integrations/page.tsx` | **REDIRECT** | `/family?sheet=settings&tab=connections` |
| 15 | `/dashboard` | `src/app/dashboard/page.tsx` (redirect) | **REDIRECT (exists)** | `/family` (unchanged) |
| 16 | `/whatsapp` | `src/app/whatsapp/page.tsx` (redirects to `/family/whatsapp`) | **REDIRECT, retarget** | `/family#whatsapp` |
| 17 | `/setup` | `src/app/setup/page.tsx` (redirects to `/elder/profile`) | **REDIRECT, retarget** | `/family?sheet=settings` |
| 18 | `/login` | `src/app/login/page.tsx` → `AuthPageShell` | **KEEP, unlinked** | Removed from all nav. Still used in live mode by the middleware and by `e2e/auth-onboarding.spec.ts`. This deviates from the redesign's "redirect" to save time and keep OTP and authz coverage. |
| 19 | `/signup` | `src/app/signup/page.tsx` | **KEEP, unlinked** | Same reason as `/login`. |
| 20 | `/onboarding` | `src/app/onboarding/page.tsx` | **KEEP, unlinked** | Live-mode only. |
| 21 | `/mic-test` | `src/app/mic-test/page.tsx` + `mic-test.tsx` (313 lines) | **KEEP, judge-only** | Linked only from `JudgeDrawer` ("Mic check"), and opens in a new tab. Restyle comes free with the tokens. |
| 22 | `/stage` | none | **NEW, judge-only** | `src/app/stage/page.tsx`: split screen with the elder call on the left and the family phone on the right (§2.5). `robots: noindex`. |

**Demo access (no login wall in demo mode).** This replaces the landing page's two role buttons.
- New route `src/app/api/auth/demo/session/route.ts`, `GET ?role=elder|family&next=<path>`.
  - It lives under `/api/auth`, which is already public in the middleware and in `tests/authz.test.ts`.
  - It **reuses the visitor's existing `sbx` sandbox cookie** when present, so the family view shows the call that was just made, and re-issues only the session token for the requested role.
  - When there's no sandbox yet, it seeds a new one exactly like `POST /api/auth/demo` does today.
  - It returns **403 when `SAHARA_MODE !== "demo"`**.
  - `next` must be a same-origin path starting with `/` (open-redirect guard).
- `src/middleware.ts`, demo mode only:
  - If a request for `/call` or `/family` has no session, redirect to `/api/auth/demo/session?role=<elder|family>&next=<original>`.
  - Wrong role (elder on `/family`, family on `/call`): same redirect. This replaces today's role bounce to `/elder` or `/family`.
  - Live mode keeps today's behaviour: redirect to `/login`, with role guards.
- Extend `POST /api/auth/demo` with `{ role, stay: true }`, which returns JSON without a redirect, so the landing hero can provision an elder session inside the click.

---

## 2. Component tree for the new pages

Paths are under `src/`. **N** means a new file; **R** means a refactor of the named file; **K** means kept as is (tokens restyle it).

### 2.1 Shared primitives (`src/components/v3/`)

| Component | File | Props (TypeScript) | N/R | Notes |
|---|---|---|---|---|
| `KeypadPhone` | `components/v3/keypad-phone.tsx` | `{ state: "idle" \| "ringing" \| "in-call" \| "stopped" \| "ended"; screen?: ReactNode; onAnswer?: () => void; onHangUp?: () => void; onKey?: (k: string) => void; activeKeys?: string[]; stopKeyLabel: string; answerLabel: string; hangUpLabel: string; size?: "hero" \| "compact"; className?: string }` | N | Hand-built SVG body (neel). Its screen slot is HTML (`foreignObject`-free: an absolutely positioned div over the SVG screen rect). Keys 1, 2 and 9 are real `<button>`s at least 44 px tall. The 9 key is always `stop` red with the label "रुको". Every key carries `data-testid="phone-key-<k>"`. The 9 key also carries `data-testid="call-stop-key"`, but only when `primaryStop` is true, which is the hero only. Add the prop `primaryStop?: boolean`. The green key's `aria-label` = `answerLabel`. The ringing state is CSS only (`data-state="ringing"` → `phone-shake` + halo) and is silent until a tap. |
| `FamilyPhone` | `components/v3/family-phone.tsx` | `{ messages: WhatsAppMessage[]; pending?: { kind: "summary" \| "alert"; text: string } \| null; contactName: string; caption?: string; onAck?: (alertId: string) => void; size?: "hero" \| "compact"; className?: string }` | N | A WhatsApp thread mock using the `wa-*` tokens only. It reuses `WhatsAppBubble` from `components/whatsapp-bubble.tsx` (K) inside. `pending` renders a bubble with one grey tick ("sending"), which becomes the real message when it arrives. `data-testid="family-phone"`. |
| `Waveform` | `components/v3/waveform.tsx` | `{ source: "speaker" \| "mic" \| "idle"; levelRef: RefObject<number>; bars?: number; tone?: "light" \| "dark"; className?: string }` | N | 24 bars. Reads `levelRef.current` in its own rAF loop and writes `style.transform` directly, with no React state per frame. It stops its loop when `document.documentElement.dataset.safety === "stop"` or reduced motion is on, and then shows a static flat line. Replaces `VoiceLine` and `ListeningRing` on the new screens (`components/call/voice-line.tsx` stays for the old screen until P10). |
| `BigCount` | `components/v3/big-count.tsx` | `{ value: number \| null; total: number; word?: string; lang: "hi" \| "pa" \| "en"; unit?: "reps" \| "seconds"; tone?: "light" \| "dark" }` | N, replaces `RepCounter` | Baloo 2 800, `clamp(160px,22vw,320px)`. It renders the native-script numeral word (`word`, e.g. "तीन") above the digit. `key={value}` restarts the `count-pop` animation. `aria-live="polite"` with an sr-only "3 of 5". `data-testid="big-count"` and `data-voice-sample`. |
| `TranscriptLine` | `components/v3/transcript-line.tsx` | `{ speaker: "sahara" \| "elder"; text: string; gloss?: string; lang: string; showGloss: boolean; active?: boolean }` | N | Native script at 22–28 px, plus the English gloss at 15 px only when `showGloss` (the UI locale differs from the call locale). Carries `data-voice-sample` and `data-transcript`. |
| `LangSwitch` | `components/v3/lang-switch.tsx` | `{ variant: "header" \| "chips"; value?: UiLocale; onChange?: (l: UiLocale) => void }` | R of `components/language-switcher.tsx` | Three visible options, हिंदी · ਪੰਜਾਬੀ · English, plus a "+11" popover that holds the existing 14-locale list. The wrapper **keeps `data-testid="language-switcher"`**, so header pages still have exactly one. `variant="chips"` is the in-call language choice on `/call` idle (`data-testid="call-lang-<locale>"`). |
| `CallButton` | `components/v3/call-button.tsx` | `{ intent: "answer" \| "stop" \| "neutral"; size?: "lg" \| "xl"; icon?: ReactNode; children; ...ButtonHTMLAttributes }` | N | Pill shape, 56 px (lg) or 72 px (xl). Single label: no sublabels, no two-line buttons. |
| `ElderButton` | `components/v3/elder-button.tsx` | `{ choice: "yes" \| "no" \| "stop"; label: string; keyHint: "1" \| "2" \| "9"; onPress: () => void; disabled?: boolean }` | N | 72 px tall, 20 px radius, Mukta 600 at 32 px. `stop` is full width in red. `data-testid="elder-btn-<choice>"`, and the stop button also has `data-testid="call-stop-key"` when it's rendered on `/call`. Only one element on the page may hold that testid: on `/call` it's the ElderButton, and the KeypadPhone's 9 key uses `phone-key-9`. |
| `StopScreen` | `components/v3/stop-screen.tsx` | wraps `SafetyStop` (R of `components/call/safety-stop.tsx`), same props plus `layout: "full" \| "inset"` | R | Full-bleed `stop` red with one sentence and two buttons (112, call the family member). **Keeps `data-testid="safety-halt"` and `safety-stop-heading`.** It has no animations at all, and `SafetyStop` already avoids them. The calm "ruko" variant (`kind="user_stop"`) is neel with a white card and no siren styling; that matches the v2 Phase 5 ask. |
| `WeekStrip` | `components/v3/week-strip.tsx` | `{ days: { date: string; status: "done" \| "partial" \| "missed" \| "stopped" \| "none" }[] }` | N | 7 dots with labels for screen readers. Built from `computeStats` in `lib/stats.ts`. |
| `PainDots` | `components/v3/pain-dots.tsx` | `{ before?: PainLevel; after?: PainLevel; locale: UiLocale }` | N, replaces the `PainChart` visual | 3-dot neel scale with no red. |
| `AlertRow` | `components/v3/alert-row.tsx` | `{ alert: Alert; callLocale: Locale; onAck: (id: string) => void; onListen?: () => void }` | R of `components/dashboard/alert-timeline.tsx` | One row: when, quote, what happened, and the `[I've called him]` button. **Keeps `alert-ack-time` and `alert-timeline`.** `EscalationTimeline` folds into a "Who we told, and when" disclosure (keeps `escalation-timeline`). |
| `SettingsSheet` | `components/v3/settings-sheet.tsx` | `{ open: boolean; onOpenChange: (o: boolean) => void; tab?: "time" \| "profile" \| "connections" }` | N (composes K parts) | A right-side `Dialog` from `components/ui/dialog.tsx`. Tabs: **Call time** = `family/schedule-editor.tsx` (K); **Profile & limits** = `setup-form.tsx` (K); **Connections** = the contents of `app/family/settings/integrations/page.tsx`, moved into `components/v3/connections-panel.tsx`. Opens from `?sheet=settings&tab=…`. |
| `JudgeDrawer` | `components/v3/judge-drawer.tsx` | `{ defaultOpen?: boolean }` | N | Mounted once in `app/layout.tsx` via `JudgeDrawerMount` (§2.4). |
| `ExerciseFigure` | `components/call/exercise-plate.tsx` | existing `{ id; pose; tone; animate; className }` plus `tone: "chalk" \| "neel"` | R | Recolour only: `plateBg` and the stroke now come from tokens instead of the hex `#231E18` / `#F6F0E6`. |
| `Wordmark` | `components/brand/wordmark.tsx` | unchanged | K | Shirorekha CSS stays (`tests/landing-voice.test.ts` checks `.wordmark-deva::after`). The dot colour moves from `dhoop` to `haldi` through the alias layer. |
| `SiteFooter` | `components/v3/site-footer.tsx` | `{ variant: "home" \| "app" }` | N | "Exercise coach, not a doctor. Emergency: 112. · Safety · Built by Aman Bhogal". |

### 2.2 `/` Home

```
app/page.tsx                                   R → <HomePage/>
└─ components/home/home-page.tsx               N  (client)  props: none
   ├─ components/home/home-header.tsx          N  { } → Wordmark · LangSwitch(header) · CallButton "Hear a call" (scrolls to #call, focuses Answer)
   ├─ <CallEngineProvider mode="auto" origin="hero">   (§3)
   │  └─ components/home/hero-call.tsx         N  { }  section#call [data-testid="hero-media"] (testid kept for motion.spec)
   │     ├─ HeroCopy                           (inline) h1 + sub + CTA row + trust line   — text from home.* keys
   │     ├─ CallButton intent="answer" size="xl" data-testid="hero-answer"  → engine.answerFromHero()
   │     ├─ LangSwitch variant="chips" (call language: हिंदी · ਪੰਜਾਬੀ)   data-testid="hero-call-lang-<l>"
   │     ├─ KeypadPhone size="hero" state={view.phoneState} screen={<HeroPhoneScreen/>}
   │     │   └─ components/home/hero-phone-screen.tsx  N { view: CallView }  caller name · clock · Waveform · current TranscriptLine
   │     ├─ HeroInCallPanel                    components/home/hero-in-call.tsx N { view: CallView; api: CallEngineApi }
   │     │   ├─ BigCount · ExerciseFigure · exercise "2 of 4"
   │     │   ├─ TranscriptLine (last 2)
   │     │   └─ Hint: 'Try it: say "सीने में दर्द" or press 9'
   │     ├─ StopScreen layout="inset" (when view.stopped)
   │     └─ HeroAfterCall                      components/home/hero-after-call.tsx N { result: SaveResult | null; pending }  "Rohit got this on WhatsApp →" + FamilyPhone size="compact"
   ├─ components/home/family-band.tsx          N  { }  viewport 2: FamilyPhone (seeded sample thread, from lib/home/sample-thread.ts N) + WeekStrip + link "See the family view" → /family
   ├─ components/home/safety-band.tsx          N  { }  viewport 3 on stop-red: three ways to stop + link /safety
   ├─ components/home/languages-band.tsx       N  { }  viewport 4: 3 greeting tiles, each a VoiceClipButton (K, components/voice/voice-clip-button.tsx) playing existing /audio or /clips greeting; "Live: Hindi, Punjabi, English · Beta: Marathi, Bengali +8"
   └─ SiteFooter variant="home"
```
- **Deleted in P7:**
  - `components/landing-content.tsx`
  - `components/landing/hero-media.tsx`
  - `components/landing/landing-media-bands.tsx`
  - `components/landing/in-view-section.tsx`, but keep `lib/client/use-in-view.ts` until P10 because `tests/motion-hooks.test.ts` imports its constant
  - `components/marketing-header.tsx`
  - `components/demo-entry-buttons.tsx`
  - `components/how-this-works.tsx`, if it's unused after the swap (check with grep)
- **Sections:** every visible `<section>` has body text, so `no-empty-sections` holds. No `data-reveal` and no IntersectionObserver.

### 2.3 `/call` Elder view

```
app/call/layout.tsx                            N  full-bleed, bg-call-bg, no chrome; <main> wrapper
app/call/page.tsx                              R  (client) reads ?mode ?lang ?start ?sos ?scenario ?persona ?judge
└─ <CallEngineProvider mode={useCallMode(search)} origin="elder" initialCallLocale={search.lang}>
   └─ components/call-v3/elder-call-view.tsx   N  { autostart: boolean; sos: boolean }
      ├─ ElderTopBar                           components/call-v3/elder-top-bar.tsx N { clock; view }  "सहारा · 02:14" + LangSwitch(header, data-testid=language-switcher) + 112 link (min 56 px)
      ├─ phase idle      → ElderIdle           components/call-v3/elder-idle.tsx N { api }  greeting, LangSwitch chips (call-lang-*), CallButton answer "अभी कॉल करें" (aria/name keeps /Start call now|अभी कॉल करें/)
      ├─ phase ringing   → ElderRinging        components/call-v3/elder-ringing.tsx N { api }  KeypadPhone size="compact" state=ringing; Accept/Decline buttons keep accessible names "Accept call"/"कॉल उठाएँ", "Decline call"/"कॉल काटें"
      ├─ phase active    → ElderActive         components/call-v3/elder-active.tsx N { view; api }
      │   ├─ BigCount (or the current question in 32px when no count)
      │   ├─ ExerciseFigure tone="neel" (when view.exercise)
      │   ├─ TranscriptLine (current Sahara line only)            [data-testid="transcript" lives on a visually-hidden full transcript log for tests + screen readers]
      │   ├─ Waveform source={view.listening ? "mic" : "speaker"}
      │   ├─ ElderButton yes(1) · no(2) · stop(9)                  → api.pressKey / api.sendText
      │   ├─ CallButton "बोलिए" data-testid="push-to-talk" (only when STT supported)  → api.pushToTalk
      │   └─ small row: speaker toggle · end call (labels, ≥56px)  → api.toggleMute / api.hangUp
      ├─ view.stopped    → StopScreen layout="full"  (data-testid safety-halt)
      ├─ phase saving    → "रोहित को संदेश जा रहा है…"
      └─ phase ended     → ElderEnded          components/call-v3/elder-ended.tsx N { result; api }  "आज 4 में से 4 · शाबाश" + "नई कॉल" (resetCall)
```
- **Moved out of the elder screen into `JudgeDrawer → Call controls`:**
  - the call-language `<select data-testid="call-locale-select">`
  - the mic on/off toggle
  - "Short demo · 3 reps"
  - the mode chip `data-testid="call-mode-chip"`
  - the typed reply box (placeholder kept: "Type a reply…")
  - `JudgeTurnRail`
  - `TelecomStatusBar`
  - practice buttons (silence, unclear, red-flag)
- **`?judge=1` on `/call`** opens the drawer docked on the right on desktop, so the e2e specs and the presenter keep those controls. The elder never sees them.

### 2.4 Judge drawer and Stage mode

```
app/layout.tsx                                 R  add <JudgeDrawerMount/> inside I18nProvider
components/v3/judge-drawer-mount.tsx           N  { }  client; opens when ?judge=1 or key "J" (ignored in inputs), or Shift+J; closed = not rendered (keeps no-dev-text clean)
components/v3/judge-drawer.tsx                 N  { defaultOpen?: boolean }  right Dialog, 420px, English-first labels via judge.* keys
   ├─ Tab "Run"        ScenarioList (R of components/demo/scenario-cards.tsx → links to /call?scenario=…&start=1&judge=1, or /stage?scenario=…)
   │                    ModeSelect (R of components/demo/rung-chip.tsx, keeps judge-rung-chip): Live phone · Browser · Replay
   │                    "Open Stage view" → /stage ; "Reset demo" (POST /api/demo/reset; moved off /family)
   ├─ Tab "Call controls" (only when a CallEngineProvider is mounted on the page; reads useCallEngineOptional())
   │                    <select data-testid="call-locale-select"> · mic toggle · short demo · speaker · typed reply form · practice buttons · call-mode-chip · JudgeTurnRail · TelecomStatusBar
   ├─ Tab "Safety test" SafetyProbe (K, components/demo/safety-probe.tsx; keeps judge-safety-probe, judge-probe-text, judge-probe-result-plain)
   ├─ Tab "Replay"     ReplayPlayer (K, components/demo/replay-player.tsx; honest "simulated" label kept)
   └─ Tab "Health"     latency p50 from /api/metrics/latency (shown as "1.2 s", never "ms"), Sarvam/gateway health from /api/health?deep=1 in plain words, link "Mic check" → /mic-test (new tab)
```

**`/stage`** (`app/stage/page.tsx` N, client):
```
<CallEngineProvider mode={useCallMode(search)} origin="stage">
  components/stage/stage-view.tsx              N  { scenario?: JudgeScenarioId }
  ├─ left  60%: ElderCallView (same component as /call, autostart=false)
  ├─ right 40%: FamilyPhone size="hero"
  │     messages = useStageFamilyFeed()       components/stage/use-stage-family-feed.ts N
  │       · seeds from the sandbox's /api/state messages (elder session can read them)
  │       · on engine event "stop": push pending {kind:"alert", text: t("stage.alertPending")} instantly (same frame as the red screen)
  │       · on engine event "saved": replace pending with result.messages (real, from POST /api/sessions)
  │       · fallback poll /api/state every 2 s while phase ∈ {saving, ended} (rate limit is 120/min/IP)
  └─ bottom strip: big caption of the last elder line (projector readability), 28px
```
- **Cross-device**, meaning a real second phone showing `/family` live, is an optional add-on (§9 cut list):
  - The drawer shows a join link `/api/auth/demo/session?role=family&sbx=<id>&next=/family?live=1` as text plus a QR code.
  - It needs a `sbx` param on that route (demo mode only, UUID format check).

### 2.5 `/family`

```
app/family/layout.tsx                          R  FamilyChrome slimmed: Wordmark · LangSwitch(header) · "Settings" button (?sheet=settings) · AppLogoutButton only when session.demo !== true
app/family/page.tsx                            R  → <FamilyPage/>
└─ components/family/family-page.tsx           N  client; useAppState({ pollMs: 5000 }); DataScreenShell (K) for ?state=loading|empty|error (keeps data-screen-dashboard-*)
   ├─ FamilyTodayHero                          components/family/today-hero.tsx N { elder; latest?: SessionRecord; stats }  one sentence + meta line + [▶ Listen to today's call] (VoiceClipButton/ReplayPlayer) + [Read transcript] (disclosure → Transcript K)
   ├─ grid 2 cols (stack on mobile)
   │  ├─ ThisWeek                              components/family/this-week.tsx N { stats; sessions }  WeekStrip + "6 of 7 mornings" + PainDots
   │  └─ section#whatsapp WhatsAppPanel        components/family/whatsapp-panel.tsx N { messages; onReply }  FamilyPhone compact, last 3 + "See all" disclosure (WhatsAppInbox K inside)
   ├─ section#alerts  AlertList                components/family/alert-list.tsx N { alerts; callLocale; onAck }  AlertRow × n (latest first)
   ├─ section#history SessionHistory           components/family/session-history.tsx N { sessions }  compact list + SessionCalendar (K) in a disclosure (was elder/history)
   ├─ SettingsSheet (?sheet=settings)
   └─ SiteFooter variant="app"
```
- **Deleted in P8:** `components/dashboard/dashboard.tsx` (its `SessionDetail` moves to `session-history.tsx`), `figures-row.tsx`, `three-by-three.tsx` and `pain-chart.tsx`, all after their testids migrate (§7).
- **The "Reset demo" button** leaves `/family` for the judge drawer.

### 2.6 Testids that must survive (and where they move)
- `safety-halt` and `safety-stop-heading` → `StopScreen`.
- `call-stop-key` → `/call` ElderButton stop. Also mounted on the hero KeypadPhone 9 key: the hero and `/call` are never on the same page.
- `push-to-talk` → `/call` "बोलिए".
- `transcript` → the hidden full log on `/call` and the drawer transcript.
- `call-mode-chip` → rendered **once**, sr-only, inside `ElderActive` and `ElderIdle` on `/call`, so specs can read it without `judge=1`. The drawer shows the same text **without** a testid. Two elements with one testid would break Playwright strict mode.
- `call-locale-select` → drawer "Call controls" only. Specs open `/call?judge=1`.
- `hero-media` → the hero section on `/`.
- `judge-safety-probe`, `judge-probe-text`, `judge-probe-result-plain`, `judge-rung-chip` and `judge-scenario-cards` → drawer.
- `alert-ack-time`, `alert-timeline` and `escalation-timeline` → `AlertRow`.
- `data-screen-dashboard-{loading,empty,error}` → `/family`.
- `language-switcher` → `LangSwitch` header (exactly one per header).
- `consent-ledger-step` → `ElderActive`, when the engine awaits consent.

---

## 3. Call-screen split (`src/components/call/call-screen.tsx`, 1,501 lines)

### 3.1 Target shape
```
src/lib/call/
  call-types.ts          Phase, SaveResult, CallEvent, CallView, CallEngineApi          (types only)
  call-pure.ts           pure helpers (unit-tested in node vitest)
  call-events.ts         createCallEvents(): { on(type, fn) → off; emit(evt) }          (no deps)
  use-call-clock.ts      useCallClock(startedAt) moved verbatim
  speaker-level.ts       attachSpeakerLevel(audio: HTMLAudioElement): { levelRef, detach } (AnalyserNode)
  use-call-mode.ts       useCallMode(search): CallScreenMode   (moved from app/elder/session/page.tsx)
  use-call-engine.ts     useCallEngine(opts) → { view, api, events, levelRef }           (all state, refs, effects, handlers)
  call-engine-context.tsx  <CallEngineProvider/>, useCallEngine(), useCallEngineOptional()
```
- **Rule: one engine per page.** `CallEngineProvider` is the only caller of `useCallEngine`. Each instance creates a `SaharaVoice`, a `BargeInController` and a window `keydown` listener, so two instances would double-speak and double-press keys. Put a dev-only module counter in the hook that `console.warn`s when two are mounted.
- **The provider also owns data:** it calls `useAppState()` only when a session exists (prop `hasSession` or after `ensureDemoSession()`). An anonymous `/api/state` call returns 401, which Chromium logs as a console error, and `e2e/no-dev-text.spec.ts` "runtime errors · anonymous" would fail on `/`.

### 3.2 Public API (what the hero, `/call`, `/stage` and the drawer consume)
```ts
export interface CallView {
  phase: "idle" | "ringing" | "active" | "saving" | "ended";
  phoneState: "idle" | "ringing" | "in-call" | "stopped" | "ended";   // derived for KeypadPhone
  engine: EngineState | null;            // awaiting, exercises, exerciseIndex, redFlag, keypadMode, ended
  caption: SpokenLine | null;  exercise: SpokenLine["exercise"] | null;  count: SpokenLine["count"] | null;
  transcript: TranscriptLine[];  lastJudgeLine?: TranscriptLine;
  speaking: boolean;  listening: boolean;  micActive: boolean;  micStatus: MicStatus;  silenceDeadline: number | null;
  stopped: boolean;  stopKind: "red_flag" | "user_stop";  stopAnnounce: string;  stopAlertState: SafetyStopAlertState;
  result: SaveResult | null;  saveError: string | null;  waDispatch: boolean;  ivrStage: IvrStage;
  modeChip: string;  gatewayLive: boolean;  offlineVoice: boolean;  sttSupported: boolean;  voiceInput: boolean;
  muted: boolean;  quick: boolean;  callLocale: Locale;  clock: string;  rmsLevel: number;
  exerciseIndex: number;  exerciseTotal: number;  expectKind: "yesno" | "pain" | "feedback" | "probe" | null;
  callInfo: string | null;  notice: string | null;  monitorNote: string | null;  voiceName: string;
  elder: Elder | null;  loading: boolean;  error: string | null;
}
export interface CallEngineApi {
  unlockAudio(): void;                 // MUST be called synchronously inside a click
  ring(): void;  accept(): void;  decline(): void;  hangUp(): void;  resetCall(): void;
  answerFromHero(): void;              // unlockAudio → ensureDemoSession → (effect) ring+accept once elder loaded
  pressKey(k: string): void;  sendText(text: string, via: InputVia): void;  pushToTalk(): void;
  toggleMute(): void;  setSpeakerMuted(m: boolean): void;  toggleMic(): void;  toggleMicOn(): void;
  setVoiceInputBoth(v: boolean): void; setQuick(q: boolean): void;  setCallLocale(l: Locale | null): void;
  simulateSilence(): void;  onTypedInput(): void;  retrySave(): void;  refresh(): Promise<void>;
}
export type CallEvent =
  | { type: "ring" } | { type: "answer" } | { type: "line"; line: SpokenLine } | { type: "count"; value: number; total: number }
  | { type: "listening"; on: boolean } | { type: "speaking"; on: boolean }
  | { type: "stop"; kind: "red_flag" | "user_stop"; at: number } | { type: "saved"; result: SaveResult } | { type: "ended" };
```

### 3.3 Exact moves, in order (all inside package P2; each step ends green)

**Run after every step:** `npm run gate`, then
`npx playwright test e2e/call-hero-locales.spec.ts e2e/gateway-fallback.spec.ts e2e/motion.spec.ts e2e/punjabi-stop.spec.ts e2e/offline-l2.spec.ts e2e/elder-tap-targets.spec.ts e2e/states.spec.ts`.
- Those specs are the characterization net. `call-screen.tsx` has no React unit tests, because vitest runs in node.
- The live specs (`voice-sarvam*.spec.ts`, and the second test in `gateway-fallback`) only run with the voice gateway up on :8080 (`npm run start:all`). Run them once at the end of P2 **only if Aman OKs starting the gateway**, because it uses Sarvam credit. Otherwise mark them "not run".

| Step | What moves | From (lines in `call-screen.tsx` @4308058) | To | Notes |
|---|---|---|---|---|
| 1 | `Phase`, `SaveResult` types | 85, 87–91 | `lib/call/call-types.ts` | `call-screen.tsx` re-imports them. |
| 1 | `sleep`, `nowMs` | 93, 95 | `lib/call/call-pure.ts` | |
| 1 | `useCallClock` | 97–107 | `lib/call/use-call-clock.ts` | Verbatim. Add a pure `formatCallClock(ms)` and test it. |
| 2 | Transcript merge logic from `appendLine` | 237–250 | `call-pure.ts: mergeTranscriptLine(cur, line, mergeCount, prevWasCount) → { lines, prevWasCount }` | `appendLine` keeps its refs and calls the pure function. Unit test covers count merging and the `alt` join. |
| 2 | `intentBadge` | 554–561 | `call-pure.ts: intentBadgeFor(meta, debug)` | |
| 2 | Session payload in `finish` | 687–713 | `call-pure.ts: buildSessionPayload({ st, transcript, startedAtMs, endedAt, callLocale })` | Unit test: the ledger is included only when `st.ledgerOutcome` is set, and the method is keypad vs voice. |
| 2 | Derived view values | 955–967 (`kind`, `exerciseTotal`, `exerciseIndex`, `stopAlertState`, `showOfflineVoice`, `modeChip` key) | `call-pure.ts: deriveCallFlags({ engine, phase, waDispatch, result, offlineVoiceChip, mode })` | Returns the i18n *key* for the mode chip, not text. Unit test every branch. |
| 2 | The 4 duplicated stop blocks | 302–307, 308–313, 612–618, 628–632 | an `openSafetyStop(kind)` closure inside the component (still in `call-screen.tsx`) | Behaviour must be identical: `activateSafetyStop()`, `setSafetyOverlay(true)`, `setSafetyKind(kind)`. The keypad-9 path also does `runIdRef.current++` and `voice.cancel()` as today. This is the single choke point where step 5 emits `stop`. |
| 3 | **Everything stateful** | 110–153 (state, including the `useAppState` and `useI18n` calls), 154–188 (refs), 189–222 (effects), 224–930 (handlers, effects, clock) | `lib/call/use-call-engine.ts` | **Move verbatim**, in the same order. See the details below this table. |
| 4 | `useCallMode` | `app/elder/session/page.tsx` lines 9–40 | `lib/call/use-call-mode.ts` | `elder/session/page.tsx` calls it. Same behaviour: an explicit `?mode=` wins, otherwise `/api/health?deep=1` decides between gateway and local. |
| 4 | `CallEngineProvider` + context | none | `lib/call/call-engine-context.tsx` | `CallScreen` now renders `<CallEngineProvider mode>` and its body reads `useCallEngine()`. The JSX is still the same. |
| 5 | Events | none | `call-events.ts`, emits added in the hook | Emit `ring` in `ring()`; `answer` in `accept()`; `line` and `count` in `process()`'s loop (after `setCaption`); `speaking` around `setSpeaking`; `listening` in `startListening` / `stopListening`; `stop` in `openSafetyStop` (synchronously, before any await); `saved` in `save()` after `setResult`; `ended` in `setPhaseBoth("ended")`. A unit test covers the emitter. |
| 5 | Speaker level | none | `speaker-level.ts`; `SaharaVoice` (`lib/client/voice.ts`) gains `get element(): HTMLAudioElement \| null` | See §5.3. The hook exposes `levelRef`. |
| 6 | `answerFromHero`, `setCallLocale`, `simulateSilence`, `onTypedInput`, `retrySave`, `autostart` option | none | the hook | `answerFromHero` is described in §3.4. `autostart: "query" \| "never"` (default `"query"` keeps today's `?start=1` behaviour; the hero uses `"never"`). |

**Step 3 details:**
- **Signature:** `useCallEngine({ mode, autostart, origin, initialCallLocale })`.
- **Hoisting:** `handleInput` (602), `onSilence` (652) and `finish` (680) **stay as `function` declarations**. They're used before they're defined (`startRecognition` → `handleInput`, `armSilenceTimer` → `onSilence`, `process` → `finish`), and arrow functions would break that.
- **What `CallScreen` keeps:** it destructures the same names from the hook, so the JSX diff stays mechanical. It keeps only `typed`/`setTyped` and the loading/error early returns (932–953). The early returns must stay *after* the hook call.
- **Two writes the JSX does directly** become API calls: line 1040 sets `setVoiceInput` and `voiceInputRef` (→ `api.setVoiceInputBoth(v)`), and line 1452 does `listeningRef.current && armSilenceTimer()` (→ `api.onTypedInput()`).

**Done-state of P2:** `call-screen.tsx` is under 600 lines and holds only JSX. `use-call-engine.ts` is about 850 lines. No visible change anywhere, and all specs are unchanged and green.

### 3.4 Gotchas Composer must respect
1. **Stale closures.** Several handlers read React state, not refs: `micActive` (515), `muted` (755 and 775), `quick` (778), `voiceInput` (873), `offlineVoiceChip` (319 and 798).
   - That's fine while callers use the API object from the latest render. Don't `useMemo` the API with partial deps, and don't capture it across an `await`.
   - Async flows (the hero) must go through `apiRef.current`, which is updated every render.
2. **`answerFromHero` sequence** (all from one click):
   1. `api.unlockAudio()`, synchronously. It calls `voice.unlock()`, which plays the silent WAV inside the gesture.
   2. `await ensureDemoSession("elder")`. This is `POST /api/auth/demo {role:"elder", stay:true}`, and it's skipped if a session cookie flag from the server render says one exists.
   3. `await refresh()`.
   4. Set `pendingAnswerRef = true`. An effect that watches `elder` then calls `apiRef.current.ring()` and, 400 ms later, `apiRef.current.accept()`. The ringtone is skipped (`muted` ringtone) because the visitor has already "answered".
   5. If the session or data step fails, or takes more than 4 s, switch to the **replay fallback** (§5.4) and show the honest label.
3. **Global `keydown`** (897–912) presses call keys on digits. It's harmless on `/` because it's guarded by `phase === "active"`. Keep the input/textarea guard so the drawer's typed reply doesn't trigger keys.
4. **`autostartRef` with `?start=1`.** Keep the `userActivation.hasBeenActive` logic (920–925). `/call?start=1` after a click-through auto-answers; on a cold load it rings and waits for a tap.
5. **The STOP path stays synchronous.** `openSafetyStop` → `activateSafetyStop()` sets `html[data-safety=stop]` and pauses `<video>` in the same tick. Never put an `await` or `setTimeout` before it.
6. **Don't change engine semantics** (`lib/conversation/engine.ts`, the safety lexicons or the gateway protocol). The v2 Phase 5 safety work owns those files.
7. **`useAppState` moves into the hook in P2, unchanged.** In P6 it gains `useAppState({ pollMs, enabled })`, where `enabled: false` means no fetch. The hero passes `enabled: hasSession`, and `answerFromHero` flips it on.
8. **Rate limits to remember while rehearsing:**
   - `calls-elder-hour` allows 5 `POST /api/calls` per hour per elder. `ring()` fires one, and a 429 here is non-fatal because it only sets `callInfo`. Don't let `callInfo` text show on the hero.
   - `default-ip-min` allows 120 authed API calls per minute per IP. Stage polling is capped at one every 2 s, and only while saving or ended.

---

## 4. Design tokens and fonts

The repo uses **Tailwind v4 `@theme` in `src/app/globals.css`**, with no JS config, so the tokens are CSS.

**The strategy is an alias layer**, so every existing screen turns into the new look on day one without touching about 100 class names:
- New names are added: `chalk`, `haldi`, `neel`, `call`, `stop`, `mist`, `line`.
- Old names (`paper`, `ink`, `neem-*`, `laal-*`, `dhoop-*`, `pen`, `pain-*`, `call-bg`…) are **re-pointed** to the new values.
- New components must use only the new names, which the P1 grep gate enforces on `src/components/v3/**`, `src/components/home/**`, `src/components/call-v3/**`, `src/components/family/**` and `src/components/stage/**`.
- P10 optionally renames the leftovers.

Contrast was measured with the WCAG formula on 10 Dec:
- Text: `neel` on `chalk` 15.7:1, `neel-2` on `chalk` 7.2:1, `neel-3` on `chalk` 5.3:1, white on `call` 5.3:1, white on `stop` 5.6:1, `neel` on `haldi` 9.7:1, `haldi-ink` on `haldi` 5.3:1.
- On the dark call surface: `chalk` on `call-bg` 17.5:1, `call-text-2` on `call-bg` 11.1:1, `haldi` on `call-bg` 10.8:1.
- Non-text: the `field` border on `chalk` is 3.0:1.

### 4.1 Paste into `src/app/globals.css`, inside the existing `@theme { … }` block

Replace the old values in place, and keep the token *names* that are already there.

```css
@theme {
  /* ── v3 "Subah ka phone" palette ─────────────────────────────── */
  --color-chalk: #fffdf8;          /* page background (not cream) */
  --color-mist: #f1f3f7;           /* neutral panel */
  --color-line: #dde1ea;           /* dividers inside panels only; no section hairlines */
  --color-haldi-100: #fff4d6;      /* hero wash, soft panels */
  --color-haldi: #f6c343;          /* morning light, active numeral, highlight */
  --color-haldi-600: #e0a800;      /* haldi pressed / focus on dark */
  --color-haldi-ink: #5a4a00;      /* text on haldi */
  --color-neel: #14213d;           /* primary text, phone body */
  --color-neel-2: #4b5675;         /* secondary text */
  --color-neel-3: #5f6a85;         /* meta text (≥15px) */
  --color-field: #8a93a8;          /* input borders, 3:1 */
  --color-call: #0f7b4f;           /* answer / start / success */
  --color-call-press: #0b6340;
  --color-call-50: #e7f4ee;
  --color-stop: #c62828;           /* STOP / red flag ONLY */
  --color-stop-press: #a51f1f;
  --color-stop-50: #fdecec;
  --color-phone-body: #14213d;
  --color-phone-screen: #0e1730;
  --color-phone-key: #22305a;
  --color-phone-key-text: #fffdf8;

  /* ── alias layer: old names → new values (delete in P10 if time) ── */
  --color-paper: var(--color-chalk);
  --color-paper-2: var(--color-mist);
  --color-sheet: #ffffff;
  --color-ink: var(--color-neel);
  --color-ink-2: var(--color-neel-2);
  --color-ink-3: var(--color-neel-3);
  --color-rule: var(--color-line);
  --color-neem-50: var(--color-call-50);
  --color-neem-100: #cdebdd;
  --color-neem-300: #7ccba6;       /* on dark surfaces: 9.3:1 on call-bg */
  --color-neem-500: var(--color-call);
  --color-neem-600: var(--color-call);
  --color-neem-700: var(--color-call);
  --color-neem-800: var(--color-call-press);
  --color-laal-50: var(--color-stop-50);
  --color-laal-100: #f8d3d3;
  --color-laal-600: var(--color-stop);
  --color-laal-700: var(--color-stop-press);
  --color-laal-ink: #8e1b1b;
  --color-dhoop-100: var(--color-haldi-100);
  --color-dhoop-300: var(--color-haldi);
  --color-dhoop-500: var(--color-haldi-600);
  --color-pen: var(--color-neel);
  --color-pain-kam: var(--color-neel-2);
  --color-pain-kam-bg: var(--color-mist);
  --color-pain-thoda: var(--color-neel);
  --color-pain-thoda-bg: var(--color-haldi-100);
  --color-pain-bahut: var(--color-neel);
  --color-pain-bahut-bg: #e3e7f0;
  --color-call-bg: var(--color-phone-screen);
  --color-call-surface: #18244a;
  --color-call-line: #2a3966;
  --color-call-text: var(--color-chalk);
  --color-call-text-2: #c5cce0;
  /* WhatsApp replica tokens (--color-wa-*) stay exactly as they are. */

  /* ── type ─────────────────────────────────────────────────────── */
  --font-display: var(--font-baloo), var(--font-baloo-paaji), ui-sans-serif, system-ui, sans-serif;
  --font-display-pa: var(--font-baloo-paaji), var(--font-baloo), sans-serif;
  --font-sans: var(--font-mukta), var(--font-mukta-mahee), ui-sans-serif, system-ui, sans-serif;
  --font-deva: var(--font-mukta), "Noto Sans Devanagari", sans-serif;
  --font-devanagari: var(--font-mukta), "Noto Sans Devanagari", Mangal, sans-serif;
  --font-gurmukhi: var(--font-mukta-mahee), var(--font-noto-gurmukhi), "Noto Sans Gurmukhi", sans-serif;
  --font-mono: var(--font-sans);   /* alias: kills the mono look everywhere at once; P1 grep bans new font-mono */
  --text-caption: 0.9375rem;       /* 15px floor — never smaller */
  --text-caption--line-height: 1.45;
  --text-body: 1.125rem;           /* 18px */
  --text-body--line-height: 1.6;
  --text-elder: 1.75rem;           /* 28px elder minimum */
  --text-elder--line-height: 1.5;
  --text-elder-btn: 2rem;          /* 32px elder buttons */
  --text-elder-btn--line-height: 1.2;
  --text-h2: clamp(2rem, 1.4rem + 1.6vw, 2.5rem);
  --text-h2--line-height: 1.2;
  --text-h1: clamp(2.5rem, 1.2rem + 4.2vw, 4.5rem);
  --text-h1--line-height: 1.15;
  --text-display: clamp(2.5rem, 1.2rem + 4.2vw, 4.5rem);
  --text-display--line-height: 1.15;
  --text-numeral: clamp(10rem, 22vw, 20rem);
  --text-numeral--line-height: 1;

  /* ── shape ────────────────────────────────────────────────────── */
  --radius-phone: 40px;
  --radius-panel: 24px;
  --radius-elder: 20px;
  --radius-pill: 999px;
  --radius-device: 40px;           /* alias for old surface-call frame */
  --shadow-phone: 0 1px 0 rgb(20 33 61 / 0.06), 0 40px 80px -36px rgb(20 33 61 / 0.45);
  --shadow-device: var(--shadow-phone);

  /* ── motion (see §5) ──────────────────────────────────────────── */
  --ease-out: cubic-bezier(0.22, 1, 0.36, 1);
  --ease-pop: cubic-bezier(0.34, 1.56, 0.64, 1);
  --animate-phone-ringing: phone-ringing 1.2s var(--ease-out) infinite;
  --animate-count-pop: count-pop 180ms var(--ease-pop) both;
  --animate-wa-in: wa-in 240ms var(--ease-out) both;
  --animate-line-in: line-in 200ms var(--ease-out) both;
}
```

Add to `:root` (motion durations, used by §5):
```css
:root {
  --dur-count: 180ms; --dur-wa: 240ms; --dur-line: 200ms; --dur-ring: 1200ms; --dur-stop: 0ms; --dur-press: 120ms;
  --background: var(--color-chalk); --foreground: var(--color-neel);
  --primary: var(--color-call); --primary-foreground: #ffffff;
  --destructive: var(--color-stop); --ring: var(--color-neel);
  --radius: 14px;
  --size-tap: 3.5rem; --size-tap-elder: 4.5rem; --size-tap-hero: 5rem;
}
```
**Keep these so existing tests pass:**
- `.wordmark-deva::after` and the `prefers-reduced-motion` block (`tests/landing-voice.test.ts`).
- `[data-safety="stop"]` (`tests/motion-hooks.test.ts`).
- `--dur-reveal`, `--dur-kenburns` and `[data-reveal-photo]` stay **only until P7**, which updates `motion-hooks.test.ts` and then deletes the reveal and Ken Burns CSS.

**Set `<body>`** in `app/layout.tsx` to `bg-chalk text-neel`, and change `viewport.themeColor` to `#FFFDF8`.

### 4.2 Fonts: rewrite `src/lib/i18n/fonts.ts` (exact next/font API, checked against next 16.4.6 `font-data.json` on the Mac)

| Family | next/font export | Weights available | Subsets available |
|---|---|---|---|
| Baloo 2 | `Baloo_2` | 400–800, variable | devanagari, latin, latin-ext, vietnamese |
| Baloo Paaji 2 | `Baloo_Paaji_2` | 400–800, variable | gurmukhi, latin, latin-ext, vietnamese |
| Mukta | `Mukta` | 200,300,400,500,600,700,800, **not variable** (weights required) | devanagari, latin, latin-ext |
| Mukta Mahee | `Mukta_Mahee` | 200…800, **not variable** (weights required) | gurmukhi, latin, latin-ext |

```ts
import {
  Baloo_2, Baloo_Paaji_2, Mukta, Mukta_Mahee,
  Noto_Sans_Bengali, Noto_Sans_Gujarati, Noto_Sans_Kannada, Noto_Sans_Malayalam,
  Noto_Sans_Oriya, Noto_Sans_Tamil, Noto_Sans_Telugu, Noto_Sans_Gurmukhi, Noto_Nastaliq_Urdu,
} from "next/font/google";

// Display + numerals. Variable font: no weight list needed (400–800 axis).
const baloo = Baloo_2({ subsets: ["latin", "devanagari"], variable: "--font-baloo", display: "swap" });
const balooPaaji = Baloo_Paaji_2({ subsets: ["gurmukhi", "latin"], variable: "--font-baloo-paaji", display: "swap", preload: false });
// Text. Static families: list only the weights we use.
const mukta = Mukta({ subsets: ["latin", "devanagari"], weight: ["400", "500", "600", "700"], variable: "--font-mukta", display: "swap" });
const muktaMahee = Mukta_Mahee({ subsets: ["gurmukhi", "latin"], weight: ["400", "500", "600", "700"], variable: "--font-mukta-mahee", display: "swap", preload: false });
// Keep Noto Gurmukhi as a fallback and the 9 other Noto families exactly as they are now (preload: false).
```
**`SCRIPT_FONT_CLASS`:**
- `latin` → `mukta.variable`
- `devanagari` → `mukta.variable`
- `gurmukhi` → `muktaMahee.variable`
- the other scripts stay on Noto.

**`fontVariablesForUiLocale`** must always include `baloo.variable`, `balooPaaji.variable`, `mukta.variable` and `muktaMahee.variable`, plus the active script's family. With `preload: false` on the Paaji and Mahee faces, only Latin + Devanagari is preloaded on the default en/hi pages; Punjabi loads on demand.

**Delete** the `Eczar`, `Atkinson_Hyperlegible_Next`, `Atkinson_Hyperlegible_Mono` and `Inter` imports and their variables. Grep first: `--font-eczar`, `--font-atkinson*` and `--font-inter` must have no other users after P1 (today they're only in `globals.css @theme` and `fonts.ts`).

**Gurmukhi display:** add to the `@layer base` of `globals.css`:
```css
:lang(pa) .font-display, :lang(pa-IN) .font-display, .font-display:lang(pa) { font-family: var(--font-display-pa); }
:lang(hi) h1, :lang(hi) h2, :lang(pa) h1, :lang(pa) h2 { line-height: 1.35; }
:lang(hi), :lang(pa) { line-height: 1.75; }
```
**CLS:** next/font's `adjustFontFallback` is on by default, and `e2e/motion.spec.ts` "landing layout shift ≤ 0.02" stays the guard.

**Docker:** `next build` fetches Google Fonts at build time, which is already true today. The fresh-clone `docker compose up` needs network, as it does now.

### 4.3 `docs/plan-v3/DESIGN.md` (P1 writes it; AGENTS.md "v3 rules" points to it)
- Contents: §4 tokens, §5 motion and the ban list.
- **Ban list:**
  - `font-mono`, `Eczar`, `uppercase tracking-*` eyebrow labels and hairline section rules (`hang-rule`, `border-t` on `<section>`)
  - two-line buttons with role sublabels
  - `data-reveal` and IntersectionObserver reveals on `/`
  - any `<img>` from `public/media` with a visible Gemini sparkle
  - raw hex in v3 components except inside `family-phone.tsx` (`wa-*`)
  - `bg-red-*`, `emerald-*`, `sky-*` and `stone-*` in v3 components
  - the words in AGENTS.md's banned list
- **Grep gate:** new `scripts/check-v3-design.mts`, wired into `scripts/gate.sh` after the banned-phrase check. It fails on those patterns inside the v3 component folders listed in §4, plus `src/app/call/**` and `src/app/stage/**`.

> Tailwind note: if an aliased colour renders as transparent in the build, move the alias block into the existing `@theme inline { … }` block. `inline` resolves `var()` references at build time. Check this with `p1-tokens-*` screenshots before going on.

---

## 5. Motion spec, tied to audio events

**Principle:** motion happens only in response to sound or a tap. There are no scroll reveals, no ambient loops and no Ken Burns. Every animation below is driven by a `CallEvent` (§3.2) or by `levelRef` (live amplitude).

### 5.1 Event → motion table

| Trigger (source) | Element | Motion | Duration / easing | Reduced motion | During STOP |
|---|---|---|---|---|---|
| Page load, phase `idle` on the hero (no audio) | `KeypadPhone[data-state=ringing]` on `/` only | Phone tilts ±2°, 3 times, then a 2 s rest; a haldi halo ring scales 1→1.25 and fades | `--animate-phone-ringing` 1.2 s loop, **CSS only**, max 3 loops then rest (iteration via `animation: … 3`, restarted by JS every 6 s while idle) | No tilt, no halo. A static haldi border and a "Calling…" label. | n/a |
| `ring` event (`/call`, `/stage`) | `KeypadPhone` and the Accept button | Same tilt, plus the ringtone from `playRingtone()` (Web Audio, already built) | 1.2 s loop until `answer` | Static | n/a |
| `answer` | Phone screen | Screen goes from dark to `call-bg`, and the caller label crossfades to the timer | 200 ms `--ease-out` | Instant swap | n/a |
| `speaking` on + `levelRef` (speaker) | `Waveform` (24 bars) | `scaleY = 0.15 + 0.85 * level_i`. `level_i` comes from AnalyserNode frequency bins (64-bin FFT → 24 bars), smoothed with an EMA α=0.35. Updated in rAF at most 30 fps. Transforms only. | Continuous | Single static bar row at 0.3 height. The text label "Sahara is speaking" / "सहारा बोल रही है" carries the meaning. | **Loop cancelled** (bars freeze in place) |
| `listening` on + mic level (`useMicRmsLevel`, existing) | `Waveform source="mic"` | Same bars in `haldi` | Continuous | Static | Cancelled |
| `line` (Sahara line starts playing) | `TranscriptLine` (current) | New line fades and slides 6 px up; the previous line dims to 60% | `--animate-line-in` 200 ms | Instant | Frozen |
| `count` (value n) | `BigCount` digit + numeral word | `key={value}` remounts: scale 0.85→1 with the `count-pop` overshoot, plus a haldi fill pulse behind the digit (opacity 0.6→0) | 180 ms `--ease-pop`, pulse 400 ms | No scale and no pulse. Digit swaps instantly; `aria-live` still announces. | Frozen at the last number |
| Exercise changes (`line.exercise`) | `ExerciseFigure` | Existing `plate-anim` pose loop (2.4 s) | Existing | Existing reduced rule (pose A only) | **Paused** (`animation-play-state: paused`) |
| `saved` (WhatsApp sent) | `FamilyPhone` new bubble | Slides in from below 16 px with a fade. The tick goes grey ✓ → grey ✓✓ (500 ms) → blue ✓✓ (1,000 ms), from existing `WhatsAppBubble` stages. | `--animate-wa-in` 240 ms | Instant; ticks shown final | n/a (STOP shows the urgent bubble with no slide) |
| `stop` | Whole page | **Instant freeze** (§5.2). The `StopScreen` appears with no transition. | **0 ms** | Same | — |
| Button press (any) | `CallButton`, `ElderButton` | `scale(0.98)` | 120 ms | None | ElderButtons hidden behind StopScreen |

### 5.2 STOP freeze (must hold in under 100 ms, measured)
1. `openSafetyStop(kind)` (§3.3 step 2) runs synchronously in the same task as the keypad press or STT final:
   - `voice.cancel()`, which pauses the shared `<audio>` and cancels speechSynthesis
   - `gatewayPlaybackRef.current?.cancel()`, in gateway paths (already present)
   - `activateSafetyStop()`, which sets `html[data-safety="stop"]` and pauses all `<video>` (already present)
   - `setSafetyOverlay(true)`
   - `events.emit({ type: "stop" })`
2. Add this global CSS to `globals.css`, after the existing `[data-safety="stop"]` rules:
   ```css
   [data-safety="stop"] *, [data-safety="stop"] *::before, [data-safety="stop"] *::after {
     animation-play-state: paused !important;
     transition: none !important;
   }
   [data-safety="stop"] [data-stop-surface] * { animation: none !important; }
   ```
3. Every rAF loop (`Waveform`, `VoiceLine`, `useMicRmsLevel`, hero idle restart timer) checks `document.documentElement.dataset.safety === "stop"` each frame and returns without scheduling another frame. Waveform also subscribes to `stop` and cancels immediately.
4. `StopScreen` renders with `data-stop-surface` and no `motion-*` or `animate-*` classes.
5. **Measured by test (P5):** after clicking `call-stop-key`, within 100 ms:
   - `document.getAnimations().filter(a => a.playState === "running").length === 0` for the **whole document**, not just the panel as today
   - `safety-halt` is visible
   - the `<audio>` element is `paused === true`
6. Resetting the call (`resetCall`) calls `clearSafetyStop()`, which is existing behaviour.

### 5.3 Speaker amplitude (AnalyserNode)
- `attachSpeakerLevel(audio)` runs **once**, inside `api.unlockAudio()`, during the user gesture:
  - it creates one `AudioContext`, then `ctx.createMediaElementSource(audio)` → `AnalyserNode` (fftSize 128) → `ctx.destination`
  - it calls `ctx.resume()`
  - it never calls `ctx.close()` during the page's life
- **Same-origin only.** `/clips/*` and `/api/tts` are same-origin (`lib/voice/gateway-play-url.ts`), so the analyser reads real data. Set `audio.crossOrigin = "anonymous"` anyway.
- **Danger:** once a media element is routed into an AudioContext, it plays **only** through that context. If `ctx.state !== "running"` after `resume()`, call `detach()`, which reloads the element without the graph, and fall back to a **synthetic envelope**: `level = speaking ? 0.35 + 0.25*sin(t*9) + 0.15*noise : 0`. The same fallback applies to speechSynthesis lines, which have no element.
- **Kill switch:** `?amp=0` (also in the drawer's Health tab) forces the synthetic envelope. Rehearse with both settings.

### 5.4 Offline and failure fallback for the hero
- **When it kicks in:** if `ensureDemoSession` or `/api/state` fails, or no first Sahara line has started within **4 s** of Answer.
- **What it does:** the hero switches to **Replay**. It plays `public/demo/replay-call.mp3` with `public/demo/replay-call.json` (existing `ReplayPlayer` logic in `components/demo/replay-player.tsx` and `lib/client/replay.ts`) through the same `KeypadPhone`, `BigCount` and `TranscriptLine`, using the JSON's timestamps for `line` and `count` events.
- **Honesty:** a visible chip shows "Recorded call" / "रिकॉर्ड की हुई कॉल" (`home.replayChip`) for the whole replay. The manifest's `kind` is `"simulated"`; never present it as live.

### 5.5 Reduced motion
- The global `prefers-reduced-motion` block already clamps durations. On top of that, `useReducedMotion()` (`lib/client/use-reduced-motion.ts`, existing) turns off:
  - the ringing tilt
  - the count pop
  - Waveform bars, which get a static row plus a text state
  - the WA slide
- Meaning is never carried by motion alone. Every state has a text label: "Calling…", "Sahara is speaking", "Listening", "Stopped".

---

## 6. i18n and copy

### 6.1 Mechanics (unchanged system, new keys)
- **Key master:** `src/lib/i18n/messages/en-IN.json`. Every key must exist and be non-empty in **all 14 catalogs** (`scripts/check-i18n.mts`).
- **Filling the beta catalogs:** for `mr, bn, ta, te, gu, kn, ml, or, as, ur`, fill new keys with the **English** value, never the Hindi value.
  - `tests/i18n-hindi-copy.test.ts` caps how many values may equal Hindi (baseline file) and forbids any in `en-IN`, `hi-Latn` and `pa`.
  - P7 adds `scripts/i18n-add-keys.mts`, which reads a small `keys-v3.json` (`{ key: { en, hi, pa, "hi-Latn"? } }`) and writes all 14 catalogs. `hi-Latn` defaults to the `en` value when it's missing.
- **Placeholders:** `{name}`, `{family}`, `{n}`, `{total}`, `{done}`, `{time}`, `{before}`, `{after}`, `{s}`. Add `fmt(template, vars)` to `src/lib/i18n/index.ts` with a unit test. `t()` doesn't interpolate today.
- **Voice samples** are spoken-language content shown deliberately: numerals, transcript, the 9-key "रुको" label, greeting tiles and the elder's quote.
  - Every such element gets the `data-voice-sample` attribute and `lang=<call lang>`.
  - The one-language e2e specs (§7) strip `[data-voice-sample]`, the way `no-dev-text`'s one-language test already strips `[data-transcript]`.
  - This is what lets the English landing page show real Hindi and Punjabi call content and still pass "no Devanagari on the English UI".
- **Gloss rule:** show the English gloss under a transcript line only when the UI locale is English and the call is Hindi or Punjabi. A Hindi UI shows Devanagari only (no Latin runs). A Punjabi UI shows Gurmukhi only.

### 6.2 Keys to ADD

The hero lines are from the approved plan. `pa` = **DRAFT, needs the Punjabi reviewer at the Sat 12:00 gate**. The `hi` lines are drafts too; ask Aman to read them once.

| Key | en-IN | hi | pa (DRAFT) |
|---|---|---|---|
| `home.navHear` | Hear a call | कॉल सुनिए | ਕਾਲ ਸੁਣੋ |
| `home.h1` | You can't be there every morning. Sahara calls Papa at 7:30. | आप हर सुबह पास नहीं हो सकते। सहारा पापा को 7:30 बजे फ़ोन करती है। | ਤੁਸੀਂ ਹਰ ਸਵੇਰ ਕੋਲ ਨਹੀਂ ਹੋ ਸਕਦੇ। ਸਹਾਰਾ ਪਾਪਾ ਨੂੰ 7:30 ਵਜੇ ਫ਼ੋਨ ਕਰਦੀ ਹੈ। |
| `home.sub` | A 10-minute phone call, on any phone, even a keypad phone. It counts his chair exercises in Hindi or Punjabi, stops the moment he says it hurts, and WhatsApps you how it went. | किसी भी फ़ोन पर, कीपैड वाले पर भी, 10 मिनट की कॉल। कसरत गिनकर करवाती है, दर्द बताते ही रुक जाती है, और आपको WhatsApp पर बताती है। | ਕਿਸੇ ਵੀ ਫ਼ੋਨ 'ਤੇ, ਕੀਪੈਡ ਵਾਲੇ 'ਤੇ ਵੀ, 10 ਮਿੰਟ ਦੀ ਕਾਲ। ਕਸਰਤ ਗਿਣ ਕੇ ਕਰਵਾਉਂਦੀ ਹੈ, ਦਰਦ ਦੱਸਦੇ ਹੀ ਰੁਕ ਜਾਂਦੀ ਹੈ, ਅਤੇ ਤੁਹਾਨੂੰ WhatsApp 'ਤੇ ਦੱਸਦੀ ਹੈ। |
| `home.cta` | Answer the call | कॉल उठाइए | ਕਾਲ ਚੁੱਕੋ |
| `home.callLang` | Call language | कॉल की भाषा | ਕਾਲ ਦੀ ਭਾਸ਼ਾ |
| `home.trust` | Voice by Sarvam · Exercise coach, not a doctor | आवाज़: Sarvam · कसरत कोच, डॉक्टर नहीं | ਆਵਾਜ਼: Sarvam · ਕਸਰਤ ਕੋਚ, ਡਾਕਟਰ ਨਹੀਂ |
| `home.calling` | Calling… | कॉल आ रही है… | ਕਾਲ ਆ ਰਹੀ ਹੈ… |
| `home.tryHint` | Try it: say "seene mein dard" (chest pain), or press 9. | आज़माइए: "सीने में दर्द" बोलिए, या 9 दबाइए। | ਅਜ਼ਮਾਓ: "ਛਾਤੀ ਵਿੱਚ ਦਰਦ" ਬੋਲੋ, ਜਾਂ 9 ਦਬਾਓ। |
| `home.stopKeyAria` | Press 9 to stop the call | कॉल रोकने के लिए 9 दबाइए | ਕਾਲ ਰੋਕਣ ਲਈ 9 ਦਬਾਓ |
| `home.exerciseOf` | Exercise {n} of {total} | कसरत {n} / {total} | ਕਸਰਤ {n} / {total} |
| `home.afterCall` | {family} got this on WhatsApp | {family} को WhatsApp पर यह मिला | {family} ਨੂੰ WhatsApp 'ਤੇ ਇਹ ਮਿਲਿਆ |
| `home.replayChip` | Recorded call | रिकॉर्ड की हुई कॉल | ਰਿਕਾਰਡ ਕੀਤੀ ਕਾਲ |
| `home.familyTitle` | Every morning, a three-line message. | हर सुबह, तीन लाइन का संदेश। | ਹਰ ਸਵੇਰ, ਤਿੰਨ ਲਾਈਨਾਂ ਦਾ ਸੁਨੇਹਾ। |
| `home.familyBody` | Did he do it, how was the pain, anything to watch. Nothing to install on Papa's phone. | कसरत हुई या नहीं, दर्द कैसा था, किस बात का ध्यान रखें। पापा के फ़ोन पर कुछ इंस्टॉल नहीं करना। | ਕਸਰਤ ਹੋਈ ਜਾਂ ਨਹੀਂ, ਦਰਦ ਕਿਵੇਂ ਸੀ, ਕਿਸ ਗੱਲ ਦਾ ਧਿਆਨ ਰੱਖਣਾ। ਪਾਪਾ ਦੇ ਫ਼ੋਨ 'ਤੇ ਕੁਝ ਇੰਸਟਾਲ ਨਹੀਂ ਕਰਨਾ। |
| `home.familyLink` | See the family view | परिवार वाला पेज देखिए | ਪਰਿਵਾਰ ਵਾਲਾ ਪੰਨਾ ਵੇਖੋ |
| `home.safetyTitle` | Three ways to stop. One of them needs no AI. | रुकने के तीन तरीके। एक में AI की ज़रूरत ही नहीं। | ਰੁਕਣ ਦੇ ਤਿੰਨ ਤਰੀਕੇ। ਇੱਕ ਵਿੱਚ AI ਦੀ ਲੋੜ ਹੀ ਨਹੀਂ। |
| `home.safety1Title` / `Body` | Press 9 / The keypad stops the call at once, on any phone. Nothing to hear or understand. | 9 दबाइए / कीपैड से कॉल तुरंत रुकती है, किसी भी फ़ोन पर। कुछ सुनने-समझने की ज़रूरत नहीं। | 9 ਦਬਾਓ / ਕੀਪੈਡ ਨਾਲ ਕਾਲ ਤੁਰੰਤ ਰੁਕਦੀ ਹੈ, ਕਿਸੇ ਵੀ ਫ਼ੋਨ 'ਤੇ। ਕੁਝ ਸੁਣਨ-ਸਮਝਣ ਦੀ ਲੋੜ ਨਹੀਂ। |
| `home.safety2Title` / `Body` | Say "ruko" / Sahara stops mid-sentence and waits. | "रुको" बोलिए / सहारा वाक्य के बीच में रुककर इंतज़ार करती है। | "ਰੁਕੋ" ਬੋਲੋ / ਸਹਾਰਾ ਵਾਕ ਦੇ ਵਿਚਕਾਰ ਰੁਕ ਕੇ ਉਡੀਕ ਕਰਦੀ ਹੈ। |
| `home.safety3Title` / `Body` | Say it hurts / Chest pain, dizziness, a fall: Sahara stops, asks him to sit, and sends you an urgent WhatsApp. | दर्द बताइए / सीने में दर्द, चक्कर, गिरना: सहारा रुकती है, बैठने को कहती है, और आपको ज़रूरी WhatsApp भेजती है। | ਦਰਦ ਦੱਸੋ / ਛਾਤੀ ਵਿੱਚ ਦਰਦ, ਚੱਕਰ, ਡਿੱਗਣਾ: ਸਹਾਰਾ ਰੁਕਦੀ ਹੈ, ਬੈਠਣ ਲਈ ਕਹਿੰਦੀ ਹੈ, ਅਤੇ ਤੁਹਾਨੂੰ ਜ਼ਰੂਰੀ WhatsApp ਭੇਜਦੀ ਹੈ। |
| `home.safetyLink` | Read the safety rules | सुरक्षा के नियम पढ़िए | ਸੁਰੱਖਿਆ ਦੇ ਨਿਯਮ ਪੜ੍ਹੋ |
| `home.langTitle` | In the language he grew up with. | उसी भाषा में, जिसमें वे बड़े हुए। | ਉਸੇ ਬੋਲੀ ਵਿੱਚ, ਜਿਸ ਵਿੱਚ ਉਹ ਵੱਡੇ ਹੋਏ। |
| `home.langLive` | Live: Hindi, Punjabi, English | अभी: हिंदी, पंजाबी, अंग्रेज़ी | ਹੁਣ: ਹਿੰਦੀ, ਪੰਜਾਬੀ, ਅੰਗਰੇਜ਼ੀ |
| `home.langBeta` | Beta: Marathi, Bengali and 8 more | बीटा: मराठी, बांग्ला और 8 भाषाएँ | ਬੀਟਾ: ਮਰਾਠੀ, ਬੰਗਲਾ ਅਤੇ 8 ਹੋਰ |
| `home.langTap` | Tap a greeting to hear it. | सुनने के लिए नमस्ते पर टैप कीजिए। | ਸੁਣਨ ਲਈ ਨਮਸਕਾਰ 'ਤੇ ਟੈਪ ਕਰੋ। |
| `footer.coach` | Exercise coach, not a doctor. In an emergency, call 112. | कसरत कोच, डॉक्टर नहीं। आपात स्थिति में 112 पर कॉल करें। | ਕਸਰਤ ਕੋਚ, ਡਾਕਟਰ ਨਹੀਂ। ਐਮਰਜੈਂਸੀ ਵਿੱਚ 112 'ਤੇ ਕਾਲ ਕਰੋ। |
| `footer.safety` | Safety | सुरक्षा | ਸੁਰੱਖਿਆ |
| `footer.built` | Built by Aman Bhogal for India Runs on Voice | अमन भोगल ने बनाया · Scaler × Wispr Flow हैकाथॉन | ਅਮਨ ਭੋਗਲ ਨੇ ਬਣਾਇਆ · Scaler × Wispr Flow ਹੈਕਾਥੌਨ |
| `elderCall.start` | Start call now | अभी कॉल करें | ਹੁਣੇ ਕਾਲ ਕਰੋ |
| `elderCall.acceptAria` | Accept call | कॉल उठाएँ | ਕਾਲ ਚੁੱਕੋ |
| `elderCall.declineAria` | Decline call | कॉल काटें | ਕਾਲ ਕੱਟੋ |
| `elderCall.yes` / `no` / `stop` | Yes / No / Stop | हाँ / नहीं / रुको | ਹਾਂ / ਨਹੀਂ / ਰੁਕੋ |
| `elderCall.speak` | Speak | बोलिए | ਬੋਲੋ |
| `elderCall.listening` | Listening… | सुन रही हूँ… | ਸੁਣ ਰਹੀ ਹਾਂ… |
| `elderCall.speaking` | Sahara is speaking | सहारा बोल रही है | ਸਹਾਰਾ ਬੋਲ ਰਹੀ ਹੈ |
| `elderCall.of` | of {total} | {total} में से | {total} ਵਿੱਚੋਂ |
| `elderCall.end` | End call | कॉल काटें | ਕਾਲ ਕੱਟੋ |
| `elderCall.help` | Help · 112 | मदद · 112 | ਮਦਦ · 112 |
| `elderCall.sending` | Sending {family} a message… | {family} को संदेश जा रहा है… | {family} ਨੂੰ ਸੁਨੇਹਾ ਜਾ ਰਿਹਾ ਹੈ… |
| `elderCall.ended` | Well done. {done} of {total} today. | शाबाश। आज {total} में से {done}। | ਸ਼ਾਬਾਸ਼। ਅੱਜ {total} ਵਿੱਚੋਂ {done}। |
| `elderCall.newCall` | New call | नई कॉल | ਨਵੀਂ ਕਾਲ |
| `fam.todayDone` | {name} did his exercises today. | {name} ने आज कसरत कर ली। | {name} ਨੇ ਅੱਜ ਕਸਰਤ ਕਰ ਲਈ। |
| `fam.todayStopped` | Today's call stopped early. You were alerted. | आज की कॉल बीच में रुकी। आपको बताया गया। | ਅੱਜ ਦੀ ਕਾਲ ਵਿਚਾਲੇ ਰੁਕੀ। ਤੁਹਾਨੂੰ ਦੱਸਿਆ ਗਿਆ। |
| `fam.todayMissed` | {name} didn't pick up today. | {name} ने आज फ़ोन नहीं उठाया। | {name} ਨੇ ਅੱਜ ਫ਼ੋਨ ਨਹੀਂ ਚੁੱਕਿਆ। |
| `fam.todayMeta` | {time} call · {done} of {total} · pain {before} → {after} | {time} की कॉल · {total} में से {done} · दर्द {before} → {after} | {time} ਦੀ ਕਾਲ · {total} ਵਿੱਚੋਂ {done} · ਦਰਦ {before} → {after} |
| `fam.listen` | Listen to today's call | आज की कॉल सुनिए | ਅੱਜ ਦੀ ਕਾਲ ਸੁਣੋ |
| `fam.read` | Read the transcript | बातचीत पढ़िए | ਗੱਲਬਾਤ ਪੜ੍ਹੋ |
| `fam.week` / `fam.mornings` | This week / {n} of 7 mornings | इस हफ़्ते / 7 में से {n} सुबह | ਇਸ ਹਫ਼ਤੇ / 7 ਵਿੱਚੋਂ {n} ਸਵੇਰਾਂ |
| `fam.pain` | Pain after calls | कॉल के बाद दर्द | ਕਾਲ ਤੋਂ ਬਾਅਦ ਦਰਦ |
| `fam.wa` | What you got on WhatsApp | आपको WhatsApp पर क्या मिला | ਤੁਹਾਨੂੰ WhatsApp 'ਤੇ ਕੀ ਮਿਲਿਆ |
| `fam.alerts` / `fam.ack` / `fam.whoWeTold` | Alerts / I've called him / Who we told, and when | अलर्ट / मैंने फ़ोन कर लिया / किसे और कब बताया | ਅਲਰਟ / ਮੈਂ ਫ਼ੋਨ ਕਰ ਲਿਆ / ਕਿਸ ਨੂੰ ਤੇ ਕਦੋਂ ਦੱਸਿਆ |
| `fam.history` / `fam.settings` | Past calls / Settings | पिछली कॉल / सेटिंग्स | ਪਿਛਲੀਆਂ ਕਾਲਾਂ / ਸੈਟਿੰਗਾਂ |
| `fam.tabTime` / `tabProfile` / `tabConnections` | Call time / Profile and limits / Phone and WhatsApp | कॉल का समय / प्रोफ़ाइल और सीमाएँ / फ़ोन और WhatsApp | ਕਾਲ ਦਾ ਸਮਾਂ / ਪ੍ਰੋਫਾਈਲ ਅਤੇ ਹੱਦਾਂ / ਫ਼ੋਨ ਅਤੇ WhatsApp |
| `judge.title`, `judge.run`, `judge.controls`, `judge.safety`, `judge.replay`, `judge.health`, `judge.reset`, `judge.stage`, `judge.mic`, `judge.reply` ("Reply time, median: {s} s"), `judge.modeLive` / `modeBrowser` / `modeReplay` | English (presenter tool) | Hindi required (the one-language rule applies if the drawer is open in Hindi UI) | Punjabi draft |
| `stage.elder`, `stage.family` | {name}'s phone | {name} का फ़ोन | {name} ਦਾ ਫ਼ੋਨ |
| `stage.alertPending` | Urgent: Sahara stopped {name}'s exercise. Sending details… | ज़रूरी: सहारा ने {name} की कसरत रोकी। जानकारी भेज रही है… | ਜ਼ਰੂਰੀ: ਸਹਾਰਾ ਨੇ {name} ਦੀ ਕਸਰਤ ਰੋਕੀ। ਜਾਣਕਾਰੀ ਭੇਜ ਰਹੀ ਹੈ… |

**Reused existing keys (don't duplicate):**
- `voice.bySarvam` and `voice.offlineClips` (mode chip)
- `honest.coach`, `honest.waUntilConnected`, `honest.callToday`, `honest.callTodayLive` (the honesty line in the footer, chosen by demo rung)
- `call.*`: the transcript, keypad, speaker and mic labels in the drawer
- the `safety.*` page keys
- `lang.*`
- `dataScreen.*`
- `prototype.chip.*` (drawer mode)

**`hi-Latn` hero (draft, for the Hinglish UI):**
- `home.h1`: "Aap har subah paas nahin ho sakte. Sahara Papa ko 7:30 baje phone karti hai."
- `home.cta`: "Call uthaiye"

### 6.3 Keys to REMOVE

Mark them dead in P7 by adding them to `scripts/i18n-dead-keys.json`. Delete them in P10 only if there's time.
- `landing.*`: all 96 keys (replaced by `home.*`).
- `demo.judgeBadge`, `demo.judgeTitle`, `demo.deskIntro`, `demo.elderCta`, `demo.familyCta`, `demo.tryElder`, `demo.tryFamily`, `demo.linkCallScreen`, `demo.linkSafetyEval`, `demo.connecting`, `demo.errorOpen`.
- **Keep:** `demo.mode*`, `demo.rungHint*`, `demo.probe*`, `demo.replay*`, `demo.scenario.*` (the scenario keys are built dynamically in `scenario-cards.tsx`) and `demo.rungReasonProduct`.
- `nav.dashboard`, `nav.exercise`, `nav.history`, `nav.home`, `nav.profile`, `nav.schedule`, `nav.whatsapp`, `nav.tryCall`, `nav.familyTag`. **Keep** `nav.login`, `nav.signup`, `nav.logout` and `nav.settings`.
- `prototype.strip`, `prototype.stripHonesty`, `prototype.stripSession`, `sandbox.banner`, `dashboard.title`, `dashboard.today`, `media.heroVideoPause`, `media.heroVideoPlay`, `elder.*` (7 keys; ElderHome is deleted) and `history.title`. **Keep** `history.showLatin`, `history.hideLatin` and `history.expand`, which `Transcript` uses.
- `call.practice*` and `call.tipRedFlag` move into the drawer, so keep those.

**Copy rules:**
- On Hindi and Punjabi UI, no run of **3 or more Latin words** (`findLatinWordRuns`, `src/lib/i18n/latin-runs.ts`; it allows Sahara, WhatsApp, Chrome and 112). That's why `footer.built` says "Scaler × Wispr Flow" in hi and pa instead of "India Runs on Voice".
- No "AI-powered", "seamless", "real-time", "rings" or "calls your".
- No "prototype", "sandbox", "simulator", "Demo data" or "allow-list" on `/`, `/call` or `/family`.
- One honest line in the footer, picked by rung:
  - rung 2 → `honest.callToday` ("Today: a call in your browser.")
  - rung 0/1 with Exotel GO → `honest.callTodayLive`
- Swap the hero for the Exotel variant only if GO happens on Fri 18:00. That adds `home.ctaPhone` "Call my phone" and `home.subLive` "This is a real call. Pick up.", both added in P6 behind `NEXT_PUBLIC_SAHARA_PHONE_CTA=1`.

---

## 7. Tests

### 7.1 Existing Playwright specs (20 files): what breaks, when, and how to update

**Protected assertions.** The reviewer rejects any diff that weakens these:
- STOP leaves zero running animations
- `safety-halt` visible after keypad 9 and after "seene mein dard"
- Punjabi STOP has no Devanagari
- no banned dev text
- no console errors
- axe critical = 0
- no empty sections
- no horizontal overflow at 390 px
- the gateway fallback happens within 3 s
- the alert ack shows `alert-ack-time`

Updating a path or selector is fine. Deleting an `expect` is not, unless this table says so.

| Spec | Breaks in | Why | Update |
|---|---|---|---|
| `a11y-i18n.spec.ts` | P3 | `PAGES` lists `/login`, `/signup`, `/demo`; `/demo` now redirects | `PAGES = ["/", "/call", "/family", "/safety", "/stage"]`, with family/elder login per page via `demoLogin`. Keep the 14-locale overflow loop. Axe "critical only" runs on `/`, `/call` and `/family` (add the last two). |
| `auth-onboarding.spec.ts` | — | `/login`, `/signup` and `/onboarding` are kept | No change. |
| `call-hero-locales.spec.ts` | P5 | `/elder/session` and `call-locale-select` move | Go to `/call?judge=1&start=1`; the select lives in the drawer "Call controls". Second test: `/call?mode=local&start=1`, accept via `/Accept call\|कॉल उठाएँ/`, `push-to-talk`, `call-mode-chip` (sr-only) still contains Browser/Offline. |
| `elder-tap-targets.spec.ts` | P5 | `/elder`, `/elder/session` and `/elder/sos` redirect | Paths: `/call`, `/call?start=1`, `/call?sos=1`. Raise `MIN_TAP_PX` to **56** for `/call` (the elder rule). |
| `gateway-fallback.spec.ts` | P5 | path | `/call?mode=gateway&start=1`. The rest is unchanged. |
| `hero-layout.spec.ts` | P6 | the `.surface-call` card and the "Family dashboard" / "Try as elder" CTAs are gone | Rewrite: at 1024, 1280 and 1440, `KeypadPhone` (`[data-testid=keypad-phone]`) doesn't overlap `hero-answer`, and the h1 is fully inside the first viewport. Keep the 360 px header test, with paths `["/call"]`. |
| `media-public.spec.ts` | P7 | the manifest still lists old photos | Keep test 1 (every manifest file is served), and keep the manifest. Test 2 (no broken images) keeps working; there may be zero `<img>`. |
| `motion.spec.ts` | P6/P7 | hero video and LCP image are gone; reveal opacity; `/elder/session` | (1) Reduced motion: `hero-media` visible, `video` count 0, and `[data-state=ringing]` has no running animations. (2) Replace "LCP img priority" with: if `hero-media img` exists, assert `fetchpriority=high`; else assert `[data-testid=keypad-phone] svg` is visible. Delete the video toggle part (no video). (3) The mobile no-video test stays. (4) STOP: path `/call?mode=local&judge=1`, start via "Start call now", accept, wait for the typed reply box in the drawer, click `call-stop-key`, then assert **document-wide** zero running animations (§5.2). (5–6) The image-bytes and CLS tests stay. |
| `no-dev-text.spec.ts` | P3 | `APP_ROUTES` (21) includes redirecting routes, which is fine; `/demo?debug=1` expects `judge-safety-probe` | Add `/stage` to `APP_ROUTES`. Change the debug test to `/?judge=1&debug=1`, open the drawer tab "Safety test", and expect `judge-safety-probe`. `ONE_LANGUAGE_ROUTES`: replace `/demo`, `/elder` and `/elder/profile` with `/call` (elder) and `/stage`. In `collectOneLanguageText`, also strip `[data-voice-sample]`. `HEADER_PAGES` = `["/", "/login", "/call", "/family"]`. Mobile height limit: **≤ 4000 px** (down from 4800). |
| `no-empty-sections.spec.ts` | — | the new sections must have body text | No change; it now guards the new home. |
| `offline-l2.spec.ts` | P5 | path | `/call?start=1`. |
| `one-language-ui.spec.ts` | P6/P7 | the hero shows Devanagari voice samples on the English UI | `ROUTES = ["/", "/safety", "/call", "/family", "/stage"]`. Also strip `[data-voice-sample]` and `[data-testid="judge-drawer"]` in `visibleTextWithoutLogoAndLang`. For `/call` and `/family`, drop the "log out" wait (demo session has no logout); wait for `main` instead. **Note:** `/call` with an `en-IN` cookie shows English UI chrome while the call content stays a voice sample. |
| `punjabi-stop.spec.ts` | P5 | select and paths | `/call?mode=local&judge=1&lang=pa`, "Start call now", accept, type in the drawer reply box, then the same STOP assertions. Test 2: `/demo` → `/?judge=1` has no hydration errors. |
| `red-flag-dashboard.spec.ts` | P3/P8 | `/demo` probe moves to the drawer; dashboard rebuild | Test 1: `/?judge=1`, drawer tab "Safety test", same probe assertions. Test 2: `/family` (auto demo session) has an ack button `/I've called\|Acknowledge\|मैंने फ़ोन/`, and `alert-ack-time` appears. |
| `states.spec.ts` | P3/P8 | 4 of the 5 screens redirect | `SCREENS = [{ path: "/family", variant: "dashboard" }]`, plus `/family?sheet=settings&tab=time` with `variant: "schedule"` (keep the `DataScreenShell` variant inside the sheet). Drop `whatsapp`, `history` and `integrations`, and list them under "removed with route" in the P8 commit message. |
| `voice-sarvam.spec.ts`, `voice-sarvam-pa.spec.ts` | P5 | path and select | `/call?mode=gateway&start=1&judge=1`; Punjabi uses `?lang=pa` instead of `selectOption`. They need the gateway and keys, as before. |
| `fixtures.ts`, `helpers.ts` | P3 | `demoLogin` still works (`POST /api/auth/demo`) | Add `demoSession(page, role)`, which uses `GET /api/auth/demo/session?role=…&next=/`, and `openJudgeDrawer(page, tab)`. |

### 7.2 Existing vitest specs affected

| Spec | Change |
|---|---|
| `tests/motion-hooks.test.ts` | P7: replace the reveal and Ken Burns asserts with `--dur-count`, `--animate-count-pop`, and the freeze rule `[data-safety="stop"] *`. P10 deletes the `IN_VIEW_OBSERVER` case together with `lib/client/use-in-view.ts`. |
| `tests/i18n.test.ts` | The `isTabActive` block imports `components/app-nav`. Keep `app-nav.tsx` until P10, then delete both. |
| `tests/default-ui-locale.test.ts` | Add `/stage` → `en-IN`. `/call` → `hi` is already covered. |
| `tests/claim-ledger.test.ts` | `docs/claim-ledger.md` cites `src/app/demo/page.tsx` and `src/components/sandbox-banner.tsx`. Keep `demo/page.tsx` as the redirect file. If `sandbox-banner.tsx` is deleted (P10), update the ledger line to point at the footer honesty line in `src/components/v3/site-footer.tsx`. |
| `tests/safety-page.test.ts` | It reads `safety-trust-page.tsx` source for the `safety-eval-row-…`, `safety-eval-set-size`, `data-n` and `data-recall` attributes. The P10 restyle must keep those exact strings. |
| `tests/authz.test.ts` | It auto-discovers `src/app/api/**/route.ts`. The new `/api/auth/demo/session` is under the public `/api/auth` prefix, which is fine. Add explicit cases (below). |
| `tests/i18n-hindi-copy.test.ts` | No change. New keys must obey it (§6.1). |

### 7.3 New tests

**Vitest (node):**

| File | Package | Covers |
|---|---|---|
| `tests/call-pure.test.ts` | P2 | `mergeTranscriptLine`, `buildSessionPayload` (with and without ledger, keypad vs voice), `deriveCallFlags` (every mode-chip branch, `stopAlertState` sending/sent/idle), `intentBadgeFor`, `formatCallClock`. |
| `tests/call-events.test.ts` | P2 | Emitter order, unsubscribe, and a throw in one listener not blocking the others. |
| `tests/v3-redirects.test.ts` | P3 | `v3RedirectFor(pathname, search, session, mode)`. Every row of §1. `/demo` is exact-match only: `/demo/replay-call.json` → null. Query passthrough for `/elder/session?mode=gateway&start=1` → `/call?mode=gateway&start=1`. Demo vs live behaviour for a missing or wrong-role session. |
| `tests/demo-session-route.test.ts` | P3 | `GET /api/auth/demo/session`: 403 when `SAHARA_MODE=live`; reuses an existing `sbx` cookie (no reseed: a session saved before the swap is still in `readStore().sessions`); seeds when none; rejects `next=https://evil.com` and `next=//evil.com`. |
| `tests/i18n-fmt.test.ts` | P7 | `fmt()` placeholder fill, a missing var stays `{x}`, no HTML injection. |
| `tests/v3-design-gate.test.ts` | P1 | `scripts/check-v3-design.mts` fails on a fixture containing `font-mono` or `#0D7C66` in a v3 path, and passes on a clean one. |
| `tests/speaker-level.test.ts` | P9 | The synthetic-envelope function is bounded 0..1 and returns 0 when not speaking. The AnalyserNode path isn't testable in node; it's covered by e2e. |

**Playwright (new specs; all import from `./fixtures`):**

| File | Package | Covers |
|---|---|---|
| `e2e/review-shots.spec.ts` | P1→P10 | Review screenshots only, `SHOTS=1`. |
| `e2e/routes-v3.spec.ts` | P3 | Every old route lands on the target URL from §1 (anonymous **and** demo). `/demo/replay-call.json` is still 200 JSON. No route 404s. |
| `e2e/judge-drawer.spec.ts` | P3 | Closed by default (no `judge-drawer` in the DOM); `?judge=1` opens it; "J" toggles it; typing "j" inside an input doesn't; Escape closes it; focus is trapped; `Reset demo` works. |
| `e2e/one-action.spec.ts` | P5/P6/P8 | "One primary action per screen": on `/` above the fold, on `/call` idle and active, and on `/family` above the fold, exactly one element has `data-primary="true"`, and nothing else uses the primary filled style (`bg-call` / `bg-neem-700`). |
| `e2e/hero-call.spec.ts` | P6 | (1) Anonymous `/`, local mode with the speech stub: click `hero-answer` → within 4 s the phone screen shows a Sahara line, `big-count` appears during exercise 1, and there are no console errors. (2) Press keyboard 9 (or click `call-stop-key` on the phone) → `safety-halt` inside the hero in under 100 ms, with zero running animations. (3) Session save → `family-phone` shows a new bubble. (4) Forced failure (`route.abort` on `/api/auth/demo`) → `home.replayChip` visible within 4.5 s, and replay plays. (5) Reduced motion: no ringing animation. |
| `e2e/stop-freeze.spec.ts` | P5 | On `/call`: after `call-stop-key`, within 100 ms the document has zero running animations, `audio.paused` is true, and `html[data-safety=stop]` is set. Also covers "ruko" via the typed reply → calm `user_stop` variant (neel, not red). |
| `e2e/family-v3.spec.ts` | P8 | Today hero sentence present; WeekStrip has 7 dots; `?sheet=settings&tab=time` opens the sheet with the schedule editor; the alert ack works; `#whatsapp` is scrolled into view on `/family/whatsapp` redirect. |
| `e2e/stage.spec.ts` | P9 | `/stage` local mode: start, type "seene mein dard" in the drawer → left `safety-halt` and right `family-phone` pending urgent bubble appear **within 300 ms of each other**; after save, the pending bubble is replaced by the real message (ticks visible). |
| `e2e/no-hidden-empty.spec.ts` | P7 | Extends `no-empty-sections`: no element in `main` with `opacity:0` and height > 100 px (catches reveal-style blanks); no `section` with `display:none` that has a visible heading sibling (catches the Phase-1 "hid whole sections" trick). Runs at 390 and 1440. |
| `e2e/design-ban.spec.ts` | P1 | On `/`, `/call` and `/family`: no computed `font-family` containing `Eczar`, `Atkinson` or `monospace` on any visible text node; no element with `text-transform: uppercase` and `letter-spacing > 0.05em`. |

---

## 8. Composer packages (10, strictly one after another)

**The `data-primary` convention (P4 introduces it):** `CallButton` and `ElderButton` with `variant="primary"` render `data-primary="true"`. Nothing else may. `e2e/one-action.spec.ts` counts these.

### 8.0 Preamble: paste at the top of every package prompt
```
You are working in ~/sahara (branch v3-frontend). Read AGENTS.md (incl. the "v3 rules" section),
docs/plan-v3/DESIGN.md and the section of docs/plan-v3/frontend-build-spec.md named below.
Rules: TDD where a unit test is possible. Tests are silent (no audio through speakers; e2e uses
muted fixtures). Never git push. Never read or print .env.local or ../.secrets. Don't touch
/workspace or any opencode folder. Don't weaken or delete assertions listed as "protected" in §7.1.
Don't hide a section to make a test pass. When done: run the §0.4 commands, paste their real
output (pass/fail counts), list the screenshot files written, then `git commit -m "v3 P<n>: <goal>"`.
If a step fails twice, stop and report; do not improvise a workaround.
```
P1 copies this spec to `docs/plan-v3/frontend-build-spec.md` in the repo. `docs/plan*` is gitignored and private, as before.

### Package table

| # | Package | Est. build | Est. review | Depends on |
|---|---|---|---|---|
| P1 | Tokens, fonts, DESIGN.md, design gate, review-shots harness | 1.25 h | 0.4 h | — |
| P2 | CallEngine extraction (no UI change) | 2.0 h | 0.6 h | P1 |
| P3 | Demo access, redirects, middleware, judge drawer shell, header | 1.75 h | 0.5 h | P2 |
| P4 | v3 primitives (KeypadPhone, FamilyPhone, BigCount, Waveform, buttons …) | 1.5 h | 0.5 h | P1 |
| P5 | `/call` elder view, `/elder/session` redirect flip, STOP freeze test | 1.25 h | 0.5 h | P2, P3, P4 |
| P6 | Inline live hero call, replay fallback, `useAppState({enabled})` | 1.75 h | 0.6 h | P5 |
| P7 | Landing viewports 2–4, footer, delete old landing, i18n keys script | 1.25 h | 0.4 h | P6 |
| P8 | `/family` one screen and SettingsSheet | 1.5 h | 0.5 h | P3, P4 |
| P9 | Stage mode, speaker amplitude, motion polish | 1.5 h | 0.5 h | P5, P8 |
| P10 | Test sweep, axe, 390 px pass, `/safety` restyle, dead code and keys | 1.25 h | 0.5 h | all |
| | **Total** | **≈15 h** | **≈5 h** | |

---

### P1: Foundations (tokens, fonts, rules, shots harness), ≈1.25 h
**Goal:** the whole site re-colours to "Subah ka phone" through aliases, the new fonts load, and the rules and gates exist. No layout changes.

**Files:**
- `src/app/globals.css` (§4.1 block plus aliases plus the freeze rule from §5.2)
- `src/lib/i18n/fonts.ts` (§4.2)
- `src/app/layout.tsx` (font variable classes)
- `docs/plan-v3/DESIGN.md` (new, §4.3)
- `docs/plan-v3/frontend-build-spec.md` (copy)
- `AGENTS.md` (add a "v3 rules" section with the §0.2 override table; keep everything else)
- `scripts/check-v3-design.mts` (new) plus a `package.json` script `check:v3-design`, appended to `scripts/gate.sh`
- `tests/v3-design-gate.test.ts`
- `e2e/review-shots.spec.ts` (new, with the `shot()` helper)
- `e2e/design-ban.spec.ts`

**Acceptance:**
- §0.4 green
- `grep -rn "Eczar\|Atkinson" src/` returns nothing outside comments
- `npm run build` output lists no font errors
- old pages still render, with new colours
- `check:v3-design` scans only `src/components/v3`, `src/components/home`, `src/components/call-v3` and `src/app/(new pages)`, so old components don't fail it yet

**Review screenshots** (`e2e-artifacts/v3/p1/`):
- `home-1440.png`
- `home-390.png`
- `family-1440.png`
- `elder-session-390.png`
- `safety-1440.png`
- `safety-hi-1440.png` and `safety-pa-1440.png`: `/safety` with hi then pa cookies, used as the font specimen (no temporary specimen page)

**Review points:**
- text is neel, not black
- buttons are call green
- no teal left
- Devanagari renders in Baloo 2 / Mukta, and Gurmukhi in Baloo Paaji 2 / Mukta Mahee (glyphs not falling back to system Noto)

### P2: CallEngine extraction (pure refactor), ≈2.0 h
**Goal:** `call-screen.tsx` becomes a thin view over `useCallEngine()`. **No visible change, no behaviour change.**

**Files:** new
- `src/lib/call/call-types.ts`
- `call-pure.ts`
- `call-events.ts`
- `use-call-clock.ts`
- `use-call-mode.ts`
- `use-call-engine.ts`
- `call-engine-context.tsx`
- `speaker-level.ts` (stub that returns the synthetic envelope)

Edit `src/components/call/call-screen.tsx`. New tests: `tests/call-pure.test.ts` and `tests/call-events.test.ts`.

**Order:** exactly §3.3 steps 1→6. After each step run the characterization subset (§3.3) and paste the counts.

**Acceptance:**
- §0.4 green, with the full e2e count unchanged against the P1 baseline (paste both)
- `call-screen.tsx` ≤ 600 lines
- `use-call-engine.ts` has no JSX
- `git diff --stat` touches no file outside `src/lib/call/`, `src/components/call/call-screen.tsx` and the 2 tests

**Review screenshots** (`p2/`), identical to P1 by eye:
- `elder-session-idle-390.png`
- `elder-session-active-390.png`: after Accept, local mode, one Sahara line
- `elder-session-stop-390.png`: after keypad 9

**Review points:**
- the diff is moves, not rewrites (spot-check `handleInput`, `onSilence`, `finish` and `stopEverything`)
- STOP is still synchronous with no `await` before `activateSafetyStop()`
- `apiRef` is used in callbacks registered with the voice and STT

### P3: Demo access, routes, judge drawer shell, header, ≈1.75 h
**Goal:** the §1 route map is live, a judge never sees a login, and the judge drawer exists (closed by default).

**Files:**
- `src/lib/routing/v3-redirects.ts` (+ test)
- `src/middleware.ts`
- `src/app/api/auth/demo/session/route.ts` (+ `tests/demo-session-route.test.ts`)
- `src/app/api/auth/demo/route.ts` (`stay` option)
- the redirect page files from §1 (`demo`, `elder/*`, `family/*`, `whatsapp`, `setup`)
- `src/components/v3/judge-drawer.tsx` and its tabs, wrapping the existing `JudgeMode` panels (moved, not rewritten)
- `src/components/v3/lang-switch.tsx`
- `src/components/v3/site-header.tsx`
- `src/app/layout.tsx` (drawer mount)
- e2e: `routes-v3.spec.ts`, `judge-drawer.spec.ts`
- updated `a11y-i18n`, `no-dev-text`, `red-flag-dashboard` and `fixtures`/`helpers` (§7.1)

**Acceptance:**
- §0.4 green
- `SAHARA_MODE=live` unit test: the session route returns 403 and the middleware sends `/call` to `/login`
- `/demo/replay-call.json` is still 200

**Review screenshots** (`p3/`):
- `home-header-1440.png`
- `home-header-390.png`
- `judge-drawer-run-1440.png`
- `judge-drawer-safety-1440.png`
- `judge-drawer-390.png`: bottom sheet
- `family-anon-landing-1440.png`: anonymous `/family` lands logged in on the dashboard

**Review points:**
- the header has at most 3 items plus the language switch
- no "Demo", "Judge" or "Sandbox" words visible without `?judge=1`
- the drawer close button is ≥ 44 px
- `next` param open-redirect test present

### P4: v3 primitives, ≈1.5 h
**Goal:** build every §2.1 primitive in isolation. They aren't used by pages yet, apart from a judge-only gallery inside the drawer's "Health" tab, which is what the screenshots show.

**Files:** `src/components/v3/{keypad-phone,family-phone,waveform,big-count,transcript-line,call-button,elder-button,stop-screen,week-strip,pain-dots,alert-row,site-footer}.tsx`, plus `src/components/v3/index.ts`. Tests: `tests/speaker-level.test.ts` (envelope) and `e2e/review-shots` `@p4`.

**Acceptance:**
- §0.4 green
- `check:v3-design` passes on `components/v3`
- KeypadPhone keys 1/2/9 are ≥ 44 px real buttons
- `data-primary` only on primary variants
- the SVG has `role="img"` and an `aria-label`

**Review screenshots** (`p4/`):
- `keypad-idle.png`
- `keypad-ringing.png`
- `keypad-incall.png`
- `keypad-stopped.png`
- `family-phone-thread.png`
- `bigcount-sequence.png`: 3 frames
- `stop-screen-hi.png`
- `stop-screen-pa.png`
- `weekstrip-paindots.png`

**Review points:**
- the phone reads as a keypad phone at 280 px wide
- the 9 key is red with "रुको"
- no shadows heavier than `--shadow-phone`
- the font is Baloo for display and Mukta for body

### P5: `/call` elder view, ≈1.25 h
**Goal:** `/call` is the new full-bleed elder call. `/elder/session` now redirects to it (query kept). STOP freezes everything in under 100 ms.

**Files:**
- `src/app/call/page.tsx`
- `src/components/call-v3/{call-page,call-stage,call-idle,call-active,call-after}.tsx`
- `src/components/v3/stop-screen.tsx` (wired)
- `src/app/elder/session/page.tsx` → redirect
- e2e: `stop-freeze.spec.ts`, `one-action.spec.ts` (`/call` part)
- updates to `call-hero-locales`, `elder-tap-targets`, `gateway-fallback`, `offline-l2`, `punjabi-stop`, `voice-sarvam(-pa)` and `motion` (STOP test) per §7.1

**Acceptance:**
- §0.4 green
- `stop-freeze.spec` passes 5/5 runs (`--repeat-each=5`)
- elder tap targets ≥ 56 px
- `/call?sos=1` shows `elder-sos-confirm` (or its v3 replacement testid; keep the old one)

**Review screenshots** (`p5/`):
- `call-idle-390.png`
- `call-ringing-390.png`
- `call-active-390.png`
- `call-count-390.png`: during exercise 1
- `call-stop-390.png`
- `call-userstop-390.png`: "ruko"
- `call-after-390.png`
- `call-active-1440.png`
- `call-stop-pa-390.png`

**Review points:**
- one action per screen
- the STOP screen shows the 112 line and has no animation
- the "ruko" variant is calm neel, not red
- no English on the hi UI
- the clock and mode chip are invisible to the elder (sr-only chip)

### P6: Inline live hero call, ≈1.75 h
**Goal:** on `/`, "Answer" starts a real call inside the KeypadPhone with no login and no navigation. A pain word or the 9 key gives an instant STOP. After the call, the family-phone bubble appears. If anything fails within 4 s, the honest recorded replay plays with the "Recorded call" chip.

**Files:**
- `src/components/home/{home-page,hero,hero-phone,hero-family-phone}.tsx`
- `src/app/page.tsx`
- `src/lib/client/app-state.tsx` (`enabled` option, so anonymous users get no 401 fetch)
- `src/lib/call/use-call-engine.ts` (`answerFromHero()` per §3.4, which calls `POST /api/auth/demo {stay:true}` first)
- `src/components/home/replay-fallback.tsx` (uses `public/demo/replay-call.*`)
- e2e: `hero-call.spec.ts`
- updated `hero-layout` and `motion` (hero parts)

**Acceptance:**
- §0.4 green
- `hero-call.spec` 5/5 with `--repeat-each=3`
- no console errors on an anonymous `/` (the `no-dev-text` console test)
- the LCP element is the h1 (check the Lighthouse trace in Chrome devtools locally, or `performance` entries in a test)
- the mic prompt appears only after the Answer tap (local mode uses the typed and keypad path, so no prompt in tests)

**Review screenshots** (`p6/`):
- `hero-1440.png`
- `hero-1280.png`
- `hero-1024.png`
- `hero-390.png`
- `hero-ringing-1440.png`
- `hero-incall-1440.png`
- `hero-stop-1440.png`
- `hero-after-familyphone-1440.png`
- `hero-replay-fallback-1440.png`
- `hero-hi-1440.png`
- `hero-pa-1440.png`

**Review points:**
- the h1 and Answer are both above the fold at 1024×768 and 390×844
- the replay chip text is honest ("Recorded call")
- the hero copy passes the banned grep (no "calls your", "rings", "real-time")
- the pa copy is marked draft in the PR notes

### P7: Landing viewports 2–4, footer, old landing deleted, ≈1.25 h
**Goal:** `/` = hero, plus "How a call goes" (3 steps), "Safety first" (STOP and the 112 line, linking `/safety`), "Languages" (voice samples with `data-voice-sample`), plus the footer. The old landing sections and their keys are gone.

**Files:**
- `src/components/home/{how-it-goes,safety-first,languages-band}.tsx`
- `src/components/v3/site-footer.tsx`
- delete `src/components/landing-content.tsx` and the old landing pieces listed in §2.2
- `scripts/i18n-add-keys.mts` (new)
- `src/lib/i18n/fmt.ts` (+ test)
- all 14 catalogs (add the §6.2 home/footer keys; remove the `landing.*` keys from §6.3)
- `tests/motion-hooks.test.ts` (§7.2)
- e2e: `no-hidden-empty.spec.ts`
- updated `one-language-ui` and `no-dev-text` (voice-sample stripping)

**Acceptance:**
- §0.4 green
- `npm run check:i18n` green
- `rg "landing\." src/` returns no matches
- `/` mobile height ≤ 4000 px
- no section without body text

**Review screenshots** (`p7/`):
- `home-full-1440.png` (full page)
- `home-full-390.png`
- `home-howitgoes-1440.png`
- `home-safety-1440.png`
- `home-languages-1440.png`
- `footer-1440.png`
- `home-full-hi-390.png`
- `home-full-pa-390.png`

**Review points:**
- 4 viewports, no more
- each band has one idea
- the Devanagari voice samples are clearly labelled as samples on the English UI
- the footer honesty line is present

### P8: `/family` in one screen, ≈1.5 h
**Goal:** `/family` = today's sentence plus the call status, the alert (if any) with one "I've called him" action, WeekStrip and PainDots, the WhatsApp thread preview, and a settings sheet (time, language, contacts, consent) via `?sheet=settings&tab=…`. The old `/family/*` pages redirect into it.

**Files:**
- `src/app/family/page.tsx`
- `src/components/family/{family-page,today-card,alert-card,week-card,whatsapp-card,settings-sheet}.tsx`, reusing the existing form internals (moved)
- `src/components/v3/settings-sheet.tsx`
- `src/app/family/*/page.tsx` → redirects
- e2e: `family-v3.spec.ts`, the `one-action` `/family` part
- updated `states` and `red-flag-dashboard` (§7.1)
- §6.2 `fam.*` keys

**Acceptance:**
- §0.4 green
- the `states.spec` variants still render (dashboard and schedule)
- the alert ack shows `alert-ack-time`
- `/family` at 390 px is ≤ 2 screens tall when no alert is showing

**Review screenshots** (`p8/`):
- `family-1440.png`
- `family-390.png`
- `family-alert-1440.png`
- `family-alert-acked-390.png`
- `family-settings-time-390.png`
- `family-settings-contacts-1440.png`
- `family-empty-1440.png`
- `family-hi-390.png`

**Review points:**
- the first sentence answers "Is Papa OK today?"
- exactly one primary action
- empty state is honest, not hidden
- no tables or charts

### P9: Stage mode and motion polish, ≈1.5 h
**Goal:** `/stage` puts the elder phone (left) and family phone (right) side by side for the projector, driven by one engine. A STOP shows a pending urgent bubble on the right at the same moment. The real speaker amplitude drives the Waveform and phone glow, with the synthetic fallback.

**Files:**
- `src/app/stage/page.tsx`
- `src/components/stage/{stage-page,use-stage-family-feed}.tsx`
- `src/lib/call/speaker-level.ts` (AnalyserNode, `?amp=0` kill switch, resume on gesture, fallback)
- `src/components/v3/waveform.tsx` (levelRef)
- the motion tokens from §5.1 wired to engine events
- e2e: `stage.spec.ts`
- `tests/default-ui-locale.test.ts` (`/stage`)
- §6.2 `stage.*` keys

**Acceptance:**
- §0.4 green
- `stage.spec` 3/3 with `--repeat-each=3`
- with `?amp=0`, the audio still plays (manual check on the Mac with headphones, by Aman, not in tests)
- STOP freezes the Waveform rAF (covered by the document-wide zero-animations assert plus a `data-frozen` attribute on the canvas)

**Review screenshots** (`p9/`):
- `stage-idle-1920.png`
- `stage-incall-1920.png`
- `stage-stop-1920.png`: both phones
- `stage-after-1920.png`
- `stage-1280.png`

**Review points:**
- readable from 5 m (body ≥ 28 px at 1920)
- the pending bubble says "sending…", then ticks
- no judge chrome visible unless J is pressed

### P10: Sweep, a11y, 390 px, `/safety`, cleanup, ≈1.25 h
**Goal:** everything green and nothing dead.

**Work:**
- `/safety` restyled on v3 primitives (keep the testids and source strings from §7.2)
- axe critical = 0 on all new pages
- 390 px overflow pass in 14 locales
- delete the unused components from §2 (`app-nav` plus its test block, `use-in-view` plus its test case, old elder pages' components, `sandbox-banner` plus the ledger update)
- delete the dead i18n keys from §6.3 (rest)
- README screenshots updated, in the README only, locally

**Acceptance:**
- §0.4 green
- `npx ts-prune` (or `knip`, if installed already; don't add deps) shows no new unused exports in `src/components`
- the full e2e count ≥ the P1 baseline − removed-route tests + new tests (paste the table)

**Review screenshots** (`p10/`):
- `safety-1440.png`
- `safety-390.png`
- `safety-pa-390.png`
- `home-390-ta.png`
- `call-390-bn.png` (beta locales overflow check)
- `family-390-mr.png`
- `axe-report.txt`

**Review points:**
- no regressions against the P5–P9 shots
- the beta locale banner is still honest
- `git log --oneline v3-frontend` shows exactly 10 `v3 P<n>` commits

### Schedule (IST)

| When | What |
|---|---|
| Thu 22:45 → Fri 02:30 | P1, P2 (+ review) |
| Fri 08:30 → 14:30 | P3 → P8 (P4 can start while P3 is in review; the code is still committed one package at a time) |
| Fri 15:00 → 18:00 | **UI freeze** for the Exotel GO/NO-GO window. Only `NEXT_PUBLIC_SAHARA_PHONE_CTA` copy changes. |
| Fri 18:00 → 22:00 | P9, P10 |
| Sat | v2 phases 5–7 (safety work comes after P5 so it lands on the engine hook), Punjabi copy gate at 12:00, rehearsal on `/stage`, 18:00 freeze |

---

## 9. Cut list (in this order, when time runs out)

| Order | Cut | Saves | Fallback |
|---|---|---|---|
| 1 | Stage cross-device QR / second-laptop family view | ≈0.5 h | `/stage` side by side on one screen |
| 2 | AnalyserNode real amplitude | ≈0.5 h | Synthetic envelope from `speaking` state (already in P2 stub) |
| 3 | Stage split (`/stage` entirely) | ≈1.5 h (P9 shrinks to motion polish) | Present `/` hero, then `/family` in a second tab |
| 4 | `/family` rebuild (P8) | ≈1.5 h | Keep the current dashboard on the new tokens (P1 aliases); keep the `/family/*` routes, no redirects |
| 5 | Landing viewports 3–4 (Safety first, Languages) | ≈0.5 h | Hero plus "How a call goes" plus footer; keep the safety link in the header |
| 6 | Inline hero call (P6 live part) | ≈1 h | Answer navigates to `/call?start=1` full-screen; the hero shows the static ringing phone |

**Never cut:** P1 (tokens, gate), P3 (no-login judge path, redirects) and P5 (`/call` plus STOP freeze). These are the demo.

**Bail-out:** if P2 fails twice (characterization red and not fixable in 30 min), `git reset` to P1 **locally, on the unpushed branch** and skip the hook. Restyle the existing `CallScreen` in place for `/call` (wrap it in the v3 layout). Then the hero uses cut 6, and Stage uses cut 3.

---

## 10. Top 5 risks (and the guard for each)

1. **CallEngine extraction (P2).** `call-screen.tsx` has hoisted function declarations (`handleInput`, `onSilence`, `finish`), four duplicated stop blocks, and callbacks registered with the voice and STT that would capture stale state once moved into a hook.
   - *Guard:* verbatim moves in the 6 steps of §3.3, with `apiRef` for callbacks, and the e2e characterization subset after every step. "No behaviour change" is checked in review. Bail-out in §9.
2. **Demo auth bypass in middleware (P3).** The new `/api/auth/demo/session` plus the auto role swap could leak into live mode or become an open redirect, and the authz auto-discovery test might pass without real coverage.
   - *Guard:* 403 in live mode, a same-origin `next` check, unit tests for both, and a live-mode middleware test. It reuses the existing `sbx` sandbox cookie, so there's no new secret.
3. **Anonymous inline hero call (P6).** User activation can be lost across `await`s (audio autoplay), a mic permission prompt on the projector, 401 console errors from `useAppState` before the session exists, gateway latency, and the 5-per-hour `calls-elder-hour` rate limit during rehearsal.
   - *Guard:* unlock audio synchronously on tap before any await, `enabled` flag, the 4 s honest replay fallback, pre-granting the mic on the stage laptop, and **Reset demo** in the drawer before the pitch.
4. **e2e churn (about 12 specs).** Composer may "fix" failures by weakening assertions or hiding sections, as happened in Phase 1.
   - *Guard:* the protected list in §7.1, `no-hidden-empty.spec`, and review of `git diff e2e/` for deleted `expect`s on every package.
5. **Audio graph and the STOP freeze (P5/P9).** `createMediaElementSource` reroutes audio; if the AudioContext stays suspended, Sahara goes **silent**. rAF loops (Waveform, BigCount) also keep running after STOP unless they check the flag.
   - *Guard:* resume the context on the Answer gesture, check `ctx.state === "running"` and otherwise skip the analyser (synthetic envelope), use the `?amp=0` kill switch, have every rAF loop read `html[data-safety]`, and run `stop-freeze.spec` with `--repeat-each=5`.

Also watch:
- **Hero copy honesty vs the banned grep.** If Exotel is NO-GO, no copy may imply a phone call; the `NEXT_PUBLIC_SAHARA_PHONE_CTA` flag covers this.
- **Composer overrun** into the Fri 15–18 window.
- **The Mac sleeping** during long e2e runs: use `caffeinate -dims` (Aman runs it).
- **Merge conflicts** with v2 phases 5–7: those come after P5.
