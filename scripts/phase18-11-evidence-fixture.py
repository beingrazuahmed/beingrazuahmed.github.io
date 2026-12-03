#!/usr/bin/env python3
"""Offline reranking and evidence assembly for invented candidates only."""
import argparse
from copy import deepcopy
from hashlib import sha256
import json
from pathlib import Path
import runpy

ROOT = Path(__file__).resolve().parents[1]
BASELINE = ROOT / "quality-artifacts/phase18-10-hybrid-fixture.json"
REPORT = ROOT / "quality-artifacts/phase18-11-evidence-fixture.json"
MAX_BYTES = 700
MAX_SECTIONS = 2
SOURCES = {
    "fixture-catalogue": {"allow": True, "priority": 3, "origin": "fixture-registrar"},
    "fixture-observer": {"allow": True, "priority": 2, "origin": "fixture-field-notes"},
    "fixture-mirror": {"allow": True, "priority": 1, "origin": "fixture-registrar"},
    "fixture-unreviewed": {"allow": False, "priority": 0, "origin": "fixture-unreviewed"},
}


def row(ident, record, facet, revision, source, value, text):
    return {"id": ident, "record": f"fictional:{record}", "facet": facet, "revision": revision,
            "source": source, "value": value, "text": text}


FIXTURES = (
    row("sky-location", "observatory", "entrance", 2, "fixture-catalogue", "east gate",
        "The observatory entrance is at the east gate."),
    row("sky-booking", "observatory", "entry-policy", 2, "fixture-catalogue", "reservation",
        "The current observatory entry policy requires a reservation."),
    row("sky-booking-old", "observatory", "entry-policy", 1, "fixture-catalogue", "walk-in",
        "The earlier observatory entry policy permits walk-ins."),
    row("sky-booking-field", "observatory", "entry-policy", 2, "fixture-observer", "reservation",
        "A field note confirms that entry requires an advance reservation."),
    row("archive-general", "archive", "conservation-method", 1, "fixture-catalogue", "scanning",
        "The archive conservation plan calls for scanning."),
    row("archive-hours", "archive", "opening-time", 1, "fixture-catalogue", "09:00",
        "The archive schedule opens the reading room at 09:00."),
    row("archive-hours-mirror", "archive", "opening-time", 1, "fixture-mirror", "09:00",
        "This mirror repeats the catalogue's 09:00 opening time."),
    row("archive-hours-field", "archive", "opening-time", 1, "fixture-observer", "09:00",
        "The field log confirms that the archive opens at 09:00."),
    row("access-ramp", "access", "entrance", 3, "fixture-catalogue", "north ramp",
        "The gallery's step-free entrance uses the north ramp."),
    row("access-ramp-note", "access", "entrance", 3, "fixture-observer", "south ramp",
        "The field notes describe the south ramp as the step-free entry."),
    row("access-unreviewed", "access", "entrance", 3, "fixture-unreviewed", "west ramp",
        "An unchecked draft mentions a west ramp."),
    row("lights-unit-long", "lighting", "energy-unit", 1, "fixture-catalogue", "kilowatt-hour",
        "The audit uses kilowatt-hours. " + "Synthetic appendix padding. " * 45),
    row("lights-unit-short", "lighting", "energy-unit", 1, "fixture-observer", "kilowatt-hour",
        "The field note records consumption in kilowatt-hours."),
    row("cycle-partner", "cycles", "service-site", 1, "fixture-observer", "wheel shed",
        "The field note lists the wheel shed as the service site."),
    row("cycle-site", "cycles", "service-site", 1, "fixture-catalogue", "wheel shed",
        "The catalogue lists the wheel shed as the service site."),
    row("harbor-unit", "harbor", "gauge-unit", 2, "fixture-catalogue", "centimetres",
        "The gauge data are reported in centimetres."),
)
CURRENT = {"fictional:observatory":2, "fictional:archive":1, "fictional:access":3,
           "fictional:lighting":1, "fictional:cycles":1, "fictional:harbor":2}
