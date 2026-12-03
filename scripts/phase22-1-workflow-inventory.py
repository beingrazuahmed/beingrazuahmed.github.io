#!/usr/bin/env python3
"""Summarize checked-in workflow definitions without running them or reading credentials."""
import argparse
from collections import Counter, defaultdict
from hashlib import sha256
import json
from pathlib import Path
import re

import yaml

ROOT = Path(__file__).resolve().parents[1]
DIR = ROOT / ".github/workflows"
SELF = "phase22-1-workflow-inventory.yml"
REPORT = ROOT / "quality-artifacts/phase22-1-workflow-inventory.json"
SUMMARY = ROOT / "docs/PHASE22-1-WORKFLOW-INVENTORY.md"
BASE = "a296e0fa947ec7e1a7532bf0d2a2e16687480129"
REPO = "https://github.com/beingrazuahmed/beingrazuahmed.github.io"
RUN = "47163003999"
EXPECTED_WORKFLOW_HASH = "6e7e1c779c26f227022dea57ecbecb9143a6e977a906847cf6b128eaf37fd160"
READONLY = {"contents": "read"}
EVENT_KEYS = {"branches", "branches-ignore", "paths", "paths-ignore", "tags", "tags-ignore", "types"}


class StrictLoader(yaml.BaseLoader):
    """Preserve GitHub's literal 'on' key and reject duplicate mappings."""
    def construct_mapping(self, node, deep=False):
        result = {}
        for key_node, value_node in node.value:
            key = self.construct_object(key_node, deep=deep)
            if not isinstance(key, str) or key in result:
                raise ValueError("Non-scalar or duplicate YAML mapping key")
            result[key] = self.construct_object(value_node, deep=deep)
        return result


def events(on):
    if isinstance(on, str) and on:
        return {on: {}}
    if isinstance(on, list) and on and all(isinstance(k, str) and k for k in on):
        if len(on) != len(set(on)):
            raise ValueError("Duplicate trigger")
        return dict.fromkeys(on, {})
    if isinstance(on, dict) and on:
        return {k: ({} if v == "" else v) for k, v in on.items()}
    raise ValueError("Unsupported trigger declaration")


def token(p):
    if p is None:
        return "repository-default-not-observed", []
    if p == "read-all":
        return "read-only", []
    if p == "write-all":
        return "write-capable", ["all"]
    if not isinstance(p, dict) or not all(x in ("read", "write", "none") for x in p.values()):
        raise ValueError("Unsupported token permission declaration")
    writable = sorted(k for k, v in p.items() if v == "write")
    if writable:
        return "write-capable", writable
    return ("read-only" if "read" in p.values() else "none"), []


def main_push(e):
    if "push" not in e:
        return "not-a-push-workflow"
    push = e["push"]
    if not isinstance(push, dict):
        raise ValueError("Invalid push filter")
    if "branches" in push:
        branches = push["branches"]
        if not isinstance(branches, list):
            raise ValueError("Invalid branch filter")
        if any(p.startswith("!") for p in branches):
            return "pattern-needs-review"
        if "main" in branches:
            return "explicit-main"
        return ("pattern-needs-review" if any(re.search(r"[*?+\[\]]", p) for p in branches)
                else "different-explicit-branches")
    if "branches-ignore" in push:
        return "pattern-needs-review"
    if "tags" in push or "tags-ignore" in push:
        return "tag-only-filter"
    return "no-branch-filter"


def group(filename, write_count):
    if write_count:
        return "candidate-artifact-and-release"
    if filename.startswith("phase17-") or filename == "content-release-safety.yml":
        return "governance-and-safety"
    if filename.startswith(("phase18-", "ask-")):
        return "assistant-and-data"
    if filename.startswith(("phase19-", "phase20-")) or filename == "academic-data-audit.yml":
        return "scholarly-records"
    if filename.startswith("phase21-") or filename in {"application-package.yml", "annual-report.yml"}:
        return "reader-and-career"
    return "site-quality-and-build"


