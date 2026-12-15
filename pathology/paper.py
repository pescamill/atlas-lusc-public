# SPDX-License-Identifier: MIT
"""Fixed public reference, from the verified MoNuSAC test set only."""

import base64
import json
from pathlib import Path

import numpy as np
from learn import cell_data, cell_image


def field(row):
    image, (points, labels, ignore) = cell_image(row)
    x, y = (image.width - 150) // 2, (image.height - 150) // 2
    assert min(x, y) >= 0
    inside = points - [x, y]
    ref = [
        [round(float(a), 3), round(float(b), 3), int(k)]
        for (a, b), k in zip(inside, labels, strict=True)
        if 0 <= a < 150 and 0 <= b < 150
    ]
    pixels = np.asarray(image)[y : y + 150, x : x + 150]
    mask = np.packbits(ignore[y : y + 150, x : x + 150])
    return {
        "rgb": base64.b64encode(pixels.tobytes()).decode("ascii"),
        "ignore": base64.b64encode(mask.tobytes()).decode("ascii"),
        "centers": ref,
    }


def main():
    rows = cell_data("test")
    indices = [i for i, row in enumerate(rows) if min(cell_image(row)[0].size) >= 150]
    indices.sort(key=lambda i: -rows[i]["num_nuclei"])
    picks = {}
    for i in indices:
        picks.setdefault(rows[i]["patient"], i)
    assert len(picks) == 7
    keys = list(picks.values()) + [i for i in indices if i not in picks.values()][:2]
    data = [field(rows[i]) for i in keys]
    assert len(data) == 9
    print([(len(r["centers"]), sum(p[2] == 2 for p in r["centers"])) for r in data])
    Path("pathology/paper-reference.json").write_text(
        json.dumps(data, separators=(",", ":")) + "\n"
    )


if __name__ == "__main__":
    main()
