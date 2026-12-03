"""Offline research milestones and one-time schedule readiness rehearsal."""
import argparse
from dataclasses import asdict, dataclass, replace
from datetime import datetime, timedelta, timezone
from graphlib import CycleError, TopologicalSorter
from hashlib import sha256
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REPORT = ROOT / "quality-artifacts/phase18-31-research-operations.json"


@dataclass(frozen=True)
class Task:
    id: str
    project: str
    milestone: str
    needs: tuple[str, ...] = ()
    state: str = "planned"
    reviewed_revision: int | None = None
    revision: int = 1


@dataclass(frozen=True)
class Proposal:
    project: str
    task: str
    when_utc: str
    action: str
    recurrence: str
    plan_digest: str


@dataclass(frozen=True)
class Approval:
    proposal_digest: str
    approver: str
    expires_utc: str


def fingerprint(value):
    return sha256(json.dumps(value, sort_keys=True, separators=(",", ":")).encode()).hexdigest()


def inspect(project, tasks):
    graph = {}
    for t in tasks:
        if (not t.id or not t.milestone or t.id in graph or t.project != project or
                t.state not in {"planned", "completed"} or t.revision < 1 or
                len(t.needs) != len(set(t.needs))):
            raise ValueError("invalid scope, identity, dependency or state")
        if t.state == "completed" and t.reviewed_revision != t.revision:
            raise ValueError("completion needs current reviewed evidence")
        graph[t.id] = t
    if not graph or any(dep not in graph for t in tasks for dep in t.needs):
        raise ValueError("empty plan or missing dependency")
    ordered = sorted(graph)
    try:
        order = tuple(TopologicalSorter({k: tuple(sorted(graph[k].needs)) for k in ordered}).static_order())
    except CycleError as e:
        raise ValueError("dependency cycle") from e

    milestones, snapshot = {}, {}
    for key in order:
        t = graph[key]
        pending = sorted(d for d in t.needs if graph[d].state != "completed")
        if t.state == "completed" and pending:
            raise ValueError("completion cannot bypass unfinished dependencies")
        snapshot[key] = {"state": "blocked" if pending else
                         ("complete" if t.state == "completed" else "ready"),
                         "waiting_for": pending}
        counts = milestones.setdefault(t.milestone, {"completed": 0, "total": 0})
        counts["completed"] += t.state == "completed"
        counts["total"] += 1
    for counts in milestones.values():
        counts["complete"] = counts["completed"] == counts["total"]
    return {"task_order": order, "tasks": snapshot, "milestones": milestones,
            "plan_digest": fingerprint([asdict(graph[k]) for k in ordered])}


def utc_datetime(value):
    # Canonical representation makes time approval exact and independent of host timezone.
    try:
        result = datetime.strptime(value, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc)
    except (TypeError, ValueError) as e:
        raise ValueError("expected canonical UTC second") from e
    if result.strftime("%Y-%m-%dT%H:%M:%SZ") != value:
        raise ValueError("expected canonical UTC second")
    return result


def propose(project, tasks, task, when, now, *, action="review-milestone", recurrence="none"):
    plan = inspect(project, tasks)
    if plan["tasks"].get(task, {}).get("state") != "ready":
        raise ValueError("only ready tasks can be proposed")
    if action != "review-milestone" or recurrence != "none":
        raise ValueError("only one-time internal review proposals")
    if not utc_datetime(now) < utc_datetime(when) <= utc_datetime(now) + timedelta(days=30):
        raise ValueError("time outside future test window")
    return Proposal(project, task, when, action, recurrence, plan["plan_digest"])


def rehearse(proposal, tasks, now, approval, owners, reviewed):
    current = propose(proposal.project, tasks, proposal.task, proposal.when_utc, now,
                      action=proposal.action, recurrence=proposal.recurrence)
    key = fingerprint(asdict(proposal))
    if current != proposal or approval is None or key != approval.proposal_digest:
        raise ValueError("proposal changed or lacks exact approval")
    if not approval.approver or owners.get(proposal.project) != approval.approver:
        raise ValueError("current project owner required")
    if utc_datetime(approval.expires_utc) <= utc_datetime(now) or key in reviewed:
        raise ValueError("expired or previously rehearsed proposal")
    # Local duplicate detection for this rehearsal only. No scheduler API or side effect.
    reviewed.add(key)
    return {"state": "validated in rehearsal", "task": proposal.task,
            "when_utc": proposal.when_utc, "scheduled": False}


