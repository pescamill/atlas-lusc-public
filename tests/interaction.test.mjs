import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { analyzeInteraction, combinedHeader, interaction, sample } from "../src/interaction.ts";
test("Four-group additive interaction has signed, independent uncertainty and suppression", () => {
  const result = analyzeInteraction(sample, "60", "50", "15");
  assert.equal(result.counts.linked, 80);
  const r = result.contrast.effect;
  assert.ok(Math.abs(r.delta - 0.3) < 1e-12);
  assert.equal(r.min, r.max);
  assert.ok(r.low < 0 && r.high > 0.3);
  const g = Object.values(result.groups);
  g[0].unknown = 20;
  g[1].unknown = 20;
  const mr = interaction(g);
  assert.ok(Math.abs(mr.min + 0.125) < 1e-12);
  assert.ok(Math.abs(mr.max - 0.875) < 1e-12);
  g[0] = { pd: 4, other: 0, unknown: 10 };
  assert.equal(interaction(g), null);
});
test("Same lesion, baseline, strict TPS and complete measurements gate inclusion", () => {
  const rows = Array.from(
    { length: 10 },
    (_, i) => `${i + 1},IV,0,1,407,,NE,,,,LUSC,1,,,60,,,,50,35,20,1`,
  );
  const change = (i, a, b) => {
    rows[i] = rows[i].replace(a, b);
  };
  change(0, "IV,0", "IV,1");
  change(1, "IV,0", "IV,");
  change(2, "60", "59");
  change(3, "LUSC,1", "LUSC,0");
  change(4, "20,1", "20,0");
  change(5, "35,20", "35,");
  change(6, "407", "other");
  change(7, "50,35", "49.9,35");
  change(8, "35,20", "35,20.1");
  const r = analyzeInteraction([combinedHeader, ...rows].join("\n"), "60", "50", "15");
  assert.deepEqual(r.counts, {
    total: 10,
    cutoff: 60,
    limit: 50,
    margin: 15,
    eligible: 7,
    missingNeo: 1,
    lower: 1,
    unlinked: 1,
    incomplete: 1,
    linked: 3,
  });
  assert.equal(r.groups.both.unknown, 1);
  assert.equal(r.groups.neither.unknown, 1);
  assert.equal(r.groups.mycafOnly.unknown, 1);
  assert.equal(r.contrast.effect, null);
});
test("Reject incomplete cutoffs, repeated people, invalid percentages and extra fields", () => {
  for (const a of [
    ["", "1", "1"],
    ["5", "101", "1"],
    ["5", "1", "0"],
  ])
    assert.throws(() => analyzeInteraction(sample, ...a));
  for (const x of [sample.replace("\n2,", "\n1,"), sample.replace("85,10", "101,10"), `${sample},x`])
    assert.throws(() => analyzeInteraction(x, "60", "50", "15"));
});
test("Separate clinical and spatial cohorts and block a fully confounded test", () => {
  const d = JSON.parse(readFileSync("spatial/interaction.json", "utf8"));
  const { counts, nrOrder } = d.visium;
  assert.equal(counts.people, 16);
  assert.equal(counts.overlap, 0);
  assert.equal(counts.nonresponse, 4);
  assert.equal(nrOrder.permutations, 1820);
  assert.equal(nrOrder.measures.ring1.delta, 0.75);
  for (const v of Object.values(nrOrder.measures)) assert.ok(v.maxP >= v.p);
  assert.deepEqual(nrOrder.restricted.joint, { assignments: 1, p: null });
  assert.equal(d.su.high.pd, 7);
  assert.ok(d.su.high.validation.gain < 0 && d.su.high.checks.nonSquamous.gain > 0);
  assert.equal(Object.keys(JSON.parse(readFileSync("spatial/gse292299.json", "utf8"))).length, 33);
});
