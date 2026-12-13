#!/usr/bin/env bash
# Sahara quality gate — lint, typecheck, unit tests, optional safety/authz checks.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

echo "==> lint"
npm run lint

echo "==> typecheck"
npm run typecheck

echo "==> unit tests"
npm run test

if [[ -f scripts/redflag-report.mts ]]; then
  echo "==> safety eval (redflag-report)"
  npx tsx scripts/redflag-report.mts --check
fi

if [[ -f scripts/safety-probe-report.mts ]]; then
  echo "==> safety probe (independent dev set)"
  npx tsx scripts/safety-probe-report.mts --check
fi

if [[ -f tests/authz.test.ts ]]; then
  echo "==> authz contract (included in vitest above)"
fi

if [[ -f scripts/check-env-example.mts ]]; then
  echo "==> .env.example parity"
  npx tsx scripts/check-env-example.mts
fi

if [[ -f scripts/check-content.mts ]]; then
  echo "==> content packs"
  npx tsx scripts/check-content.mts
fi

if [[ -f scripts/check-i18n.mts ]]; then
  echo "==> i18n catalogs"
  npx tsx scripts/check-i18n.mts
fi

if [[ -f scripts/check-banned-phrases.mts ]]; then
  echo "==> banned-phrase grep (DESIGN-PLAN §8.5)"
  npx tsx scripts/check-banned-phrases.mts
fi

echo "==> gate passed"