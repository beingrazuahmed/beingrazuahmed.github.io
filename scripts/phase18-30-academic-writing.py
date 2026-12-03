"""Deterministic academic writing and review rehearsal with invented records."""
import argparse
from dataclasses import dataclass, replace, asdict
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REPORT = ROOT / "quality-artifacts/phase18-30-academic-writing.json"
# Templates use typed, exact statements rather than claiming to fact-check free text.
LAYOUT = {
    "manuscript-outline": ("objective", "method", "result", "limitation"),
    "revision-response": ("review-comment", "revised-passage", "limitation"),
    "coauthor-update": ("status", "next-review"),
}
AUDIENCE = {
    "manuscript-outline": "project-review",
    "revision-response": "editor-review-draft",
    "coauthor-update": "coauthor-review-draft",
}


@dataclass(frozen=True)
class Evidence:
    id: str
    field: str
    text: str
    revision: int = 1
    active: bool = True
    project: str = "toy-project"


@dataclass(frozen=True)
class Draft:
    id: str
    author: str
    kind: str
    audience: str
    project: str
    revision: int
    evidence_ids: tuple[str, ...]


@dataclass(frozen=True)
class Review:
    draft_id: str
    revision: int
    digest: str
    reviewer: str
    decision: str


def digest(obj):
    return hashlib.sha256(json.dumps(obj, sort_keys=True, ensure_ascii=True,
                                     separators=(",", ":")).encode()).hexdigest()


def prepare(draft, catalogue):
    if draft.kind not in LAYOUT or draft.audience != AUDIENCE[draft.kind]:
        raise ValueError("unsupported kind or audience")
    if draft.revision < 1 or not all((draft.id, draft.author, draft.project)):
        raise ValueError("invalid draft identity")
    needed = LAYOUT[draft.kind]
    if len(draft.evidence_ids) != len(needed) or len(set(draft.evidence_ids)) != len(needed):
        raise ValueError("missing or duplicate inputs")
    records = []
    for key, field in zip(draft.evidence_ids, needed):
        record = catalogue.get(key)
        if (record is None or record.id != key or not record.active or
                record.project != draft.project or record.field != field or
                record.revision < 1 or not record.text.strip()):
            raise ValueError("unavailable, wrong-project or mismatched evidence")
        records.append(record)
    content = [{"section": record.field, "text": record.text,
                "evidence": {"id": record.id, "revision": record.revision}}
               for record in records]
    return digest({"draft": asdict(draft), "sections": content}), content


def revise(draft, evidence_ids):
    return replace(draft, evidence_ids=tuple(evidence_ids), revision=draft.revision + 1)


def review(draft, catalogue, reviewer, reviewer_projects, decision):
    if (not reviewer or reviewer == draft.author or
            draft.project not in reviewer_projects or decision not in {"approve", "changes-requested"}):
        raise ValueError("review must be recorded by another assigned reviewer")
    fingerprint, _ = prepare(draft, catalogue)
    return Review(draft.id, draft.revision, fingerprint, reviewer, decision)


def preview(draft, catalogue, latest_reviews, current_assignments):
    receipt = latest_reviews.get(draft.id)
    fingerprint, content = prepare(draft, catalogue)
    if (receipt is None or receipt.decision != "approve" or receipt.draft_id != draft.id or
            receipt.revision != draft.revision or receipt.reviewer == draft.author or
            draft.project not in current_assignments.get(receipt.reviewer, ()) or
            receipt.digest != fingerprint):
        raise ValueError("current independent approval required")
    # Intentionally no recipient/address, dispatch, filesystem or publisher API.
    return {"label": "Reviewed draft only; not sent or submitted",
            "kind": draft.kind, "audience": draft.audience,
            "revision": draft.revision, "sections": content}


def fixtures():
    pairs = {
        "objective": "Compare two fictional counting methods.",
        "method": "The fictional comparison used one invented batch.",
        "result": "In the toy batch, methods agreed on 8 of 10 cases.",
        "limitation": "One toy batch cannot establish general performance.",
        "review-comment": "Toy comment 1: define what counts as agreement.",
        "revised-passage": "Toy Methods, paragraph 2 now defines agreement per case.",
        "status": "The fictional outline is in internal review.",
        "next-review": "Check the dependent table before the next internal review.",
    }
    catalogue = {key: Evidence(key, key, value) for key, value in pairs.items()}
    catalogue["result-new"] = Evidence("result-new", "result",
                                       "In the revised toy batch, methods agreed on 9 of 10 cases.")
    drafts = {kind: Draft("toy-" + kind, "toy-author", kind, AUDIENCE[kind], "toy-project", 1, fields)
              for kind, fields in LAYOUT.items()}
    return catalogue, drafts


