#!/usr/bin/env python3
"""Inventory declarative browser origins and direct GitHub Actions references."""
import argparse
from collections import Counter, defaultdict
from html.parser import HTMLParser
import json
from pathlib import Path
import re
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent.parent
PINS = {
    "actions/checkout": {
        "11d5960a326750d5838078e36cf38b85af677262",  # v4.4.0
        "11bd71901bbe5b1630ceea73d27597364c9af683",  # existing v4.2.2
    },
    "actions/setup-node": {"49933ea5288caeca8642d1e84afbd3f7d6820020"},
    "actions/upload-artifact": {"ea165f8d65b6e75b540449e92b4886f43607fa02"},
}
GATED = {
    "phase17-2-csp.yml", "phase17-3-dependencies.yml",
    "portfolio-integrity.yml", "production-quality.yml",
}
USES = re.compile(r"""^\s*(?:-\s*)?uses:\s*['"]?([^'"\s#]+)""")
CSS_ORIGIN = re.compile(r"""(?:url\(\s*['"]?|@import\s+['"])((?:https?:)?//[^\s'"\)]+)""", re.I)
WEB_URL = re.compile(r"(?:https?:)?//[^\s,'\"]+")


class HTMLOrigins(HTMLParser):
    def __init__(self):
        super().__init__()
        self.urls = []
        self.in_style = False

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        rel = set((attrs.get("rel") or "").lower().split())
        keys = {
            "script": ("src", "data-analytics-src"), "iframe": ("src",), "embed": ("src",),
            "object": ("data",), "img": ("src", "srcset"), "source": ("src", "srcset"),
            "audio": ("src",), "video": ("src", "poster"), "track": ("src",),
        }.get(tag, ())
        if tag == "link" and rel & {"stylesheet", "preconnect", "dns-prefetch", "preload", "modulepreload", "icon", "manifest"}:
            keys = ("href", "imagesrcset")
        for key in keys:
            value = attrs.get(key) or ""
            for url in WEB_URL.findall(value) if key.endswith("srcset") else [value]:
                self.urls.append((f"{tag}:{key}", url))
        self.urls.extend(("inline-css", u) for u in CSS_ORIGIN.findall(attrs.get("style") or ""))
        if tag == "style":
            self.in_style = True

    def handle_endtag(self, tag):
        if tag == "style":
            self.in_style = False

    def handle_data(self, data):
        if self.in_style:
            self.urls.extend(("inline-css", u) for u in CSS_ORIGIN.findall(data))


def inventory(root):
    origins = defaultdict(set)
    https_violations = set()
    for path in sorted(root.rglob("*")):
        rel = path.relative_to(root)
        if any(part.startswith(".") or part in {"node_modules", "quality-artifacts"} for part in rel.parts):
            continue
        if path.suffix.lower() not in {".html", ".css"} or not path.is_file():
            continue
        text = path.read_text(encoding="utf-8")
        if path.suffix.lower() == ".html":
            parser = HTMLOrigins()
            parser.feed(text)
            refs = parser.urls
        else:
            refs = [("css", u) for u in CSS_ORIGIN.findall(text)]
        for kind, url in refs:
            if not url.startswith(("https://", "http://", "//")):
                continue
            parsed = urlsplit(url)
            if parsed.hostname:
                host = parsed.hostname.lower()
                origins[host].add((rel.as_posix(), kind))
                if parsed.scheme == "http":
                    https_violations.add(f"{rel}: {host}")

    workflows = sorted((root / ".github/workflows").glob("*.y*ml"))
    actions = Counter()
    errors = []
    for path in workflows:
        for line in path.read_text(encoding="utf-8").splitlines():
            match = USES.match(line)
            if not match:
                continue
            spec = match[1]
            if spec.startswith("./"):
                continue
            actions[spec] += 1
            name, _, pin = spec.rpartition("@")
            if path.name in GATED and pin not in PINS.get(name, ()):
                errors.append(f"{path.name}: unapproved action ref {spec}")
    for name in GATED - {p.name for p in workflows}:
        errors.append(f"Missing gated workflow: {name}")
    return {
        "browser_hosts": {h: {"resources": sorted({k for _, k in links}), "files": len({f for f, _ in links})}
                          for h, links in sorted(origins.items())},
        "workflow_files": len(workflows),
        "external_action_references": sum(actions.values()),
        "mutable_or_unclassified_action_references": sum(n for a, n in actions.items() if not re.search(r"@[a-f\d]{40}$", a)),
        "action_references": dict(sorted(actions.items())),
        "gated_workflows": sorted(GATED),
        "errors": errors + [f"Explicit HTTP resource: {p}" for p in sorted(https_violations)],
    }


def self_test():
    parser = HTMLOrigins()
    parser.feed('''<a href="https://example.com">link</a><script src="/local.js"></script>
        <link rel="canonical" href="https://example.com"><script src="https://cdn.example.net/code.js"></script>
        <img srcset="https://img.example.net/a 1x, //img.example.net/b 2x">
        <style>@import "https://fonts.example.net/theme.css";</style>''')
    found = {(k, urlsplit(u).hostname) for k, u in parser.urls if urlsplit(u).hostname}
    assert found == {("script:src", "cdn.example.net"), ("img:srcset", "img.example.net"),
                     ("inline-css", "fonts.example.net")}
    assert USES.match("      - uses: actions/setup-node@v4  # note")[1] == "actions/setup-node@v4"
    assert not USES.match(" # uses: actions/setup-node@v4")


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--check", action="store_true")
    args = cli.parse_args()
    self_test()
    report = inventory(ROOT)
    if args.check:
        declared = json.loads((ROOT / "docs/phase17-3-browser-origins.json").read_text())
        hosts = report["browser_hosts"].keys()
        if hosts != declared.keys():
            report["errors"].append(f"Origin list changed: new={sorted(hosts-declared.keys())}; recorded but absent={sorted(declared.keys()-hosts)}")
        for host in sorted(hosts & declared.keys()):
            actual = report["browser_hosts"][host]["resources"]
            if actual != declared[host]["resources"]:
                report["errors"].append(f"Review changed resource types for {host}: {actual}")
    print(json.dumps(report, indent=2))
    if args.check and report["errors"]:
        raise SystemExit(1)
