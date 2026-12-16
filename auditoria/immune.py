"""ATLAS 2.4. Immune organization, response and follow-up in distinct series."""

import argparse
import json
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory
from xml.etree import ElementTree as ET
from zipfile import ZipFile

import numpy as np
from scipy.spatial import cKDTree
from scipy.stats import false_discovery_control, fisher_exact, rankdata

from auditoria import interaction as ix
from auditoria import molecular, resistance, spatial, su2c
from auditoria.escape import adjust, rnd
from auditoria.resistance import require

ROOT = su2c.SOURCE.parent / "immune"
SOURCES = {
    "mmc3.xlsx": "38232123cc7792ec98e2e5982d56222c1d07f3b8c46520cd8eb91b1e5aa2a7e1",
    "mmc5.xlsx": "9dcf5df6e8ae232cbbeb1457398fb8bdf7773426e303e7cba237bd4fd3397335",
}
PANELS = {
    "b": ["MS4A1", "CD79A", "CD79B"],
    "t": ["CD3D", "CD3E"],
    "chem": ["CXCL13", "CCL19", "CCL21"],
    "cyto": ["GZMA", "PRF1"],
    "ifn": ["IFNG", "CXCL9", "CXCL10", "STAT1"],
}
GENES = [gene for panel in PANELS.values() for gene in panel]


def peyraud_table(name):
    path = ROOT / name
    if not path.exists():
        ROOT.mkdir(exist_ok=True, parents=True)
        with TemporaryDirectory(dir=ROOT) as folder:
            tmp = Path(folder) / name
            subprocess.run(
                [
                    "curl",
                    "-fsSL",
                    "--max-time",
                    "120",
                    spatial.PMC + "PMC11866545.1/" + name,
                    "-o",
                    str(tmp),
                ],
                check=True,
            )
            spatial.verify(tmp, SOURCES[name])
            tmp.rename(path)
    spatial.verify(path, SOURCES[name])
    with ZipFile(path) as z:
        strings = [
            "".join(v.itertext()) for v in ET.fromstring(z.read("xl/sharedStrings.xml"))
        ]
        header, *rows, footer = su2c.read_table(z, 1, strings)
    require(footer["A"].startswith("Abbreviations"))
    index = {v: k for k, v in header.items()}
    require(len(index) == len(header) and "PFS" in index and "OS" in index)
    sq = negative = both = response = joint = 0
    for r in rows:
        is_sq = r[index["Histotype"]] == "Squamous cell carcinoma"
        neg = r[index["TPS"]] == "Negative"
        bor = r[index["RECIST response"]]
        require(bor in ("CR", "PR", "PD", "SD"))
        yes = bor in ("CR", "PR")
        require(r[index["Objective response"]] == ("R" if yes else "NR"))
        sq += is_sq
        negative += neg
        both += is_sq and neg
        response += yes
        joint += yes and is_sq and neg
    return {
        "total": len(rows),
        "response": response,
        "squamous": sq,
        "negative": negative,
        "both": both,
        "responsesBoth": joint if both >= 5 else None,
    }


def peyraud():
    first = peyraud_table("mmc3.xlsx")
    second = peyraud_table("mmc5.xlsx")
    require(first["total"] == 77 and first["response"] == 38 and second["total"] == 64)

    # Published margins from Peyraud et al., Fig. 1E and 3F. S5 has no CAF column.
    def contrast(a, n, b, m):
        return {
            "yesA": a,
            "nA": n,
            "yesB": b,
            "nB": m,
            "p": rnd(fisher_exact([[a, n - a], [b, m - b]]).pvalue),
        }

    caf = contrast(59 - 34, 59, 18 - 5, 18)
    require(caf["yesA"] + caf["yesB"] == first["response"])
    x = first["responsesBoth"]
    return {
        "s5": first,
        "s8": second,
        "mature": contrast(83, 146, 122, 363),
        "caf": caf,
        "minHigh": max(0, x - caf["yesB"]),
        "maxHigh": min(x, caf["yesA"]),
    }


def panels(expr):
    def mean(keys):
        return np.mean([expr[k] for k in keys], axis=0)

    out = {name: mean(keys) for name, keys in PANELS.items()}
    out["stroma"] = (mean(ix.MATRIX) + mean(ix.CONTRACTILE)) / 2
    return out