def describe(file):
    d = yaml.load(file.read_text(encoding="utf-8"), Loader=StrictLoader)
    e = events(d["on"])
    jobs = d["jobs"]
    if not jobs or not all(isinstance(j, dict) for j in jobs.values()):
        raise ValueError(file.name + ": missing jobs")
    profiles = Counter()
    writable = set()
    for j in jobs.values():
        role, scopes = token(j.get("permissions", d.get("permissions")))
        profiles[role] += 1
        writable.update(scopes)
    filtered = {}
    for name, ev in e.items():
        if isinstance(ev, dict):
            filtered[name] = {k: v for k, v in ev.items() if k in EVENT_KEYS}
    schedule = e.get("schedule", [])
    if not isinstance(schedule, list):
        raise ValueError("Invalid schedule list")
    if not all(isinstance(row, dict) and "cron" in row for row in schedule):
        raise ValueError("Schedule entry needs review")
    return {
        "workflow": file.name,
        "maintenanceQueue": group(file.name, profiles["write-capable"]),
        "triggers": sorted(e),
        "triggerFilters": {name: v for name, v in sorted(filtered.items()) if v},
        "scheduledEntries": len(schedule),
        "mainBranchPush": main_push(e),
        "jobs": len(jobs),
        "declaredJobTokens": dict(sorted(profiles.items())),
        "requestedWriteScopes": sorted(writable),
        "hasConcurrencyPolicy": "concurrency" in d or any("concurrency" in j for j in jobs.values()),
    }


# Routine, deterministic activities only. Evidence for the checked subset is the
# accepted Phase 21.8 run, not the mere existence of a YAML definition.
TASKS = [
    ("preflight", "Public-release preflight", "governance-and-safety", "Candidate files", "Integrity and scope findings", "release_evidence"),
    ("visitor-replay", "Visitor and layout regression", "site-quality-and-build", "Candidate pages", "Browser validation results", "browser_replay (visitor-benchmark)"),
    ("metadata-parity", "Scholarly metadata and citation parity", "scholarly-records", "Approved public records", "Exact generated outputs", "release_evidence"),
    ("synthetic-computing", "Synthetic computing regression", "assistant-and-data", "Invented test inputs", "Deterministic check results", "release_evidence"),
    ("application-downloads", "Dated CV and résumé verification", "reader-and-career", "Published package and source links", "Four file and cite checks", "release_evidence"),
    ("reporting-journey", "Correction-reporting route checks", "reader-and-career", "Public correction instructions", "Verified navigation without sending email", "browser_replay (phase21-journeys)"),
    ("live-parity", "Live release byte comparison", "candidate-artifact-and-release", "Published URLs and release hashes", "Live files matched to the release", None),
    ("independent-restore", "Independent backup restoration check", "candidate-artifact-and-release", "Separately approved backup copy", "Restore evidence in an isolated target", None),
]


def self_test():
    assert events("push") == {"push": {}}
    assert events(["push", "workflow_dispatch"]) == {"push": {}, "workflow_dispatch": {}}
    assert token(None)[0] == "repository-default-not-observed"
    assert token({}) == ("none", [])
    assert token({"contents": "read"}) == ("read-only", [])
    assert token({"contents": "write", "checks": "read"}) == ("write-capable", ["contents"])
    assert main_push({"push": {"branches": ["main", "!main"]}}) == "pattern-needs-review"
    assert main_push({"push": {"branches": ["release/**"]}}) == "pattern-needs-review"
    assert main_push({"push": {"tags": ["v*"]}}) == "tag-only-filter"
    assert main_push({"push": {}}) == "no-branch-filter"
    for stub in ("on: push\non: pull_request", "jobs:\n  x:\n    permissions: {}\n    permissions: read-all"):
        try:
            yaml.load(stub, Loader=StrictLoader)
        except ValueError:
            continue
        raise AssertionError("Duplicate mapping was accepted")


