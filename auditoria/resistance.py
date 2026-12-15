"""ATLAS 2.1. Reconstruct aggregate figure counts and test a cross-study RNA hypothesis."""

import argparse
import json
import subprocess
from collections import Counter
from math import isfinite
from pathlib import Path
from tempfile import TemporaryDirectory
from xml.etree import ElementTree as ET
from zipfile import ZipFile

import numpy as np
from pypdf import PdfReader
from scipy.stats import false_discovery_control, permutation_test, rankdata

from auditoria import molecular, spatial, su2c

ROOT = su2c.SOURCE.parent / "resistance"
PDF = ROOT / "kn.pdf"
KNSHA = "78f44f859179fc7bfd3a60558903c78c90b5c3686a3b074ebd5eb31822ac60ab"
BIPSHA = spatial.SOURCES["bip.xlsx"][1]


def require(condition):
    if not condition:
        raise ValueError("Revisar fuente, escala, enlace o recuento de control.")


def prepare():
    for path, url, digest in [
        (PDF, spatial.PMC + "PMC9923193.1/mmc1.pdf", KNSHA),
        (spatial.DIR / "bip.xlsx", *spatial.SOURCES["bip.xlsx"]),
        (su2c.SOURCE, su2c.URL, su2c.SHA256),
    ]:
        if not path.exists():
            path.parent.mkdir(parents=True, exist_ok=True)
            with TemporaryDirectory(dir=path.parent) as tmp:
                item = Path(tmp) / path.name
                subprocess.run(
                    ["curl", "-fsSL", "--max-time", "480", url, "-o", str(item)],
                    check=True,
                )
                spatial.verify(item, digest)
                item.rename(path)
        spatial.verify(path, digest)


def keynote():
    # Supplement fig. 2B. Use vector paths, including superimposed symbols.
    # The hash locks the artwork and coordinate conventions to this edition.
    ops = PdfReader(PDF).pages[8].get_contents().operations
    axes = [i for i, (a, op) in enumerate(ops) if op == b"l" and a == [0, 1950]]
    require(len(axes) >= 4)
    starts = axes[-4::2]
    arms = []
    for j, start in enumerate(starts):
        end = starts[1] if j == 0 else len(ops)
        x1, top = ops[start - 2][0][-2:]
        x50 = ops[start + 13][0][-2]
        y175 = ops[start + 28][0][-1]
        require(ops[start + 30][0] == [2100, 0] and round(x50 - x1) == 895)
        tally = Counter()
        legends = 0
        for i in range(start, end):
            args, op = ops[i]
            if op == b"f*":
                # Circle, shifted from drawing anchor on right edge, fill only.
                trans, cmd = ops[i - 6]
                require(
                    cmd == b"cm"
                    and ops[i - 1][1] == b"c"
                    and ops[i - 8][0] == [0, 0, 0.753]
                )
                x, y = trans[-2:]
                x -= 18
                response = True
            elif op == b"re" and args[2:] == [36, 36]:
                require(ops[i + 1][1] == b"S" and ops[i - 4][0] == [1, 0, 0])
                x, y = args[:2]
                x += 18
                y += 18
                response = False
            else:
                continue
            if y < top:
                legends += 1
                continue
            rel = round(x - x1)
            require(-18 <= rel <= 1808 and top <= y <= top + 1950)
            # First dashed rule is 1%, not 0. Integer drawing coordinates.
            require(rel >= 0 or rel == -18)
            tally[rel < 0, round(y - y175) <= 0, response] += 1
        require(legends == 1 + j)  # First blue legend precedes the axes.

        def counts(neg, high, tally=tally):
            all_n = sum(
                v for (n, h, r), v in tally.items() if h == high and (not neg or n)
            )
            yes = sum(
                v
                for (n, h, r), v in tally.items()
                if h == high and r and (not neg or n)
            )
            return {"n": all_n, "response": yes}

        arm = {
            label: [counts(neg, high) for high in (True, False)]
            for label, neg in (("plotted", False), ("negative", True))
        }
        # ORR rounded to one decimal in fig. 3B, with one unplotted low-TMB control.
        for pair, denom, rate in zip(
            arm["plotted"],
            [[73, 70], [89, 80]][j],
            [[58.9, 64.3], [44.9, 38.8]][j],
            strict=True,
        ):
            require(round(100 * pair["response"] / denom, 1) == rate)
            require(pair["n"] == denom - int(j == 1 and denom == 80))
        arms.append(arm)
    require(sum(t["n"] for a in arms for t in a["negative"]) == 111)
    return arms