def audit():
    passed = []

    def check(name, condition):
        if not condition:
            raise ValueError(name)
        passed.append(name)

    def reject(name, fn, *args, **kwargs):
        try:
            fn(*args, **kwargs)
        except ValueError:
            passed.append(name)
        else:
            raise ValueError(name)

    project = "toy-research"
    data = Task("audit", project, "evidence", state="completed", reviewed_revision=1)
    write = Task("outline", project, "draft", ("audit",))
    table = Task("table", project, "draft", ("audit",))
    review = Task("review", project, "handoff", ("outline", "table"))
    tasks = [review, write, table, data]
    snapshot = inspect(project, tasks)
    check("dependency ordering is deterministic", snapshot == inspect(project, list(reversed(tasks))))
    check("parallel-ready work reported", [k for k, v in snapshot["tasks"].items()
                                           if v["state"] == "ready"] == ["outline", "table"])
    check("join waits for both prerequisites", snapshot["tasks"]["review"] ==
          {"state": "blocked", "waiting_for": ["outline", "table"]})
    check("evidence milestone complete; draft still pending",
          snapshot["milestones"]["evidence"]["complete"] is True and
          snapshot["milestones"]["draft"] == {"total": 2, "completed": 0, "complete": False})
    write_done = replace(write, state="completed", reviewed_revision=1)
    after_one = inspect(project, [review, write_done, table, data])
    check("one completion does not unlock a join", after_one["tasks"]["review"]["waiting_for"] == ["table"])
    ready = [review, write_done, replace(table, state="completed", reviewed_revision=1), data]
    check("both reviewed completions unlock handoff", inspect(project, ready)["tasks"]["review"]["state"] == "ready")
    reject("completion cannot bypass dependencies", inspect, project,
           [replace(review, state="completed", reviewed_revision=1), write, table, data])
    reject("missing completion evidence blocked", inspect, project, [replace(data, reviewed_revision=None)])
    reject("obsolete review revision blocked", inspect, project, [replace(data, revision=2)])
    reject("absent dependency blocked", inspect, project, [write, table])
    reject("cross-project task blocked", inspect, project, [replace(data, project="other")])
    reject("duplicate identity blocked", inspect, project, [data, data])
    reject("duplicate prerequisite blocked", inspect, project, [replace(write, needs=("audit", "audit")), data])
    reject("cycle blocked", inspect, project, [replace(write, needs=("table",)), replace(table, needs=("outline",))])
    reject("empty project blocked", inspect, project, [])

    now, when, expiry = "2031-04-01T12:00:00Z", "2031-04-02T10:00:00Z", "2031-04-01T13:00:00Z"
    proposal = propose(project, ready, "review", when, now)
    approval = Approval(fingerprint(asdict(proposal)), "toy-owner", expiry)
    owners = {project: "toy-owner"}
    rehearsed = set()
    reject("unfinished prerequisites block schedule proposal", propose, project, tasks, "review", when, now)
    reject("completed task cannot be scheduled", propose, project, tasks, "audit", when, now)
    reject("no past or equal start time", propose, project, ready, "review", now, now)
    reject("no arbitrary far-future schedule", propose, project, ready, "review", "2031-06-01T12:00:00Z", now)
    reject("timezone required in canonical UTC", propose, project, ready, "review", "2031-04-02T10:00:00", now)
    reject("automatic recurrence denied", propose, project, ready, "review", when, now, recurrence="daily")
    reject("only internal milestone reviews in scope", propose, project, ready, "review", when, now, action="send-update")
    reject("no approval by default", rehearse, proposal, ready, now, None, owners, rehearsed)
    reject("outside approver denied", rehearse, proposal, ready, now,
           replace(approval, approver="someone-else"), owners, rehearsed)
    reject("revoked owner access denied", rehearse, proposal, ready, now, approval, {}, rehearsed)
    reject("expired approval denied", rehearse, proposal, ready, expiry, approval, owners, rehearsed)
    reject("date edits need fresh authorization", rehearse,
           replace(proposal, when_utc="2031-04-02T11:00:00Z"), ready, now, approval, owners, rehearsed)
    reject("a plan edit invalidates permission", rehearse, proposal,
           [replace(review, revision=2), *ready[1:]], now, approval, owners, rehearsed)
    reject("a reopened prerequisite invalidates permission", rehearse, proposal, tasks, now, approval, owners, rehearsed)
    check("denied attempts do not consume approval", not rehearsed)
    result = rehearse(proposal, ready, now, approval, owners, rehearsed)
    check("review validates but never activates", result["scheduled"] is False and result["when_utc"] == when)
    reject("approved rehearsal cannot be repeated", rehearse, proposal, ready, now, approval, owners, rehearsed)
    return {"phase": "18.31", "data": "invented research operations fixtures",
            "checks": passed, "checks_passed": len(passed), "scheduled_tasks": 0,
            "example_plan": snapshot, "example_rehearsal": result,
            "script_sha256": sha256(Path(__file__).read_bytes()).hexdigest()}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--check", action="store_true")
    mode.add_argument("--write-report", action="store_true")
    args = parser.parse_args()
    result = audit()
    output = (json.dumps(result, indent=2, sort_keys=True) + "\n").encode()
    if args.write_report:
        REPORT.write_bytes(output)
    elif REPORT.read_bytes() != output:
        raise SystemExit("Phase 18.31 report differs; inspect before regenerating.")
    print(f"Phase 18.31: {result['checks_passed']} offline research operations checks passed.")


if __name__ == "__main__":
    main()
