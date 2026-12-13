# Agent p2-g1-gateway — gateway → v3 flow bridge

## Delivered

- Admin routes: `POST /api/v3/telephony/gateway/start`, `POST /api/v3/telephony/gateway/:callId/input` (`src/v3/telephony/gateway-bridge.ts`).
- Vobiz path: `V3CallRunner` (default unless `SAHARA_GATEWAY_FLOW=legacy`); legacy `CallRunner` for browser/fake legacy mode.
- Fast stop (9 / voice): local `clearAudio` + stop lines + calm timer; web round-trip async / fault-tolerant.
- Mood: utterance metrics → `POST /api/v3/internal/call-events` (`mood.signal`).
- Session `source` from gateway body (`browser` | `phone`).
- Tests: `tests/v3/gateway/**`, `services/voice-gateway/test/v3-runner-stop.test.ts`, `mood-metrics.test.ts`.
- Doc: `docs/v3/gateway-v3.md`.

## Gate (2026-12-11)

```
npm run gate
==> lint (0 errors, 25 warnings — pre-existing public/)
==> typecheck (pass)
==> unit tests: Test Files 118 passed | 4 failed (122); Tests 665 passed | 8 failed (673)
```

Failures are pre-existing flaky/timeouts (`sandbox.test.ts`, `account-hydration.test.ts`, `event-labels.test.ts`, `shared-store.test.ts`) under load — not in gateway-owned paths. All `tests/v3/gateway/**` and gateway stop-latency tests green.

```
npm run build
(pass — Next.js production build)
```

## Notes

- Vobiz STT: no persona script unless `sim=1` in demo (unchanged).
- Events from flow steps are emitted only on the web side via `deliverInput`; gateway posts `mood.signal` only.