# SPDX-License-Identifier: MIT
"""Reference geometry for the public photo experiment. Output stays in the test process."""

import json
from zipfile import ZipFile

from PIL import Image

from ignite import DATA, mask, prepare
from tiles import selection


def grid(labels):
    h, w = labels.shape
    # Inverse bounds of floor(3 * pixel / dimension) in photo.ts.
    out = []
    for i in range(9):
        y, x = divmod(i, 3)
        tile = labels[
            (h * y + 2) // 3 : (h * (y + 1) + 2) // 3,
            (w * x + 2) // 3 : (w * (x + 1) + 2) // 3,
        ]
        tissue = int((tile >= 2).sum())
        out.append(int((tile == 5).sum()) / tissue if tissue >= tile.size * 0.35 else None)
    return out


if __name__ == "__main__":
    prepare()
    assert json.loads((DATA / "he_label_map.json").read_text())["Inflammation"] == 5
    results = {}
    with ZipFile(DATA / "annotations.zip") as annotations:
        for name in selection():
            key = name + ".png"
            labels = mask(annotations, "annotations/he/" + key)
            with Image.open(DATA / "tiles" / key) as tile:
                assert tile.size == labels.shape[::-1]
            results[key] = grid(labels)
    print(json.dumps(results))