def build(source_dir=DIR):
    files = sorted(f for f in source_dir.iterdir() if f.is_file() and f.suffix in {".yml", ".yaml"})
    harness = DIR / SELF
    cfg = yaml.load(harness.read_text(encoding="utf-8"), Loader=StrictLoader)
    assert cfg.get("permissions") == READONLY
    assert set(events(cfg["on"])) == {"push", "workflow_dispatch"}
    assert all(token(j.get("permissions", cfg["permissions"])) == ("read-only", []) for j in cfg["jobs"].values())
    assert all("uses" not in j for j in cfg["jobs"].values())
    source_files = [f for f in files if f.name != SELF]
    source_hash = sha256()
    for file in source_files:
        source_hash.update(file.name.encode() + b"\0" + sha256(file.read_bytes()).digest())
    if source_hash.hexdigest() != EXPECTED_WORKFLOW_HASH:
        raise ValueError("Workflow bytes differ from the reviewed Phase 21.8 snapshot")
    rows = [describe(f) for f in source_files]
    by_name = {x["workflow"]: x for x in rows}
    assert len(rows) == len(by_name)
    signatures = defaultdict(list)
    profile_totals = Counter()
    for row in rows:
        profile_totals.update(row["declaredJobTokens"])
        if "push" in row["triggers"]:
            signatures[json.dumps(row["triggerFilters"].get("push", {}), sort_keys=True)].append(row["workflow"])
    groups = sorted((names for names in signatures.values() if len(names) > 1), key=lambda a: (-len(a), a))
    scheduled = [x["workflow"] for x in rows if x["scheduledEntries"]]
    write = [x for x in rows if x["requestedWriteScopes"]]
    explicit_main = [x for x in write if x["mainBranchPush"] == "explicit-main"]
    integrity_check = "node scripts/portfolio-integrity.cjs"
    overlaps = [f for f in scheduled if integrity_check in (source_dir/f).read_text(encoding="utf-8")]
    assert overlaps == ["portfolio-integrity.yml", "production-quality.yml"]
    assert "phase21-8-acceptance.yml" in by_name
    tasks = [
        {"id": k, "task": t, "maintenanceQueue": q, "input": i, "output": o,
         "status": "verified-in-release-ci" if evidence else ("manual-verified" if k == "live-parity" else "not-verified"),
         "evidence": {"runId": RUN, "job": evidence} if evidence else
                     {"record": "21.8 live release comparison in portfolio work history"} if k == "live-parity" else None}
        for k, t, q, i, o, evidence in TASKS
    ]
    assert len({t["id"] for t in tasks}) == len(tasks)
    observed = sum(t["status"] == "verified-in-release-ci" for t in tasks)
    assert sum(profile_totals.values()) == sum(r["jobs"] for r in rows)
    return {
        "schemaVersion": 1,
        "sourceRelease": BASE,
        "sourceWorkflowFingerprintSha256": EXPECTED_WORKFLOW_HASH,
        "scope": "Checked-in GitHub Actions definitions before adding the read-only inventory check. Configured permissions and triggers, not live repository settings, run status, or external integrations.",
        "summary": {
            "existingDefinitions": len(rows),
            "definedJobs": sum(profile_totals.values()),
            "byTrigger": dict(sorted(Counter(e for r in rows for e in r["triggers"]).items())),
            "byDeclaredJobToken": dict(sorted(profile_totals.items())),
            "writeCapableDefinitions": len(write),
            "writeCapableDefinitionsExplicitlyIncludingMainPush": len(explicit_main),
            "scheduledEntries": sum(x["scheduledEntries"] for x in rows),
            "exactPushFilterGroups": len(groups),
        },
        "maintenanceQueues": {
            "assignmentStatus": "proposed responsibilities, not named assignees or verified access",
            "site-quality-and-build": "Site maintainer",
            "governance-and-safety": "Portfolio owner and release reviewer",
            "assistant-and-data": "Public assistant and data maintainer",
            "scholarly-records": "Research record curator",
            "reader-and-career": "Portfolio content maintainer",
            "candidate-artifact-and-release": "Repository release maintainer; owner approval for policy changes"
        },
        "overlap": {
            "identicalPushFiltersNotProofOfDuplicateWork": groups,
            "integrityCheckSharedByScheduledWorkflows": overlaps
        },
        "routineCoverage": {
            "scope": "Eight scoped maintenance activities, not a count of workflow files or all future work.",
            "eligibleTasks": len(tasks),
            "verifiedAutomatedTasks": observed,
            "excludedDecisions": ["New academic claims or corrections", "Release promotion and changes to authority", "External contact, paid services, or recurring jobs", "Destructive recovery"],
            "tasks": tasks,
        },
        "outsideInventory": ["GitHub-managed Pages delivery", "Dot schedules and unrelated connectors", "Private storage, settings, and credentials"],
        "rows": rows,
    }


