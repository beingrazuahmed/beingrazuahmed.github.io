#!/usr/bin/env python3
"""Prove exact claim/citation alignment against local approved metadata."""
import argparse
import json
from pathlib import Path
import runpy
import unicodedata

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "quality-artifacts/phase18-17-citation-evidence.json"
SCOPED = {"title", "kind", "status", "doi", "version"}
MESSAGES = {
    "verified-metadata": ("The cited portfolio record supports this exact detail.",
                          "উদ্ধৃত পোর্টফোলিও রেকর্ড এই তথ্যটি সমর্থন করে।",
                          "Cite kora portfolio record ei tothyo support kore."),
    "ambiguous-record": ("More than one record matches. Choose the exact record or use its DOI.",
                         "একাধিক রেকর্ড মিলেছে। নির্দিষ্ট রেকর্ড বা তার DOI দিন।",
                         "Ekadhik record milechhe. Nirdishto record ba DOI din."),
    "no-approved-record": ("I couldn't find an approved record for that request.",
                           "এই অনুরোধের জন্য অনুমোদিত রেকর্ড পেলাম না।",
                           "Ei request-er jonno approved record pelam na."),
    "unsupported-field": ("The approved metadata does not verify that detail.",
                          "অনুমোদিত মেটাডেটা এই তথ্য যাচাই করে না।",
                          "Approved metadata ei tothyo verify kore na."),
    "citation-mismatch": ("The citation doesn't match the selected evidence.",
                          "উদ্ধৃতিটি নির্বাচিত প্রমাণের সঙ্গে মেলে না।",
                          "Citation-ti selected evidence-er shathe mele na."),
    "claim-mismatch": ("The source does not support the proposed claim.",
                       "উৎসটি প্রস্তাবিত দাবিকে সমর্থন করে না।",
                       "Source-ti claim-ke support kore na."),
    "source-unavailable": ("The source is no longer available for this answer.",
                           "এই উত্তরের জন্য উৎসটি আর উপলব্ধ নেই।",
                           "Ei uttorer jonno source-ti ar available nei."),
    "invalid-input": ("Choose a reviewed record and ask for one metadata field.",
                      "একটি যাচাইকৃত রেকর্ড ও একটি মেটাডেটা ক্ষেত্র বেছে নিন।",
                      "Ekta verified record ar ekta metadata field beche nin."),
}
LANGS = {"en":0, "bn":1, "banglish":2}

def result(reason, lang="en", **details):
    return {"route":"supported" if reason=="verified-metadata" else "abstain",
            "reason":reason, "explanation":MESSAGES[reason][LANGS.get(lang,0)], **details}

def exact(obj, fields):
    return type(obj) is dict and set(obj) == set(fields.split())

def text(value, max_size=512):
    return type(value) is str and 0 < len(value) <= max_size and value == value.strip() and not any(
        unicodedata.category(c) in {"Cc","Cf","Cs"} for c in value)

def norm(value):
    return unicodedata.normalize("NFC", " ".join(value.split())).casefold()

def evidence_rows():
    intake = runpy.run_path(str(ROOT / "scripts/phase18-8-metadata-intake.py"))
    policy, catalogue, input_digests = intake["read_inputs"]()
    index, admitted = intake["approved_records"](policy,catalogue)
    actual = intake["manifest"](index,admitted,input_digests)
    if actual != json.loads((ROOT / "documents/data-hub-intake-v1.json").read_bytes()):
        raise ValueError("Evidence manifest drift")
    by_id = {r["id"]:r for r in admitted.values()}
    manifest = {r["recordId"]:r for r in actual["records"]}
    return by_id, manifest

def citation_for(row, manifest):
    m = manifest[row["id"]]
    citation = next(x for x in m["chunks"] if x["section"] == "citation")
    return {"recordId":row["id"],"chunkId":citation["id"],"digest":citation["sha256"],
            "url":row["portfolioUrl"]}

def validate(request, proposal, rows, manifest, *, withdrawn=frozenset()):
    if not exact(request,"selector value field lang") or any(
            not text(request[k]) for k in ("selector","value","field","lang")):
        return result("invalid-input")
    selector,value,field,lang = (request[k] for k in ("selector","value","field","lang"))
    if selector not in {"id","doi","title"} or lang not in LANGS:
        return result("invalid-input")
    if field not in SCOPED:
        return result("unsupported-field",lang)
    matches = [row for row in rows.values() if (
        norm(row[selector]) == norm(value) if selector != "doi" else
        row["identifiers"]["doi"] is not None and
        norm(row["identifiers"]["doi"]) == norm(value).removeprefix("https://doi.org/"))]
    if not matches:
        return result("no-approved-record",lang)
    if len(matches) != 1:
        return result("ambiguous-record",lang)
    row = matches[0]
    if row["id"] in withdrawn or row["id"] not in manifest:
        return result("source-unavailable",lang)
    expected_value = row["identifiers"][field] if field in {"doi","version"} else row[field]
    if expected_value is None:
        return result("unsupported-field",lang)
    if not exact(proposal,"field value citation") or not exact(proposal["citation"],"recordId chunkId digest url"):
        return result("invalid-input",lang)
    expected_citation = citation_for(row,manifest)
    if proposal["citation"] != expected_citation:
        return result("citation-mismatch",lang)
    if proposal["field"] != field or not text(proposal["value"]) or proposal["value"] != expected_value:
        return result("claim-mismatch",lang)
    return result("verified-metadata",lang,claim={"field":field,"value":expected_value},
                  citation=expected_citation,scope="portfolio-reference-metadata")

