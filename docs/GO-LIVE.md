# Go-live manual runbook (Aman's GO only)

**Do not run deploy steps until decisions D1–D3 are explicit.** GitHub stays untouched (D8). This repo can ship via Vercel CLI preview from a local copy, then promote—only if you approve (D2).

Companion: `npm run preflight -- --target=live` (env + provider reachability) and `npm run go-live-check` (local production build probes).

## Keys still missing on the dev machine (mock until set)

| Area | Env vars | Status |
|------|-----------|--------|
| Vobiz telephony | `VOBIZ_AUTH_ID`, `VOBIZ_AUTH_TOKEN`, `VOBIZ_FROM_NUMBER` | **needs key** → mock carrier |
| Exotel fallback | `EXOTEL_*` | **needs key** → mock / IVR off |
| Azure Speech (clip render / dev STT) | `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION` | **needs key** → Edge/stub fallback |
| Meta WhatsApp test number | `META_WHATSAPP_*` | **needs key** → mock inbox |
| Present locally | `SARVAM_API_KEY`, `GEMINI_API_KEY` (`GEMINI_MODEL=gemini-3.5-flash-lite`) | OK for STT/LLM summaries |

## 1 · Rotate secrets and set live env (D1) — Vercel + Railway

On **Vercel** (web) and **Railway** (`services/voice-gateway`, Singapore `asia-southeast1`):

| Variable | Notes |
|----------|--------|
| `SAHARA_MODE` | `live` |
| `SAHARA_SESSION_SECRET` | New random ≥32 chars; **not** the repo default; logs everyone out (D1) |
| `SAHARA_ADMIN_TOKEN` | Protects `/api/internal/*`, reseed, gateway callbacks |
| `SAHARA_ALLOWED_PHONES` | Comma E.164 list; only numbers that may be called or messaged |
| `STREAM_SIGNING_SECRET` | HMAC for gateway stream URLs |
| `GATEWAY_PUBLIC_WSS_URL` | Railway public WSS or Cloudflare tunnel |
| `GATEWAY_INTERNAL_URL` | Web → gateway (Railway private URL or tunnel) |
| `WEB_INTERNAL_URL` | Gateway → web (Vercel URL) |
| Upstash / Vercel KV | `KV_REST_*` or `UPSTASH_REDIS_REST_*` + `SAHARA_REDIS_PREFIX` |

Paste provider keys from PLAN §3.5 when available. Never commit `.env.local`.

**Local verification (no deploy):** `npm run build && npm run go-live-check`

## 2 · Web deploy (D2) — Vercel CLI preview, no Git push

From `. (repo root)` after `npm run gate` and `npm run build` are green:

```bash
# Aman runs — not automated in CI
vercel deploy --prebuilt
# Smoke the preview URL: login, /api/health?deep=1, forged cookie → 401
# Promote to production only after your OK
```

## 3 · Voice gateway — Railway or laptop + tunnel

**Preferred:** Railway service rooted at `services/voice-gateway`, region Singapore, env aligned with web (`SAHARA_MODE=live`, Sarvam, admin token, `WEB_INTERNAL_URL`).

**Zero-cost fallback:** `npm run gateway:dev` on the laptop + Cloudflare quick tunnel → set `GATEWAY_PUBLIC_WSS_URL` on Vercel to the tunnel WSS.

## 4 · Reseed live store (D3)

Wipes visitor data on the canonical namespace. **Only after explicit OK:**

```bash
npx tsx scripts/reseed.mts --target=live --confirm --i-have-amans-ok
```

Requires `SAHARA_ADMIN_TOKEN` and `WEB_INTERNAL_URL` / `VERCEL_URL`.

## 5 · Live QA after deploy

1. `npm run preflight -- --target=live` → green (or documented warnings).
2. Forged cookie on live `/api/sessions` → **401**.
3. Per hero locale: §8.5 script in `docs/plan/PLAN.md` (golden call, red flags, keypad, negatives).
4. One real outbound call + WhatsApp alert to an allow-listed number only.
5. Record results in `docs/test-log.md` (time IST, rung, locale, pass/fail).

## 6 · Rollback

| Layer | Action |
|-------|--------|
| Web | Vercel dashboard → **Promote** previous production deployment |
| Gateway | Railway → stop service or roll back to prior deployment |
| Secrets | Revert env only if compromise; rotation is one-way for sessions |
| Data | No auto-rollback; restore from reseed snapshot if needed |

Test rollback on a **preview** deployment before finale: promote previous preview, confirm `/api/health` and login still work.

## Sat 12 Dec · 18:00 IST code-freeze checklist

From PLAN §0.3 / §8:

- [ ] `npm run gate` green on the frozen commit
- [ ] `npm run build` green
- [ ] `npm run go-live-check` green (local prod server)
- [ ] `npm run preflight -- --target=local` → highest safe rung printed
- [ ] Compose smoke once if Docker available: `scripts/compose-smoke.sh`
- [ ] No new routes, `data-testid`, or i18n key removals after 18:00
- [ ] 18:00–20:00: rehearsal, fallback video/screenshots only—no feature work
- [ ] Demo rung on `/demo` matches `docs/demo-runbook.md`
- [ ] `/safety` eval numbers match `public/safety-eval.json`
- [ ] Keypad phone charged, hotspot tested, Wispr status noted (optional)

## Decisions (PLAN §10.2)

| ID | When | What |
|----|------|------|
| D1 | Go-live | Rotate `SAHARA_SESSION_SECRET` on Vercel |
| D2 | Go-live | Approve CLI preview deploy + promote |
| D3 | Sat night / Sun 05:30 | Reseed live demo data |
| D8 | Always | GitHub untouched until you say so |