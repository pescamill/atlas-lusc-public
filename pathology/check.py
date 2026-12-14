# SPDX-License-Identifier: MIT
"""Independent numerical checks and secondary reconstruction of Park et al. Fig 4."""

import csv
from zipfile import ZipFile

import numpy as np
from ignite import DATA, atlas, mask, prepare
from scipy.ndimage import distance_transform_edt
from scipy.stats import fisher_exact
from scipy.stats.contingency import odds_ratio


def response_count(n, percent):
    possible = [k for k in range(n + 1) if round(k * 100 / n, 1) == percent]
    if len(possible) != 1:
        raise ValueError("Published rounding is ambiguous")
    return possible[0]


def clinical():
    # Park et al., JCO.21.02010, PD-L1 negative. Row order inflamed, noninflamed.
    table = []
    for n, rate in [(33, 3.0), (71, 5.6)]:
        k = response_count(n, rate)
        table.append([k, n - k])
    estimate = odds_ratio(table)
    print(
        "Response/non-response",
        table,
        "conditional OR",
        estimate.statistic,
        "95% exact CI",
        estimate.confidence_interval(),
        "Fisher p",
        fisher_exact(table).pvalue,
    )


def spatial():
    prepare()
    with (DATA / "data_overview.csv").open() as f:
        he = [
            r
            for r in csv.DictReader(f)
            if r["task"] == "he_tissue_segmentation"
            and r["histological_subtype"] == "squamous_cell_carcinoma"
        ]
    with ZipFile(DATA / "annotations.zip") as z:
        for row in he:
            m = mask(z, "annotations/he/" + row["name"] + ".png")
            result = atlas(m)
            dist = (
                distance_transform_edt(m != 2, sampling=0.5)
                if (m == 2).any()
                else np.full(m.shape, np.inf)
            )
            for band in result["bands"]:
                inside = dist <= band["radius"]
                assert band["near"] == np.count_nonzero(inside & (m == 5))
                assert band["den"] == np.count_nonzero(inside & ((m == 4) | (m == 5)))
    print(len(he), "regions checked at all three distances")


if __name__ == "__main__":
    clinical()
    spatial()
