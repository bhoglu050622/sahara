# Sahara motion + illustration kit
Owner: kit builder. Vanilla CSS/JS, no dependencies. Live demo: **/kit/demo.html** (day/night toggle + हिं toggle).

## Include (once per page)
```html
<link rel="stylesheet" href="/kit/kit.css">   <!-- after /shared/tokens.css and /shared/base.css -->
<script src="/kit/kit.js" defer></script>
```
- Everything auto-inits from `data-kit="…"` on DOMContentLoaded, and again for DOM injected later (MutationObserver), so it works with site.js header/footer injection.
- Uses shared tokens (`--chalk --haldi --neel --call --stop --ink --muted --surface --line --shadow-color --font-head --font-body`) with built-in fallbacks.
- Theme follows `html[data-theme="day"|"night"]`. Language follows `html[lang]`, and kit listens to the `sahara:lang` and `sahara:theme` events from site.js.
- Animates only transform and opacity (the waveform uses a canvas). Spring easing comes from `linear()` with a cubic-bezier fallback. Every component respects `prefers-reduced-motion` and shows its final state with no motion. Canvas and star loops pause when offscreen.
- All classes are prefixed `kit-` so they won't collide with base.css (`.sky`, `.key9`, `.wave` there are separate).
- JS API: `SaharaKit.init(root)`, `SaharaKit.svg(name)` returns a Promise of the SVG text, `SaharaKit.stop(el)`, `SaharaKit.intro(el)`, `SaharaKit.split(el)`, `SaharaKit.digits('2026','deva')` gives `२०२६`, and `SaharaKit.reduced`.

---
## Components

### Ringing phone: `[data-kit="ringing-phone"]`
Wobble, three ripple rings, and a springy incoming-caller pill. It rings while in view and stops offscreen.
```html
<div data-kit="ringing-phone" data-caller="सहारा Sahara" data-sub="Morning exercise call"
     data-hi-sub="सुबह की व्यायाम कॉल" data-initial="स" style="width:300px"></div>
```
Options: `data-device="keypad-phone|smartphone-call"` (the default keypad SVG is used when the element is empty, or put your own markup or img inside), `data-ring="auto|hover|off"`, `data-caller` / `data-sub` (or `data-hi-caller` / `data-hi-sub`, which re-render on a language change), `data-initial`. Ring colour: `style="--ring-c:var(--haldi)"`.

### Waveform: `[data-kit="waveform"]`
Canvas voice bars with a speech-like rhythm (syllable bursts and phrase pauses). Retina-sharp, and resizes itself.
```html
<div data-kit="waveform" data-bars="40" style="color:var(--call);--wave-h:64px"></div>
```
Options: `data-style="bars|bars-bottom|line"`, `data-state="speaking|listening|idle|static"` (change it live with setAttribute), `data-bars`, `data-gap`, `data-color="#hex"` or `"--token"`. By default it takes its colour from CSS `color`.

### WhatsApp thread: `[data-kit="wa-bubble"]`
Typing dots, then a spring-in bubble, then grey ticks, then a second tick, then blue. Voice notes have a play/pause button with animated progress. It plays once when scrolled into view.
```html
<div data-kit="wa-bubble" data-title="Sahara · Papa" data-subtitle="online" data-initial="स" data-loop="6000" data-autoplay>
  <div data-msg data-time="7:41">Good morning! Papa's session is starting.</div>
  <div data-msg data-voice="0:42" data-time="7:52">Papa's voice note</div>
  <div data-msg data-from="out" data-time="7:55">So happy 🙏</div>
</div>
```
Options: `data-title` / `data-subtitle` (the header is omitted without a title), `data-gap` (ms between messages, default 1100), `data-typing="off"`, `data-loop="ms pause"`, `data-autoplay` (auto-plays voice notes once read). Per message: `data-from="out"` (green, right), `data-time`, `data-ticks` (show ticks on incoming), `data-voice="m:ss"`, `data-demo-seconds="6"` (how long the fake playback runs). The colours switch to WhatsApp dark at night.

### Sky: `[data-kit="sky"]`, a full-bleed day/night backdrop
Day has a haldi sun with slow rays, drifting clouds and flapping birds. Night has a moon, twinkling stars, a shooting star and a soft aurora. A 900ms cross-fade runs when `data-theme` flips, with the sun setting and the moon rising.
```html
<section style="position:relative;overflow:hidden">
  <div data-kit="sky" data-ground></div>
  <div style="position:relative;z-index:1">…content…</div>
</section>
```
Options: `data-ground` (rolling haldi hills by day, a village with lit windows at night), `data-density="0.6"` (fewer clouds and stars), `data-no-birds`, `data-fixed` (position:fixed page backdrop), `data-mode="night|day"` (forces one mode, e.g. inside a dark STOP band). Position or size the sun/moon with `style="--orb-x:4%;--orb-y:10%;--moon-w:72px"`.

### Counter: `[data-kit="counter"]`
Counts up with a quartic ease-out when 60% visible. Uses Indian grouping (7,00,000).
```html
<span data-kit="counter" data-to="700000" data-prefix="₹">0</span>
<span data-kit="counter" data-to="14" data-digits="deva">0</span>   <!-- १४ -->
```
Options: `data-to`, `data-from`, `data-duration` (ms), `data-decimals`, `data-prefix`, `data-suffix`, `data-group="off"`, `data-digits="latin|deva|guru|auto"` (auto gives Devanagari when `lang=hi` and Gurmukhi when `lang=pa`, live). It sets aria-label to the final value.