def neighborhood(xy, total, expr):
    signals = panels(expr)
    center = signals["b"]
    metrics = {}
    for k in (1, 2):
        graph = ix.ring(xy, k)
        count = graph.sum(axis=1).A1

        def around(x, graph=graph, count=count):
            return (graph @ x) / np.maximum(1, count)

        eligible = count >= k * 3
        stromal = around(signals["stroma"])
        high = stromal >= np.median(stromal[eligible])
        z = np.column_stack(
            [total, around(total), expr["PTPRC"], around(expr["PTPRC"]), stromal]
        )
        for name, mask in {"rich": eligible & high, "lower": eligible & ~high}.items():
            require(mask.sum() >= 30)
            for target in ["t", "chem", "cyto", "ifn"]:
                rho = ix.association(
                    center[mask], around(signals[target])[mask], z[mask]
                )
                metrics[f"{name}_{target}_{k}"] = rho
        for target in ["t", "chem", "cyto", "ifn"]:
            metrics[f"gap_{target}_{k}"] = (
                metrics[f"rich_{target}_{k}"] - metrics[f"lower_{target}_{k}"]
            )
    require(np.isfinite(list(metrics.values())).all())
    return metrics


def sign_reports(groups):
    summaries = {k: ix.summarize(v) for k, v in groups.items()}
    for item, q in zip(
        summaries.values(),
        false_discovery_control([s["signP"] for s in summaries.values()]),
        strict=True,
    ):
        item["q"] = rnd(q)
    return summaries


def visium():
    ix.prepare()
    files = list(ix.files())[1:]
    results = []
    total = 0
    for i in range(16):
        xy, depth, expr, _ = ix.load_slide(
            ix.ROOT / files[2 * i][0], ix.ROOT / files[2 * i + 1][0], extra=GENES
        )
        total += len(xy)
        results.append(neighborhood(xy, depth, expr))
    require(total == 119412)
    nr, strata, _ = ix.slide_metadata()
    clinical = ix.exact_order(
        {
            f"rich_{key}_1": [s[f"rich_{key}_1"] for s in results]
            for key in ("t", "cyto", "ifn", "chem")
        },
        np.logical_not(nr),
        strata,
        primary="rich_t_1",
    )
    return {
        "response": clinical,
        "people": len(results),
        "spots": total,
        "scores": sign_reports({k: [v[k] for v in results] for k in results[0]}),
    }


def cell_graph(xy, types, signal):
    valid = types != "Artifact"
    xy, types, signal = xy[valid], types[valid], signal[valid]
    idx = np.flatnonzero(types == "CD8 Cells")
    b = types == "B Cells"
    stromal = types == "Stroma"
    require(len(xy) > 22 and len(idx) > 0 and np.isfinite(signal).all())
    tree = cKDTree(xy)
    distances, nearest = tree.query(xy[idx], k=22)
    require(np.all(nearest[:, 0] == idx))
    stats = {}
    for k in (5, 10, 20):
        # Fractional membership at the edge handles exact distance ties.
        values = np.column_stack([b, stromal]).astype(float)
        local = values[nearest[:, 1 : k + 1]].mean(axis=1)
        for j in np.flatnonzero(distances[:, k] == distances[:, k + 1]):
            d = distances[j, k]
            candidates = np.array(tree.query_ball_point(xy[idx[j]], d + 1e-8))
            candidates = candidates[candidates != idx[j]]
            before = np.linalg.norm(xy[candidates] - xy[idx[j]], axis=1) < d - 1e-8
            local[j] = (
                values[candidates[before]].sum(axis=0)
                + (k - before.sum()) * values[candidates[~before]].mean(axis=0)
            ) / k
        # Restrict activation comparison to CD8 neighborhoods containing stroma.
        use = local[:, 1] > 0
        near = use & (local[:, 0] > 0)
        far = use & ~near
        marker = signal[idx]
        if min(near.sum(), far.sum()) >= 5:
            ranks = rankdata(marker[use])
            m, n = near.sum(), far.sum()
            stats[str(k)] = float(
                (2 * ranks[near[use]].sum() - m * (m + 1)) / (m * n) - 1
            )
    return len(idx), len(xy), stats


def uq():
    spatial.prepare(["uq.h5ad", "yale5.xlsx"])
    _, _, cases = spatial.core_series(cell_graph)
    counts = {}
    metrics = {}
    shared = [v for v in cases if len(v["res"]) == 3]
    check = {}
    for k in ["5", "10", "20"]:
        group = [v for v in cases if k in v["res"]]
        counts[k] = len(group)
        if len(group) >= 5:
            metrics[k] = [v["res"][k] for v in group]
        yes, no = (
            [v["res"][k] for v in group if v["yes"] == status]
            for status in [True, False]
        )
        check[k] = {
            "yes": len(yes),
            "no": len(no),
            "effect": resistance.contrast(yes, no),
        }
    adjust([v["effect"] for v in check.values() if v["effect"]])
    return {
        "response": check,
        "common": len(shared),
        "matched": sign_reports({k: [v["res"][k] for v in shared] for k in metrics}),
        "n": len(cases),
        "cd8": sum(v["cd8"] for v in cases),
        "counts": counts,
        "scores": sign_reports(metrics) if metrics else {},
    }


