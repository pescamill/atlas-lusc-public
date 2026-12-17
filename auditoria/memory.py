"""Reanalyse paired NSCLC observations. Release only aggregate statistics."""

import argparse
import json
import subprocess
from collections import defaultdict
from pathlib import Path
from tempfile import TemporaryDirectory
from xml.etree import ElementTree as ET
from zipfile import ZipFile

import numpy as np
from scipy.stats import binomtest, fisher_exact

from auditoria import spatial, su2c
from auditoria.escape import adjust, rnd
from auditoria.immune import followup_bounds
from auditoria.resistance import contrast, require

ROOT = su2c.SOURCE.parent / "memory"
FILES = {
    "i6": (
        "13022356/41467_2026_69680_MOESM6_ESM",
        "6f04f736fd77b46da8ba9fa318352dd3100a5c6fc3ec59304880fc57e2247f81",
    ),
    "m1": (
        "10792359/ccr-23-1469_supplementary_table_s1_suppts1",
        "6d340cfddfba59cf572814904f27b6a9829fd7362ab6a16bcd43bb6845593dea",
    ),
    "m6": (
        "10792359/ccr-23-1469_supplementary_table_s6_suppts6",
        "8d26b3f1d707cfa5aa5f9131d86586acb9760e9838f67c4ffec75a562932f150",
    ),
    "m10": (
        "10792359/ccr-23-1469_supplementary_table_s10_suppts10",
        "a7518bc7279f7d29a20577f45148c030c0394ff0e361fd3cd02ac8a9c13e6af6",
    ),
    "s7": (
        "12484868/41467_2025_63696_MOESM7_ESM",
        "4cb01ea55bd25db8daa505697a88812314e04b1015167e3d458b5656d6d45328",
    ),
}


def table(key, sheet=1):
    source, digest = FILES[key]
    pmc, name = source.split("/")
    path = ROOT / (key + ".xlsx")
    if not path.exists():
        ROOT.mkdir(parents=True, exist_ok=True)
        with TemporaryDirectory(dir=ROOT) as folder:
            tmp = Path(folder) / path.name
            subprocess.run(
                [
                    "curl",
                    "-fsSL",
                    "--max-time",
                    "120",
                    spatial.PMC + f"PMC{pmc}.1/{name}.xlsx",
                    "-o",
                    str(tmp),
                ],
                check=True,
            )
            spatial.verify(tmp, digest)
            tmp.rename(path)
    spatial.verify(path, digest)
    with ZipFile(path) as z:
        strings = [
            "".join(x.itertext()) for x in ET.fromstring(z.read("xl/sharedStrings.xml"))
        ]
        return su2c.read_table(z, sheet, strings)


def unique(rows):
    index = {r["A"]: r for r in rows}
    require(len(index) == len(rows) and all(index))
    return index


def compare(rows, key, group, tests):
    a, b = ([r[key] for r in rows if r[group] == flag and key in r] for flag in (1, 0))
    effect = contrast(a, b)
    if effect:
        effect.update(a=rnd(np.median(a)), b=rnd(np.median(b)))
        if group == "pfs":
            unknown = [r[key] for r in rows if r[group] is None and key in r]
            effect["min"], effect["max"] = followup_bounds(a, b, unknown)
        tests.append(effect)
    return {
        "nA": len(a),
        "nB": len(b),
        "unresolved": len(rows) - len(a) - len(b),
        "effect": effect,
    }


def signs(changes):
    up = sum(v > 0 for v in changes)
    down = sum(v < 0 for v in changes)
    return {
        "n": len(changes),
        "up": up,
        "down": down,
        "median": rnd(np.median(changes)),
        "p": rnd(binomtest(up, up + down).pvalue) if up + down else 1.0,
    }


def phenotype(rows):
    # The spreadsheet sets total=0 in empty clusters. Sum counts within each sample.
    samples = defaultdict(dict)
    for r in rows:
        sample = samples[r["C"], r["D"].replace("nonres", "").replace("res", "")]
        require(r["A"] not in sample)
        sample[r["A"]] = int(r["F"])
    pairs = defaultdict(dict)
    for (person, visit), counts in samples.items():
        require(set(counts) == set(map(str, range(15))) and sum(counts.values()) > 0)
        pairs[person][visit] = 100 * (counts["3"] + counts["8"]) / sum(counts.values())
    require(len(pairs) == 8 and all(set(t) == {"pre", "post"} for t in pairs.values()))
    return signs([t["post"] - t["pre"] for t in pairs.values()])


def landmark(days, event):
    return 1 if days > 730 else 0 if event else None


