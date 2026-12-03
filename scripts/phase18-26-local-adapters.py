#!/usr/bin/env python3
"""Verify a scoped local adapter protocol and pinned isolated subprocess."""
import argparse
from dataclasses import dataclass
from hashlib import sha256
import json
from pathlib import Path
import runpy
import subprocess
import sys
from tempfile import TemporaryDirectory

ROOT=Path(__file__).resolve().parents[1]
WORKER=ROOT/"scripts/phase18-26-isolated-worker.py"
CONTRACT=ROOT/"docs/phase18-26-tool-contract.json"
REPORT=ROOT/"quality-artifacts/phase18-26-local-adapters.json"
SCOPE="offline-local-tool-fixture"
REF="reference.get"
CALC="fixture.count-summary"
LIMIT=768
GOLD={
    "counts-a":{"n":3,"sum":15,"min":2,"max":9,"mean":{"numerator":5,"denominator":1}},
    "counts-b":{"n":4,"sum":2,"min":-2,"max":2,"mean":{"numerator":1,"denominator":2}},
}
def canonical(obj):
    return json.dumps(obj,sort_keys=True,ensure_ascii=False,separators=(",",":"),allow_nan=False).encode()
def object_once(pairs):
    result={}
    for key,value in pairs:
        if key in result:
            raise ValueError("Duplicate property")
        result[key]=value
    return result
def no_constant(_):
    raise ValueError("Non-finite JSON value")
def parse(raw):
    if type(raw) is not bytes or not 0<len(raw)<=LIMIT:
        raise ValueError("Invalid wire frame")
    return json.loads(raw.decode("utf-8"),object_pairs_hook=object_once,parse_constant=no_constant)
def exact(obj,fields):
    return type(obj) is dict and set(obj)==set(fields.split())
def valid_text(value):
    return (type(value) is str and 0<len(value)<=80 and value==value.strip() and
            all(c.isascii() and 0x21<=ord(c)<0x7f for c in value))

def check_contract(contract,worker):
    expected={"schemaVersion":1,"scope":SCOPE,"requestByteLimit":LIMIT,"responseByteLimit":LIMIT,
              "isolatedWorker":{"sha256":worker,"timeoutSeconds":2,"cpuSeconds":1,"memoryMiB":128},
              "operations":[REF,CALC],"allowExternalConnections":False,"allowWrites":False,
              "allowCharges":False,"live":False}
    if canonical(contract)!=canonical(expected):
        raise ValueError("Tool policy or worker fingerprint drift")

@dataclass(frozen=True,eq=False)
class Grant:
    op: str
    refs: frozenset

def subprocess_worker(case_id):
    with TemporaryDirectory(prefix="ask-razu-calc-") as cwd:
        child=subprocess.run([sys.executable,"-I","-S","-B",str(WORKER)],cwd=cwd,env={},shell=False,
            input=canonical({"version":1,"caseId":case_id}),capture_output=True,timeout=2,check=False)
    if child.returncode!=0 or child.stderr:
        raise ValueError("Isolated calculation rejected")
    return child.stdout

def reply(code,data=None):
    result={"version":1,"status":code}
    if data is not None:
        result["data"]=data
    return canonical(result)

class Gateway:
    def __init__(self,references,worker=subprocess_worker):
        self.references=dict(references)
        self.worker=worker
        self.reference_principal=Grant(REF,frozenset(self.references))
        self.calculation_principal=Grant(CALC,frozenset(GOLD))
        self.active={self.reference_principal,self.calculation_principal}
    def handle(self,raw,actor):
        if type(actor) is not Grant or actor not in self.active:
            return reply("denied")
        try:
            value=parse(raw)
        except (ValueError,UnicodeError,RecursionError):
            return reply("invalid")
        if (not exact(value,"version scope operation args") or type(value["version"]) is not int or
            value["version"]!=1 or value["scope"]!=SCOPE or not valid_text(value["operation"]) or
            type(value["args"]) is not dict):
            return reply("invalid")
        op=value["operation"]
        if op not in (REF,CALC) or op!=actor.op:
            return reply("denied")
        key="recordId" if op==REF else "caseId"
        if not exact(value["args"],key) or not valid_text(value["args"][key]):
            return reply("invalid")
        ident=value["args"][key]
        if ident not in actor.refs:
            return reply("out-of-scope")
        if op==REF:
            if ident not in self.references:
                return reply("not-available")
            data=self.references[ident]
        else:
            try:
                result=parse(self.worker(ident))
                expected={"version":1,"caseId":ident,"summary":GOLD[ident]}
                if canonical(result)!=canonical(expected):
                    return reply("unverified-output")
                data=result["summary"]
            except subprocess.TimeoutExpired:
                return reply("timed-out")
            except (ValueError,TypeError,OSError,UnicodeError,RecursionError):
                return reply("worker-failed")
        result=reply("ok",data)
        return result if len(result)<=LIMIT else reply("response-limit")

