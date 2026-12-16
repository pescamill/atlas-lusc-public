import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { analyzeDurable, durableHeader, synthetic } from "../src/durable.ts";
const analyze = (input) => analyzeDurable(input, "60", "15");
const row = (i, duration, event) => `${i},IV,0,1,407,,PR,${duration},${event},,LUSC,1,,,60,,,,1,25,10,1`;
test("Duration and early censoring use strict month 24 and inclusive enrichment thresholds", () => {
  const d = analyze(
    [durableHeader, row(1, 24, 0), row(2, 24, 1), row(3, 24.1, 0), row(4, "", "")].join("\n"),
  );
  assert.deepEqual(d.cells.richMature, { long: 1, early: 1, censored: 1, missing: 1 });
  assert.equal(d.contrasts.gap, null);
});
test("Paired four-group contrast preserves signs and missing-outcome limits", () => {
  const d = analyze(synthetic),
    g = d.contrasts.gap;
  assert.equal(d.counts.linked, 48);
  assert.ok(Math.abs(g.delta - 3 / 11) < 1e-9);
  assert.ok(g.min < g.delta && g.max > g.delta);
  assert.ok(g.low < 0 && g.high > 0);
  assert.ok(Math.abs(g.min - 1 / 12) < 1e-9 && Math.abs(g.max - 5 / 12) < 1e-9);
});
test("Clinical filters do not convert unknown tissue or baseline to absent TLS", () => {
  const edits = [
    ["IV,0", "IV,"],
    ["IV,0", "IV,1"],
    ["407", "other"],
    ["LUSC,1", "LUSC,0"],
    ["60", "59"],
    ["10,1", "10,"],
    ["1,25,10", ",25,10"],
    ["PR", "SD"],
    ["1,407", "2,407"],
    ["IV", "I-III"],
    ["LUSC", "other"],
  ];
  const d = analyze(
    [durableHeader, ...edits.map(([a, b], i) => row(i + 1, "", "").replace(a, b))].join("\n"),
  );
  assert.deepEqual(d.counts, {
    total: 11,
    cutoff: 60,
    margin: 15,
    clinical: 5,
    responders: 4,
    noBaseline: 1,
    lower: 1,
    unlinked: 1,
    incomplete: 1,
    linked: 0,
  });
});
test("Closed headers, ranges, unique ids and flags", () => {
  for (const input of [
    synthetic.replace("\n2,", "\n1,"),
    synthetic.replace("0,10,5,1", "2,10,5,1"),
    synthetic.replace("0,10,5,1", "0,110,5,1"),
    `${synthetic},extra`,
  ])
    assert.throws(() => analyze(input));
  assert.throws(() => analyzeDurable(synthetic, "", "15"));
  assert.throws(() => analyzeDurable(synthetic, "60", "0"));
});
test("Cohorts, repeated series, follow-up and adjusted tests remain separate", () => {
  const d = JSON.parse(readFileSync("spatial/immune.json", "utf8"));
  assert.equal(d.tls.s5.both, 5);
  assert.equal(d.tls.s5.responsesBoth, 3);
  assert.equal(d.tls.s8.responsesBoth, null);
  assert.deepEqual([d.tls.minHigh, d.tls.maxHigh], [0, 3]);
  assert.equal(d.tls.caf.yesA + d.tls.caf.yesB, d.tls.s5.response);
  assert.equal(d.visium.response.restricted.joint.p, null);
  assert.equal(d.uq.common, 16);
  assert.equal(d.visium.scores.rich_t_1.positive, 14);
  const tests = Object.values(d.su.results)
    .flatMap((r) => Object.values(r))
    .flatMap((g) => {
      assert.equal(g.n, g.long + g.early + g.censored + g.missing);
      return Object.values(g.effects);
    });
  assert.equal(tests.length, d.su.tests);
  assert.ok(tests.every((t) => t.q >= t.p && t.min <= t.delta && t.delta <= t.max));
});
