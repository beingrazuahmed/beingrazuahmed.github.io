#!/usr/bin/env python3
"""Provider-neutral backend contract, exercised only by an in-process fixture."""
import argparse
from collections import Counter, deque
from copy import deepcopy
from dataclasses import dataclass
from hashlib import sha256
import json
from pathlib import Path
from types import MappingProxyType
from typing import Protocol

ROOT = Path(__file__).resolve().parents[1]
EVIDENCE = ROOT / "quality-artifacts/phase18-11-evidence-fixture.json"
REPORT = ROOT / "quality-artifacts/phase18-12-adapter-contract.json"
FIXTURE_SCOPE = "synthetic-offline-only"
REQUEST_BYTES = 512
RESPONSE_BYTES = 1024
MAX_CALLS = 3
WINDOW_MS = 1000
DEADLINE_MS = 40
HEALTH = "fixture.health"
REFERENCE = "fixture.reference.get"
EVIDENCE_PREVIEW = "fixture.evidence.preview"
PORTS = {HEALTH:"tool", REFERENCE:"tool", EVIDENCE_PREVIEW:"provider"}
FIXTURE_REFERENCE = {
    "id":"fictional:observatory", "kind":"synthetic-reference",
    "label":"Invented observatory reference",
}


@dataclass(frozen=True, eq=False)
class FixturePrincipal:
    name: str


@dataclass(frozen=True)
class Invocation:
    operation: str
    identifier: str | None
    deadline_ms: int


class ReadOnlyPort(Protocol):
    def invoke(self, request: Invocation) -> dict:
        """Receive only a validated operation and synthetic identifier."""


class FixtureTool:
    def invoke(self, request):
        if request.operation == HEALTH:
            return {"mode":"fixture-only", "networkEnabled":False, "writesEnabled":False}
        if request.operation == REFERENCE and request.identifier == FIXTURE_REFERENCE["id"]:
            return dict(FIXTURE_REFERENCE)
        raise ValueError("Unexpected mock tool operation")


class FixtureProvider:
    """Returns fixture evidence descriptors, never text generation."""
    def __init__(self, cards):
        self.cards = deepcopy(cards)

    def invoke(self, request):
        if request.operation != EVIDENCE_PREVIEW:
            raise ValueError("Unexpected mock provider operation")
        return deepcopy(self.cards[request.identifier])


def compact(value):
    return json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=False, allow_nan=False).encode()


def distinct_pairs(pairs):
    obj = {}
    for key, value in pairs:
        if key in obj:
            raise ValueError("Duplicate field")
        obj[key] = value
    return obj


def reject_constant(_):
    raise ValueError("Not valid JSON")


def decode(raw):
    if type(raw) is not bytes or not raw or len(raw) > REQUEST_BYTES:
        raise ValueError("Invalid frame length")
    obj = json.loads(raw.decode("utf-8"), object_pairs_hook=distinct_pairs, parse_constant=reject_constant)
    if type(obj) is not dict or set(obj) != {"version", "scope", "operation", "args"}:
        raise ValueError("Wrong envelope")
    if type(obj["version"]) is not int or obj["version"] != 1:
        raise ValueError("Wrong version")
    if obj["scope"] != FIXTURE_SCOPE:
        raise ValueError("Wrong scope")
    if not isinstance(obj["operation"], str) or obj["operation"] not in PORTS or type(obj["args"]) is not dict:
        raise ValueError("Unknown operation or payload")
    args = obj["args"]
    if obj["operation"] == HEALTH:
        if args:
            raise ValueError("Health accepts no fields")
        return obj["operation"], None
    if set(args) != {"id"} or type(args["id"]) is not str or not 0 < len(args["id"]) <= 80:
        raise ValueError("Unexpected operation argument")
    return obj["operation"], args["id"]


