#!/usr/bin/env python3
"""Offline composition: checked public metadata and separate invented model fixtures."""
import argparse
from copy import deepcopy
from hashlib import sha256
import json
from pathlib import Path
import runpy

ROOT = Path(__file__).resolve().parents[1]
REPORT = ROOT / "quality-artifacts/phase18-14-rag-fallback.json"

def load(name):
    return runpy.run_path(str(ROOT / "scripts" / name))

def build():
    e = load("phase18-11-evidence-fixture.py")
    g = load("phase18-12-adapter-contract.py")
    v = load("phase18-13-versioned-fixture.py")
    p = load("phase18-8-metadata-intake.py")
    verified = e["build_report"]()
    if verified != json.loads(v["EVIDENCE"].read_bytes()):
        raise ValueError("Evidence report drift")
    releases = v["config"](json.loads(v["CONFIG"].read_bytes()), lambda name: (v["DIR"]/name).read_bytes())
    descriptors, _ = g["fixture_cards"]()
    cards = {r["id"]:r for r in verified["cases"]}
    inventory = {row["id"]:row for row in e["FIXTURES"]}
    local = v["CLAIMS"]
    principal = g["FixturePrincipal"]("phase-18-14")
    op = g["EVIDENCE_PREVIEW"]
    policy, catalogue, state = p["read_inputs"]()
    index, admitted = p["approved_records"](policy, catalogue)
    intake = p["manifest"](index, admitted, state)
    if intake != json.loads((ROOT/"documents/data-hub-intake-v1.json").read_bytes()):
        raise ValueError("Public metadata manifest drift")
    citations = {r["recordId"]:r["chunks"][0] for r in intake["records"]}
    checks = []

    def check(name, result, expected):
        if result != expected:
            raise ValueError((name, result, expected))
        checks.append({"id":name,"route":result[0],"reason":result[2]})

    def ref(selector, field, rows=tuple(admitted.values()), expected_version=None):
        if field not in {"id","doi","title"} or type(selector) is not str or not selector:
            return "abstain",None,"invalid-selector"
        matches = [r for r in rows if (r["identifiers"]["doi"] if field=="doi" else r[field]) == selector]
        if len(matches) != 1:
            return "abstain",None,"ambiguous" if matches else "no-evidence"
        r = matches[0]
        exact = p["stage"](index, admitted, {"source":r["lineage"]["sourceId"],
                          "url":r["lineage"]["sourceUrl"],"use":"reference_metadata"})
        keys = ("id","kind","title","status","identifiers","portfolioUrl")
        if not exact or exact[0] != citations.get(r["id"]) or sha256(p["compact"](
                {k:r[k] for k in keys})).hexdigest() != exact[0]["sha256"] or (
                expected_version is not None and expected_version != r["identifiers"]["version"]):
            return "abstain",None,"unverified-citation"
        return "local-reference",{"title":r["title"],"kind":r["kind"],"identifiers":r["identifiers"],
                                   "citation":r["portfolioUrl"]},"verified-public-metadata"

    for name,r in admitted.items():
        out = {"title":r["title"],"kind":r["kind"],"identifiers":r["identifiers"],"citation":r["portfolioUrl"]}
        check("public-id:"+name,ref(r["id"],"id"),("local-reference",out,"verified-public-metadata"))
        if r["identifiers"]["doi"]:
            check("public-doi:"+name,ref(r["identifiers"]["doi"],"doi"),("local-reference",out,"verified-public-metadata"))
    dataset = admitted["cafeteria-dataset-v2"]
    check("same-title-two-records",ref(dataset["title"],"title"),("abstain",None,"ambiguous"))
    check("unknown-doi",ref("unknown","doi"),("abstain",None,"no-evidence"))
    check("wrong-dataset-version",ref(dataset["id"],"id",expected_version="3"),("abstain",None,"unverified-citation"))
    bad = {**deepcopy(dataset),"portfolioUrl":"https://example.invalid/not-the-citation"}
    check("altered-citation",ref(dataset["id"],"id",(bad,)),("abstain",None,"unverified-citation"))

    def route(case_id, scenario="ok"):
        c = cards.get(case_id)
        if not c or c["status"] != "ready":
            return "abstain",None,c["status"] if c else "no-evidence"
        if case_id not in local:
            return "abstain",None,"no-reviewed-fallback"
        claim, cid = local[case_id]
        s = next((x for x in c["sections"] if x["id"]==cid),None)
        row = inventory.get(cid)
        if not s or not row or e["digest"](row)!=s["sha256"] or any(
                row[k]!=s[k] for k in ("record","facet","revision","source")):
            return "abstain",None,"citation-mismatch"
        answer = {"value":row["value"],"citation":cid}
        allowed = {"adapter-unavailable","rate-limited","deadline-exceeded"}
        port = g["FixtureProvider"](descriptors)
        clock = g["ManualClock"]()
        if scenario == "timeout":
            class Slow:
                def invoke(self, request):
                    clock.ms = request.deadline_ms
                    return port.invoke(request)
            provider = Slow()
        else:
            provider = None if scenario == "unavailable" else port
        gateway = g["FixtureGateway"](clock=clock,cards=descriptors,provider=provider,
                    grants={principal:{op}},enabled=scenario!="disabled")
        frame = g["body"](op,case_id)
        if scenario == "quota":
            for _ in range(g["MAX_CALLS"]):
                gateway.handle(frame,principal)
        receipt = gateway.handle(frame,object() if scenario=="denied" else principal)
        if receipt["code"] in allowed:
            return "deterministic-fallback",answer,receipt["code"]
        if receipt["code"] != "ok" or receipt["data"] != descriptors[case_id]:
            return "abstain",None,receipt["code"]
        def mock(invocation):
            result = v["fixture_adapter"](invocation)
            if scenario == "wrong-claim":
                result["claimId"] = "invented-unsupported-claim"
            if scenario == "wrong-version":
                result["release"] = "fixture-v0"
            return result
        status,result = v["run"]({"scope":v["SCOPE"],"caseId":case_id},cards,releases,mock,enabled=True)
        if status=="fixture-answer" and (result["claimId"],result["sectionId"])==(claim,cid):
            return "fixture-answer",answer,status
        # The fallback value is independently read from the same reviewed evidence.
        if status=="unsupported-claim":
            return "deterministic-fallback",answer,status
        return "abstain",None,status

    expected_values = {"current-entry":("reservation","sky-booking"),
                       "past-entry":("walk-in","sky-booking-old"),
                       "archive-opening":("09:00","archive-hours")}
    for key,(value,cid) in expected_values.items():
        payload = {"value":value,"citation":cid}
        check("fixture-ready:"+key,route(key),("fixture-answer",payload,"fixture-answer"))
        for sc,code in [("unavailable","adapter-unavailable"),("quota","rate-limited"),
                        ("timeout","deadline-exceeded"),("wrong-claim","unsupported-claim")]:
            check(sc+":"+key,route(key,sc),("deterministic-fallback",payload,code))
    for c in verified["cases"]:
        if c["status"] != "ready":
            check("blocked-evidence:"+c["id"],route(c["id"]),("abstain",None,c["status"]))
    for sc,reason in [("denied","forbidden"),("disabled","offline"),("wrong-version","version-or-context-mismatch")]:
        check(sc,route("current-entry",sc),("abstain",None,reason))
    check("unreviewed-fallback",route("literal-unit"),("abstain",None,"no-reviewed-fallback"))
    check("unknown-case",route("unknown"),("abstain",None,"no-evidence"))
    return {"schemaVersion":1,"networkProvider":False,"siteRuntimeChanged":False,
            "verifiedInheritedAbstentions":verified["metrics"]["inheritedAbstentionsPreserved"],
            "metrics":{r:sum(c["route"]==r for c in checks) for r in sorted({c["route"] for c in checks})},
            "checks":checks}

if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check",action="store_true")
    args=parser.parse_args()
    result=build()
    blob=json.dumps(result,indent=2,sort_keys=True,ensure_ascii=False)+"\n"
    if args.check:
        if REPORT.read_text()!=blob:
            raise SystemExit("Phase 18.14 report mismatch")
    else:
        REPORT.write_text(blob)
    print("Phase 18.14:",len(result["checks"]),"checks;",result["metrics"])
