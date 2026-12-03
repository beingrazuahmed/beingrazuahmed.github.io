#!/usr/bin/env python3
"""Offline source-review age audit and deny-by-default sync preflight."""
import argparse
from datetime import date, timedelta
import json
from pathlib import Path
import re
import runpy

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/"quality-artifacts/phase18-19-source-freshness.json"
REVIEW_INTERVAL_DAYS=30
HASH=re.compile(r"[a-f0-9]{64}")
FIXTURE_FIELDS={"source","url","use","operation","citationDigest","provenanceDigest"}

def date_from(value):
    if type(value) is not str or not re.fullmatch(r"\d{4}-\d{2}-\d{2}",value):
        return None
    try:
        return date.fromisoformat(value)
    except ValueError:
        return None

def reviewed_state(reviewed_on,as_of):
    review,check=date_from(reviewed_on),date_from(as_of)
    if review is None or check is None or review>check:
        return {"decision":"uncertain-review-date","reviewAgeDays":None}
    age=(check-review).days
    return {"decision":"review-due" if age>=REVIEW_INTERVAL_DAYS else "within-review-window",
            "reviewAgeDays":age}

def checks_before_update(candidate, index, admitted, saved, as_of, source_policy, withdrawn=frozenset()):
    # No use of candidate URLs beyond exact policy comparison; no network adapter exists.
    if type(candidate) is not dict or set(candidate)!=FIXTURE_FIELDS or any(
            type(v) is not str or not v or len(v)>512 or v.strip()!=v for v in candidate.values()):
        return "invalid"
    if candidate["operation"]!="inspect-local-reference":
        return "operation-denied"
    if not all(HASH.fullmatch(candidate[k]) for k in ("citationDigest","provenanceDigest")):
        return "invalid"
    source=candidate["source"]
    if source in withdrawn:
        return "source-withdrawn"
    permission={k:candidate[k] for k in ("source","url","use")}
    if not source_policy.decide(index,permission) or source not in admitted:
        return "source-or-use-denied"
    if source not in saved:
        return "missing-baseline"
    stored=saved[source]
    expected={k:stored[k] for k in ("citationDigest","provenanceDigest")}
    if any(candidate[k]!=expected[k] for k in expected):
        return "changed-review-required"
    return reviewed_state(admitted[source]["lineage"]["policyReviewedOn"],as_of)["decision"]

def build():
    upstream=runpy.run_path(str(ROOT/"scripts/phase18-8-metadata-intake.py"))
    policy,catalogue,input_hashes=upstream["read_inputs"]()
    index,admitted=upstream["approved_records"](policy,catalogue)
    rebuilt=upstream["manifest"](index,admitted,input_hashes)
    checked=json.loads((ROOT/"documents/data-hub-intake-v1.json").read_bytes())
    if rebuilt!=checked or not all(flag is False for flag in policy["active_capabilities"].values()):
        raise ValueError("Approved manifest or local-only policy drift")
    fixture_day=policy["policy_date"]
    check_day=date_from(fixture_day)
    if check_day is None:
        raise ValueError("Invalid policy date")
    saved={}
    for row in checked["records"]:
        chunks={c["section"]:c["sha256"] for c in row["chunks"]}
        if set(chunks)!={"citation","provenance"} or row["lineage"]["sourceId"] in saved:
            raise ValueError("Incomplete or duplicate baseline evidence")
        saved[row["lineage"]["sourceId"]]={"citationDigest":chunks["citation"],"provenanceDigest":chunks["provenance"]}
    cases=[]
    def record(name,actual,expected):
        if actual!=expected:
            raise ValueError((name,actual,expected))
        cases.append({"id":name,"decision":actual})
    owners=upstream["source_policy"]
    def check(name,want,candidate,as_of=fixture_day,baseline=saved,withdrawn=frozenset()):
        record(name,checks_before_update(candidate,index,admitted,baseline,as_of,owners,withdrawn),want)
    for name,r in sorted(admitted.items()):
        candidate={"source":name,"url":r["lineage"]["sourceUrl"],"use":"reference_metadata",
                   "operation":"inspect-local-reference",**saved[name]}
        check(name+":local-no-drift","within-review-window",candidate)
        check(name+":day-before-due","within-review-window",candidate,
              (check_day+timedelta(days=REVIEW_INTERVAL_DAYS-1)).isoformat())
        check(name+":due","review-due",candidate,(check_day+timedelta(days=REVIEW_INTERVAL_DAYS)).isoformat())
        check(name+":citation-changed","changed-review-required",{**candidate,"citationDigest":"0"*64})
        check(name+":provenance-changed","changed-review-required",{**candidate,"provenanceDigest":"0"*64})
        check(name+":withdrawn","source-withdrawn",candidate,withdrawn={name})
    name="bmc-dengue-article"
    seed={"source":name,"url":admitted[name]["lineage"]["sourceUrl"],"use":"reference_metadata",
          "operation":"inspect-local-reference",**saved[name]}
    for op in ("fetch","publish","refresh-external","schedule"):
        check("deny-"+op,"operation-denied",{**seed,"operation":op})
    for use in ("full_text","training","external_model","embedding"):
        check("deny-use-"+use,"source-or-use-denied",{**seed,"use":use})
    check("deny-other-origin","source-or-use-denied",{**seed,"url":"https://example.invalid/not-approved"})
    check("deny-unknown-id","source-or-use-denied",{**seed,"source":"unknown"})
    check("no-payload-field","invalid",{**seed,"payload":"not accepted"})
    check("invalid-digest","invalid",{**seed,"citationDigest":"not-a-digest"})
    check("missing-baseline","missing-baseline",seed,baseline={})
    check("check-before-review","uncertain-review-date",seed,(check_day-timedelta(days=1)).isoformat())
    check("invalid-date","uncertain-review-date",seed,"2026-02-30")
    for label,on in [("missing",None),("future",(check_day+timedelta(days=1)).isoformat())]:
        record("local-review-date:"+label,reviewed_state(on,fixture_day)["decision"],"uncertain-review-date")
    return {"schemaVersion":1,"scope":"offline-reference-metadata-only","fixtureAsOf":fixture_day,
            "reviewIntervalDays":REVIEW_INTERVAL_DAYS,"approval":"manual-only",
            "externalRefresh":False,"writes":False,"scheduled":False,"live":False,
            "sourceCount":len(admitted),"cases":cases}

if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    modes=parser.add_mutually_exclusive_group(required=True)
    modes.add_argument("--check",action="store_true")
    modes.add_argument("--write-report",action="store_true")
    args=parser.parse_args()
    report=build()
    payload=json.dumps(report,ensure_ascii=False,sort_keys=True,indent=2)+"\n"
    if args.check:
        if OUT.read_text()!=payload:
            raise SystemExit("Phase 18.19 report drift")
    else:
        OUT.write_text(payload)
    print("Phase 18.19:",len(report["cases"]),"offline freshness checks across",report["sourceCount"],"approved references.")
