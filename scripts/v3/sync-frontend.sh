#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
DROP="${1:-$HOME/sahara-local/sahara-site-drop/site}"
if [[ ! -d "$DROP" ]]; then
  echo "Drop directory not found: $DROP" >&2
  exit 1
fi

echo "==> rsync from $DROP to $ROOT/public/"
while IFS= read -r rel; do
  if [[ -f "$ROOT/public/$rel" ]]; then
    echo "collision: public/$rel already exists (will overwrite)"
  fi
done < <(cd "$DROP" && find . -type f ! -path '*/_src/*' ! -path '*/.DS_Store' | sed 's|^\./||')

rsync -a \
  --exclude '_src/' \
  --exclude 'clips/' \
  --exclude 'audio/' \
  --exclude 'media/' \
  --exclude 'fonts/' \
  "$DROP/" "$ROOT/public/"

echo "==> sync complete"