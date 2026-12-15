"""Small independent checks of spatial computations, without downloaded inputs."""

import unittest

import numpy as np

from auditoria.spatial import analyze_core, lung


class SpatialTests(unittest.TestCase):
    def test_equal_distances_and_self_exclusion(self):
        # Integer lattice creates ties across each k boundary. Independent
        # all-pairs distances provide a reference for the indexed algorithm.
        xy = np.array([(i, j) for i in range(6) for j in range(6)])
        kind = np.array(["Tumour", "CD8 Cells", "Stroma", "CD8 Cells"] * 9)
        kind[3] = "Artifact"
        marker = np.arange(len(xy)) % 7
        count, total, indexed = analyze_core(xy, kind, marker)
        self.assertEqual((count, total), (17, 35))
        keep = kind != "Artifact"
        types = kind[keep]
        tumor = types == "Tumour"
        cd8 = types == "CD8 Cells"
        high = marker[keep] > np.median(marker[keep][cd8])
        for k in (5, 10, 20):
            fractions = []
            for center in xy[keep]:
                d2 = np.square(xy[keep] - center).sum(axis=1)
                threshold = sorted(d2)[k]
                inside = (d2 < threshold) & (d2 > 0)
                boundary = d2 == threshold
                expected = tumor[inside].sum() + tumor[boundary].mean() * (k - inside.sum())
                fractions.append(expected / k)
            f = np.array(fractions)
            reference = [
                100 * (f[cd8].mean() - f[~tumor].mean()),
                100 * (f[cd8 & high].mean() - f[cd8 & ~high].mean()),
            ]
            np.testing.assert_allclose(indexed[k], reference, atol=1e-12)

    def test_bh_family_and_nominal_signal(self):
        report = lung()
        self.assertEqual(report["tests"], 51)
        self.assertEqual(report["markers"][1]["p"][0], 0.027)
        self.assertAlmostEqual(report["minimum"], 0.096 * 51 / 14, places=5)


if __name__ == "__main__":
    unittest.main()
