"""Check the published joins, medians, rank effects and follow-up independently."""

import json
from math import isclose
from pathlib import Path
from statistics import median

import openpyxl
from scipy.stats import false_discovery_control, mannwhitneyu

ref = json.loads(Path("molecular/summary.json").read_text())
wb = openpyxl.load_workbook(
    ".local/41588_2023_1355_MOESM3_ESM.xlsx", read_only=True, data_only=True
)
clinical = [r for r in wb.worksheets[1].iter_rows(min_row=4, values_only=True) if r[7]]
dna, immune, curated = [
    {r[0]: r for r in wb.worksheets[k].iter_rows(min_row=2, values_only=True) if r[0]}
    for k in (5, 18, 20)
]
wb.close()
assert len(dna) == 309 and len(immune) == len(curated) == 152
assert len(clinical) == 393


def measure(r, key):
    if key in ("tmb", "clonal", "neo"):
        return (
            dna[r[8]][{"tmb": 1, "clonal": 2, "neo": 5}[key]] if r[8] in dna else None
        )
    if r[11] != "Keep":
        return None
    if key == "cyto":
        return immune[r[10]][2]
    return curated[r[10]][{"ifng": 4, "inflamed": 5}[key]]


squamous = [r for r in clinical if r[17] == "Squamous"]
negative = [r for r in clinical if r[21] is not None and r[21] < 0.01]
populations = {
    "lusc": squamous,
    "stageIV": [r for r in squamous if str(r[19]) == "4"],
    "negative": [r for r in negative if r in squamous],
    "negativeIV": [r for r in negative if r in squamous and str(r[19]) == "4"],
    "nsclc": negative,
    "rest": [r for r in negative if r not in squamous],
    "adeno": [r for r in negative if r[17] == "Adeno"],
}


def responder(r):
    return r[34] in ("CR", "PR")


tests = []
for c in ref["contrasts"]:
    if c["group"] == "exact":
        assert c["total"] == 0
        continue
    pop = populations[c["group"]]
    assert len(pop) == c["total"]
    if c["endpoint"] == "responders":
        pop = list(filter(responder, pop))
    assert len(pop) == c["eligible"]
    if c["endpoint"] == "bor":
        pos = list(filter(responder, pop))
        neg = [r for r in pop if r[34] in ("SD", "PD")]
    else:
        pos = [r for r in pop if r[33] is not None and r[33] > 730]
        neg = [r for r in pop if r[32] == 1 and r[33] <= 730]
        assert sum(r[32] == 0 and r[33] <= 730 for r in pop) == c["censored"]
    assert len(pos) + len(neg) == c["classified"]
    for t in c["tests"]:

        def values(group, marker=t["marker"]):
            return [v for r in group if (v := measure(r, marker)) is not None]

        a, b = values(pos), values(neg)
        assert t["measured"] == len(values(pop)) and t["paired"] == len(a) + len(b)
        result = t["result"]
        if min(len(a), len(b)) < 5:
            assert result is None
            continue
        assert [result["m"], result["n"]] == [len(a), len(b)]
        assert isclose(median(a), result["a"]) and isclose(median(b), result["b"])
        assert isclose(
            2 * mannwhitneyu(a, b).statistic / (len(a) * len(b)) - 1,
            result["delta"],
            abs_tol=1e-12,
        )
        tests.append(result)
assert len(tests) == ref["comparisons"] == 18
assert all(
    isclose(v, t["q"])
    for v, t in zip(
        false_discovery_control([t["p"] for t in tests]), tests, strict=True
    )
)
for f in ref["follow"]:
    cases = [r for r in squamous if responder(r) and r[33] is not None and r[8] in dna]
    assert len(cases) == f["n"] and sum(r[32] for r in cases) == f["events"]
    pairs = [
        (measure(r, f["marker"]), measure(s, f["marker"]))
        for r in cases
        for s in cases
        if r[32] and r[33] < s[33]
    ]
    assert len(pairs) == f["pairs"]
    assert isclose(sum((a < b) + 0.5 * (a == b) for a, b in pairs) / len(pairs), f["c"])
print("OK · openpyxl / SciPy · 18 efectos, ajuste BH, coberturas y 3 concordancias")