def summary(data):
    s, t = data["summary"], data["routineCoverage"]
    queues = data["maintenanceQueues"]
    task_rows = "\n".join(f"| {r['task']} | {r['status']} | {queues[r['maintenanceQueue']]} |" for r in t["tasks"])
    return f"""# Phase 22.1: Workflow and maintenance inventory

Read-only snapshot of the [accepted Phase 21 release]({REPO}/tree/{BASE}).
The [detailed trigger and permission matrix](../quality-artifacts/phase22-1-workflow-inventory.json)
covers {s['existingDefinitions']} checked-in workflow definitions and {s['definedJobs']} declared jobs.
The inventory check itself is read-only and excluded from this historical count.

- {s['writeCapableDefinitions']} definitions request a write-capable token in at least one job.
  {s['writeCapableDefinitionsExplicitlyIncludingMainPush']} explicitly include a push to main.
  This describes configured capability and triggers, not where a job writes or whether it is enabled.
- {s['scheduledEntries']} existing cron entries were counted. Both of those workflows call
  the portfolio integrity checker. Review whether to share the common validation in 22.2.
  The schedule entries and workflow permissions were not changed.
- {s['exactPushFilterGroups']} groups have identical push filters. Shared filters indicate
  possible duplicate triggering, not proof that the jobs perform the same work.
- Responsibility labels are proposed roles. No collaborators were assigned and
  actual repository defaults, hosted Pages settings, and credential access were not inspected.

## Routine automation baseline

**{t['verifiedAutomatedTasks']}/{t['eligibleTasks']}** scoped routine maintenance activities have
successful execution evidence in the [Phase 21.8 release CI run]({REPO}/actions/runs/{RUN}).
Live-byte comparison was verified manually. An independent backup restore
was not verified in this audit.

| Task | Baseline status | Proposed responsibility |
|---|---|---|
{task_rows}

The denominator excludes owner decisions about new academic claims, production
promotion, access, costs, external communication and destructive recovery.
It does not estimate user time saved, uptime, or automation coverage beyond
these eight scoped activities.

The inventory reads public configuration only. It never executes workflow
commands, opens credential stores, or activates monitoring or recurring work.
Permission labels follow the [GitHub Actions workflow syntax](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax).
"""


def compact_matrix(data):
    # Keep each workflow on one line while retaining pretty-printed summary fields.
    first = json.dumps({k: v for k, v in data.items() if k != "rows"}, indent=2, ensure_ascii=False)
    rows = ",\n".join("    " + json.dumps(r, ensure_ascii=False, separators=(",", ":")) for r in data["rows"])
    return first[:-2] + ',\n  "rows": [\n' + rows + '\n  ]\n}\n'


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("mode", choices=["write", "check"])
    ap.add_argument("--source-workflows", type=Path, default=DIR,
                    help="Use workflow files extracted from the pinned historical release")
    args = ap.parse_args()
    self_test()
    data = build(args.source_workflows)
    outputs = {REPORT: compact_matrix(data), SUMMARY: summary(data)}
    for file, desired in outputs.items():
        if args.mode == "write":
            file.write_text(desired, encoding="utf-8")
        elif file.read_text(encoding="utf-8") != desired:
            raise SystemExit(f"{file.name} does not match the workflow definitions; regenerate before publishing")
    print(f"Phase 22.1: {data['summary']['existingDefinitions']} existing definitions inventoried, "
          f"{data['summary']['definedJobs']} jobs classified; "
          f"{data['routineCoverage']['verifiedAutomatedTasks']}/{data['routineCoverage']['eligibleTasks']} scoped routines verified in release CI.")


if __name__ == "__main__":
    main()
