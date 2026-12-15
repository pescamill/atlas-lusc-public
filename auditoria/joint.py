"""Generate the minimal paired inputs in memory for the joint analysis."""

import csv
import gzip
import json
import math
import re
import subprocess
import sys
from hashlib import file_digest
from pathlib import Path
from tempfile import TemporaryDirectory
from xml.etree import ElementTree as ET
from zipfile import ZipFile

from auditoria.molecular import extract
from auditoria.su2c import SOURCE, read_table

DIR = SOURCE.parent / "joint"
PMC = "https://pmc-oa-opendata.s3.amazonaws.com/PMC11669362.1/"
CM = "https://media.springernature.com/full/springer-static/esm/art%3A10.1038%2Fs41591-024-03240-y/MediaObjects/41591_2024_3240_"
FILES = {
    "m1.xlsx": (
        PMC + "Table1.xlsx",
        "69608a10320b9b0b8e366c2efa356a082be0d434203791bbb9f53555992cc9a8",
    ),
    "m2.xlsx": (
        PMC + "Table2.xlsx",
        "bf372e7b8f3a4d319b80268a44b853edd33eaf2740000f71555160508907beca",
    ),
    "counts.gz": (
        "https://ftp.ncbi.nlm.nih.gov/geo/series/GSE274nnn/GSE274975/suppl/GSE274975_raw_counts.tsv.gz",
        "6fa7df0d31ef7d9e7b8f2f245a3a9767610e17f0c4e2029f920d2dd554413dd7",
    ),
    "check3.xlsx": (
        CM + "MOESM3_ESM.xlsx",
        "a055b38e7003a21688db89e4bd375eb6a611c6b95a22d39de320c2806238c5b6",
    ),
    "check4.xlsx": (
        CM + "MOESM4_ESM.xlsx",
        "2d3c5293220bc2e4398c919a32126059a84c8d9d1a1cdf7383ef7ecb3add9c36",
    ),
}


def ensure(ok):
    if not ok:
        raise ValueError(
            "Revisar los archivos, escalas o enlaces de la cohorte externa."
        )


def verify(path, digest):
    with path.open("rb") as f:
        ensure(file_digest(f, "sha256").hexdigest() == digest)


def prepare(download):
    for name, (url, digest) in FILES.items():
        target = DIR / name
        if download and not target.exists():
            DIR.mkdir(parents=True, exist_ok=True)
            with TemporaryDirectory(dir=DIR) as tmp:
                parcel = Path(tmp) / name
                subprocess.run(
                    ["curl", "-fLSs", "--max-time", "180", url, "-o", str(parcel)],
                    check=True,
                )
                verify(parcel, digest)
                parcel.rename(target)
        verify(target, digest)


def sheet(name, n=1):
    with ZipFile(DIR / name) as archive:
        strings = [
            "".join(v.itertext())
            for v in ET.fromstring(archive.read("xl/sharedStrings.xml"))
        ]
        return read_table(archive, n, strings)


def index(records):
    result = {r["A"]: r for r in records}
    ensure(len(result) == len(records) and all(result))
    return result


def cytolysis():
    # GZMA and PRF1. CPM, not TPM. Do not use the position of a sample in S1.
    with gzip.open(DIR / "counts.gz", "rt") as f:
        reader = csv.reader(f, delimiter="\t")
        ids = []
        for name in next(reader)[1:]:
            m = re.match(r"luc[-_]?(\d+)c?_", name, re.IGNORECASE)
            ensure(m)
            ids.append("OB_pat_LuC_" + m[1])
        ensure(len(ids) == len(set(ids)) == 61)
        totals = [0] * len(ids)
        values = []
        for gene, *cells in reader:
            if not gene.startswith("ENSG"):
                continue
            counts = list(map(int, cells))
            ensure(min(counts) >= 0)
            totals = [a + b for a, b in zip(totals, counts, strict=True)]
            if gene in ("ENSG00000145649", "ENSG00000180644"):
                values.append(counts)
        ensure(len(values) == 2 and min(totals) > 0)
        return {
            k: math.sqrt(a * b) * 1e6 / t
            for k, a, b, t in zip(ids, *values, totals, strict=True)
        }


