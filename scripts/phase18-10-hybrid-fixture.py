#!/usr/bin/env python3
"""Compare lexical, dense and guarded hybrid retrieval on invented fixtures only."""
import argparse
from fractions import Fraction
from hashlib import sha256
import json
from pathlib import Path
import re
import runpy

ROOT = Path(__file__).resolve().parents[1]
BASELINE = ROOT / "quality-artifacts/phase18-9-synthetic-index.json"
REPORT = ROOT / "quality-artifacts/phase18-10-hybrid-fixture.json"
RRF_K = 8
WEIGHTS = {"lexical": Fraction(1, 4), "dense": Fraction(3, 4)}
IDENTIFIERS = {
    "RFX-SKY-101": "fictional:observatory",
    "RFX-ARC-202": "fictional:archive",
    "RFX-ACC-303": "fictional:access",
    "RFX-LGT-404": "fictional:lighting",
    "RFX-CYC-505": "fictional:cycles",
    "RFX-HBR-606": "fictional:harbor",
}
CHALLENGE = (
    ("id-sky", "RFX-SKY-101", "fictional:observatory", "identifier"),
    ("id-archive", "look up rfx-arc-202", "fictional:archive", "identifier"),
    ("id-access", "record RFX-ACC-303", "fictional:access", "identifier"),
    ("id-lights", "(RFX-LGT-404)?", "fictional:lighting", "identifier"),
    ("id-cycles", "find RFX-CYC-505", "fictional:cycles", "identifier"),
    ("id-harbor", "RFX-HBR-606 tide gauge water levels", "fictional:harbor", "identifier"),
    ("id-unknown", "telescope optics RFX-SKY-109", None, "challenge-negative"),
    ("id-malformed", "RFX SKY 101 telescope optics", None, "challenge-negative"),
    ("id-conflict", "bicycle wheel brakes RFX-SKY-101", None, "challenge-negative"),
    ("id-multiple", "compare (RFX-SKY-101), and RFX-ARC-202", None, "challenge-negative"),
)


def identifier_intent(text):
    # These IDs belong only to the fixture namespace; do not normalize internal
    # punctuation and do not repair near-matches.
    candidates = [part.rstrip(".,;:?!)]") for part in re.findall(r"\brfx\b[^\s,;]*", text, re.I)]
    if not candidates:
        return "natural", None, text
    if any(not re.fullmatch(r"RFX-[A-Z]{3}-[0-9]{3}", value, re.I) for value in candidates):
        return "invalid-identifier", None, ""
    exact = {value.upper() for value in candidates}
    if any(value not in IDENTIFIERS for value in exact):
        return "unknown-identifier", None, ""
    if len(exact) != 1:
        return "multiple-identifiers", None, ""
    value = next(iter(exact))
    residual = re.sub(re.escape(value), " ", text, flags=re.I)
    return "exact-identifier", IDENTIFIERS[value], residual


def reciprocal_rank_fusion(lexical, dense, top_k):
    scores, channels = {}, {}
    for channel, ranked in (("lexical", lexical), ("dense", dense)):
        seen = set()
        for position, (key, _score) in enumerate(ranked, 1):
            if key in seen or not key.startswith("fictional:"):
                raise ValueError("Unexpected synthetic candidate")
            seen.add(key)
            scores[key] = scores.get(key, Fraction(0)) + WEIGHTS[channel] / (RRF_K + position)
            channels.setdefault(key, []).append(channel)
    order = sorted(scores, key=lambda key: (-scores[key], key))[:top_k]
    return [(key, scores[key], tuple(channels[key])) for key in order]


def evaluate_case(base, index, text):
    raw_lexical = index.rank(text, "lexical")
    raw_dense = index.rank(text, "dense")
    natural_dense_state, _ = base["serve"](raw_dense, index.coverage(text))
    unguarded = reciprocal_rank_fusion(raw_lexical, raw_dense, base["TOP_K"])
    route, identifier_target, residual = identifier_intent(text)
    lexical = raw_lexical
    if route != "natural":
        # A closed lexical identifier route is part of the lexical comparison.
        lexical = [(identifier_target, 1.0)] if identifier_target else []
    if route == "exact-identifier":
        residual_dense = index.rank(residual, "dense")
        state, suggested = base["serve"](residual_dense, index.coverage(residual))
        if state == "ambiguous" or (state == "match" and suggested != identifier_target):
            result, hybrid = "identifier-topic-conflict", []
        else:
            result, hybrid = "exact-identifier", [(identifier_target, Fraction(1), ("identifier",))]
    elif route != "natural":
        result, hybrid = route, []
    elif natural_dense_state != "match":
        # Fusion is a ranking technique, not permission to revive an abstention.
        result, hybrid = natural_dense_state, []
    else:
        allowed = {key for key, score in raw_dense if score >= base["MIN_SCORE"]}
        hybrid = [candidate for candidate in unguarded if candidate[0] in allowed]
        result = "fused-match" if hybrid else "no-match"
    return lexical, raw_dense, hybrid, result, unguarded


