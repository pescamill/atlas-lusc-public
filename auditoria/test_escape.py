import unittest

import numpy as np

from auditoria.escape import compare_all, interposition


class Mechanisms(unittest.TestCase):
    def test_shared_resampling(self):
        col = np.arange(12)
        result, effect, boot = compare_all(
            np.column_stack((col, col, -col)), col >= 6, np.random.default_rng(22407)
        )
        np.testing.assert_array_equal(effect, [1, 1, -1])
        np.testing.assert_array_equal(boot[:, 0], boot[:, 1])
        self.assertEqual(result["gaps"][0]["low"], 0)
        self.assertEqual(result["gaps"][0]["high"], 0)
        self.assertEqual(result["gaps"][1]["delta"], 2)

    def test_disk_and_tied_targets(self):
        xy = [[0, 0], [4, 0], [2, 0], [10, 10], [1, 0]]
        types = ["CD8 Cells", "Tumour", "Stroma", "Other", "Artifact"]
        n, cells, result = interposition(np.array(xy), np.array(types))
        self.assertEqual((n, cells), (1, 4))
        np.testing.assert_allclose(result, [100, 50, 50])
        xy.append([-4, 0])
        types.append("Tumour")
        np.testing.assert_allclose(
            interposition(np.array(xy), np.array(types))[2], [50, 25, 25]
        )

    def test_boundary_and_conditional_null(self):
        xy = np.array([[0, 0], [4, 0], [2, 2], [1, 0], [2, 0]])
        types = np.array(["CD8 Cells", "Tumour", "Stroma", "Other", "Other"])
        # Two of three candidates are inside. The only stromal cell is on the rim.
        np.testing.assert_allclose(interposition(xy, types)[2], [0, 200 / 3, -200 / 3])
