# Voice gateway ↔ v3 call brain

Phase 2 (Agent G1) wires **live Vobiz** calls through the v3 step flow instead of the legacy `CallRunner` engine.

## Flow

1. Web app places a call (`startCall`) and opens a signed WebSocket to the gateway (`/vobiz?callId=…&elderId=…`).
2. On Vobiz `start`, the gateway calls `POST /api/v3/telephony/gateway/start` with `elderId`, `carrier: "vobiz_stream"`, and the same `callId`.
3. Elder audio → Sarvam STT finals → `POST …/gateway/:callId/input` with `{ type: "speech", text, final: true, confidence }`.
4. DTMF → `{ type: "dtmf", digit }`; silence → `{ type: "timeout" }`; hangup → `{ type: "hangup" }`.
5. `FlowOutput.say` plays in order: cached clip (`public/clips/{lang}/{promptId}.ulaw`) → Sarvam/Bulbul TTS → text-only fallback.
6. `FlowOutput.timers` with `calm_check` are scheduled in the gateway (`setTimeout`) and posted back as `{ type: "timer", name: "calm_check" }`.
7. **Key 9 / voice stop:** gateway calls `clearAudio` immediately (≤300 ms), plays local stop lines, then posts DTMF 9 to the web bridge (works even if the HTTP call is slow).
8. Per utterance mood heuristics → `POST /api/v3/internal/call-events` (`mood.signal`). All other events come from `deliverInput` on the web app (no double emit).

Legacy engine: set `SAHARA_GATEWAY_FLOW=legacy` (default is v3). Browser `/browser` WebSocket still uses `CallRunner`.

## Env vars (names only)

- `SAHARA_GATEWAY_FLOW` — `legacy` or default v3
- `SAHARA_ADMIN_TOKEN` — gateway → web admin routes
- `SAHARA_WEB_URL` / `WEB_INTERNAL_URL` — web base for bridge HTTP
- `GATEWAY_PORT` — gateway listen port
- `SAHARA_MODE` — `demo` vs `live` (allow-list on Vobiz)
- `STREAM_SIGNING_SECRET` — WS HMAC (live)
- `SARVAM_API_KEY` — STT/TTS on phone paths (stub without key)
- `SAHARA_GATEWAY_PORT` — compose / dev scripts

## Local test (fake carrier + bridge)

```bash
export SAHARA_ADMIN_TOKEN=dev-admin-token
export DATA_DIR=./data
npm run gate   # includes tests/v3/gateway/** and voice-gateway stop-latency tests

# Optional: gateway + fake WS (no network)
GATEWAY_PORT=8191 SAHARA_WEB_URL=http://127.0.0.1:3111 npm run gateway
```

Vitest covers bridge routes, red-flag speech, pain 4 → `plan.adjusted`, medicine/memory inputs, 9-stop latency with mocked slow web, mood metrics parity with `moodFrom`, and session `source` mapping (`browser` vs `phone`).

Docker health (offline): `docker run --network none sahara-gateway:latest` — unchanged; rebuild image only when Docker is available locally.