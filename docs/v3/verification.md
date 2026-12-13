# Sahara v3 verification (plan §15)

Stub mode, no `.env.local`, no real calls or WhatsApp sends.

## Quick commands

```bash
npm ci
npm run gate
npm run build
PORT=3105 npm run start -- -p 3105   # or E2E_PORT=3105
npx playwright test e2e/v3
npx tsx scripts/v3/critical-path.mts --base http://127.0.0.1:3105
```

## Checklist

| # | Item | How | Expected |
|---|---|---|---|
| 1 | Static site i18n/theme | Open `/`, toggle EN/हिं and day/night | No layout break; fonts from `/fonts/` |
| 2 | Setup → dashboard | Playwright `e2e/v3/setup-to-dashboard.spec.ts` | `Sahara.elderId` set; dashboard loads |
| 3 | Live ring → session | `/app/live.html?stage=1`, Call Papa ji | Simulator + feed visible |
| 4 | Press 9 → calm | `e2e/v3/critical-path-stop-calm.spec.ts` | Stop line <1s; advance 30s; calm ok WA |
| 5 | Red flag | `e2e/v3/red-flag.spec.ts` | Alert + 108 copy |
| 6 | Physio pain 4/5 | `e2e/v3/physio-pain.spec.ts` | Skip/slow vs cancel messaging |
| 7 | Ask Sahara | `e2e/v3/ask-sahara.spec.ts` | API answer + disclaimer |
| 7b | Wispr dictation | `e2e/v3/dictate.spec.ts` | Stub hint; mocked wispr fills field |
| 7c | Weekly summary audio | `e2e/v3/weekly-summary.spec.ts` | Stats + text from API; voice label |
| 8 | Static file mode | `e2e/v3/static-mode.spec.ts` | No errors; localStorage ask works |
| 9 | No external fonts | `e2e/v3/no-external-fonts.spec.ts` | No google fonts hosts |
| 10 | hi + night | `e2e/v3/lang-hi-night.spec.ts` | `lang=hi`, `data-theme=night` |
| 11 | HTTP smoke | `scripts/v3/critical-path.mts` | PASS table (some rows FAIL until telephony routes wired) |
| 12 | Gate | `npm run gate` | `GATE_EXIT:0` |

## Mobile

Playwright mobile: setup/dashboard specs use 390×844 where tagged `@mobile`.