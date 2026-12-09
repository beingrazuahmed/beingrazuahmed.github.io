#!/usr/bin/env bash
# Regenerate content-dependent release outputs in the current checkout only.
# Requires pinned Node dependencies and Chromium installed as documented.
set -euo pipefail
cd "$(dirname "$0")/.."
port="${PORTFOLIO_REGEN_PORT:-8766}"
if ! [[ "$port" =~ ^[0-9]+$ ]] || (( port < 1024 || port > 65535 )); then
  echo "Invalid PORTFOLIO_REGEN_PORT" >&2
  exit 1
fi
export PORTFOLIO_RENDERER_CANDIDATE=1
node scripts/refresh-content-versions.cjs
node scripts/prepare-renderer-release.cjs
node scripts/check-optimized-assets.cjs --required
log="$(mktemp)"
python3 -m http.server "$port" --bind 127.0.0.1 > "$log" 2>&1 &
server=$!
trap 'kill "$server" 2>/dev/null || true; wait "$server" 2>/dev/null || true; rm -f "$log"' EXIT
curl --retry 10 --retry-connrefused -fsS "http://127.0.0.1:$port/" >/dev/null
kill -0 "$server"
PORTFOLIO_TEST_ORIGIN="http://127.0.0.1:$port/" node scripts/extract-critical-css.cjs
node scripts/check-critical-css.cjs --required
node scripts/check-optimized-assets.cjs --required
node scripts/portfolio.mjs check
node scripts/portfolio-integrity.cjs
# Refresh preservation lineage only after canonical renderer and HTML updates.
node scripts/phase19-6-preservation.cjs --write
node scripts/phase19-6-preservation.cjs --check
