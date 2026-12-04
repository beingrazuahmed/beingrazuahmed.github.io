#!/usr/bin/env python3
"""Build, verify and rehearse a portable backup of approved public portfolio text."""
import argparse
import hashlib
import io
import json
from pathlib import Path
import re
import subprocess
import tarfile
from tempfile import TemporaryDirectory
from zipfile import ZIP_DEFLATED, BadZipFile, ZipFile, ZipInfo

FILES = tuple(sorted("""
data.js extra-data.js coursework-data.js v2-data.js
research.html publications.html resources.html research-catalogue.html research-discovery.html
docs/phase17-11-ask-source-policy.json docs/phase18-20-model-registry.json
docs/phase18-21-governance.json docs/phase18-23-public-core.json docs/phase18-27-workspace-policy.json
documents/data-hub-v1.json documents/data-hub-intake-v1.json documents/research-discovery-v1.json
documents/research-catalogue.csv documents/research-citations.bib documents/research-citations.csl.json
documents/reproducibility-index-v1.json documents/research-preservation-manifest-v1.json
quality-artifacts/phase18-19-source-freshness.json quality-artifacts/phase20-2-identifier-receipt.json
quality-artifacts/phase20-7-source-observations.json quality-artifacts/phase22-4-public-index-release.json
scripts/data-hub-v1.cjs scripts/phase19-4-citation-exports.cjs
scripts/phase22-4-index-release.cjs scripts/exact-source-version.cjs
""".split()))
META = "PORTFOLIO-BACKUP.json"
LIMIT = 2 * 1024 * 1024
CHECKS = ("data-hub-v1.cjs", "phase19-4-citation-exports.cjs", "phase22-4-index-release.cjs")


def require(predicate, reason):
    if not predicate:
        raise ValueError(reason)


def sha(blob):
    return hashlib.sha256(blob).hexdigest()


def metadata(revision, entries):
    return {"schema": 1, "revision": revision, "scope": "approved public portfolio core text",
            "files": {name: {"bytes": len(entries[name]), "sha256": sha(entries[name])} for name in FILES}}


def read_git(repo, revision):
    require(bool(re.fullmatch(r"[0-9a-f]{40}", revision)), "an exact Git commit SHA is required")
    raw = subprocess.run(["git", "-C", str(repo), "archive", "--format=tar", revision, "--", *FILES],
                         capture_output=True, check=True, timeout=30).stdout
    result = {}
    with tarfile.open(fileobj=io.BytesIO(raw), mode="r:") as tar:
        for item in tar:
            if item.isdir():
                continue
            require(item.isfile() and item.name in FILES and item.name not in result, "unexpected export member")
            require(0 < item.size <= LIMIT, "export member exceeds bound")
            result[item.name] = tar.extractfile(item).read()
    require(set(result) == set(FILES), "incomplete source export")
    require(sum(map(len, result.values())) <= LIMIT, "export exceeds bound")
    return result


def zipper(entries):
    out = io.BytesIO()
    with ZipFile(out, "w", compression=ZIP_DEFLATED, compresslevel=9) as z:
        for name, blob in entries:
            info = ZipInfo(name)
            info.external_attr = 0o100644 << 16
            z.writestr(info, blob, compress_type=ZIP_DEFLATED, compresslevel=9)
    return out.getvalue()


def pack(revision, payload):
    manifest = json.dumps(metadata(revision, payload), indent=2).encode() + b"\n"
    return zipper([(META, manifest), *((name, payload[name]) for name in FILES)])


def verify(blob, expected):
    require(0 < len(blob) <= LIMIT, "invalid archive size")
    require(bool(re.fullmatch(r"[0-9a-f]{64}", expected)) and sha(blob) == expected,
            "archive does not match the detached SHA-256")
    with ZipFile(io.BytesIO(blob)) as z:
        items = z.infolist()
        names = [i.filename for i in items]
        require(len(names) == len(FILES) + 1 and set(names) == {*FILES, META}, "member list differs")
        require(all(i.external_attr >> 16 == 0o100644 and not i.flag_bits & 1 for i in items),
                "unexpected archive member type")
        require(sum(i.file_size for i in items) <= LIMIT, "expanded archive exceeds bound")
        entries = {i.filename: z.read(i) for i in items}
    manifest = json.loads(entries.pop(META))
    revision = manifest.get("revision") if isinstance(manifest, dict) else None
    require(isinstance(revision, str) and re.fullmatch(r"[0-9a-f]{40}", revision), "invalid source revision")
    require(manifest == metadata(revision, entries), "file or manifest digest differs")
    return manifest, entries


def restore(blob, expected, target):
    manifest, entries = verify(blob, expected)
    # Never write directly into an existing checkout, even when empty.
    target.mkdir(mode=0o700, parents=False, exist_ok=False)
    for name, data in entries.items():
        file = target / name
        file.parent.mkdir(parents=True, exist_ok=True)
        with file.open("xb") as stream:
            stream.write(data)
    with (target / META).open("x", encoding="utf-8") as stream:
        stream.write(json.dumps(manifest, indent=2) + "\n")
    return manifest


