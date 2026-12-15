import unittest

import numpy as np

from auditoria.interaction import (
    exact_order,
    ridge_predict,
    ring,
    simultaneous,
    validate,
)


class InteractionTests(unittest.TestCase):
    def test_disjoint_hex_rings(self):
        xy = np.array(
            [(i, j) for i in range(-3, 4) for j in range(-6, 7) if (i + j) % 2 == 0]
        )
        center = np.where((xy == 0).all(axis=1))[0][0]
        near, far = (ring(xy, r) for r in [1, 2])
        self.assertEqual(near[center].sum(), 6)
        self.assertEqual(far[center].sum(), 12)
        self.assertEqual(near.multiply(far).nnz, 0)
        self.assertEqual((near - near.T).nnz, 0)
        self.assertEqual(near.diagonal().sum() + far.diagonal().sum(), 0)

    def test_exact_and_restricted(self):
        x = {"ring1": [1, 2, 3, 4, 5, 6], "constant": [5] * 6}
        case = [False] * 3 + [True] * 3
        d = exact_order(x, case, {"blocked": case, "free": [0] * 6})
        self.assertEqual(d["permutations"], 20)
        self.assertEqual(d["measures"]["ring1"]["delta"], 1)
        self.assertEqual(d["measures"]["constant"]["p"], 1)
        self.assertEqual(d["restricted"]["free"]["p"], 0.1)
        self.assertEqual(d["restricted"]["blocked"], {"assignments": 1, "p": None})

    def test_paired_and_training_only(self):
        u = np.arange(14)
        x = np.column_stack([u, u])
        y = u >= 8
        results = simultaneous(x, y)
        for k in ["vsPresentation", "vsStroma"]:
            self.assertEqual(set(results[k].values()), {0})
        score = validate(x, y)
        self.assertEqual(score["brier"]["presentation"], score["brier"]["stroma"])
        self.assertAlmostEqual(ridge_predict(x, y, [23, 40], 4)[0], 6 / 14)
        self.assertEqual(validate(x * 10 - 5, y), score)
        with self.assertRaises(ValueError):
            validate(x, u >= 11)