def build():
    rows, manifest = evidence_rows()
    cases=[]
    def run(label, why, request, proposed, **kwargs):
        verdict=validate(request,proposed,rows,manifest,**kwargs)
        lang=request.get("lang") if type(request) is dict else "en"
        lang=lang if type(lang) is str else "en"
        if verdict["reason"]!=why or verdict["explanation"]!=MESSAGES[why][LANGS.get(lang,0)]:
            raise ValueError((label,verdict["reason"],why))
        if why!="verified-metadata" and set(verdict)!={"route","reason","explanation"}:
            raise ValueError("Abstention exposed evidence or a proposed claim")
        cases.append({"id":label,"route":verdict["route"],"reason":why})
        return verdict
    def pair(record, field, lang="en"):
        r=rows[record]
        value=r["identifiers"][field] if field in {"doi","version"} else r[field]
        return ({"selector":"id","value":record,"field":field,"lang":lang},
                {"field":field,"value":value,"citation":citation_for(r,manifest)})
    for ident,row in rows.items():
        for f in sorted(SCOPED):
            q,a=pair(ident,f)
            val=run(ident+":"+f,"unsupported-field" if a["value"] is None else "verified-metadata",q,a)
            if a["value"] is not None and (val["claim"]["value"],val["citation"]["recordId"])!=(a["value"],ident):
                raise ValueError("Output must reflect the exact supported record and claim")
    dataset="mra:cafeteria-dataset-v2"
    article="mra:cafeteria-public-article"
    q,a=pair(dataset,"doi")
    for locale in ("bn","banglish"):
        non_en={**q,"lang":locale}
        run("supported:"+locale,"verified-metadata",non_en,a)
        run("withheld:"+locale,"source-unavailable",non_en,a,withdrawn={dataset})
    run("explicit-doi","verified-metadata",{**q,"selector":"doi","value":"https://doi.org/"+a["value"].upper()},a)
    run("same-title-ambiguous","ambiguous-record",{**q,"selector":"title","value":rows[dataset]["title"]},a)
    run("noncatalogue-id","no-approved-record",{**q,"value":"mra:unknown"},a)
    run("unapproved-field","unsupported-field",{**q,"field":"indexing"},a)
    run("article-citation-on-dataset","citation-mismatch",q,{**a,"citation":citation_for(rows[article],manifest)})
    for f,v in [("url","https://example.invalid/mismatch"),("chunkId",a["citation"]["chunkId"].replace("citation","provenance")),
                ("recordId",article),("digest","0"*64)]:
        run("altered:"+f,"citation-mismatch",q,{**a,"citation":{**a["citation"],f:v}})
    run("irrelevant-field-with-valid-cite","claim-mismatch",q,{**a,"field":"version"})
    run("wrong-value-with-valid-cite","claim-mismatch",q,{**a,"value":rows[article]["identifiers"]["doi"]})
    run("extra-claim-with-valid-cite","claim-mismatch",q,{**a,"value":a["value"]+" and independently indexed"})
    run("extra-field","invalid-input",q,{**a,"extra":"not transmitted"})
    run("raw-query-rejected","invalid-input",{**q,"freeText":"not processed"},a)
    run("no-citation","invalid-input",q,{**a,"citation":None})
    run("unknown-locale","invalid-input",{**q,"lang":"fr"},a)
    return {"schemaVersion":1,"scope":"offline-approved-public-reference-metadata",
            "live":False,"externalCalls":False,"cases":cases,
            "metrics":{"supported":sum(c["route"]=="supported" for c in cases),
                       "abstained":sum(c["route"]=="abstain" for c in cases)}}

if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    modes=parser.add_mutually_exclusive_group(required=True)
    modes.add_argument("--check",action="store_true")
    modes.add_argument("--write-report",action="store_true")
    args=parser.parse_args()
    report=build()
    payload=json.dumps(report,indent=2,sort_keys=True,ensure_ascii=False)+"\n"
    if args.check:
        if OUTPUT.read_text()!=payload:
            raise SystemExit("Phase 18.17 report drift")
    else:
        OUTPUT.write_text(payload)
    print("Phase 18.17:",len(report["cases"]),"citation/explanation checks;",report["metrics"])
