#!/usr/bin/env python3
"""Disposable JSON-to-SQLite-to-JSON rehearsal for approved public references."""
import copy
from contextlib import closing
import hashlib
import json
from pathlib import Path
import sqlite3
import tempfile

ROOT = Path(__file__).resolve().parents[1]
HUB = ROOT / "documents/data-hub-v1.json"
POLICY = ROOT / "docs/phase17-11-ask-source-policy.json"


def need(ok, text):
    if not ok:
        raise ValueError(text)


def encoded(data):
    return (json.dumps(data, ensure_ascii=False, indent=2, allow_nan=False) + "\n").encode()


def digest(data):
    return hashlib.sha256(data).hexdigest()


def validate(data, policy):
    need(type(data) is dict and set(data) == {"schemaVersion", "mode", "records"}
         and type(data["schemaVersion"]) is int and data["schemaVersion"] == 1
         and data["mode"] == "public-metadata-reference", "unknown schema or mode")
    expected = {"mra:" + row["id"]: row for row in policy["records"]}
    ids = [row["id"] for row in data["records"]]
    need(len(set(ids)) == len(ids) and set(ids) == set(expected), "duplicate or unapproved ID")
    for row in data["records"]:
        p = expected[row["id"]]
        need(row["visibility"] == p["visibility"] == "public"
             and row["rights"]["allowedUse"] == p["allowed_use"] == "reference_metadata"
             and row["lineage"]["sourceUrl"] == p["url"]
             and row["lineage"]["sourceId"] == p["id"]
             and row["kind"] == p["record_type"]
             and row["rights"]["statedLicense"] == p.get("stated_license")
             and row["rights"]["evidenceUrl"] == p.get("license_evidence"),
             "public source or rights drift")


def connect(path):
    return sqlite3.connect(path, isolation_level=None, timeout=2)


def create(db):
    db.executescript("""
        CREATE TABLE snapshot (
            slot INTEGER PRIMARY KEY CHECK (slot = 1),
            sha256 TEXT NOT NULL CHECK (length(sha256) = 64),
            schema_version INTEGER NOT NULL CHECK (schema_version = 1),
            mode TEXT NOT NULL CHECK (mode = 'public-metadata-reference')
        );
        CREATE TABLE records (
            ordinal INTEGER PRIMARY KEY CHECK (ordinal >= 0),
            id TEXT NOT NULL UNIQUE,
            json TEXT NOT NULL
        );
    """)


def export(db):
    sha, schema, mode = db.execute("SELECT sha256, schema_version, mode FROM snapshot").fetchone()
    rows = db.execute("SELECT ordinal, id, json FROM records ORDER BY ordinal").fetchall()
    values = [json.loads(row[2]) for row in rows]
    need(all(i == row[0] and values[i]["id"] == row[1] for i, row in enumerate(rows)),
         "damaged SQLite record mapping")
    payload = encoded({"schemaVersion": schema, "mode": mode, "records": values})
    need(digest(payload) == sha, "damaged SQLite export")
    return payload


def migrate(db, data, policy, expected, *, interrupt=False):
    validate(data, policy)
    target = digest(encoded(data))
    db.execute("BEGIN IMMEDIATE")
    try:
        old = db.execute("SELECT sha256 FROM snapshot").fetchone()
        current = old[0] if old else None
        if old:
            export(db)  # A matching version marker without matching contents is not a no-op.
        if current == target:
            db.execute("ROLLBACK")
            return "no-op"
        need(current == expected, "stale migration baseline")
        db.execute("DELETE FROM records")
        if interrupt:
            raise ValueError("simulated interruption")
        db.executemany("INSERT INTO records VALUES (?, ?, ?)",
                       [(i, row["id"], encoded(row).decode()) for i, row in enumerate(data["records"])])
        db.execute("REPLACE INTO snapshot VALUES (1, ?, ?, ?)", (target, data["schemaVersion"], data["mode"]))
        need(export(db) == encoded(data), "pre-commit round trip differs")
        db.execute("COMMIT")
        return "updated"
    except Exception:
        db.execute("ROLLBACK")
        raise


def main():
    original = HUB.read_bytes()
    data, policy = json.loads(original), json.loads(POLICY.read_bytes())
    need(encoded(data) == original, "the canonical JSON encoding changed")
    need(len(data["records"]) == 5, "unexpected approved reference count")
    base = digest(original)
    checks = []
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp) / "fixture.sqlite"
        with closing(connect(path)) as db:
            create(db)
            need(migrate(db, data, policy, None) == "updated" and export(db) == original,
                 "initial migration differs")
            checks.append("byte-identical-ordered-round-trip")
        with closing(connect(path)) as db, closing(connect(path)) as contender:
            need(export(db) == original, "reopened snapshot differs")
            need(migrate(db, data, policy, None) == "no-op", "duplicate replay was not a no-op")
            checks.append("reopened-and-duplicate-replay-no-op")
            newer = copy.deepcopy(data)
            next_title = "[synthetic fixture] corrected portfolio title"
            target = next(row for row in newer["records"] if row["id"] == "mra:portfolio-research")
            target["title"] = next_title
            corrupt = copy.deepcopy(newer)
            corrupt["records"][0]["rights"]["allowedUse"] = "not-approved"
            duplicate = copy.deepcopy(newer)
            duplicate["records"].append(duplicate["records"][0])
            invalid_schema = {**data, "schemaVersion": 2}
            def reject(label, fn, reason, preserved, db_to_read=db):
                try:
                    fn()
                except ValueError as error:
                    need(reason in str(error) and export(db_to_read) == preserved, label + " changed the snapshot")
                    checks.append(label)
                else:
                    raise ValueError(label + " was not rejected")
            for label, sample, reason in (
                ("rights-drift", corrupt, "rights drift"), ("duplicate-id", duplicate, "duplicate"),
                ("unknown-schema", invalid_schema, "unknown schema"),
            ):
                reject(label, lambda: migrate(db, sample, policy, base), reason, original)
            reject("interrupted-transaction-rolls-back",
                   lambda: migrate(db, newer, policy, base, interrupt=True), "interruption", original)
            need(migrate(db, newer, policy, base) == "updated", "fixture update did not commit")
            reject("stale-competing-update", lambda: migrate(contender, data, policy, base),
                   "stale migration baseline", encoded(newer), contender)
            need(migrate(db, data, policy, digest(encoded(newer))) == "updated" and export(db) == original,
                 "authorized isolated rollback did not recover original")
            checks.append("isolated-rollback-restores-original")
    need(HUB.read_bytes() == original, "source changed")
    print(json.dumps({"sourceSha256": base, "publicRecords": len(data["records"]),
                      "checksPassed": checks, "networkCalls": 0,
                      "canonicalStore": "unchanged JSON", "sqlAdoption": "deferred"}, indent=2))


if __name__ == "__main__":
    main()
