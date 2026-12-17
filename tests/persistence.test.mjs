import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { analyzeClearance, clearanceHeader, simulation, aucBounds, overlap } from "../src/clearance.ts";
const data = JSON.parse(readFileSync(new URL("../spatial/persistence.json", import.meta.url)));
function file(...rows) {
  const first = simulation.split("\n")[1].split(",");
  return [
    clearanceHeader,
    ...rows.map((edits, i) => {
      const cells = [...first];
      cells[0] = i + 1;
      for (const [k, v] of Object.entries(edits)) cells[k] = v;
      return cells.join(",");
    }),
  ].join("\n");
}
test("public anchors and no sequences or case identifiers", () => {
  assert.deepEqual(data.amendment05.plasmaCycles, [1, 2]);
  assert.deepEqual(data.amendment08.rnaCycles, [1, 2, 5]);
  const { s9, s13, s11 } = data.selected;
  assert.deepEqual([s9.retained, s13.retained], [10, 48]);
  assert.ok(s9.dropOneLow > 0 && s13.dropOneHigh < 0);
  assert.ok(s11.dropOneHigh > 0 && s11.dropOneLow < 0);
  assert.doesNotMatch(JSON.stringify(data), /CGLU|CDR3|\.xlsx|row_id/);
});
test("intersection of complete measurements with four-year responses", () => {
  assert.deepEqual(overlap(32), { low: 0, high: 6 });
  assert.deepEqual(overlap(64), { low: 6, high: 6 });
  assert.deepEqual(overlap(2), { low: 0, high: 2 });
  for (const n of [-1, 65, 1.4, NaN]) assert.throws(() => overlap(n));
});
test("separates censoring, six month eligibility, clinical filters and event at month 24", () => {
  const d = analyzeClearance(
    file(
      { 7: 6, 8: 1 },
      { 7: 6, 8: 0 },
      { 7: 24, 8: 1 },
      { 7: 24, 8: 0 },
      { 7: 24.1 },
      { 7: "", 8: "" },
      { 2: 1 },
      { 2: "" },
      { 1: "I-III" },
      { 10: "other" },
      { 3: 2 },
      { 4: "other" },
      { 6: "SD", 7: "", 8: "" },
    ),
  );
  assert.equal(d.counts.clinical, 7);
  assert.equal(d.counts.responders, 6);
  assert.equal(d.counts.eligible, 3);
  assert.deepEqual(d.persistence, { long: 1, short: 1, unknown: 1, missing: 0, effect: null });
});
test("fixed temporal order, CT and TCR QC, verification and denominator", () => {
  const d = analyzeClearance(
    file(
      { 18: 0 },
      { 20: 1 },
      { 22: 1 },
      { 23: 1 },
      { 23: "" },
      { 24: 0 },
      { 19: 2 },
      { 21: 4 },
      { 25: "linked" },
      { 25: "" },
      { 26: 3 },
      { 27: 6.01 },
      { 28: 0 },
      { 29: 0, 30: 0, 31: "", 32: "" },
      { 30: "" },
      { 30: 0, 31: 0, 32: 0 },
      { 31: "" },
    ),
  );
  assert.deepEqual(d.counts, {
    total: 17,
    clinical: 17,
    responders: 17,
    noFollow: 0,
    earlyEvent: 0,
    earlyCensor: 0,
    landmark: 17,
    invalidPlasma: 4,
    notCleared: 4,
    cleared: 9,
    linkedOnly: 1,
    unverified: 1,
    invalidTcr: 5,
    eligible: 2,
  });
  assert.equal(d.change.missing, 1);
});
test("invalid records fail closed", () => {
  for (const edits of [
    { 30: 21 },
    { 29: "" },
    { 30: 1.2 },
    { 18: "?" },
    { 25: "guess" },
    { 20: "" },
    { 31: -1 },
    { 32: 101 },
    { 31: 0 },
    { 27: "" },
  ]) {
    assert.throws(() => analyzeClearance(file(edits)));
  }
  assert.throws(() => analyzeClearance(file({}, { 0: 1 })));
  assert.throws(() => analyzeClearance(simulation.replace("tcr_m6", "later")));
});
test("bounds match every assignment of censored outcomes including ties", () => {
  const a = [1, 1, 5],
    b = [0, 1, 3];
  for (const u of [[], [1], [0, 1, 2, 3, 4, 5], [1, 1, 1]]) {
    const possible = [];
    for (let mask = 0; mask < 2 ** u.length; mask++) {
      const left = [...a],
        right = [...b];
      for (const [i, v] of u.entries()) (mask & (1 << i) ? left : right).push(v);
      let sum = 0;
      for (const x of left) for (const y of right) sum += x === y ? 0.5 : Number(x > y);
      possible.push(sum / (left.length * right.length));
    }
    assert.deepEqual(aucBounds(a, b, u), { min: Math.min(...possible), max: Math.max(...possible) });
  }
});
test("deterministic discrimination, suppress small groups and count ties", () => {
  const d = analyzeClearance(simulation);
  assert.equal(d.counts.eligible, 28);
  assert.equal(d.persistence.effect.auc, (d.persistence.effect.delta + 1) / 2);
  assert.ok(d.persistence.effect.q >= d.persistence.effect.p);
  assert.deepEqual(analyzeClearance(simulation), d);
  const rows = Array.from({ length: 10 }, (_, i) => (i < 5 ? { 7: 29 } : { 7: 15, 8: 1 }));
  assert.equal(analyzeClearance(file(...rows)).persistence.effect.auc, 0.5);
  assert.equal(analyzeClearance(file(...rows.slice(1))).persistence.effect, null);
});