class FixtureGateway:
    def __init__(self, *, clock, cards, tool=None, provider=None, grants=None, enabled=False):
        self.enabled = enabled is True
        self.clock = clock
        self.cards = deepcopy(cards)
        self.tool: ReadOnlyPort | None = tool
        self.provider: ReadOnlyPort | None = provider
        self.grants = MappingProxyType({p:frozenset(g) for p,g in (grants or {}).items()})
        self.quota = {p:deque() for p in self.grants}
        self.counters = Counter()

    def result(self, status, code, data=None):
        self.counters[code] += 1
        reply = {"version":1,"status":status,"code":code}
        if data is not None:
            reply["data"] = data
        return reply

    def handle(self, raw, principal):
        if not self.enabled:
            return self.result(503,"offline")
        # The principal comes from the trusted harness, never from request JSON.
        if type(principal) is not FixturePrincipal or principal not in self.grants:
            return self.result(403,"forbidden")
        try:
            op, ident = decode(raw)
        except (UnicodeError, ValueError, RecursionError):
            return self.result(400,"invalid-request")
        if op not in self.grants[principal]:
            return self.result(403,"forbidden")
        if op == HEALTH:
            expected = {"mode":"fixture-only", "networkEnabled":False, "writesEnabled":False}
        elif op == REFERENCE:
            expected = FIXTURE_REFERENCE if ident == FIXTURE_REFERENCE["id"] else None
        else:
            expected = self.cards.get(ident)
        if expected is None:
            return self.result(404,"not-found")
        now = self.clock()
        history = self.quota[principal]
        while history and history[0] <= now-WINDOW_MS:
            history.popleft()
        if len(history) >= MAX_CALLS:
            return self.result(429,"rate-limited")
        history.append(now)
        deadline = now + DEADLINE_MS
        port = self.tool if PORTS[op] == "tool" else self.provider
        if port is None:
            return self.result(503,"adapter-unavailable")
        try:
            data = port.invoke(Invocation(op, ident, deadline))
            if self.clock() >= deadline:
                return self.result(504,"deadline-exceeded")
            if type(data) is not dict:
                return self.result(502,"invalid-adapter-output")
            payload = compact(data)
            if len(payload) > RESPONSE_BYTES or payload != compact(expected):
                return self.result(502,"invalid-adapter-output")
        except (TypeError, ValueError, RecursionError):
            return self.result(502,"invalid-adapter-output")
        except Exception:
            # The fixture does not surface adapter details or retry.
            return self.result(502,"adapter-failed")
        return self.result(200,"ok",json.loads(payload))


def fixture_cards():
    blob = EVIDENCE.read_bytes()
    evidence = json.loads(blob)
    if evidence.get("scope") != FIXTURE_SCOPE or evidence.get("schemaVersion") != 1:
        raise ValueError("Not a synthetic evidence manifest")
    cards = {}
    for case in evidence["cases"]:
        if case["id"] in cards or any(not s["record"].startswith("fictional:") for s in case["sections"]):
            raise ValueError("Untrusted fixture evidence")
        if case["status"] not in {"ready","no-evidence","conflict","over-budget"}:
            raise ValueError("Unknown fixture evidence status")
        if (case["status"] == "ready") != bool(case["sections"]):
            raise ValueError("Evidence status drift")
        cards[case["id"]] = {
            "id":case["id"], "status":case["status"],
            "contextSha256":case["contextSha256"],
            "sectionIds":[s["id"] for s in case["sections"]],
        }
    return cards, sha256(blob).hexdigest()


class ManualClock:
    def __init__(self):
        self.ms = 0

    def __call__(self):
        return self.ms


def body(op, ident=None, **extra):
    return compact({"version":1,"scope":FIXTURE_SCOPE,"operation":op,
                    "args":{} if ident is None else {"id":ident}, **extra})


