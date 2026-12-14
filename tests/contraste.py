"""Independent reference implementations. Run from the project root."""

import json
import math
import random
import subprocess
from collections import Counter
from pathlib import Path

import openpyxl
from lifelines import KaplanMeierFitter
from scipy.stats import binomtest

source = Path(".local/41588_2023_1355_MOESM3_ESM.xlsx")
wb = openpyxl.load_workbook(source, read_only=True, data_only=True)
sheet = wb["Table_S1_Clinical_Annotations"]
clinical = [r for r in sheet.iter_rows(min_row=4, values_only=True) if r[7]]
s5 = wb["Table_S5_Mutation_Burden"]
wes = {r[0] for r in s5.iter_rows(min_row=2, values_only=True) if r[1] is not None}
wb.close()
assert len(clinical) == len({r[7] for r in clinical}) == 393
assert len(wes) == 309
app = json.loads(subprocess.check_output(["python3", "auditoria/su2c.py", "--json"]))
sq = [r for r in clinical if r[17] == "Squamous"]
assert len(sq) == len(app["rows"]) == 77
drugs = {
    "Pembrolizumab": "pembro",
    "Nivolumab": "nivo",
    "Nivolumab + Ipilimumab": "nivo-ipi",
    "Atezolizumab": "other",
    "Nivolumab + Gemcitabine": "other",
}
for r, p in zip(sq, app["rows"], strict=True):
    assert p["stage"] == ({4: "IV", None: None}.get(r[19], "I-III"))
    assert p["line"] == r[27] and p["regimen"] == drugs[r[28]]
    assert p["smoking"] == ["never", "former", "current"][r[15]]
    assert p["tmb"] == (r[8] in wes)
    assert p["tps"] == (None if r[21] is None else 100 * r[21])
    assert p["response"] == r[34] and p["dor"] is None
    assert p["pfs"] == (
        {"time": r[33], "event": bool(r[32])} if r[33] is not None else None
    )

selected = [p for p in sq if p[19] == 4]
assert len(selected) == 29 and Counter(p[34] for p in selected)["PR"] == 14
rng = random.Random(407)
cases = [
    [
        row["pfs"]
        for row in app["rows"]
        if row["pfs"] and (not iv or row["stage"] == "IV")
    ]
    for iv in [False, True]
]
for _ in range(300):
    cases.append(
        [
            {"time": rng.randint(1, 40), "event": rng.random() < 0.65}
            for _ in range(rng.randint(1, 140))
        ]
    )
node = """
import {km} from "./src/cohort.ts";
import {groups} from "./src/trial.ts";
import fs from "node:fs";
const curves=JSON.parse(fs.readFileSync(0,'utf8')).map(km);
console.log(JSON.stringify({curves,arms:Object.values(groups).flat()}));
"""
answer = json.loads(
    subprocess.check_output(
        ["node", "--input-type=module", "-e", node], input=json.dumps(cases).encode()
    )
)
comparisons = 0
for times, points in zip(cases, answer["curves"], strict=True):
    fit = KaplanMeierFitter().fit(
        [x["time"] for x in times], [x["event"] for x in times]
    )
    for point in points:
        t = point["time"]
        s = fit.survival_function_.loc[t].iloc[0]
        assert abs(point["s"] - s) < 1e-11
        assert point["risk"] == fit.event_table.loc[t, "at_risk"]
        assert point["events"] == fit.event_table.loc[t, "observed"]
        assert point["censors"] == fit.event_table.loc[t, "censored"]
        if 0 < s < 1 and not math.isclose(s, 1):
            for got, expected in zip(
                point["ci"], fit.confidence_interval_.loc[t], strict=True
            ):
                assert abs(got - expected) < 1e-10
        comparisons += 1
for arm in answer["arms"]:
    ci = binomtest(arm["cr"] + arm["pr"], arm["n"]).proportion_ci(method="exact")
    assert [round(100 * x, 1) for x in ci] == arm["ci"], (arm, ci)
print(
    f"PASS · S1 393, S5 309, {len(sq)} escamosos fila a fila · {len(cases)} curvas, {comparisons} tiempos · 8 IC exactos de respuesta"
)
