#!/usr/bin/env python3
"""Verify versioned model/prompt selection with deterministic invented outputs only."""
import argparse
from copy import deepcopy
from hashlib import sha256
import json
from pathlib import Path
from types import MappingProxyType

ROOT = Path(__file__).resolve().parents[1]
CONFIG = ROOT / "docs/phase18-13-fixture-releases.json"
DIR = ROOT / "docs/ask-razu-fixture-prompts"
CONTRACT = ROOT / "quality-artifacts/phase18-12-adapter-contract.json"
EVIDENCE = ROOT / "quality-artifacts/phase18-11-evidence-fixture.json"
REPORT = ROOT / "quality-artifacts/phase18-13-versioned-fixture.json"
SCOPE = "synthetic-offline-only"
# Ground truth is deliberately tiny and authored for the invented corpus.
CLAIMS = {
    "current-entry":("claim:reservation", "sky-booking"),
    "past-entry":("claim:walk-in", "sky-booking-old"),
    "archive-opening":("claim:opens-09", "archive-hours"),
}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def exact(value, keys):
    return type(value) is dict and set(value) == set(keys.split())


def digest(blob):
    return sha256(blob).hexdigest()


def config(registry, prompt_reader):
    require(exact(registry, "schemaVersion scope externalInference defaultRelease rollbackRelease releases"),
            "Unknown release fields")
    require(type(registry["schemaVersion"]) is int and registry["schemaVersion"] == 1 and
            registry["scope"] == SCOPE and registry["externalInference"] is False, "External inference is disabled")
    require(type(registry["releases"]) is list and len(registry["releases"]) == 2, "Unexpected fixture release count")
    releases = {}
    for row in registry["releases"]:
        require(exact(row, "id model promptVersion promptFile promptSha256"), "Unknown adapter fields")
        n = row["promptVersion"]
        require(type(n) is int and n in (1,2) and row["id"] == f"fixture-v{n}" and
                row["model"] == f"fixture-answer-v{n}" and row["promptFile"] == f"answer-v{n}.txt" and
                row["id"] not in releases, "Unsupported or duplicate model/prompt pair")
        prompt = prompt_reader(row["promptFile"])
        require(0 < len(prompt) <= 512 and digest(prompt) == row["promptSha256"], "Prompt checksum drift")
        releases[row["id"]] = MappingProxyType({**row,"prompt":prompt})
    require(registry["defaultRelease"] == "fixture-v2" and registry["rollbackRelease"] == "fixture-v1",
            "Unexpected fixture release defaults")
    return MappingProxyType(releases)


def fixture_adapter(invocation):
    # No network/provider interface, generation, portfolio text, or credentials.
    claim, citation = CLAIMS[invocation["caseId"]]
    return {k:invocation[k] for k in ("release","model","promptSha256","contextSha256")} | {
        "claimId":claim, "sectionId":citation}


def run(request, cards, releases, mock, *, release="fixture-v2", enabled=False):
    if enabled is not True:
        return "offline", None
    if not exact(request, "scope caseId") or request["scope"] != SCOPE or type(request["caseId"]) is not str:
        return "invalid-request", None
    if release not in releases:
        return "unknown-release", None
    case = cards.get(request["caseId"])
    if not case or case["status"] != "ready" or case["id"] not in CLAIMS:
        return "evidence-unavailable", None
    target = releases[release]
    if digest(target["prompt"]) != target["promptSha256"]:
        return "prompt-drift", None
    invocation = MappingProxyType({
        "caseId":case["id"], "release":release, "model":target["model"],
        "promptSha256":target["promptSha256"], "contextSha256":case["contextSha256"],
        "sectionIds":tuple(row["id"] for row in case["sections"]), "prompt":target["prompt"],
    })
    try:
        result = mock(invocation)
    except Exception:
        return "adapter-failed", None
    if not exact(result, "release model promptSha256 contextSha256 claimId sectionId"):
        return "invalid-output", None
    if any(result[k] != invocation[k] for k in ("release","model","promptSha256","contextSha256")):
        return "version-or-context-mismatch", None
    expected_claim, expected_section = CLAIMS[case["id"]]
    if (result["claimId"] != expected_claim or result["sectionId"] != expected_section or
            expected_section not in invocation["sectionIds"]):
        return "unsupported-claim", None
    return "fixture-answer", dict(result)


