"""Offline regression fixtures, not reproductions or clinical evidence."""
import argparse
import hashlib
from html.parser import HTMLParser
from itertools import permutations
import json
import math
from pathlib import Path
from statistics import mean, median

ROOT = Path(__file__).resolve().parents[1]
REPORT = ROOT / "quality-artifacts/phase18-29-scientific-computing.json"
RECORDS = {
    "output-fastica": ("journal article", "10.1002/eng2.70575"),
    "output-ckd": ("journal article", "10.3329/ijss.v25i2.85732"),
    "output-pust-cafeteria-dataset": ("dataset", "10.17632/fn6yhzjz83.2"),
}


class Records(HTMLParser):
    def __init__(self):
        super().__init__()
        self.cards = {}
        self.active = None

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "article":
            self.active = attrs.get("id")
            if self.active in RECORDS:
                if self.active in self.cards:
                    raise ValueError("duplicate reference")
                self.cards[self.active] = (attrs, [])
        if self.active in self.cards and tag == "a":
            self.cards[self.active][1].append(attrs.get("href"))

    def handle_endtag(self, tag):
        if tag == "article":
            self.active = None


def signal_scores(truth, estimates):
    if len(truth) != 2 or len(estimates) != 2:
        raise ValueError("expected two sources")

    def similarity(a, b):
        if len(a) != len(b) or len(a) < 3 or not all(map(math.isfinite, (*a, *b))):
            raise ValueError("invalid signal")
        center_a, center_b = mean(a), mean(b)
        x = [v - center_a for v in a]
        y = [v - center_b for v in b]
        norm = math.hypot(*x) * math.hypot(*y)
        if not norm:
            raise ValueError("constant signal")
        return min(1.0, abs(math.fsum(p*q for p, q in zip(x, y)) / norm))

    matrix = [[similarity(a, b) for b in estimates] for a in truth]
    matches = [tuple(matrix[i][j] for i, j in enumerate(p)) for p in permutations(range(2))]
    return max(matches, key=lambda scores: (sum(scores), min(scores)))


def check_groups(train, holdout):
    if not train or not holdout or set(train) & set(holdout):
        raise ValueError("empty split or group leakage")


def impute(train, holdout):
    observed = [v for v in train if v is not None]
    if not observed or not all(math.isfinite(v) for v in observed):
        raise ValueError("no finite training evidence")
    center = median(observed)
    return [center if v is None else v for v in holdout]


def metrics(labels, scores):
    if not labels or len(labels) != len(scores) or any(y not in (0, 1) for y in labels):
        raise ValueError("invalid binary labels")
    if not all(math.isfinite(p) and 0 <= p <= 1 for p in scores):
        raise ValueError("invalid probability")
    prevalence = mean(labels)
    return {
        "brier": round(mean((p-y)**2 for y, p in zip(labels, scores)), 6),
        "prevalence_baseline_brier": round(mean((prevalence-y)**2 for y in labels), 6),
        "mean_prediction_minus_prevalence": round(mean(scores) - prevalence, 6),
    }


