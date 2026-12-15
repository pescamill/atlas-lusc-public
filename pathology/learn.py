# SPDX-License-Identifier: MIT
"""Train separate tissue and cell models. Run from project root. No private inputs."""

import hashlib
import io
import json
import subprocess
from pathlib import Path
from zipfile import ZipFile

import numpy as np
import pyarrow.parquet as pq
from fields import subjects
from ignite import DATA, mask, prepare
from PIL import Image, ImageFilter
from scipy.ndimage import center_of_mass
from sklearn.ensemble import ExtraTreesClassifier
from tiles import selection

CELLS = Path(".local/cells")
DIGEST = {
    "test": "196566e3bf4ddc06d880e244864c27f1b60b3db91a421b0daa0465ff81bf382f",
    "train": "c0d7c0c99600e960a38ed92e67cfa93a80eafb68186d8b958d90a8452dc9cbda",
}
STATES = ("digital", "jpeg", "blur")
HERE = Path("pathology")


def cell_data(split):
    file = CELLS / (split + ".parquet")
    if hashlib.sha256(file.read_bytes()).hexdigest() != DIGEST[split]:
        raise ValueError("MoNuSAC checksum")
    return [r for r in pq.ParquetFile(file).read().to_pylist() if r["tissue"] == 2]


def cell_image(row):
    def read(key):
        return Image.open(io.BytesIO(row[key]["bytes"]))

    rgb = read("image").convert("RGB")
    w, h = rgb.size
    img = rgb.resize((w // 2, h // 2), Image.Resampling.BOX)
    ids = np.asarray(read("inst_map"))
    types = np.asarray(read("type_map"))
    keys, idx = np.unique(ids, return_index=True)
    scored = (keys > 0) & (types.flat[idx] >= 1) & (types.flat[idx] <= 4)
    classes = np.where(types.flat[idx[scored]] == 2, 2, 1)
    centers = np.asarray(center_of_mass(np.ones_like(ids), ids, keys[scored])).reshape(
        -1, 2
    )[:, ::-1]
    centers = (centers + 0.5) * [img.width / w, img.height / h] - 0.5
    ignore = (
        np.asarray(read("type_map").resize(img.size, Image.Resampling.NEAREST)) == 5
    )
    return img, (centers, classes, ignore)


def tissue_image(z, name, split):
    folder = "training" if split == "train" else "tiles"
    img = Image.open(DATA / folder / (name + ".png")).convert("RGB")
    labels = mask(z, "annotations/he/" + name + ".png")
    assert labels.shape == (img.height, img.width)
    return img, labels


def degrade(img, state):
    if state == "digital":
        return img
    a = img
    if state == "blur":
        a = img.resize(
            (round(img.width / 3), round(img.height / 3)), Image.Resampling.BOX
        )
        a = a.filter(ImageFilter.GaussianBlur(0.8))
    buf = io.BytesIO()
    a.save(buf, format="JPEG", quality=45)
    return Image.open(buf).resize(img.size, Image.Resampling.BILINEAR)


def extract(img, task):
    raw = subprocess.check_output(
        ["node", "pathology/extract.mjs", task, str(img.width), str(img.height)],
        input=img.convert("RGBA").tobytes(),
    )
    rows = json.loads(raw)
    points = np.array([[r["x"], r["y"]] for r in rows], dtype=int).reshape(-1, 2)
    values = np.array([r["values"] for r in rows]).reshape(
        len(rows), 51 if task == "cells" else 60
    )
    return points, values


def pairs(points, centers):
    edges = []
    for i, p in enumerate(points):
        d2 = np.sum((centers - p) ** 2, axis=1)
        edges.extend((d2[j], i, j) for j in np.flatnonzero(d2 <= 36))
    found = set()
    used = set()
    for _, i, j in sorted(edges):
        if i not in found and j not in used:
            found.add(i)
            used.add(j)
            yield i, j


def cell_labels(points, truth):
    centers, classes, _ = truth
    labels = np.zeros(len(points), int)
    for i, j in pairs(points, centers):
        labels[i] = classes[j]
    return labels


def tissue_labels(points, truth):
    mapping = np.zeros(17, dtype=int)
    mapping[[2, 4, 5]] = [1, 2, 3]
    result = []
    for x, y in points:
        patch = truth[y : y + 96, x : x + 96]
        known = patch[patch != 0]
        if known.size < 0.8 * patch.size:
            result.append(-1)
            continue
        counts = np.bincount(mapping[known], minlength=4)
        result.append(int(np.argmax(counts)) if counts.max() >= 0.6 * known.size else 0)
    return np.array(result)


def dataset(task, split, records):
    with ZipFile(DATA / "annotations.zip") as z:
        for index, row in enumerate(records):
            img, truth = (
                cell_image(row) if task == "cells" else tissue_image(z, row, split)
            )
            for state in STATES:
                pts, values = extract(degrade(img, state), task)
                if task == "cells":
                    take = ~truth[2][pts[:, 1], pts[:, 0]]
                    pts, values = pts[take], values[take]
                    labels = cell_labels(pts, truth)
                else:
                    labels = tissue_labels(pts, truth)
                    take = labels >= 0
                    pts, values, labels = pts[take], values[take], labels[take]
                yield state, pts, values, labels, truth
            if index % 10 == 0:
                print(task, split, index + 1, flush=True)


def compact(model):
    def tree(t):
        nodes = []
        for i, f in enumerate(t.feature):
            if f < 0:
                nodes.append(
                    [-1, *np.round(t.value[i, 0] / t.value[i, 0].sum(), 5).tolist()]
                )
            else:
                nodes.append(
                    [int(f), round(float(t.threshold[i]), 6), int(t.children_right[i])]
                )
                assert t.children_left[i] == i + 1
        return nodes

    return [tree(a.tree_) for a in model.estimators_]


def classify(trees, values, n):
    scores = np.zeros((len(values), n))
    for t in trees:
        for k, v in enumerate(values):
            i = 0
            while t[i][0] >= 0:
                f, cut, right = t[i]
                i = i + 1 if v[f] <= cut else right
            scores[k] += t[i][1:]
    return np.argmax(scores, axis=1)


def run(task, train, test):
    batch = [(v, y) for _, _, v, y, _ in dataset(task, "train", train)]
    X, Y = map(np.concatenate, zip(*batch))
    print(task, X.shape, np.bincount(Y), flush=True)
    forest = ExtraTreesClassifier(
        n_estimators=24,
        max_depth=9,
        min_samples_leaf=5,
        max_features=0.5,
        random_state=17,
        class_weight="balanced" if task == "tissue" else None,
    )
    forest.fit(X, Y)
    trees = compact(forest)
    groups = (
        ["nuclei", "lymphocytes"]
        if task == "cells"
        else ["tumor", "stroma", "inflammation"]
    )
    result = {s: {k: np.zeros(3, int) for k in groups} for s in STATES}
    for state, pts, v, labels, truth in dataset(task, "test", test):
        pred = classify(trees, v, len(groups) + 1)
        for k, name in enumerate(groups, 1):
            if task == "cells":
                centers, classes, _ = truth
                pos = pts[pred > 0 if k == 1 else pred == 2]
                ref = centers[classes > 0 if k == 1 else classes == 2]
                tp = len(list(pairs(pos, ref)))
                result[state][name] += [tp, len(pos), len(ref)]
            else:
                result[state][name] += [
                    np.sum((pred == k) & (labels == k)),
                    np.sum(pred == k),
                    np.sum(labels == k),
                ]
    for metrics in result.values():
        for k, (tp, p, r) in metrics.items():
            metrics[k] = {
                "matches": int(tp),
                "calls": int(p),
                "reference": int(r),
                "precision": round(float(tp / max(1, p)), 4),
                "recall": round(float(tp / max(1, r)), 4),
                "f1": round(float(2 * tp / max(1, p + r)), 4),
            }
    print(task, result, flush=True)
    return trees, {"trainFields": len(train), "testFields": len(test), "scores": result}


def main():
    prepare()
    train, test = map(cell_data, ["train", "test"])

    def pat(rows):
        return {r["patient"] for r in rows}

    assert len(train) == 39 and len(test) == 22
    train = [r for r in train if r["patient"] not in pat(test)]
    assert (
        len(train) == 35 and len(pat(train)) == 9 and pat(train).isdisjoint(pat(test))
    )
    for task, a, b, n, m in [
        ("cells", train, test, len(pat(train)), len(pat(test))),
        ("tissue", subjects(), selection(), 16, 14),
    ]:
        trees, report = run(task, a, b)
        report.update(trainPeople=n, testPeople=m)
        (HERE / (task + "-model.json")).write_text(
            json.dumps(trees, separators=(",", ":")) + "\n"
        )
        (HERE / (task + "-scores.json")).write_text(json.dumps(report, indent=2) + "\n")


if __name__ == "__main__":
    main()
