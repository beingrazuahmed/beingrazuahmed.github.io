"""Offline comparison of direct and milestone-gated academic draft workflows."""
import argparse
from dataclasses import replace
from hashlib import sha256
import json
from pathlib import Path
import runpy

ROOT = Path(__file__).resolve().parents[1]
REPORT = ROOT / "quality-artifacts/phase18-35-integrated-trials.json"
MODULES = (
    "phase18-27-workspace-foundation.py",
    "phase18-30-academic-writing.py",
    "phase18-31-research-operations.py",
)
W, A, M = [runpy.run_path(str(ROOT / "scripts" / name)) for name in MODULES]
PROJECT = "fixture-lantern"
OTHER = "fixture-maple"


class Trial:
    def __init__(self):
        policy = json.loads((ROOT / "docs/phase18-27-workspace-policy.json").read_text())
        self.workspace = W["Workspace"](policy, W["FIXTURE"])
        owner = self.workspace.owner
        self.author, self.reviewer = object(), object()
        self.grants = {
            "author": self.workspace.issue(owner, self.author, PROJECT, "drafter", 50),
            "reviewer": self.workspace.issue(owner, self.reviewer, PROJECT, "reviewer", 50),
            "self-reviewer": self.workspace.issue(owner, self.author, PROJECT, "reviewer", 50),
            "viewer": self.workspace.issue(owner, object(), PROJECT, "viewer", 50),
            "other-reviewer": self.workspace.issue(owner, self.reviewer, OTHER, "reviewer", 50),
        }
        samples, drafts = A["fixtures"]()
        self.evidence = {k: replace(v, project=PROJECT) for k, v in samples.items()}
        self.drafts = {k: replace(v, project=PROJECT) for k, v in drafts.items()}
        self.task = None
        self.draft = None
        self.receipts = {}
        self.operations = []
        self.time = 10

    def call(self, who, operation, want, project=PROJECT, **args):
        self.operations.append(operation)
        response = self.workspace.handle(self.grants.get(who), {
            "operation": operation, "project": project, "args": args,
        }, self.time)
        if response["status"] != want:
            raise ValueError(f"expected {want}, received {response['status']}")
        return response.get("data", {})

    def prepare(self, kind, route="direct", ready=True):
        draft = self.drafts[kind]
        if route == "milestone":
            Task = M["Task"]
            source = Task("verify-source", PROJECT, "evidence",
                          state="completed" if ready else "planned",
                          reviewed_revision=1 if ready else None)
            handoff = Task("draft", PROJECT, "review", ("verify-source",))
            state = M["inspect"](PROJECT, [handoff, source])["tasks"]["draft"]
            self.operations.append("milestone.inspect")
            if state["state"] != "ready":
                raise ValueError("draft blocked by unfinished prerequisite")
        elif route != "direct":
            raise ValueError("unknown route")
        self.task = self.call("author", "task.draft", "drafted", record="fixture:ledger",
                              revision=1, purpose="check-metadata")["task"]
        self.draft = draft
        return self.task

    def review(self, who="reviewer", decision="approve"):
        # Tie the academic snapshot to an independent workspace-authorized review,
        # then record the receipt only after the workspace grants the transition.
        who_id = "toy-author" if who == "self-reviewer" else "toy-reviewer"
        self.call(who, "task.read-review", "ok", task=self.task)
        response = A["review"](self.draft, self.evidence, who_id, {PROJECT}, decision)
        want = "reviewed-draft" if decision == "approve" else "declined"
        self.call(who, "task.review", want, task=self.task, revision=1,
                  decision="approve-draft" if decision == "approve" else "decline")
        self.receipts[self.draft.id] = response

    def preview(self):
        current = self.call("reviewer", "task.read-review", "ok", task=self.task)
        if current["status"] != "reviewed-draft":
            raise ValueError("workspace review required")
        return A["preview"](self.draft, self.evidence, self.receipts, {"toy-reviewer": {PROJECT}})