# Inputs model ranked candidate lists, not an oracle that already has the answer.
# Expected decisions are separately recorded for checks below.
CASES = (
    ("current-entry", "observatory", "entry-policy", "latest",
     ("sky-booking-old", "sky-location", "sky-booking-field", "sky-booking"),
     "ready", ("sky-booking", "sky-booking-field")),
    ("past-entry", "observatory", "entry-policy", 1,
     ("sky-booking", "sky-booking-old"), "ready", ("sky-booking-old",)),
    ("archive-opening", "archive", "opening-time", "latest",
     ("archive-general", "archive-hours-mirror", "archive-hours", "archive-hours", "archive-hours-field"),
     "ready", ("archive-hours", "archive-hours-field")),
    ("cycle-source-order", "cycles", "service-site", "latest",
     ("cycle-partner", "cycle-site"), "ready", ("cycle-site", "cycle-partner")),
    ("budget-alternative", "lighting", "energy-unit", "latest",
     ("lights-unit-long", "lights-unit-short"), "ready", ("lights-unit-short",)),
    ("literal-unit", "harbor", "gauge-unit", "latest",
     ("harbor-unit", "archive-general"), "ready", ("harbor-unit",)),
    ("wrong-facet", "archive", "opening-time", "latest",
     ("archive-general", "sky-location"), "no-evidence", ()),
    ("exact-conflict", "access", "entrance", "latest",
     ("access-ramp", "access-ramp-note", "access-unreviewed"), "conflict", ()),
    ("unchecked-source", "access", "entrance", "latest",
     ("access-unreviewed",), "no-evidence", ()),
    ("byte-budget", "lighting", "energy-unit", "latest",
     ("lights-unit-long",), "over-budget", ()),
    ("absent-revision", "harbor", "gauge-unit", 1,
     ("harbor-unit",), "no-evidence", ()),
)


def compact(value):
    return json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode("utf-8")


def digest(value):
    return sha256(compact(value)).hexdigest()


def assemble(need, candidates, registry, source_rules, upstream):
    if (type(upstream) is not dict or set(upstream) != {"decision", "selected"} or
            not isinstance(upstream["decision"], str) or upstream["decision"] not in {"fused-match", "exact-identifier"}):
        return "retrieval-abstained", [], b"", {"upstream": len(candidates)}
    if (type(need) is not dict or set(need) != {"record", "facet", "revision"} or
            not isinstance(need["record"], str) or need["record"] not in CURRENT or not isinstance(need["facet"], str) or
            not (need["revision"] == "latest" or type(need["revision"]) is int and need["revision"] > 0)):
        return "invalid-request", [], b"", {}
    if upstream["selected"] != need["record"]:
        return "retrieval-record-mismatch", [], b"", {"upstream": len(candidates)}
    revision = CURRENT[need["record"]] if need["revision"] == "latest" else need["revision"]
    eligible, seen, excluded = [], set(), {}

    def reject(reason):
        excluded[reason] = excluded.get(reason, 0) + 1

    for position, candidate in enumerate(candidates):
        if not isinstance(candidate, dict) or not isinstance(candidate.get("id"), str):
            reject("unrecognized")
            continue
        ident = candidate["id"]
        if ident not in registry or digest(candidate) != registry[ident]:
            reject("integrity")
            continue
        if ident in seen:
            reject("duplicate")
            continue
        seen.add(ident)
        source = source_rules.get(candidate["source"])
        if not source or not source["allow"]:
            reject("unapproved-source")
            continue
        if candidate["record"] != need["record"] or candidate["facet"] != need["facet"]:
            reject("scope")
            continue
        if candidate["revision"] != revision:
            reject("revision")
            continue
        eligible.append((candidate, source, position))

    if len({candidate["value"] for candidate, _, _ in eligible}) > 1:
        return "conflict", [], b"", excluded
    if not eligible:
        return "no-evidence", [], b"", excluded

    eligible.sort(key=lambda item: (-item[1]["priority"], item[2], item[0]["id"]))
    sections, origins, encoded = [], set(), b""
    for candidate, source, _ in eligible:
        if source["origin"] in origins:
            reject("same-origin")
            continue
        if len(sections) >= MAX_SECTIONS:
            reject("section-cap")
            continue
        item = {"id": candidate["id"], "record": candidate["record"],
                "facet": candidate["facet"], "revision": candidate["revision"],
                "source": candidate["source"], "sha256": registry[candidate["id"]],
                "text": candidate["text"]}
        proposed = compact({"schemaVersion":1, "sections":[*sections, item]})
        if len(proposed) > MAX_BYTES:
            reject("byte-budget")
            continue
        sections.append(item)
        origins.add(source["origin"])
        encoded = proposed
    return ("ready" if sections else "over-budget"), sections, encoded, excluded


