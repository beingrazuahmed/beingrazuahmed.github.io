#!/usr/bin/env bash
# Build reports outside the checkout and compare canonical data, not volatile PDF metadata.
set -euo pipefail
out=${1:?Pass a new absolute output directory outside the checkout}
revision=${2:?Pass the exact checked-out revision}
checkout=$(git rev-parse --show-toplevel)
[[ $(git rev-parse HEAD) == "$revision" && "$out" == /* && ! -e "$out" ]]
parent=$(realpath -e -- "$(dirname -- "$out")")
[[ "$parent" != "$checkout" && "$parent" != "$checkout/"* ]]
mkdir -- "$out"
run_edition () {
  local date=$1 data_ref=$2 generator_ref=$3 publication_ref=$4 generator=$5 snapshot=$6 stem=$7
  local dst="$out/$date" src="$out/$date/source"
  local public="documents/annual-report-$date"
  for ref in "$data_ref" "$generator_ref" "$publication_ref"; do
    git merge-base --is-ancestor "$ref" "$revision"
  done
  mkdir -p -- "$src" "$dst/candidate" "$dst/previews"
  git archive "$data_ref" data.js extra-data.js coursework-data.js v2-data.js annual-report-data.js | tar -x -C "$src"
  git archive "$generator_ref" "$generator" "$snapshot" | tar -x -C "$src"
  python "$src/$generator"
  git show "$publication_ref:$public/report-data.json" > "$dst/published.json"
  python - "$dst/published.json" "$src/$public/report-data.json" "$date" <<'PY'
import json, sys
from pathlib import Path
old, new = (json.loads(Path(x).read_text(encoding="utf-8")) for x in sys.argv[1:3])
if old != new:
    raise SystemExit(f"Report data does not match the published {sys.argv[3]} edition")
print(f"PASS: report data exactly matches the published {sys.argv[3]} edition")
PY
  for file in "$stem.docx" "$stem.pdf" report-data.json manifest.json; do
    test -s "$src/$public/$file" && test ! -L "$src/$public/$file"
    cp -- "$src/$public/$file" "$dst/candidate/$file"
  done
  pdftoppm -scale-to 1000 -png "$dst/candidate/$stem.pdf" "$dst/previews/page"
  printf 'data=%s\ngenerator=%s\npublication=%s\nworkflow=%s\n' \
    "$data_ref" "$generator_ref" "$publication_ref" "$revision" > "$dst/candidate/revisions.txt"
  (cd "$dst/candidate"; sha256sum -- ./*.docx ./*.pdf ./*.json revisions.txt > SHA256SUMS; sha256sum -c SHA256SUMS)
}
nov=8c80c4a3dbdf8fe559cf728bd8a6eb97489c5c40
dec_data=25a7e2be9a6f91ceeee811f9ec68508f3e7366ea
dec_pub=3b3a4f4d297899923baa22a4b297d062e11a6060
run_edition 2026-11-30 "$nov" "$nov" "$nov" scripts/build-annual-report.py scripts/annual-report-snapshot.cjs Md_Razu_Ahmed_2026_YTD_Academic_Report
run_edition 2026-12-03 "$dec_data" "$dec_pub" "$dec_pub" scripts/build-annual-report-december.py scripts/annual-report-december-snapshot.cjs Md_Razu_Ahmed_2026_YTD_Academic_Report_2026-12-03
git diff --exit-code HEAD
