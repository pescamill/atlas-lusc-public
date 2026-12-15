import test from "node:test";
import assert from "node:assert/strict";
import { correlation, independent, jointAnalysis, molecularHeader } from "../src/joint.ts";
import joint from "../molecular/joint.json" with { type: "json" };

test("Las dos mediciones siempre proceden de la misma persona", () => {
  const sample = Array.from({ length: 12 }, (_, i) => ({
    neo: i < 6 ? i : null,
    immune: i < 6 ? null : i,
    outcome: i < 6 ? "yes" : "no",
  }));
  const r = jointAnalysis(sample);
  assert.equal(r.both, 0);
  assert.equal(r.known, 0);
  assert.equal(r.rho, null);
  assert.equal(r.estimate, null);
  assert.throws(() => jointAnalysis([{ neo: NaN, immune: 1, outcome: "yes" }]));
});

test("Rangos con empates, inversión de orden y valores constantes", () => {
  const sample = Array.from({ length: 10 }, (_, i) => ({
    neo: i % 2,
    immune: 1 - (i % 2),
    outcome: i % 2 ? "yes" : "no",
  }));
  assert.equal(correlation(sample), -1);
  assert.equal(correlation(sample.slice(1)), null);
  assert.equal(correlation(sample.map((r) => ({ ...r, neo: 0 }))), null);
  const a = jointAnalysis(sample);
  assert.deepEqual(
    a.estimate.values.map((t) => t.value),
    [1, -1, 0, 0, -1, 1],
  );
  assert.deepEqual(a, jointAnalysis([...sample].reverse()));
  assert.equal(jointAnalysis(sample.slice(1)).estimate, null);
});

test("Remuestreo emparejado y mejoras con ambas medidas", () => {
  const sample = Array.from({ length: 15 }, (_, i) => ({
    neo: i < 5 ? 3 : i < 10 ? 1 : 6,
    immune: i < 5 ? 3 : i < 10 ? 6 : 1,
    outcome: i < 5 ? "yes" : "no",
  }));
  const a = jointAnalysis(sample).estimate;
  assert.deepEqual(
    a.values.map((t) => t.value),
    [0, 0, 1, 0, 1, 1],
  );
  assert.ok(a.values.every((t) => t.high >= t.low && Number.isFinite(t.high)));
});

const file = (start) =>
  [
    molecularHeader,
    ...Array.from(
      { length: 10 },
      (_, i) => `${start + i},IV,0,1,407,,PR,${i < 5 ? "24.1,0" : "24,1"},,LUSC,1,,,${i},${i},,`,
    ),
  ].join("\n");
test("No se mezclan series ni se admiten duplicados entre archivos", () => {
  const a = file(1),
    b = file(11);
  assert.throws(() => independent([a, a]), /compartidas/);
  assert.throws(() => independent([a, b.replace("11,IV", "1.0,IV")]), /compartidas/);
  assert.throws(() => independent([a, b, file(21)]));
  const reports = independent([a, b]);
  assert.equal(reports.length, 2);
  assert.equal(reports[0].analysis.estimate.m, 5);
  assert.equal(reports[1].analysis.estimate.n, 5);
  assert.doesNotMatch(JSON.stringify(reports), /row_id|scores|PR|baseline/);
});

test("DOR estricta, muestras basales, pérdidas y población clínica", () => {
  const extra = ["24,0", "24,1", ",", "30,1", "31,0"].map(
    (dor, i) => `${100 + i},IV,${i === 3 ? "1" : "0"},1,407,,PR,${dor},,LUSC,${i === 4 ? 0 : 1},,,4,3,,`,
  );
  const [r] = independent([[file(1), ...extra].join("\n")]);
  assert.deepEqual(
    [r.origin, r.target, r.analysis.total, r.analysis.both, r.analysis.known],
    [15, 14, 14, 13, 11],
  );
  assert.equal(r.analysis.censored, 1);
  assert.equal(r.analysis.missing, 1);
  assert.equal(r.analysis.estimate.n, 6);
});

test("Datos publicados sin filas personales y sin validación atribuida a SU2C", () => {
  const [m, c, s] = joint.studies;
  assert.deepEqual(
    [m.all.total, m.all.both, m.sq.both, m.negative.both, m.flagged.known],
    [61, 51, 21, 2, 15],
  );
  assert.equal(m.flagged.estimate, null);
  assert.equal(m.sq.estimate.values[2].value, -8 / 90);
  assert.equal(c.negative, null);
  assert.deepEqual([c.all.total, c.all.both, c.sq.both, joint.coverage.panelRNA], [64, 13, 0, 5]);
  assert.deepEqual([s.all.both, s.sq.both, s.negative.both], [66, 11, 1]);
  assert.ok(joint.studies.every((st) => !st.negative?.estimate));
  assert.doesNotMatch(
    JSON.stringify(joint),
    /OB_pat|Pt\d+|SU2CLC|PatientID|row_id|Sample_ID|response|participant/i,
  );
});