def followup_bounds(a, b, unknown):
    # For each possible number of late unknowns, assigning the lowest ranks
    # to the longer group minimizes delta. Assigning the highest maximizes it.
    ranks = rankdata(np.r_[a, b, unknown])
    known = ranks[: len(a)].sum()
    missing = np.sort(ranks[len(a) + len(b) :])
    deltas = []
    for k in range(len(missing) + 1):
        m = len(a) + k
        n = len(ranks) - m
        for subset in (missing[:k], missing[::-1][:k]):
            deltas.append((2 * (known + subset.sum()) - m * (m + 1)) / (m * n) - 1)
    return rnd(min(deltas)), rnd(max(deltas))


def endpoint(row, days):
    f = row["pfs"]
    if not f:
        return "missing"
    if f["time"] > days:
        return "long"
    return "early" if f["event"] == 1 else "censored"


def followup(group, days, tests):
    buckets = {
        key: [r for r in group if endpoint(r, days) == key]
        for key in ["long", "early", "censored", "missing"]
    }
    summary = {k: len(v) for k, v in buckets.items()}
    summary["n"] = len(group)
    summary["effects"] = {}
    if min(summary["long"], summary["early"]) < 5:
        return summary
    for key in [*PANELS, "combined"]:
        a, b, c, d = ([r["immune"][key] for r in rows] for rows in buckets.values())
        e = resistance.contrast(a, b)
        e["min"], e["max"] = followup_bounds(a, b, c + d)
        tests.append(e)
        summary["effects"][key] = e
    return summary


def su():
    rows = molecular.extract()["rows"]
    genes = set(GENES + ix.MATRIX + ix.CONTRACTILE)
    idx, tpm = resistance.read_tpm(genes)
    require(set(tpm) == genes)
    keep = [i for i, r in enumerate(rows) if "cyto" in r["scores"]]
    require(len(keep) == 136 and len(idx) == len(rows) == 393)
    pos = [idx[i] for i in keep]
    require(None not in pos and len(set(pos)) == 136)
    signals = panels({g: np.log1p(np.array(tpm[g])[pos]) for g in genes})
    ranks = rankdata(np.column_stack([signals[k] for k in PANELS]), axis=0)
    signals["combined"] = (ranks.mean(axis=1) - 0.5) / len(keep)
    for j, i in enumerate(keep):
        rows[i]["immune"] = {k: v[j] for k, v in signals.items()}
    responders = [rows[i] for i in keep if rows[i]["response"] in ("PR", "CR")]
    high = np.median(signals["stroma"])
    groups = {
        "all": responders,
        "rich": [r for r in responders if r["immune"]["stroma"] >= high],
        "lower": [r for r in responders if r["immune"]["stroma"] < high],
        "clonal": [r for r in responders if r["scores"].get("neo", -1) >= 57],
        "lusc": [r for r in responders if r["squamous"]],
        "negative": [
            r
            for r in responders
            if r["squamous"] and r["tps"] is not None and r["tps"] < 1
        ],
    }
    tests = []
    ans = {
        str(days): {key: followup(v, days, tests) for key, v in groups.items()}
        for days in [730, 365]
    }
    adjust(tests)
    return {"tests": len(tests), "results": ans}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    su2c.download()
    result = {
        "tls": peyraud(),
        "uq": uq(),
        "su": su(),
        "visium": visium(),
        "sources": {
            "peyraudS5": SOURCES["mmc3.xlsx"],
            "peyraudS8": SOURCES["mmc5.xlsx"],
            "su": su2c.SHA256,
            "uq": spatial.SOURCES["uq.h5ad"][1],
            "clinical": spatial.SOURCES["yale5.xlsx"][1],
        },
    }
    text = json.dumps(result, indent=2, allow_nan=False) + "\n"
    path = Path("spatial/immune.json")
    if args.check:
        require(path.read_text() == text)
    else:
        path.write_text(text)
    print("ATLAS 2.4 · resultados agregados verificados")


if __name__ == "__main__":
    main()
