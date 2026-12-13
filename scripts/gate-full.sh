#!/usr/bin/env bash
# Full gate: unit gate + compose smoke + Playwright e2e (local).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

bash scripts/gate.sh

if [[ "${SKIP_COMPOSE_SMOKE:-}" != "1" ]]; then
  echo "==> compose smoke"
  bash scripts/compose-smoke.sh
else
  echo "==> compose smoke skipped (SKIP_COMPOSE_SMOKE=1)"
fi

if [[ "${SKIP_E2E:-}" != "1" ]]; then
  if [[ ! -f .next/BUILD_ID ]]; then
    echo "==> production build (required for e2e webServer)"
    npm run build
  fi
  echo "==> playwright e2e"
  npm run e2e
else
  echo "==> e2e skipped (SKIP_E2E=1)"
fi

echo "==> gate:full passed"