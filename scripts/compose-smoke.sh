#!/usr/bin/env bash
# Fresh-clone docker compose smoke — web + gateway (fake/stub), demo login, chest-pain call-sim.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
if ! command -v docker >/dev/null 2>&1; then
  echo "compose-smoke: docker not installed — skip" >&2
  exit 0
fi
if ! docker info >/dev/null 2>&1; then
  echo "compose-smoke: docker daemon not running — skip" >&2
  exit 0
fi
if ! docker compose version >/dev/null 2>&1; then
  echo "compose-smoke: docker compose plugin missing — skip" >&2
  exit 0
fi

WORKDIR="${COMPOSE_SMOKE_DIR:-}"
if [[ -z "$WORKDIR" ]]; then
  WORKDIR="$(mktemp -d /tmp/sahara-fresh-XXXXXX)"
  trap 'rm -rf "$WORKDIR"' EXIT
  echo "==> cloning into $WORKDIR"
  git clone --local "$ROOT" "$WORKDIR/repo" >/dev/null
  WORKDIR="$WORKDIR/repo"
fi

cd "$WORKDIR"
export SAHARA_ADMIN_TOKEN="${SAHARA_ADMIN_TOKEN:-compose-demo-admin-not-for-production}"
# Host ports are overridable so the smoke can run beside a dev server (SAHARA_WEB_PORT / SAHARA_GATEWAY_PORT).
BASE="${COMPOSE_SMOKE_BASE:-http://127.0.0.1:${SAHARA_WEB_PORT:-3000}}"
GW_HTTP="http://127.0.0.1:${SAHARA_GATEWAY_PORT:-8080}"
GW_WS="${COMPOSE_SMOKE_GATEWAY:-ws://127.0.0.1:${SAHARA_GATEWAY_PORT:-8080}}"

echo "==> docker compose down -v"
docker compose down -v >/dev/null 2>&1 || true

echo "==> docker compose up --build -d (STT=\${STT:-stub}; set STT=sarvam when SARVAM_API_KEY is present)"
docker compose up --build -d

wait_start=$SECONDS
while (( SECONDS - wait_start < 90 )); do
  web_ok=0
  gw_ok=0
  curl -fsS "$BASE/api/health" >/dev/null 2>&1 && web_ok=1
  curl -fsS "$GW_HTTP/health" >/dev/null 2>&1 && gw_ok=1
  if [[ "$web_ok" -eq 1 && "$gw_ok" -eq 1 ]]; then
  health_json="$(curl -fsS "$BASE/api/health")"
    if echo "$health_json" | grep -q '"gateway":"ok'; then
      break
    fi
  fi
  sleep 3
done

if (( SECONDS - wait_start >= 90 )); then
  echo "compose-smoke: health not ready within 90s" >&2
  docker compose logs --tail=80
  docker compose down -v
  exit 1
fi

echo "==> curl / and /api/health"
curl -fsS "$BASE/" >/dev/null
curl -fsS "$BASE/api/health" | tee /tmp/sahara-compose-health.json | grep -q '"status":"ok"'

COOKIE_JAR="$(mktemp)"
trap 'rm -f "$COOKIE_JAR"; docker compose down -v' EXIT

echo "==> demo family login"
curl -fsS -c "$COOKIE_JAR" -X POST "$BASE/api/auth/login" \
  -H 'Content-Type: application/json' \
  -d '{"phone":"+919800011002","otp":"123456"}' >/dev/null

before_alerts="$(curl -fsS -b "$COOKIE_JAR" "$BASE/api/alerts" | node -e "let d='';process.stdin.on('data',c=>d+=c);process.stdin.on('end',()=>console.log(JSON.parse(d).alerts?.length??0))")"

echo "==> call-sim chest-pain via gateway"
(cd "$ROOT" && npm run callsim -- --persona chest-pain --gateway "$GW_WS" --elder demo-elder-papa-ji)

sleep 2

alerts_json="$(curl -fsS -b "$COOKIE_JAR" "$BASE/api/alerts")"
sessions_json="$(curl -fsS -b "$COOKIE_JAR" "$BASE/api/sessions")"

node -e "
const alerts = JSON.parse(process.argv[1]);
const sessions = JSON.parse(process.argv[2]);
const before = Number(process.argv[3]);
const urgent = (alerts.alerts ?? []).filter((a) => a.severity === 'urgent');
if (urgent.length < 1 && (alerts.alerts?.length ?? 0) <= before) {
  console.error('compose-smoke: expected new urgent alert after chest-pain sim');
  process.exit(1);
}
const sess = sessions.sessions ?? [];
if (!sess.length) {
  console.error('compose-smoke: expected at least one session');
  process.exit(1);
}
console.log('compose-smoke: alerts', alerts.alerts?.length, 'sessions', sess.length);
" "$alerts_json" "$sessions_json" "$before_alerts"

echo "==> compose smoke passed"
docker compose down -v