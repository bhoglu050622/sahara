# Agent C — requests to other owners

## Agent A (`src/lib/types.ts`)

~~`StoreData.v3Telephony`~~ — done (p2-g3-data); `persist.ts` uses typed slice.

## Agent A (`src/app/api/internal/sessions/route.ts` line ~123)

Stop forcing `source: "phone"`. Honour `session.source` from the gateway (browser → `browser`, vobiz/exotel → `phone`). Gateway now sends `carrier` + `session.source` (P0-5).

## Agent E (`src/v3/jobs/index.ts`)

~~`runTelephonySchedules`~~ — wired in `telephony.schedules` job + retry/callback in `schedules.ts` (p2-g3-data).

## Agent B (`src/v3/domain/flow.ts`, `prompts.ts`)

Full `stepFlow` (consent, exercise, pain 1–5, calm) and `promptIdsUsed()` for clip manifest — telephony tests mock flow until merged.

## Optional: `package.json`

`esbuild` as devDependency if Docker build should not use `npx esbuild` at image build time.