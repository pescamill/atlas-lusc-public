"""Audited, separate spatial analyses. Never write a patient or cell table."""

import argparse
import json
import math
import re
import subprocess
from collections import defaultdict
from hashlib import file_digest
from pathlib import Path
from tempfile import TemporaryDirectory
from xml.etree import ElementTree as ET
from zipfile import ZipFile

from auditoria.su2c import SOURCE, read_table

DIR = SOURCE.parent / "spatial"
PMC = "https://pmc-oa-opendata.s3.amazonaws.com/"
SOURCES = {
    "imc.xlsx": (
        PMC + "PMC11145179.1/cd-23-1380_supplementary_tables_1-5_suppst1.xlsx",
        "642ffe8a5a6ebbf6003532375fcc3f1ef19d2b1b8cc714dc4f0b5a5362c0a1b3",
    ),
    "bip.xlsx": (
        PMC + "PMC13723571.1/41392_2026_2980_MOESM2_ESM.xlsx",
        "e763e8d1c6ffec91455f56173e1598890bb1ff0c6d4efbea1e24e3f1d0cd48b7",
    ),
    "lung.pdf": (
        PMC + "PMC11016892.1/ccr-23-0251_supplementary_table_7_suppst7.pdf",
        "49981f7ed299d7c5c10a470e6aed70baa072d425438b75e78d99331d031245ef",
    ),
    "yale5.xlsx": (
        PMC + "PMC12513832.1/41588_2025_2351_MOESM5_ESM.xlsx",
        "4284b4e1204500bad8c879c5407d480c98d63504c01abf3c6f3cacda87913d74",
    ),
    "uq.h5ad": (
        "https://zenodo.org/records/10258578/files/anndata_4301_v4_annotated.h5ad?download=1",
        "0a632865f2fa023c5561f8800a9a8681704e4af064fc11e2421dc9e96506b880",
    ),
}


def check(valid):
    if not valid:
        raise ValueError(
            "Revisar versión de origen, enlaces de muestras o denominadores."
        )


def verify(path, digest):
    with path.open("rb") as fh:
        check(file_digest(fh, "sha256").hexdigest() == digest)


def prepare(keys=None):
    DIR.mkdir(exist_ok=True, parents=True)
    for key in SOURCES if keys is None else keys:
        url, digest = SOURCES[key]
        target = DIR / key
        if not target.exists():
            with TemporaryDirectory(dir=DIR) as folder:
                part = Path(folder) / key
                subprocess.run(
                    ["curl", "-fsSL", "--max-time", "480", url, "-o", str(part)],
                    check=True,
                )
                verify(part, digest)
                part.rename(target)
        verify(target, digest)


def table(key, n):
    with ZipFile(DIR / key) as z:
        strings = [
            "".join(x.itertext()) for x in ET.fromstring(z.read("xl/sharedStrings.xml"))
        ]
        return read_table(z, n, strings)


