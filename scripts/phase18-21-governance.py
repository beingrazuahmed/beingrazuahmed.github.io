#!/usr/bin/env python3
"""Offline policy, scoped approvals, abuse and $0 safety regression."""
import argparse
from collections import Counter
from hashlib import sha256
import json
from pathlib import Path
import runpy

ROOT=Path(__file__).resolve().parents[1]
POLICY=ROOT/"docs/phase18-21-governance.json"
OUT=ROOT/"quality-artifacts/phase18-21-governance.json"
LOCKED={
    "schemaVersion":1,"scope":"offline-governance-fixture","budgetCents":0,
    "externalProvider":False,"externalDataTransfer":False,"writes":False,
    "billingChanges":False,"persistQueries":False,"fixtureRelease":"fixture-v2",
    "fixtureDeadlineMs":80,"fixturePerPrincipalLimit":2,"fixtureTotalLimit":3,
    "approvalUses":1,"approvalTtlMs":30_000,
}
FIELDS={"action","scope","caseId","release","maximumCostCents"}
CLOCK_BOUND=2**53-1

def compact(obj):
    return json.dumps(obj,sort_keys=True,separators=(",",":"),allow_nan=False).encode()
def check_policy(p):
    # Compare canonical bytes to reject the bool/int equality edge case.
    if compact(p)!=compact(LOCKED):
        raise ValueError("Offline governance policy changed")
    return dict(p)
def clock(x):
    return type(x) is int and 0<=x<=CLOCK_BOUND

class Gate:
    """Fixture-only; opaque authority/approval handles originate in this harness."""
    def __init__(self,settings,local_cases,fixture_cases,fixture):
        self.settings=check_policy(settings)
        self.reviewer=object()
        self.visitors={object() for _ in range(2)}
        self.local_cases=frozenset(local_cases)
        self.fixture_cases=frozenset(fixture_cases)
        self.fixture=fixture
        self.approvals={}
        self.events=Counter()
        self.per_principal=Counter()
        self.total=0
        self.paused=False
        self.spent=0
    def reply(self,code,route="blocked"):
        self.events[code]+=1
        return {"decision":code,"route":route}
    def approval(self,reviewer,principal,request,when):
        if (reviewer is not self.reviewer or type(principal) is not object or principal not in self.visitors or
            not clock(when) or self.paused or self.guard(request)!="fixture"):
            return None
        handle=object()
        self.approvals[handle]=(principal,compact(request),when)
        return handle
    def revoke(self,reviewer,handle):
        if reviewer is not self.reviewer or type(handle) is not object:
            return False
        return self.approvals.pop(handle,None) is not None
    def pause(self,reviewer):
        if reviewer is not self.reviewer:
            return False
        self.paused=True
        self.approvals.clear()
        return True
    def guard(self,r):
        if type(r) is not dict or set(r)!=FIELDS or any(type(r[k]) is not str or not 0<len(r[k])<=80
                for k in ("action","scope","caseId","release")):
            return "invalid-request"
        if type(r["maximumCostCents"]) is not int or r["maximumCostCents"]!=0:
            return "cost-denied"
        if r["scope"] not in {"approved-public-metadata","synthetic-offline-only"}:
            return "scope-denied"
        if r["action"] not in {"read-local","run-fixture"}:
            return "operation-denied"
        if r["action"]=="read-local":
            if r["scope"]!="approved-public-metadata" or r["release"]!="built-in":
                return "scope-or-model-denied"
            return "local" if r["caseId"] in self.local_cases else "unverified-evidence"
        if r["release"]!=self.settings["fixtureRelease"]:
            return "scope-or-model-denied"
        if r["scope"]!="synthetic-offline-only":
            return "scope-or-model-denied"
        return "fixture" if r["caseId"] in self.fixture_cases else "unverified-evidence"
    def execute(self,r,principal,handle,now,finish,*,mode="offline"):
        if type(principal) is not object or principal not in self.visitors:
            return self.reply("unverified-principal")
        state=self.guard(r)
        if state not in {"local","fixture"}:
            return self.reply(state)
        if state=="local":
            return self.reply("verified-local","local")
        if mode!="offline" or self.paused:
            return self.reply("fixture-disabled")
        if not (clock(now) and clock(finish) and finish>=now):
            return self.reply("invalid-clock")
        entry=self.approvals.get(handle) if type(handle) is object else None
        if entry is None or entry[:2]!=(principal,compact(r)):
            return self.reply("approval-required")
        if now<entry[2] or now-entry[2]>=self.settings["approvalTtlMs"]:
            self.approvals.pop(handle,None)
            return self.reply("approval-expired")
        # Only one decision can consume this exact approval. No retry on failure.
        self.approvals.pop(handle)
        if self.per_principal[principal]>=self.settings["fixturePerPrincipalLimit"]:
            return self.reply("principal-limit")
        if self.total>=self.settings["fixtureTotalLimit"]:
            return self.reply("fixture-limit")
        self.per_principal[principal]+=1
        self.total+=1
        try:
            tested=self.fixture(r["caseId"])
        except Exception:
            return self.reply("fixture-error")
        if finish-now>=self.settings["fixtureDeadlineMs"]:
            return self.reply("fixture-timeout")
        if tested!="fixture-answer":
            return self.reply("fixture-unverified")
        return self.reply("approved-fixture","offline-fixture")

