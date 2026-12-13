# Real call runbook (L0 · Vobiz)

Prototype only. Outbound from the Vobiz trial number to numbers on `SAHARA_ALLOWED_PHONES`.

## Prerequisites

| Env | Purpose |
|-----|---------|
| `SAHARA_MODE=live` | Enforces allow-list and session secret |
| `SAHARA_ALLOWED_PHONES` | Comma-separated E.164 elders/family test phones |
| `VOBIZ_AUTH_ID`, `VOBIZ_AUTH_TOKEN`, `VOBIZ_FROM_NUMBER` | Outbound API |
| `GATEWAY_PUBLIC_WSS_URL` | Public `wss://` base (no trailing slash) |
| `STREAM_SIGNING_SECRET` | HMAC for `/vobiz` stream query |
| `SAHARA_ADMIN_TOKEN` | Gateway → `/api/internal/*` |
| `WEB_INTERNAL_URL` / `SAHARA_WEB_URL` | Gateway posts sessions/alerts |

## Local stack

1. Web: `npm run dev` (port **44320**).
2. Gateway: `npm run gateway:dev` (port **8080**).
3. Tunnel: `cloudflared tunnel --url http://localhost:8080` → set `GATEWAY_PUBLIC_WSS_URL=wss://<host>` (no path).
4. Expose web for Vobiz callbacks (second tunnel or ngrok): set `SAHARA_WEB_URL=https://<web-host>`.

## Call flow

1. Family taps **Start call now** → `POST /api/calls` → allow-list check → `POST https://api.vobiz.ai/.../Call/`.
2. **Ring** / **Hangup** → `POST /api/webhooks/vobiz` (signature required when token set).
3. **Answer** → `POST /api/webhooks/vobiz/answer` → VobizXML `<Stream bidirectional="true" …>` → `wss://…/vobiz?callId&elderId&attempt&exp&sig`.
4. Gateway runs engine + Sarvam STT; plays cached μ-law clips via `playAudio`; `clearAudio` on “ruko”.
5. Hang-up → session posted to `/api/internal/sessions` (WhatsApp summary/alert as configured).

## Metrics

Gateway logs per call:

`turn_gap_p50_ms`, `turn_gap_p95_ms`, `stop_latency_ms`

Also stored on the call attempt record (`call-attempt:{id}` in Redis when configured).

## No-answer retries

Up to **3** dial attempts, **5 min** apart, for `no_answer` only (scheduler tick: `gatewaySchedulerTick`).

## Fri GO/NO-GO (C1a)

See `docs/test-log.md`. GO needs three consecutive Hindi L0 calls with keypad 9 and spoken “ruko” stop ≤1.5 s, Tier-1 WhatsApp alert, turn gap p50 ≤1.5 s.

## NO-GO fallback · Exotel keypad IVR (WP-16)

When `SAHARA_VOBIZ_FINALE_GO` is **not** `go`, Sahara uses a **keypad-only** Exotel trial flow (pre-rendered `public/clips/hi/*.mp3`, DTMF 1/2/9). Stage label: **KEYPAD CALL** (`prototype.chip.keypad`).

| Env | Purpose |
|-----|---------|
| `SAHARA_VOBIZ_FINALE_GO=go` | Disables Exotel IVR (Vobiz L0 is the real-call path) |
| `EXOTEL_*` | Live outbound via `connect.json` — **needs key** (fake client logs wire when absent) |
| `SAHARA_WEB_URL` | Absolute clip URLs inside ExoML |

Flow: greeting → gate (1/2) → two health gates → two seated moves (count clips) → gather with `keypad.pain` (2 = dard + urgent alert, 9 = rukna + info alert) → `POST /api/internal/alerts`.

Webhook: `POST /api/webhooks/exotel` (passthru / Gather callback). No PSTN in CI — unit tests mock fetch.