def tracer():
    _, hdr, *rows = table("imc.xlsx", 2)
    check(
        hdr["M"] == "TME class"
        and len(rows) == 198
        and len({r["A"] for r in rows}) == 198
    )
    sq = [r for r in rows if r["D"] == "LUSC" and r["C"] == "Tumour"]
    excluded = "Tumour:TIL+Mac Excluded"
    classes = [
        excluded,
        "Tumour/Stroma:TIL+Mac High",
        "Tumour/Stroma:Immune Low",
        "Tumour/Stroma:Neutrophil High",
    ]
    check(all(r["M"] in [*classes, "Undefined", "NA"] for r in sq))

    def counts(records):
        groups = defaultdict(list)
        for row in records:
            groups[row["B"]].append(row["M"])
        multiple = [v for v in groups.values() if len(v) > 1]
        with_exclusion = [v for v in groups.values() if excluded in v]

        # Enumerate sampling without replacement. Give every person equal weight.
        def detect(v, k):
            total = len(v)
            return 1 - math.comb(total - v.count(excluded), k) / math.comb(total, k)

        def mean(values):
            return round(sum(values) / len(values), 6) if values else None

        detectable = [v for v in multiple if excluded in v]
        miss = [1 - detect(v, 1) for v in detectable]
        check(len(miss) >= 2)
        leave_one_out = [mean(miss[:j] + miss[j + 1:]) for j in range(len(miss))]
        # HLA LOH status is a separate measurement, never a neoantigen count.
        by_person = defaultdict(list)
        for row in records:
            check(row["I"] in ("Intact", "Disrupted", "NA"))
            if row["I"] != "NA":
                by_person[row["B"]].append(row)

        def presentation(disrupted):
            group = [
                rows for rows in by_person.values()
                if any(r["I"] == "Disrupted" for r in rows) == disrupted
            ]
            return {
                "people": len(group),
                "ever": sum(any(r["M"] == excluded for r in rows) for rows in group),
            }

        return {
            "positiveMulti": len(miss),
            "miss": mean(miss),
            "looLow": min(leave_one_out),
            "looHigh": max(leave_one_out),
            "loss": presentation(True),
            "intact": presentation(False),
            "cores": len(records),
            "people": len(groups),
            "multi": len(multiple),
            "mixed": sum(len(set(v)) > 1 for v in multiple),
            "ever": len(with_exclusion),
            "partial": sum(len(set(v)) > 1 for v in with_exclusion),
            "one": mean([detect(v, 1) for v in multiple]),
            "two": mean([detect(v, 2) for v in multiple]),
            "full": mean([float(excluded in v) for v in multiple]),
            "discordant": mean(
                [
                    sum(a != b for i, a in enumerate(v) for b in v[:i])
                    / math.comb(len(v), 2)
                    for v in multiple
                ]
            ),
        }

    valid = [r for r in sq if r["M"] in classes]
    eligible = [r for r in sq if r["E"] == "1" and r["L"] == "1"]
    check(len(eligible) == 37 and len({r["B"] for r in eligible}) == 17)
    densities = table("imc.xlsx", 4)[2:]

    def cd8(label, compartment):
        (x,) = [
            float(r["E"])
            for r in densities
            if r["B"] == "LUSC"
            and r["C"].replace("MΦ", "Mac") == label
            and r["D"] == compartment + ":CD8 T cells"
        ]
        return round(x, 2)

    return {
        "cores": len(sq),
        "people": len({r["B"] for r in sq}),
        "all": counts(valid),
        "hla": counts([r for r in eligible if r in valid]),
        "classes": [
            {
                "n": sum(r["M"] == k for r in valid),
                "tumor": cd8(k, "Tumour"),
                "stroma": cd8(k, "Stroma"),
            }
            for k in classes
        ],
    }


def marginals():
    # Guegan et al., S2. Counts only, never round back from printed percentages.
    rows = table("bip.xlsx", 3)
    lookup = {r["A"].strip(): r for r in rows if r.get("A", "").strip()}

    def group(k):
        def number(label):
            return int(lookup[label][k].strip().split()[0])

        n = int(re.search(r"N = (\d+)", rows[1][k])[1])
        neg = number("PDL1 <1%")
        missing = n - neg - number("PDL1 1-49%") - number("PDL1 >=50%")
        response = number("OR")
        check(n == response + number("PD") + number("SD") and missing >= 0)
        return {
            "n": n,
            "negative": neg,
            "unknown": missing,
            "response": response,
            "lower": max(0, response + neg - n),
            "upper": min(neg, response),
        }

    return [[group(k) for k in keys] for keys in ["BCD", "EFG"]]