def case(sq, neg, response, neo, immune):
    ensure(response in ("CR", "PR", "SD", "PD", None, "NE"))
    return {"sq": sq, "neg": neg, "response": response, "neo": neo, "immune": immune}


def moscow():
    hdr, *clinical = sheet("m1.xlsx")
    panel, *dna = sheet("m2.xlsx")
    ensure(hdr["B"] == "RECIST Response" and panel["C"] == "Neoantigens")
    tissue = index(dna)
    rna = cytolysis()
    ensure(set(tissue) <= set(index(clinical)) == set(rna))
    rows = []
    for row in clinical:
        key = row["A"]
        ensure(row["L"] in ("ND", "positive", "negative"))
        rows.append(
            case(
                row["K"] == "Squamous cell carcinoma",
                row["L"] == "negative",
                row.get("B"),
                float(tissue[key]["C"]) if key in tissue else None,
                rna[key],
            )
        )
        rows[-1]["flag"] = row["C"]=="1"
    return rows


def checkmate():
    head, *subjects = sheet("check4.xlsx", 4)
    ensure(head["C"] == "PatientID" and head["AJ"] == "Best.Overall.Response..RECIST.")
    clinical = {}
    for r in subjects:
        info = (r["K"], r.get("M"), r.get("AJ"))
        ensure(clinical.setdefault(r["C"], info) == info)
    ensure(len(clinical) == 64)
    header, *immune = sheet("check3.xlsx", 2)
    cyto = index(immune)["Cytotoxic cells"]
    rna = {
        v.removesuffix("_pre"): float(cyto[k])
        for k, v in header.items()
        if v.endswith("_pre")
    }
    counts, *data = sheet("check4.xlsx", 3)
    ensure(
        counts["J"] == "snv_pre_neoantigens" and counts["N"] == "indel_pre_neoantigens"
    )
    total = {k: int(r["J"]) + int(r["N"]) for k, r in index(data).items()}
    ensure(
        len(rna) == 24
        and len(total) == 36
        and total.keys() <= clinical.keys()
        and len(rna.keys() - clinical.keys()) == 6
    )
    # Selected panel only. Never infer complete clonal burden or assign missing binders zero.
    header, *variants = sheet("check4.xlsx", 1)
    ensure(header["CP"] == "pre_clonal" and header["CB"] == "Binder")
    screened = {
        v["A"]
        for v in variants
        if v.get("CP") in ("clonal", "subclonal")
        and v.get("CB") in ("REAL_BINDER", "NON_BINDER")
        and v.get("BQ") in ("KEPT", "LOST")
    }
    ensure(screened <= total.keys())
    rows = [
        case(hist == "SQ", None, bor, total.get(k), rna.get(k))
        for k, (hist, _, bor) in clinical.items()
    ]
    return rows, {
        "unlinkedRNA": len(rna.keys() - clinical.keys()),
        "panel": len(screened),
        "panelRNA": len(screened & rna.keys()),
        "ivSq": sum(
            h == "SQ" and stage == "STAGE IV" for h, stage, _ in clinical.values()
        ),
    }


def inputs():
    prepare(False)
    cm, coverage = checkmate()
    su = extract()
    rows = [
        case(
            r["squamous"],
            r["tps"] is not None and r["tps"] < 1,
            r["response"],
            r["scores"].get("neo"),
            r["scores"].get("cyto"),
        )
        for r in su["rows"]
    ]
    return {
        "sources": {"moscow": moscow(), "cm": cm, "su": rows},
        "coverage": coverage,
        "sha256": [su["digest"], *[v[1] for v in FILES.values()]],
    }


if __name__ == "__main__":
    if sys.argv[1:] == ["--download"]:
        prepare(True)
        print("Cinco fuentes externas verificadas")
    elif sys.argv[1:] == ["--json"]:
        print(json.dumps(inputs(), allow_nan=False))
    else:
        raise SystemExit("Use --download o npm run joint")
