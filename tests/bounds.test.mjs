import test from "node:test";
import assert from "node:assert/strict";
import { groups } from "../src/trial.ts";
import { allowances, analyzeBounds, counts, feasible } from "../src/bounds.ts";
import { exportBounds } from "../src/landmark.ts";

test("Published margins keep the unreported TPS group separate", () => {
  assert.deepEqual(
    counts(0).bands.map((b) => [b.responded, b.long, b.capacity]),
    [
      [64, 6, 14],
      [56, 8, 23],
      [47, 8, 17],
      [6, 2, 2],
    ],
  );
  assert.deepEqual(
    counts(1).bands.map((b) => [b.responded, b.long, b.capacity]),
    [
      [41, 2, 11],
      [45, 2, 8],
      [22, 3, 7],
      [1, 0, 1],
    ],
  );
  assert.deepEqual(
    allowances.map((k) => {
      const b = analyzeBounds(0, k).neg;
      return [b.low, b.high];
    }),
    [
      [7, 14],
      [6, 15],
      [6, 16],
      [6, 31],
    ],
  );
  assert.ok(groups.neg[0].dor.values[1] === null);
  assert.equal(exportBounds().trim().split("\n").length, 33);
});
test("Independent full grid reproduces the recursive search in both arms", () => {
  for (const arm of [0, 1]) {
    const { at24, bands } = counts(arm);
    const expected = allowances.map(() => bands.map(() => new Set()));
    for (let x = 0; x <= at24; x++)
      for (let y = 0; y <= at24 - x; y++)
        for (let z = 0; z <= at24 - x - y; z++) {
          const ns = [x, y, z, at24 - x - y - z];
          if (bands.some((b, i) => ns[i] < b.long || ns[i] > b.responded)) continue;
          const overflow = ns.reduce((s, n, i) => s + Math.max(n - bands[i].capacity, 0), 0);
          allowances.forEach((a, k) => {
            if (a === null || overflow <= a)
              ns.forEach((n, i) => {
                expected[k][i].add(n);
              });
          });
        }
    allowances.forEach((a, k) => {
      analyzeBounds(arm, a).ranges.forEach((r, i) => {
        assert.deepEqual([r.low, r.high], [Math.min(...expected[k][i]), Math.max(...expected[k][i])]);
      });
    });
  }
  assert.throws(() => feasible(counts(0).bands, 1, 0));
  assert.throws(() => feasible(counts(0).bands, 57, 0));
});
