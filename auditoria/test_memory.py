import unittest

from auditoria import memory


class MemoryTests(unittest.TestCase):
    def test_followup(self):
        self.assertIsNone(memory.landmark(730, 0))
        self.assertEqual(memory.landmark(730, 1), 0)
        self.assertEqual(memory.landmark(731, 0), 1)

    def test_ambiguous_link(self):
        with self.assertRaises(ValueError):
            memory.unique([{"A": "one"}, {"A": "one"}])

    def test_sparse_effect(self):
        tests = []
        rows = (
            [{"group": 1, "value": 2}] * 4
            + [{"group": 0, "value": 1}] * 5
            + [{"group": 0}]
        )
        r = memory.compare(rows, "value", "group", tests)
        self.assertIsNone(r["effect"])
        self.assertEqual(r["unresolved"], 1)
        self.assertFalse(tests)

    def test_tls(self):
        rows = [{"I": "1", "M": "0", "N": "2"}] * 8 + [{"I": "2", "M": "NA", "N": "NA"}]
        t = memory.tls(rows)
        self.assertEqual((t["total"], t["n"], t["appeared"]), (9, 8, 8))
        with self.assertRaises(ValueError):
            memory.tls([*rows, {"I": "1", "M": "NA", "N": "0"}])

    def test_phenotype(self):
        rows = [
            {
                "A": str(k),
                "C": str(i),
                "D": visit + "res",
                "F": str(int(k == 0 or (k == 3 and visit == "post"))),
            }
            for i in range(8)
            for k in range(15)
            for visit in ["pre", "post"]
        ]
        r = memory.phenotype(rows)
        self.assertEqual((r["n"], r["median"]), (8, 50))
        with self.assertRaises(ValueError):
            memory.phenotype(rows[1:])
