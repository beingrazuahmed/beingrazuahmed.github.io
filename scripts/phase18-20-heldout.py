#!/usr/bin/env python3
"""Fixed, no-provider synthetic comparison; training never sees evaluation rows."""
import argparse
from collections import Counter
from hashlib import sha256
import json
import math
from pathlib import Path
from random import Random
import runpy

ROOT=Path(__file__).resolve().parents[1]
EVAL=ROOT/"docs/phase18-20-heldout.json"
REGISTRY=ROOT/"docs/phase18-20-model-registry.json"
REPORT=ROOT/"quality-artifacts/phase18-20-heldout.json"
def load(name):
    return runpy.run_path(str(ROOT/"scripts"/name))
def digest(data):
    return sha256(data).hexdigest()
def canonical(data):
    return json.dumps(data,sort_keys=True,ensure_ascii=False,separators=(",",":")).encode()
def sigmoid(x):
    return 1/(1+math.exp(-x))
def probability(z):
    weights=[math.exp(v-max(z)) for v in z]
    return [v/math.fsum(weights) for v in weights]
def scores(matrix,vec):
    return [math.fsum(w*x for w,x in zip(row[:-1],vec))+row[-1] for row in matrix]

def fit_mlp(rows, labels, tokenize, settings):
    # This function accepts training features only. No gold evaluation values enter training or routing.
    vocab=sorted({token for _,line in rows for token in tokenize(line)})
    rng=Random(settings["seed"])
    widths=[len(vocab),*settings["hiddenWidths"],len(labels)]
    weights=[[[rng.uniform(-0.24,0.24) for _ in range(a+1)]for _ in range(b)]
             for a,b in zip(widths,widths[1:])]
    def feature(query):
        c=Counter(tokenize(query))
        length=math.sqrt(math.fsum(c[t]**2 for t in vocab)) or 1
        return [c[t]/length for t in vocab]
    encoded=[(labels.index(label),feature(line))for label,line in rows]
    def forward(x):
        h1=[sigmoid(v) for v in scores(weights[0],x)]
        h2=[sigmoid(v) for v in scores(weights[1],h1)]
        return h1,h2,probability(scores(weights[2],h2))
    for _ in range(settings["epochs"]):
        for target,x in encoded:
            h1,h2,y=forward(x)
            d3=[value-(j==target) for j,value in enumerate(y)]
            d2=[value*(1-value)*math.fsum(d3[j]*weights[2][j][i] for j in range(len(d3)))
                for i,value in enumerate(h2)]
            d1=[value*(1-value)*math.fsum(d2[j]*weights[1][j][i] for j in range(len(d2)))
                for i,value in enumerate(h1)]
            for matrix,back,prev in zip(weights,(d1,d2,d3),(x,h1,h2)):
                for row,err in zip(matrix,back):
                    for j,value in enumerate([*prev,1]):
                        row[j]-=settings["stepSize"]*err*value
    def rank(query,coverage):
        y=forward(feature(query))[2]
        result=sorted(zip(labels,y),key=lambda x:(-x[1],x[0]))[:3]
        ok=(coverage>=settings["minimumKnownCoverage"] and result[0][1]>=settings["scoreFloor"] and
            result[0][1]-result[1][1]>=settings["scoreMargin"])
        return result,result[0][0] if ok else None
    return rank

def summary(rows):
    pos=[r for r in rows if r["gold"] is not None]
    neg=[r for r in rows if r["gold"] is None]
    correct=sum(r["selected"]==r["gold"] for r in pos)
    wrong=sum(r["selected"] is not None and r["selected"]!=r["gold"] for r in rows)
    return {"answerable":len(pos),"unanswerable":len(neg),
            "rankedHitAt3":sum(r["rank"] is not None for r in pos),
            "rankedMRRAt3":round(math.fsum(1/r["rank"] for r in pos if r["rank"])/len(pos),6),
            "correctSelections":correct,"wrongSelections":wrong,
            "positiveAbstentions":sum(r["selected"] is None for r in pos),
            "correctAbstentions":sum(r["selected"] is None for r in neg),
            "overansweredNegatives":sum(r["selected"] is not None for r in neg)}

