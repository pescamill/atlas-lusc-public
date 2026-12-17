import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { analyzeLongitudinal, example, longitudinalHeader } from "../src/longitudinal.ts";

const data = JSON.parse(readFileSync(new URL("../spatial/memory.json", import.meta.url)));
function change(...rows) {
  const sample = example.split("\n")[1].split(",");
  return [
    longitudinalHeader,
    ...rows.map((edits, i) => {
      const values = [...sample];
      values[0] = i + 1;
      for (const [k, v] of Object.entries(edits)) values[k] = v;
      return values.join(",");
    }),
  ].join("\n");
}
test("public anchors, missing subgroup and independent TCR joins", () => {
  assert.deepEqual(data.ito.both, { n: 3, paired: 2 });
  assert.equal(data.ito.squamous.pfs.cd38.effect, null);
  assert.equal(data.ito.memory.up, 7);
  assert.equal(data.murray.cleared.benefit, 10);
  assert.equal(data.murray.again, 7);
  assert.equal(data.murray.evaluable, 16);
  assert.equal(data.murray.tcr.clear.expanded.nA, 8);
  assert.equal(data.murray.tcr.clear.clonality.nA, 7);
  assert.equal(data.schmid.n, 8);
  assert.equal(data.tests, 21);
  assert.equal(data.ito.responders.cd38.nA, 5);
  assert.ok(data.ito.responders.cd38.effect.high > 0);
  assert.deepEqual(data.murray.responders, { n: 8, pfsOver24: 0, censored: 1 });
  assert.doesNotMatch(JSON.stringify(data), /CGLU|row_id|\.xlsx|TRB[VJ]/);
});
test("DOR landmark, censoring at the boundary and distinct clinical criteria", () => {
  const r = analyzeLongitudinal(
    change(
      { 7: 6, 8: 0 },
      { 7: 6, 8: 1 },
      { 7: 24, 8: 1 },
      { 7: 24, 8: 0 },
      { 7: 24.1 },
      { 7: "", 8: "" },
      { 2: 1 },
      { 4: "other" },
      { 11: 0 },
      { 10: "other" },
      { 2: "" },
    ),
    "60",
  );
  assert.deepEqual(r.counts, {
    total: 11,
    clinical: 7,
    responders: 7,
    excludedLoad: 1,
    noFollow: 1,
    earlyEvent: 1,
    earlyCensor: 1,
    eligible: 3,
    censored: 1,
    complete: 3,
    cutoff: 60,
  });
  assert.ok(r.results.every((x) => x.long === 1 && x.short === 1 && x.effect === null));
});
test("never detected, new signal, clearance, reappearance, late and missing are distinct", () => {
  const d = analyzeLongitudinal(
    change({ 25: 0 }, { 25: 0, 27: 1 }, {}, { 27: 1 }, { 26: 1 }, { 26: 1, 27: 1 }, { 27: "" }),
  );
  assert.ok(Object.values(d.dna).every((v) => v === 1));
  assert.equal(d.results.find((x) => x.key === "clearance").long, 4);
  assert.equal(d.results.find((x) => x.key === "retained").long, 1);
});
test("missing measurements and unlinked lesions do not count as negatives", () => {
  const d = analyzeLongitudinal(
    change({ 18: "" }, { 20: 0, 21: 0 }, { 22: "A" }, { 24: 0 }, { 22: "M" }, { 23: "" }, { 21: 0 }),
  );
  assert.deepEqual(
    d.results.map((r) => r.long),
    [6, 6, 3, 7, 6],
  );
  assert.equal(d.counts.complete, 1);
});
test("strict counts, no duplicated people, ranges or unexpected codes", () => {
  for (const edits of [
    { 20: "" },
    { 21: 21 },
    { 20: -1 },
    { 18: 101 },
    { 26: "N" },
    { 23: "x" },
    { 24: 2 },
    { 21: 0.3 },
  ]) {
    assert.throws(() => analyzeLongitudinal(change(edits)));
  }
  assert.throws(() => analyzeLongitudinal(change({}, { 0: 1 })));
  assert.throws(() => analyzeLongitudinal(example, "0"));
  assert.throws(() => analyzeLongitudinal(example, "1.5"));
});
test("binary Cliff delta equals rate difference, separate replication at sustained clearance", () => {
  const d = analyzeLongitudinal(example);
  const c = d.results.find((r) => r.key === "clearance").effect;
  assert.ok(Math.abs(c.a - c.b - c.delta) < 1e-10);
  assert.deepEqual(
    d.results.map((r) => r.long),
    [15, 15, 15, 15, 10],
  );
  assert.ok(d.results.every((x) => x.effect.q >= x.effect.p));
  assert.deepEqual(analyzeLongitudinal(example), d);
});
