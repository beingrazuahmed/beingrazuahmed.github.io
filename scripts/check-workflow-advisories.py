#!/usr/bin/env python3
"""Check literal first-party CI dependency declarations against public OSV records."""
from datetime import datetime, timezone
import argparse
import json
from pathlib import Path
import re
import shlex
import sys
from urllib.error import HTTPError, URLError
from urllib.request import HTTPRedirectHandler, Request, build_opener

ROOT = Path(__file__).resolve().parents[1]
ENDPOINT = "https://api.osv.dev/v1/querybatch"
CMD = re.compile(r"(?:^|\s)(npm\s+(?:install|ci)|(?:/[a-z0-9_./-]+/)?pip\s+install)(?:\s+|$)")
NPM_PIN = re.compile(r"(?P<name>(?:@[a-z0-9._-]+/)?[a-z0-9._-]+)@(?P<version>\d+\.\d+\.\d+(?:[-+][a-z0-9.]+)?)", re.I)
PYPI_PIN = re.compile(r"(?P<name>[a-z0-9._-]+)==(?P<version>\d+(?:\.\d+){1,4}(?:[a-z]+\d+)?(?:[+.-][a-z0-9.-]+)?)", re.I)
NAME = re.compile(r"(?:@[a-z0-9._-]+/)?[a-z0-9._-]+", re.I)
OSV_ID = re.compile(r"[A-Za-z0-9][A-Za-z0-9._-]{1,79}")


def parse(line):
    m = CMD.search(line)
    if not m or line.lstrip().startswith("#") or re.search(r"""['"]""", line[:m.start()]):
        return [], [], False
    ecosystem = "npm" if m[1].startswith("npm") else "PyPI"
    if m[1].split()[-1] == "ci":
        return [], [], True  # lockfile-based install needs a separate resolver
    try:
        args = shlex.split(line[m.end():], comments=True)
    except ValueError:
        return [], [], True
    pinned, unpinned = [], []
    unsupported = not args
    for arg in args:
        if arg in {"--no-save", "--no-package-lock", "--ignore-scripts", "-q", "--disable-pip-version-check"}:
            continue
        pattern = NPM_PIN if ecosystem == "npm" else PYPI_PIN
        match = pattern.fullmatch(arg)
        if match:
            name = match["name"]
            if ecosystem == "PyPI":
                name = re.sub(r"[-_.]+", "-", name).lower()
            pinned.append((ecosystem, name, match["version"]))
        elif NAME.fullmatch(arg):
            unpinned.append((ecosystem, arg.lower()))
        else:
            unsupported = True
    return pinned, unpinned, unsupported


def discover(workflows):
    pins, floating, unchecked = {}, {}, set()
    for f in sorted(workflows.glob("*.y*ml")):
        for line in f.read_text(encoding="utf-8").splitlines():
            exact, unpinned, unsupported = parse(line)
            for key in exact:
                pins.setdefault(key, set()).add(f.name)
            for key in unpinned:
                floating.setdefault(key, set()).add(f.name)
            if unsupported:
                unchecked.add(f.name)
    return pins, floating, unchecked


class DenyRedirects(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def parse_response(body, expected):
    result = body.get("results") if isinstance(body, dict) else None
    if not isinstance(result, list) or len(result) != expected:
        raise ValueError("incomplete advisory response")
    findings = []
    for row in result:
        if not isinstance(row, dict) or row.get("next_page_token"):
            raise ValueError("advisory result is incomplete; no clean result can be inferred")
        items = row.get("vulns", [])
        if not isinstance(items, list):
            raise ValueError("invalid advisory result")
        ids = [v.get("id") if isinstance(v, dict) else None for v in items]
        if any(not isinstance(v, str) or not OSV_ID.fullmatch(v) for v in ids):
            raise ValueError("invalid advisory identifier")
        findings.append(sorted(set(ids)))
    return findings


def fetch(keys):
    queries = [{"package": {"ecosystem": e, "name": n}, "version": v} for e, n, v in keys]
    req = Request(ENDPOINT, data=json.dumps({"queries": queries}).encode(),
                  headers={"Content-Type": "application/json"}, method="POST")
    with build_opener(DenyRedirects()).open(req, timeout=20) as response:
        body = response.read(2_000_001)
        if len(body) > 2_000_000:
            raise ValueError("advisory response exceeded safe size")
    return parse_response(json.loads(body), len(keys))


def self_test():
    assert parse("run: npm install --ignore-scripts @example/test@1.2.3") == ([("npm", "@example/test", "1.2.3")], [], False)
    assert parse("python -m pip install -q Pillow==11.3.0 pypdf") == ([("PyPI", "pillow", "11.3.0")], [("PyPI", "pypdf")], False)
    assert parse("/tmp/review/bin/pip install -q pillow") == ([], [("PyPI", "pillow")], False)
    assert parse("npm ci") == ([], [], True)
    assert parse("npm install --ignore-scripts $(choose_package)") == ([], [], True)
    assert parse_response({"results": [{"vulns": [{"id": "FIXTURE-1"}]}, {}]}, 2) == [["FIXTURE-1"], []]
    for malformed in ({"results": []}, {"results": [{"next_page_token":"x"}]}, {"results": [{"vulns":[{"id":"invalid id"}]}]}):
        try:
            parse_response(malformed, 1)
        except ValueError:
            continue
        raise AssertionError("False clean result")


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--live", action="store_true", help="Send only ecosystem, package and exact public version to OSV.")
    p.add_argument("--output", type=Path)
    args = p.parse_args()
    self_test()
    pinned, floating, unchecked = discover(ROOT / ".github/workflows")
    keys = sorted(pinned)
    if not keys:
        p.error("no exact versions found; refusing to report a clean scan")
    now = datetime.now(timezone.utc).isoformat(timespec="seconds")
    report = {"checked_at_utc": now, "scope": "Recognized direct npm and PyPI declarations in tracked workflows",
              "packages": [], "unversioned_direct": [
                  {"ecosystem": e, "name": n, "workflows": sorted(floating[e, n])} for e, n in sorted(floating)],
              "unsupported_install_forms": sorted(unchecked), "status": "inventory-only"}
    findings = [[] for _ in keys]
    if args.live:
        try:
            findings = fetch(keys)
            report["status"] = "findings" if any(findings) else "no-matches-in-scope"
        except (URLError, HTTPError, TimeoutError, ValueError, OSError) as error:
            report["status"] = "unavailable"
            report["error_category"] = type(error).__name__
    for (e, n, v), ids in zip(keys, findings):
        rep = {"ecosystem":e, "name":n, "version":v, "workflows":sorted(pinned[e,n,v])}
        if report["status"] in {"findings", "no-matches-in-scope"}:
            rep["advisory_ids"] = ids
        report["packages"].append(rep)
    if args.output:
        args.output.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    matches = sum(bool(x) for x in findings)
    observed = f"{matches} with advisory matches" if report["status"] in {"findings", "no-matches-in-scope"} else "advisory counts not measured"
    print(f"{report['status']}: {len(keys)} exact versions, {observed}, {len(floating)} floating packages; advisory matches are not evidence of compromise.")
    if args.live and report["status"] == "unavailable":
        sys.exit(2)
