#!/usr/bin/env python3
"""Stage reviewed public reference metadata in memory; never fetch source content."""
import argparse
from copy import deepcopy
from hashlib import sha256
import importlib.util
import json
from pathlib import Path
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
CATALOGUE = ROOT / "documents/data-hub-v1.json"
POLICY = ROOT / "docs/phase17-11-ask-source-policy.json"
MANIFEST = ROOT / "documents/data-hub-intake-v1.json"
spec = importlib.util.spec_from_file_location(
    "ask_source_policy", ROOT / "scripts/check-ask-source-policy.py")
source_policy = importlib.util.module_from_spec(spec)
sys.dont_write_bytecode = True
spec.loader.exec_module(source_policy)

PURPOSE = source_policy.PURPOSE
SECTIONS = ("citation", "provenance")
MAX_CHUNK_BYTES = 2048
STATUSES = {
    "publisher-article": "published", "dataset-record": "published",
    "portfolio-page": "public-page", "software-record": "public-deposit",
}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def exact_keys(value, fields):
    return type(value) is dict and value.keys() == set(fields.split())


def compact(value):
    return json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode("utf-8")


def bounded(value, maximum):
    return (type(value) is str and 0 < len(value) <= maximum and
            value == value.strip() and all(ord(c) >= 32 and ord(c) != 127 for c in value))


def read_inputs():
    # Confirm the static catalogue still derives byte-for-byte from canonical
    # portfolio records before staging from it. No command takes a URL or path.
    subprocess.run(["node", str(ROOT / "scripts/data-hub-v1.cjs"), "--check"], check=True)
    policy_bytes, catalogue_bytes = POLICY.read_bytes(), CATALOGUE.read_bytes()
    policy, catalogue = json.loads(policy_bytes), json.loads(catalogue_bytes)
    return policy, catalogue, {
        "sourcePolicySha256": sha256(policy_bytes).hexdigest(),
        "catalogueSha256": sha256(catalogue_bytes).hexdigest(),
    }


def approved_records(policy, catalogue):
    index = source_policy.validate(policy)
    require(re.fullmatch(r"\d{4}-\d{2}-\d{2}", policy.get("policy_date", "")), "Invalid policy review date")
    require(exact_keys(catalogue, "schemaVersion mode records") and
            catalogue["schemaVersion"] == 1 and catalogue["mode"] == "public-metadata-reference",
            "Wrong catalogue schema or scope")
    require(type(catalogue["records"]) is list and len(catalogue["records"]) == len(index),
            "Policy and catalogue record counts differ")
    admitted = {}
    for row in catalogue["records"]:
        require(exact_keys(row, "id kind title status visibility identifiers portfolioUrl stewardship lineage rights"),
                "Unexpected catalogue field")
        require(exact_keys(row["lineage"], "sourceId sourceUrl policyReviewedOn canonicalId"),
                "Unexpected lineage field")
        require(exact_keys(row["rights"], "allowedUse statedLicense evidenceUrl note") and
                exact_keys(row["identifiers"], "doi version") and
                exact_keys(row["stewardship"], "catalogue"), "Unexpected metadata field")
        lineage, rights = row["lineage"], row["rights"]
        source_id = lineage["sourceId"]
        require(type(source_id) is str and source_id not in admitted, "Duplicate or invalid source key")
        request = {"source": source_id, "url": lineage["sourceUrl"], "use": rights["allowedUse"]}
        require(source_policy.decide(index, request), "Metadata source not approved")
        source = index[source_id]
        require(row["id"] == "mra:" + source_id and row["visibility"] == "public" and
                row["kind"] == source["record_type"] and STATUSES.get(row["kind"]) == row["status"],
                "Record identity, type, visibility or status drift")
        require(lineage["policyReviewedOn"] == policy["policy_date"] and
                (lineage["canonicalId"] is None or re.fullmatch(r"[a-z0-9-]+", lineage["canonicalId"])),
                "Missing or mismatched lineage")
        require(rights["statedLicense"] == source.get("stated_license") and
                rights["evidenceUrl"] == source.get("license_evidence") and
                rights["note"] == source["rightsholder_note"], "Rights evidence drift")
        require(bounded(row["title"], 512) and bounded(rights["note"], 512), "Metadata exceeded its field bound")
        require(row["portfolioUrl"].startswith("https://beingrazuahmed.github.io/") and
                bounded(row["portfolioUrl"], 512), "Missing public portfolio locator")
        for value in row["identifiers"].values():
            require(value is None or bounded(value, 160), "Metadata identifier exceeded its field bound")
        admitted[source_id] = row
    return index, admitted