def report():
    raw = CONFIG.read_bytes()
    data = json.loads(raw)
    reader = lambda name: (DIR/name).read_bytes()
    releases = config(data,reader)
    contract_bytes = CONTRACT.read_bytes()
    evidence_bytes = EVIDENCE.read_bytes()
    contract = json.loads(contract_bytes)
    evidence = json.loads(evidence_bytes)
    require(contract["scope"] == evidence["scope"] == SCOPE and contract["defaultEnabled"] is False and
            contract["networkProvider"] is False and contract["liveEndpoint"] is False and
            contract["evidenceFixtureSha256"] == digest(evidence_bytes), "Offline dependency drift")
    cards = {row["id"]:row for row in evidence["cases"]}
    cases = []
    request = {"scope":SCOPE,"caseId":"current-entry"}

    def check(name, expected, **kwargs):
        state, result = run(kwargs.pop("request",request),cards,kwargs.pop("releases",releases),
                            kwargs.pop("mock",fixture_adapter),**({"enabled":True}|kwargs))
        require(state == expected and (result is not None) == (expected == "fixture-answer"), f"Failed case {name}")
        cases.append({"id":name,"decision":state})
        return result

    check("default-off","offline",enabled=False)
    latest = check("pinned-current-pair","fixture-answer")
    previous = check("fixture-rollback","fixture-answer",release="fixture-v1")
    require(latest["claimId"] == previous["claimId"] and latest["promptSha256"] != previous["promptSha256"],
            "Rollback fixture mismatch")
    check("unknown-release","unknown-release",release="other")
    check("client-release-selection","invalid-request",request={**request,"release":"fixture-v1"})
    check("real-data-scope","invalid-request",request={**request,"scope":"portfolio"})
    check("raw-input-denied","invalid-request",request={**request,"prompt":"invented raw input"})
    check("unknown-case","evidence-unavailable",request={**request,"caseId":"other"})
    check("conflicting-evidence","evidence-unavailable",request={**request,"caseId":"exact-conflict"})
    check("missing-evidence","evidence-unavailable",request={**request,"caseId":"wrong-facet"})
    check("historical-case-stays-historical","fixture-answer",request={**request,"caseId":"past-entry"})
    check("archive-fixture","fixture-answer",request={**request,"caseId":"archive-opening"})
    for key, value in (("model","other"),("promptSha256","modified"),("contextSha256","different")):
        check("wrong-"+key,"version-or-context-mismatch",mock=lambda frame,k=key,v=value: fixture_adapter(frame)|{k:v})
    check("unsupported-section","unsupported-claim",mock=lambda f: fixture_adapter(f)|{"sectionId":"sky-location"})
    check("wrong-claim-valid-citation","unsupported-claim",mock=lambda f: fixture_adapter(f)|{"claimId":"claim:walk-in"})
    check("unexpected-prose","invalid-output",mock=lambda f: fixture_adapter(f)|{"text":"unapproved text"})
    check("malformed-adapter-output","invalid-output",mock=lambda f: None)
    check("runtime-prompt-change","prompt-drift",releases={**releases,"fixture-v2":{**releases["fixture-v2"],"prompt":b"changed"}})
    def failure(_):
        raise RuntimeError("mock failure")
    check("mock-failure","adapter-failed",mock=failure)
    for field, value in (("externalInference",True),("scope","portfolio"),("rollbackRelease","latest")):
        modified = deepcopy(data)
        modified[field] = value
        try:
            config(modified,reader)
        except ValueError:
            cases.append({"id":"registry-rejects-"+field,"decision":"rejected"})
        else:
            raise ValueError("Unsafe registry accepted")
    try:
        config(data,lambda name:reader(name)+b"modified")
    except ValueError:
        cases.append({"id":"prompt-file-drift","decision":"rejected"})
    else:
        raise ValueError("Unpinned prompt accepted")
    return {"schemaVersion":1,"scope":SCOPE,"liveProvider":False,"externalCalls":0,
            "registrySha256":digest(raw),"backendContractSha256":digest(contract_bytes),
            "evidenceFixtureSha256":digest(evidence_bytes),
            "releases":[dict(row) for row in data["releases"]], "cases":cases}


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    mode=parser.add_mutually_exclusive_group()
    mode.add_argument("--check",action="store_true")
    mode.add_argument("--write",action="store_true")
    args=parser.parse_args()
    result=report()
    require(result == report(), "Non-deterministic fixture report")
    encoded=(json.dumps(result,sort_keys=True,indent=2)+"\n").encode()
    if args.write:
        REPORT.write_bytes(encoded)
    else:
        require(REPORT.read_bytes() == encoded, "Committed report drift")
    print(f"PASS: {len(result['cases'])} offline model and prompt checks; no external provider")


if __name__=="__main__":
    main()
