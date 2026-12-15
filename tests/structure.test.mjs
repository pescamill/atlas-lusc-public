import { test } from "node:test";
import assert from "node:assert/strict";
import { vote, study, half, persistence } from "../pathology/structure.ts";
import { features } from "../pathology/features.ts";
import cells from "../pathology/cells-scores.json" with { type: "json" };
import tissue from "../pathology/tissue-scores.json" with { type: "json" };
function tile(w, h) {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const x = i % w,
      y = Math.floor(i / w);
    data.set(
      Math.hypot((x % 29) - 12, (y % 32) - 12) < 5 ? [92, 39, 126, 255] : [209, 131, 166, 255],
      4 * i,
    );
  }
  return { width: w, height: h, data };
}
test("Trees take left branch at equality and average leaf scores", () => {
  const trees = [
    [
      [0, 4, 2],
      [-1, 0.8, 0.2],
      [-1, 0.1, 0.9],
    ],
    [[-1, 0.5, 0.5]],
  ];
  assert.deepEqual(vote(trees, [4], 2), { label: 0, strength: 0.65 });
  assert.equal(vote(trees, [5], 2).label, 1);
});
test("Unscaled fields have no tissue inference and persistence is one-to-one", () => {
  const a = study(tile(200, 200), "photo");
  assert.ok(a.marked > 0 && a.count >= a.marked);
  assert.deepEqual(a.blocks, []);
  assert.equal(
    persistence(
      [{ x: 20, y: 20 }],
      [
        { x: 10, y: 10 },
        { x: 11, y: 10 },
      ],
      96,
    ).size,
    1,
  );
  assert.throws(() => study(tile(90, 98), "photo"));
});
test("Digital field splits into full 96-pixel tiles and uses trained trees", () => {
  const raw = tile(400, 400),
    im = half(raw),
    a = study(raw, "40x");
  assert.equal(a.width, 200);
  assert.equal(a.blocks.length, 4);
  assert.deepEqual(a.points, study(im, "20x").points);
  assert.ok(a.count >= a.marked);
  assert.equal(features(im, "tissue")[0].values.length, 60);
  assert.equal(features(im, "cells")[0].values.length, 51);
});
test("Benchmarks use the same reference after degradation and report pooled F1", () => {
  assert.equal(cells.testPeople, 7);
  assert.equal(tissue.testPeople, 14);
  for (const report of [cells, tissue])
    for (const group of Object.values(report.scores)) {
      for (const [label, v] of Object.entries(group)) {
        assert.equal(v.reference, report.scores.digital[label].reference);
        assert.equal(v.f1, Number(((2 * v.matches) / (v.reference + v.calls)).toFixed(4)));
      }
    }
});
