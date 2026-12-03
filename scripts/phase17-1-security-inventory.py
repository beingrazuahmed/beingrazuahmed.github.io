#!/usr/bin/env python3
"""Read-only workflow/resource inventory; never prints shell commands or secret values."""
import argparse
import collections
from html.parser import HTMLParser
import json
from pathlib import Path
import re
from urllib.parse import urlsplit
import yaml

UNTRUSTED_REVIEW = {"pull_request", "pull_request_target", "issue_comment",
                    "workflow_run", "repository_dispatch"}
CHECKOUT = re.compile(r"^actions/checkout@")
FULL_SHA = re.compile(r"@[a-f0-9]{40}$", re.I)
PUSH = re.compile(r"\bgit\s+push\b")
MAIN_REF = re.compile(r"\b(?:refs/heads/)?main\b")

def entries(value):
    if isinstance(value, list):
        return value
    if isinstance(value, dict):
        return list(value.keys())
    return [value] if isinstance(value, str) and value else []

def writes(value):
    if value == "write-all":
        return ["all"]
    if isinstance(value, dict):
        return sorted(k for k, v in value.items() if v == "write")
    return []

def analyze_workflow(path, data):
    triggers = sorted(str(x) for x in entries(data.get("on")))
    parent = data.get("permissions")
    report = {"workflow": path.name, "triggers": triggers,
              "explicit_workflow_permissions": parent is not None,
              "workflow_writes": writes(parent), "jobs": []}
    for name, job in sorted((data.get("jobs") or {}).items()):
        if not isinstance(job, dict):
            continue
        effective = job.get("permissions", parent)
        scope = writes(effective)
        steps = [s for s in job.get("steps", []) if isinstance(s, dict)]
        uses = [str(s["uses"]) for s in steps if s.get("uses")]
        if job.get("uses"):
            uses.append(str(job["uses"]))
        references = [a for a in uses if not a.startswith("./")]
        checkout_default = sum(1 for s in steps
                               if CHECKOUT.match(str(s.get("uses", "")))
                               and str((s.get("with") or {}).get("persist-credentials", "true")).lower() != "false")
        pushed = [ln for s in steps for ln in str(s.get("run", "")).splitlines() if PUSH.search(ln)]
        report["jobs"].append({"job": name, "writes": scope,
                               "permission_default_unknown": effective is None,
                               "review_event_and_write": bool(scope and UNTRUSTED_REVIEW.intersection(triggers)),
                               "checkout_default_credentials": checkout_default,
                               "unversioned_by_commit_action_refs": sum(1 for a in references if not FULL_SHA.search(a)),
                               "push_statement_present": bool(pushed),
                               "literal_main_on_push_line": any(MAIN_REF.search(ln) for ln in pushed)})
    return report

class RemoteResources(HTMLParser):
    def __init__(self):
        super().__init__()
        self.origins = set()

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag in {"script", "iframe", "img", "video", "source"}:
            raw = a.get("src") or ""
        elif tag == "link" and set((a.get("rel") or "").lower().split()).intersection(
                {"stylesheet", "preconnect", "dns-prefetch", "preload", "modulepreload"}):
            raw = a.get("href") or ""
        else:
            return
        p = urlsplit(raw if not raw.startswith("//") else "https:" + raw)
        if p.scheme in {"http", "https"} and p.hostname:
            self.origins.add((tag, p.scheme, p.hostname))

def gather(root):
    paths = sorted((root / ".github" / "workflows").glob("*.y*ml"))
    workflows = [analyze_workflow(p, yaml.load(p.read_text(encoding="utf-8"),
                         Loader=yaml.BaseLoader) or {}) for p in paths]
    counts = collections.Counter()
    for wf in workflows:
        counts["workflow_files"] += 1
        counts["workflow_level_writes"] += bool(wf["workflow_writes"])
        counts["workflows_with_effective_write_jobs"] += any(j["writes"] for j in wf["jobs"])
        counts["pull_request_target_workflows"] += "pull_request_target" in wf["triggers"]
        for j in wf["jobs"]:
            counts["jobs"] += 1
            counts["write_jobs"] += bool(j["writes"])
            counts["jobs_with_unknown_default_permissions"] += j["permission_default_unknown"]
            counts["write_jobs_on_review_events"] += j["review_event_and_write"]
            counts["job_checkouts_with_default_credentials"] += j["checkout_default_credentials"]
            counts["action_refs_not_full_commit_pins"] += j["unversioned_by_commit_action_refs"]
            counts["jobs_with_push_statement"] += j["push_statement_present"]
            counts["jobs_with_literal_main_in_push_statement"] += j["literal_main_on_push_line"]
    parser = RemoteResources()
    # Only public HTML paths; excludes workflow logs, repository settings and credentials.
    for html in sorted(root.rglob("*.html")):
        if any(part.startswith(".") or part in {"node_modules", "quality-artifacts"} for part in html.relative_to(root).parts):
            continue
        parser.feed(html.read_text(encoding="utf-8"))
        parser.reset()
    return {"counts": dict(sorted(counts.items())),
            "external_html_resource_origins": [{"tag": t, "scheme": s, "host": h} for t,s,h in sorted(parser.origins)],
            "workflow_diagnostics": workflows,
            "limitations": ["Static reference inventory, not effective GitHub org policy or proof of a vulnerability.",
                            "Push statement detection is a triage signal, not a shell/control-flow proof.",
                            "HTML resource origins omit dynamic or blocked requests."]}

def self_test():
    fixture = yaml.load("""on: [push, pull_request]
permissions:
  contents: write
jobs:
  inherited:
    steps:
      - uses: actions/checkout@v4
      - run: git push origin HEAD:main
  narrowed:
    permissions:
      contents: read
    steps:
      - uses: actions/checkout@0123456789abcdef0123456789abcdef01234567
        with:
          persist-credentials: false
""", Loader=yaml.BaseLoader)
    x = analyze_workflow(Path("fixture.yml"), fixture)["jobs"]
    assert x[0]["writes"] == ["contents"] and x[0]["review_event_and_write"]
    assert x[0]["literal_main_on_push_line"] and x[0]["checkout_default_credentials"] == 1
    assert x[1]["writes"] == [] and x[1]["unversioned_by_commit_action_refs"] == 0
    assert not x[1]["checkout_default_credentials"]
    p = RemoteResources()
    p.feed('<a href="https://link.example">x</a><script src="https://script.example/x?q=hidden"></script><img src="x.png">')
    assert p.origins == {("script", "https", "script.example")}

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path("."))
    parser.add_argument("--self-test", action="store_true")
    args = parser.parse_args()
    if args.self_test:
        self_test()
        print("PASS: permission inheritance, checkout, push and asset-origin fixtures")
    else:
        print(json.dumps(gather(args.root.resolve()), indent=2))
