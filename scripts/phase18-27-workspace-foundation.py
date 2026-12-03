#!/usr/bin/env python3
"""Disabled-by-default workspace design, tested only in memory with invented records."""
import argparse
from collections import Counter
from dataclasses import dataclass,replace
from hashlib import sha256
import json
from pathlib import Path
from types import MappingProxyType

ROOT=Path(__file__).resolve().parents[1]
FILE=ROOT/"docs/phase18-27-workspace-policy.json"
OUT=ROOT/"quality-artifacts/phase18-27-workspace-foundation.json"
FIXTURE=object()
ROLES={
    "viewer":("project.summary","record.read"),
    "drafter":("project.summary","record.read","task.draft","task.read-own"),
    "reviewer":("project.summary","record.read","task.read-review","task.review"),
    "steward":("project.summary","record.read","record.review-state"),
}
EXPECTED={"schemaVersion":1,"mode":"synthetic-workspace-fixture","liveEnabled":False,
          "publicRoutes":False,"realIdentityProvider":False,"privateDataConnection":False,
          "networkIntegrations":False,"scheduledWork":False,"chargedCents":0,
          "futureInitialRelease":"owner-only-requires-separate-approval",
          "roles":{k:list(v) for k,v in ROLES.items()}}
ACTIONS={"project.summary":"","record.read":"record","task.draft":"record revision purpose",
         "task.read-own":"task","task.read-review":"task","task.review":"task revision decision",
         "record.review-state":"record revision decision"}
PURPOSES=frozenset({"check-metadata","check-source-rights"})
STEWARDSHIP=frozenset({"review-needed","reviewed"})

def canonical(x):
    return json.dumps(x,sort_keys=True,separators=(",",":"),allow_nan=False).encode()
def validate_policy(p):
    if canonical(p)!=canonical(EXPECTED):
        raise ValueError("Unexpected private workspace policy")

@dataclass(frozen=True,eq=False)
class Grant:
    subject: object
    project: str
    role: str
    expires: int

@dataclass(frozen=True)
class Record:
    id: str
    project: str
    revision: int
    label: str
    approved: bool=True

@dataclass
class Task:
    id: str
    project: str
    record: str
    revision: int
    purpose: str
    requester: object
    status: str="awaiting-review"

def small_key(x):
    return type(x) is str and 0<len(x)<=64 and all(ch.isascii() and (ch.isalnum() or ch in "-:.") for ch in x)
def count_time(x):
    return type(x) is int and 0<=x<2**53

class Workspace:
    def __init__(self,policy,activation=None):
        validate_policy(policy)
        self.enabled=activation is FIXTURE
        self.owner=object()
        self.allowed=MappingProxyType({role:frozenset(perms) for role,perms in ROLES.items()})
        self.projects=frozenset({"fixture-lantern","fixture-maple"})
        self.records={
            "fixture:ledger":Record("fixture:ledger","fixture-lantern",1,"Invented lantern ledger"),
            "fixture:catalogue":Record("fixture:catalogue","fixture-maple",2,"Invented maple catalogue"),
            "fixture:unchecked":Record("fixture:unchecked","fixture-lantern",1,"Invented unapproved record",False),
        }
        self.tasks={}
        self.stewardship={}
        self.grants=set()
        self.audit=Counter()
    def issue(self,owner,subject,project,role,expires):
        if (not self.enabled or owner is not self.owner or type(subject) is not object or
            type(project) is not str or type(role) is not str or project not in self.projects or
            role not in self.allowed or not count_time(expires) or not expires):
            return None
        grant=Grant(subject,project,role,expires)
        self.grants.add(grant)
        return grant
    def revoke(self,owner,grant):
        if owner is not self.owner or type(grant) is not Grant or grant not in self.grants:
            return False
        self.grants.remove(grant)
        return True
    def deactivate(self,actor):
        if actor is not self.owner:
            return False
        self.enabled=False
        self.grants.clear()
        return True
    def output(self,code,data=None):
        self.audit[code]+=1  # fixed outcome code, not identifiers or query text
        return {"status":code} if data is None else {"status":code,"data":data}
    def approved(self,key,project):
        row=self.records.get(key)
        return row if row and row.approved and row.project==project else None
    def handle(self,grant,body,now):
        if not self.enabled:
            return self.output("offline")
        if type(grant) is not Grant or grant not in self.grants or not count_time(now) or now>=grant.expires:
            return self.output("denied")
        if (type(body) is not dict or set(body)!={"operation","project","args"} or
            not small_key(body["operation"]) or not small_key(body["project"]) or type(body["args"]) is not dict):
            return self.output("invalid")
        op,project,args=body["operation"],body["project"],body["args"]
        if grant.project!=project or op not in self.allowed[grant.role]:
            return self.output("denied")
        if set(args)!=set(ACTIONS[op].split()) or any(
                (type(value) is not int or value<1) if key=="revision" else not small_key(value)
                for key,value in args.items()):
            return self.output("invalid")
        if op=="project.summary":
            return self.output("ok",{"project":project,"approvedCount":sum(
                row.project==project and row.approved for row in self.records.values())})
        if op in {"record.read","task.draft","record.review-state"}:
            row=self.approved(args["record"],project)
            if row is None:
                return self.output("not-available")
            if op=="record.read":
                return self.output("ok",{"id":row.id,"title":row.label,"revision":row.revision})
            if row.revision!=args["revision"]:
                return self.output("stale")
            if op=="record.review-state":
                if args["decision"] not in STEWARDSHIP:
                    return self.output("invalid")
                self.stewardship[(row.project,row.id,row.revision)]=args["decision"]
                return self.output("review-state-recorded")
            if args["purpose"] not in PURPOSES:
                return self.output("invalid")
            ident=f"fixture-task-{len(self.tasks)+1}"
            self.tasks[ident]=Task(ident,project,row.id,row.revision,args["purpose"],grant.subject)
            return self.output("drafted",{"task":ident,"status":"awaiting-review"})
        task=self.tasks.get(args["task"])
        if (not task or task.project!=project or
            (op=="task.read-own" and task.requester is not grant.subject)):
            return self.output("not-available")
        current=self.approved(task.record,project)
        if not current or current.revision!=task.revision:
            task.status="evidence-changed"
            return self.output("stale")
        if op in {"task.read-own","task.read-review"}:
            return self.output("ok",{"task":task.id,"purpose":task.purpose,"status":task.status})
        if task.requester is grant.subject:
            return self.output("denied")
        if args["decision"] not in {"approve-draft","decline"}:
            return self.output("invalid")
        if args["revision"]!=task.revision or task.status!="awaiting-review":
            return self.output("stale")
        task.status="reviewed-draft" if args["decision"]=="approve-draft" else "declined"
        return self.output(task.status)

