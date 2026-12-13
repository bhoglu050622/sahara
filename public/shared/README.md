# Sahara shared layer (owner: marketing builder)

Link in every page `<head>`:
```html
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@500;600;700;800&family=Mukta:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/shared/tokens.css">
<link rel="stylesheet" href="/shared/base.css">
<script src="/shared/site.js" defer></script>
```
Put `<html lang="en" data-theme="day">` on the root (site.js corrects it from localStorage before paint as early as possible; add the tiny inline snippet below in `<head>` to avoid a flash):
```html
<script>try{var t=localStorage.getItem('sahara-theme');if(t)document.documentElement.dataset.theme=t;var l=localStorage.getItem('sahara-lang');if(l)document.documentElement.lang=l}catch(e){}</script>
```

## Header / footer — CHOSEN APPROACH: JS injection
Do NOT paste header markup. Place these exactly; site.js fills them:
```html
<body>
  <div data-site-header></div>        <!-- optional: data-active="pricing" | "app" | "calls" ... -->
  <main id="main"> ... </main>
  <div data-site-footer></div>
</body>
```
`data-active` values: home, how, ai, programs, pricing, safety, about, faq, contact, app, calls.
The header includes logo, all links, EN/हिं toggle (`[data-lang-toggle]`), day/night toggle (`[data-theme-toggle]`) and the CTA "Start free trial" → /app/setup-1.html.
App screens wanting a compact header: `<div data-site-header data-variant="compact"></div>` (hides the marketing links, keeps logo, App/Calls, toggles).

## Language
Any element: `<h1 data-en="Hello" data-hi="नमस्ते">Hello</h1>` → site.js swaps textContent.
For attributes: `data-en-placeholder` / `data-hi-placeholder`, `data-en-aria-label` / `data-hi-aria-label`, `data-en-alt`/`data-hi-alt`.
For rich HTML (with <em>, <br>): `data-en-html` / `data-hi-html`.
Event: `document.addEventListener('sahara:lang', e => e.detail.lang)`. Also `sahara:theme`.

## Theme
`html[data-theme="day"|"night"]`. Use tokens: --bg --bg-2 --surface --surface-2 --ink --muted --line --shadow --shadow-lg, brand --chalk --haldi --neel --call --stop.
Stars: add `<div class="sky" aria-hidden="true"></div>` inside any positioned section to get sun/moon/stars that react to theme (optional).

## Reveal
`class="reveal"` (+ optional `data-delay="1..6"`) → gets `.is-in` when scrolled into view.

## Useful classes (base.css)
Layout: `.container`, `.section`, `.section--tint`, `.section--ink`, `.grid-2`, `.stack`, `.cluster`.
Type: `.eyebrow`, `.display`, `.h1`, `.h2`, `.h3`, `.lead`, `.muted`, `.deva` (Devanagari display).
Buttons: `.btn .btn--primary` (haldi, tactile), `.btn--ghost`, `.btn--call` (green), `.btn--stop` (red), `.btn--lg`, `.btn--sm`.
Surfaces: `.card`, `.card--lift`, `.paper` (texture), `.chip`, `.chip--call`, `.chip--stop`, `.chip--beta`, `.chip--soon`.
Bits: `.key9` (glowing red 9 key), `.wave` (animated voice waveform: `<span class="wave"><i></i>×7</span>`), `.ticks` (WhatsApp double tick svg colour), `.wa-bubble` (WhatsApp message bubble).

## QA helpers
`?theme=night` and `?lang=hi` URL params set (and persist) theme/lang — handy for screenshots.
