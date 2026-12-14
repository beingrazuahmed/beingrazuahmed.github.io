#!/usr/bin/env python3
"""Check exact caller compatibility; never run schedules or advisory probes."""
import argparse
from copy import deepcopy
import json
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[1]
WF = ROOT / ".github/workflows"
CONTRACT = json.loads((ROOT / "docs/phase22-2-integrity-contract-v1.json").read_text())
EXPECTED_PERMISSIONS = {"contents": "read"}
ACTION = "./.github/actions/portfolio-integrity-v1"
ACTION_FILTER = ".github/actions/portfolio-integrity-v1/**"
CHECKER = "node scripts/portfolio-integrity.cjs"
CHECK = "Check portfolio records and static links"


def load(f):
    return yaml.load(f.read_text(encoding="utf-8"), Loader=yaml.BaseLoader)


def only(items, predicate):
    result = [x for x in items if predicate(x)]
    if len(result) != 1:
        raise ValueError("Expected exactly one named step")
    return result[0]


def verify(old):
    assert CONTRACT["version"] == 1
    assert CONTRACT["baselineCommit"] == "080e0d96d95cf97994661928ca2732dd5b60da9b"
    assert CONTRACT["inventorySourceCommit"] == "a296e0fa947ec7e1a7532bf0d2a2e16687480129"
    assert CONTRACT["sharedAction"] == ACTION[2:]
    assert CONTRACT["implementation"] == "scripts/portfolio-integrity.cjs"
    assert CONTRACT["output"] == "portfolio-integrity-report.json"
    assert CONTRACT["advisoryModes"] == {
        "local-only": [], "existing-integrity": ["schedule", "workflow_dispatch with remote enabled"]}
    assert CONTRACT["concurrency"]["existingPolicyChanged"] is False
    assert CONTRACT["dependencies"] == [
        {"caller": "portfolio-integrity.yml", "policy": "existing-integrity", "consumers": ["portfolio-integrity-report"]},
        {"caller": "production-quality.yml", "policy": "local-only", "consumers": ["portfolio-browser-quality"]},
    ]
    for spec in CONTRACT["dependencies"]:
        name = spec["caller"]
        baseline = load(old / name)
        current = load(WF / name)
        expected = deepcopy(baseline)
        assert expected["permissions"] == EXPECTED_PERMISSIONS
        assert current["on"]["schedule"] == baseline["on"]["schedule"]
        expected["on"]["push"]["paths"].insert(
            expected["on"]["push"]["paths"].index("scripts/portfolio-integrity.cjs") + 1, ACTION_FILTER)
        assert current["on"]["push"]["paths"].count(ACTION_FILTER) == 1
        if name == "portfolio-integrity.yml":
            steps = expected["jobs"]["audit"]["steps"]
            orig = only(steps, lambda x: x.get("name") == CHECK)
            assert CHECKER + " --remote" in orig["run"]
            assert expected["on"]["workflow_dispatch"]["inputs"]["remote"]["default"] == "true"
            new = {"name": CHECK, "uses": ACTION,
                   "with": {"policy": spec["policy"], "remote": "${{ inputs.remote }}"}}
            steps[steps.index(orig)] = new
        else:
            steps = expected["jobs"]["browser"]["steps"]
            orig = only(steps, lambda x: x.get("name") == "Source validation")
            assert orig["run"].count(CHECKER) == 1
            orig["run"] = orig["run"].replace(CHECKER + "\n", "")
            new = {"name": CHECK, "uses": ACTION, "with": {"policy": spec["policy"]}}
            steps.insert(steps.index(orig) + 1, new)
            # Reviewed 2026-12-14 CI resilience amendment: only retry the
            # identical pinned browser installation, never the checks themselves.
            # All other caller fields remain subject to exact baseline comparison.
            install = "npx playwright install --with-deps chromium"
            retry = (
                "for attempt in 1 2 3; do\n"
                f"  if {install}; then break; fi\n"
                '  if [ "$attempt" -eq 3 ]; then exit 1; fi\n'
                '  echo "::warning::Browser dependency installation failed; retrying ($attempt/3)"\n'
                "  sleep $((attempt * 10))\n"
                "done\n"
            )
            for job, step_name in (("browser", "Install test tools"),
                                   ("lighthouse", "Install benchmark tools")):
                step = only(expected["jobs"][job]["steps"], lambda x: x.get("name") == step_name)
                assert step["run"].count(install + "\n") == 1
                step["run"] = step["run"].replace(install + "\n", retry)
        assert current == expected, f"{name}: unexpected change to caller behavior"
        uses = [s for j in current["jobs"].values() for s in j["steps"] if s.get("uses") == ACTION]
        assert uses == [new]
    action = load(ROOT / CONTRACT["sharedAction"] / "action.yml")
    assert action["inputs"]["policy"]["default"] == "local-only"
    assert action["inputs"]["remote"]["default"] == "false"
    assert action["runs"] == {
        "using": "composite", "steps": [{
            "shell": "bash",
            "env": {
                "PORTFOLIO_INTEGRITY_POLICY": "${{ inputs.policy }}",
                "PORTFOLIO_INTEGRITY_REMOTE": "${{ inputs.remote }}",
            },
            "run": 'node "$GITHUB_ACTION_PATH/run.cjs"',
        }],
    }
    new = load(WF / "phase22-2-validation-orchestration.yml")
    assert set(new["on"]) == {"push", "workflow_dispatch"}
    assert new["permissions"] == EXPECTED_PERMISSIONS
    assert not any("permissions" in j for j in new["jobs"].values())
    assert not any("schedule" in load(WF/f)["on"] for f in (
        "phase22-1-workflow-inventory.yml", "phase22-2-validation-orchestration.yml"))
    print("Phase 22.2: both caller schedules, permissions, report upload steps and concurrency match baseline.")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("baseline_workflows", type=Path)
    verify(ap.parse_args().baseline_workflows)
