# Requests from Agent F (f-bridge-e2e)

## C — Telephony routes must call domain + emit events

`POST /api/v3/calls/start` and `POST /api/v3/telephony/fake/start` + `.../input` are still A stubs. Wire them to `src/v3/telephony/index.ts` (`startCall`, `deliverInput`), persist call state, and `emit()` each `FlowOutput.events` entry so `/api/v3/live` SSE drives the stage.

## D — Dictate + messaging

- Add `POST /api/v3/dictate` per plan D7 (stub `{mode:"stub"}` without `WISPR_API_KEY`).
- `onCallEvent` should enqueue simulated WhatsApp + populate `state.messages` for dashboard SSE.

## D — Weekly summary

`GET /api/v3/summaries/weekly` returns `{summary:null,stub:true}`; bridge keeps browser TTS fallback.

## A — Health

Expose `providers.wispr.stub` on `GET /api/v3/health` (optional) so the bridge can show Wispr vs stub without probing dictate.