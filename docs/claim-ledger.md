# Claim ledger · deck vs code

For Aman before the finale pitch. Each row maps a sentence you might say on stage to evidence in this repo. If a path is wrong, `tests/claim-ledger.test.ts` fails.

## Say / don't say (summary)

| Claim | OK? | Evidence |
|---|---|---|
| Daily strength-and-balance routine for 60+, guided by voice, in Hindi, English, and Punjabi (if gated) | Yes, with Live/Beta honesty | `src/lib/conversation/engine.ts`, `src/lib/conversation/exercises.ts`, `src/app/safety/page.tsx` |
| One live test call on a real phone today | Only after Fri GO/NO-GO | `docs/real-call-runbook.md`, `src/lib/demo-rung.ts`, `tests/demo-rung.test.ts` |
| Otherwise: call in the browser or replay today | Yes | `src/components/sandbox-banner.tsx`, `src/lib/i18n/messages/en-IN.json` (`honest.callToday`) |
| Safety engine across 14 language modes (text-tested) | Yes | `public/safety-eval.json`, `tests/safety.test.ts`, `scripts/redflag-report.mts` |
| Published recall / false-stop on N utterances | Yes — use numbers from JSON only | `public/safety-eval.json`, `src/app/safety/page.tsx`, `tests/safety-page.test.ts` |
| Stops session on red flags; family alert with ack ladder | Yes (sandbox on stage) | `src/lib/server/escalation.ts`, `src/components/call/safety-stop.tsx`, `tests/telecom-steps.test.ts` |
| Sahara hears words only; never dials 112 for the elder | Yes | `src/app/safety/page.tsx`, `docs/plan/PLAN.md` §5.4 |
| Prevents falls / clinically validated / DPDP-compliant | **No** | `docs/claim-ledger.md` (this table) |
| All regional languages live on every phone | **No** | `src/app/safety/page.tsx` (`safety.liveBetaList`) |
| User counts, revenue, or partners | **No — say none yet** | — |
| Runs on free tiers for the finale | Yes | `docs/plan/PLAN.md` §0.4, §3.6 |

## Don't say (grep guard)

`scripts/check-banned-phrases.mts` blocks present-tense telephony marketing and clinical claims under `src/`. Do not add: rings, phones your, in production, real-time, ai-powered, diagnosis/treatment/therapy/patient wording.

## Deck sentence → file map

| Topic | Where it lives |
|---|---|
| Red-flag taxonomy Tier 1 / Tier 2 | `docs/plan/PLAN.md` §5.1, `src/lib/conversation/safety/detect.ts` |
| STOP three ways (9, spotter, classifier) | `docs/plan/PLAN.md` §5.3, `services/voice-gateway/src/stop-spotter.ts`, `tests/safety.test.ts` |
| Escalation ladder timings | `src/lib/server/escalation.ts`, `tests/` (fake-clock ack tests when present) |
| Consent ledger | `src/lib/conversation/engine.ts` (`consent_ledger`), `src/lib/types.ts` (`Consent`) |
| OTP / session security | `src/lib/auth/otp.ts`, `tests/auth-otp.test.ts` |
| API authz | `tests/authz.test.ts`, `src/lib/server/with-auth.ts` |
| Judge demo + safety probe | `src/app/demo/page.tsx`, `src/lib/demo/safety-probe.ts`, `tests/judge-mode.test.ts` |
| Published eval table on `/safety` | `src/app/safety/page.tsx`, `src/components/safety/safety-trust-page.tsx` |

## Numbers to read from the repo (not memory)

- Eval set size, per-locale recall, false-stop, misses: `public/safety-eval.json` (regenerate with `npx tsx scripts/redflag-report.mts`).
- On stage, open `/safety` and quote exactly what the table shows.