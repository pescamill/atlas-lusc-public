import test from "node:test";
import assert from "node:assert/strict";
import { groups } from "../src/trial.ts";

test("Figure 1G and residual risk counts for patients without evaluable TPS", () => {
  assert.deepEqual(groups.mid[1].pfs.risk, [20, 8, 6, 4, 0]);
  for (const arm of [0, 1]) {
    for (const metric of ["os", "pfs"]) {
      const missing = groups.total[arm][metric].risk.map(
        (n, i) => n - ["neg", "mid", "high"].reduce((s, g) => s + groups[g][arm][metric].risk[i], 0),
      );
      assert.deepEqual(
        missing,
        {
          os: [
            [5, 3, 3, 3, 0],
            [3, 1, 1, 1, 0],
          ],
          pfs: [
            [3, 2, 2, 2, 0],
            [2, 1, 1, 0, 0],
          ],
        }[metric][arm],
      );
      assert.ok(missing.every((n, i) => n >= 0 && n <= (i ? missing[i - 1] : arm ? 5 : 7)));
    }
  }
});
