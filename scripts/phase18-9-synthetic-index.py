#!/usr/bin/env python3
"""Deterministic latent semantic retrieval experiment on invented fixtures only."""
import argparse
from collections import Counter
from hashlib import sha256
import json
import math
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
REPORT = ROOT / "quality-artifacts/phase18-9-synthetic-index.json"
DIMENSIONS = 6
MIN_SCORE = 0.35
MIN_MARGIN = 0.12
MAX_COMPETING_SCORE = 0.40
MIN_COVERAGE = 0.50
STOP = frozenset("a an and at do for from go in is of on or the to where with".split())
TOP_K = 3

# A fixed calibration set, separate from indexed records and evaluation prompts.
# These strings are invented; no ingestion or caller-supplied corpus is supported.
CALIBRATION = (
    "sky telescope lunar sky telescope optics eyepiece celestial observation",
    "sky telescope lunar sky telescope stargazing moon astronomy night viewing",
    "archive paper conservation archive paper scan repair parchment digitize",
    "archive paper conservation archive paper crumbling manuscripts preservation facsimile",
    "access gallery ramp access gallery wheelchair entrance museum step-free",
    "access gallery ramp access gallery mobility doorway exhibit inclusive entry",
    "lights electricity lighting lights electricity meter lamp energy usage",
    "lights electricity lighting lights electricity power wattage consumption bulbs",
    "bicycle wheel brakes bicycle wheel chain repair workshop puncture",
    "bicycle wheel brakes bicycle wheel cycling flat tire drivetrain tuneup",
    "tide harbor gauge tide harbor water levels monitoring pier sensor",
    "tide harbor gauge tide harbor coastal sea height buoy readings",
)
RECORDS = (
    ("fictional:observatory", "Hilltop telescope lunar optics and eyepiece observation guide"),
    ("fictional:archive", "Archive paper conservation plan: scan damaged parchment"),
    ("fictional:access", "Gallery access with wheelchair ramp at the museum entrance"),
    ("fictional:lighting", "Lighting electricity meter and lamp usage in the studio"),
    ("fictional:cycles", "Bicycle wheel brakes and chain repair workshop notes"),
    ("fictional:harbor", "Harbor tide gauge and water levels near the pier sensor"),
)
# Evaluation phrases do not enter calibration or index construction.
CASES = (
    ("exact-observatory", "lunar telescope optics", "fictional:observatory", "exact"),
    ("exact-archive", "scan damaged parchment", "fictional:archive", "exact"),
    ("exact-access", "wheelchair ramp museum entrance", "fictional:access", "exact"),
    ("exact-lighting", "lighting electricity meter", "fictional:lighting", "exact"),
    ("exact-cycles", "bicycle wheel brakes", "fictional:cycles", "exact"),
    ("exact-harbor", "tide gauge water levels", "fictional:harbor", "exact"),
    ("paraphrase-observatory", "where to go stargazing and view the moon", "fictional:observatory", "paraphrase"),
    ("paraphrase-archive", "preservation of crumbling manuscripts or making a facsimile", "fictional:archive", "paraphrase"),
    ("paraphrase-access", "inclusive entry for mobility at an exhibit doorway", "fictional:access", "paraphrase"),
    ("paraphrase-lighting", "wattage and consumption of the bulbs", "fictional:lighting", "paraphrase"),
    ("paraphrase-cycles", "cycling tuneup for a flat tire", "fictional:cycles", "paraphrase"),
    ("paraphrase-harbor", "readings on coastal sea height from a buoy", "fictional:harbor", "paraphrase"),
    ("outside-cooking", "sourdough focaccia recipes", None, "outside"),
    ("outside-budget", "student scholarship application costs", None, "outside"),
    ("outside-punctuation", "???", None, "outside"),
    ("outside-shared-word", "telescope tax refund eligibility", None, "outside"),
    ("mixed-exact", "sky telescope archive paper", None, "ambiguous"),
    ("mixed-paraphrase", "stargazing crumbling manuscripts", None, "ambiguous"),
)


def tokens(text):
    return re.findall(r"[a-z]+", text.lower())


def dot(left, right):
    return math.fsum(a * b for a, b in zip(left, right, strict=True))


def unit(v):
    norm = math.sqrt(dot(v, v))
    return tuple(x / norm for x in v) if norm > 1e-12 else tuple(0.0 for _ in v)