def build():
    contract=json.loads(CONTRACT.read_bytes())
    check_contract(contract,sha256(WORKER.read_bytes()).hexdigest())
    evidence=runpy.run_path(str(ROOT/"scripts/phase18-17-citation-evidence.py"))
    rows,manifest=evidence["evidence_rows"]()
    refs={key:{"kind":row["kind"],"citation":row["portfolioUrl"],"recordId":key,
               "doi":row["identifiers"]["doi"]} for key,row in rows.items() if key in manifest}
    server=Gateway(refs)
    tests=[]
    def frame(op=CALC,**args):
        return canonical({"version":1,"scope":SCOPE,"operation":op,"args":args})
    def test(label,expect,packet,actor=None,*,target=server,answer=None):
        result=parse(target.handle(packet,actor if actor is not None else target.calculation_principal))
        if result!={"version":1,"status":expect,**({"data":answer} if answer is not None else {})}:
            raise ValueError((label,result,expect))
        tests.append({"id":label,"status":expect})
    for case,expected in GOLD.items():
        test("separate-process:"+case,"ok",frame(caseId=case),answer=expected)
    for key,expected in refs.items():
        test("approved-reference:"+key,"ok",frame(REF,recordId=key),server.reference_principal,answer=expected)
    test("untrusted-principal","denied",frame(caseId="counts-a"),object())
    test("principal-shape-is-not-authentication","denied",frame(caseId="counts-a"),Grant(CALC,frozenset(GOLD)))
    test("cross-tool-denial","denied",frame(caseId="counts-a"),server.reference_principal)
    test("blocked-external-operation","denied",frame("external.fetch",recordId="mra:portfolio-research"))
    test("blocked-write-operation","denied",frame("reference.write",recordId="mra:portfolio-research"))
    test("unreviewed-numeric-case","out-of-scope",frame(caseId="unknown"))
    test("unreviewed-reference","out-of-scope",frame(REF,recordId="mra:unknown"),server.reference_principal)
    test("unapproved-input-payload","invalid",frame(caseId="counts-a",values=[4,9]))
    test("reject-file-path-argument","invalid",frame(REF,recordId="mra:portfolio-research",path="unused"),server.reference_principal)
    test("duplicate-key","invalid",b'{"version":1,"version":1}')
    duplicate=frame(caseId="counts-a").replace(b'"caseId":"counts-a"',b'"caseId":"counts-a","caseId":"counts-a"')
    test("nested-duplicate-key","invalid",duplicate)
    test("bad-utf8","invalid",b'\xff')
    test("oversize-frame","invalid",b' '*769)
    test("boolean-version","invalid",frame(caseId="counts-a").replace(b'"version":1',b'"version":true'))
    test("nonfinite-json","invalid",frame(caseId="counts-a").replace(b'"version":1',b'"version":NaN'))
    test("wrong-scope","invalid",frame(caseId="counts-a").replace(SCOPE.encode(),b"private"))
    test("capability-revocation","denied",frame(caseId="counts-a"),server.calculation_principal,
         target=Gateway(refs))
    revoked=Gateway(refs)
    revoked.active.remove(revoked.calculation_principal)
    test("revoked-principal","denied",frame(caseId="counts-a"),revoked.calculation_principal,target=revoked)
    unavailable=Gateway(refs)
    unavailable.references.clear()
    test("reference-missing-after-grant","not-available",frame(REF,recordId="mra:portfolio-research"),
         unavailable.reference_principal,target=unavailable)
    bloated=Gateway({**refs,"mra:portfolio-research":{"citation":"x"*800}})
    test("bounded-response","response-limit",frame(REF,recordId="mra:portfolio-research"),
         bloated.reference_principal,target=bloated)
    calls=[]
    def late(case):
        calls.append(case)
        raise subprocess.TimeoutExpired("fixture-worker",2)
    test("timeout-no-retry","timed-out",frame(caseId="counts-a"),target=Gateway(refs,late))
    if calls!=["counts-a"]:
        raise ValueError("Timeout path retried")
    test("changed-child-summary","unverified-output",frame(caseId="counts-a"),target=Gateway(refs,
        lambda _ : canonical({"version":1,"caseId":"counts-a","summary":{**GOLD["counts-a"],"sum":999}})))
    test("unexpected-worker-output-field","unverified-output",frame(caseId="counts-a"),target=Gateway(refs,
        lambda _ : canonical({"version":1,"caseId":"counts-a","summary":GOLD["counts-a"],"extra":1})))
    test("malformed-worker-output","worker-failed",frame(caseId="counts-a"),target=Gateway(refs,lambda _: b"not JSON"))
    for changes in ({"allowWrites":True},{"allowExternalConnections":True},{"allowCharges":True},{"schemaVersion":True}):
        try:
            check_contract({**contract,**changes},contract["isolatedWorker"]["sha256"])
        except ValueError:
            tests.append({"id":"policy-fail-closed:"+next(iter(changes)),"status":"denied"})
        else:
            raise ValueError("Unsafe policy accepted")
    try:
        check_contract(contract,"0"*64)
    except ValueError:
        tests.append({"id":"worker-fingerprint-drift","status":"denied"})
    else:
        raise ValueError("Mismatched worker accepted")
    return {"schemaVersion":1,"scope":SCOPE,"live":False,"networkCalls":0,"chargedCents":0,
            "contractDigest":sha256(CONTRACT.read_bytes()).hexdigest(),"checks":tests}

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    modes=p.add_mutually_exclusive_group(required=True)
    modes.add_argument("--check",action="store_true")
    modes.add_argument("--write-report",action="store_true")
    args=p.parse_args()
    result=build()
    report=json.dumps(result,ensure_ascii=False,sort_keys=True,indent=2)+"\n"
    if args.check:
        if REPORT.read_text()!=report:
            raise SystemExit("Phase 18.26 report drift")
    else:
        REPORT.write_text(report)
    print("Phase 18.26:",len(result["checks"]),"offline adapter and isolation checks.")
