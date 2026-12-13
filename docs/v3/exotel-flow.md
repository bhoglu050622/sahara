# Exotel App Bazaar — Sahara v3 keypad IVR (10 min)

Point every URL at your public web base (`SAHARA_WEB_URL`), e.g. ngrok or staging.

## Flow order

1. **Passthru (start)** — GET  
   `{{SAHARA_WEB_URL}}/api/v3/telephony/exotel/passthru?step=start`  
   Marks answered; continues on HTTP 200.

2. **Gather (consent)** — dynamic URL GET  
   `{{SAHARA_WEB_URL}}/api/v3/telephony/exotel/gather?step=consent`

3. **Passthru (consent digits)** — GET  
   `{{SAHARA_WEB_URL}}/api/v3/telephony/exotel/passthru?step=consent`  
   Digit **9** or red-flag path → **302** (STOP branch). Else **200**.

4. Repeat gather/passthru pairs for: `feel`, `pain`, `ex1`, `ex2`, `medicine`, `close`  
   (same URL pattern; change `step=` only).

## STOP branch (302 from Passthru)

1. **Greeting** — static clip: `public/clips/hi/stop.keypad.mp3` (Hindi stop line).
2. **Greeting** — silence: `{{SAHARA_WEB_URL}}/clips/common/silence-30s.mp3`
3. **Gather (calm)** — `{{SAHARA_WEB_URL}}/api/v3/telephony/exotel/gather?step=calm`
4. **Passthru (calm)** — `.../passthru?step=calm` — **1** fine (200), **2** not fine (302 to hangup alert).
5. **Hangup**

## RED branch (302 on red-flag digit path)

1. Greeting — red-flag + 108 clip (`stop.redflag` when rendered).
2. Hangup

## Missed call (inbound)

1. **Passthru** on ExoPhone inbound:  
   `{{SAHARA_WEB_URL}}/api/v3/telephony/exotel/incoming`  
   Returns **200** (flow hangs up — free for elder). Sahara logs `missedcall.received` and schedules outbound callback in 20 s.

## Status callback

POST `{{SAHARA_WEB_URL}}/api/v3/telephony/exotel/status`  
Map Exotel `Status`: `no-answer` → retry job +15 min (once).

## Outbound connect

Use existing `Calls/connect` with  
`Url=http://my.exotel.com/{EXOTEL_SID}/exoml/start_voice/{EXOTEL_APP_ID}`  
(`src/lib/server/exotel/client.ts`).

## Notes

- Gather JSON: `gather_prompt.audio_url` must be absolute `https://…mp3`.
- Passthru `digits` arrive quoted — server trims `"9"` → `9`.
- Respond within **300 ms** (no LLM / outbound HTTP in Passthru).