def stable_bytes(obj):
    return json.dumps(obj, sort_keys=True, separators=(",", ":")).encode("utf-8")


def pos(ranked, expected):
    return next((index for index, row in enumerate(ranked, 1) if row[0] == expected), None)


def tally(rows):
    positive = [r for r in rows if r["expected"] is not None]
    negative = [r for r in rows if r["expected"] is None]
    return {
        "answerable": len(positive),
        "challengeIdentifierCases": sum(r["group"] == "identifier" for r in positive),
        "correctHybridAbstentions": sum(r["selected"] is None for r in negative),
        "totalAbstentionCases": len(negative),
        "unguardedWouldReturnOnAbstentionCases": sum(r["unguardedFirst"] is not None for r in negative),
        "hitAt3": {path: sum(r[path + "Rank"] is not None for r in positive)
                   for path in ("lexical", "dense", "hybrid")},
        "top1": {path: sum(r[path + "Rank"] == 1 for r in positive)
                 for path in ("lexical", "dense", "hybrid")},
        "naturalLanguageHitAt3": {path: sum(r[path + "Rank"] is not None for r in positive if r["group"] != "identifier")
                                  for path in ("lexical", "dense", "hybrid")},
    }


def build_report():
    base = runpy.run_path(str(ROOT / "scripts/phase18-9-synthetic-index.py"))
    committed = json.loads(BASELINE.read_bytes())
    if base["build_report"]() != committed or committed.get("scope") != "synthetic-offline-only":
        raise ValueError("Synthetic baseline drift")
    index = base["FixtureIndex"]()
    if set(IDENTIFIERS.values()) != set(index.dense) or len(IDENTIFIERS) != len(index.dense):
        raise ValueError("Synthetic identifier registry mismatch")
    rows = []
    for case_id, text, expected, group in (*base["CASES"], *CHALLENGE):
        lexical, dense, hybrid, state, naive = evaluate_case(base, index, text)
        rows.append({"id": case_id, "group": group, "expected": expected,
                     "lexicalRank": pos(lexical, expected), "denseRank": pos(dense, expected),
                     "hybridRank": pos(hybrid, expected),
                     "decision": state, "selected": hybrid[0][0] if hybrid else None,
                     "selectedChannels": hybrid[0][2] if hybrid else (),
                     "unguardedFirst": naive[0][0] if naive else None})
    return {
        "schemaVersion": 1, "scope": "synthetic-offline-only",
        "baselineFixtureSha256": committed["fixtureSha256"],
        "challengeFixtureSha256": sha256(stable_bytes([IDENTIFIERS, CHALLENGE])).hexdigest(),
        "indexedRecords": len(index.dense),
        "config": {"topK": base["TOP_K"], "reciprocalRankK": RRF_K,
                   "weights": {path: str(weight) for path, weight in WEIGHTS.items()}},
        "metrics": tally(rows), "cases": rows,
    }


def checks(report):
    rows = report["cases"]
    by_id = {r["id"]: r for r in rows}
    assert len(by_id) == len(rows)
    assert all(r["selected"] == r["expected"] for r in rows)
    assert by_id["id-sky"]["decision"] == "exact-identifier"
    assert by_id["id-unknown"]["decision"] == "unknown-identifier"
    assert by_id["id-malformed"]["decision"] == "invalid-identifier"
    assert by_id["id-conflict"]["decision"] == "identifier-topic-conflict"
    assert by_id["id-multiple"]["decision"] == "multiple-identifiers"
    assert by_id["mixed-paraphrase"]["decision"] == "ambiguous"
    assert by_id["outside-shared-word"]["decision"] == "no-match"
    assert by_id["outside-shared-word"]["unguardedFirst"] is not None
    assert any(r["selectedChannels"] == ("lexical", "dense") for r in rows)
    # Both channels contribute exactly once, with deterministic record ID tie-breaking.
    a, b = "fictional:a", "fictional:b"
    fused = reciprocal_rank_fusion([(a, 0.01), (b, 0.0)], [(b, 0.9), (a, 0.8)], 3)
    assert fused[0][0] == b and fused[0][1] == WEIGHTS["dense"]/9 + WEIGHTS["lexical"]/10
    assert reciprocal_rank_fusion([(a, 1.0)], [(b, 0.9)], 3) == [
        (b, Fraction(1, 12), ("dense",)), (a, Fraction(1, 36), ("lexical",))]
    assert build_report() == report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--check", action="store_true", help="Verify the committed offline report (default)")
    mode.add_argument("--write", action="store_true", help="Regenerate the fixed synthetic report")
    options = parser.parse_args()
    report = build_report()
    checks(report)
    output = (json.dumps(report, sort_keys=True, indent=2) + "\n").encode("utf-8")
    if options.write:
        REPORT.write_bytes(output)
    elif REPORT.read_bytes() != output:
        raise ValueError("Hybrid fixture report drift")
    print(json.dumps(report["metrics"], sort_keys=True))
    print("PASS: offline synthetic fusion; no portfolio embeddings, provider, or runtime integration")


if __name__ == "__main__":
    main()