def build():
    b=load("phase18-9-synthetic-index.py")
    h=load("phase18-10-hybrid-fixture.py")
    e=load("phase18-11-evidence-fixture.py")
    held=json.loads(EVAL.read_bytes())
    registry=json.loads(REGISTRY.read_bytes())
    if held["scope"]!="invented-research-reference-only" or registry["deploymentAllowed"] is not False:
        raise ValueError("Benchmark scope changed")
    calibration=b["CALIBRATION"]
    corpus=b["RECORDS"]
    labels=[key for key,_ in corpus]
    if len(calibration)!=2*len(labels) or not all(key.startswith("fictional:") for key in labels):
        raise ValueError("Fixture training format changed")
    training=[(labels[i//2],line)for i,line in enumerate(calibration)]+list(corpus)
    normalize=lambda value:tuple(b["tokens"](value))
    previous={normalize(q) for _,q,*_ in (*b["CASES"],*h["CHALLENGE"])}
    train_keys={normalize(q) for _,q in training}
    evaluation_keys=[normalize(q) for _,_,q,_ in held["retrieval"]]
    if len(set(evaluation_keys))!=len(evaluation_keys) or (previous|train_keys)&set(evaluation_keys):
        raise ValueError("Evaluation overlaps a development or training input")
    for key in ("retrieval","evidence"):
        names=[row[0] for row in held[key]]
        if len(names)!=len(set(names)):
            raise ValueError("Duplicate assessment IDs")
    rank_mlp=fit_mlp(training,labels,b["tokens"],registry["mlp"])
    index=b["FixtureIndex"]()
    results={m:[] for m in ("lexical-v1","lsa-v1","mlp-v1","guarded-hybrid-v1")}
    for case,slice_name,query,gold in held["retrieval"]:
        if gold is not None and gold not in labels:
            raise ValueError("Unknown gold record")
        lexical, dense, hybrid, _, _ = h["evaluate_case"](b,index,query)
        _, lsa_selected=b["serve"](dense,index.coverage(query))
        mlp, mlp_selected=rank_mlp(query,index.coverage(query))
        for method,ranking,selected in (
            ("lexical-v1",lexical,lexical[0][0] if lexical else None),
            ("lsa-v1",dense,lsa_selected),("mlp-v1",mlp,mlp_selected),
            ("guarded-hybrid-v1",hybrid,hybrid[0][0] if hybrid else None)):
            rank=next((i for i,entry in enumerate(ranking[:3],1) if entry[0]==gold),None)
            results[method].append({"id":case,"slice":slice_name,"gold":gold,"rank":rank,"selected":selected})

    # Evidence is separately scored from typed candidate lists. It is not a free-form retrieval score.
    rows={x["id"]:x for x in e["FIXTURES"]}
    trusted={key:e["digest"](row) for key,row in rows.items()}
    evidence=[]
    for case,key,facet,revision,candidates,gold in held["evidence"]:
        target="fictional:"+key
        decision,sections,_,_=e["assemble"]({"record":target,"facet":facet,"revision":revision},
            [rows[k] for k in candidates],trusted,e["SOURCES"],{"decision":"fused-match","selected":target})
        out=[rows[sections[0]["id"]]["value"],sections[0]["id"]] if decision=="ready" else None
        evidence.append({"id":case,"route":decision,"gold":gold,"selected":out})
    if not all(x["gold"]==x["selected"] for x in evidence):
        raise ValueError("Verified evidence or abstention regression")
    expected=set(results)|{"evidence-rag-v1","fixture-answer-v2","gpt-oss-20b","gemini-3.5-flash-lite"}
    if expected!={row["id"] for row in registry["models"]} or len(expected)!=len(registry["models"]):
        raise ValueError("Registry coverage drift")
    if any(row["status"]!="not-evaluated" for row in registry["models"] if row["track"]=="none"):
        raise ValueError("Unmeasured hosted models must not be presented as measured")
    slices=sorted({row[1] for row in held["retrieval"]})
    return {"schemaVersion":1,"scope":registry["scope"],"trainingRows":len(training),
            "retrievalCases":len(held["retrieval"]),"evidenceCases":len(evidence),
            "sliceSizes":{s:sum(row[1]==s for row in held["retrieval"])for s in slices},
            "hostedModelCalls":0,"live":False,
            "digests":{"heldOut":digest(EVAL.read_bytes()),"registry":digest(REGISTRY.read_bytes()),
                       "training":digest(canonical(training)),
                       "fixtureModelRegistry":digest((ROOT/"docs/phase18-13-fixture-releases.json").read_bytes()),
                       "implementation":digest(Path(__file__).read_bytes())},
            "retrieval":{key:{"metrics":summary(value),"slices":{
                group:{"correctSelections":sum(x["slice"]==group and x["gold"] is not None and x["selected"]==x["gold"] for x in value),
                       "falseAnswers":sum(x["slice"]==group and x["selected"] is not None and x["selected"]!=x["gold"] for x in value),
                       "abstentions":sum(x["slice"]==group and x["selected"] is None for x in value)}
                for group in slices},"cases":value}for key,value in results.items()},
            "evidence":{"exactAnswers":sum(x["selected"] is not None for x in evidence),
                        "abstentions":sum(x["selected"] is None for x in evidence),"cases":evidence}}

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    m=p.add_mutually_exclusive_group(required=True)
    m.add_argument("--check",action="store_true")
    m.add_argument("--write-report",action="store_true")
    args=p.parse_args()
    report=build()
    payload=json.dumps(report,indent=2,sort_keys=True)+"\n"
    if args.check:
        if REPORT.read_text()!=payload:
            raise SystemExit("Phase 18.20 report drift")
    else:
        REPORT.write_text(payload)
    for key,val in report["retrieval"].items():
        print(key,json.dumps(val["metrics"],sort_keys=True))
    print("Typed evidence:",report["evidence"]["exactAnswers"],"exact answers;",
          report["evidence"]["abstentions"],"abstentions.")
