# Sahara test log

Manual and automated run results. Agents append after `npm run gate`, compose smoke, or live-provider runs.

## Baseline (WP-00 · Thu 10 Dec 2026)

| Check | Result | Notes |
|-------|--------|-------|
| Unit tests | **190 passed** / **20 files** | Was 187 / 19 before `tests/env.test.ts` |
| `npm run lint` | green | |
| `npm run typecheck` | green | |
| `npm run build` | green | Next.js 16.4.6 |
| `npm run gate` | green | lint + typecheck + vitest + `.env.example` parity |
| `git push` | blocked | pre-push hook: "push disabled until Aman says otherwise" |
| Remote | `upstream-readonly` | fetch OK, push URL `no_push` |

### Acceptance smoke

```bash
node -e "import('./src/lib/env.ts').then(m => console.log(m.parseSaharaEnv({}).mode))"
# → demo
```
## STT bake-off (WP-14 · 2026-12-09 · offline-fixture)

| Locale | Correct | Total | Accuracy | G6 ≥90% |
|--------|---------|-------|----------|---------|
| hi | 19 | 20 | 95% | pass |
| hi-Latn | 19 | 20 | 95% | pass |
| en-IN | 15 | 20 | 75% | fail |
| pa | 18 | 20 | 90% | pass |

## L0 Vobiz · WP-15 · Thu 10 Dec 2026 (automated + GO/NO-GO)

| Check | Result | Notes |
|-------|--------|-------|
| Unit tests | see `npm run gate` | `tests/vobiz-{carrier,place-call,webhook}.test.ts` — no live HTTP |
| Non-allow-listed → refused | **pass** | `placeVobizOutboundCall` + `POST /api/calls` (live + vobiz) |
| Elder hang-up → session posted | **pass** | existing gateway runner test + `finishCall` posts session |
| 3 real calls with metrics | **blocked** | **needs key** `VOBIZ_*` + public tunnel; not run in agent sandbox |
| Fri 18:00 GO/NO-GO | **NO-GO (pending)** | Keys/tunnel not verified here; criteria in `docs/plan/PLAN.md` C1a |

Recorded reasons: Vobiz credentials absent in agent run; `GATEWAY_PUBLIC_WSS_URL` not exercised against carrier; manual ring tests belong to Aman on allow-listed phones only.

## WP-20 · Compose + e2e + preflight · Thu 10 Dec 2026 ~03:05 IST

| Check | Result | Notes |
|-------|--------|-------|
| `npm run gate` | **green** | 344 vitest + redflag + i18n + banned phrases |
| `npm run build` | **green** | Next.js 16.4.6 |
| `npm run e2e` | **26 passed** | chromium; screenshots under `e2e-artifacts/i18n-screenshots/` (gitignored) |
| `npm run preflight -- --target=local` | **green** | Prints L2 + warnings for Vobiz/WSS/WhatsApp |
| `npm run preflight -- --target=live` | **RED** | Expected without live secrets |
| `scripts/compose-smoke.sh` | **skipped** | Colima/docker daemon not running in agent run; script green-skips when daemon absent |

## WP-22 · Go-live local readiness · Thu 10 Dec 2026 ~12:39 IST

| Check | Result | Notes |
|-------|--------|-------|
| `npm run go-live-check` | **green** | Prod `next start` on :44320; forged cookie 401; OTP 429; live+default secret refused; telephony/WhatsApp mock (**needs key** Vobiz, Azure, Meta, Exotel) |
| `npm run gate` + `npm run build` | **green** | 376 vitest |
| Deploy / preflight `--target=live` | **not run** | Aman GO not given — steps in `docs/GO-LIVE.md` |

