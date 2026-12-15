"""Competing resistance hypotheses. Only publish aggregate contrasts."""

import argparse
import json
import subprocess
from collections import defaultdict
from pathlib import Path
from tempfile import TemporaryDirectory
from xml.etree import ElementTree as ET
from zipfile import ZipFile

import numpy as np
from scipy.spatial import cKDTree
from scipy.stats import false_discovery_control, fisher_exact, hypergeom, rankdata

from auditoria import resistance, spatial, su2c
from auditoria.resistance import require

LAU = su2c.SOURCE.parent / "escape/lau6.xlsx"
LAU_SHA = "de283ce728b223464b4226cdb7d99d8ac747d91303eee98287a80a73549452b2"
LAU_URL = spatial.PMC + "PMC9279502.1/41467_2022_31769_MOESM6_ESM.xlsx"
PAIRS = [(0, 1), (0, 2), (1, 2)]


def rnd(v):
    require(np.isfinite(v))
    return round(float(v), 6)


def adjust(effects):
    for row, q in zip(
        effects, false_discovery_control([r["p"] for r in effects]), strict=True
    ):
        row["q"] = rnd(q)


def cliff(a, b):
    return np.sign(a[..., :, None, :] - b[..., None, :, :]).mean(axis=(-3, -2))


def compare_all(x, case, rng):
    # Every resample uses identical participant indices for all three markers.
    x = np.asarray(x, dtype=float)
    case = np.asarray(case, dtype=bool)
    a, b = x[case], x[~case]
    require(
        x.shape == (len(case), 3) and min(len(a), len(b)) >= 5 and np.isfinite(x).all()
    )
    effects = [
        resistance.contrast(left, right) for left, right in zip(a.T, b.T, strict=True)
    ]
    boot = cliff(
        a[rng.integers(len(a), size=(5000, len(a)))],
        b[rng.integers(len(b), size=(5000, len(b)))],
    )
    value = cliff(a, b)
    ranks = rankdata(x, axis=0)
    # Residualize without outcome labels. Only a descriptive sensitivity check.
    for i, e in enumerate(effects):
        co = np.column_stack([np.ones(len(x)), np.delete(ranks, i, axis=1)])
        residual = ranks[:, i] - co @ np.linalg.lstsq(co, ranks[:, i], rcond=None)[0]
        residual = residual.round(9)
        e["residual"] = rnd(cliff(residual[case, None], residual[~case, None])[0])
        require(abs(e["delta"] - value[i]) < 1e-6)
        loo = [
            cliff(
                np.delete(x, j, axis=0)[np.delete(case, j)],
                np.delete(x, j, axis=0)[~np.delete(case, j)],
            )[i]
            for j in range(len(x))
        ]
        e["omitMin"] = rnd(min(loo))
        e["omitMax"] = rnd(max(loo))
    gaps = []
    for i, j in PAIRS:
        low, high = np.percentile(boot[:, i] - boot[:, j], [2.5, 97.5])
        gaps.append(
            {
                "delta": rnd(value[i] - value[j]),
                "low": rnd(low),
                "high": rnd(high),
                "rho": rnd(np.corrcoef(ranks[:, i], ranks[:, j])[0, 1]),
            }
        )
    return {"n": len(x), "pd": len(a), "effects": effects, "gaps": gaps}, value, boot


