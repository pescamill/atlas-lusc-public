"""Independent checks of file linkage and joint effect sizes (run from repo root)."""

import csv
import gzip
import json
import re
from pathlib import Path

import numpy as np
import openpyxl
from scipy.stats import rankdata, spearmanr

base = Path(".local/joint")
reference = json.loads(Path("molecular/joint.json").read_text())
studies = {s["source"]: s for s in reference["studies"]}


def table(name, n=0, skip=1):
    wb = openpyxl.load_workbook(base / name, read_only=True, data_only=True)
    rows = list(wb.worksheets[n].iter_rows(min_row=1 + skip, values_only=True))
    wb.close()
    return rows


def validate(ref, pop):
    pairs = [
        (float(a), float(b), bor)
        for a, b, bor in pop
        if a is not None and b is not None
    ]
    assert (ref["both"], ref["total"]) == (len(pairs), len(pop))
    if len(pairs) >= 10:
        assert np.isclose(
            ref["rho"], spearmanr(*zip(*[p[:2] for p in pairs], strict=True)).statistic
        )
    known = [p for p in pairs if p[2] in ("CR", "PR", "SD", "PD")]
    assert len(known) == ref["known"]
    pos = np.array([p[2] in ("CR", "PR") for p in known], dtype=bool)
    if min(pos.sum(), (~pos).sum()) < 5:
        assert ref["estimate"] is None
        return
    x, y = rankdata(np.array([p[:2] for p in known]), axis=0).T

    def delta(values):
        return np.sign(values[pos, None] - values[~pos]).mean()

    a, b, c, d = map(delta, (x, y, np.minimum(x, y), x + y))
    assert np.allclose(
        [a, b, c, d, c - a, c - b], [r["value"] for r in ref["estimate"]["values"]]
    )
    assert ref["estimate"]["m"] == pos.sum()


def verify(source, records):
    for scope, pop in [("all", records), ("sq", [r for r in records if r[0]])]:
        validate(studies[source][scope], [r[1:] for r in pop])


with gzip.open(base / "counts.gz", "rt") as f:
    reader = csv.reader(f, delimiter="\t")
    ids = [int(re.findall("[0-9]+", col)[0]) for col in next(reader)[1:]]
    counts = {
        line[0]: list(map(int, line[1:]))
        for line in reader
        if line[0].startswith("ENSG")
    }
lib = np.sum(list(counts.values()), axis=0)
scores = dict(
    zip(
        ids,
        np.sqrt(np.multiply(counts["ENSG00000145649"], counts["ENSG00000180644"]))
        * 1e6
        / lib,
        strict=True,
    )
)
assert len(scores) == 61
dna = {r[0]: r[2] for r in table("m2.xlsx") if r[0]}
moscow = [r for r in table("m1.xlsx") if r[0]]
obs = [
    (
        r[10] == "Squamous cell carcinoma",
        dna.get(r[0]),
        scores[int(r[0].split("_")[-1])],
        r[1],
    )
    for r in moscow
]
verify("moscow", obs)
validate(
    studies["moscow"]["negative"],
    [p[1:] for p, r in zip(obs, moscow, strict=True) if p[0] and r[11] == "negative"],
)
validate(
    studies["moscow"]["flagged"],
    [
        (p[1], p[2], p[3] if str(r[2]) == "1" else None)
        for p, r in zip(obs, moscow, strict=True)
        if p[0]
    ],
)

baseline = table("check3.xlsx", 1, 0)
values = next(r for r in baseline if r[0] == "Cytotoxic cells")
immune = {
    key[:-4]: v
    for key, v in zip(baseline[0], values, strict=True)
    if key and key.endswith("_pre")
}
dna = {r[0]: int(r[9]) + int(r[13]) for r in table("check4.xlsx", 2) if r[0]}
cm = {
    r[2]: (r[10] == "SQ", dna.get(r[2]), immune.get(r[2]), r[35])
    for r in table("check4.xlsx", 3)
    if r[2]
}
verify("cm", list(cm.values()))

wb = openpyxl.load_workbook(
    base.parent / "41588_2023_1355_MOESM3_ESM.xlsx", read_only=True, data_only=True
)
dna = {r[0]: r[5] for r in wb.worksheets[5].iter_rows(min_row=2, values_only=True)}
immune = {r[0]: r[2] for r in wb.worksheets[18].iter_rows(min_row=2, values_only=True)}
verify(
    "su",
    [
        (
            r[17] == "Squamous",
            dna.get(r[8]),
            immune.get(r[10]) if r[11] == "Keep" else None,
            r[34],
        )
        for r in wb.worksheets[1].iter_rows(min_row=4, values_only=True)
        if r[7]
    ],
)
wb.close()
print("OK · Enlaces, correlaciones, rangos y deltas conjuntos en las tres series.")
