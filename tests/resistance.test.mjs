import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  analyzeResistance,
  compareCells,
  difference,
  directHeader,
  mock,
  phenotype,
  template,
} from "../src/resistance.ts";

test("2% compartment boundary distinguishes stromal exclusion from desert", () => {
  assert.equal(phenotype(100, 2, 100, 0), "infiltrated");
  assert.equal(phenotype(100, 1, 100, 2), "excluded");
  assert.equal(phenotype(100, 1, 100, 1), "desert");
  assert.throws(() => phenotype(100, 101, 100, 0));
  assert.throws(() => phenotype(100, 0, 0, 0));
});
test("Clinical eligibility precedes clonal and spatial linkage; PD, SD and NE stay distinct", () => {
  const row = (id) => `${id},IV,0,1,407,,PD,,,,LUSC,1,,,57,,,,100,1,100,2`;
  const csv = [
    directHeader,
    row(1),
    row(2).replace(",57,", ",56,").replace(",PD,", ",SD,"),
    row(3).replace(",PD,", ",NE,"),
    row(4).replace("IV,0", "IV,1"),
    row(5).replace("IV,0", "IV,"),
    row(6).replace(",407,", ",other,"),
    row(7).replace("LUSC,1", "LUSC,0"),
    row(8).replace("100,1,100,2", ",,,"),
    row(9).replace(",PD,", ",CR,").replace("100,1,100,2", "100,2,100,2"),
    row(10).replace("IV", "I-III"),
    row(11).replace("LUSC", "other"),
    row(12).replace(",1,407", ",2,407"),
  ].join("\n");
  const d = analyzeResistance(csv, "57");
  assert.deepEqual(d.audit, { total: 12, target: 6, noNeo: 1, noTissue: 1, linked: 4, cutoff: 57 });
  assert.equal(d.rows[0].pd, 1);
  assert.equal(d.rows[0].unknown, 1);
  assert.equal(d.rows[1].response, 1);
  assert.equal(d.rows[3].sd, 1);
  assert.ok(d.results.every((x) => x.effect === null));
  for (const bad of [
    csv.replace("100,1,100,2", "100,,100,2"),
    `${csv}\n${row(1)}`,
    csv.replace("100,1,100,2", "100,1,100,=1"),
  ])
    assert.throws(() => analyzeResistance(bad, "57"));
  assert.throws(() => analyzeResistance(csv));
});
test("Unknown outcomes span all binary completions and burden modifies the contrast", () => {
  const a = { pd: 2, sd: 4, response: 5, unknown: 3 },
    b = { pd: 4, sd: 2, response: 1, unknown: 4 };
  const d = compareCells(a, b),
    values = [];
  for (let i = 0; i <= 3; i++) for (let j = 0; j <= 4; j++) values.push((2 + i) / 14 - (4 + j) / 11);
  assert.equal(d.min, Math.min(...values));
  assert.equal(d.max, Math.max(...values));
  const r = analyzeResistance(mock).results;
  assert.equal(r[2].effect.delta, r[0].effect.delta - r[1].effect.delta);
  assert.equal(r[2].effect.min, r[0].effect.min - r[1].effect.max);
  assert.equal(r[2].effect.max, r[0].effect.max - r[1].effect.min);
  assert.equal(difference(0, 4, 5, 5), null);
  assert.ok(difference(0, 5, 5, 5).low >= -1 - 1e-12);
});
test("Sponsorship data use separate arms and never turn suppressed counts into zero", () => {
  const control = mock
    .split("\n")
    .slice(1)
    .map((v) => v.replace("407,", "control,"))
    .join("\n");
  const combined = analyzeResistance(`${mock}\n${control}`);
  assert.equal(combined.results.length, 6);
  assert.deepEqual(combined.results[0].effect, combined.results[3].effect);
  for (const s of [
    template,
    mock.replace("12,4", "<15,4"),
    mock.replace("12,4", "-1,4"),
    mock.replace("excluded", "desert"),
    mock.replace("407,", "control,"),
  ])
    assert.throws(() => analyzeResistance(s));
});
test("Frozen public audit preserves plotted denominators, study separation and privacy", () => {
  const raw = readFileSync("spatial/resistance.json", "utf8");
  assert.doesNotMatch(raw, /row_id|Harmonized|SU2CLC|sample_id|\.xlsx|\/Users\//i);
  const { keynote, tissue, rna } = JSON.parse(raw);
  assert.deepEqual(
    keynote.map((a) => a.negative.map((x) => [x.response, x.n])),
    [
      [
        [16, 28],
        [17, 25],
      ],
      [
        [13, 31],
        [15, 27],
      ],
    ],
  );
  assert.equal(
    keynote.flatMap((a) => a.plotted).reduce((n, r) => n + r.n, 0),
    311,
  );
  assert.deepEqual(
    tissue.map((g) => g.reduce((n, r) => n + r.PD + r.SD + r.OR, 0)),
    [144, 117],
  );
  const first = difference(26, 63, 4, 31),
    second = difference(10, 30, 12, 40);
  assert.ok(first.low > 0 && second.low < 0 && second.high > 0);
  assert.equal(new Set([...rna.excluded, ...rna.infiltrated]).size, 40);
  assert.equal(rna.tests[0].n, 36);
  assert.equal(rna.tests[0].cases, 7);
  assert.equal(rna.tests.at(-1).n, 0);
  assert.ok(rna.difference.low < 0 && rna.difference.high > 0);
  assert.ok(rna.tests.every((t) => (t.result ? t.result.q >= t.result.p : t.cases === null)));
});
