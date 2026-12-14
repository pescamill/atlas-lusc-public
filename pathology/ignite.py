# SPDX-License-Identifier: MIT
"""Audit the released labels, never infer TPS or response from the detection tasks."""

import ast
import csv
import io
import json
import subprocess
import sys
from collections import defaultdict
from hashlib import md5
from pathlib import Path
from zipfile import ZipFile

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
DATA = HERE.parent / ".local/pathology"
BASE = "https://zenodo.org/records/17735903/files/"
HASHES = {
    "annotations.zip": "6997755c000eadcd8f0a435223b66300",
    "inference.zip": "188f00b32fca4ddea72608646489c749",
    "he_label_map.json": "a3dad19173c194cd6be569515a97078c",
    "data_overview.csv": "9e89b88ab155de558657c7e51691b61e",
}


def prepare():
    DATA.mkdir(parents=True, exist_ok=True)
    for file, digest in HASHES.items():
        path = DATA / file
        if "--download" in sys.argv and not path.exists():
            subprocess.run(
                [
                    "curl",
                    "--proto",
                    "=https",
                    "--retry",
                    "3",
                    "-fsSL",
                    "--max-time",
                    "300",
                    BASE + file + "?download=1",
                    "-o",
                    str(path),
                ],
                check=True,
            )
        if md5(path.read_bytes()).hexdigest() != digest:
            raise ValueError("Check Zenodo file checksum: " + file)


def mask(archive, key):
    with Image.open(io.BytesIO(archive.read(key))) as im:
        if im.mode != "L" or im.getextrema()[1] > 16:
            raise ValueError("Unexpected tissue labels")
        return np.asarray(im)


def atlas(labels):
    h, w = labels.shape
    out = subprocess.run(
        ["node", str(HERE / "measure.mjs"), str(w), str(h), "0.5"],
        input=labels.tobytes(),
        stdout=subprocess.PIPE,
        check=True,
    )
    return json.loads(out.stdout)


def summary(values):
    return {
        "n": len(values),
        "quartiles": np.round(np.percentile(values, [25, 50, 75]), 3).tolist()
        if values
        else [],
    }


def main():
    prepare()
    legend = json.loads((DATA / "he_label_map.json").read_text())
    assert [
        legend[k]
        for k in ["Tumor epithelium", "Stroma", "Inflammation", "Necrotic tissue"]
    ] == [2, 4, 5, 8]
    with (DATA / "data_overview.csv").open() as file:
        metadata = list(csv.DictReader(file))
    he = [r for r in metadata if r["task"] == "he_tissue_segmentation"]
    study = [r for r in he if r["histological_subtype"] == "squamous_cell_carcinoma"]
    assert len(study) == len({r["name"] for r in study}) == 152
    people = {r["patient_id"] for r in study}
    result = {
        "record": 17735903,
        "regions": len(he),
        "squamous": len(study),
        "cases": len(people),
        "pdl1Overlap": len(
            people
            & {r["patient_id"] for r in metadata if r["task"] == "pdl1_detection"}
        ),
        "fields": list(metadata[0]),
    }
    patient = defaultdict(lambda: defaultdict(int))
    dice = defaultdict(lambda: defaultdict(lambda: np.zeros(3, dtype=np.int64)))
    regions = defaultdict(list)
    paired = defaultdict(lambda: np.zeros((2, 2), dtype=np.int64))
    test = 0
    with (
        ZipFile(DATA / "annotations.zip") as gold,
        ZipFile(DATA / "inference.zip") as model,
    ):
        for r in study:
            k = "he/" + r["name"]
            pid = r["patient_id"]
            m = mask(gold, "annotations/" + k + ".png")
            assert m.shape == ast.literal_eval(r["shape"])
            assert abs(m.size * 0.25 / 1e6 - float(r["area_mm2"])) < 1e-8
            features = atlas(m)
            counts = features["counts"]
            assert counts["tissue"] == int((m >= 2).sum())
            for key, val in counts.items():
                patient[pid][key] += val
            for band in features["bands"]:
                radius = str(band["radius"])
                for key in ["near", "den"]:
                    patient[pid][key + radius] += band[key]
                if radius == "50" and band["den"]:
                    regions[pid].append(band["value"] * 100)
            if r["split"] != "test":
                continue
            test += 1
            # Predictions are in the with-context coordinate system. Ignore label 0.
            ref = mask(gold, "annotations/" + k + "_with_context.png")
            pred = mask(model, "inference/" + k + "_with_context.png")
            assert pred.shape == ref.shape
            for arm, labels in enumerate([ref, np.where(ref == 0, 0, pred)]):
                band = atlas(labels)["bands"][1]
                assert band["radius"] == 50
                paired[pid][arm] += [band["near"], band["den"]]
            for label in (2, 4, 5, 8):
                truth = ref == label
                call = (pred == label) & (ref != 0)
                dice[label][pid] += [truth.sum(), call.sum(), (truth & call).sum()]
    result["pairedError50"] = summary(
        [100 * abs(a / b - x / y) for ((a, b), (x, y)) in paired.values() if b and y]
    )
    result["tumorCases"] = sum(v["tumor"] > 0 for v in patient.values())
    result["testRegions"] = test
    result["testCases"] = len(dice[2])
    result["dice"] = {}
    for label, group in dice.items():
        a, b, c = np.sum(list(group.values()), axis=0)
        result["dice"][label] = {
            "pooled": round(float(2 * c / (a + b)), 4),
            "byCase": summary(
                [2 * z / (x + y) for x, y, z in group.values() if x + y > 0]
            ),
        }
    result["bands"] = {
        r: summary(
            [
                100 * v["near" + r] / v["den" + r]
                for v in patient.values()
                if v["den" + r]
            ]
        )
        for r in ["25", "50", "100"]
    }
    result["roiSpread"] = summary(
        [max(vals) - min(vals) for vals in regions.values() if len(vals) >= 2]
    )
    result["evaluableRegions"] = sum(map(len, regions.values()))
    result["tumorPercent"] = summary(
        [100 * v["tumor"] / v["tissue"] for v in patient.values() if v["tissue"]]
    )
    result["inflammationPercent"] = summary(
        [100 * v["inflammation"] / v["tissue"] for v in patient.values() if v["tissue"]]
    )
    print(json.dumps(result, indent=2, allow_nan=False))


if __name__ == "__main__":
    main()