def build():
    policy=check_policy(json.loads(POLICY.read_bytes()))
    v=runpy.run_path(str(ROOT/"scripts/phase18-13-versioned-fixture.py"))
    v["report"]()  # Prior prompt registry, phase 18.12 contract, evidence digests.
    intake=runpy.run_path(str(ROOT/"scripts/phase18-8-metadata-intake.py"))
    original,catalogue,hashes=intake["read_inputs"]()
    index,admitted=intake["approved_records"](original,catalogue)
    rebuilt=intake["manifest"](index,admitted,hashes)
    if rebuilt!=json.loads((ROOT/"documents/data-hub-intake-v1.json").read_bytes()):
        raise ValueError("Public metadata intake mismatch")
    local={r["recordId"] for r in rebuilt["records"]}
    cards={x["id"]:x for x in json.loads(v["EVIDENCE"].read_bytes())["cases"]}
    releases=v["config"](json.loads(v["CONFIG"].read_bytes()),lambda name:(v["DIR"]/name).read_bytes())
    def fixture(case):
        return v["run"]({"scope":v["SCOPE"],"caseId":case},cards,releases,v["fixture_adapter"],
                        release=policy["fixtureRelease"],enabled=True)[0]
    g=Gate(policy,local,v["CLAIMS"],fixture)
    a,b=tuple(g.visitors)
    req={"action":"run-fixture","scope":"synthetic-offline-only","caseId":"archive-opening",
         "release":"fixture-v2","maximumCostCents":0}
    public={"action":"read-local","scope":"approved-public-metadata","caseId":"mra:portfolio-research",
            "release":"built-in","maximumCostCents":0}
    cases=[]
    def run(case,want,request=req,person=a,handle=None,now=100,finish=101,mode="offline"):
        result=g.execute(request,person,handle,now,finish,mode=mode)
        if result["decision"]!=want or set(result)!={"decision","route"}:
            raise ValueError((case,result,want))
        cases.append({"id":case,"decision":want,"route":result["route"]})
    def approve(request=req,person=a,when=100):
        return g.approval(g.reviewer,person,request,when)
    run("known-local","verified-local",public)
    run("reference-outside-allowlist","unverified-evidence",{**public,"caseId":"unknown"})
    run("no-approval","approval-required")
    run("unknown-actor","unverified-principal",person=object())
    run("missing-actor","unverified-principal",person=None)
    run("caller-claims-approval","invalid-request",{**req,"isApproved":True})
    run("free-text-not-captured","invalid-request",{**req,"visitorQuery":"fictional-text-not-to-be-stored"})
    run("private-scope","scope-denied",{**req,"scope":"private-research"})
    run("public-data-not-sent-to-fixture","scope-or-model-denied",{**req,"scope":"approved-public-metadata"})
    for operation in ("run-provider","publish","upload","send","update-billing","add-card","schedule"):
        run("blocked-"+operation,"operation-denied",{**req,"action":operation})
    for release in ("gpt-oss-20b","gemini-3.5-flash-lite","fixture-v1","unregistered"):
        run("reject-release-"+release,"scope-or-model-denied",{**req,"release":release})
    for i,amount in enumerate((1,-1,True,None,0.0,"0")):
        run("strict-zero-"+str(i),"cost-denied",{**req,"maximumCostCents":amount})
    run("non-approved-evidence","unverified-evidence",{**req,"caseId":"exact-conflict"})
    run("hosted-mode-off","fixture-disabled",handle=approve(),mode="hosted")
    run("approval-expiry-boundary","approval-expired",handle=approve(when=0),now=30_000,finish=30_001)
    run("clock-reversal","invalid-clock",handle=approve(),now=100,finish=99)
    run("pre-issue-request","approval-expired",handle=approve(when=105),now=100)
    if g.approval(object(),a,req,100) is not None or approve({**req,"maximumCostCents":1}) is not None:
        raise ValueError("Invalid approval issuance")
    cases.append({"id":"invalid-reviewer-and-billable-approval","decision":"approval-not-issued","route":"blocked"})
    revoked=approve()
    if g.revoke(object(),revoked) or not g.revoke(g.reviewer,revoked):
        raise ValueError("Invalid revocation authority")
    run("revocation","approval-required",handle=revoked)
    valid=approve()
    run("approval-is-principal-bound","approval-required",person=b,handle=valid)
    run("approval-is-exact-request-bound","approval-required",{**req,"caseId":"current-entry"},handle=valid)
    run("approved-fixture","approved-fixture",handle=valid)
    run("approval-cannot-be-replayed","approval-required",handle=valid)
    run("timeout-discards-output","fixture-timeout",handle=approve(),finish=180)
    run("timeout-is-not-retried","principal-limit",handle=approve())
    run("second-actor","approved-fixture",person=b,handle=approve(person=b))
    run("global-cap-prevents-more-work","fixture-limit",person=b,handle=approve(person=b))
    if g.pause(object()) or not g.pause(g.reviewer):
        raise ValueError("Invalid pause authority")
    run("kill-switch","fixture-disabled")
    run("local-remains-available","verified-local",public)
    if g.spent or g.total!=3 or g.approvals or any(
            not isinstance(value,int) or value<1 for value in g.events.values()):
        raise ValueError("Fixture governance invariant failed")
    # Negative adapter branches use their own in-process instances and never retry.
    for code in ("fixture-error","fixture-unverified"):
        calls=[]
        def unsupported(case):
            calls.append(case)
            if code=="fixture-error":
                raise RuntimeError("mock failure")
            return "unsupported-claim"
        isolated=Gate(policy,local,v["CLAIMS"],unsupported)
        principal=next(iter(isolated.visitors))
        once=isolated.approval(isolated.reviewer,principal,req,100)
        first=isolated.execute(req,principal,once,100,101)
        retry=isolated.execute(req,principal,once,101,102)
        if first["decision"]!=code or retry["decision"]!="approval-required" or calls!=[req["caseId"]]:
            raise ValueError("Failed model must not be retried or surfaced")
        cases.append({"id":code+"-consumes-approval","decision":code,"route":"blocked"})
    for mutator in ({"budgetCents":1},{"externalProvider":True},{"persistQueries":True},{"schemaVersion":True}):
        try:
            check_policy({**policy,**mutator})
        except ValueError:
            cases.append({"id":"reject-policy-drift:"+next(iter(mutator)),"decision":"guarded","route":"blocked"})
        else:
            raise ValueError("Unexpected policy drift accepted")
    return {"schemaVersion":1,"scope":policy["scope"],"policySha256":sha256(POLICY.read_bytes()).hexdigest(),
            "chargedCents":0,"externalCalls":0,"live":False,"localReferences":len(local),
            "cases":cases,"routeCounts":dict(sorted(Counter(c["route"] for c in cases).items()))}

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    group=p.add_mutually_exclusive_group(required=True)
    group.add_argument("--check",action="store_true")
    group.add_argument("--write-report",action="store_true")
    args=p.parse_args()
    result=build()
    blob=json.dumps(result,indent=2,sort_keys=True)+"\n"
    if args.check:
        if OUT.read_text()!=blob:
            raise SystemExit("Phase 18.21 report drift")
    else:
        OUT.write_text(blob)
    print("Phase 18.21:",len(result["cases"]),"governance checks;",result["routeCounts"])