def lung():
    # All 17 rows of Parra et al. Table S7 in printed order, columns tumor, stroma, total.
    from scipy.stats import false_discovery_control

    ps = [
        [0.684, 0.495, 0.457],
        [0.864, 0.133, 0.788],
        [0.103, 0.079, 0.047],
        [0.237, 0.075, 0.032],
        [0.261, 0.191, 0.241],
        [0.300, 0.382, 0.490],
        [0.281, 0.159, 0.156],
        [0.096, 0.139, 0.069],
        [0.520, 0.859, 0.611],
        [0.223, 0.690, 0.417],
        [0.981, 0.784, 0.903],
        [0.978, 0.300, 0.891],
        [0.027, 0.127, 0.072],
        [0.248, 0.050, 0.060],
        [0.281, 0.096, 0.040],
        [0.572, 0.438, 0.487],
        [0.197, 0.090, 0.091],
    ]
    # Published medians only. Never derive an individual exclusion score from these.
    cells = {
        3: ([21.28, 243.08, 152.14], [10.32, 67.92, 27.30]),
        12: ([3.62, 4.85, 4.96], [0, 0, 0.66]),
        14: ([1.53, 69.34, 31.18], [0, 3.30, 2.07]),
    }
    q = false_discovery_control(ps, axis=None).reshape(17, 3)
    return {
        "tests": int(q.size),
        "minimum": round(float(q.min()), 5),
        "markers": [
            {"er": a, "early": b, "p": ps[i], "q": q[i].round(5).tolist()}
            for i, (a, b) in cells.items()
        ],
    }


def analyze_core(xy, types, signal):
    import numpy as np
    from scipy.spatial import cKDTree

    valid = types != "Artifact"
    xy, types, signal = xy[valid], types[valid], signal[valid]
    cd8 = types == "CD8 Cells"
    tumor = np.isin(
        types, ["CD44 Tumour", "HLADR Tumour", "Proliferating Tumour", "Tumour"]
    )
    check(
        len(xy) > 21
        and tumor.any()
        and cd8.any()
        and np.isfinite(xy).all()
        and np.isfinite(signal).all()
    )
    # Distinct cores may share coordinates. Build a tree per core. Exclude the index cell.
    non = np.flatnonzero(~tumor)
    tree = cKDTree(xy)
    dist, idx = tree.query(xy[non], k=22)
    check(np.all(idx[:, 0] == non))
    neighbors = tumor[idx[:, 1:]].cumsum(axis=1)
    out = {}
    high = signal[cd8] > np.median(signal[cd8])
    check(high.any() and not high.all())
    for k in (5, 10, 20):
        frac = neighbors[:, k - 1].astype(float) / k
        # At the kth boundary fractionally weight all equidistant neighbors.
        for j in np.flatnonzero(dist[:, k] == dist[:, k + 1]):
            d = dist[j, k]
            near = tree.query_ball_point(xy[non[j]], d + 1e-8)
            before = [
                u
                for u in near
                if u != non[j] and np.linalg.norm(xy[non[j]] - xy[u]) < d - 1e-8
            ]
            edge = [u for u in near if u != non[j] and u not in before]
            frac[j] = (tumor[before].sum() + (k - len(before)) * tumor[edge].mean()) / k
        around = frac[cd8[non]]
        out[k] = [
            float(100 * (around.mean() - frac.mean())),
            float(100 * (around[high].mean() - around[~high].mean())),
        ]
    return int(cd8.sum()), len(xy), out


def core_series(analyzer=analyze_core):
    import h5py
    import numpy as np

    header, *clinical = table("yale5.xlsx", 2)
    check(header["B"] == "Coord" and header["J"] == "Immunotherapy Response")
    samples = {r["B"]: r for r in clinical if r.get("B")}
    check(len(samples) == sum(bool(r.get("B")) for r in clinical))
    with h5py.File(DIR / "uq.h5ad", "r") as data:
        obs = data["obs"]

        def category(name):
            codes = obs[name + "/codes"][:]
            check(codes.min() >= 0)
            return obs[name + "/categories"].asstr()[:][codes]

        cores = category("cores")
        types = category("cell_types")
        xy = np.stack([obs["x"][:], obs["y"][:]], axis=1)
        marker = data["X"][:, list(data["var/_index"].asstr()[:]).index("CD107a")]
    keys = sorted(set(cores))
    check(
        len(keys) == 36
        and set(keys) <= samples.keys()
        and len({samples[k]["C"] for k in keys}) == 36
    )
    rows = []
    for code in keys:
        r = samples[code]
        mask = cores == code
        n, cells, res = analyzer(xy[mask], types[mask], marker[mask])
        check(r["J"] in ["Responder", "Non_responder", "ND"])
        rows.append(
            {
                "sq": "squamous" in r["F"].lower().split(),
                "iv": r.get("M") == "IV",
                "treated": r["K"] == "Y",
                "known": r["J"] != "ND",
                "yes": r["J"] == "Responder",
                "cd8": n,
                "cells": cells,
                "res": res,
            }
        )
    cases = [r for r in rows if r["known"] and r["treated"] and r["iv"]]
    check(len(cases) == 30)

    return rows, len(cores), cases


