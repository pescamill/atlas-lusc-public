"""ATLAS 2.3. Keep spatial proximity and clinical progression in separate cohorts."""

import argparse
import csv
import gzip
import io
import json
import subprocess
import tarfile
from itertools import combinations
from pathlib import Path
from tempfile import TemporaryDirectory

import h5py
import numpy as np
from scipy.sparse import csc_matrix, csr_matrix
from scipy.special import expit
from scipy.stats import binomtest, rankdata

from auditoria import molecular, resistance, spatial, su2c
from auditoria.escape import cliff, rnd
from auditoria.resistance import require

ROOT = su2c.SOURCE.parent / "interaction"
REPORT = Path("spatial/interaction.json")
MANIFEST = Path("spatial/gse292299.json")
MATRIX = ["COL1A1", "COL1A2", "POSTN"]
CONTRACTILE = ["ACTA2", "TAGLN"]
PRESENTATION = ["B2M", "TAP1", "TAP2"]
EPITHELIAL = ["EPCAM", "KRT5", "KRT8", "KRT19"]
NUISANCE = ["PTPRC", "RGS5", "PECAM1"]
MODELS = ["baseline", "presentation", "stroma", "additive", "product"]


def ridge_predict(x, y, point, penalty):
    # Mean and scale from training data only. Intercept is unpenalized.
    mean = x.mean(axis=0)
    sd = x.std(axis=0)
    require((sd > 0).all() and 0 < y.sum() < len(y))
    train = (x - mean) / sd
    test = (point - mean) / sd
    design = np.column_stack([np.ones(len(x)), train, train.prod(axis=1)])
    row = np.r_[1, test, test.prod()]
    out = []
    for cols in [[0], [0, 1], [0, 2], [0, 1, 2], [0, 1, 2, 3]]:
        a = design[:, cols]
        reg = np.diag([0] + [penalty] * (len(cols) - 1))
        beta = np.zeros(len(cols))
        for _ in range(60):
            p = expit(a @ beta)
            grad = a.T @ (p - y) + reg @ beta
            hess = a.T @ ((p * (1 - p))[:, None] * a) + reg
            step = np.linalg.solve(hess, grad)
            beta -= step
            if abs(step).max() < 1e-9:
                break
        require(abs(step).max() < 1e-9)
        out.append(expit(row[cols] @ beta))
    return out


def validate(x, y, penalty=4):
    require(x.shape == (len(y), 2) and min(y.sum(), (~y).sum()) >= 5)
    preds = np.array(
        [
            ridge_predict(np.delete(x, i, axis=0), np.delete(y, i), point, penalty)
            for i, point in enumerate(x)
        ]
    )
    require(np.allclose(preds[:, 0], (y.sum() - y.astype(int)) / (len(y) - 1)))
    loss = (preds - y[:, None]) ** 2
    brier = loss.mean(axis=0)
    return {
        "brier": dict(zip(MODELS, map(rnd, brier), strict=True)),
        "gain": rnd(brier[3] - brier[4]),
        "gainVsPresentation": rnd(brier[1] - brier[4]),
        "gainVsStroma": rnd(brier[2] - brier[4]),
    }


def simultaneous(x, y):
    # Relative co-expression. A high value requires both signals to be high.
    ranks = (rankdata(x, axis=0) - 0.5) / len(x)
    score = np.column_stack([ranks, ranks.min(axis=1)])
    a, b = score[y], score[~y]
    require(min(len(a), len(b)) >= 5)
    value = cliff(a, b)
    rng = np.random.default_rng(23407)
    boot = cliff(
        a[rng.integers(len(a), size=(5000, len(a)))],
        b[rng.integers(len(b), size=(5000, len(b)))],
    )
    result = {}
    for name, weights in zip(
        ["presentation", "stroma", "both", "vsPresentation", "vsStroma"],
        np.array([[1, 0, 0], [0, 1, 0], [0, 0, 1], [-1, 0, 1], [0, -1, 1]]),
        strict=True,
    ):
        low, high = np.percentile(boot @ weights, [2.5, 97.5])
        result[name] = {
            "delta": rnd(value @ weights),
            "low": rnd(low),
            "high": rnd(high),
        }
    return result


