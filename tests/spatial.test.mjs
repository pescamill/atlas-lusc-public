import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { bounds, example, integrate, molecularHeader, pool, regionHeader } from "../src/spatial.ts";

test("Area-weighted densities, stromal restriction, and no CD8 are distinct", () => {
  const a = { ta: 1, sa: 3, t: 12, s: 4, active: 4 };
  const b = { ta: 3, sa: 1, t: 0, s: 8, active: 0 };
  assert.deepEqual(pool([a, b]), { access: 0.5, activation: 1 });
  assert.deepEqual(pool([b]), { access: 0, activation: 0 });
  assert.equal(pool([{ ...b, s: 0 }]), null);
});
test("Bounds match every possible completion, including ties and two types of missing outcome", () => {
  for (let z = 0; z < 20; z++) {
    const scores = Array.from({ length: 12 }, (_, j) => (j * j + z * j) % 9);
    const labels = [
      "yes",
      "no",
      "yes",
      "no",
      "yes",
      "no",
      "censored",
      "unknown",
      "unknown",
      "censored",
      "censored",
      "unknown",
    ];
    const values = [];
    for (let mask = 0; mask < 64; mask++) {
      const a = [],
        b = [];
      scores.forEach((v, j) => {
        ((j < 6 ? labels[j] === "yes" : mask & (1 << (j - 6))) ? a : b).push(v);
      });
      let diff = 0;
      for (const x of a) for (const y of b) diff += Math.sign(x - y);
      values.push(diff / (a.length * b.length));
    }
    assert.deepEqual(bounds(scores, labels), { lo: Math.min(...values), hi: Math.max(...values) });
  }
  assert.equal(bounds([1, 2], ["yes", "unknown"]), null);
  assert.throws(() => bounds([0, NaN], ["yes", "no"]));
});
test("Same-person linkage, baseline and strict DOR filter, unmeasured TPS excluded", () => {
  const row = (id) => `${id},IV,0,1,407,,PR,24,1,,LUSC,1,,,0,,,`;
  const panel = [
    molecularHeader,
    row(1),
    row(2).replace("24,1", "24,0"),
    row(3).replace("IV,0", "IV,"),
    row(4).replace("IV,0", "IV,1"),
    row(5).replace("407", "other"),
    row(6).replace("PR,24,1", "PD,,"),
    row(7).replace("LUSC,1", "LUSC,0"),
    row(8),
    row(9),
    row(10).replace("PR,24,1", "CR,,"),
    row(11).replace("IV", "I-III"),
    row(12).replace("LUSC", "other"),
    row(13).replace(",1,407", ",2,407"),
  ].join("\n");
  const regions = [
    regionHeader,
    "10,1,1,1,1,3,0,1",
    "2,1,1,1,1,3,3,0",
    "1,1,1,1,1,5,2,1",
    "8,1,0,1,1,5,3,0",
    "9,1,1,1,1,0,0,0",
  ].join("\n");
  const d = integrate(panel, regions);
  assert.deepEqual(d.audit, {
    input: 13,
    regions: 5,
    nonbaseline: 1,
    target: 7,
    responders: 6,
    noNeo: 1,
    noTissue: 1,
    noCD8: 1,
    paired: 3,
    multiple: 0,
    censored: 1,
    missing: 1,
    known: 1,
  });
  assert.ok(d.tests.every((t) => !t.result && !t.limits));
});
test("Closed schema rejects inconsistent, duplicate, unidentified or impossible measurements", () => {
  const panel = `${molecularHeader}\n1,IV,0,1,407,,PR,25,1,,LUSC,1,,,1,,,`;
  const row = "1,1,1,1,1,2,3,1";
  for (const wrong of [
    `${row}\n${row}`,
    "1,1,1,1,1,2,3,3",
    "1,1,1,0,1,2,3,1",
    "2,1,1,1,1,2,3,1",
    "1,1,1,1,1,2,3,=1",
    "1,1,1,1,1,2,3,1,extra",
    "1,1,1,1,1,2.5,3,1",
  ]) {
    assert.throws(() => integrate(panel, `${regionHeader}\n${wrong}`));
  }
});
test("Synthetic study, reversible row order and frozen rank uncertainty", () => {
  const { panel, regions } = example();
  const d = integrate(panel, regions);
  const reverse = (x) => {
    const [h, ...rows] = x.split("\n");
    return [h, ...rows.reverse()].join("\n");
  };
  assert.deepEqual(integrate(reverse(panel), reverse(regions)), d);
  assert.equal(d.audit.multiple, 32);
  assert.equal(d.audit.known, 28);
  assert.equal(d.audit.missing, 2);
  assert.equal(d.audit.censored, 2);
  assert.equal(d.tests.length, 5);
  for (const { result: r, limits } of d.tests) {
    assert.equal(r.m, 14);
    assert.equal(r.n, 14);
    assert.ok(r.q >= r.p && r.q <= 1);
    assert.ok(limits.lo >= -1 && limits.hi <= 1 && limits.lo <= limits.hi);
  }
});
test("Public study denominators, feasible intersections, multiplicity and privacy", () => {
  const raw = readFileSync("spatial/summary.json", "utf8");
  const { tracer, tps, uq, lung, digests } = JSON.parse(raw);
  assert.doesNotMatch(raw, /row_id|region_id|SAMPLE_ID|Coord|_index|Patient|Users/);
  assert.equal(new Set(digests).size, 5);
  assert.equal(
    tracer.classes.reduce((n, r) => n + r.n, 0),
    48,
  );
  for (const s of [tracer.all, tracer.hla]) {
    assert.ok(s.one <= s.two && s.two <= s.full);
    assert.ok(Math.abs(1 - s.one / s.full - s.miss) < 0.000003);
    assert.ok(s.looLow < s.miss && s.looHigh > s.miss);
  }
  assert.deepEqual([tracer.all.multi, tracer.all.mixed, tracer.all.positiveMulti], [11, 7, 6]);
  assert.equal(lung.tests, 51);
  assert.equal(lung.markers[1].q[0], 0.34971);
  for (const { n, negative, response, lower, upper } of tps.flat()) {
    const possible = Array.from({ length: n + 1 }, (_, i) => i).filter(
      (i) => i <= negative && i <= response && response - i <= n - negative,
    );
    assert.deepEqual([lower, upper], [Math.min(...possible), Math.max(...possible)]);
  }
  assert.deepEqual([uq.input, uq.all, uq.squamous, uq.cells, uq.cd8], [210945, 30, 11, 184369, 10847]);
  assert.equal(uq.results.length, 6);
  assert.ok(uq.results.every((r) => r.low < 0 && r.high > 0 && r.q >= 0.663 && r.q >= r.p));
});
