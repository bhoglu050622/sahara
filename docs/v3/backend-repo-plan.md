# Sahara: backend, real-call, WhatsApp and public-repo plan (to Sat 12 Dec, 18:00 IST freeze)

Prepared Thu 10 Dec 2026, about 22:45 IST, for Aman Bhogal.
**Scope:** research and planning only.
- No code was changed. The repo on the Mac was read with grep, cat and git log only, at `~/sahara-local/sahara`, branch `local-build`, commit `4308058`.
- Nothing was touched on GitHub or Vercel. No signups, no emails sent.
- Gmail (work account) was read only.
- Higgsfield was not used.

**Nothing in this plan gets pushed, published or sent until Aman explicitly says so.** Every push, signup and email below is a step for Aman to approve or do himself.

Legend: **[CODE]** means verified in the repo on the Mac. **[DOC]** means verified on the linked page today. **[EST]** means my own estimate or recommendation, not a sourced fact.

---

## 0. TL;DR

1. **The real phone path is not ready, and two code bugs would sink it even with a carrier account.**
   - **Phone calls would hear a script, not the elder.** `handleVobizCall` always passes the call-sim persona script into `resolveSttAdapter`, and "script always wins". So a real call would feed canned transcripts, not Sarvam. [CODE: `services/voice-gateway/src/server.ts`, `stt/resolve.ts`]
   - **The Exotel keypad fallback speaks Twilio's format.** It returns TwiML-style XML (`<Play>`, `<Gather action>`, `<Redirect>`). Exotel's current applet model doesn't take that:
     - Passthru branches on HTTP **200 vs 302**.
     - A dynamic Gather expects **JSON** `gather_prompt`.
     - ExoML v2 is REST actions on `/legs/{sid}/actions`.
     [CODE: `src/lib/server/exotel-ivr.ts:342-357`; DOC: [Passthru](https://docs.exotel.com/voice-apis/passthru-applet), [Gather](https://docs.exotel.com/voice-apis/gather-applet), [ExoML](https://developer.exotel.com/docs/exoml/overview)]
2. **Exotel's no-KYC trial does not give us live voice AI.** The Voicebot (bidirectional stream) applet needs **KYC plus a manual enablement request** to hello@exotel.com ([Exotel support](https://support.exotel.com/support/solutions/articles/3000132268-quick-guide-to-get-started-with-exotel-streaming-services)). The realistic plan:
   - **Exotel trial = real call with keypad IVR.** That's Hindi clips plus keypad, with key 9 as the stop. Doable on the trial with whitelisted numbers.
   - **Vobiz = real call with live voice.** Its bidirectional stream adapter already exists. Needs a Vobiz account, and India KYC for individuals is Aadhaar + PAN.
   - **Exotel Voicebot = bonus.** Only if Exotel enables it before Fri.
   - **Browser call = guaranteed fallback.** It already works: p50 1225 ms.
3. **`docker compose` passes, but it isn't honest yet.**
   - The gateway service never receives `SARVAM_API_KEY`, so `STT=sarvam docker compose up` still runs the stub.
   - The compose file lists Twilio/OpenAI variables that `.env.example` no longer documents.
   - The gateway image downloads `tsx` at start (`npx tsx`, with `tsx` in devDependencies and `npm ci --omit=dev`), so it fails offline.
   [CODE]
4. **A public repo already exists:** `github.com/bhoglu050622/sahara`, the Round 2 submission, which this checkout has as a fetch-only remote.
   - `local-build` is 39 commits ahead and **fast-forwardable**, so no force-push is needed.
   - A quick regex scan of all history found only a placeholder `sk-xxxx…` in `.env.example`. A full gitleaks and trufflehog run is still required before any push.
   - There is **no LICENSE file**, and the README is stale: it still describes Twilio, OpenAI and Azure voices. [CODE]
5. **WhatsApp:** use the Meta Cloud API **test number** (free, up to 5 verified recipients) with an open 24 h window. Keep a **wa.me** prefilled link as the zero-setup fallback.
6. **Unit cost:** about **₹5.7 per 5-minute call** on Vobiz, or about **₹7.6–9.3** on Exotel, all-in before GST. It's sourced and itemised in §5.

---

## 1. Backend fixes (prioritised)

Each item lists the problem, the files and the acceptance checks. P0 means "breaks the real call or the score". P1 means "a judge or the deck could catch it". P2 means polish.

### P0-1: Real phone calls use scripted STT instead of Sarvam
- **Problem [CODE]:**
  - `server.ts › handleVobizCall` calls `resolveSttAdapter({ locale, script: personaSttScript(opts.persona) })`.
  - `personaSttScript("hi")` returns the golden utterances.
  - `resolve.ts` returns `new StubStt(opts.script)` whenever a script is present ("Call-sim persona script — always wins").
  - Result: a real Vobiz call would get fake transcripts.
- **Files:**
  - `services/voice-gateway/src/server.ts`
  - `services/voice-gateway/src/stt/resolve.ts`
  - a new test, `services/voice-gateway/test/stt-resolve-carrier.test.ts`
- **Fix:** pass a script only for `carrier === "fake"`, or when `?sim=1` is set and `SAHARA_MODE=demo`. Phone carriers (`vobiz`, and later `exotel`) must never receive a script.
- **Acceptance:**
  - With `SARVAM_API_KEY` set, a `/vobiz` leg resolves a `SarvamStt`, asserted by a unit test.
  - A `/fake` leg still resolves `StubStt`.
  - With `SAHARA_MODE=live`, a `?sim=1` request on `/vobiz` is ignored.

### P0-2: Compose doesn't pass real keys; env docs disagree in three places
- **Problem [CODE]:**
  - The `gateway` service env has no `SARVAM_API_KEY`, `AZURE_*`, `GEMINI_*`, `VOBIZ_*`, `SAHARA_ALLOWED_PHONES` or `GATEWAY_PUBLIC_WSS_URL`.
  - The `sahara` service lists `TWILIO_*` and `OPENAI_*`, which `.env.example` no longer documents. It omits `VOBIZ_*`, `SARVAM_*`, `GEMINI_*` and `META_WABA_ID` / `META_APP_SECRET` / `META_VERIFY_TOKEN`.
  - The README "Environment variables" section has no table.
  - Scaler's Round 2 rule says to "List any environment variables or API keys in the README" (Gmail, 27 Nov).
- **Files:**
  - `docker-compose.yml`
  - `.env.example`
  - `scripts/check-env-example.mts`
  - `README.md`
- **Fix:**
  - Add the missing passthroughs (empty defaults).
  - Optionally add `env_file: [{ path: .env, required: false }]` so a fresh clone with no `.env` still starts. This needs Compose 2.24 or later; verify on Aman's version.
  - Drop the Twilio/OpenAI vars, or mark them "legacy, unused", to match the code.
  - Extend `check-env-example.mts` to diff three sets: the env names in `docker-compose.yml`, the names in `.env.example`, and the README env table. Fail the gate on any mismatch.
- **Acceptance:**
  - `npm run gate` fails if any of the three lists diverge.
  - On a fresh clone with **no** `.env`, `docker compose up` gives healthy web and gateway.
  - With `SARVAM_API_KEY` and `STT=sarvam` exported, `curl :8080/health` shows `"stt":"sarvam"` and `"sarvam":{"ok":true}`.

### P0-3: The gateway image needs the network at start
- **Problem [CODE]:** `CMD ["npx","tsx",…]`, but `tsx` is a devDependency and the deps stage runs `npm ci --omit=dev`. `npx` downloads tsx at container start, which fails on venue Wi-Fi or offline.
- **Files:**
  - `services/voice-gateway/Dockerfile`
  - `package.json`
  - optionally `services/voice-gateway/package.json`
- **Fix:** either move `tsx` to `dependencies`, or pre-bundle the gateway with esbuild in a build stage and run `node`. Pre-bundling starts faster; moving tsx is the smaller diff. [EST]
- **Acceptance:** `docker run --rm --network none -p 8080:8080 sahara-gateway` returns `/health` 200 within 15 s. `scripts/compose-smoke.sh` stays green.

### P0-4: Rebuild the Exotel keypad IVR on Exotel's real applet contract
- **Problem [CODE + DOC]:** `exotel-ivr.ts` renders TwiML-style XML. Exotel's documented contracts are:
  - **Gather, dynamic URL:** Exotel sends a GET with `CallSid`, `CallFrom`, `CallTo`, `CustomField` and so on. You reply `application/json` with `gather_prompt: {"audio_url": "https://…mp3"}` or `{"text": …}`, plus `max_input_digits`, `finish_on_key`, `input_timeout` and `repeat_menu`. It has a 5 s timeout, then falls back. ([doc](https://docs.exotel.com/voice-apis/gather-applet))
  - **Passthru:** receives `digits` (wrapped in quotes, so trim them). You reply **200**, which follows branch A, or **302**, which follows branch B. ([doc](https://docs.exotel.com/voice-apis/passthru-applet))
- **Design [EST]:** a fixed flow in App Bazaar, built once by Aman.
  1. `Passthru(start)`, then `Gather#1(dynamic)` and `Passthru(digits)`. That Passthru replies 200 to continue, or 302 when digit 9 or a red flag is pressed, which jumps to the STOP branch.
  2. Then `Gather#2` and `Passthru`, and so on: about 5 gather/passthru pairs covering greeting, two health gates, move 1 and move 2.
  3. **STOP branch:** a Greeting (static Hindi "रुकिए, मैं घरवालों को बता रही हूँ" clip) and Hangup. The 302 handler fires the family WhatsApp alert.
  4. Session state is keyed by `CallSid`. The prompts are the existing pre-recorded Sarvam clips (`public/clips/hi/*.mp3`, served publicly).
- **Files:**
  - `src/lib/server/exotel-ivr.ts`
  - `src/app/api/webhooks/exotel/route.ts`, split into `…/exotel/gather/route.ts` and `…/exotel/passthru/route.ts`
  - `src/lib/server/exotel/client.ts`, which keeps `Calls/connect` with `Url=http://my.exotel.com/{sid}/exoml/start_voice/{app_id}` ([doc](https://developer.exotel.com/docs/voice-v1/api-reference/outgoing-call-to-flow))
  - `tests/exotel-ivr.test.ts`
  - `tests/exotel-webhook.test.ts`
  - `docs/real-call-runbook.md`
- **Acceptance:**
  - Contract tests use the documented request params and response shapes: JSON with `gather_prompt`, and 200/302 only.
  - Digit 9 returns 302 in under 300 ms. Any red-flag digit path returns 302.
  - Each clip URL returns 200 with `audio/mpeg`, unauthenticated. Phase 1b already hit a redirect-to-login bug on media.
  - **Live:** one trial call to a whitelisted phone plays a Hindi clip, accepts 1 or 2, and on 9 plays the stop clip and hangs up. The family alert lands.

### P0-5: Browser sessions are saved as `source: "phone"`
- **Problem [CODE]:** `src/app/api/internal/sessions/route.ts:123` builds the gateway session with `source: "phone"` regardless of carrier. A judge comparing the dashboard to the demo would see "phone" for a browser call.
- **Files:** `src/app/api/internal/sessions/route.ts`, the gateway session post in `services/voice-gateway/src/runner.ts` or `web-client.ts`, and a test.
- **Fix:** the gateway sends `carrier` with each session (`browser` | `vobiz` | `exotel` | `fake`). Map browser to `browser`, and vobiz/exotel to `phone`.
- **Acceptance:**
  - A browser call shows "Browser call" on `/family`.
  - A Vobiz or Exotel call shows "Phone call".
  - A unit test covers all four carriers.

### P1-6: The spend guard lives only in memory
- **Problem [CODE]:** `spend-guard.ts` keeps `activeMeter` per process, so a gateway restart resets the ₹ cap (`SARVAM_MAX_INR=90`).
- **Files:** `services/voice-gateway/src/spend-guard.ts`, `server.ts` (`/health`), and a test.
- **Fix:**
  - Persist `{sttSeconds, ttsChars}` to `DATA_DIR/spend.json`, or to Upstash when `KV_*` is set (`persist.ts` already has a `redis()` helper). Write after each turn and load at boot.
  - Expose `spend` in `/health`.
- **Acceptance:** record usage, restart the gateway, and the snapshot is unchanged. The tier flips to `azure` and then `keypad_only` at 100% and 112% of the cap, as it does today.

### P1-7: `preflight.mts` calls a Sarvam balance endpoint that doesn't exist
- **Problem [CODE + DOC]:** `scripts/preflight.mts:29` calls `https://api.sarvam.ai/v1/credits/balance`. Sarvam documents no balance API; credits show in the dashboard under Settings → Billing ([Sarvam billing](https://docs.sarvam.ai/api/platform/billing)).
- **Files:** `scripts/preflight.mts`, `src/lib/demo/sarvam-probe.ts` (reuse it).
- **Fix:** replace it with `probeSarvamApi()`, which already maps 400 to ok, 403 to bad key and 402 to no credit. Add the local spend ledger from P1-6. Print "Check remaining credit in the Sarvam dashboard → Settings → Billing".
- **Acceptance:** `npm run preflight` makes no 404 call, and reports key validity and the local ₹ estimate.

### P1-8: The Gemini summary times out
- **Problem [CODE notes]:** the summary falls back to a template (`GEMINI_SAFETY_TIMEOUT_MS=2500`; code in `src/lib/conversation/safety/llm-net.ts`, `src/lib/env.ts`).
- **Fix [EST]:**
  - Move the summary **off the call's critical path**. Generate it after hangup, asynchronously, with its own timeout (about 8 s). Never let it delay the WhatsApp send by more than about 2 s: send the template first, then replace or follow up only on the dashboard.
  - Confirm the configured model id (`gemini-3.5-flash-lite` in `.env.example`) against the Gemini API's model list. I did not verify that this id exists.
  - Label template summaries honestly on the dashboard ("auto summary").
  - **Safety decisions must stay deterministic.** The LLM is never on the stop path.
- **Acceptance:** after 10 calls, the WhatsApp send p90 is 5 s or less after hangup. Summaries are either Gemini or a labelled template. There are no unhandled rejections.

### P1-9: English (India) clips aren't rendered
- **Fix:** run `npm run clips:render` for `en-IN` with Bulbul v4 Flash.
  - Cost: hi + pa used about 11k characters, so one more locale is about 5–6k characters × ₹2/1k ≈ **₹11–12** of the free ₹100 credit. Pricing: [Sarvam](https://docs.sarvam.ai/api/getting-started/pricing). [EST from the Phase 3 notes]
  - Spend this only if English is in the demo; otherwise mark en-IN "browser voice" in the README.
- **Acceptance:** `public/clips/en-IN/*.mp3` and `.ulaw` exist for every fixed line, and no en-IN line falls back to edge TTS in live mode.

### P1-10: Vobiz barge-in should wait for `clearedAudio`
- **Problem [DOC]:** Vobiz says new `playAudio` sent right after `clearAudio` "can race the flush and be partially dropped". Wait for `clearedAudio`, and pending checkpoints are voided ([Vobiz clearAudio](https://www.vobiz.ai/docs/xml/stream/clear-audio)). `vobiz.ts` sends immediately. [CODE]
- **Files:** `services/voice-gateway/src/carriers/vobiz.ts`, `vobiz-protocol.ts`, `server.ts` (route the `clearedAudio` event to the carrier), and a test.
- **Acceptance:** a unit test shows that a play queued after `clearAudio` is held until `clearedAudio` (or a 300 ms timeout), and that the stop line plays in full on a simulated barge-in.

### P1-11: Exotel AgentStream carrier (only if Exotel enables Voicebot)
See §2.3. Files: a new `services/voice-gateway/src/carriers/exotel-stream.ts`, plus `server.ts` (`/exotel` upgrade path) and `types.ts` (`carrier: "exotel"`).

### P2 (after the backend P0s, or the frontend track)
- **Frontend copy:** the `user_stop` overlay uses red-flag copy for a plain "ruko". Stop lines are duplicated in the transcript. There's "आज: … आगे:" duplication, and Hindi chrome around a Punjabi call. [Phase 3 notes]
- **`msedge-tts` fallback:** this package drives Microsoft Edge's read-aloud voice, which is not an official API. For a public repo and live mode, prefer Sarvam clips or keypad-only and keep msedge for local dev only. [EST; licence/ToS not verified]
- **Stray worktrees:** `wt-p4`, `wt-p5` and `wt-p7` (branches `v2-p4/5/7`, 0 commits ahead) and `sahara-safety` (`review/safety-r4`) are left over from the stopped parallel agents. They may hold uncommitted files. Don't push those branches; tidy them only with Aman's OK.

---

## 2. Real phone path

### 2.1 Which carrier does what (verified today)

| | Exotel trial | Exotel Voicebot (AgentStream) | Vobiz Beta Free |
|---|---|---|---|
| Cost | Free trial credits (₹500 on the pricing page; an older support article says ₹1,000) | Same account | $0 plan, "sandbox minutes included"; numbers rent at $5/mo |
| KYC | Not needed for whitelisted numbers | **Needed**, plus an enablement email | Individuals need Aadhaar + PAN before "live numbers or outbound campaigns to public carrier networks" |
| Who you can call | Up to **10 whitelisted numbers**, verified by OTP, for **7 days** | Same | Sandbox; outbound-only trial numbers |
| Caller ID | The trial ExoPhone only | Same | Trial number |
| Live voice AI | No (keypad IVR only) | Yes (bidirectional WS, PCM16 8k) | Yes (bidirectional WS, μ-law or L16) |
| Our code | Rebuild needed (P0-4) | New adapter (P1-11) | Adapter exists (P0-1 and P1-10 needed) |

Sources:
- [Exotel trial](https://developer.exotel.com/docs/getting-started/trial-account)
- [Exotel pricing](https://exotel.com/pricing/business-phone-system/)
- [Exotel trial support article](https://support.exotel.com/support/solutions/articles/3000019921-i-have-an-exotel-trial-account-how-do-i-test-it-out-or-how-do-i-get-started-with-my-exotel-trial-)
- [Exotel streaming enablement](https://support.exotel.com/support/solutions/articles/3000132268-quick-guide-to-get-started-with-exotel-streaming-services)
- [Vobiz pricing](https://www.vobiz.ai/pricing/index.md)
- [Vobiz trial numbers](https://www.vobiz.ai/docs/faq/trial-inbound)
- [Vobiz KYC](https://www.vobiz.ai/docs/faq/verification-docs)

**Note:** an older Exotel support article (2022) says unverified accounts can only call "verified users" added to the account, and returns `403 … not yet KYC compliant` otherwise ([link](https://support.exotel.com/support/solutions/articles/110606-trial-accounts-how-do-i-test-outbound-calling-)). The current developer docs say the whitelist allows up to 10. **The first test call settles which applies.** If it's the 403, add the stage phones as users on the Exotel account.

### 2.2 Exotel trial: exact steps for Aman (keypad IVR real call)

**Which numbers to whitelist (max 10):**
1. The **stage "elder" phone**, ideally a keypad feature phone if Aman has one. Otherwise his own phone.
2. A **backup stage phone**, a teammate's or a second SIM.
3. Aman's own phone, if it isn't #1.
4. The **"family" phone** that shows WhatsApp on stage. It doesn't need to be called, but whitelist it so the trial SMS and OTP work.
5. One or two spares.

Steps, about 30–45 min for Aman (Exotel wants company name and PAN at signup, from earlier research):
1. Sign up at Exotel and choose the Mumbai region if offered. The streaming guide recommends Mumbai for Indian customers. Note the **Account SID**, **API key and token** (Developer Settings → API Settings) and the **trial ExoPhone**.
2. **Settings → Whitelist Numbers:** add each number above with +91 and enter the OTP each phone receives ([doc](https://developer.exotel.com/docs/getting-started/trial-account)).
3. **App Bazaar → create a flow** exactly as in P0-4: Passthru, then (Gather and Passthru) × about 5, plus the STOP branch (Greeting and Hangup). Point the Gather and Passthru URLs at the public web URL from step 5. Note the **App ID**.
4. Fill `.env.local`: `EXOTEL_SID`, `EXOTEL_API_KEY`, `EXOTEL_API_TOKEN`, `EXOTEL_CALLER_ID` (the trial ExoPhone), `EXOTEL_APP_ID`, `EXOTEL_SUBDOMAIN` (`api.exotel.com`, or the Mumbai host if assigned), plus `SAHARA_ALLOWED_PHONES`.
5. **Public URL for the web app:**
   - `brew install cloudflared`, then `cloudflared tunnel --url http://localhost:44320` for the web app and a second one for `:8080` on the gateway.
   - Quick Tunnels give a random `*.trycloudflare.com` URL with WebSocket support and no account ([Cloudflare](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/)).
   - The URL changes on every restart, so start the tunnels once and keep them running. Re-paste the URL into the Exotel flow if it changes. [EST]
   - `cloudflared` is **not installed** on the Mac today. [CODE]
6. Place a call from the app (`Calls/connect` with `From=<elder phone>`, `CallerId=<ExoPhone>`, `Url=http://my.exotel.com/<sid>/exoml/start_voice/<app_id>`, `CallType=trans`, `StatusCallback`) ([doc](https://developer.exotel.com/docs/voice-v1/api-reference/outgoing-call-to-flow)).
7. **Optional, in parallel:** ask Exotel to enable the Voicebot applet. The parent drafts this email for Aman's approval; I sent nothing. Exotel's guide says to email hello@exotel.com with the subject "Enable Stream/Voicebot Applet for [Your Account SID]" and a short use-case note, and that this is approved "in conjunction with your KYC". **Assume it won't arrive before Fri 18:00.**

### 2.3 How the gateway connects to Exotel Voicebot, if enabled ([doc](https://developer.exotel.com/docs/agentstream/stream-voicebot-applet), [protocol](https://developer.exotel.com/docs/agentstream/websocket-protocol))
- **Applet URL:** use the dynamic form. An `https://<web>/api/webhooks/exotel/stream-url` endpoint returns `200 application/json {"url":"wss://<gw>/exotel?callId=…&elderId=…&exp=…&sig=…"}`, reusing the existing HMAC `stream-sign.ts`.
  - I could not confirm which call params Exotel sends to that HTTPS endpoint.
  - So also resolve the elder from `start.from` / `start.to` against the allow-list as a fallback. Custom params are limited to 3 pairs and 256 chars.
- **Auth:** Basic auth in the URL (`wss://KEY:TOKEN@host/…`) arrives as an `Authorization: Basic` header. Verify it on upgrade, or ask for IP whitelisting.
- **Inbound events:** `connected`, `start` (`stream_sid`, `call_sid`, `from`, `to`, `media_format`), `media` (base64 **raw PCM16 LE, 8 kHz mono**), `dtmf` (`dtmf.digit`), `mark`, `stop` (`reason: stopped | callended`).
- **Outbound events:** `media` (`stream_sid`, base64 PCM). Chunks must be **at least 3.2 KB (100 ms), at most 100 KB, and a multiple of 320 bytes**. Also `mark` and `clear` (on barge-in).
- **Adapter work [EST]:**
  - Transcode PCM16 to μ-law for the Sarvam STT socket, which is configured `encoding: mulaw, sample_rate 8000`.
  - Decode the `.ulaw` clips to PCM16 for playback, re-chunk to 3200 bytes, and pad the last chunk to a multiple of 320.
  - Map `dtmf 9` to deterministic STOP (the same runner path as the browser and Vobiz).
  - Send `clear` on barge-in.
  - Sample rate can be raised to 16 k with `?sample-rate=16000`, but keep 8 k: Saaras v4 is "tuned for 8 kHz telephony audio" ([Sarvam models](https://docs.sarvam.ai/api/api-guides-tutorials/models)).
- **Reference code:** github.com/exotel/Agent-Stream-echobot (linked from Exotel's docs).

### 2.4 Vobiz (live-voice real call; fallback to Exotel)
**How it connects today [CODE]:**
1. `placeVobizOutboundCall` uses the Vobiz REST API with an `answer_url` of `/api/webhooks/vobiz/answer`.
2. That route verifies the signature (v3) and returns Stream XML pointing at `GATEWAY_PUBLIC_WSS_URL/vobiz?…signed…`.
3. The gateway's `/vobiz` socket handles `start`, `media` (μ-law), `dtmf` and `playedStream`, and sends `playAudio` (160-byte μ-law chunks), `checkpoint`, `clearAudio` and `stop`.

This matches the current Vobiz docs:
- `bidirectional="true"`
- `playAudio` with `audio/x-mulaw` 8000
- 20–60 ms chunks
- `clearAudio` → `clearedAudio`

Sources: [stream events](https://www.vobiz.ai/docs/xml/stream/stream-events), [playAudio](https://www.vobiz.ai/docs/xml/stream/play-audio), [Stream XML](https://www.vobiz.ai/docs/xml/stream).

**Steps for Aman:**
1. Sign up at console.vobiz.ai (Beta Free, $0) and note the **Auth ID and Auth Token** ([quick start](https://www.vobiz.ai/docs/quick-start)).
2. Start **individual KYC (Aadhaar + PAN)** at once. It's needed before calling public networks.
3. Get the trial or outbound number and set `VOBIZ_AUTH_ID`, `VOBIZ_AUTH_TOKEN`, `VOBIZ_FROM_NUMBER` and `GATEWAY_PUBLIC_WSS_URL` (the cloudflared URL for `:8080`) and `SAHARA_WEB_URL` (the cloudflared URL for web).
4. After P0-1 and P1-10 land, run one call to the stage phone.
5. Set `SAHARA_VOBIZ_FINALE_GO=1` only after the Fri gate passes. Today that flag turns off the Exotel IVR fallback [CODE `providers.ts`].

**Unknown, settled by the first test:** whether Beta Free sandbox minutes can reach an Indian mobile before KYC clears. The docs don't say.

### 2.5 Go/no-go test: Fri 11 Dec, 18:00 IST
Run on the venue-like setup: Mac on a phone hotspot, tunnels up, `npm run start:all`.

| # | Check | Pass |
|---|---|---|
| 1 | 5 outbound calls to the stage phone on the chosen carrier | 5/5 answered and connected to Sahara audio |
| 2 | First Hindi audio after pickup | ≤ 3 s, 5/5 [EST target] |
| 3 | **Key 9 stop** at a random point | Halts and plays the stop line, 5/5. **Must be 100%.** |
| 4 | Spoken "ruko" or "chakkar" (Vobiz/Voicebot only) | Stops 4/5 or better |
| 5 | End of speech → Sahara reply over PSTN (Vobiz/Voicebot only) | p50 ≤ 2.0 s [EST; the browser path is 1.225 s] |
| 6 | Family WhatsApp after a stop | Lands on the family phone within 30 s, 5/5 |
| 7 | Gateway and web stay up, no unhandled errors | 0 crashes |
| 8 | `npm run go-live-check` | Green |

**Decision:**
- **GO on live voice:** Vobiz (or Exotel Voicebot) passes 1–7. A real call is the stage centrepiece; keep the Exotel keypad call armed as plan B.
- **GO on keypad:** only the Exotel trial passes 1, 2, 3, 6 and 7. The stage shows a real call on a keypad phone with Hindi prompts and key 9 STOP, which is still a differentiator. The live AI voice is shown in the browser call.
- **NO-GO:** neither passes. Use the **browser call** (live Sarvam, works now) on the laptop, plus a pre-recorded real call clearly labelled "recording". Say so honestly on stage.

**On-stage fallback ladder:** live phone call → keypad phone call → browser call → labelled recording. Key 9 works in every rung.

---

## 3. WhatsApp path (family update, live)

| | Meta Cloud API test number | wa.me click-to-chat |
|---|---|---|
| Cost | Free; no payment method to send from the test number | Free |
| Setup | About 20–30 min: Meta developer account, an app with the WhatsApp use case, a business portfolio | None |
| Recipients | **Up to 5** numbers, each verified by code; others fail with `131030` | Anyone |
| Sends automatically? | **Yes**, via API | **No.** It opens WhatsApp with prefilled text and a human taps Send |
| Message types | `hello_world` template works out of the box. Free-form text only inside a **24 h window** opened when the recipient messages the number | Any text |
| Token | The temporary token lasts about 24 h. A system-user token is permanent | — |
| Code today | `src/lib/server/whatsapp/client.ts` (Graph `/{phone_number_id}/messages`), `.env.example` A15 rung [CODE] | Not present [CODE] |

Sources:
- [Meta get started](https://developers.facebook.com/docs/whatsapp/cloud-api/get-started)
- [test-number limits](https://tryflect.com/en/developers/guides/whatsapp-api-test-number)
- [wa.me](https://faq.whatsapp.com/5913398998672934)

**Recommended: the Meta test number, with wa.me as the fallback.** Steps for Aman:
1. Go to developers.facebook.com → My Apps → **Create App** → "Connect with customers through WhatsApp", and pick or create a business portfolio.
2. **API Setup:** copy the **Phone number ID** and **WABA ID**, then **Manage phone number list**. Add the family phone, Aman's phone and the backup (≤ 5) and enter the codes.
3. **Send `hello_world`** to each from the API Setup page. Then **reply "hi" from each family phone**, which opens the 24 h free-form window.
4. Make a **permanent token:** Business Settings → System users → Add → assign the app and the WABA (full control) → Generate token with `whatsapp_business_messaging`, `whatsapp_business_management` and `business_management`.
5. Set `META_WHATSAPP_TOKEN`, `META_WHATSAPP_PHONE_NUMBER_ID`, `META_WABA_ID` and `META_GRAPH_VERSION`.
   - `.env.example` defaults to `v21.0`; Meta's current samples use `v24.0`–`v26.0`.
   - Pick the version shown in Aman's API Setup page.
6. **Sunday morning, before the demo,** reply "hi" from the family phone again so the 24 h window is open for free-form messages all day.

**Code package (D):**
- Send free-form text when a window is open.
- On error `131047` (window closed) or a missing template, fall back to the `hello_world` template plus the dashboard update.
- Add a **wa.me button** on the family view and stop screen: `https://wa.me/<digits>?text=<urlencoded Hindi update>`.

**Acceptance:** a stop on the stage phone delivers the WhatsApp message to the family phone within 30 s, 5/5. Pulling the token makes the wa.me button appear.

**Not recommended for Fri:** a custom utility template on the test WABA. Approval time varies and I couldn't verify it. Exotel's trial has no WhatsApp ([Exotel trial](https://developer.exotel.com/docs/getting-started/trial-account)).

---

## 4. Public repo plan (needs Aman's explicit OK; nothing is pushed until he says so)

### 4.1 What Scaler requires (Gmail, read only)
**Round 2 email, "Round 2 is live", 27 Nov.** Verbatim:
> "Codebase (required): a public repo built on the Docker Compose template. docker compose up must start your app with no extra steps. List any environment variables or API keys in the README."
> "Video walkthrough (required): a public YouTube link showing your prototype running and its core flow."
> "Idea deck (required): an investment-style deck covering the problem and your solution, the addressable market, downstream dependencies (voice providers, models, APIs) and your go-to-market plan."
> "If 'docker compose up' doesn't start your app, your submission isn't score[d]." … "Make sure your deck describes what your code actually does. The two are checked against each other."

**Finale FAQ, 9 Dec:**
> "Round 3 is a continuation of Round 2. You will keep building on the prototype your team has already submitted. Detailed instructions and expectations for this round will be shared with you closer to the event date."

As of tonight there are **no newer Scaler emails**: the latest is 9 Dec. The acknowledgement is due by end of Fri 11 Dec.

### 4.2 Recommendation: update the existing public repo by fast-forward, no history rewrite
- **Repo:** `github.com/bhoglu050622/sahara` is what Round 2 judged. "Continuation" means judges likely look there. [EST]
- **Fast-forward:** `upstream-readonly/main` is an ancestor of `local-build` (39 commits ahead), so this is a plain fast-forward push. **No force-push and no history rewrite are needed.** [CODE]
- **Fresh history** (a new repo or an orphan squash) is only needed if the scan finds a real secret in history. If one turns up: **rotate the key first**, then squash.

### 4.3 Secret scan, run on the Mac before any push

```bash
cd ~/sahara-local/sahara
brew install gitleaks trufflehog          # neither is installed today
gitleaks git -v --redact .                # full history ("gitleaks git"; README: github.com/gitleaks/gitleaks)
gitleaks dir -v --redact .                # working tree, incl. untracked
trufflehog git file://. --results=verified,unknown
trufflehog filesystem . --results=verified,unknown --exclude-paths=<(printf 'node_modules\n.next\n')
git ls-files | grep -E '(^|/)\.env($|\.)' # must print only .env.example
```

- **Expected:** a single hit, the placeholder `OPENAI_API_KEY=sk-xxxx…` in `.env.example` history (commits `ef742de`, `c9b3fe5`).
  - It's all x's, checked without printing it.
  - Allow-list it in `.gitleaks.toml` (or `.gitleaksignore` with the fingerprint).
- **Also check:** `docs/` (pitch-deck.pdf, `wp-log.md`, `test-log.md`) and `e2e/fixtures/audio/*.wav`.
  - Make sure no real person's voice, phone number or OTP is in there.
  - The fixtures look generated (`scripts/make-audio-fixtures.mjs`), but confirm.
- **Already safe:** `.env*` is gitignored except `.env.example`; `AGENTS.md` is gitignored. [CODE]

### 4.4 Folder layout, licence and env

```text
sahara/
├─ README.md               # rewritten (outline below)
├─ LICENSE                 # MISSING today — MIT (as GibberLink) or Apache-2.0 (patent grant); Aman picks
├─ .env.example            # single source of truth, synced with compose + README (P0-2)
├─ docker-compose.yml      # web :3000 + gateway :8080, demo mode, no keys
├─ Dockerfile              # web
├─ services/voice-gateway/ # carriers/ (browser, vobiz, exotel*), stt/, tts/, runner, spend-guard
├─ src/                    # Next.js app + API routes (webhooks/exotel|vobiz|whatsapp, internal/*)
├─ content/                # exercise scripts, red-flag lexicons (hi/pa/…)
├─ public/clips/           # pre-rendered Sarvam/Azure clips (.mp3 + .ulaw)
├─ tools/call-sim/         # personas for offline demo + tests
├─ tests/ e2e/             # 484 vitest + 93 Playwright
└─ docs/                   # architecture, real-call runbook, claim-ledger, safety, privacy, demo script
```

- Also add `docs/media/demo.gif`, `.gitleaks.toml` and `NOTICE` (font and image credits).
- Confirm the licences of the images in `public/media` (Gemini-generated) and the fonts. [EST]

### 4.5 README outline (the winners pattern from winning-hackathons.md)
1. **Title, one line, GIF.** "Sahara calls Papa at 7:30. Exercise check-in by phone, in Hindi and Punjabi, on any phone." Then a 10 s GIF of the call with key 9 STOP and WhatsApp landing. Add a YouTube walkthrough badge.
2. **One command:** `docker compose up`, then open `http://localhost:3000`. **Demo mode with no keys**: browser call with stub STT, in-app WhatsApp inbox.
3. **Turn on real voice:** `cp .env.example .env`, add `SARVAM_API_KEY`, then `STT=sarvam docker compose up`.
4. **Env table:** one row per variable with name, needed for (demo / live voice / phone / WhatsApp), default and where to get it. Generated from `.env.example` and checked by the gate (P0-2).
5. **Architecture (Mermaid):**
   - **Diagram 1, call path:** phone or browser → carrier (Vobiz / Exotel / browser WS) → voice gateway (Sarvam Saaras STT → deterministic engine plus red-flag spotter → Bulbul clips or TTS) → web API → family WhatsApp.
   - **Diagram 2, STOP path:** keypad 9 or a red-flag phrase → halt → stop clip → alert. It never touches an LLM.
6. **Safety:**
   - Not a medical device. Fixed exercise library.
   - Deterministic STOP on key 9; red-flag lexicons in hi and pa.
   - The escalation ladder.
   - What the LLM is allowed to do: summaries only.
7. **Latency:** p50 1225 ms and p90 1324 ms over 22 live calls, end of speech to Sahara audio. Include the method and the `audit/phase3/latency-22calls.jsonl` link, plus the PSTN numbers from the Fri test once measured.
8. **Privacy (DPDP):** see §5.3.
9. **Cost per call:** the §5.2 table.
10. **Testing:** `npm run gate`; counts generated, not hand-typed.
11. **How we built it with Wispr Flow:** honest list of dictated specs, prompts and README sections.
12. **Limits and roadmap:** marked as roadmap so the deck and code check stays honest (`docs/claim-ledger.md` already exists).

### 4.6 Fresh-clone check (must pass before Aman pushes)

```bash
rm -rf /tmp/sahara-fresh && git clone --branch local-build ~/sahara-local/sahara /tmp/sahara-fresh
cd /tmp/sahara-fresh && SAHARA_WEB_PORT=3300 SAHARA_GATEWAY_PORT=8380 docker compose up --build -d
curl -fsS localhost:3300/api/health && curl -fsS localhost:8380/health
bash scripts/compose-smoke.sh            # existing: fresh clone, demo login, chest-pain call-sim
docker compose down -v
```

- The spare ports keep Aman's container on port 3000 untouched.
- Repeat with the network off after the P0-3 fix.

### 4.7 What Aman must OK, explicitly and one by one
1. **Push target:** fast-forward `main` of `bhoglu050622/sahara` to the cleaned `local-build` (recommended), or create a new public repo.
2. **Licence:** MIT or Apache-2.0.
3. **When:** after the gitleaks and trufflehog scans are clean and the fresh-clone check is green. Target Sat 17:00–17:45, before the 18:00 freeze.
4. **The README's Vercel link** (`sahara-woad-eight.vercel.app`): keep it, mark it "Round 2 build", or remove it. Vercel itself stays untouched.
5. **The YouTube walkthrough:** re-record for Round 3 or keep the Round 2 one.

---

## 5. Numbers for the deck

### 5.1 Latency (measured, browser path) [CODE: `~/sahara-local/logs/phase-3.md`, `audit/phase3/`]
- **22 live calls**, from end of the elder's speech to the start of Sahara's audio:
  - **p50 1225 ms**
  - **p90 1324 ms**
  - min 1188 ms, max 1393 ms
  - targets were ≤ 1500 ms and ≤ 2500 ms
- **Barge-in:** the halt fires on the partial transcript about 1.1 s before the final one. Audio pause takes about 0.2 ms after the halt.
- **Supplier claim, label it as Sarvam's:** Bulbul v4 Flash "<250 ms time-to-first-audio" ([Sarvam](https://www.sarvam.ai/blogs/bulbul-v4-flash)).
- **PSTN latency is not measured yet.** Measure it in the Fri gate and don't put a phone-latency number in the deck until then.

### 5.2 Cost per 5-minute call (₹, before GST) [EST model; sourced unit prices]

| Item | Unit price (source) | Assumption [EST] | ₹ / call |
|---|---|---|---|
| STT, Sarvam Saaras v4 realtime | ₹0.49/min, billed per second ([Sarvam pricing](https://docs.sarvam.ai/api/getting-started/pricing)) | Whole 5 min streamed | 2.45 |
| TTS, Bulbul v4 Flash | ₹2.00 per 1,000 chars (same) | ~500 dynamic chars; fixed lines are pre-rendered once | 1.00 |
| Telephony, Vobiz | "Voice from ₹0.42/min" ([Vobiz pricing](https://www.vobiz.ai/pricing/index.md)) | 5 min | 2.10 |
| *or* Telephony, Exotel | Not published by Exotel. Third-party 2026 guides quote ₹0.80–1.15/min ([dialnexa](https://dialnexa.com/blogs/exotel-pricing/), [cloudtalk](https://www.cloudtalk.io/blog/exotel-pricing/)); unverified | 5 min | 4.00–5.75 |
| WhatsApp family update (utility template, +91) | ₹0.1150 per delivered message, Meta rate card from 1 Oct 2026 ([Meta pricing](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing), [table](https://messageone.in/whatsapp-pricing/india/)) | 1 message | 0.115 |
| LLM summary (Gemini Flash-Lite) | Not priced here, free tier in the demo | — | excluded |
| **Total, Vobiz** | | | **≈ ₹5.67** |
| **Total, Exotel** | | | **≈ ₹7.57–9.32** |

- **A daily call for 30 days** comes to about **₹170** of variable cost per elder per month on Vobiz, or about **₹227–280** on Exotel. [EST, arithmetic]
  - If TTS runs fully dynamic (~2,000 chars), add about ₹3 per call.
- **Comparator to quote:** Sarvam advertises end-to-end voice agents "as low as ₹3 a minute", which is about ₹15 for 5 minutes ([Sarvam pricing](https://www.sarvam.ai/api-pricing)). Sahara's pre-rendered-clip design is cheaper.
- **Demo spend so far:** ₹0. About 11k characters of Sarvam's ₹100 free signup credit have been used ([Sarvam](https://docs.sarvam.ai/api/getting-started/pricing)).

### 5.3 DPDP consent approach (for the deck's privacy slide and the README)
**Law status:**
- The DPDP Rules 2025 were notified on 13 Nov 2025.
- The consent-manager provisions apply from 13 Nov 2026.
- Most other obligations, including the Rule 3 notice, apply from **13 May 2027**.
- Sources: [Nagashima Ohno & Tsunematsu](https://www.nagashima.com/en/publications/publication20251125-3/), [AZB](https://www.azbpartners.com/bank/update-indias-digital-personal-data-protection-framework-comes-into-effect/), [Rule 3 text](https://dpdpr.in/rules/rule-3/).
- **Pitch line:** "built to the 2027 standard today".

**Approach [EST design, grounded in the sources above]:**
1. **The elder consents for themselves,** not the family. Section 9's guardian consent covers children and persons with disability who have a lawful guardian, not elders by age ([Rule 11](https://dpdpr.in/rules/rule-11/), [DSCI FAQ](https://www.dsci.in/files/content/documents/2025/FAQs-on-Children-and-PwD-personal-data.pdf)).
2. **A spoken notice on the first call,** in the elder's language. It says what is collected (voice during the call, answers, pain or red-flag events), why (exercise safety plus a family update), who receives it (named family members) and how to withdraw. Consent is captured by **"press 1"** and logged with a timestamp. The Rule 3 notice must be standalone, itemised, and include withdrawal and complaint routes.
3. **Withdraw anytime:** press 0 or say "band karo" on a call, or reply STOP on WhatsApp, and calls cease. Family access is revocable by the elder.
4. **Data minimisation:**
   - No raw audio stored by default. Transcripts are kept for N days (Aman picks, e.g. 30).
   - Phone numbers are redacted in logs (`src/lib/server/redact.ts` exists [CODE]).
   - Calls only go to allow-listed numbers (`SAHARA_ALLOWED_PHONES` [CODE]).
5. **Emergencies:** escalation when a red flag fires leans on DPDP s.7 legitimate uses, which include responding to a medical emergency. It's still disclosed in the notice up front.
6. **Not a medical device;** no diagnosis.

---

## 6. Risk register

| # | Risk | Likelihood / impact | Mitigation | Owner |
|---|---|---|---|---|
| R1 | Exotel Voicebot not enabled in time (needs KYC and a manual request) | High / Med | Plan around it: keypad IVR on the trial, live voice on Vobiz or browser | Aman (signup), build |
| R2 | Exotel trial blocks outbound before KYC (`403`, per the 2022 article) | Med / High | Add stage phones as account users as well as whitelisting; test Fri morning | Aman |
| R3 | Vobiz sandbox can't reach Indian mobiles before KYC | Med / High | Start Aadhaar + PAN KYC Fri 09:00; Exotel keypad as plan B | Aman |
| R4 | Real call uses scripted STT (P0-1) | Certain if unfixed / Critical | Package A, first thing | Build |
| R5 | Exotel IVR format mismatch (P0-4) | Certain if unfixed / High | Package B, contract tests, live test | Build |
| R6 | Tunnel URL changes or drops on stage | Med / High | Start tunnels once; hotspot; re-paste runbook; browser call fallback | Aman |
| R7 | Venue network: Wi-Fi or mobile congestion | Med / High | Own hotspot; P0-3 offline image; recorded backup labelled as such | Aman |
| R8 | Sarvam credit runs out (402) or rate-limited | Low–Med / Med | Pre-rendered clips; persisted spend cap (P1-6); keypad-only tier | Build |
| R9 | Meta temporary token expires (~24 h) or the 24 h window closes | High / Med | System-user token; "hi" from the family phone Sun morning; wa.me fallback | Aman |
| R10 | Fresh-clone `docker compose up` breaks after late changes, which means no score | Med / Critical | Fresh-clone check in the gate; rerun at 17:00 Sat | Build |
| R11 | Secret in history surfaces on push | Low / Critical | gitleaks plus trufflehog before push; rotate, then squash if found | Aman + build |
| R12 | Deck claims something the code doesn't do | Med / High | Claim ledger, line by line; PSTN numbers only after measurement | Build + Aman |
| R13 | Exotel trial expires (7 days) | Low before Sun if he signs up Fri | Sign up Fri, not earlier; expiry falls after the finale | Aman |
| R14 | Mac sleeps mid-build | Med / Med | `caffeinate -dims`; commits per package | Aman |
| R15 | 8 GB RAM Mac and parallel Composer runs | Med / Med | At most 2 packages at once; the e2e suite runs serially | Build |
| R16 | `msedge-tts` unofficial endpoint fails or is questioned | Low / Low | Live mode uses Sarvam clips or keypad; msedge in dev only | Build |

---

## 7. Hour-by-hour backend schedule (IST) to the Sat 18:00 freeze [EST]

| When | Build (Composer + review) | Aman |
|---|---|---|
| **Thu 23:00–01:30** | **Pkg A**, gateway truth (P0-1, P0-2, P0-3, P0-5). Review, gate, commit. | Approve this plan; sleep. `caffeinate -dims` on |
| **Fri 01:30–08:30** | Optional overnight: **Pkg B**, Exotel IVR rework, offline (contract tests only) | Sleep |
| **Fri 09:00–10:00** | Review Pkg B | **Signups:** Exotel trial (whitelist stage phones), Vobiz (start KYC), Meta app and test number (verify family phones). `brew install cloudflared`. Approve the Exotel enablement email draft |
| **Fri 10:00–12:00** | Pkg B live: first Exotel trial call; fix | Hold the stage phone; build the App Bazaar flow (10 min) |
| **Fri 12:00–14:30** | **Pkg C**, Vobiz hardening (P1-10) plus the go/no-go script; first Vobiz call if KYC allows. **Pkg D**, WhatsApp live plus wa.me | Answer test calls; reply "hi" to the test number |
| **Fri 14:30–16:30** | Integrate; measure PSTN latency; fix | — |
| **Fri 16:30–17:45** | Dry-run the §2.5 test twice on a hotspot | Run the stage phones like on stage |
| **Fri 18:00** | **GO / NO-GO** (§2.5) | Decide the carrier for Sunday |
| **Fri 18:30–22:30** | **Pkg E**, ops honesty (P1-6, P1-7, P1-8, P1-9) | Rest; deck numbers review |
| **Fri 22:30–Sat 08:30** | Idle, or a low-risk test-only run | Sleep |
| **Sat 09:00–12:00** | **Pkg F**, public-repo readiness (README, LICENSE, env sync, `.gitleaks.toml`, fresh-clone check). No push | **12:00 Punjabi gate**: one pa call end to end |
| **Sat 12:00–15:00** | Deck vs code via the claim ledger; latency and cost numbers into the deck | Record the YouTube walkthrough |
| **Sat 15:00–17:00** | Full gate plus the fresh-clone compose (online and offline); gitleaks and trufflehog | Review README |
| **Sat 17:00–17:45** | Hand Aman the push command; nothing pushes without him | **Explicit OK → push** (fast-forward) |
| **Sat 18:00** | **Code freeze.** Tag locally `finale-freeze` | — |

---

## 8. Composer packages (paste-ready, one at a time, local Mac only)

Shared header for every package:

> Work only in `~/sahara-local/sahara` on branch `local-build`.
> - Do not push, add remotes, or touch GitHub or Vercel.
> - Do not print or commit secrets; `.env.local` stays untracked.
> - Keep all existing tests green: `npm run gate`, `npm test`, `npm run e2e`.
> - Every behaviour change needs a test. Mute audio in tests.
> - Finish with a summary listing the files changed and the test counts. Don't claim done until the acceptance commands pass.

### Package A: Gateway truth (P0-1, P0-2, P0-3, P0-5)
**Goal:** real phone legs use real STT; compose passes real keys; the gateway runs offline; session source is correct.
**Files:**
- `services/voice-gateway/src/server.ts`
- `services/voice-gateway/src/stt/resolve.ts`
- `services/voice-gateway/Dockerfile`
- `package.json`
- `docker-compose.yml`
- `.env.example`
- `scripts/check-env-example.mts`
- `src/app/api/internal/sessions/route.ts`
- `services/voice-gateway/src/web-client.ts` (or wherever the session post is)
- new tests under `services/voice-gateway/test/` and `tests/`

**Do:**
1. Only `/fake` legs, or `?sim=1` when `SAHARA_MODE!=live`, get a persona script. `/vobiz` (and the future `/exotel`) never do.
2. Pass `SARVAM_API_KEY`, `SARVAM_STT_MODEL`, `SARVAM_TTS_MODEL`, `SARVAM_MAX_INR`, `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION`, `GEMINI_*`, `SAHARA_ALLOWED_PHONES`, `GATEWAY_PUBLIC_WSS_URL`, `VOBIZ_*`, `EXOTEL_*` and `META_*` through compose with empty defaults. Remove or mark the unused `TWILIO_*` / `OPENAI_*`.
3. Extend `check-env-example.mts` to diff compose ↔ `.env.example` ↔ the README env table.
4. Make the gateway image run without network: tsx in dependencies, or an esbuild bundle.
5. Sessions carry `carrier`; `source` is `browser` for browser and `phone` for vobiz/exotel.

**Acceptance:**
- Unit test: a vobiz leg with a key resolves `SarvamStt`.
- Unit test: the source mapping covers all four carriers.
- `npm run gate` is green and fails when an env name is missing from any of the three lists.
- `docker build -f services/voice-gateway/Dockerfile -t sahara-gateway . && docker run --rm --network none -p 8381:8080 sahara-gateway`: then `curl localhost:8381/health` returns 200.
- `bash scripts/compose-smoke.sh` is green on spare ports.

### Package B: Exotel keypad IVR on the real applet contract (P0-4)
**Goal:** a real Exotel trial call plays Hindi clips, takes keypad answers, and on 9 stops and alerts family.
**Files:**
- `src/lib/server/exotel-ivr.ts`
- new `src/app/api/webhooks/exotel/gather/route.ts` and `…/exotel/passthru/route.ts`; keep `/exotel` as a legacy 410 or redirect
- `src/lib/server/exotel/client.ts`
- `tests/exotel-ivr.test.ts`
- `tests/exotel-webhook.test.ts`
- `docs/real-call-runbook.md`

**Do:**
1. **Gather URL (GET):** read `CallSid`, `CallFrom`, `CallTo` and `CustomField`. Reply `application/json` with `{"gather_prompt":{"audio_url":"<public clip mp3>"},"max_input_digits":1,"finish_on_key":"","input_timeout":8,"repeat_menu":1}`. Respond within 2 s; Exotel's timeout is 5 s.
2. **Passthru URL (GET):** read `digits`, trimming the quotes. Advance the per-`CallSid` state. Reply **200** to continue, or **302** for 9 or any red-flag answer, and fire the alert. No XML anywhere.
3. Make clip URLs public, with no auth redirect, and served as `audio/mpeg`.
4. Write the App Bazaar flow recipe into `docs/real-call-runbook.md`, applet by applet, with the 200 and 302 wiring.

Docs:
- https://docs.exotel.com/voice-apis/gather-applet
- https://docs.exotel.com/voice-apis/passthru-applet
- https://developer.exotel.com/docs/voice-v1/api-reference/outgoing-call-to-flow

**Acceptance:**
- Contract tests use the documented params and response shapes.
- `9` returns 302 in under 300 ms in the test.
- A `curl -I` on each referenced clip URL returns 200 `audio/mpeg`.
- `npm run gate` is green.
- **Live:** 1 call to a whitelisted phone completes, and 1 call stopped with 9 sends the family alert.

### Package C: Live-voice phone carrier and go/no-go harness (P1-10, P1-11, §2.5)
**Goal:** Vobiz is barge-in-safe; an Exotel Voicebot adapter is ready if enabled; there's a one-command gate test.
**Files:**
- `services/voice-gateway/src/carriers/vobiz.ts`
- `services/voice-gateway/src/carriers/vobiz-protocol.ts`
- new `services/voice-gateway/src/carriers/exotel-stream.ts`
- `server.ts` (`/exotel` upgrade, Basic-auth check)
- `carriers/types.ts`
- new `src/app/api/webhooks/exotel/stream-url/route.ts`
- new `scripts/go-no-go.mts`
- `scripts/start-all.mjs` (optional `--tunnel` that prints the cloudflared commands, without running them)

**Do:**
1. **Vobiz:** after `clearAudio`, hold new `playAudio` until `clearedAudio` or 300 ms. Reset the checkpoint state.
2. **Exotel stream:**
   - Parse `connected`, `start`, `media`, `dtmf`, `mark` and `stop`.
   - Transcode PCM16 8 kHz to μ-law for Sarvam STT.
   - Decode the `.ulaw` clips to PCM16.
   - Send `media` in 3200-byte chunks (multiples of 320, ≥ 3.2 KB, ≤ 100 KB).
   - `clear` on barge-in; `dtmf 9` triggers deterministic STOP.
3. **stream-url endpoint:** return `{"url":"wss://…/exotel?callId&elderId&exp&sig"}`, signed with `stream-sign.ts`.
4. **`go-no-go.mts`:** places N calls on the chosen carrier and records answered, time to first audio, the key-9 halt, the reply latency (from gateway logs) and WhatsApp delivered. It prints PASS or FAIL against §2.5.

Docs:
- https://developer.exotel.com/docs/agentstream/stream-voicebot-applet
- https://www.vobiz.ai/docs/xml/stream/clear-audio

**Acceptance:**
- Unit tests: the chunker always emits sizes that are multiples of 320 and at least 3200; the μ-law↔PCM round trip passes within tolerance; Vobiz playback waits for `clearedAudio`; Exotel `dtmf 9` triggers a halt.
- `npm run gate` is green.
- `tsx scripts/go-no-go.mts --carrier fake --calls 3` prints PASS.

### Package D: WhatsApp live with wa.me fallback (§3)
**Goal:** a family update reaches a real phone in 30 s or less, with a human fallback.
**Files:**
- `src/lib/server/whatsapp/client.ts`
- `src/lib/server/whatsapp/templates*`
- `src/app/api/webhooks/whatsapp/route.ts` (an inbound "hi" marks the window open, with a timestamp)
- family view and stop-screen components (a wa.me button)
- `.env.example`
- tests

**Do:**
1. Send free-form text if the recipient's window opened less than 24 h ago. Otherwise send the `hello_world` template plus a dashboard update.
2. Map errors `131030` (not on the allowed list) and `131047` (window closed) to clear operator messages.
3. Build the wa.me link as `https://wa.me/<digits>?text=<encodeURIComponent(update)>`.
4. Never log tokens; redact phone numbers.

**Acceptance:**
- Unit tests cover the window logic, the error mapping and the wa.me encoding (Hindi text round-trips).
- e2e: with no Meta env, the wa.me button shows.
- **Live:** 5/5 deliveries to the family phone in 30 s or less.

### Package E: Ops honesty (P1-6, P1-7, P1-8, P1-9)
**Goal:** the spend cap survives restarts; preflight tells the truth; summaries never block; en-IN clips exist if used.
**Files:**
- `services/voice-gateway/src/spend-guard.ts`
- `server.ts` (`/health`)
- `scripts/preflight.mts`
- `src/lib/demo/sarvam-probe.ts`
- `src/lib/conversation/safety/llm-net.ts` (or the summary module)
- `src/lib/env.ts`
- `scripts/render-clips.mts`
- tests

**Do:**
1. Persist the meter to `DATA_DIR/spend.json`, or to Upstash when configured, and show it in `/health`.
2. Replace the balance call with `probeSarvamApi`, plus the ledger and a dashboard hint.
3. Run the summary asynchronously after hangup with its own timeout. Send WhatsApp with the template first; mark template summaries as such.
4. Render the en-IN clips only if Aman approves about ₹11–12 of credit.

**Acceptance:**
- The restart test keeps the spend.
- `npm run preflight` makes no call to `/v1/credits/balance`.
- 10 simulated calls give a WhatsApp-after-hangup p90 of 5 s or less with Gemini disabled.
- `npm run gate` is green.

### Package F: Public-repo readiness (§4). No push
**Goal:** a repo that scores on Scaler's checklist and survives a fresh clone.
**Files:**
- `README.md` (§4.5 outline)
- `LICENSE` (the licence Aman chose)
- `NOTICE`
- `.gitleaks.toml` (allow-list for the `.env.example` placeholder)
- `docs/architecture.md` (Mermaid)
- `docs/privacy.md` (§5.3)
- `docs/claim-ledger.md`
- `scripts/fresh-clone-check.sh`

**Do:**
1. Rewrite the README per §4.5, generating the env table from `.env.example`.
2. Add the Mermaid call-path and STOP-path diagrams.
3. Make `fresh-clone-check.sh` do this: `git clone` to `/tmp` → `docker compose up --build -d` on spare ports → health checks → `compose-smoke` → `down -v`.
4. Remove the stale Twilio, OpenAI and Azure claims.
5. Mark the Round 2 Vercel link as Aman decides.

**Acceptance:**
- `gitleaks git --redact .` and `gitleaks dir --redact .` exit 0, with the allow-list.
- `trufflehog git file://. --results=verified,unknown` reports 0.
- `bash scripts/fresh-clone-check.sh` is green.
- Every README claim maps to a claim-ledger row.
- `git status` is clean.
- **The push command is printed for Aman, not run.**

---

## 9. Decisions Aman must make
1. **Carrier signups (Fri 09:00):** Exotel trial (company + PAN), Vobiz (Aadhaar + PAN KYC), and the Meta developer app. All three are free.
2. **Who holds the stage phones,** and whether a keypad feature phone is available. These are the numbers to whitelist (up to 10 on Exotel) and verify (up to 5 on Meta).
3. **The Exotel Voicebot enablement email** to hello@exotel.com: send it or skip it. The parent drafts it; nothing has been sent.
4. **The public repo:** fast-forward the existing `bhoglu050622/sahara` `main` (recommended) or start a new repo. Pick the licence (MIT or Apache-2.0). Give an explicit OK at about Sat 17:00 after the scans pass.
5. **Spend:** OK to use about ₹11–12 of free Sarvam credit for the en-IN clips, or drop English from the call demo.
6. **Retention period** for transcripts in the privacy section (e.g. 30 days).
7. **Run the build packages** A→F as scheduled. The parallel agents were stopped earlier, so this needs his go-ahead.