def clinical():
    rows = molecular.extract(mechanisms=True)["rows"]
    genes = set(CONTRACTILE + MATRIX + PRESENTATION)
    idx, tpm = resistance.read_tpm(genes)
    require(len(rows) == len(idx) == 393 and set(tpm) == genes)
    for i, r in enumerate(rows):
        if "mhc" not in r["scores"]:
            continue
        j = idx[i]
        require(j is not None)

        def expression(group, j=j):
            return np.mean([np.log1p(tpm[g][j]) for g in group])

        r["caf"] = (expression(CONTRACTILE) + expression(MATRIX)) / 2
        r["processing"] = -expression(PRESENTATION)
    dna = [r for r in rows if "neo" in r["scores"]]
    cut = np.median([r["scores"]["neo"] for r in dna])
    require(len(dna) == 309 and cut == 57)
    out = {}
    for label, flag in [("high", True), ("lower", False)]:
        g = [r for r in dna if (r["scores"]["neo"] >= cut) == flag and "caf" in r]
        require(all(r["response"] in ("PD", "CR", "PR", "SD") for r in g))
        y = np.array([r["response"] == "PD" for r in g])
        x = np.asarray([[-r["scores"]["mhc"], r["caf"]] for r in g])
        require((len(g), y.sum()) == ((36, 7) if flag else (30, 14)))
        checks = {
            "weak": validate(x, y, 1),
            "strong": validate(x, y, 16),
            "tgf": validate(
                np.column_stack([x[:, 0], [r["scores"]["tgf"] for r in g]]), y
            ),
            "processing": validate(
                np.column_stack([[r["processing"] for r in g], x[:, 1]]), y
            ),
        }
        if flag:
            sq = np.array([r["squamous"] for r in g])
            require(
                sq.sum() == 9
                and not y[sq].any()
                and not any(
                    r["squamous"] and r["tps"] is not None and r["tps"] < 1 for r in g
                )
            )
            for name, mask in [
                ("nonSquamous", ~sq),
                ("noStable", np.array([r["response"] != "SD" for r in g])),
            ]:
                checks[name] = validate(x[mask], y[mask])
        out[label] = {
            "n": len(g),
            "pd": int(y.sum()),
            "joint": simultaneous(x, y),
            "validation": validate(x, y),
            "checks": checks,
        }
    return out


def files():
    base = "https://ftp.ncbi.nlm.nih.gov/geo/"
    yield (
        "geo.csv.gz",
        base + "series/GSE292nnn/GSE292299/suppl/GSE292299_sample_metadata.csv.gz",
    )
    for i in range(1, 17):
        code = f"GSM{8855702 + i}"
        for suffix in ["filtered_feature_bc_matrix.h5", "spatial.tar.gz"]:
            name = f"{code}_NSCLC_P{i}_{suffix}"
            yield name, base + f"samples/GSM8855nnn/{code}/suppl/{name}"


def prepare():
    ROOT.mkdir(exist_ok=True, parents=True)
    checks = json.loads(MANIFEST.read_text())
    require(list(checks) == [name for name, _ in files()])
    for name, url in files():
        path = ROOT / name
        if not path.exists():
            with TemporaryDirectory(dir=ROOT) as temp:
                tmp = Path(temp) / "geo"
                subprocess.run(
                    [
                        "curl",
                        "--retry",
                        "2",
                        "-fsSL",
                        "--max-time",
                        "240",
                        url,
                        "-o",
                        str(tmp),
                    ],
                    check=True,
                )
                spatial.verify(tmp, checks[name])
                tmp.rename(path)
        spatial.verify(path, checks[name])


