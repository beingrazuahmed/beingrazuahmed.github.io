#!/usr/bin/env python3
"""Verify tracked evidence and release assets without contacting external services."""
import csv
import hashlib
import json
from pathlib import Path, PurePosixPath
import re

root = Path(__file__).resolve().parents[1]
registro = "documents/research-file-provenance-2026-12-03.json"
r = json.loads((root / registro).read_text(encoding="utf-8"))
assert r["schema"] == 1
assert registro in (root / "copyright.html").read_text(encoding="utf-8")
by_name = {}
coverage = set()
for row in r["files"]:
    path = PurePosixPath(row["path"])
    assert not path.is_absolute() and ".." not in path.parts and path not in coverage
    coverage.add(path)
    data = (root / path).read_bytes()
    assert len(data) == row["bytes"] and hashlib.sha256(data).hexdigest() == row["sha256"], path
    by_name[path.name] = row
    assert row["rights_status"] and row["comparison"], path

expected = set()
for group, prefix, n in [
    ("cafeteria_article_figures", "assets/academic/projects/pust-food-dataset", 7),
    ("dengue_article_figures", "assets/academic/projects/dengue-bmc", 21),
]:
    local = {(p.relative_to(root)).as_posix() for p in (root / prefix).glob("*.webp")}
    assert len(local) == n
    assert local == {x["path"] for x in r["files"] if x["group"] == group}
    expected.update(PurePosixPath(p) for p in local)
expected.update(PurePosixPath(p) for p in ("scientific-figures/dengue-wmape.csv", "scientific-figures/dengue-wmape.svg"))
assert coverage == expected

pmc = [x for x in r["files"] if x["group"] == "cafeteria_article_figures"]
for row in pmc:
    assert row["local_dimensions"] == row["source_dimensions"]
    assert row["mean_absolute_rgb_difference_at_256px"] < 1.0
    assert row["sha256"] != row["source_asset_sha256"]
    assert re.fullmatch(r"[a-f0-9]{64}", row["source_asset_sha256"])
    assert f"/PMC13629197.1/gr{row['source_figure']}.webp?" in row["source_asset_url"]

maps = {x["published_counterpart"] for x in r["files"] if x["rights_status"].startswith("Cartographic")}
assert maps == {"4a", "4b", "4c", "4d", "11a"}
matches = {x["published_counterpart"] for x in r["files"] if x["group"] == "dengue_article_figures"}
assert len(matches) == 21
assert r["sources"]["dengue_code_deposit"]["rights_term"] == "MIT"
assert r["sources"]["cafeteria_dataset_v2"]["dataset_files_mirrored"] is False

project = (root / "dengue-bmc-project.js").read_text(encoding="utf-8")
html = json.loads(re.search(r'const caseStudy = (".*?");\n', project)[1])
for file, number in [("fig02-weekly-aggregation.webp", "03"), ("fig03-weather-lag-diagnostics.webp", "02")]:
    row = by_name[file]
    assert row["published_counterpart"] == str(int(number))
    block = re.search(r'<figure class="dng-card" data-figure="'+number+r'"[^>]*>.*?</figure>', html, re.S).group()
    assert file in block and f"FIGURE {number}" in block and f'Open Figure {number}.' in block
    assert f'alt="Figure {number}.' in block
assert html.index('data-figure="02" data-archive-figure="03"') < html.index('data-figure="03" data-archive-figure="02"')

with (root / "scientific-figures/dengue-wmape.csv").open(encoding="utf-8") as file:
    rows = list(csv.DictReader(file))
assert [x["wmape_percent"] for x in rows] == ["12.10", "14.85", "15.65", "18.67"]
assert all(x["evaluation_year"] == "2025" and x["scope"] == "national" for x in rows)
assert all(x["doi"] == "10.1186/s12889-026-30204-3" for x in rows)
assert "Table 4" in (root / "scientific-figures/index.html").read_text(encoding="utf-8")

print("PASS: 30 exact release assets, 7 source comparisons, 21 publisher figure matches, two corrected captions, five map flags, and Table 4 values.")