def ito(tests):
    baseline = unique(table("i6", 15)[1:])
    paired = unique(table("i6", 16)[1:])
    require(
        len(baseline) == 70 and len(paired) == 65 and paired.keys() <= baseline.keys()
    )
    people = []
    for k, r in baseline.items():
        row = {
            "sq": r["D"] == "Sq",
            "neg": r["E"] == "under1",
            "label": int(r["F"]),
            "pfs": landmark(float(r["G"]), int(r["H"])),
            "ptr": float(r["I"]),
            "cd38": 100 * float(r["J"]),
        }
        if k in paired:
            s = paired[k]
            require(
                [s[j] for j in "BCD"] == [r[j] for j in "FGH"]
                and abs(float(r["J"]) - float(s["E"])) < 1e-6
            )
            row["change"] = float(s["F"])
        people.append(row)

    def summarize(rows):
        d = {"n": len(rows), "paired": sum("change" in r for r in rows)}
        if len(rows) >= 5:
            for group in ["label", "pfs"]:
                d[group] = {
                    key: compare(rows, key, group, tests)
                    for key in ["ptr", "cd38", "change"]
                }
        return d

    responders = [r for r in people if r["label"]]
    return {
        "responders": {
            key: compare(responders, key, "pfs", tests)
            for key in ["ptr", "cd38", "change"]
        },
        "all": summarize(people),
        "squamous": summarize([r for r in people if r["sq"]]),
        "negative": summarize([r for r in people if r["neg"]]),
        "both": summarize([r for r in people if r["sq"] and r["neg"]]),
        "memory": phenotype(table("i6", 10)[1:]),
    }


def murray(tests):
    clinical = unique(table("m1")[2:-1])
    clones = unique(table("m6")[3:-1])
    blood = defaultdict(list)
    for r in table("m10")[2:-1]:
        require(r["B"] == "PBMC")
        blood[r["A"]].append(r)
    require(
        len(clinical) == 30
        and len(clones) == 54
        and len(blood) == 54
        and len(clones.keys() & blood.keys()) == 53
    )
    rows = []
    for k, r in clinical.items():
        require(r["R"] in ("DCB", "NDB") and r["I"] in ("1", "0", "Undetectable"))
        clear = {"1": 1, "0": 0, "Undetectable": None}[r["I"]]
        require((clear == 1) == r["H"].startswith("Molecular response"))
        row = {
            "clear": clear,
            "benefit": int(r["R"] == "DCB"),
            "again": "f/b" in r["H"],
            "negative": r["Q"] == "Negative",
        }
        if k in blood:
            pre, post = sorted(blood[k], key=lambda x: float(x["E"]))
            require(float(pre["E"]) <= 0 < float(post["E"]))
            row["clonality"] = float(post["L"]) - float(pre["L"])
        if k in clones:
            c = clones[k]
            row["expanded"] = 100 * int(c["B"]) / sum(int(c[z]) for z in "BCD")
            require(abs(row["expanded"] - float(c["E"])) < 1e-6)
        rows.append(row)

    def group(status):
        subset = [r for r in rows if r["clear"] == status]
        return {"n": len(subset), "benefit": sum(r["benefit"] for r in subset)}

    responders = [r for r in clinical.values() if r["S"] in ("PR", "CR")]
    require(all(r["J"] in ("0", "1") for r in responders))
    yes, no = group(1), group(0)
    fisher = {
        "p": rnd(
            fisher_exact(
                [[g["benefit"], g["n"] - g["benefit"]] for g in (yes, no)]
            ).pvalue
        )
    }
    tests.append(fisher)
    linked = [r for r in rows if "expanded" in r and "clonality" in r]
    subset = [
        r
        for r in rows
        if r["clear"] is not None and ("expanded" in r or "clonality" in r)
    ]
    return {
        "n": len(rows),
        "negative": sum(r["negative"] for r in rows),
        "responders": {
            "n": len(responders),
            "pfsOver24": sum(float(r["K"]) > 24 for r in responders),
            "censored": sum(float(r["K"]) <= 24 and r["J"] == "0" for r in responders),
        },
        "cleared": yes,
        "persistent": no,
        "undetectable": group(None),
        "again": sum(r["again"] for r in rows),
        "fisher": fisher,
        "linked": len(linked),
        "evaluable": sum(r["clear"] is not None for r in linked),
        "tcr": {
            g: {
                key: compare(subset, key, g, tests) for key in ["expanded", "clonality"]
            }
            for g in ["clear", "benefit"]
        },
    }


def tls(rows):
    pairs = []
    for r in rows:
        if "I" not in r:
            continue
        require((r["M"] == "NA") == (r["N"] == "NA"))
        if r["M"] != "NA":
            pairs.append((float(r["M"]), float(r["N"])))
    require(len(pairs) == 8)
    return dict(
        total=sum("I" in r for r in rows),
        appeared=sum(a == 0 < b for a, b in pairs),
        lost=sum(b == 0 < a for a, b in pairs),
        **signs([b - a for a, b in pairs]),
    )


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    tests = []
    result = {
        "ito": ito(tests),
        "murray": murray(tests),
        "schmid": tls(table("s7", 3)[2:]),
        "hellmann": {
            "detected": 4,
            "progressedDetected": 4,
            "undetected": 27,
            "progressedUndetected": 2,
        },
        "sources": {k: v[1] for k, v in FILES.items()},
    }
    tests.extend([result["ito"]["memory"], result["schmid"]])
    adjust(tests)
    result["tests"] = len(tests)
    text = json.dumps(result, indent=2, allow_nan=False) + "\n"
    path = Path("spatial/memory.json")
    if args.check:
        require(path.read_text() == text)
    else:
        path.write_text(text)
    print("ATLAS 2.5 · resultados agregados verificados")


if __name__ == "__main__":
    main()