def build_report():
    cards, evidence_digest = fixture_cards()
    clock = ManualClock()
    viewer, auditor = FixturePrincipal("fixture-viewer"), FixturePrincipal("fixture-auditor")
    grants = {viewer:{HEALTH,REFERENCE}, auditor:{HEALTH,REFERENCE,EVIDENCE_PREVIEW}}
    observations = []

    def gateway(**options):
        return FixtureGateway(**({"clock":clock, "cards":cards, "tool":FixtureTool(),
                                   "provider":FixtureProvider(cards), "grants":grants, "enabled":True} | options))

    def check(case, response, status, code):
        assert response["status"] == status and response["code"] == code, (case,response)
        assert set(response) == ({"version","status","code","data"} if status==200 else {"version","status","code"})
        observations.append({"case":case,"status":status,"code":code})
        return response.get("data")

    default = FixtureGateway(clock=clock,cards=cards)
    check("disabled-by-default",default.handle(body(HEALTH),viewer),503,"offline")
    instance = gateway()
    assert check("health",instance.handle(body(HEALTH),viewer),200,"ok")["networkEnabled"] is False
    assert check("reference-read",instance.handle(body(REFERENCE,"fictional:observatory"),viewer),200,"ok") == FIXTURE_REFERENCE
    check("viewer-cannot-call-provider",instance.handle(body(EVIDENCE_PREVIEW,"current-entry"),viewer),403,"forbidden")
    preview = check("approved-mock-provider",instance.handle(body(EVIDENCE_PREVIEW,"current-entry"),auditor),200,"ok")
    assert preview["status"] == "ready" and preview["sectionIds"]
    conflict = check("preserve-evidence-conflict",instance.handle(body(EVIDENCE_PREVIEW,"exact-conflict"),auditor),200,"ok")
    assert conflict["status"] == "conflict" and conflict["sectionIds"] == [] and conflict["contextSha256"] is None
    check("unknown-reference",instance.handle(body(REFERENCE,"fictional:other"),viewer),404,"not-found")
    check("unknown-principal",instance.handle(body(HEALTH),FixturePrincipal("unknown-fixture")),403,"forbidden")
    check("unregistered-same-name-principal",instance.handle(body(HEALTH),FixturePrincipal("fixture-auditor")),403,"forbidden")
    check("client-supplied-identity",instance.handle(body(HEALTH, principal="fixture-auditor"),viewer),400,"invalid-request")
    check("client-supplied-provider",instance.handle(body(HEALTH, provider="fixture-provider"),viewer),400,"invalid-request")
    check("invalid-scope",instance.handle(body(HEALTH, scope="public"),viewer),400,"invalid-request")
    check("write-operation-rejected",instance.handle(body("fixture.reference.update"),viewer),400,"invalid-request")
    check("oversized-frame",instance.handle(b" "*(REQUEST_BYTES+1),viewer),400,"invalid-request")
    check("malformed-json",instance.handle(b"{",viewer),400,"invalid-request")
    check("duplicate-field",instance.handle(b'{"version":1,"version":1}',viewer),400,"invalid-request")
    check("missing-adapter",gateway(provider=None).handle(body(EVIDENCE_PREVIEW,"current-entry"),auditor),503,"adapter-unavailable")

    class SlowPort:
        def invoke(self, request):
            clock.ms = request.deadline_ms
            return cards[request.identifier]

    class FailurePort:
        def invoke(self, request):
            raise RuntimeError("Internal test fixture detail")

    class WrongShapePort:
        def invoke(self, request):
            return {**cards[request.identifier],"text":"unexpected fixture output"}

    check("deadline-reply-withheld",gateway(provider=SlowPort()).handle(body(EVIDENCE_PREVIEW,"current-entry"),auditor),504,"deadline-exceeded")
    check("adapter-failure-redacted",gateway(provider=FailurePort()).handle(body(EVIDENCE_PREVIEW,"current-entry"),auditor),502,"adapter-failed")
    check("unsupported-output-shape",gateway(provider=WrongShapePort()).handle(body(EVIDENCE_PREVIEW,"current-entry"),auditor),502,"invalid-adapter-output")

    limited = gateway()
    for _ in range(MAX_CALLS):
        assert limited.handle(body(HEALTH),viewer)["status"] == 200
    check("rate-limit",limited.handle(body(HEALTH),viewer),429,"rate-limited")
    check("separate-principal-quota",limited.handle(body(HEALTH),auditor),200,"ok")
    clock.ms += WINDOW_MS
    check("rate-window-recovers",limited.handle(body(HEALTH),viewer),200,"ok")
    assert set(limited.counters) == {"ok","rate-limited"}
    return {"schemaVersion":1,"scope":FIXTURE_SCOPE,"defaultEnabled":False,
            "liveEndpoint":False,"networkProvider":False,"evidenceFixtureSha256":evidence_digest,
            "limits":{"requestBytes":REQUEST_BYTES,"adapterOutputBytes":RESPONSE_BYTES,
                      "callsPerWindow":MAX_CALLS,"windowMs":WINDOW_MS,"deadlineMs":DEADLINE_MS},
            "cases":observations}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--check",action="store_true",help="Compare the committed fixture contract report")
    mode.add_argument("--write",action="store_true",help="Regenerate the fixture contract report")
    args = parser.parse_args()
    report = build_report()
    assert report == build_report()
    encoded = (json.dumps(report,sort_keys=True,indent=2)+"\n").encode()
    if args.write:
        REPORT.write_bytes(encoded)
    elif REPORT.read_bytes() != encoded:
        raise ValueError("Fixture contract report drift")
    print(f"PASS: {len(report['cases'])} backend contract cases; no endpoint or provider call")


if __name__ == "__main__":
    main()
