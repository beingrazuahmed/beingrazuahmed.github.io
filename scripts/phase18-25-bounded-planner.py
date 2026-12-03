#!/usr/bin/env python3
"""Plan and stage reviewable portfolio drafts entirely in an offline fixture."""
import argparse
from copy import deepcopy
from hashlib import sha256
import json
from pathlib import Path
import runpy

ROOT=Path(__file__).resolve().parents[1]
POLICY=ROOT/"docs/phase18-25-planner-policy.json"
OUT=ROOT/"quality-artifacts/phase18-25-bounded-planner.json"
SCOPE="offline-bounded-draft-planning"
ROLES=("evidence-checker","draft-builder","draft-verifier","review-handoff")
LOCKED={"schemaVersion":1,"scope":SCOPE,"maximumSteps":4,"maximumPlanBytes":1200,
        "simulatedDeadlineMs":120,"maximumRetries":0,"maximumCostCents":0,
        "roles":list(ROLES),"externalActions":False,"backgroundWork":False,"privateData":False,"live":False}

def packed(x):
    return json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(",",":"),allow_nan=False).encode()
def pin(x):
    return sha256(packed(x)).hexdigest()
def approved_clock(x):
    return type(x) is int and 0<=x<2**53

class Planner:
    """No generic tools; each fixed role is a local function in this test harness."""
    def __init__(self,policy,workspace,resolver,clock):
        if packed(policy)!=packed(LOCKED):
            raise ValueError("Unexpected planner policy")
        self.policy=deepcopy(policy)
        self.workspace=workspace
        self.resolve=resolver
        self.clock=clock
    def plan(self,request):
        if (type(request) is not dict or set(request)!={"scope","goal","refs","maximumCostCents"} or
                request["scope"]!=SCOPE or type(request["goal"]) is not str or
                request["goal"] not in self.workspace.templates or type(request["maximumCostCents"]) is not int or
                request["maximumCostCents"]!=0 or type(request["refs"]) is not list or
                not 1<=len(request["refs"])<=2 or any(type(k) is not str or not k.startswith("mra:") or
                len(k)>70 for k in request["refs"]) or len(set(request["refs"]))!=len(request["refs"])):
            return None
        spec={"scope":"offline-draft-only","template":request["goal"],"refs":list(request["refs"])}
        return {"request":deepcopy(request),"draftSpec":spec,"steps":[
            {"id":f"step-{i+1}","role":role,"needs":[] if not i else [f"step-{i}"]}
            for i,role in enumerate(ROLES)],"maximumSteps":self.policy["maximumSteps"],
            "requiresHumanReview":True}
    def verified(self,plan,receipt):
        if (type(plan) is not dict or type(receipt) is not str or set(plan)!=
                {"request","draftSpec","steps","maximumSteps","requiresHumanReview"} or
                type(plan["steps"]) is not list or not 1<=len(plan["steps"])<=self.policy["maximumSteps"]):
            return False
        current=self.plan(plan["request"])
        if not current:
            return False
        try:
            expected,observed=packed(current),packed(plan)
        except (TypeError,ValueError,RecursionError,UnicodeError):
            return False
        return len(observed)<=self.policy["maximumPlanBytes"] and observed==expected and receipt==pin(current)

    def stage(self,plan,receipt,owner):
        trace=[]
        if not self.verified(plan,receipt):
            return {"outcome":"plan-denied","trace":trace}
        if type(owner) is not object or owner not in self.workspace.owners:
            return {"outcome":"owner-denied","trace":trace}
        try:
            start=self.clock()
        except Exception:
            return {"outcome":"invalid-clock","trace":trace}
        if not approved_clock(start):
            return {"outcome":"invalid-clock","trace":trace}
        elapsed_last=start
        handle,draft=None,None
        evidence=()
        refs=plan["draftSpec"]["refs"]
        def stop(reason):
            if handle is not None and draft is not None:
                self.workspace.transition(owner,handle,draft["digest"],"cancel")
            return {"outcome":reason,"trace":trace}
        def tick():
            nonlocal elapsed_last
            now=self.clock()
            if not approved_clock(now) or now<elapsed_last:
                return None,"invalid-clock"
            elapsed_last=now
            return now,("deadline" if now-start>=self.policy["simulatedDeadlineMs"] else None)
        try:
            for item in plan["steps"]:
                now,problem=tick()
                if problem:
                    return stop(problem)
                role=item["role"]
                trace.append(role)
                if role=="evidence-checker":
                    evidence=tuple(self.resolve(r) for r in refs)
                    if any(x is None for x in evidence):
                        return stop("missing-evidence")
                elif role=="draft-builder":
                    decision,handle=self.workspace.begin(owner,plan["draftSpec"])
                    if decision!="draft":
                        return stop(decision)
                    draft=self.workspace.view(owner,handle)
                    if not draft or "digest" not in draft:
                        return stop("evidence-changed")
                elif role=="draft-verifier":
                    if evidence!=tuple(self.resolve(r) for r in refs):
                        return stop("evidence-changed")
                    if self.workspace.transition(owner,handle,draft["digest"],"verify",now)!="evidence-checked":
                        return stop("verification-denied")
                elif role=="review-handoff":
                    if evidence!=tuple(self.resolve(r) for r in refs):
                        return stop("evidence-changed")
                    if self.workspace.transition(owner,handle,draft["digest"],"request-review",now)!="awaiting-review":
                        return stop("review-denied")
                else:
                    return stop("role-denied")
                now,problem=tick()
                if problem:
                    return stop(problem)
            finished=self.workspace.view(owner,handle)
            if not finished or finished.get("status")!="awaiting-review" or finished.get("executionAvailable") is not False:
                return stop("review-denied")
            return {"outcome":"awaiting-human-review","trace":trace,
                    "draft":finished,"executionAvailable":False}
        except Exception:
            # A failing fixture returns no draft or error text, and is never retried.
            return stop("local-stage-failed")