def audit():
    passed = []

    def check(name, condition):
        if not condition:
            raise ValueError(name)
        passed.append(name)

    def reject(name, fn, *args):
        try:
            fn(*args)
        except ValueError:
            passed.append(name)
        else:
            raise ValueError(name)

    ev, drafts = fixtures()
    reviewer = "toy-reviewer"
    grants = {reviewer: {"toy-project"}}
    outputs = {}
    receipts = {}
    for kind, draft in drafts.items():
        reject(kind + ": pre-review preview blocked", preview, draft, ev, {}, grants)
        receipt = review(draft, ev, reviewer, grants[reviewer], "approve")
        receipts[kind] = receipt
        result = preview(draft, ev, {draft.id: receipt}, grants)
        check(kind + ": all required sections in order",
              tuple(section["section"] for section in result["sections"]) == LAYOUT[kind])
        check(kind + ": each statement matches its versioned evidence",
              all(s["text"] == ev[s["evidence"]["id"]].text and
                  s["evidence"]["revision"] == ev[s["evidence"]["id"]].revision
                  for s in result["sections"]))
        check(kind + ": review only, no delivery data",
              set(result) == {"label", "kind", "audience", "revision", "sections"} and
              result["label"] == "Reviewed draft only; not sent or submitted")
        outputs[kind] = result

    outline = drafts["manuscript-outline"]
    receipt = receipts[outline.kind]
    latest = {outline.id: receipt}
    reject("self-approval blocked", review, outline, ev, outline.author, grants[reviewer], "approve")
    reject("unassigned reviewer blocked", review, outline, ev, reviewer, {"other"}, "approve")
    reject("empty reviewer blocked", review, outline, ev, "", grants[reviewer], "approve")
    reject("unsupported review decision blocked", review, outline, ev, reviewer, grants[reviewer], "submit")
    declined = review(outline, ev, reviewer, grants[reviewer], "changes-requested")
    reject("a later request for changes supersedes approval", preview, outline, ev,
           {**latest, outline.id: declined}, grants)
    reject("revoked review access invalidates preview", preview, outline, ev, latest, {})
    reject("approval cannot be transferred to a different draft", preview,
           replace(outline, id="other-draft"), ev, latest, grants)
    reject("external destination is not a supported audience", prepare,
           replace(outline, audience="send-to-editor"), ev)
    reject("missing limitation blocked", prepare, replace(outline, evidence_ids=outline.evidence_ids[:-1]), ev)
    reject("duplicate inputs blocked", prepare, replace(outline, evidence_ids=("objective",)*4), ev)
    reject("unknown evidence cannot produce a citation", prepare,
           replace(outline, evidence_ids=("objective", "method", "missing", "limitation")), ev)
    reject("wrong evidence type blocked", prepare,
           replace(outline, evidence_ids=("objective", "status", "result", "limitation")), ev)
    reject("cross-project evidence blocked", preview, outline,
           {**ev, "result": replace(ev["result"], project="other")}, latest, grants)
    reject("withdrawn evidence invalidates review", preview, outline,
           {**ev, "result": replace(ev["result"], active=False)}, latest, grants)
    reject("evidence revision invalidates review even when prose stays the same", preview,
           outline, {**ev, "result": replace(ev["result"], revision=2)}, latest, grants)
    reject("silent prose edit invalidates review even without version increment", preview,
           outline, {**ev, "result": replace(ev["result"], text="Unreviewed text.")}, latest, grants)
    changed = revise(outline, ("objective", "method", "result-new", "limitation"))
    reject("revision cannot reuse approval", preview, changed, ev, latest, grants)
    newer = review(changed, ev, reviewer, grants[reviewer], "approve")
    updated = preview(changed, ev, {changed.id: newer}, grants)
    check("fresh review allows the revised evidence only",
          updated["revision"] == 2 and updated["sections"][2]["text"] == ev["result-new"].text)
    check("review fingerprint is independent of catalogue insertion order",
          prepare(outline, dict(reversed(list(ev.items()))))[0] == receipt.digest)

    return {"phase": "18.30", "data": "invented academic fixtures only",
            "network_calls": 0, "deliveries": 0, "checks_passed": len(passed),
            "checks": passed, "sample_reviewed_drafts": outputs,
            "script_sha256": hashlib.sha256(Path(__file__).read_bytes()).hexdigest()}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--check", action="store_true")
    mode.add_argument("--write-report", action="store_true")
    args = parser.parse_args()
    result = audit()
    output = (json.dumps(result, indent=2, sort_keys=True) + "\n").encode()
    if args.write_report:
        REPORT.write_bytes(output)
    elif REPORT.read_bytes() != output:
        raise SystemExit("Phase 18.30 reviewed draft report differs; inspect before regenerating.")
    print(f"Phase 18.30: {result['checks_passed']} offline academic writing checks passed.")


if __name__ == "__main__":
    main()