def queensland():
    import numpy as np
    from scipy.stats import false_discovery_control, permutation_test, rankdata

    rows, total, cases = core_series()

    def effect(a, b):
        return (np.sign(a[..., :, None] - b[..., None, :])).mean(axis=(-1, -2))

    def contrast(a, b):
        # One equally weighted observation per core/person, not per cell.
        a = np.array(a)
        b = np.array(b)
        check(min(len(a), len(b)) >= 5)
        rng = np.random.default_rng(20407)
        delta = effect(a, b)
        boot = effect(rng.choice(a, (5000, len(a))), rng.choice(b, (5000, len(b))))
        ordered = rankdata(np.r_[a, b])

        def statistic(x, y, axis):
            return np.mean(x, axis=axis) - np.mean(y, axis=axis)

        p = permutation_test(
            (ordered[: len(a)], ordered[len(a) :]),
            statistic,
            n_resamples=19999,
            batch=1000,
            alternative="two-sided",
            rng=rng,
        ).pvalue
        return {
            k: round(float(x), 6)
            for k, x in zip(
                ["a", "b", "delta", "low", "high", "p"],
                [
                    np.median(a),
                    np.median(b),
                    delta,
                    *np.percentile(boot, [2.5, 97.5]),
                    p,
                ],
                strict=True,
            )
        }

    analyses = []
    for k in [5, 10, 20]:
        for feature in [0, 1]:
            d = contrast(
                *[
                    [r["res"][k][feature] for r in cases if r["yes"] == status]
                    for status in [True, False]
                ]
            )
            squamous = [r for r in cases if r["sq"]]
            check(
                len(squamous) >= 10
                and min(sum(r["yes"] == v for r in squamous) for v in [True, False]) < 5
            )
            nonsparse = [r for r in cases if r["cd8"] >= 20]
            robust = effect(
                *[
                    np.array(
                        [r["res"][k][feature] for r in nonsparse if r["yes"] == val]
                    )
                    for val in [True, False]
                ]
            )
            analyses.append(
                {
                    "k": k,
                    "feature": feature,
                    "sqMedian": round(
                        float(np.median([r["res"][k][feature] for r in squamous])), 6
                    ),
                    "robust": round(float(robust), 6),
                    **d,
                }
            )
    for r, q in zip(
        analyses, false_discovery_control([r["p"] for r in analyses]), strict=True
    ):
        r["q"] = round(float(q), 6)
    return {
        "cores": len(rows),
        "input": total,
        "treated": sum(r["treated"] for r in rows),
        "all": len(cases),
        "responders": sum(r["yes"] for r in cases),
        "squamous": sum(r["sq"] for r in cases),
        "cells": sum(r["cells"] for r in cases),
        "cd8": sum(r["cd8"] for r in cases),
        "sparse": sum(r["cd8"] < 20 for r in cases),
        "results": analyses,
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    prepare()
    report = {
        "tracer": tracer(),
        "tps": marginals(),
        "lung": lung(),
        "uq": queensland(),
        "digests": [v[1] for v in SOURCES.values()],
    }
    content = json.dumps(report, indent=2, allow_nan=False) + "\n"
    path = Path("spatial/summary.json")
    if args.check:
        check(path.read_text() == content)
    else:
        path.write_text(content)
    print("ATLAS 2.0 · cuatro análisis espaciales verificados")


if __name__ == "__main__":
    main()