### STOP 9 key: `[data-kit="stop9"]`
Glossy red key with a breathing glow. Pressing it drops it 3D, sends a shock-ring and shows a status pill, then fires the `kit:stop` event (bubbles).
```html
<button data-kit="stop9" data-keyboard style="--sz:140px"></button>
<script>document.addEventListener('kit:stop', e => {/* end the demo call */});</script>
```
Options: `--sz` size, `data-keyboard` (the physical 9 key triggers it too), `data-status` / `data-hi-status`, `data-digit`, `data-reset` (ms).

### Tilt: `[data-kit="tilt"]`
Pointer-driven 3D tilt with spring physics (only on fine pointers). Children with `data-depth style="--depth:30"` float above the card.
Options: `data-max="8"` (degrees), `data-glare` (soft light that follows the cursor).

### Marquee: `[data-kit="marquee"]`
Seamless loop (it clones the track and marks the clone aria-hidden), with edge fade and pause on hover. Speed is in px/s so any length runs at the same pace.
```html
<div data-kit="marquee" data-speed="50">
  <span class="kit-lang kit-lang--live">हिंदी <small>Hindi</small></span>
  <span class="kit-lang kit-lang--live">ਪੰਜਾਬੀ <small>Punjabi</small></span>
  <span class="kit-lang kit-lang--soon">தமிழ் <small>soon</small></span>
</div>
```
Options: `data-speed`, `data-gap` (px), `data-direction="right"`. Helper classes: `.kit-lang`, `.kit-lang--live` (green live dot), `.kit-lang--soon`.

### Magnetic: `[data-kit="magnetic"]`
The button leans toward the cursor and springs back. `data-strength="0.35"`.

### Page-load intro: `[data-kit-intro]`
One orchestrated entrance per page. Steps reveal in order once fonts are ready, and headlines split into rising words.
```html
<div data-kit-intro="110">                 <!-- ms between steps -->
  <p data-step>Eyebrow</p>
  <h1 data-split>Sahara calls Papa at 7:30.</h1>
  <p data-step>Lead…</p>
  <div data-step="scale">hero art</div>        <!-- variants: scale | left | right -->
</div>
```
`data-at="400"` on a step overrides its delay. Once played, `html.kit-intro-done` is added.

### Extras
- `[data-kit="reveal"]` is a one-off scroll reveal with spring (`data-delay` ms). Use sparingly. base.css `.reveal` is the default.
- `[data-kit="split"]` gives the split-word reveal outside an intro.
- `[data-kit="numeral"] data-n="3"` swaps 3 and ३ like Sahara counting out loud (`data-every` ms, `data-script="deva|guru"`).
- `<button data-kit="theme-toggle">` is a sun-to-moon knob. If site.js already has a `[data-theme-toggle]`, it only mirrors the state; add `data-standalone` to make it switch the theme itself.
- `.kit-day-only` / `.kit-night-only` show content per theme.

---
## Illustrations (kit/svg/)
Inline them (so they inherit the page fonts and run their SMIL micro-motion):
```html
<div data-kit-svg="elder-couple" data-title="Elderly couple stretching" style="max-width:520px"></div>
<div data-kit-svg="keypad-phone" data-float></div>   <!-- data-float = gentle bob -->
```
Or `<img src="/kit/svg/elder-couple.svg" alt="…">` (static, and paper grain won't load inside img).

| file | what |
|---|---|
| `keypad-phone.svg` | Detailed feature phone. Screen shows "सहारा / Sahara calling… / Press 9 to stop", with a pulsing green call ring and a glowing red **9 STOP** key. 260×470 |
| `smartphone-call.svg` | Smartphone in an active Sahara call: "स" avatar with a halo pulse, live animated waveform, mute/keypad/speaker, red end. 260×500 |
| `elder-couple.svg` | Amma in a green saree with zari border, arms raised; Papa in kurta-pyjama and Nehru vest, side stretch, on a dhurrie rug. Haldi sun, counted २ ३ numerals, animated motion arcs. 560×460 |
| `family-whatsapp.svg` | Daughter at her city desk reading Papa's report. A floating WhatsApp bubble ("12 min · 8 stretches · felt achha") with blue ticks, and a heart. 520×440 |
| `morning-window.svg` | Arched jaali window at sunrise (the sun drifts), red curtain, tulsi pot, brass lota, steel chai glass with rising steam, keypad phone on the sill, rangoli. 520×460 |
| `deva-numerals.svg` | १ २ ३ counting motif in haldi, green and neel discs. 420×160 |
| `wa-ticks.svg` | Blue double ticks. 17×11 |
| `temple-bell.svg` | Brass bell that swings gently. 64×64 |
| `diya.svg` | Diya with a flickering flame and glow. 64×64 |
| `icons.svg` | Sprite of 24 icons (below) |

Paper grain: the SVGs reference `/kit/grain.png` as a pattern. No feTurbulence, so they stay cheap while animating.
Source generator: `kit/tools/build_svgs.py` (edit, then run `python3 tools/build_svgs.py`).

### Icon set: 24px grid, 1.75 stroke, round caps and joins, `currentColor`
```html
<svg class="kit-icon"><use href="/kit/svg/icons.svg#i-call"/></svg>      <!-- .kit-icon--lg for 2.25em -->
```
IDs: `i-call i-stop i-heart i-calm i-rest i-missed-call i-report i-language i-keypad i-shield i-family i-sparkle-ai i-mic i-wave i-clock i-calendar i-chat i-check i-alert i-sun i-moon i-leaf i-walk i-chair`

## Performance notes
- No layout-thrashing animation: the only properties animated are transform, opacity, and canvas draws. Sky stars, clouds and aurora animate transform/opacity and are paused when the section is offscreen.
- Tilt and magnetic cache getBoundingClientRect on pointerenter (no reads per frame).
- Reduced motion turns off loops; content is shown in its final state.