def read_archive(path):
    with path.open("rb") as f:
        return f.read(LIMIT + 1)


def compare_baseline(folder, expected):
    require((folder / META).is_file(), "restore completion manifest missing")
    checks = {}
    require(set(expected["files"]) == set(FILES), "invalid baseline scope")
    for name in FILES:
        path = folder / name
        require(path.is_file() and not path.is_symlink(), "guarded baseline missing member")
        require(path.stat().st_size == expected["files"][name]["bytes"],
                "baseline changed; stop and reconcile")
        checks[name] = sha(path.read_bytes())
    require(checks == {k: v["sha256"] for k, v in expected["files"].items()},
            "baseline changed; stop and reconcile")
    return checks


def regenerate_from_trusted_copy(folder):
    for check in CHECKS:
        subprocess.run(["node", str(folder / "scripts" / check), "--check"],
                       cwd=folder, check=True, timeout=30, stdout=subprocess.DEVNULL)


def rehearse(blob, expected, output):
    manifest, entries = verify(blob, expected)
    tests = []

    def reject(label, fn, reason=None):
        try:
            fn()
        except (ValueError, BadZipFile, FileExistsError) as error:
            require(reason is None or reason in str(error), "unexpected rejection: " + label)
            tests.append(label)
        else:
            raise AssertionError("unsafe recovery accepted: " + label)

    with TemporaryDirectory() as work:
        work = Path(work)
        baseline, candidate, absent = (work / label for label in ("baseline", "candidate", "absent"))
        restore(blob, expected, baseline)
        compare_baseline(baseline, manifest)
        restore(blob, expected, candidate)
        regenerate_from_trusted_copy(candidate)
        compare_baseline(candidate, manifest)
        original = [(META, json.dumps(manifest).encode()), *entries.items()]
        altered = original.copy()
        name, first = altered[1]
        altered[1] = (name, bytes([first[0] ^ 1]) + first[1:])
        for label, rows, reason in (
            ("equal-size corruption", altered, "file or manifest digest differs"),
            ("missing file", original[:-1], "member list differs"),
            ("out-of-scope member", [*original, ("outside.txt", b"fixture")], "member list differs"),
        ):
            changed_zip = zipper(rows)
            reject(label, lambda: restore(changed_zip, sha(changed_zip), absent), reason)
            require(not absent.exists(), "invalid input left an output")
        reject("wrong detached SHA-256", lambda: restore(blob, "0" * 64, absent), "detached")
        reject("existing destination", lambda: restore(blob, expected, baseline))
        compare_baseline(baseline, manifest)
        # Simulate a newer working snapshot; never overwrite it with the rollback.
        safe_file = baseline / "research.html"
        safe_file.write_bytes(entries["research.html"] + b"\n<!-- simulated newer edit -->\n")
        preserved = safe_file.read_bytes()
        reject("newer working snapshot", lambda: compare_baseline(baseline, manifest), "baseline changed")
        require(safe_file.read_bytes() == preserved, "newer working copy was overwritten")

    result = {"phase": "22.6", "snapshotRevision": manifest["revision"], "archiveBytes": len(blob),
              "archiveSha256": expected, "filesVerified": len(FILES), "localGatesPassed": list(CHECKS),
              "rejectedCases": tests, "scope": manifest["scope"], "productionWritesDuringDrill": 0}
    if output:
        with output.open("x", encoding="utf-8") as stream:
            stream.write(json.dumps(result, indent=2) + "\n")
    print(json.dumps(result, indent=2))


def main():
    p = argparse.ArgumentParser(description=__doc__)
    sub = p.add_subparsers(dest="mode", required=True)
    b = sub.add_parser("build")
    b.add_argument("repo", type=Path)
    b.add_argument("revision")
    b.add_argument("archive", type=Path)
    r = sub.add_parser("restore")
    r.add_argument("archive", type=Path)
    r.add_argument("expected_sha256")
    r.add_argument("destination", type=Path)
    t = sub.add_parser("rehearse", help="Runs recovered checks: use only an independently trusted first-party snapshot")
    t.add_argument("archive", type=Path)
    t.add_argument("expected_sha256")
    t.add_argument("--receipt", type=Path)
    a = p.parse_args()
    try:
        if a.mode == "build":
            blob = pack(a.revision, read_git(a.repo, a.revision))
            verify(blob, sha(blob))
            with a.archive.open("xb") as f:
                f.write(blob)
            print(sha(blob))
        elif a.mode == "restore":
            manifest = restore(read_archive(a.archive), a.expected_sha256, a.destination)
            print(f"Recovered {len(FILES)} files from {manifest['revision']}. No code executed.")
        elif a.mode == "rehearse":
            rehearse(read_archive(a.archive), a.expected_sha256, a.receipt)
    except (OSError, ValueError, BadZipFile, subprocess.SubprocessError, tarfile.TarError) as error:
        p.exit(1, "Recovery stopped: " + str(error) + "\n")


if __name__ == "__main__":
    main()