def build():
    workflow=runpy.run_path(str(ROOT/"scripts/phase18-24-draft-workflows.py"))
    verified=runpy.run_path(str(ROOT/"scripts/phase18-17-citation-evidence.py"))
    rows,manifest=verified["evidence_rows"]()
    trusted={key:workflow["Evidence"](key,row["kind"],row["portfolioUrl"],pin(manifest[key]["chunks"]))
             for key,row in rows.items()}
    config=json.loads(workflow["CONFIG"].read_bytes())
    policy=json.loads(POLICY.read_bytes())
    rows_out=[]
    def make(seq=None,resolver=None):
        sequence=iter(seq if seq is not None else range(0,120,2))
        lookup=resolver or trusted.get
        ws=workflow["Workspace"](config,lookup)
        return Planner(policy,ws,lookup,lambda:next(sequence)),next(iter(ws.owners)),ws
    def request(goal="citation-checklist",*refs):
        return {"scope":SCOPE,"goal":goal,"refs":list(refs or ("mra:bmc-dengue-article",)),
                "maximumCostCents":0}
    def run(label,want,r=None,*,seq=None,modify=None,bad_pin=False,unauthorized=False,resolver=None,trace=None):
        p,actor,ws=make(seq,resolver)
        plan=p.plan(r if r is not None else request())
        if modify:
            modify(plan)
        checksum=pin(plan)
        output=p.stage(plan,"0"*64 if bad_pin else checksum,object() if unauthorized else actor)
        if output["outcome"]!=want or (trace is not None and len(output["trace"])!=trace):
            raise ValueError((label,output,want))
        if want=="awaiting-human-review":
            if output["executionAvailable"] is not False or output["draft"]["executionAvailable"] is not False or (
                    output["draft"]["status"]!="awaiting-review" or tuple(output["trace"])!=ROLES or
                    any(s.status!="awaiting-review" for s in ws.tasks.values())):
                raise ValueError("Handoff bypassed draft review")
        elif set(output)!={"outcome","trace"} or any(s.status=="awaiting-review" for s in ws.tasks.values()):
            raise ValueError("A blocked plan leaked or retained an actionable draft")
        rows_out.append({"id":label,"result":want,"visitedStages":len(output["trace"])})
    for goal,refs in (
        ("citation-checklist",("mra:cafeteria-dataset-v2",)),
        ("research-outline",("mra:portfolio-research","mra:bmc-dengue-article")),
        ("collaboration-prep",("mra:bmc-dengue-article",)),
        ("portfolio-update-checklist",("mra:dengue-code-deposit",)),
    ):
        run(goal,"awaiting-human-review",request(goal,*refs),trace=4)
    run("missing-source-stops-before-draft","missing-evidence",request("research-outline","mra:unknown"),trace=1)
    run("kind-mismatch","wrong-reference-kind",request("collaboration-prep","mra:cafeteria-dataset-v2"),trace=2)
    run("request-outside-scope","plan-denied",{**request(),"scope":"private"},trace=0)
    run("unknown-freeform-goal","plan-denied",request("plan whatever"),trace=0)
    run("freeform-payload-denied","plan-denied",{**request(),"text":"not accepted"},trace=0)
    run("extra-reference-denied","plan-denied",request("research-outline","mra:a","mra:b","mra:c"),trace=0)
    run("duplicate-reference-denied","plan-denied",request("research-outline","mra:a","mra:a"),trace=0)
    run("billable-plan-denied","plan-denied",{**request(),"maximumCostCents":1},trace=0)
    run("non-integer-zero-denied","plan-denied",{**request(),"maximumCostCents":0.0},trace=0)
    run("signature-drift","plan-denied",bad_pin=True,trace=0)
    run("unknown-owner","owner-denied",unauthorized=True,trace=0)
    run("unknown-worker","plan-denied",modify=lambda x:x["steps"][0].update(role="unknown-tool"),trace=0)
    run("cycle-denied","plan-denied",modify=lambda x:x["steps"][0]["needs"].append("step-4"),trace=0)
    run("missing-dependency-denied","plan-denied",modify=lambda x:x["steps"][1].update(needs=[]),trace=0)
    run("unreviewed-handoff-denied","plan-denied",modify=lambda x:x.update(requiresHumanReview=False),trace=0)
    run("step-budget-denied","plan-denied",modify=lambda x:x["steps"].append(x["steps"][-1]),trace=0)
    run("unexpected-action-field","plan-denied",modify=lambda x:x["steps"][2].update(action="publish"),trace=0)
    run("draft-scope-cannot-change","plan-denied",modify=lambda x:x["draftSpec"].update(scope="expansion"),trace=0)
    run("malformed-clock","invalid-clock",seq=[True],trace=0)
    run("missing-clock","invalid-clock",seq=[],trace=0)
    run("oversize-plan-denied","plan-denied",modify=lambda x:x["steps"][0].update(role="x"*1300),trace=0)
    run("clock-reversal","invalid-clock",seq=[0,3,1],trace=1)
    run("deadline-before-work","deadline",seq=[0,120],trace=0)
    run("deadline-after-draft","deadline",seq=[0,1,2,3,120],trace=2)
    run("deadline-after-review-request-cancels","deadline",seq=[0,1,2,3,4,5,6,7,120],trace=4)
    calls=[]
    def withdrawal(key):
        calls.append(key)
        return trusted.get(key) if len(calls)<=3 else None
    run("withdrawn-after-draft","evidence-changed",resolver=withdrawal,trace=3)
    def failure(_):
        raise ValueError("only used in fixture")
    run("local-exception-not-retried","local-stage-failed",resolver=failure,trace=1)
    for field,value in (("backgroundWork",True),("externalActions",True),("maximumRetries",1),("privateData",True)):
        try:
            Planner({**policy,field:value},None,None,None)
        except ValueError:
            rows_out.append({"id":"policy-drift:"+field,"result":"policy-denied","visitedStages":0})
        else:
            raise ValueError("Unsafe planning policy accepted")
    return {"schemaVersion":1,"scope":SCOPE,"policySha256":sha256(POLICY.read_bytes()).hexdigest(),
            "externalCalls":0,"spendCents":0,"live":False,"checks":rows_out}

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    modes=p.add_mutually_exclusive_group(required=True)
    modes.add_argument("--check",action="store_true")
    modes.add_argument("--write-report",action="store_true")
    args=p.parse_args()
    report=build()
    body=json.dumps(report,ensure_ascii=False,sort_keys=True,indent=2)+"\n"
    if args.check:
        if OUT.read_text()!=body:
            raise SystemExit("Phase 18.25 report drift")
    else:
        OUT.write_text(body)
    print("Phase 18.25:",len(report["checks"]),"tests of bounded planning and human handoff.")
