# Baseline gate failures (before Agent A v3 foundation work)

Recorded: Fri 11 Dec 2026, ~03:04 IST after `npm ci` and first `npm run gate`.

## Unit tests

### `tests/sandbox.test.ts` — `demo reset restores golden stats snapshot`

**Failure:** `statsFingerprint` mismatch on rolling 7-day strip dates around the anchor `now` in the test. Calendar drift: expected pattern for 2026-12-07…2026-12-10 differs from received (completed/stopped/no_response cells shift by one day).

**Likely cause:** Golden fingerprint anchored to a fixed calendar window; running on 2026-12-11 shifts which sessions fall in the rolling window.

**Status:** Fixed during foundation work by freezing system time in the test around demo reset (`tests/sandbox.test.ts`).

## Other gate steps (same run)

- **lint:** 1 warning (`@next/next/no-img-element` in `media-asset.tsx`) — no errors.
- **typecheck:** pass.
- **Remaining gate steps:** not reached due to vitest failure (check `scripts/gate.sh` for full list).