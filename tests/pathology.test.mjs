import { test } from "node:test";
import assert from "node:assert/strict";
import { measure, distances, cells } from "../pathology/core.ts";
import { linked } from "../pathology/linked.ts";
import { paint, encode } from "../pathology/annotate.ts";
import study from "../pathology/summary.json" with { type: "json" };

test("Distance transform agrees with brute force on asymmetric masks and disconnected islands", () => {
  for (let seed = 0; seed < 32; seed++) {
    const width = 13,
      height = 8;
    const labels = Uint8Array.from({ length: width * height }, (_, i) =>
      (i * i * 3 + seed * i + 7) % 17 < 3 ? 2 : 4,
    );
    const d = distances({ labels, width, height, mpp: 0.5 });
    const sites = [...labels.keys()].filter((j) => labels[j] === 2);
    for (const i of labels.keys()) {
      const ref = Math.min(
        2147483647,
        ...sites.map(
          (j) => ((i % width) - (j % width)) ** 2 + (Math.floor(i / width) - Math.floor(j / width)) ** 2,
        ),
      );
      assert.equal(d[i], ref);
    }
  }
});
test("Physical radii, missing denominator, missing tumor and cells", () => {
  const region = { width: 7, height: 1, labels: Uint8Array.from([2, 4, 5, 4, 8, 5, 5]), mpp: 10 };
  const out = measure(region);
  assert.deepEqual(
    out.bands.map((b) => b.value),
    [0.5, 0.5, 0.6],
  );
  assert.deepEqual(cells("x,y\n0,0\n1,0\n4,0", region, out.counts), {
    tumor: 1,
    stroma: 1,
    other: 1,
    inTumor: 10000,
    inStroma: 5000,
  });
  assert.throws(() => cells("x,y\n0,0\n0,0", region, out.counts));
  assert.throws(() => cells("x,y\n7,0", region, out.counts));
  assert.throws(() => measure({ ...region, mpp: NaN }));
  assert.throws(() => measure({ ...region, labels: Uint8Array.of(2, 17, 4, 0, 0, 0, 0) }));
  for (const id of [2, 4, 5])
    assert.equal(measure({ ...region, labels: new Uint8Array(7).fill(id) }).bands[1].value, null);
});
test("Rasterized annotations obey pixel center rule, overwrite and lossless grayscale PNG", async () => {
  const r = { width: 8, height: 8, mpp: 0.5, labels: new Uint8Array(64) };
  paint(r, {
    points: [
      [0, 0],
      [8, 0],
      [8, 8],
      [0, 8],
    ],
    label: 4,
  });
  paint(r, {
    points: [
      [2, 2],
      [6, 2],
      [6, 5],
      [2, 5],
    ],
    label: 2,
  });
  assert.equal(measure(r).counts.tumor, 12);
  const png = new Uint8Array(await (await encode(r)).arrayBuffer());
  assert.deepEqual([...png.slice(24, 26)], [8, 0]);
});
test("Pooled within-person area and separate 24-month censoring", () => {
  const row = (id, time, event) => ({
    id,
    stage: "IV",
    line: 1,
    tps: 0,
    regimen: "407",
    response: "PR",
    dor: time == null ? null : { time, event },
  });
  const sample = [
    row("1", 24.1, false),
    row("2", 24, true),
    row("3", 24, false),
    row("4", null),
    row("5", 7, true),
    row("6", 34, true),
    { ...row("7", 31, true), tps: null },
    { ...row("8", 32, true), tps: 1 },
  ];
  const reading = (id, roi, near, den) => ({ id, roi, bands: [{ radius: 50, near, den }] });
  const images = [
    reading("1", "1", 1, 1),
    reading("1", "2", 0, 9),
    reading("2", "1", 1, 2),
    reading("6", "1", 0, 0),
  ];
  assert.deepEqual(linked(sample, images, 50), {
    audit: {
      input: 8,
      regions: 4,
      eligible: 6,
      responders: 6,
      missing: 1,
      censored: 1,
      noSlide: 1,
      empty: 1,
    },
    long: { n: 1, median: 10 },
    early: { n: 1, median: 50 },
  });
  assert.throws(() => linked(sample, [...images, images[0]], 50));
  assert.throws(() => linked(sample, [reading("445", "1", 1, 2)], 50));
});
test("Published audit remains distinct from clinical evidence", () => {
  assert.deepEqual(
    [study.squamous, study.cases, study.testRegions, study.testCases, study.pdl1Overlap],
    [152, 30, 58, 14, 4],
  );
  assert.deepEqual(study.bands["50"], { n: 28, quartiles: [0, 3.164, 11.818] });
  assert.equal(study.roiSpread.n, 26);
  assert.equal(study.dice["5"].pooled, 0.6661);
  assert.equal(study.pairedError50.n, 14);
  assert.ok(!study.fields.includes("dor_months"));
});
