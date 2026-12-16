import unittest
from itertools import product

import numpy as np

from auditoria.immune import PANELS, cell_graph, endpoint, followup_bounds, panels
from auditoria.interaction import CONTRACTILE, MATRIX


class ImmuneTests(unittest.TestCase):
    def test_bounds_against_all_assignments_including_ties(self):
        a, b = [1, 3, 4], [1, 2, 4]
        unknown = [0, 1, 3, 3, 5]
        results = []
        for labels in product([0, 1], repeat=len(unknown)):
            x = np.array(a + [u for u, k in zip(unknown, labels, strict=True) if k])
            y = np.array(b + [u for u, k in zip(unknown, labels, strict=True) if not k])
            results.append(float(np.sign(x[:, None] - y).mean()))
        self.assertEqual(
            followup_bounds(a, b, unknown),
            (round(min(results), 6), round(max(results), 6)),
        )
        self.assertEqual(followup_bounds([1], [1], []), (0, 0))

    def test_landmark(self):
        self.assertEqual(endpoint({"pfs": None}, 730), "missing")
        for t, event, label in [
            (730, 0, "censored"),
            (730, 1, "early"),
            (731, 0, "long"),
            (731, 1, "long"),
        ]:
            self.assertEqual(endpoint({"pfs": {"time": t, "event": event}}, 730), label)

    def test_distinct_panels(self):
        genes = [g for group in PANELS.values() for g in group] + CONTRACTILE + MATRIX
        self.assertEqual(len(set(genes)), len(genes))
        expr = {g: np.array([int(g in MATRIX)]) for g in genes}
        out = panels(expr)
        self.assertEqual(out["stroma"][0], 0.5)
        self.assertTrue(all(out[name][0] == 0 for name in PANELS))

    def test_cell_groups_and_minimum(self):
        # Ten well separated neighborhoods each contain one CD8 and stroma.
        xy = []
        types = []
        signal = []
        for i in range(10):
            for j in range(22):
                xy.append([100 * i, j])
                types.append(
                    "CD8 Cells"
                    if j == 0
                    else "B Cells"
                    if j == 1 and i < 5
                    else "Stroma"
                )
                signal.append(int(i < 5))
        n, _, stats = cell_graph(np.array(xy), np.array(types), np.array(signal))
        self.assertEqual(n, 10)
        self.assertEqual(stats, {"5": 1.0, "10": 1.0, "20": 1.0})
        types[1] = "Stroma"
        self.assertFalse(cell_graph(np.array(xy), np.array(types), np.array(signal))[2])
