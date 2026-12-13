# Sahara v3 bridge bindings (Agent F)

Do not rename these selectors or endpoints without updating `public/shared/sahara-api.js`.

## Bootstrap

| Selector / signal | Endpoint | Notes |
|---|---|---|
| (script load) | `GET /api/v3/health` | 1.5s timeout; failure = static localStorage demo only |
| — | `POST /api/v3/demo/session` | `{role:"family"}` or `{role:"clinician"}` on `physio.html`; `stage:true` when `?stage=1` or `localStorage.sahara-stage==="1"` |
| `html[data-sahara-api="live"]` | — | Set when bridge is active |

## Setup

| Selector | Endpoint |
|---|---|
| `[data-setup-step="4"]` submit (capture) | `POST /api/v3/setup` with `localStorage.sahara-setup` |
| `[data-summary]`, `[data-sum=*]`, `[data-done-title]` | Filled from setup API response |
| `.s-api-err` | Inline API errors (existing `.s-err` styles) |

## Dashboard (`dashboard.html`)

| Selector | Endpoint |
|---|---|
| `[data-bind="dashboard.warning"]` | `GET /api/v3/state` → `earlyWarning` |
| `[data-rehab]`, `[data-prog-label]`, `[data-physio-name]` | `state.program` |
| `[data-wa][data-bind="dashboard.wa"]` | `state.messages` + SSE `whatsapp.*` |
| `[data-ask]` | `POST /api/v3/ask` — **form node replaced with clone** so `app.js` demo handler is not used |
| `[data-bind="voice-recorder"]` | `POST /api/v3/voice-notes` |
| `.d-head` next-call pill | `state.elder.nextCallAt` |
| `.streak` / `.a-num` | `state.streakDays` |

## Live stage (`live.html`)

| Selector | Endpoint |
|---|---|
| `[data-bind="live.rung"]` | `GET /api/v3/health` + `state.modes.telephony` |
| `[data-bind="live.call"]` | `POST /api/v3/calls/start`, optional `POST /api/v3/telephony/fake/start` |
| `[data-bind="live.reset"]` | `POST /api/v3/demo/reset` |
| `[data-sim][data-live-stage="1"]` | Keypad → `POST /api/v3/telephony/fake/:callId/input`; `window.__saharaSim.applyLiveEvent` |
| `[data-feed]`, `[data-log]` | SSE `GET /api/v3/live` |

## Other app pages

| Selector | Endpoint |
|---|---|
| `[data-parent-settings]` | `PATCH /api/v3/elders/:id` (capture phase) |
| `[data-bind="weekly.summary-text"]`, `[data-bind="weekly.minutes"]`, `[data-bind="weekly.mornings"]`, `[data-bind="weekly.calls-pill"]`, `[data-bind="weekly.voice-source"]`, `[data-voicenote][data-bind="weekly.voice"]` | `GET /api/v3/summaries/weekly` → `stats`, `summary.text`, `audioAvailable`; audio at `/api/v3/summaries/:id/audio` or browser TTS fallback |
| `[data-voicenote]` (other pages) | Demo `data-say-en/hi`; weekly page wired as above |
| `[data-patients]` | `GET /api/v3/clinician/people` |
| `[data-plan-form]` | `PATCH /api/v3/programs/:id` |
| `[data-note-form]` | `POST /api/v3/clinician/notes` |
| Export CSV button | `GET /api/v3/reports/physio/:id?format=csv` |
| `[data-sit]` panes `[data-wa]` | Messages from `state` when available |

## Wispr / WhatsApp

| Selector | Endpoint |
|---|---|
| `[data-dictate]`, `[data-dictate-cap]` | `GET /api/v3/health` → `providers.wispr`; `POST /api/v3/dictate` (16 kHz WAV base64, ≤30 s). Stub hint bilingual without key. |
| `[data-wa][data-bind="dashboard.wa"]` | `GET /api/v3/messages` + SSE; each bubble shows `waKind` tag + `wa.me` link (Rohit setup `ywa`) |
| `.wa-send-link` on bubbles | `POST /api/v3/messages/:id/wa-link` or `wa.me` fallback |