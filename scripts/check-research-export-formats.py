"""Read the public export using the standard CSV and JSON decoders."""
import csv
import json
import re
from pathlib import Path
import sys

root = Path(__file__).resolve().parents[1] / "documents"
with (root / "research-catalogue.csv").open(encoding="utf-8", newline="") as stream:
    rows = list(csv.DictReader(stream, strict=True))
assert len(rows) == 5 and len({r["id"] for r in rows}) == 5
assert all(len(row) == 13 and None not in row and None not in row.values() for row in rows)
assert all(r["use"] == "reference_metadata" for r in rows)
ids = {r["id"]: r for r in rows}
csl = json.loads((root / "research-citations.csl.json").read_text(encoding="utf-8"))
assert len(csl) == 4
assert {r["DOI"] for r in csl} == {r["doi"] for r in rows if r["doi"]}
kinds = {"article-journal": "publisher-article", "dataset": "dataset-record", "software": "software-record"}
for row in csl:
    catalogue = ids[row["id"]]
    assert catalogue["type"] == kinds[row["type"]]
    assert row["DOI"] == catalogue["doi"] and row["URL"] == catalogue["source_url"]
    assert catalogue["title"] == row["title"]
    assert row.get("version", "") == catalogue["version"]
    if row["type"] == "software":
        assert "author" not in row
    else:
        assert all(x["literal"] for x in row["author"])

bib = (root / "research-citations.bib").read_text(encoding="utf-8")
entries = re.split(r"\n(?=@(?:article|misc)\{)", bib)
assert len(entries) == 4
expected = {row["id"].replace(":", "-", 1): row for row in csl}
for entry in entries:
    t, key = re.search(r"^@(article|misc)\{([^,]+),", entry).groups()
    row = expected.pop(key)
    assert t == ("article" if row["type"] == "article-journal" else "misc")
    assert f'doi = {{{row["DOI"]}}}' in entry
    if row.get("version"):
        assert f'note = {{Version {row["version"]}}}' in entry
    assert ("author = " in entry) == bool(row.get("author"))
assert not expected
if len(sys.argv) == 2:
    import jsonschema
    schema = json.loads(Path(sys.argv[1]).read_text())
    jsonschema.validate(csl, schema)
    print("PASS: official CSL-JSON schema")
elif len(sys.argv) != 1:
    raise SystemExit("optional argument: path to reviewed CSL-JSON schema")
print("PASS: CSV parses; citation types, keys, identifiers and versions agree across exports.")
