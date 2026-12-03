#!/usr/bin/env python3
"""Offline title mining, evidence-backed companion ranking and metadata synthesis."""
import argparse
from collections import Counter
from copy import deepcopy
from hashlib import sha256
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import runpy
import unicodedata
from urllib.parse import urlsplit

ROOT=Path(__file__).resolve().parents[1]
CONFIG=ROOT/"docs/phase18-28-discovery-config.json"
REPORT=ROOT/"quality-artifacts/phase18-28-scholarly-discovery.json"
SCOPE="offline-approved-public-metadata"
CITABLE=("id","kind","title","status","identifiers","portfolioUrl")
KINDS={"publisher-article","dataset-record","portfolio-page","software-record"}
TOPIC="dengue-forecasting"
FOOD="cafeteria-image-data"
ARTICLE="mra:bmc-dengue-article"
CODE="mra:dengue-code-deposit"
FOOD_ARTICLE="mra:cafeteria-public-article"
FOOD_DATASET="mra:cafeteria-dataset-v2"
RESEARCH="mra:portfolio-research"

def norm(x):
    return unicodedata.normalize("NFC"," ".join(x.split())).casefold()
def terms(x):
    return set(re.findall(r"[^\W_]+",norm(x)))
def stable(x):
    return json.dumps(x,sort_keys=True,ensure_ascii=False,separators=(",",":"),allow_nan=False).encode()
def sha(x):
    return sha256(x).hexdigest()
def need(value,message):
    if not value:
        raise ValueError(message)
def checked(config):
    need(set(config)=={"schemaVersion","scope","maximumResults","topics","companions","externalSearch","fullText","live"} and
        type(config["schemaVersion"]) is int and config["schemaVersion"]==1 and config["scope"]==SCOPE and
        type(config["maximumResults"]) is int and config["maximumResults"]==3 and
        all(config[x] is False for x in ("externalSearch","fullText","live")),"Unexpected discovery scope")
    aliases={}
    need(set(config["topics"])=={TOPIC,FOOD},"Unexpected topics")
    for key,topic in config["topics"].items():
        need(set(topic)=={"aliases","titleTerms"} and len(topic["aliases"])==3 and 1<len(topic["titleTerms"])<=3 and
             all(type(v) is str and 0<len(v)<=100 for v in (*topic["aliases"],*topic["titleTerms"])),
             "Unexpected topic vocabulary")
        for alias in topic["aliases"]:
            need(norm(alias) not in aliases,"Duplicate alias")
            aliases[norm(alias)]=key
    need(config["companions"]==[[ARTICLE,CODE,"reproducibility-code"],[FOOD_ARTICLE,FOOD_DATASET,"companion-dataset"]],
        "Unreviewed relationship type or record")
    return aliases

class ArticleLinks(HTMLParser):
    """Inspect only links under identified article cards in the local source page."""
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack=[]
        self.links={}
    def handle_starttag(self,name,attrs):
        data=dict(attrs)
        if name=="article":
            self.stack.append(data.get("id"))
        elif name=="a" and self.stack and self.stack[-1] and data.get("href"):
            self.links.setdefault(self.stack[-1],set()).add(data["href"])
    def handle_endtag(self,name):
        if name=="article" and self.stack:
            self.stack.pop()

