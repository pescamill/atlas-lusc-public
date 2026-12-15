# SPDX-License-Identifier: MIT
"""Two lowest numbered training ROIs per squamous subject and one test ROI."""

import csv

from tiles import DATA, retrieve, selection


def subjects():
    train = {}
    test = set()
    with (DATA / "data_overview.csv").open() as file:
        for r in csv.DictReader(file):
            if (
                r["task"] != "he_tissue_segmentation"
                or r["histological_subtype"] != "squamous_cell_carcinoma"
            ):
                continue
            key = r["patient_id"]
            if r["split"] == "train":
                train.setdefault(key, []).append((int(r["roi_id"]), r["name"]))
            else:
                test.add(key)
    assert len(train) == 16 and len(test) == 14 and test.isdisjoint(train)
    return [name for rows in train.values() for _, name in sorted(rows)[:2]]


if __name__ == "__main__":
    from ignite import prepare

    prepare()
    retrieve(subjects(), DATA / "training")
    retrieve(selection(), DATA / "tiles")