def load_slide(counts, archive, *, extra=()):
    with tarfile.open(archive, "r:gz") as tar:
        (member,) = [m for m in tar if m.name.endswith("/tissue_positions.csv")]
        require(member.isfile() and member.size < 10_000_000)
        with io.TextIOWrapper(tar.extractfile(member), encoding="utf-8-sig") as fp:
            records = [r for r in csv.DictReader(fp) if r["in_tissue"] == "1"]
    coords = {r["barcode"]: (int(r["array_row"]), int(r["array_col"])) for r in records}
    genes = EPITHELIAL + PRESENTATION + MATRIX + CONTRACTILE + NUISANCE + list(extra)
    with h5py.File(counts) as f:
        m = f["matrix"]
        barcodes = m["barcodes"].asstr()[:]
        rna = m["features/feature_type"].asstr()[:] == "Gene Expression"
        names = m["features/name"].asstr()[:][rna].tolist()
        require(
            len(coords) == len(records) == len(barcodes)
            and set(coords) == set(barcodes)
        )
        require(len(set(coords.values())) == len(coords))
        require(all(names.count(g) == 1 for g in genes))
        require(set(names).isdisjoint({"HLA-A", "HLA-B", "HLA-C"}))
        matrix = csc_matrix(
            (m["data"][:], m["indices"][:], m["indptr"][:]), shape=tuple(m["shape"][:])
        )
        matrix = matrix[rna, :]
        totals = np.asarray(matrix.sum(axis=0)).ravel()
        keep = totals >= 500
        selected = matrix[[names.index(g) for g in genes], :].toarray()[:, keep]
    return (
        np.array([coords[b] for b in barcodes])[keep],
        totals[keep],
        dict(zip(genes, np.log1p(10000 * selected / totals[keep]), strict=True)),
        len(barcodes),
    )


def ring(xy, radius):
    # Visium array_col advances two units horizontally. Odd rows are offset.
    require(radius in (1, 2))
    steps = {(0, 2), (0, -2), (1, 1), (1, -1), (-1, 1), (-1, -1)}
    offsets = (
        steps
        if radius == 1
        else {(a + c, b + d) for a, b in steps for c, d in steps} - steps - {(0, 0)}
    )
    require(len(offsets) == 6 * radius)
    index = {tuple(point): i for i, point in enumerate(xy)}
    require(len(index) == len(xy))
    pairs = [
        (i, index[(r + dr, c + dc)])
        for (r, c), i in index.items()
        for dr, dc in sorted(offsets)
        if (r + dr, c + dc) in index
    ]
    rows, cols = zip(*pairs, strict=True)
    return csr_matrix((np.ones(len(rows)), (rows, cols)), shape=(len(xy), len(xy)))


def association(x, y, z):
    # Partial rank correlation, with one result per patient.
    ranks = rankdata(np.column_stack([x, y]), axis=0)
    if z is not None:
        design = np.column_stack([np.ones(len(x)), rankdata(z, axis=0)])
        ranks -= design @ np.linalg.lstsq(design, ranks, rcond=None)[0]
    return float(np.corrcoef(ranks.T)[0, 1])