class Discovery:
    def __init__(self,config,rows,manifest,links):
        self.cfg=config
        self.aliases=checked(config)
        self.rows=rows
        self.manifest=manifest
        self.links=links
    def verify(self,ident):
        r,m=self.rows.get(ident),self.manifest.get(ident)
        if not r or not m or r["visibility"]!="public" or r["rights"]["allowedUse"]!="reference_metadata" or (
                m["allowedUse"]!="reference_metadata" or r["kind"] not in KINDS or r["id"]!=ident or
                r["lineage"]!=m["lineage"]):
            return None
        for section,fields in (("citation",CITABLE),("provenance",("id","visibility","lineage","rights"))):
            payload=stable({key:r[key] for key in fields})
            matches=[c for c in m["chunks"] if c["section"]==section and
                     c["id"]==ident+"#metadata-v1:"+section]
            if len(matches)!=1 or matches[0]["byteLength"]!=len(payload) or matches[0]["sha256"]!=sha(payload):
                return None
        return {key:deepcopy(r[key]) for key in CITABLE}
    def rank(self,alias,kind=None,limit=3):
        if (type(alias) is not str or not 0<len(alias)<=100 or (kind is not None and (
                type(kind) is not str or kind not in KINDS)) or type(limit) is not int or
                not 1<=limit<=self.cfg["maximumResults"]):
            return "invalid",[]
        topic=self.aliases.get(norm(alias))
        if topic is None:
            return "not-verified",[]
        want=set(self.cfg["topics"][topic]["titleTerms"])
        pool=[r for ident in self.rows if (r:=self.verify(ident))]
        wordsets={r["id"]:terms(r["title"]) for r in pool}
        # Inverse document frequency as a small deterministic integer weight.
        frequency=Counter(t for words in wordsets.values() for t in words)
        matches=[]
        for r in pool:
            evidence=sorted(want&wordsets[r["id"]])
            if not evidence or len(evidence)!=len(want) or (kind and r["kind"]!=kind):
                continue
            points=sum(1+len(pool)-frequency[t] for t in evidence)
            matches.append({"record":r,"reason":"reviewed-title-term-match","matchedTerms":evidence,"points":points})
        matches.sort(key=lambda x:(-x["points"],x["record"]["kind"]!="publisher-article",x["record"]["id"]))
        # An equal-score cutoff cannot silently imply a unique top record.
        if len(matches)>limit and matches[limit-1]["points"]==matches[limit]["points"]:
            return "clarify-record-type",[]
        return ("ranked",matches[:limit]) if matches else ("not-verified",[])
    def lookup(self,doi):
        if type(doi) is not str or not 0<len(doi)<=160:
            return "invalid",None
        key=norm(doi).removeprefix("https://doi.org/")
        if not key.startswith("10."):
            return "not-verified",None
        hits=[r for ident in self.rows if (r:=self.verify(ident)) and r["identifiers"]["doi"]==key]
        return ("verified",hits[0]) if len(hits)==1 else ("not-verified",None)
    def recommend(self,ident):
        if type(ident) is not str or not self.verify(ident):
            return []
        out=[]
        for parent,child,reason in self.cfg["companions"]:
            if ident not in (parent,child):
                continue
            a,b=self.verify(parent),self.verify(child)
            if not a or not b or not b["identifiers"]["doi"]:
                continue
            url=urlsplit(a["portfolioUrl"])
            # The source article must itself link to its companion's exact DOI.
            if url.path!="/publications.html" or "https://doi.org/"+b["identifiers"]["doi"] not in self.links.get(url.fragment,set()):
                continue
            out.append({"relationship":reason,"evidence":a["portfolioUrl"],"records":[a,b]})
        return out
    def compare(self,refs):
        if type(refs) is not list or len(refs)!=2 or any(type(x) is not str for x in refs) or len(set(refs))!=2:
            return "invalid",None
        a,b=map(self.verify,refs)
        if not a or not b:
            return "not-verified",None
        relations=[r for r in self.recommend(refs[0]) if {x["id"] for x in r["records"]}==set(refs)]
        if len(relations)!=1:
            return "no-reviewed-relationship",None
        result={"scope":"citation-metadata-only","relationship":relations[0]["relationship"],"evidence":relations[0]["evidence"],
                "records":[{"type":r["kind"],"status":r["status"],"doi":r["identifiers"]["doi"],
                            "version":r["identifiers"]["version"],"citation":r["portfolioUrl"]} for r in (a,b)]}
        return "metadata-comparison",result

