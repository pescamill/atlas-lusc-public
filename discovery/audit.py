"""Second pass. Link trial result status, dictionaries and public completeness checks."""
from datetime import datetime, timezone
import json
import re
from .harvest import BASE, CBIO, CT, TRIAL, get, calls
from .msk import audit
from auditoria.su2c import extract

DOR = re.compile(r"duration of (?:objective |confirmed |overall )?response|\bdor\b", re.I)


def trial(record):
    p = record["protocolSection"]
    results = record.get("resultsSection", {})
    outcomes = results.get("outcomeMeasuresModule", {}).get("outcomeMeasures", [])
    dor = []
    for outcome in outcomes:
        if not DOR.search(outcome["title"]):
            continue
        groups = {g["id"]: g["title"] for g in outcome.get("groups", [])}
        counts = {groups[c["groupId"]]: int(c["value"])
                  for d in outcome.get("denoms", []) if d["units"] == "Participants"
                  for c in d["counts"]}
        values = [m.get("value") for c in outcome.get("classes", [])
                  for row in c.get("categories", []) for m in row.get("measurements", [])]
        numeric = any(re.search(r"[0-9]", v or "") for v in values)
        dor.append(dict(status=outcome["reportingStatus"], participants=counts, numeric=numeric,
                        period=outcome["timeFrame"]))
    return dict(sharing=p.get("ipdSharingStatementModule", {}).get("ipdSharing"),
                updated=p["statusModule"]["lastUpdatePostDateStruct"]["date"], dor=dor)


def coverage():
    dataset = extract()
    def tabulate(rows):
        tps = [p for p in rows if p["tps"] is not None]
        return dict(n=len(rows), tps=len(tps), tmb=sum(p["tmb"] for p in rows),
                    both=sum(p["tmb"] for p in tps),
                    evaluableWithTmb=sum(p["tmb"] and p["response"] in {"CR", "PR", "PD", "SD"} for p in rows),
                    evaluable=sum(p["response"] in {"CR", "PR", "PD", "SD"} for p in rows),
                    responders=sum(p["response"] in {"PR", "CR"} for p in rows))
    rows = dataset["rows"]
    return dict(sha256=dataset["digest"], squamous=tabulate(rows),
                initialIV=tabulate([p for p in rows if p["stage"] == "IV"]))


def main():
    index = json.loads((BASE/"index.json").read_text())
    ids = {r["id"] for run in index["runs"] if run["source"] == "ClinicalTrials.gov"
           for r in run["records"]}
    full = json.loads(get(CT, **{"query.term": TRIAL}, countTotal="true", pageSize=200))
    trials = {r["protocolSection"]["identificationModule"]["nctId"]: trial(r)
              for r in full["studies"]}
    if set(trials) != ids or full["totalCount"] != len(ids):
        raise ValueError("Recheck trial coverage and pagination")
    checks = dict(indexAt=index["at"], su2c=coverage(), msk=audit(), trials=trials)
    datasets = next(r["records"] for r in index["runs"] if r["source"] == "cBioPortal")
    dictionaries = {}
    for key in sorted({r["id"] for r in datasets} | {"msk_chord_2024"}):
        attrs = json.loads(get(f"{CBIO}/{key}/clinical-attributes"))
        dictionaries[key] = sorted({a["clinicalAttributeId"] for a in attrs})
        if not dictionaries[key]:
            raise ValueError("Check dictionary " + key)
    checks.update(dictionaries=dictionaries, requests=calls,
                  at=datetime.now(timezone.utc).isoformat(timespec="seconds"))
    path = BASE/"checks.json"
    temp = path.with_suffix(".tmp")
    temp.write_text(json.dumps(checks, ensure_ascii=False, indent=2)+"\n")
    temp.replace(path)
    print(len(trials), "trials,", len(dictionaries), "dictionaries,", len(calls), "requests")


if __name__ == "__main__":
    main()