def measure(xy, total, exp):
    def mean(genes):
        return np.mean([exp[g] for g in genes], axis=0)

    epithelial = mean(EPITHELIAL)
    deficit = -mean(PRESENTATION)
    proxy = (mean(CONTRACTILE) + mean(MATRIX)) / 2
    results = {}
    n = 0
    first_ring = None
    for radius in [1, 2]:
        neighbors = ring(xy, radius)
        count = neighbors.sum(axis=1).A1
        mask = (
            (epithelial >= np.quantile(epithelial, 0.75))
            & (epithelial > 0)
            & (count >= 3 * radius)
        )
        require(mask.sum() >= 30)

        def adjacent(v, neighbors=neighbors, count=count):
            return (neighbors @ v) / np.maximum(count, 1)

        z = np.column_stack(
            [
                total,
                epithelial,
                exp["PTPRC"],
                adjacent(exp["RGS5"]),
                adjacent(exp["PECAM1"]),
                adjacent(total),
            ]
        )
        exposure = adjacent(proxy)
        results[f"ring{radius}"] = association(deficit[mask], exposure[mask], z[mask])
        if radius == 2:
            require(first_ring is not None)
            first_mask, first, first_z = first_ring
            common = mask & first_mask
            require(common.sum() >= 30)
            results["localEnrichment"] = association(
                deficit[common],
                (first - exposure)[common],
                np.column_stack([first_z, z[:, 3:]])[common],
            )
        if radius == 1:
            first_ring = mask, exposure, z
            n = int(mask.sum())
            results["unadjusted"] = association(deficit[mask], exposure[mask], None)
            results["tapOnly"] = association(
                -mean(["TAP1", "TAP2"])[mask], exposure[mask], z[mask]
            )
            results["matrixOnly"] = association(
                deficit[mask], adjacent(mean(MATRIX))[mask], z[mask]
            )
            results["contractileOnly"] = association(
                deficit[mask], adjacent(mean(CONTRACTILE))[mask], z[mask]
            )
            # Hold local abundance fixed as an additional sensitivity.
            results["sameSpotAdjusted"] = association(
                deficit[mask], exposure[mask], np.column_stack([z, proxy])[mask]
            )
    require(np.isfinite(list(results.values())).all())
    return (
        n,
        results,
        {
            "processingDeficit": float(deficit[first_mask].mean()),
            "stromalSignal": float(first[first_mask].mean()),
        },
    )


def summarize(values):
    v = np.array(values)
    require(np.isfinite(v).all() and len(v) >= 5)
    rng = np.random.default_rng(23407)
    ci = np.percentile(np.median(rng.choice(v, (10000, len(v))), axis=1), [2.5, 97.5])
    n = int(np.count_nonzero(v))
    pos = int((v > 0).sum())
    return {
        "median": rnd(np.median(v)),
        "low": rnd(ci[0]),
        "high": rnd(ci[1]),
        "positive": pos,
        "nonzero": n,
        "signP": rnd(binomtest(pos, n).pvalue) if n else 1,
    }


def exact_order(scores, case, strata, *, primary="ring1"):
    # Enumerate all NR assignments once and preserve dependence between readouts.
    x = np.column_stack(list(scores.values()))
    case = np.asarray(case, dtype=bool)
    n = len(x)
    m = int(case.sum())
    require(1 < m < n - 1 and n <= 16 and len(case) == n and np.isfinite(x).all())
    centered = 2 * rankdata(x, axis=0) - n - 1
    observed = centered[case].sum(axis=0)
    assignments = np.array(list(combinations(range(n), m)))
    null = centered[assignments].sum(axis=1)
    maximum = abs(null).max(axis=1)
    pairs = np.sign(x[case, None, :] - x[~case][None, :, :])
    require(np.allclose(pairs.sum(axis=(0, 1)), observed))
    leave = np.vstack(
        [
            (observed - pairs.sum(axis=1)) / ((m - 1) * (n - m)),
            (observed - pairs.sum(axis=0)) / (m * (n - m - 1)),
        ]
    )
    measures = {}
    for j, key in enumerate(scores):
        measures[key] = {
            "delta": rnd(observed[j] / (m * (n - m))),
            "p": rnd(np.mean(abs(null[:, j]) >= abs(observed[j]))),
            "maxP": rnd(np.mean(maximum >= abs(observed[j]))),
            "omitMin": rnd(leave[:, j].min()),
            "omitMax": rnd(leave[:, j].max()),
        }
    restricted = {}
    j = list(scores).index(primary)
    for name, labels in strata.items():
        require(len(labels) == n)
        indicators = np.array(
            [[int(v == u) for u in sorted(set(labels))] for v in labels]
        )
        valid = (
            indicators[assignments].sum(axis=1) == indicators[case].sum(axis=0)
        ).all(axis=1)
        draws = null[valid, j]
        # Center on the conditional null expectation, with exact integer arithmetic.
        distance = abs(draws * len(draws) - draws.sum())
        threshold = abs(observed[j] * len(draws) - draws.sum())
        restricted[name] = {
            "assignments": len(draws),
            "p": rnd(np.mean(distance >= threshold)) if len(set(draws)) > 1 else None,
        }
    return {"permutations": len(null), "measures": measures, "restricted": restricted}


