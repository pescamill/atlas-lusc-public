"""Fetch public metadata. No user inputs, clinical records or abstracts in the index."""
import hashlib
import json
import re
import subprocess
import time
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlencode
from xml.etree import ElementTree as ET

BASE = Path(__file__).resolve().parent
NCBI = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/"
CT = "https://clinicaltrials.gov/api/v2/studies"
CBIO = "https://www.cbioportal.org/api/studies"
PUB = ('(NSCLC[tiab] OR "non-small cell lung"[tiab] OR LUSC[tiab]) AND '
       '(advanced[tiab] OR metastatic[tiab] OR "stage IV"[tiab]) AND '
       '(pembrolizumab[tiab] OR chemoimmunotherapy[tiab]) AND '
       '(squamous[tiab] OR "KEYNOTE-407"[tiab] OR "platinum-doublet"[tiab]) AND '
       '(PD-L1[tiab] OR "duration of response"[tiab] OR "real-world"[tiab] OR TMB[tiab])')
TRIAL = ('(NSCLC OR "non-small cell lung") AND squamous AND pembrolizumab '
         'AND (carboplatin OR paclitaxel) AND (metastatic OR advanced)')
LUNG = r'\bNSCLC\b|\bLUSC\b|lung squamous|non.small cell lung|squamous cell lung'
HINTS = {
    "Escamoso": r"\bsquamous\b|\bLUSC\b",
    "Metástasis": r"\bmetastatic\b|\bstage (IV|4)\b",
    "PD-L1": r"PD.?L1|\bTPS\b",
    "1L": r"first.line|previously untreated|\b1L\b",
    "Pembrolizumab": "pembrolizumab|MK-3475",
    "Taxano": "paclitaxel",
    "Carboplatino": "carboplatin",
    "DOR": r"duration of (?:objective |confirmed )?response|\bDOR\b",
    "TMB": r"mutational burden|\bTMB\b",
}
calls = []


def get(url, **params):
    address = url + ("?" + urlencode(params) if params else "")
    raw = subprocess.check_output(["curl", "-fsSL", "--proto", "=https", "--retry", "2",
                                   "--max-time", "60", "--max-filesize", "30000000", address])
    calls.append(dict(url=address, sha256=hashlib.sha256(raw).hexdigest()))
    return raw


def item(key, name, url, extra=""):
    name = " ".join(name.split())
    if not name or not re.fullmatch(r"[\w.-]+", key):
        raise ValueError("Invalid record")
    return dict(id=key, title=name, url=url,
                hints=[k for k, v in HINTS.items() if re.search(v, name+" "+extra, re.I)])


def pubmed():
    result = json.loads(get(NCBI+"esearch.fcgi", db="pubmed", term=PUB,
                            sort="relevance", retmode="json", retmax=500))["esearchresult"]
    if result.get("errorlist") or result.get("warninglist"):
        raise ValueError(str(result.get("errorlist") or result.get("warninglist")))
    ids = list(dict.fromkeys(result["idlist"]))
    records = {}
    for i in range(0, len(ids), 50):
        time.sleep(.45)
        xml = get(NCBI+"efetch.fcgi", db="pubmed", id=",".join(ids[i:i+50]), retmode="xml")
        root = ET.fromstring(xml)
        for doc in root.findall("PubmedBookArticle/BookDocument"):
            pmid = doc.findtext("PMID")
            title = doc.findtext("ArticleTitle") or doc.findtext("Book/BookTitle")
            records[pmid] = item(pmid, title, f"https://pubmed.ncbi.nlm.nih.gov/{pmid}/")
        for ref in root.findall("PubmedArticle/MedlineCitation"):
            pmid = ref.findtext("PMID")
            title = "".join(ref.find("Article/ArticleTitle").itertext())
            abstract = " ".join("".join(a.itertext()) for a in ref.findall("Article/Abstract/AbstractText"))
            records[pmid] = item(pmid, title, f"https://pubmed.ncbi.nlm.nih.gov/{pmid}/", abstract)
    if set(ids) != records.keys():
        raise ValueError(f"Incomplete PubMed retrieval {set(ids) ^ records.keys()}")
    return int(result["count"]), list(records.values())


def trials():
    data = json.loads(get(CT, **{"query.term": TRIAL}, countTotal="true", pageSize=200,
                          fields="NCTId,BriefTitle,BriefSummary,InterventionName,PrimaryOutcomeMeasure,SecondaryOutcomeMeasure"))
    records = []
    for rec in data["studies"]:
        p = rec["protocolSection"]
        ident = p["identificationModule"]
        key = ident["nctId"]
        records.append(item(key, ident["briefTitle"], f"https://clinicaltrials.gov/study/{key}",
                            json.dumps(p, ensure_ascii=False)))
    return data["totalCount"], records


def studies():
    catalog = json.loads(get(CBIO, projection="SUMMARY", pageSize=10000))
    if len(catalog) >= 10000:
        raise ValueError("Paginate catalog")
    rows = [item(s["studyId"], s["name"], "https://www.cbioportal.org/study/summary?id="+s["studyId"],
                 s.get("description", "")) for s in catalog
            if re.search(LUNG, s["name"]+" "+s["cancerTypeId"], re.I)]
    return len(rows), rows


def main():
    runs = []
    for name, query, task in [("PubMed", PUB, pubmed), ("ClinicalTrials.gov", TRIAL, trials),
                              ("cBioPortal", LUNG, studies)]:
        calls.clear()
        total, records = task()
        unique = {r["id"]: r for r in records}
        if not unique or len(unique) > total:
            raise ValueError("Review source coverage")
        runs.append(dict(source=name, query=query, total=total, records=list(unique.values()),
                         calls=calls.copy()))
        print(name, len(unique), "/", total, flush=True)
    snapshot = dict(at=datetime.now(timezone.utc).isoformat(timespec="seconds"), runs=runs)
    path = BASE/"index.json"
    temp = path.with_suffix(".tmp")
    temp.write_text(json.dumps(snapshot, ensure_ascii=False, indent=2)+"\n", encoding="utf-8")
    temp.replace(path)


if __name__ == "__main__":
    main()