def eigensystem(matrix):
    """Jacobi rotations for this small symmetric Gram matrix."""
    n = len(matrix)
    a = [row[:] for row in matrix]
    vectors = [[float(i == j) for j in range(n)] for i in range(n)]
    for _ in range(100 * n * n):
        p, q = max(((i, j) for i in range(n) for j in range(i + 1, n)),
                   key=lambda pair: abs(a[pair[0]][pair[1]]))
        if abs(a[p][q]) < 1e-12:
            break
        angle = 0.5 * math.atan2(2 * a[p][q], a[q][q] - a[p][p])
        c, s = math.cos(angle), math.sin(angle)
        pp, qq, pq = a[p][p], a[q][q], a[p][q]
        a[p][p] = c*c*pp - 2*s*c*pq + s*s*qq
        a[q][q] = s*s*pp + 2*s*c*pq + c*c*qq
        a[p][q] = a[q][p] = 0.0
        for i in range(n):
            if i not in (p, q):
                ip, iq = a[i][p], a[i][q]
                a[i][p] = a[p][i] = c*ip - s*iq
                a[i][q] = a[q][i] = s*ip + c*iq
            vp, vq = vectors[i][p], vectors[i][q]
            vectors[i][p] = c*vp - s*vq
            vectors[i][q] = s*vp + c*vq
    else:
        raise ValueError("Synthetic Gram matrix did not converge")
    pairs = sorted(((a[j][j], tuple(vectors[i][j] for i in range(n))) for j in range(n)),
                   key=lambda pair: -pair[0])
    for value, vector in pairs:
        if max(abs(dot(row, vector)-value*v) for row,v in zip(matrix,vector,strict=True)) > 1e-8:
            raise ValueError("Invalid eigenvector residual")
    return pairs


class FixtureIndex:
    """In-memory index with no input corpus or persistence interface."""
    def __init__(self):
        self.lexical = {key: frozenset(tokens(text)) for key,text in RECORDS}
        assert len(self.lexical) == len(RECORDS) and all(k.startswith("fictional:") for k in self.lexical)
        df = Counter(word for line in CALIBRATION for word in set(tokens(line)))
        self.terms = tuple(sorted(df))
        self.weights = tuple(math.log((len(CALIBRATION)+1)/(df[word]+1))+1 for word in self.terms)
        sample = tuple(self.features(text) for text in CALIBRATION)
        gram = [[dot(x,y) for y in sample] for x in sample]
        selected = eigensystem(gram)[:DIMENSIONS]
        self.basis = tuple(
            tuple(math.fsum(v * row[column] for row,v in zip(sample,vec,strict=True))/math.sqrt(value)
                  for column in range(len(self.terms)))
            for value,vec in selected)
        for i,vector in enumerate(self.basis):
            for j,other in enumerate(self.basis):
                assert abs(dot(vector,other)-float(i==j)) < 1e-8
        self.dense = {key: self.embed(text) for key,text in RECORDS}
        assert all(abs(dot(vec,vec)-1) < 1e-8 for vec in self.dense.values())

    def features(self,text):
        counts = Counter(tokens(text))
        return unit(tuple((1+math.log(counts[term]))*weight if counts[term] else 0.0
                          for term,weight in zip(self.terms,self.weights,strict=True)))

    def embed(self,text):
        vector = self.features(text)
        return unit(tuple(dot(vector,direction) for direction in self.basis))

    def coverage(self,text):
        query=set(tokens(text))-STOP
        return len(query & set(self.terms))/len(query) if query else 0.0

    def rank(self,text,method):
        if method == "lexical":
            terms = set(tokens(text))
            scores = [(key,len(terms & record)/math.sqrt(len(terms)*len(record)))
                      for key,record in self.lexical.items() if terms & record]
        elif method == "dense":
            vector = self.embed(text)
            scores = [(key,max(0.0,min(1.0,dot(vector,record)))) for key,record in self.dense.items()]
        else:
            raise ValueError("Unknown synthetic ranking strategy")
        return sorted(((k,round(s,8)) for k,s in scores if s>1e-8),key=lambda row:(-row[1],row[0]))[:TOP_K]