def tissue():
    rows = spatial.table("bip.xlsx", 3)
    mapped = {r["A"].strip(): r for r in rows if r.get("A", "").strip()}
    result = []
    for group, keys in zip(spatial.marginals(), ["BCD", "EFG"], strict=True):
        arm = []
        for r, key in zip(group, keys, strict=True):
            val = {
                code: int(mapped[code][key].strip().split()[0])
                for code in ["PD", "SD", "OR"]
            }
            require(sum(val.values()) == r["n"])
            arm.append(val)
        result.append(arm)
    return result


def read_tpm(symbols):
    # Stream S13, only retain requested symbols. Reject duplicates rather than guessing.
    with ZipFile(su2c.SOURCE) as z:
        strings = [
            "".join(s.itertext()) for s in ET.fromstring(z.read("xl/sharedStrings.xml"))
        ]
        header, *clinical = su2c.read_table(z, 2, strings)[2:]
        rna = next(k for k, v in header.items() if v == molecular.RNA)
        values = {}
        seen = Counter()
        with z.open("xl/worksheets/sheet14.xml") as f:
            for _, row in ET.iterparse(f):
                if not row.tag.endswith("}row"):
                    continue
                num = int(row.get("r"))
                if num == 3:
                    ids = [strings[int(c.findtext("{*}v"))] for c in row[2:]]
                    require(len(ids) == len(set(ids)) == 152)
                elif num > 3 and len(row) >= 2 and row[1].get("t") == "s":
                    name = strings[int(row[1].findtext("{*}v"))]
                    if name in symbols:
                        seen[name] += 1
                        v = [float(c.findtext("{*}v")) for c in row[2:]]
                        require(
                            len(v) == 152 and all(isfinite(x) and x >= 0 for x in v)
                        )
                        values[name] = v
                row.clear()
    require(num == 57526 and set(ids) == {r[rna] for r in clinical if rna in r})
    return [ids.index(r[rna]) if rna in r else None for r in clinical], {
        k: v for k, v in values.items() if seen[k] == 1
    }


def contrast(a, b):
    if min(len(a), len(b)) < 5:
        return None
    a = np.asarray(a)
    b = np.asarray(b)

    def effect(x, y):
        return np.sign(x[..., :, None] - y[..., None, :]).mean(axis=(-2, -1))

    rng = np.random.default_rng(21407)
    boot = effect(rng.choice(a, (5000, len(a))), rng.choice(b, (5000, len(b))))
    ranks = rankdata(np.r_[a, b])

    def statistic(x, y, axis):
        return x.mean(axis=axis) - y.mean(axis=axis)

    p = permutation_test(
        (ranks[: len(a)], ranks[len(a) :]),
        statistic,
        alternative="two-sided",
        n_resamples=19999,
        batch=500,
        rng=rng,
    ).pvalue
    return {
        k: round(float(v), 6)
        for k, v in zip(
            ["delta", "low", "high", "p"],
            [effect(a, b), *np.percentile(boot, [2.5, 97.5]), p],
            strict=True,
        )
    }


def scoring_inputs(*, mechanisms=False):
    # External gene selection by adjusted p, independent of SU2C response.
    hdr, *genes = spatial.table("bip.xlsx", 5)
    require(hdr["C"] == "log2FoldChange" and hdr["G"] == "padj")
    ordered = sorted(genes, key=lambda g: (float(g["G"]), g["A"]))
    indices, tpm = read_tpm({g["A"] for g in ordered} | {"CD8A"})
    rows = molecular.extract(mechanisms=mechanisms)["rows"]
    keep = [i for i, row in enumerate(rows) if "cyto" in row["scores"]]
    require(len(rows) == len(indices) == 393 and len(keep) == 136)
    pos = [indices[i] for i in keep]
    require(None not in pos and len(set(pos)) == 136)

    def ranked(g):
        return (rankdata(np.array(tpm[g])[pos]) - 0.5) / len(pos)

    def select(sign):
        names = [
            g["A"]
            for g in ordered
            if g["A"] in tpm and sign * float(g["C"]) > 0 and float(g["G"]) < 0.05
        ][:20]
        require(len(set(names)) == 20)
        return names

    excluded, infiltrated = select(-1), select(1)
    require(not set(excluded) & set(infiltrated))
    ex = np.mean([ranked(g) for g in excluded], axis=0)
    inf = np.mean([ranked(g) for g in infiltrated], axis=0)
    cd8 = ranked("CD8A")
    for j, i in enumerate(keep):
        rows[i].update(proxy=ex[j] - inf[j], ex=ex[j], inf=inf[j], cd8=cd8[j])
    if mechanisms:
        # Remove shared genes for the sensitivity analysis using MHC-I and TGF-B.
        overlap = {
            "B2M",
            "HLA-A",
            "HLA-B",
            "HLA-C",
            "TAP1",
            "TAP2",
            "TGFB1",
            "TGFBR2",
            "ACTA2",
            "COL4A2",
            "TAGLN",
        }
        require(set(excluded + infiltrated) & overlap == {"TAP1"})
        pruned = ex - np.mean(
            [ranked(g) for g in infiltrated if g not in overlap], axis=0
        )
        for j, i in enumerate(keep):
            rows[i]["pruned"] = pruned[j]
    return rows, excluded, infiltrated


