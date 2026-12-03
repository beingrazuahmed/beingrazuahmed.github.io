#!/usr/bin/env python3
"""Offline workflow architecture: scoped plans only, no tools or execution."""
import argparse
from dataclasses import dataclass
from hashlib import sha256
import json
from pathlib import Path
import runpy
from types import MappingProxyType

ROOT=Path(__file__).resolve().parents[1]
CONFIG=ROOT/"docs/phase18-24-workflow-templates.json"
OUT=ROOT/"quality-artifacts/phase18-24-draft-workflows.json"
SCOPE="offline-draft-only"
KINDS=frozenset({"publisher-article","dataset-record","software-record","portfolio-page"})
ALLOWED=frozenset({"citation-checklist","research-outline","portfolio-update-checklist","collaboration-prep"})

def digest(value):
    return sha256(json.dumps(value,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode()).hexdigest()

def need(valid,message):
    if not valid:
        raise ValueError(message)

def at(value):
    return type(value) is int and 0<=value<=2**53-1

@dataclass(frozen=True)
class Evidence:
    record: str
    kind: str
    citation: str
    version_digest: str

@dataclass(frozen=True)
class Draft:
    template: str
    revision: int
    refs: tuple
    steps: tuple
    @property
    def checksum(self):
        return digest([self.template,self.revision,[e.__dict__ for e in self.refs],self.steps])

@dataclass
class Slot:
    owner: object
    draft: Draft
    number: int
    status: str="draft"
    request_time: int|None=None
    @property
    def checksum(self):
        return digest([self.number,self.draft.checksum])

def templates(config):
    need(type(config) is dict and set(config)=={"schemaVersion","scope","sideEffects","reviewWindowMs","templates"},
         "Unexpected workflow configuration")
    need(type(config["schemaVersion"]) is int and config["schemaVersion"]==1 and config["scope"]==SCOPE and
         config["sideEffects"] is False and type(config["reviewWindowMs"]) is int and config["reviewWindowMs"]==30_000,
         "Workflow execution or review window drift")
    raw=config["templates"]
    need(type(raw) is dict and set(raw)==ALLOWED,"Unexpected workflow template")
    checked={}
    for key,t in raw.items():
        need(type(t) is dict and set(t)=={"min","max","kinds","steps"} and type(t["min"]) is int and
             type(t["max"]) is int and 1<=t["min"]<=t["max"]<=2,"Invalid workflow bounds")
        need(type(t["kinds"]) is list and t["kinds"] and all(type(x) is str and x in KINDS for x in t["kinds"]) and
             type(t["steps"]) is list and len(t["steps"])==3 and
             all(type(x) is str and 0<len(x)<=160 and not any(ord(c)<32 for c in x) for x in t["steps"]),
             "Unexpected reference type or workflow step")
        checked[key]=(t["min"],t["max"],frozenset(t["kinds"]),tuple(t["steps"]))
    return MappingProxyType(checked)

class Workspace:
    """Task handles and reviewer identity are fixtures, not a live login."""
    def __init__(self,config,resolve):
        self.templates=templates(config)
        self.review_ms=config["reviewWindowMs"]
        self.resolve=resolve
        self.owners=frozenset({object(),object()})
        self.reviewer=object()
        self.tasks={}
    def make(self,spec,revision):
        if (type(spec) is not dict or set(spec)!={"scope","template","refs"} or spec["scope"]!=SCOPE or
            type(spec["template"]) is not str or spec["template"] not in self.templates):
            return "invalid-draft",None
        lo,hi,kinds,steps=self.templates[spec["template"]]
        refs=spec["refs"]
        if (type(refs) is not list or not lo<=len(refs)<=hi or
            any(type(x) is not str or not 0<len(x)<=80 for x in refs) or len(set(refs))!=len(refs)):
            return "invalid-references",None
        evidence=tuple(self.resolve(x) for x in refs)
        if any(not isinstance(e,Evidence) or e.record!=x for x,e in zip(refs,evidence)):
            return "unapproved-reference",None
        if any(e.kind not in kinds for e in evidence):
            return "wrong-reference-kind",None
        return "draft",Draft(spec["template"],revision,evidence,steps)
    def begin(self,owner,spec):
        if type(owner) is not object or owner not in self.owners:
            return "denied",None
        status,draft=self.make(spec,1)
        if not draft:
            return status,None
        handle=object()
        self.tasks[handle]=Slot(owner,draft,len(self.tasks)+1)
        return status,handle
    def slot(self,handle):
        return self.tasks.get(handle) if type(handle) is object else None
    def revalidate(self,s):
        if any(self.resolve(ref.record)!=ref for ref in s.draft.refs):
            s.status="evidence-changed"
            return False
        return True
    def view(self,actor,handle):
        s=self.slot(handle)
        if not s or (actor is not s.owner and actor is not self.reviewer):
            return None
        if s.status in {"declined","cancelled"} or not self.revalidate(s):
            return {"status":s.status}
        return {"status":s.status,"revision":s.draft.revision,"title":s.draft.template,
                "steps":s.draft.steps,"citations":tuple(r.citation for r in s.draft.refs),
                "digest":s.checksum,"executionAvailable":False}
    def revise(self,owner,handle,draft_hash,spec):
        slot=self.slot(handle)
        if not slot or owner is not slot.owner:
            return "denied"
        if draft_hash!=slot.checksum:
            return "stale-draft"
        if slot.status in {"declined","cancelled"}:
            return "invalid-transition"
        valid,draft=self.make(spec,slot.draft.revision+1)
        if not draft:
            return valid
        slot.draft,slot.status,slot.request_time=draft,"draft",None
        return "draft"
    def transition(self,actor,handle,draft_hash,operation,now=0):
        s=self.slot(handle)
        if not s or (actor is not s.owner and actor is not self.reviewer):
            return "denied"
        if operation not in {"verify","request-review","approve","decline","cancel"}:
            return "operation-denied"
        if ((operation in {"approve","decline"} and actor is not self.reviewer) or
            (operation in {"verify","request-review","cancel"} and actor is not s.owner)):
            return "denied"
        if draft_hash!=s.checksum:
            return "stale-draft"
        if operation=="cancel":
            if s.status in {"approved-draft","declined","cancelled"}:
                return "invalid-transition"
            s.status="cancelled"
            return s.status
        if s.status in {"declined","cancelled"}:
            return "invalid-transition"
        if not at(now):
            return "invalid-clock"
        if not self.revalidate(s):
            return s.status
        states={"verify":("draft","evidence-checked"),"request-review":("evidence-checked","awaiting-review"),
                "approve":("awaiting-review","approved-draft"),"decline":("awaiting-review","declined")}
        before,after=states[operation]
        if s.status!=before:
            return "invalid-transition"
        if operation in {"approve","decline"} and (now<s.request_time or now-s.request_time>=self.review_ms):
            s.status="review-expired"
            return s.status
        if operation=="request-review":
            s.request_time=now
        s.status=after
        return after

def build():
    config=json.loads(CONFIG.read_bytes())
    verified=runpy.run_path(str(ROOT/"scripts/phase18-17-citation-evidence.py"))
    rows,manifest=verified["evidence_rows"]()
    admitted={key:Evidence(key,row["kind"],row["portfolioUrl"],
        digest(manifest[key]["chunks"])) for key,row in rows.items()}
    approved=dict(admitted)
    system=Workspace(config,approved.get)
    a,b=tuple(system.owners)
    rev=system.reviewer
    dengue="mra:bmc-dengue-article"
    research="mra:portfolio-research"
    dataset="mra:cafeteria-dataset-v2"
    cases=[]
    def check(name,expect,actual):
        need(actual==expect,(name,actual,expect))
        cases.append({"id":name,"outcome":expect})
    def spec(template,*ids):
        return {"scope":SCOPE,"template":template,"refs":list(ids)}
    def status(template,*ids):
        return system.begin(a,spec(template,*ids))[0]
    def task(template="citation-checklist",ids=(dengue,)):
        status,handle=system.begin(a,spec(template,*ids))
        need(status=="draft","Cannot create test task")
        return handle,system.view(a,handle)["digest"]
    def advance(h,p):
        need(system.transition(a,h,p,"verify")=="evidence-checked","Cannot verify test draft")
        need(system.transition(a,h,p,"request-review",100)=="awaiting-review","Cannot request test review")
    for t,refs in (("citation-checklist",[dataset]),("research-outline",[research,dengue]),
                   ("portfolio-update-checklist",[research,dataset]),("collaboration-prep",[dengue])):
        h,p=task(t,refs)
        report=system.view(a,h)
        check(t+":no-execution",False,report["executionAvailable"])
        check(t+":checklist-steps",3,len(report["steps"]))
        check(t+":verified-citations",len(refs),len(report["citations"]))
    check("unknown-template","invalid-draft",status("send-email",dengue))
    check("no-unreviewed-source","unapproved-reference",status("research-outline","mra:unknown"))
    check("duplicate-references","invalid-references",status("research-outline",dengue,dengue))
    check("too-many-references","invalid-references",status("research-outline",dengue,dataset,research))
    check("wrong-reference-type","wrong-reference-kind",status("collaboration-prep",dataset))
    check("no-free-form-request","invalid-draft",system.begin(a,{**spec("research-outline",dengue),"text":"not processed"})[0])
    check("no-private-scope","invalid-draft",system.begin(a,{**spec("research-outline",dengue),"scope":"private"})[0])
    check("untrusted-actor","denied",system.begin(object(),spec("research-outline",dengue))[0])
    h,p=task()
    check("cross-owner-view",None,system.view(b,h))
    class Lookalike:
        def __eq__(self,other):
            return True
    spoof=Lookalike()
    check("equality-claim-is-not-identity",None,system.view(spoof,h))
    other,other_hash=task()
    need(other_hash!=p,"Separate task handles need distinct draft digests")
    check("identical-draft-cannot-borrow-digest","stale-draft",system.transition(a,other,p,"verify"))
    check("malformed-review-clock","invalid-clock",system.transition(a,h,p,"verify",True))
    check("deny-cross-owner-approval","denied",system.transition(b,h,p,"approve"))
    check("deny-owner-self-approval","denied",system.transition(a,h,p,"approve"))
    check("deny-shortcut-to-review","invalid-transition",system.transition(a,h,p,"request-review"))
    check("deny-reviewer-execution","operation-denied",system.transition(rev,h,p,"send-email"))
    advance(h,p)
    check("reviewed-draft","approved-draft",system.transition(rev,h,p,"approve",110))
    check("approval-is-not-execution",False,system.view(a,h)["executionAvailable"])
    check("no-publishing-after-approval","operation-denied",system.transition(rev,h,p,"publish",110))
    check("approval-not-replayable","invalid-transition",system.transition(rev,h,p,"approve",111))
    check("revision-returns-to-draft","draft",system.revise(a,h,p,spec("citation-checklist",dataset)))
    check("old-approval-wont-transfer","stale-draft",system.transition(rev,h,p,"approve",112))
    check("revision-advances",2,system.view(a,h)["revision"])
    h,p=task();advance(h,p)
    check("review-expires-at-boundary","review-expired",system.transition(rev,h,p,"approve",30_100))
    h,p=task();advance(h,p)
    check("decline-closes","declined",system.transition(rev,h,p,"decline",110))
    check("decline-cannot-be-revised","invalid-transition",system.revise(a,h,p,spec("citation-checklist",dataset)))
    h,p=task();advance(h,p)
    check("cancel-while-pending","cancelled",system.transition(a,h,p,"cancel"))
    check("cancelled-approval-denied","invalid-transition",system.transition(rev,h,p,"approve",110))
    approved.pop(dengue)
    check("cancelled-state-stays-terminal-after-withdrawal",{"status":"cancelled"},system.view(a,h))
    check("withdrawal-cannot-reopen-cancelled-task","invalid-transition",
          system.revise(a,h,p,spec("citation-checklist",dataset)))
    approved[dengue]=admitted[dengue]
    h,p=task();advance(h,p)
    approved.pop(dengue)
    check("withdrawal-before-approval","evidence-changed",system.transition(rev,h,p,"approve",110))
    check("withdrawn-reference-not-exposed",{"status":"evidence-changed"},system.view(a,h))
    approved[dengue]=admitted[dengue]
    check("withdrawn-draft-does-not-revive","invalid-transition",system.transition(rev,h,p,"approve",110))
    h,p=task();advance(h,p)
    approved[dengue]=Evidence(dengue,admitted[dengue].kind,admitted[dengue].citation,"changed")
    check("revision-drift-before-approval","evidence-changed",system.transition(rev,h,p,"approve",110))
    return {"schemaVersion":1,"scope":SCOPE,"sideEffects":False,"externalCalls":False,"live":False,
            "templateCount":len(system.templates),"templateDigest":digest(config),"cases":cases}

if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    modes=parser.add_mutually_exclusive_group(required=True)
    modes.add_argument("--check",action="store_true")
    modes.add_argument("--write-report",action="store_true")
    args=parser.parse_args()
    report=build()
    body=json.dumps(report,ensure_ascii=False,sort_keys=True,indent=2)+"\n"
    if args.check:
        if OUT.read_text()!=body:
            raise SystemExit("Phase 18.24 report drift")
    else:
        OUT.write_text(body)
    print("Phase 18.24:",len(report["cases"]),"checks across",report["templateCount"],"draft-only workflows.")
