"""Aggregate completeness and consistency checks for two public cBioPortal studies."""
from .harvest import get as fetch, CBIO
from collections import defaultdict
import hashlib
import json
from math import isfinite

RIZVI = "nsclc_pd1_msk_2018"
HELLMANN = "nsclc_mskcc_2018"
KEEP = {"ONCOTREE_CODE", "HISTOLOGY", "PDL1_EXP", "PDL1_SCORE"}


def aggregate(study, batches):
    if study not in {RIZVI, HELLMANN}:
        raise ValueError("Estudio incompatible")
    people = defaultdict(dict)
    fingerprints = {}
    for level, batch in batches.items():
        if len(batch) >= 10000 or not batch:
            raise ValueError("Descarga incompleta o paginada")
        selected = []
        for item in batch:
            if item["studyId"] != study:
                raise ValueError("No cruzar cohortes")
            k = item["clinicalAttributeId"]
            if k not in KEEP:
                continue
            ident, val = item["patientId"], item["value"]
            if not ident or k in people[ident]:
                raise ValueError("Se requiere una observación por persona y campo")
            people[ident][k] = val
            selected.append((ident, k, val))
        packed = json.dumps(sorted(selected), ensure_ascii=True, separators=(",", ":")).encode()
        fingerprints[level] = hashlib.sha256(packed).hexdigest()
    hist = study == HELLMANN
    field = "HISTOLOGY" if hist else "ONCOTREE_CODE"
    label = "Squamous" if hist else "LUSC"
    score = "PDL1_EXP" if hist else "PDL1_SCORE"
    if not people or any(not r.get(field) or not r.get("ONCOTREE_CODE") for r in people.values()):
        raise ValueError("Falta un nivel de histología")
    if hist and not all(r[field] in ("Squamous", "Non-Squamous") for r in people.values()):
        raise ValueError("Categoría histológica sin homologar")
    subset = [r for r in people.values() if r[field] == label]
    known = [float(r[score]) for r in subset if score in r]
    if any(not isfinite(x) or not 0 <= x <= 100 for x in known):
        raise ValueError("PD-L1 inválido")
    discordant = sum((r["HISTOLOGY"] == "Squamous") != (r["ONCOTREE_CODE"] == "LUSC")
                     for r in people.values()) if hist else None
    return {"study": study, "people": len(people), "field": field, "squamous": len(subset),
            "oncotree_lusc": sum(r["ONCOTREE_CODE"] == "LUSC" for r in people.values()),
            "oncotree_luad": sum(r["ONCOTREE_CODE"] == "LUAD" for r in people.values()),
            "discordant_binary_histology": discordant, "score_field": score,
            "squamous_pdl1_known": len(known), "squamous_pdl1_lt1": sum(x < 1 for x in known),
            "eligible_for_primary": False, "fingerprints": fingerprints}


def audit(transport=fetch):
    result = []
    for study in (RIZVI, HELLMANN):
        levels = ["SAMPLE", "PATIENT"] if study == HELLMANN else ["SAMPLE"]
        data = {}
        for level in levels:
            url = CBIO+"/"+study+"/clinical-data?clinicalDataType="+level+"&pageSize=10000"
            data[level] = json.loads(transport(url))
        result.append(aggregate(study, data))
    return result