def slide_metadata():
    with gzip.open(ROOT / "geo.csv.gz", "rt", encoding="utf-8-sig") as fp:
        rows = [r for r in csv.DictReader(fp) if r["TumorType"] == "NSCLC"]
    require(len(rows) == len({r["ID_Patient"] for r in rows}) == 16)
    require(
        all(
            r["Stage"] == "4"
            and r["ID_Sample"] == r["ID_Patient"]
            and r["PreSample_Treatment"] == "None"
            and r["Tx_Response"] in ("NR", "R")
            for r in rows
        )
    )
    require({r["ID_Sample"] for r in rows} == {f"NSCLC_P{i}" for i in range(1, 17)})
    sq = [r for r in rows if r["Diagnosis_Subtype"] == "squamous"]
    neg = [r for r in rows if r["PDL1"] != "NA" and float(r["PDL1"]) < 1]
    require(len(sq) == 3 and len(neg) == 4 and not any(r in neg for r in sq))
    require(all(r["PDL1"] != "NA" or r["PDL1_Cat"] == "NA" for r in rows))
    indexed = {r["ID_Sample"]: r for r in rows}
    ordered = [indexed[f"NSCLC_P{i}"] for i in range(1, 17)]
    outcomes = [r["Tx_Response"] == "NR" for r in ordered]

    def labels(*cols):
        return [tuple(r[c] for c in cols) for r in ordered]

    strata = {
        "histologyTPS": labels("Diagnosis_Subtype", "PDL1_Cat"),
        "site": labels("Bx_Tissue"),
        "joint": labels("Diagnosis_Subtype", "PDL1_Cat", "Bx_Tissue"),
    }
    totals = {
        "people": len(rows),
        "squamous": len(sq),
        "negative": len(neg),
        "overlap": 0,
        "nonresponse": sum(r["Tx_Response"] == "NR" for r in rows),
        "spots": 0,
        "retained": 0,
        "anchors": 0,
    }
    return outcomes, strata, totals


def tissue():
    outcomes, strata, totals = slide_metadata()
    inputs = list(files())[1:]
    samples = []
    levels = []
    for i in range(16):
        xy, depth, exp, raw = load_slide(
            ROOT / inputs[i * 2][0], ROOT / inputs[i * 2 + 1][0]
        )
        n, result, abundance = measure(xy, depth, exp)
        levels.append(abundance)
        totals["spots"] += raw
        totals["retained"] += len(xy)
        totals["anchors"] += n
        samples.append(result)
    signals = {k: [s[k] for s in samples] for k in samples[0]}
    controls = {k: [v[k] for v in levels] for k in levels[0]}
    return {
        "counts": totals,
        "nrOrder": exact_order({**signals, **controls}, outcomes, strata),
        "scores": {k: summarize(v) for k, v in signals.items()},
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    su2c.download()
    prepare()
    values = {"visium": tissue(), "su": clinical(), "suSource": su2c.SHA256}
    text = json.dumps(values, allow_nan=False, indent=2) + "\n"
    if args.check:
        require(REPORT.read_text() == text)
    else:
        REPORT.write_text(text)
    print("ATLAS 2.3 · resultados agregados verificados")


if __name__ == "__main__":
    main()