def molecular_evidence():
    raw, excluded, infiltrated = resistance.scoring_inputs(mechanisms=True)
    previous = json.loads(Path("spatial/resistance.json").read_text())["rna"]
    require(previous["excluded"] == excluded and previous["infiltrated"] == infiltrated)
    dna = [r for r in raw if "neo" in r["scores"]]
    cut = np.median([r["scores"]["neo"] for r in dna])
    require(len(dna) == 309 and cut == previous["mid"] == 57)

    def high(r):
        return r["scores"]["neo"] >= cut

    def neg(r):
        return r["tps"] is not None and r["tps"] < 1

    def pd(r):
        return r["response"] == "PD"

    def known(r):
        return r["response"] in ("PD", "SD", "PR", "CR")

    require(all(known(r) for r in dna))
    cohorts = [dna]
    for keep in (
        high,
        lambda r: r["squamous"],
        neg,
        lambda r: r["iv"],
        lambda r: r["first"] and r["triplet"],
    ):
        cohorts.append([r for r in cohorts[-1] if keep(r)])
    coverage = [{"dna": len(g), "both": sum("proxy" in r for r in g)} for g in cohorts]
    genomic = []
    tests = []
    for label, group in [
        ("high", cohorts[1]),
        ("low", [r for r in dna if not high(r)]),
        ("squamous", cohorts[2]),
    ]:
        evaluable = [r for r in group if known(r)]
        markers = []
        for key in ("loh", "b2m"):
            a, b = [[r for r in evaluable if r["scores"][key] == v] for v in (1, 0)]
            stats = None
            if min(len(a), len(b)) >= 5:
                x, y = sum(map(pd, a)), sum(map(pd, b))
                p = fisher_exact([[x, len(a) - x], [y, len(b) - y]]).pvalue
                stats = {
                    "positive": len(a),
                    "pdPositive": x,
                    "negative": len(b),
                    "pdNegative": y,
                    "p": rnd(p),
                }
                tests.append(stats)
            markers.append(stats)
        genomic.append({"label": label, "n": len(evaluable), "markers": markers})
    adjust(tests)
    comparisons = []
    contrasts = []
    rng = np.random.default_rng(22407)
    for tier in (True, False):
        g = [r for r in dna if high(r) == tier and "proxy" in r and known(r)]
        values = [[-r["scores"]["mhc"], r["scores"]["tgf"], r["proxy"]] for r in g]
        case = [pd(r) for r in g]
        result, value, boot = compare_all(values, case, rng)
        contrasts.append((value, boot))

        def sensitivity(fn, g=g, case=case):
            x = np.array([fn(r) for r in g])[:, None]
            return rnd(cliff(x[case], x[~np.array(case)])[0])

        result["withoutTAP1"] = sensitivity(lambda r: r["pruned"])
        result["emt"] = sensitivity(lambda r: r["scores"]["emt"])
        require(
            result["effects"][2]["delta"]
            == previous["tests"][len(comparisons)]["result"]["delta"]
        )
        comparisons.append(result)
    adjust([e for c in comparisons for e in c["effects"]])
    # RNA coverage can selectively remove the very cases we hope to study.
    squamous = cohorts[2]
    linked = [r for r in squamous if "proxy" in r]
    selection = {
        "pdWithRNA": sum(map(pd, linked)),
        "pdWithoutRNA": sum(pd(r) for r in squamous if "proxy" not in r),
        "withoutRNA": len(squamous) - len(linked),
        "withRNA": len(linked),
    }
    require(selection["pdWithRNA"] == 0)
    checks = {}
    for label, retain in [
        ("other_histology", lambda r: not r["squamous"]),
        ("no_stable", lambda r: r["response"] != "SD"),
    ]:
        g = [r for r in cohorts[1] if "proxy" in r and retain(r)]
        x = np.asarray(
            [[-r["scores"]["mhc"], r["scores"]["tgf"], r["proxy"]] for r in g]
        )
        case = np.array(list(map(pd, g)))
        require(min(case.sum(), (~case).sum()) >= 5)
        checks[label] = {
            "n": len(g),
            "pd": int(case.sum()),
            "effects": [
                {
                    k: v
                    for k, v in resistance.contrast(col[case], col[~case]).items()
                    if k != "p"
                }
                for col in x.T
            ],
        }
    (a, ab), (b, bb) = contrasts
    # Strata are disjoint. Separate draws from a common random stream.
    lower, upper = np.percentile(ab - bb, [2.5, 97.5], axis=0)
    diff = [
        {"delta": rnd(v), "low": rnd(l), "high": rnd(h)}
        for v, l, h in zip(a - b, lower, upper, strict=True)
    ]
    return {
        "coverage": coverage,
        "selection": selection,
        "checks": checks,
        "genomic": genomic,
        "paired": comparisons,
        "difference": diff,
    }


def tracer():
    _, hdr, *rows = spatial.table("imc.xlsx", 2)
    require(hdr["J"] == "Class I/APM disruption")
    groups = defaultdict(list)
    for r in rows:
        if (
            r["D"] == "LUSC"
            and r["C"] == "Tumour"
            and r["M"] not in ("Undefined", "NA")
            and r["J"] != "NA"
        ):
            require(r["J"] in ("Intact", "Disrupted"))
            groups[r["B"]].append(
                (r["J"] == "Disrupted", r["M"] == "Tumour:TIL+Mac Excluded")
            )
    require(len(groups) == 20)
    result = []
    for state in [(True, True), (True, False), (False, True), (False, False)]:
        hits = [v.count(state) for v in groups.values()]
        result.append(
            {
                "regions": sum(hits),
                "people": sum(k > 0 for k in hits),
                "weighted": rnd(
                    np.mean(
                        [
                            count / len(v)
                            for count, v in zip(hits, groups.values(), strict=True)
                        ]
                    )
                ),
            }
        )
    require(sum(x["regions"] for x in result) == 41)
    return result


def bip():
    selected = []
    for sheet, genes in [
        (4, ["HLA-A", "HLA-B", "HLA-C", "B2M", "TAP1"]),
        (6, ["COL1A1", "COL1A2", "WNT8A"]),
    ]:
        header, *records = spatial.table("bip.xlsx", sheet)
        require(header["B"] == "logFC" and header["F"] == "adj.P.Val")
        for gene in genes:
            (r,) = [r for r in records if r["A"] == gene]
            selected.append(
                {
                    "gene": gene,
                    "logFC": rnd(float(r["B"])),
                    "adjusted": float(f"{float(r['F']):.5g}"),
                }
            )
    return selected