def build_report():
    fixture = {row["id"]: row for row in FIXTURES}
    assert len(fixture) == len(FIXTURES)
    refs = {key: digest(value) for key,value in fixture.items()}
    base = runpy.run_path(str(ROOT / "scripts/phase18-10-hybrid-fixture.py"))
    committed = BASELINE.read_bytes()
    regenerated = json.loads(compact(base["build_report"]()))
    if regenerated != json.loads(committed) or regenerated["scope"] != "synthetic-offline-only":
        raise ValueError("Hybrid baseline drift")
    inherited = [item for item in regenerated["cases"] if item["selected"] is None]
    for item in inherited:
        state, sections, encoded, _ = assemble(
            {"record":"fictional:harbor", "facet":"gauge-unit", "revision":"latest"},
            [fixture["harbor-unit"]], refs, SOURCES, {k:item[k] for k in ("decision","selected")})
        assert state == "retrieval-abstained" and not sections and not encoded

    rows = []
    for case_id, name, facet, revision, candidates, expected_state, expected_ids in CASES:
        need = {"record":f"fictional:{name}", "facet":facet, "revision":revision}
        state, sections, encoded, excluded = assemble(
            need, [fixture[key] for key in candidates], refs, SOURCES,
            {"decision":"fused-match","selected":need["record"]})
        ids = tuple(item["id"] for item in sections)
        assert state == expected_state and ids == expected_ids, (case_id, state, ids)
        assert len(encoded) <= MAX_BYTES and len(sections) <= MAX_SECTIONS
        if sections:
            assert json.loads(encoded)["sections"] == sections
        rows.append({"id":case_id, "initialTop":candidates[0], "expectedAnchor":expected_ids[0] if expected_ids else None,
                     "status":state, "contextBytes":len(encoded), "exclusions":excluded,
                     "contextSha256":sha256(encoded).hexdigest() if encoded else None,
                     "sections":[{k: row[k] for k in ("id","record","facet","revision","source","sha256")} for row in sections]})

    need = {"record":"fictional:harbor", "facet":"gauge-unit", "revision":"latest"}
    tampered = deepcopy(fixture["harbor-unit"])
    tampered["text"] = "Synthetic changed bytes."
    matched = {"decision":"exact-identifier","selected":need["record"]}
    assert assemble(need, [tampered], refs, SOURCES, matched)[0] == "no-evidence"
    assert assemble({**need,"revision":True}, [fixture["harbor-unit"]], refs, SOURCES, matched)[0] == "invalid-request"
    assert assemble({**need,"record":[]}, [fixture["harbor-unit"]], refs, SOURCES, matched)[0] == "invalid-request"
    assert assemble(need, [fixture["harbor-unit"]], refs, SOURCES,
                    {**matched,"selected":"fictional:archive"})[0] == "retrieval-record-mismatch"
    assert next(r for r in rows if r["id"] == "archive-opening")["exclusions"] == {"scope":1,"duplicate":1,"same-origin":1}
    ready=[r for r in rows if r["status"]=="ready"]
    return {"schemaVersion":1,"scope":"synthetic-offline-only",
            "hybridReportSha256":sha256(committed).hexdigest(),
            "evidenceFixtureSha256":digest([SOURCES,CURRENT,FIXTURES,CASES]),
            "budget":{"utf8Bytes":MAX_BYTES,"sections":MAX_SECTIONS},
            "metrics":{"challengeCases":len(rows),"answerable":len(ready),
                       "initialCorrectAnchor":sum(r["initialTop"]==r["expectedAnchor"] for r in ready),
                       "rerankedCorrectAnchor":sum(r["sections"][0]["id"]==r["expectedAnchor"] for r in ready),
                       "challengeAbstentions":len(rows)-len(ready),"inheritedAbstentionsPreserved":len(inherited)},
            "cases":rows}


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    mode=parser.add_mutually_exclusive_group()
    mode.add_argument("--check", action="store_true", help="Verify the committed fixture report (default)")
    mode.add_argument("--write", action="store_true", help="Regenerate the fixed synthetic report")
    args=parser.parse_args()
    result=build_report()
    assert result==build_report()
    encoded=(json.dumps(result,sort_keys=True,indent=2)+"\n").encode("utf-8")
    if args.write:
        REPORT.write_bytes(encoded)
    elif REPORT.read_bytes()!=encoded:
        raise ValueError("Evidence fixture report drift")
    print(json.dumps(result["metrics"],sort_keys=True))
    print("PASS: synthetic evidence assembly; no real source, model invocation, or live pipeline")


if __name__ == "__main__":
    main()
