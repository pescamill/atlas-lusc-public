import unittest

from auditoria.persistence import trajectory


class PersistenceTests(unittest.TestCase):
    def test_zero_and_redetection(self):
        r = trajectory([0, 3, 5], [1, 2, 0])
        self.assertEqual((r["initial"], r["retained"], r["increased"]), (2, 1, 1))
        self.assertEqual(r["change"], -5)

    def test_removal(self):
        a, b = [4, 8, 3, 7], [2, 8, 1, 13]
        r = trajectory(a, b)
        deltas = [sum(b) - sum(a) - y + x for x, y in zip(a, b, strict=True)]
        self.assertEqual(
            (min(deltas), max(deltas)), (r["dropOneLow"], r["dropOneHigh"])
        )

    def test_invalid(self):
        for v in [[10], [2, -1], [60, 60], [float("nan"), 1]]:
            with self.assertRaises(ValueError):
                trajectory([1, 2], v)