def interposition(xy, types, _marker=None):
    # Disk with a CD8-tumor segment as its diameter, strictly inside.
    valid = types != "Artifact"
    xy = xy[valid].astype(float)
    types = types[valid]
    tumor = np.isin(
        types, ["CD44 Tumour", "HLADR Tumour", "Proliferating Tumour", "Tumour"]
    )
    cd8 = types == "CD8 Cells"
    pool = ~(tumor | cd8)
    stroma = types[pool] == "Stroma"
    require(tumor.any() and cd8.any() and len(stroma) > 0 and np.isfinite(xy).all())
    origin = xy[cd8]
    targets = xy[tumor]
    tree = cKDTree(targets)
    distance, _ = tree.query(origin)
    require(distance.min() > 0)
    # Average over tied nearest tumor cells first, so each CD8 carries one vote.
    tied = tree.query_ball_point(origin, distance + 1e-8)
    require(all(len(x) > 0 for x in tied))
    weights = np.array([1 / len(v) for v in tied for _ in v])
    ids = [j for v in tied for j in v]
    a = np.repeat(origin, [len(v) for v in tied], axis=0)
    b = targets[ids]
    center = (a + b) / 2
    radius = np.linalg.norm(a - b, axis=1) / 2
    members = cKDTree(xy[pool]).query_ball_point(center, radius - 1e-8)
    sizes = np.array([len(v) for v in members])
    hits = np.array([stroma[v].any() for v in members])
    # Label permutations among eligible centers, conditioning on disk occupancy.
    expected = hypergeom.sf(0, len(stroma), int(stroma.sum()), sizes)
    obs = float(np.average(hits, weights=weights))
    null = float(np.average(expected, weights=weights))
    return int(cd8.sum()), len(types), [100 * obs, 100 * null, 100 * (obs - null)]


def geometry():
    _, _, cases = spatial.core_series(interposition)
    require(
        sum(r["cd8"] for r in cases) == 10847
        and sum(r["cells"] for r in cases) == 184369
    )

    def summary(group):
        return {
            "n": len(group),
            "medians": [rnd(x) for x in np.median([r["res"] for r in group], axis=0)],
        }

    def compare(group):
        a, b = [
            [r["res"][2] for r in group if r["yes"] == status]
            for status in [False, True]
        ]
        return resistance.contrast(a, b)

    return {
        "all": summary(cases),
        "sq": summary([r for r in cases if r["sq"]]),
        "nonresponse": summary([r for r in cases if not r["yes"]]),
        "response": summary([r for r in cases if r["yes"]]),
        "effect": compare(cases),
        "dense": compare([r for r in cases if r["cd8"] >= 20]),
    }


def tempus():
    # Feasibility in a non-squamous comparator. No imputation of missing HLA calls.
    if not LAU.exists():
        LAU.parent.mkdir(exist_ok=True, parents=True)
        with TemporaryDirectory(dir=LAU.parent) as temp:
            part = Path(temp) / "source"
            subprocess.run(
                ["curl", "-fsSL", "--max-time", "240", LAU_URL, "-o", str(part)],
                check=True,
            )
            spatial.verify(part, LAU_SHA)
            part.rename(LAU)
    spatial.verify(LAU, LAU_SHA)
    with ZipFile(LAU) as z:
        ss = [
            "".join(x.itertext()) for x in ET.fromstring(z.read("xl/sharedStrings.xml"))
        ]

        def get(i, field):
            header, *rows = su2c.read_table(z, i, ss)
            mapped = {r["A"]: r for r in rows}
            require(
                header["A"] == "patient_id"
                and header["D"] == field
                and len(rows) == len(mapped) == 123
            )
            return mapped

        b = get(2, "PD-L1_IHC_status")
        c = get(3, "tmb_high")
        d = get(4, "HLA_LOH_status")
        require(b.keys() == c.keys() == d.keys())
        require(
            all(c[k]["D"] in ("0", "1") and d[k]["D"] in ("0", "1", "NA") for k in b)
        )
        neg = [k for k in b if b[k]["D"] == "Negative"]
        typed = [k for k in neg if d[k]["D"] != "NA"]
        return [len(b), len(neg), len(typed), sum(c[k]["D"] == "1" for k in typed)]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    files = ["imc.xlsx", "bip.xlsx", "uq.h5ad", "yale5.xlsx"]
    spatial.prepare(files)
    su2c.download()
    report = {
        "su": molecular_evidence(),
        "regions": tracer(),
        "bip": bip(),
        "uq": geometry(),
        "tempus": tempus(),
        "digests": [
            su2c.SHA256,
            *[spatial.SOURCES[k][1] for k in files],
            LAU_SHA,
        ],
    }
    content = json.dumps(report, allow_nan=False, indent=2) + "\n"
    path = Path("spatial/escape.json")
    if args.check:
        require(path.read_text() == content)
    else:
        path.write_text(content)
    print("ATLAS 2.2 · agregados verificados")


if __name__ == "__main__":
    main()