def build():
    policy=json.loads(FILE.read_bytes())
    validate_policy(policy)
    cold=Workspace(policy)
    warm=Workspace(policy,FIXTURE)
    s1,s2,s3=object(),object(),object()
    p,q="fixture-lantern","fixture-maple"
    viewer=warm.issue(warm.owner,s1,p,"viewer",100)
    drafter=warm.issue(warm.owner,s1,p,"drafter",100)
    reviewer=warm.issue(warm.owner,s2,p,"reviewer",100)
    same=warm.issue(warm.owner,s1,p,"reviewer",100)
    steward=warm.issue(warm.owner,s3,p,"steward",100)
    other=warm.issue(warm.owner,s2,q,"reviewer",100)
    test=[]
    def call(label,want,grant,operation,project=p,stamp=10,target=warm,expected=None,**args):
        result=target.handle(grant,{"operation":operation,"project":project,"args":args},stamp)
        desired={"status":want,**({"data":expected} if expected is not None else {})}
        if result!=desired:
            raise ValueError((label,result,desired))
        test.append({"id":label,"result":want})
        return result
    call("default-off","offline",viewer,"project.summary",target=cold)
    if cold.issue(cold.owner,s1,p,"viewer",100) is not None:
        raise ValueError("Disabled workspace issued a grant")
    call("viewer-summary-scoped","ok",viewer,"project.summary",expected={"project":p,"approvedCount":1})
    call("viewer-record-projection","ok",viewer,"record.read",record="fixture:ledger",
         expected={"id":"fixture:ledger","title":"Invented lantern ledger","revision":1})
    call("denied-cross-project-grant","denied",viewer,"project.summary",project=q)
    call("cross-project-record-hidden","not-available",viewer,"record.read",record="fixture:catalogue")
    call("unapproved-record-hidden","not-available",viewer,"record.read",record="fixture:unchecked")
    call("nonexistent-record-equivalent","not-available",viewer,"record.read",record="fixture:unknown")
    call("anonymous-denied","denied",None,"project.summary")
    call("shaped-grant-not-identity","denied",replace(viewer),"project.summary")
    call("expired-at-boundary","denied",viewer,"project.summary",stamp=100)
    call("invalid-clock","denied",viewer,"project.summary",stamp=True)
    call("caller-role-ignored","invalid",viewer,"record.read",record="fixture:ledger",role="admin")
    call("no-privileged-activation","denied",viewer,"workspace.activate")
    call("no-publishing-permission","denied",steward,"record.publish",record="fixture:ledger")
    call("no-network-sync","denied",steward,"record.sync",record="fixture:ledger")
    call("viewer-cannot-draft","denied",viewer,"task.draft",record="fixture:ledger",revision=1,purpose="check-metadata")
    call("draft-not-freeform","invalid",drafter,"task.draft",record="fixture:ledger",revision=1,purpose="send-email")
    call("stale-input-revision","stale",drafter,"task.draft",record="fixture:ledger",revision=2,purpose="check-metadata")
    base={"record":"fixture:ledger","revision":1,"purpose":"check-metadata"}
    def draft(label,expected_id):
        return call(label,"drafted",drafter,"task.draft",expected={"task":expected_id,"status":"awaiting-review"},**base)["data"]["task"]
    first=draft("draft-uses-approved-record","fixture-task-1")
    call("requester-sees-task","ok",drafter,"task.read-own",task=first,
         expected={"task":first,"purpose":"check-metadata","status":"awaiting-review"})
    peer=warm.issue(warm.owner,s3,p,"drafter",100)
    call("other-drafter-cannot-read","not-available",peer,"task.read-own",task=first)
    call("other-project-review-hidden","not-available",other,"task.read-review",project=q,task=first)
    call("reviewer-sees-assigned-project","ok",reviewer,"task.read-review",task=first,
         expected={"task":first,"purpose":"check-metadata","status":"awaiting-review"})
    call("same-identity-two-roles-cannot-self-approve","denied",same,"task.review",task=first,revision=1,decision="approve-draft")
    call("human-review-records-draft-only","reviewed-draft",reviewer,"task.review",task=first,revision=1,decision="approve-draft")
    call("review-cannot-repeat","stale",reviewer,"task.review",task=first,revision=1,decision="approve-draft")
    declined=draft("draft-for-independent-decline","fixture-task-2")
    call("reviewer-may-decline","declined",reviewer,"task.review",task=declined,revision=1,decision="decline")
    call("declined-task-cannot-be-approved","stale",reviewer,"task.review",task=declined,revision=1,decision="approve-draft")
    call("steward-marks-private-review-state","review-state-recorded",steward,"record.review-state",
         record="fixture:ledger",revision=1,decision="review-needed")
    call("reviewer-cannot-administer-metadata","denied",reviewer,"record.review-state",
         record="fixture:ledger",revision=1,decision="reviewed")
    if warm.records["fixture:ledger"].revision!=1 or len(warm.stewardship)!=1:
        raise ValueError("Fixture authored a canonical change")
    second=draft("draft-before-record-change","fixture-task-3")
    warm.records["fixture:ledger"]=replace(warm.records["fixture:ledger"],revision=2)
    call("record-change-blocks-review","stale",reviewer,"task.review",task=second,revision=1,decision="approve-draft")
    warm.records["fixture:ledger"]=replace(warm.records["fixture:ledger"],revision=1)
    call("restoring-evidence-does-not-revive-review","stale",reviewer,"task.review",task=second,
         revision=1,decision="approve-draft")
    warm.records["fixture:ledger"]=replace(warm.records["fixture:ledger"],approved=False)
    call("withdrawn-record-unreadable","not-available",viewer,"record.read",record="fixture:ledger")
    if warm.revoke(s2,viewer) or not warm.revoke(warm.owner,viewer):
        raise ValueError("Revocation authority failure")
    call("revoked-grant-denied","denied",viewer,"project.summary")
    if warm.deactivate(s1) or not warm.deactivate(warm.owner):
        raise ValueError("Disable authority failure")
    call("emergency-disable-clears-capabilities","offline",drafter,"project.summary")
    if warm.grants or sum(warm.audit.values())+sum(cold.audit.values())!=len(test):
        raise ValueError("Audit or disable invariant failure")
    for change in ({"liveEnabled":True},{"privateDataConnection":True},{"realIdentityProvider":True},
                   {"publicRoutes":True},{"chargedCents":1},{"scheduledWork":True}):
        try:
            validate_policy({**policy,**change})
        except ValueError:
            test.append({"id":"blocked-policy:"+next(iter(change)),"result":"denied"})
        else:
            raise ValueError("Unsafe configuration accepted")
    audit=dict(sorted((warm.audit+cold.audit).items()))
    return {"schemaVersion":1,"scope":policy["mode"],"live":False,"realRecordsConnected":False,
            "chargedCents":0,"policySha256":sha256(FILE.read_bytes()).hexdigest(),
            "auditOutcomeCounts":audit,"checks":test}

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
            raise SystemExit("Phase 18.27 report drift")
    else:
        OUT.write_text(body)
    print("Phase 18.27:",len(report["checks"]),"synthetic workspace checks; no live activation.")