def molecular_test():
    rows, excluded, infiltrated = scoring_inputs()
    neo = [r["scores"]["neo"] for r in rows if "neo" in r["scores"]]
    require(len(neo) == 309)
    mid, upper = np.quantile(neo, [0.5, 0.75])
    paired = [r for r in rows if "proxy" in r and "neo" in r["scores"]]
    require(len(paired) == 66)
    results = []
    strata = []
    high = [r for r in paired if r["scores"]["neo"] >= mid]

    def test(label, group, feature="proxy", endpoint="pd"):
        known = [r for r in group if r["response"] in ["CR", "PR", "SD", "PD"]]

        def positive(r):
            return r["response"] == "PD" or (
                endpoint == "nonresponse" and r["response"] == "SD"
            )

        a = [r[feature] for r in known if positive(r)]
        b = [r[feature] for r in known if not positive(r)]
        if label in ("high", "low"):
            strata.append((np.asarray(a), np.asarray(b)))
        effect = contrast(a, b)
        results.append(
            {
                "label": label,
                "n": len(known),
                "cases": len(a) if effect else None,
                "result": effect,
            }
        )

    test("high", high)
    test("low", [r for r in paired if r["scores"]["neo"] < mid])
    test("upper", [r for r in high if r["scores"]["neo"] >= upper])
    test("cd8", [r for r in high if r["cd8"] >= 0.5])
    test("ex", high, "ex")
    test("inf", high, "inf")
    test("nonresponse", high, endpoint="nonresponse")
    test("lusc", [r for r in high if r["squamous"]])
    test("negative", [r for r in high if r["tps"] is not None and r["tps"] < 1])
    test(
        "target",
        [
            r
            for r in high
            if r["squamous"]
            and r["tps"] is not None
            and r["tps"] < 1
            and r["iv"]
            and r["first"]
            and r["triplet"]
        ],
    )
    effects = [r["result"] for r in results if r["result"]]
    for r, q in zip(
        effects, false_discovery_control([r["p"] for r in effects]), strict=True
    ):
        r["q"] = round(float(q), 6)
    rng = np.random.default_rng(211407)

    def bootstrap(a, b):
        require(min(len(a), len(b)) >= 5)
        x = rng.choice(a, (5000, len(a)))
        y = rng.choice(b, (5000, len(b)))
        return np.sign(x[:, :, None] - y[:, None, :]).mean(axis=(1, 2))

    gap = bootstrap(*strata[0]) - bootstrap(*strata[1])
    difference = {
        "delta": round(
            results[0]["result"]["delta"] - results[1]["result"]["delta"], 6
        ),
        "low": round(float(np.percentile(gap, 2.5)), 6),
        "high": round(float(np.percentile(gap, 97.5)), 6),
    }
    return {
        "difference": difference,
        "mid": float(mid),
        "upper": float(upper),
        "paired": len(paired),
        "excluded": excluded,
        "infiltrated": infiltrated,
        "tests": results,
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    prepare()
    results = {
        "keynote": keynote(),
        "tissue": tissue(),
        "rna": molecular_test(),
        "digests": [KNSHA, BIPSHA, su2c.SHA256],
    }
    encoded = json.dumps(results, indent=2, allow_nan=False) + "\n"
    path = Path("spatial/resistance.json")
    if args.check:
        require(path.read_text() == encoded)
    else:
        path.write_text(encoded)
    print("ATLAS 2.1 · KEYNOTE-407, BIP y SU2C-MARK verificados")


if __name__ == "__main__":
    main()
