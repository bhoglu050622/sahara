# Agent B log — Call brain

## 2026-12-11 ~03:27–03:36 IST

- Replaced stubs: `src/v3/domain/{prompts,safety,plan,flow}.ts`.
- `prompts.ts`: `v3.*` clip ids aligned with `public/calls/calls.js`; `renderPrompt`, `promptIdsUsed`, `exercisePromptId`.
- `safety.ts`: `classifySpeech` wraps lexicon detect + plain रुको/ਰੁਕੋ stop.
- `plan.ts`: `resolvePlan` (context, adaptive, screening, program vs general), `applyPain`, `memoryDigitsForPlan`; no `Date.now`.
- `flow.ts`: pure `startFlow` / `stepFlow`, keypad 9 + calm check, red flag, pain 1–5, exercises, medicine, memory, `moodFrom`.
- Tests: `tests/v3/domain/**` — **60** tests (property invariants A/B, plan tables, snapshots hi/pa).

### Domain tests

```
Test Files  7 passed (7)
Tests  60 passed (60)
```

### `npm run build`

```
(build completed successfully — Next.js production build)
```

### `npm run gate` (full repo)

Typecheck passed. Vitest: **555 passed**, **8 failed** (pre-existing / env drift, not under `tests/v3/domain`):

- `tests/sandbox.test.ts` (3)
- `tests/account-hydration.test.ts` (2)
- `tests/demo-seed-stats.test.ts` (1)
- `tests/event-labels.test.ts` (1)
- `tests/shared-store.test.ts` (1)

Full log: `/Users/amanbhogal/sahara-local/v3-logs/b-call-brain-gate.txt`

### Open

- Gate not fully green on this worktree until A/env fixes above; all B-owned tests pass.
- See `docs/v3/requests/b-call-brain.md` for contract follow-ups.