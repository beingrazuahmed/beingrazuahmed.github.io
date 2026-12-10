#!/usr/bin/env bash
# Prepare generated outputs only, on an explicitly named content candidate branch.
# No network or push in this helper.
set -euo pipefail
cd "$(dirname "$0")/.."
branch="${1:-}"
expected="${2:-}"
if [[ "$branch" != content-update/* || "$branch" == content-update/ ]] || ! git check-ref-format "refs/heads/$branch" >/dev/null; then
  echo "Refusing preparation outside content-update/*" >&2
  exit 1
fi
if [[ "$(git branch --show-current)" != "$branch" || "$(git rev-parse HEAD)" != "$expected" ]]; then
  echo "Candidate branch or revision changed" >&2
  exit 1
fi
if [[ -n "$(git status --porcelain --untracked-files=no)" ]]; then
  echo "Commit canonical edits before candidate preparation; tracked tree must be clean" >&2
  exit 1
fi
outputs=(index.html publications.html dashboard-live.html network.html v2-app.network.optimized.js optimized-assets-manifest.json critical-css-manifest.json critical-home.css critical-publications.css critical-dashboard.css v2-app.home.optimized.js v2-app.publications.optimized.js v2-app.dashboard.optimized.js v2-home-data.optimized.js v2.benchmark.optimized.css v2-extra.benchmark.optimized.css v2.home.benchmark.optimized.css v2-extra.home.benchmark.optimized.css v2.publications.benchmark.optimized.css v2-extra.publications.benchmark.optimized.css v2.dashboard.benchmark.optimized.css v2-extra.dashboard.benchmark.optimized.css)
mapfile -d '' -t consumers < <(node scripts/refresh-content-versions.cjs --list)
outputs+=("${consumers[@]}")
outputs+=(documents/research-preservation-manifest-v1.json documents/research-downloads-sha256.txt)
# Prepare only the explicitly approved proceedings extracts, if the source exists.
if [[ -f "assets/academic/conferences/icps-2026/abstract-books/ICPS_2026_Abstract_Book_FULL_Verified.pdf" ]]; then
  "${ICPS_PYTHON:-python3}" scripts/build-icps-proceedings.py --write
  outputs+=("assets/academic/conferences/icps-2026/proceedings/icps-2026-paper-238-proceedings.pdf" "assets/academic/conferences/icps-2026/proceedings/icps-2026-paper-454-proceedings.pdf")
fi
bash scripts/regenerate-content-release.sh
node scripts/check-owner-citations.cjs
while IFS= read -r -d '' file; do
  allowed=false
  for output in "${outputs[@]}"; do
    if [[ "$file" == "$output" ]]; then allowed=true; break; fi
  done
  if [[ "$allowed" != true ]]; then echo "Unexpected tracked change: $file" >&2; exit 1; fi
done < <(git diff --name-only -z)
git add -- "${outputs[@]}"
git diff --cached --check
git diff --exit-code
# Independently repeat regeneration against the staged index; bytes must match.
if [[ -f "assets/academic/conferences/icps-2026/abstract-books/ICPS_2026_Abstract_Book_FULL_Verified.pdf" ]]; then
  "${ICPS_PYTHON:-python3}" scripts/build-icps-proceedings.py --write
  "${ICPS_PYTHON:-python3}" scripts/build-icps-proceedings.py --check
fi
bash scripts/regenerate-content-release.sh
node scripts/check-owner-citations.cjs
git diff --exit-code
git diff --cached --check
git diff --cached --stat
echo "PASS: candidate regeneration is reproducible; only generated outputs staged"
