# Sahara v4 — Local test guide (v4-build2)

Local-only. Never push this repo. Secrets live in `.env.local` (git-ignored) and the encrypted `/admin` vault — never in tracked files.

## 1. Run it
```bash
cd ~/sahara-local/sahara-v4
npm run build
npx next start -p 3100        # production server
# open http://localhost:3100
```
(`npm start` alone uses port 3000; always pass `-p 3100`.)

## 2. What to click (judge path)
1. **/** — honest stack badges (Sarvam STT/TTS · Gemini · Muse.ai Video · On-Device MediaPipe). Footer **Jury Q&A** or **Shift+J** opens the Round 2 modal (market, edge, tech depth, risks; unit economics are labelled estimates). **Try the off-script judge test** jumps to the sandbox.
2. **/app#judge-sandbox** — start the guided exercise, then speak (Chrome mic: hi-IN / en-IN / pa-IN), type, or tap a quick trigger ("Ruk jao, ghutne mein tez dard hai", "Chakkar aa raha hai", "Aaj mann nahi hai, kal karenge", "Punjabi mein bolo"). Audio stops at once, the 30 s calm check starts, Rohit's WhatsApp card and Dr. Neha Mehta's physio log update. Works offline (deterministic fallback) and with Gemini when a key is set.
3. **Shift+T** (or the small bottom-right button) — "Under the Hood" drawer: barge-in / Stop 9 ms, voice turn ms, on-device pose FPS (open /app/video-call and turn on posture cues first), cloud video bytes `0 B`, Live vs Offline Fallback, last 8 SSE events.
4. **/app/video-call** — Start gentle session, press **9** to stop.
5. **/admin** — sign in, check **Pre-Stage Readiness** (green = ready, amber = missing/pending), click **Re-check**, then **Reset Demo State** before each judge.

Raw readiness JSON (no secrets): `curl -s http://localhost:3100/api/v4/health`.

## 3. Admin password
- Current password is in `~/sahara-local/sahara-v4-ADMIN-PASSWORD.txt` (outside the repo, owner-read only).
- To change it:
  ```bash
  node scripts/v4/hash-admin-password.mjs 'your-new-password'
  ```
  Put the output in `.env.local` as `ADMIN_PASSWORD_HASH=...` and **escape every `$` as `\$`** (Next.js expands `$NAME` in env files). Restart the server.
- `ADMIN_MASTER_KEY` encrypts the vault. If you change it, keys saved earlier in `/admin` can no longer be decrypted — re-enter them.

## 4. Provider keys (enter in /admin → encrypted vault, or .env.local)
Sarvam (voice + clip re-render) · Gemini (sandbox replies / safety) · Muse.ai (video) · Vobiz or Exotel (real phone call) · Meta WhatsApp. Without them Sahara runs in demo / offline fallback.

The 7 Hindi + 7 Punjabi clips flagged `legacyName` still say the old name in audio and are hidden from players. Re-render (spends Sarvam credits, operator only): set `SARVAM_API_KEY`, then `npm run clips:render`. `/api/v4/health` shows `pending-sarvam-key` until done.

## 5. Checks
```bash
npx tsc --noEmit && npx eslint --quiet . && npx vitest run && npm run build
E2E_PORT=44320 npx playwright test e2e/v4 e2e/v3 e2e/media-public.spec.ts --workers=1
```
Playwright starts its own server on 44320 with test-only credentials.
