#!/usr/bin/env python3
"""Fail release checks on selected credential patterns and private paths."""
from collections import Counter
from pathlib import Path, PurePosixPath
import argparse
import json
import re
import subprocess
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[1]
TEXT = frozenset(".html .htm .js .mjs .cjs .ts .css .json .map .xml .svg .txt .md .yml .yaml .jsonld .ini .toml .cfg .csv .tsv .py .sh .webmanifest".split())
PRIVATE_DIRS = {"private", "owner-only", "command-center-private", "data-hub-private", ".secrets"}
KEY_SUFF = {".p12", ".pfx", ".jks", ".pkcs12", ".key"}
SENSITIVE_BASE = {"credentials.json", "service-account.json", "secrets.json", "id_rsa", "id_ed25519", ".npmrc", ".netrc"}
RULES = {
    "private-key block": re.compile(r"-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----"),
    "version-control token": re.compile(r"(?<![\w-])(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,})(?![\w-])"),
    "model-provider secret": re.compile(r"(?<![\w-])sk-(?:(?:proj|svcacct|ant-api\d{2})-)?[A-Za-z0-9_-]{32,}(?![\w-])"),
    "cloud access identifier": re.compile(r"(?<![A-Z0-9])(?:AKIA|ASIA)[A-Z0-9]{16}(?![A-Z0-9])"),
    "literal sensitive field": re.compile(
        r"""(?ix)(?:^|[^\w])(?:["']?(?:api[_-]?key|client[_-]?secret|access[_-]?token|refresh[_-]?token|secret[_-]?access[_-]?key|database[_-]?url)["']?)\s*[:=]\s*["']([a-z0-9_:\-/.+@]{18,})["']"""
    ),
    "literal authorization value": re.compile(r"""(?ix)\bauthorization["']?\s*[:=]\s*["'](?:bearer|basic)\s+[a-z0-9._+\-/=]{16,}["']"""),
}


def private_path(rel):
    p = PurePosixPath(rel)
    parts = [x.casefold() for x in p.parts]
    leaf = parts[-1]
    return (bool(PRIVATE_DIRS.intersection(parts[:-1]))
            or leaf in SENSITIVE_BASE
            or leaf == ".env" or leaf.startswith(".env.")
            or p.suffix.casefold() in KEY_SUFF)


def scan(root, names):
    findings, counts = [], Counter()
    for rel in sorted(set(names)):
        counts["paths_checked"] += 1
        p = root / rel
        if any((root / parent).is_symlink() for parent in PurePosixPath(rel).parents if str(parent) != ".") or p.is_symlink():
            findings.append({"path": rel, "rule": "symbolic link requires review"})
            continue
        if private_path(rel):
            findings.append({"path": rel, "rule": "reserved private path"})
            continue
        if p.suffix.casefold() not in TEXT:
            counts["non_text_paths"] += 1
            continue
        try:
            s = p.read_text(encoding="utf-8")
        except (OSError, UnicodeError):
            findings.append({"path": rel, "rule": "text candidate could not be read as UTF-8"})
            continue
        counts["text_paths_scanned"] += 1
        for rule, pattern in RULES.items():
            match = pattern.search(s)
            if match:
                findings.append({"path": rel, "line": s.count("\n", 0, match.start()) + 1, "rule": rule})
    return {"counts": dict(counts), "findings": findings}


def self_test():
    with TemporaryDirectory() as d:
        p = Path(d)
        files = {
            "safe.html": '<meta name="description" content="clear">\n<script data-cf-beacon=\'{"token":"public-config"}\'></script>',
            "safe.js": "const apiKey = process.env.API_KEY",
            "check.js": 'const api_key = "' + 'Z' * 24 + '";',
            "inline.js": 'const h={Authorization:"Bearer ' + 'a' * 24 + '"};',
            "literal.txt": "BEGIN TEST\n" + "gh" + "p_" + "Z" * 36,
            ".env.local": "",
            "data-hub-private/state.json": "{}",
        }
        for f, value in files.items():
            path = p / f
            path.parent.mkdir(exist_ok=True, parents=True)
            path.write_text(value, encoding="utf-8")
        results = scan(p, files)
        expected = {k for k in files if not k.startswith("safe")}
        if {x["path"] for x in results["findings"]} != expected or "Z" * 24 in json.dumps(results):
            raise AssertionError("public-boundary detector fixture failed")


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--snapshot", type=Path, help="Check a clean exported snapshot instead of the tracked checkout")
    cli.add_argument("--self-test", action="store_true")
    args = cli.parse_args()
    self_test()
    if args.self_test:
        print("PASS: public identifiers accepted, seeded credential and private-path findings redacted")
        raise SystemExit(0)
    if args.snapshot:
        root = args.snapshot.resolve()
        if not root.is_dir():
            cli.error("snapshot directory not found")
        names = [p.relative_to(root).as_posix() for p in root.rglob("*") if p.is_file() or p.is_symlink()]
    else:
        root = ROOT
        out = subprocess.check_output(["git", "ls-files", "-z"], cwd=root).decode("utf-8")
        names = [n for n in out.split("\x00") if n]
    if not names:
        cli.error("no candidate paths found")
    report = scan(root, names)
    print(json.dumps(report, indent=2))
    raise SystemExit(bool(report["findings"]))