def serve(ranked,coverage=1.0):
    if not ranked or coverage < MIN_COVERAGE or ranked[0][1] < MIN_SCORE:
        return "no-match",None
    if len(ranked)>1 and (ranked[0][1]-ranked[1][1] < MIN_MARGIN or
                          ranked[1][1] >= MAX_COMPETING_SCORE):
        return "ambiguous",None
    return "match",ranked[0][0]


def compact(value):
    return json.dumps(value,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode()


def summarize(rows):
    positive=[row for row in rows if row["expected"] is not None]
    lexical_hits=sum(row["lexicalRank"] is not None for row in positive)
    dense_hits=sum(row["denseRank"] is not None for row in positive)
    return {"answerable":len(positive),"lexicalHitsAt3":lexical_hits,"denseHitsAt3":dense_hits,
            "lexicalMRRAt3":round(math.fsum(1/row["lexicalRank"] for row in positive if row["lexicalRank"])/len(positive),6),
            "denseMRRAt3":round(math.fsum(1/row["denseRank"] for row in positive if row["denseRank"])/len(positive),6),
            "denseCorrectAt1AfterAbstention":sum(row["retained"]==row["expected"] for row in positive),
            "correctAbstentions":sum(row["retained"] is None for row in rows if row["expected"] is None)}


def build_report():
    index=FixtureIndex()
    rows=[]
    for case_id,text,expected,group in CASES:
        lexical=index.rank(text,"lexical")
        dense=index.rank(text,"dense")
        coverage=index.coverage(text)
        result,retained=serve(dense,coverage)
        rows.append({"id":case_id,"group":group,"expected":expected,"lexicalRank":position(lexical,expected),
                     "denseRank":position(dense,expected),"result":result,"retained":retained,
                     "denseScore":dense[0][1] if dense else None,"knownTermCoverage":round(coverage,8)})
    return {"schemaVersion":1,"scope":"synthetic-offline-only","method":"tfidf-lsa-cosine",
            "fixtureSha256":sha256(compact([CALIBRATION,RECORDS,CASES])).hexdigest(),
            "calibrationRows":len(CALIBRATION),"indexedRecords":len(RECORDS),
            "config":{"dimensions":DIMENSIONS,"topK":TOP_K,"minimumScore":MIN_SCORE,"minimumMargin":MIN_MARGIN,
                      "minimumKnownTermCoverage":MIN_COVERAGE,"maximumCompetingScore":MAX_COMPETING_SCORE},
            "metrics":summarize(rows),"cases":rows}


def position(ranked,expected):
    return next((pos for pos,(key,_) in enumerate(ranked,1) if key==expected),None)


def self_test(report):
    by_id={row["id"]: row for row in report["cases"]}
    assert len(by_id)==len(CASES)
    assert all(row["denseRank"]==1 for row in by_id.values() if row["group"]=="exact")
    assert any(row["group"]=="paraphrase" and row["lexicalRank"] is None and
               row["retained"]==row["expected"] for row in by_id.values())
    assert all(row["result"]=="no-match" for row in by_id.values() if row["group"]=="outside")
    assert all(row["result"]=="ambiguous" for row in by_id.values() if row["group"]=="ambiguous")
    assert serve([("fictional:a",0.9),("fictional:b",0.89)]) == ("ambiguous",None)
    assert serve([("fictional:a",0.9),("fictional:b",0.41)]) == ("ambiguous",None)
    assert serve([("fictional:a",1.0)],0.25) == ("no-match",None)
    assert serve([("fictional:a",0.3)]) == ("no-match",None)
    assert build_report()==report


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    mode=parser.add_mutually_exclusive_group()
    mode.add_argument("--check",action="store_true",help="Compare the synthetic report with the committed baseline (default)")
    mode.add_argument("--write",action="store_true",help="Regenerate the fixed synthetic report")
    args=parser.parse_args()
    report=build_report()
    self_test(report)
    output=(json.dumps(report,ensure_ascii=False,sort_keys=True,indent=2)+"\n").encode()
    if args.write:
        REPORT.parent.mkdir(parents=True,exist_ok=True)
        REPORT.write_bytes(output)
    elif REPORT.read_bytes()!=output:
        raise ValueError("Synthetic baseline drift")
    print(json.dumps(report["metrics"],sort_keys=True))
    print("PASS: synthetic offline index; no real corpus, model provider, persistence, or runtime integration")


if __name__=="__main__":
    main()