def audit():
    checks = []
    results = []

    def check(name, condition):
        if not condition:
            raise ValueError(name)
        checks.append(name)

    def denied(name, fn, *args, **kwargs):
        try:
            fn(*args, **kwargs)
        except ValueError:
            checks.append(name)
        else:
            raise ValueError(name)

    for kind in ("manuscript-outline", "revision-response", "coauthor-update"):
        compare = {}
        for route in ("direct", "milestone"):
            trial = Trial()
            trial.prepare(kind, route)
            denied(f"{kind}/{route}: pre-review preview blocked", trial.preview)
            trial.review()
            result = trial.preview()
            check(f"{kind}/{route}: output remains an unsent draft",
                  result["label"] == "Reviewed draft only; not sent or submitted")
            compare[route] = result
            results.append({"artifact": kind, "route": route,
                            "sections": len(result["sections"]), "workflow_steps": len(trial.operations),
                            "artifact_sha256": A["digest"](result)})
        check(f"{kind}: both routes yield identical reviewed content",
              compare["direct"] == compare["milestone"])

    t = Trial()
    denied("pending evidence blocks milestone route before drafting",
           t.prepare, "manuscript-outline", "milestone", False)
    check("blocked route creates no task", t.task is None and not t.workspace.tasks)
    denied("unsupported route has no fallback to unrestricted action",
           t.prepare, "manuscript-outline", "arbitrary")
    t.prepare("manuscript-outline")
    denied("viewer cannot review", t.review, "viewer")
    denied("cross-project reviewer cannot review", t.review, "other-reviewer")
    denied("same identity cannot approve even with both roles", t.review, "self-reviewer")
    check("blocked reviews produced no academic review receipt", not t.receipts)
    t.review()
    initial = t.preview()
    t.evidence["result"] = replace(t.evidence["result"], revision=2)
    denied("source revision invalidates the reviewed artifact", t.preview)
    t.evidence["result"] = replace(t.evidence["result"], revision=1)
    t.draft = A["revise"](t.draft, t.draft.evidence_ids)
    denied("new draft revision needs review even with identical prose", t.preview)
    t.draft = replace(t.draft, revision=1)
    check("same exact version matches the original fixture",
          t.preview() == initial)
    t.workspace.revoke(t.workspace.owner, t.grants["reviewer"])
    denied("revoked workspace grant blocks even a previously valid receipt", t.preview)

    u = Trial()
    u.prepare("revision-response")
    u.review(decision="changes-requested")
    denied("requested changes do not permit export", u.preview)
    denied("a completed review cannot be silently overwritten", u.review)
    check("rejected overwrite did not replace original decision",
          u.receipts[u.draft.id].decision == "changes-requested")
    n = Trial()
    n.prepare("coauthor-update")
    n.review()
    n.time = 50
    denied("expired grant blocks the preview at boundary", n.preview)
    n.time = 10
    n.workspace.deactivate(n.workspace.owner)
    denied("workspace kill switch blocks existing draft access", n.preview)
    check("disabled workspace cannot grant new access",
          n.workspace.issue(n.workspace.owner, object(), PROJECT, "viewer", 99) is None)

    cold = W["Workspace"](json.loads((ROOT / "docs/phase18-27-workspace-policy.json").read_text()))
    check("default workspace is off", not cold.enabled)
    check("comparison uses fixed local workflows only",
          {r["route"] for r in results} == {"direct", "milestone"})
    return {"phase": "18.35", "data": "invented academic workflows only", "trials": results,
            "checks": checks, "checks_passed": len(checks),
            "real_agents": 0, "live_model_calls": 0, "external_actions": 0,
            "module_integrity": {name: sha256((ROOT / "scripts" / name).read_bytes()).hexdigest()
                                 for name in MODULES},
            "script_sha256": sha256(Path(__file__).read_bytes()).hexdigest()}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--check", action="store_true")
    mode.add_argument("--write-report", action="store_true")
    args = parser.parse_args()
    result = audit()
    data = (json.dumps(result, indent=2, sort_keys=True) + "\n").encode()
    if args.write_report:
        REPORT.write_bytes(data)
    elif REPORT.read_bytes() != data:
        raise SystemExit("Phase 18.35 report differs; inspect before regeneration.")
    print(f"Phase 18.35: {result['checks_passed']} offline checks across {len(result['trials'])} integrated trials.")


if __name__ == "__main__":
    main()
