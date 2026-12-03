#!/usr/bin/env python3
"""Offline policy validation and default-deny reference decision. Never fetches a URL."""
import argparse
import json
from pathlib import Path
import re
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
POLICY = ROOT / "docs/phase17-11-ask-source-policy.json"
PURPOSE = "reference_metadata"
DISABLED = {
    "external_fetch", "document_ingestion", "embedding",
    "external_model", "training", "private_corpus",
}
FIELDS = {
    "id", "url", "record_type", "visibility", "rightsholder_note", "allowed_use",
    "stated_license", "license_evidence",
}
HTTPS_HOSTS = {"beingrazuahmed.github.io", "link.springer.com", "pmc.ncbi.nlm.nih.gov",
               "data.mendeley.com", "doi.org", "zenodo.org"}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def public_url(url):
    try:
        p = urlsplit(url)
        return (isinstance(url, str) and url.isascii() and not any(x.isspace() for x in url)
                and p.scheme == "https" and p.netloc in HTTPS_HOSTS
                and p.path.startswith("/") and ".." not in p.path
                and not any(x in url for x in ("%", "?", "#", "\\"))
                and not p.query and not p.fragment)
    except (ValueError, TypeError, AttributeError):
        return False


def validate(policy):
    require(policy.get("schema") == 1, "Unsupported policy version")
    require(policy.get("mode") == "metadata-references-only", "Unsupported policy mode")
    gates = policy.get("active_capabilities", {})
    require(type(gates) is dict and gates.keys() == DISABLED and all(v is False for v in gates.values()),
            "Only the disabled capabilities configuration is supported")
    require(isinstance(policy.get("records"), list) and bool(policy["records"]), "Missing source records")
    index, used_urls = {}, set()
    for row in policy["records"]:
        require(isinstance(row, dict) and row.keys() <= FIELDS, "Unexpected source record data")
        key = row.get("id", "")
        require(isinstance(key, str) and re.fullmatch("[a-z0-9]+(?:-[a-z0-9]+)*", key) and key not in index,
                "Invalid or duplicate source ID")
        require(row.get("visibility") == "public" and row.get("allowed_use") == PURPOSE,
                "Policy may only reference public metadata")
        require(public_url(row.get("url")) and row["url"] not in used_urls, "Invalid or duplicate source URL")
        require(bool(row.get("rightsholder_note")), "Missing scope note")
        if "stated_license" in row or "license_evidence" in row:
            require(bool(row.get("stated_license")) and public_url(row.get("license_evidence")),
                    "Incomplete license evidence")
        index[key] = row
        used_urls.add(row["url"])
    return index


def decide(index, request):
    # Additional keys (extracted text, prompts, request data) are forbidden at
    # this boundary. A true decision only permits a reference to the record.
    if (not isinstance(request, dict) or set(request) != {"source", "url", "use"}
            or not all(isinstance(v, str) for v in request.values())):
        return False
    record = index.get(request["source"])
    return bool(record and record["visibility"] == "public"
                and record["allowed_use"] == request["use"] == PURPOSE
                and record["url"] == request["url"])


def self_test(index):
    key, row = next(iter(index.items()))
    good = {"source": key, "url": row["url"], "use": PURPOSE}
    require(decide(index, good), "Expected reference to be allowed")
    for action in ("fetch", "ingest", "embed", "retrieve_full_text", "external_model", "train"):
        require(not decide(index, {**good, "use": action}), "Unsupported use permitted")
    for request in (
        {**good, "source": "not-approved"},
        {**good, "url": row["url"] + "?download=1"},
        {**good, "url": row["url"] + "#reference"},
        {**good, "url": "https://example.invalid/"},
        {**good, "content": "synthetic fixture"},
        {"url": row["url"], "use": PURPOSE},
    ):
        require(not decide(index, request), "Unregistered input permitted")
    require(not decide({key: {**row, "visibility": "private"}}, good), "Private record permitted")


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--source")
    cli.add_argument("--url")
    cli.add_argument("--use")
    a = cli.parse_args()
    policy = json.loads(POLICY.read_text(encoding="utf-8"))
    idx = validate(policy)
    self_test(idx)
    if any((a.source, a.url, a.use)):
        decision = decide(idx, {"source": a.source, "url": a.url, "use": a.use})
        print(json.dumps({"allowed": decision, "scope": "metadata reference only" if decision else "denied"}))
        raise SystemExit(0 if decision else 1)
    print(f"PASS: {len(idx)} public reference records; no fetch, ingest, embed, training, or external model access.")
