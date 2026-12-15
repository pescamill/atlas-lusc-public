import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { analyzeMechanisms, demoPanel, mechanismHeader } from "../src/escape.ts";

function panel(...rows) {
  return [mechanismHeader, ...rows].join("\n");
}
const row = (n, bor = "PD", tissue = "100,1,100,2,0,100,1") =>
  `${n},IV,0,1,407,,${bor},,,,LUSC,1,,,57,,,,${tissue}`;

test("All three measures use the same participants with high clonal burden", () => {
  const a = Array.from({ length: 5 }, (_, i) => row(i + 1));
  const b = Array.from({ length: 5 }, (_, i) => row(i + 6, i ? "PR" : "SD", "100,2,100,1,100,0,1"));
  const result = analyzeMechanisms(panel(...a, ...b), "57");
  assert.equal(result.counts.pd, 5);
  assert.equal(result.counts.other, 5);
  for (const x of Object.values(result.effects)) {
    assert.equal(x.delta, 1);
    assert.equal(x.m, 5);
    assert.equal(x.n, 5);
    assert.ok(x.q >= x.p && x.q <= 1);
  }
  assert.equal(analyzeMechanisms(panel(...a, ...b.slice(1)), "57").effects.excluded, null);
  assert.equal(analyzeMechanisms(demoPanel, "60").counts.desert, 1);
});
test("Missing, unlinked, desert, baseline, exact eligibility and response remain distinct", () => {
  const d = analyzeMechanisms(
    panel(
      row(1).replace("IV,0", "IV,1"),
      row(2).replace("IV,0", "IV,"),
      row(3).replace("407", "other"),
      row(4).replace("57", "56"),
      row(5).replace("LUSC,1", "LUSC,0"),
      row(6, "NE"),
      row(7, "SD", "100,0,100,0,0,0,1"),
      row(8, "PD", "100,1,100,2,,2,1"),
      row(9, "PD", "100,1,100,2,50,50,0"),
      row(10).replace("IV", "I-III"),
      row(11).replace("LUSC", "other"),
      row(12).replace("1,407", "2,407"),
    ),
    "57",
  );
  assert.deepEqual(d.counts, {
    total: 12,
    cutoff: 57,
    target: 6,
    noBaselineNeo: 1,
    lower: 1,
    unlinked: 1,
    incomplete: 1,
    desert: 1,
    unknown: 1,
    pd: 0,
    other: 0,
  });
});
test("Invalid inputs cannot leak through the phenotype classification", () => {
  for (const input of [
    panel(row(1), row(1)),
    panel(`${row(1)},x`),
    panel(row(1, "PD", "100,101,10,1,100,0,1")),
    panel(row(1, "PR", "100,1,10,1,0,100.1,1")),
    panel(row(1, "PR", "100,1,10,1,0,0,2")),
  ])
    assert.throws(() => analyzeMechanisms(input, "57"));
  for (const cut of ["", "0", "-1", "1e2", "2.5"])
    assert.throws(() => analyzeMechanisms(demoPanel, cut));
});
test("Published denominators, contrasts, disjoint strata and control series", () => {
  const d = JSON.parse(readFileSync("spatial/escape.json", "utf8"));
  assert.deepEqual(
    d.su.coverage.map((x) => x.both),
    [66, 36, 9, 0, 0, 0],
  );
  assert.deepEqual(
    d.su.coverage.map((x) => x.dna),
    [309, 155, 34, 5, 1, 0],
  );
  assert.equal(d.su.paired[0].pd, 7);
  assert.deepEqual(d.su.selection, { pdWithRNA: 0, pdWithoutRNA: 7, withRNA: 9, withoutRNA: 25 });
  assert.equal(d.su.checks.other_histology.pd, 7);
  assert.equal(d.su.checks.no_stable.n, 28);
  for (const [i, x] of d.su.difference.entries()) {
    assert.ok(
      Math.abs(x.delta - d.su.paired[0].effects[i].delta + d.su.paired[1].effects[i].delta) < 0.000002,
    );
    assert.ok(x.low < 0 && x.high > 0);
  }
  assert.deepEqual(
    d.regions.map((x) => x.regions),
    [6, 22, 6, 7],
  );
  assert.equal(d.uq.response.n + d.uq.nonresponse.n, 30);
  assert.equal(d.tempus[2], 33);
  assert.equal(new Set(d.digests).size, 6);
});