def build():
    verifier=runpy.run_path(str(ROOT/"scripts/phase18-17-citation-evidence.py"))
    canonical,manifest=verifier["evidence_rows"]()
    links=ArticleLinks()
    links.feed((ROOT/"publications.html").read_text())
    config=json.loads(CONFIG.read_bytes())
    engine=Discovery(config,canonical,manifest,links.links)
    checks=[]
    def test(label,actual,expected):
        need(actual==expected,(label,actual,expected))
        checks.append(label)
    for topic,ids in [(TOPIC,[ARTICLE,CODE]),(FOOD,[FOOD_ARTICLE,FOOD_DATASET])]:
        for i,alias in enumerate(config["topics"][topic]["aliases"]):
            route,hits=engine.rank(alias)
            test(f"{topic}:locale-{i}",(route,[x["record"]["id"] for x in hits]),("ranked",ids))
            test(f"{topic}:evidence-terms-{i}",all(
                set(hit["matchedTerms"])<=terms(hit["record"]["title"]) and hit["reason"]=="reviewed-title-term-match"
                for hit in hits),True)
    test("same-title-cutoff-asks-record-type",engine.rank("cafeteria food dataset",limit=1),("clarify-record-type",[]))
    test("dataset-filter",[r["record"]["id"] for r in engine.rank("cafeteria food dataset","dataset-record")[1]],[FOOD_DATASET])
    test("article-filter",[r["record"]["id"] for r in engine.rank("cafeteria food dataset","publisher-article")[1]],[FOOD_ARTICLE])
    test("filter-cannot-create-code-match",engine.rank("cafeteria food dataset","software-record"),("not-verified",[]))
    test("no-unsupported-query",engine.rank("show indexing and study accuracy"),("not-verified",[]))
    test("no-unreviewed-cross-topic",engine.rank("cafeteria dengue forecasting"),("not-verified",[]))
    test("bound-top-k",engine.rank("dengue forecasting",limit=20),("invalid",[]))
    test("false-is-not-an-integer-limit",engine.rank("dengue forecasting",limit=False),("invalid",[]))
    test("deny-arbitrary-kind",engine.rank("dengue forecasting","hidden-draft"),("invalid",[]))
    for key,r in canonical.items():
        test("verified-citation:"+key,engine.verify(key)["portfolioUrl"],r["portfolioUrl"])
        if (doi:=r["identifiers"]["doi"]):
            route,hit=engine.lookup("https://doi.org/"+doi.upper())
            test("exact-doi:"+key,(route,hit["id"]),("verified",key))
    for head,tail,why in config["companions"]:
        test("explicit-companion:"+head,engine.recommend(head)[0]["relationship"],why)
        test("reverse-companion:"+tail,engine.recommend(tail)[0]["records"][0]["id"],head)
        route,data=engine.compare([head,tail])
        test("comparison:"+head,route,"metadata-comparison")
        test("field-provenance:"+head,
             ([x["citation"] for x in data["records"]],[x["type"] for x in data["records"]]),
             ([canonical[k]["portfolioUrl"] for k in (head,tail)],[canonical[k]["kind"] for k in (head,tail)]))
    test("no-unsupported-companion",engine.recommend(RESEARCH),[])
    test("reject-unrelated-synthesis",engine.compare([ARTICLE,FOOD_DATASET]),("no-reviewed-relationship",None))
    test("no-duplicate-synthesis",engine.compare([FOOD_ARTICLE,FOOD_ARTICLE]),("invalid",None))
    test("missing-link-prevents-suggestion",Discovery(config,canonical,manifest,{}).recommend(ARTICLE),[])
    changed=deepcopy(canonical)
    changed[CODE]["portfolioUrl"]="https://example.invalid/unsupported"
    test("changed-citation-prevents-comparison",Discovery(config,changed,manifest,links.links).compare([ARTICLE,CODE]),("not-verified",None))
    changed=deepcopy(canonical)
    changed[FOOD_DATASET]["rights"]["allowedUse"]="external_model"
    test("wrong-rights-prevent-approval",Discovery(config,changed,manifest,links.links).recommend(FOOD_ARTICLE),[])
    changed=deepcopy(canonical)
    changed[CODE]["rights"]["note"]="Changed provenance"
    test("changed-provenance-prevents-suggestion",Discovery(config,changed,manifest,links.links).recommend(ARTICLE),[])
    test("reverse-compare-preserves-order",[r["type"] for r in engine.compare([CODE,ARTICLE])[1]["records"]],
         ["software-record","publisher-article"])
    changed=deepcopy(canonical)
    changed.pop(FOOD_DATASET)
    test("withdrawn-companion-omitted",Discovery(config,changed,manifest,links.links).recommend(FOOD_ARTICLE),[])
    return {"schemaVersion":1,"scope":SCOPE,"live":False,"externalSearch":False,"providerCalls":0,
            "configSha256":sha(CONFIG.read_bytes()),"references":len(canonical),"topics":len(config["topics"]),
            "checks":checks}

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    g=p.add_mutually_exclusive_group(required=True)
    g.add_argument("--check",action="store_true")
    g.add_argument("--write-report",action="store_true")
    args=p.parse_args()
    report=build()
    body=json.dumps(report,ensure_ascii=False,sort_keys=True,indent=2)+"\n"
    if args.check:
        if REPORT.read_text()!=body:
            raise SystemExit("Phase 18.28 report drift")
    else:
        REPORT.write_text(body)
    print("Phase 18.28:",len(report["checks"]),"offline discovery and synthesis checks.")