def stage(index, admitted, request):
    # Consumers can request only an exact, already approved metadata reference.
    # Requests never carry extracted text, byte streams, URLs to fetch or markup.
    if not source_policy.decide(index, request):
        return None
    source_id = request["source"]
    row = admitted.get(source_id)
    if row is None or row["visibility"] != "public" or row["rights"]["allowedUse"] != PURPOSE:
        return None
    if request["url"] != row["lineage"]["sourceUrl"]:
        return None
    sections = {
        "citation": {key: row[key] for key in ("id", "kind", "title", "status", "identifiers", "portfolioUrl")},
        "provenance": {"id": row["id"], "visibility": row["visibility"], "lineage": row["lineage"], "rights": row["rights"]},
    }
    chunks = []
    for section in SECTIONS:
        payload = compact(sections[section])
        require(0 < len(payload) <= MAX_CHUNK_BYTES, "Metadata chunk exceeds its byte bound")
        chunks.append({"id": row["id"] + "#metadata-v1:" + section,
                       "section": section, "byteLength": len(payload),
                       "sha256": sha256(payload).hexdigest()})
    return chunks


def manifest(index, admitted, inputs):
    records = []
    for source_id in sorted(admitted):
        row = admitted[source_id]
        request = {"source": source_id, "url": row["lineage"]["sourceUrl"], "use": PURPOSE}
        chunks = stage(index, admitted, request)
        require(chunks is not None, "Approved metadata chunk could not be staged")
        records.append({
            "recordId": row["id"],
            "lineage": row["lineage"],
            "allowedUse": PURPOSE,
            "chunks": chunks,
        })
    flat = [chunk["id"] for row in records for chunk in row["chunks"]]
    require(len(flat) == len(set(flat)), "Duplicate chunk ID")
    return {
        "schemaVersion": 1, "mode": "public-metadata-digests-only",
        "inputs": inputs, "records": records,
    }


def self_test(policy, catalogue, index, admitted, inputs, output):
    source_id = next(iter(admitted))
    row = admitted[source_id]
    good = {"source": source_id, "url": row["lineage"]["sourceUrl"], "use": PURPOSE}
    require(len(stage(index, admitted, good)) == len(SECTIONS), "Positive fixture failed")
    for use in ("fetch", "ingest", "retrieve_full_text", "embed", "external_model", "train", "private_corpus"):
        require(stage(index, admitted, {**good, "use": use}) is None, "Prohibited use accepted")
    for request in ({**good, "source": "unreviewed"}, {**good, "url": good["url"] + "?download=1"},
                    {**good, "url": good["url"] + "#other"}, {**good, "body": "synthetic text"}, None):
        require(stage(index, admitted, request) is None, "Unexpected request accepted")
    for state in ("restricted", "withdrawn", "approval-pending"):
        require(stage(index, {**admitted, source_id: {**row, "visibility": state}}, good) is None,
                "Non-public source accepted")
    require(stage({key: value for key, value in index.items() if key != source_id}, admitted, good) is None,
            "Withdrawn approval used from a stale catalogue")

    for field, value in (("title", "x" * 513), ("body", "synthetic text"), ("visibility", "restricted")):
        tampered = deepcopy(catalogue)
        tampered["records"][0][field] = value
        try:
            approved_records(policy, tampered)
        except ValueError:
            continue
        raise ValueError("Prohibited catalogue change accepted")
    tampered = deepcopy(catalogue)
    tampered["records"][0]["rights"]["note"] = "fabricated reuse permission"
    try:
        approved_records(policy, tampered)
    except ValueError:
        pass
    else:
        raise ValueError("Fabricated rights accepted")
    first = stage(index, admitted, good)
    title_change = {**row, "title": row["title"] + " (synthetic fixture)"}
    changed = stage(index, {**admitted, source_id: title_change}, good)
    require(first[0]["id"] == changed[0]["id"] and first[0]["sha256"] != changed[0]["sha256"] and
            first[1] == changed[1], "Stable ID or chunk locality failed")
    reverse = dict(reversed(list(admitted.items())))
    require(manifest(index, reverse, inputs) == output, "Manifest depends on input order")


def main():
    args = argparse.ArgumentParser(description=__doc__)
    mode = args.add_mutually_exclusive_group()
    mode.add_argument("--check", action="store_true", help="Default: verify the committed digest manifest")
    mode.add_argument("--write", action="store_true", help="Regenerate the manifest from the local public catalogue")
    options = args.parse_args()
    policy, catalogue, inputs = read_inputs()
    index, admitted = approved_records(policy, catalogue)
    output = manifest(index, admitted, inputs)
    self_test(policy, catalogue, index, admitted, inputs, output)
    encoded = (json.dumps(output, ensure_ascii=False, sort_keys=True, indent=2) + "\n").encode("utf-8")
    if options.write:
        MANIFEST.write_bytes(encoded)
    else:
        require(MANIFEST.read_bytes() == encoded, "Public digest manifest drift; review permissions and regenerate")
    print(f"PASS: {len(admitted)} approved metadata references, {len(admitted)*len(SECTIONS)} digests and deny-by-default fixtures")


if __name__ == "__main__":
    main()