def annotation_qa(rows, allowed):
    ids, owners, splits = set(), {}, set()
    for image, family, split, label, box in rows:
        if not image or not family or image in ids or split not in {"train", "test"} or label not in allowed:
            raise ValueError("invalid image, split, or label")
        if owners.setdefault(family, split) != split:
            raise ValueError("derived images cross split")
        x1, y1, x2, y2 = box
        if not (0 <= x1 < x2 <= 1 and 0 <= y1 < y2 <= 1):
            raise ValueError("invalid normalized box")
        ids.add(image)
        splits.add(split)
    if splits != {"train", "test"}:
        raise ValueError("both splits must be represented")
    return {"images": len(ids), "image_families": len(owners)}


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

    records = Records()
    records.feed((ROOT / "publications.html").read_text(encoding="utf-8"))
    sources = []
    for record, (kind, doi) in RECORDS.items():
        attrs, links = records.cards[record]
        check(record + ": published card", attrs.get("data-output-bucket") == "published")
        check(record + ": expected record kind", attrs.get("data-output-kind") == kind)
        url = "https://doi.org/" + doi
        check(record + ": exact local DOI reference", url in links)
        sources.append({"portfolio_anchor": "publications.html#" + record, "doi": doi,
                        "kind": kind, "use": "topic pointer only; no source data used"})

    truth = ([1, 1, -1, -1, 1, 1, -1, -1], [1, -1, 1, -1, 1, -1, 1, -1])
    predictions = ([8-4*v for v in truth[1]], [3*v for v in truth[0]])
    recovery = [round(s, 6) for s in signal_scores(truth, predictions)]
    check("signal: sign, offset, scale and order invariance", recovery == [1, 1])
    check("signal: duplicate estimate cannot match both sources",
          min(signal_scores(truth, [truth[0], truth[0]])) == 0)
    mixture = ([a+b for a, b in zip(*truth)], [a-b for a, b in zip(*truth)])
    check("signal: mixed inputs score below separation fixture", max(signal_scores(truth, mixture)) < .8)
    reject("signal: reject constant output", signal_scores, truth, [truth[0], [0]*8])
    reject("signal: reject truncated output", signal_scores, truth, [truth[0], [1, 3, 4]])
    reject("signal: reject nonfinite output", signal_scores, truth, [truth[0], [math.nan]*8])

    check_groups(["a", "a", "b"], ["c", "d"])
    check("classification: repeated groups within a partition permitted", True)
    reject("classification: reject overlapping groups", check_groups, ["a", "b"], ["b", "c"])
    reject("classification: reject empty holdout", check_groups, ["a"], [])
    check("classification: train-only median unaffected by holdout outlier",
          impute([1, None, 3, 8], [None, 1000]) == [3, 1000])
    reject("classification: reject absent training values", impute, [None, None], [1])
    scores = metrics([0, 1, 1, 0], [.1, .8, .9, .2])
    check("classification: compare Brier score to an illustrative prevalence reference",
          scores == {"brier": .025, "prevalence_baseline_brier": .25,
                     "mean_prediction_minus_prevalence": 0})
    check("classification: calibration gap has the expected sign",
          metrics([0, 1], [.7, .9])["mean_prediction_minus_prevalence"] == .3)
    reject("classification: reject out-of-range probability", metrics, [0, 1], [.1, 1.1])
    reject("classification: reject invalid label", metrics, [0, 2], [.1, .9])
    reject("classification: reject unequal inputs", metrics, [0, 1], [.1])

    box = (0, .2, .5, 1)
    rows = [("a0", "a", "train", "toy-a", box), ("a1", "a", "train", "toy-a", box),
            ("b0", "b", "test", "toy-b", box)]
    labels = {"toy-a", "toy-b"}
    counts = annotation_qa(rows, labels)
    check("annotations: valid image and family counts", counts == {"images": 3, "image_families": 2})
    reject("annotations: reject related images across splits", annotation_qa,
           [*rows, ("a2", "a", "test", "toy-a", box)], labels)
    reject("annotations: reject duplicate image IDs", annotation_qa, [*rows, rows[0]], labels)
    reject("annotations: reject unknown labels", annotation_qa,
           [*rows, ("c0", "c", "test", "toy-c", box)], labels)
    reject("annotations: reject coordinates outside image", annotation_qa,
           [*rows, ("c0", "c", "test", "toy-b", (-.1, 0, .5, 1))], labels)
    reject("annotations: reject degenerate boxes", annotation_qa,
           [*rows, ("c0", "c", "test", "toy-b", (.5, 0, .5, 1))], labels)
    reject("annotations: reject missing test split", annotation_qa, rows[:2], labels)

    return {"phase": "18.29", "data": "invented fixtures only", "network_calls": 0,
            "publication_replication": False, "clinical_or_operational_use": False,
            "sources": sources, "checks_passed": len(passed), "checks": passed,
            "synthetic_outputs": {"two_signal_absolute_correlations": recovery,
                                  "classification": scores, "annotation_qa": counts},
            "script_sha256": hashlib.sha256(Path(__file__).read_bytes()).hexdigest()}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--check", action="store_true")
    mode.add_argument("--write-report", action="store_true")
    args = parser.parse_args()
    report = audit()
    output = (json.dumps(report, indent=2, sort_keys=True, allow_nan=False) + "\n").encode()
    if args.write_report:
        REPORT.write_bytes(output)
    elif REPORT.read_bytes() != output:
        raise SystemExit("Phase 18.29 report differs; inspect findings and regenerate intentionally.")
    print(f"Phase 18.29: {report['checks_passed']} offline scientific computing checks passed.")


if __name__ == "__main__":
    main()
