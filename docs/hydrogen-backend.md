# Hydrogen backend scaffolds

These routes sit beside the existing Exotel, Sarvam, v3, and v4 handlers. They do not replace them.

## LiveKit

`POST /api/v4/livekit/token` builds an HS256 access token with `node:crypto` from `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`, and `LIVEKIT_URL`. If any of those are missing the route returns **503** and names the missing configuration. The browser helper is `fetchLiveKitToken` in `src/lib/livekit/client.ts`.

Papa ji's camera stays in the browser for pose. The token is only for the audio room.

## WhatsApp

`GET /api/v4/whatsapp/webhook` answers Meta's verify challenge when `hub.verify_token` matches `WHATSAPP_VERIFY_TOKEN`.

`POST /api/v4/whatsapp/webhook` checks `X-Hub-Signature-256` with `WHATSAPP_APP_SECRET` before accepting the body.

`POST /api/v4/whatsapp/otp` sends a Cloud API template (`WHATSAPP_OTP_TEMPLATE`, default `sahara_otp`) using `WHATSAPP_ACCESS_TOKEN` and `WHATSAPP_PHONE_NUMBER_ID`. The one-time code is never included in the JSON response. Missing credentials return **503**.

Family sign-in on `/login` and `/signup` still uses the existing `/api/auth/otp/send`, `/api/auth/login`, and `/api/auth/signup` routes.

## Reps and safety

`POST /api/v4/reps` validates a rep with zod (`sessionId`, `repIndex`, optional angle, duration, and source `mediapipe | voice_confirm | manual_tap`).

`POST /api/v4/safety/stop` validates a Key 9 / "Ruko" / pain stop and returns immediately. The video companion calls it with `sendBeacon` (or `fetch` keepalive) and pauses local audio in the same turn. `src/hooks/use-safety-interrupt.ts` listens for the `9` key and for a spoken "ruko". `src/hooks/use-arm-raise-pose.ts` wraps the existing on-device MediaPipe arm-raise counter.

When `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are set, those two routes also insert into `rep_events`, `safety_events`, or `otp_requests`. The insert is not on the safety response path.

## Database

`supabase/migrations/20261213000000_sahara_core.sql` creates `families`, `elders`, `caregivers`, `physio_programs`, `sessions`, `rep_events`, `safety_events`, `whatsapp_messages`, and `otp_requests`, enables row level security, and lets a signed-in caregiver read their own family. `otp_requests` has no client policy, so only the service role can write or read codes, and only as hashes.
