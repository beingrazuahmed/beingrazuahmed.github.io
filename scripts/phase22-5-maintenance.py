#!/usr/bin/env python3
"""Run allowlisted maintenance checks locally; report summaries, never send alerts."""
import argparse
from datetime import date, datetime, timezone
import json
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
CHECKS = (
    ("site-structure", "release", "node", "scripts/portfolio.mjs", "check"),
    ("public-boundary", "publication-safety", "python", "scripts/check-public-boundary.py"),
    ("reporting-routes", "reporting", "python", "scripts/check-portfolio-reporting.py"),
    ("dependency-policy", "dependencies", "python", "scripts/phase17-3-dependency-inventory.py", "--check"),
    ("dependency-inventory", "dependencies", "python", "scripts/check-workflow-advisories.py"),
    ("research-file-provenance", "content", "python", "scripts/check-research-file-provenance.py"),
    ("ask-source-and-privacy-policy", "publication-safety", "python", "scripts/check-ask-source-policy.py"),
    ("index-and-provider-policy", "content", "node", "scripts/phase22-4-index-release.cjs", "--check"),
)
MANUAL = {
    "release": "Check the exact release and compare its deployed files.",
    "publication-safety": "Hold promotion; review the failing boundary or policy privately.",
    "reporting": "Verify the public reporting route and expiry before release.",
    "dependencies": "Review the workflow policy and dated advisory evidence.",
    "content": "Reconcile the source and generated outputs before promotion.",
    "source-review": "Review dated source and approval evidence; do not refresh automatically.",
}
NOT_MEASURED = (
    "live-uptime-and-field-performance", "current-external-dependency-advisories",
    "browser-privacy-and-rights-regression", "publisher-rights-clearance",
    "actual-host-quotas-and-billing", "independent-restore",
)
STATES = {"pass", "fail", "unknown", "review-due"}


def observation(state, scope, signal):
    return {"state": state, "scope": scope, "signal": signal}


def classify(observations):
    grouped = {}
    for item in observations:
        scope, signal, state = (item[k] for k in ("scope", "signal", "state"))
        if scope not in MANUAL or state not in STATES:
            raise ValueError("invalid signal")
        grouped.setdefault(scope, {}).setdefault(signal, set()).add(state)
    decisions = []
    for scope, signals in sorted(grouped.items()):
        # Do not let a passing duplicate overwrite an incompatible signal.
        conflicts = sorted(k for k, values in signals.items() if len(values) != 1)
        combined = set().union(*signals.values())
        if "fail" in combined:
            decision = "hold-release"
        elif conflicts or "unknown" in combined:
            decision = "verify-before-release"
        elif "review-due" in combined:
            decision = "manual-review"
        else:
            continue
        decisions.append({"scope": scope, "decision": decision, "conflictingSignals": conflicts,
                          "signals": sorted(k for k, values in signals.items() if values != {"pass"}),
                          "route": "portfolio-maintainer-manual", "nextStep": MANUAL[scope]})
    return decisions


def result_state(result):
    if result == 0:
        return "pass"
    if result is None or result < 0 or result in (126, 127):
        return "unknown"
    return "fail"


def run(args, *, capture=False):
    try:
        return subprocess.run(args, cwd=ROOT, stdin=subprocess.DEVNULL,
                              stdout=subprocess.PIPE if capture else subprocess.DEVNULL,
                              stderr=subprocess.DEVNULL, timeout=60, check=False)
    except (OSError, subprocess.TimeoutExpired):
        return None


def source_review(as_of):
    result = run(["node", "scripts/phase22-4-index-release.cjs", "--review-as-of", as_of], capture=True)
    if result is None or result.returncode != 0:
        return [observation("unknown", "source-review", "source-review-evidence")]
    try:
        data = json.loads(result.stdout)
        keys = {"observationAge": "observed-sources", "sourceApprovalAge": "source-approval"}
        if data["asOf"] != as_of:
            raise ValueError("date mismatch")
        statuses = {"within-review-window": "pass", "manual-review-due": "review-due",
                    "uncertain-review-date": "unknown"}
        return [observation(statuses[data[k]["status"]], "source-review", label)
                for k, label in keys.items()]
    except (ValueError, KeyError, TypeError):
        return [observation("unknown", "source-review", "source-review-evidence")]


def self_test():
    p = observation("pass", "content", "content")
    f = observation("fail", "content", "content")
    u = observation("unknown", "content", "content")
    s = observation("review-due", "source-review", "dated-review")
    fixtures = (
        ("pass", [p], [], []),
        ("duplicated alert", [f, f], ["hold-release"], []),
        ("pass cannot outweigh failure", [f, p], ["hold-release"], ["content"]),
        ("unknown cannot be classified as pass", [p, u], ["verify-before-release"], ["content"]),
        ("missing checker", [u], ["verify-before-release"], []),
        ("stale evidence alone", [s], ["manual-review"], []),
        ("separate scopes", [f, s], ["hold-release", "manual-review"], []),
    )
    for name, samples, decisions, conflicts in fixtures:
        actual = classify(samples)
        if ([x["decision"] for x in actual] != decisions
                or [k for x in actual for k in x["conflictingSignals"]] != conflicts):
            raise AssertionError(name)
    if [result_state(x) for x in (0, 1, None, -9, 126, 127)] != [
        "pass", "fail", "unknown", "unknown", "unknown", "unknown"
    ]:
        raise AssertionError("execution states")
    return len(fixtures) + 1


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--self-test", action="store_true")
    parser.add_argument("--review-as-of", help="Use a date for only the dated source review.")
    args = parser.parse_args()
    count = self_test()
    if args.self_test:
        print(f"{count} maintenance decision fixtures passed.")
        return 0
    checked_at = datetime.now(timezone.utc)
    as_of = args.review_as_of or checked_at.date().isoformat()
    try:
        if date.fromisoformat(as_of).isoformat() != as_of:
            raise ValueError
    except ValueError:
        parser.error("--review-as-of must be YYYY-MM-DD")
    observations = []
    for signal, scope, runner, script, *flags in CHECKS:
        cmd = [sys.executable, "-I"] if runner == "python" else ["node"]
        result = run([*cmd, script, *flags])
        observations.append(observation(result_state(result.returncode if result else None), scope, signal))
    observations.extend(source_review(as_of))
    decisions = classify(observations)
    report = {
        "schemaVersion": 1, "checkedAtUtc": checked_at.isoformat(timespec="seconds"),
        "sourceReviewAsOf": as_of, "scope": "local checkout only",
        "observations": observations, "decisions": decisions,
        "notMeasured": list(NOT_MEASURED), "decisionFixturesPassed": count,
        "authorizedIncrementalSpendCents": 0,
        "newScheduledChecks": False, "notificationsSent": False,
    }
    print(json.dumps(report, indent=2))
    return 1 if any(x["decision"] != "manual-review" for x in decisions) else 0


if __name__ == "__main__":
    sys.exit(main())
