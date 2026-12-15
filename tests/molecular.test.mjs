import test from "node:test";
import assert from "node:assert/strict";
import { compare, adjust, analyzePanel, parsePanel, molecularHeader, classify } from "../src/markers.ts";
import { concordance } from "../molecular/follow.mjs";
import summary from "../molecular/summary.json" with { type: "json" };

test("Las comparaciones respetan empates, tamaño mínimo y orden", () => {
  const a = [1, 1, 2, 3, 4],
    b = [2, 1, 2, 5, 5, 6];
  const effect = a.flatMap((x) => b.map((y) => Math.sign(x - y))).reduce((x, y) => x + y, 0) / 30;
  const result = compare(a, b);
  assert.equal(result.delta, effect);
  assert.equal(result.a, 2);
  assert.equal(result.b, 3.5);
  assert.deepEqual(result, compare([...a].reverse(), b));
  assert.equal(compare(b, a).delta, -effect);
  assert.equal(compare([1, 2, 3, 4], b), null);
  const constant = [0, 0, 0, 0, 0];
  assert.equal(compare(constant, constant).p, 1);
  assert.equal(compare(a, constant).delta, 1);
  assert.equal(compare(a, constant).low, 1);
  const h = [0.04, 0.01, 0.03, 1].map((p) => ({ p, q: 1 }));
  adjust(h);
  assert.deepEqual(
    h.map((v) => v.q),
    [0.16 / 3, 0.04, 0.16 / 3, 1],
  );
});
test("Los tiempos y la censura se clasifican según el desenlace", () => {
  const r = { response: "CR", dor: { time: 24, event: false }, pfs: { time: 731, event: true } };
  assert.equal(classify(r, "dor"), "censored");
  assert.equal(classify(r, "responders"), "yes");
  r.dor.event = true;
  assert.equal(classify(r, "dor"), "no");
  r.dor.time = 24.01;
  assert.equal(classify(r, "dor"), "yes");
  r.pfs.time = 730;
  assert.equal(classify(r, "responders"), "no");
  r.response = "SD";
  assert.equal(classify(r, "responders"), "excluded");
  assert.equal(classify(r, "pfs"), "no");
  assert.equal(classify(r, "bor"), "no");
  assert.equal(classify({ response: "PR" }, "dor"), "unknown");
});
const row = (id, terms = {}) =>
  Object.values({
    id,
    stage: "IV",
    tps: 0.9,
    line: 1,
    regimen: 407,
    smoking: "",
    bor: "PR",
    duration: 25,
    event: 0,
    available: 1,
    hist: "LUSC",
    base: 1,
    tmb: 12,
    clonal: 8,
    neo: 0,
    cyto: -0.2,
    ifng: "",
    inflamed: "",
    ...terms,
  }).join(",");
const csv = (...lines) => [molecularHeader, ...lines].join("\n");
test("La plantilla rechaza datos erróneos, faltantes incoherentes y columnas adicionales", () => {
  for (const edit of [
    { tps: 101 },
    { bor: "NE" },
    { event: "" },
    { base: 2 },
    { tmb: -2 },
    { tmb: 7 },
    { neo: "NaN" },
    { ifng: "=X" },
    { hist: "otro" },
    { available: 0 },
    { tps: "1e0" },
  ])
    assert.throws(() => parsePanel(csv(row(1, edit))));
  assert.throws(() => parsePanel(csv(row(1), row(1))));
  assert.throws(() => parsePanel(csv(row(1)).replace("baseline", "name")));
  assert.throws(() => parsePanel(csv(`${row(1)},other`)));
});
test("El análisis local solo compara muestras basales y duración vinculada en la población exacta", () => {
  const text = csv(
    ...Array.from({ length: 10 }, (_, i) =>
      row(200000 + i, i < 5 ? { tmb: 40 } : { duration: 24, event: 1 }),
    ),
    ...[
      { base: 0 },
      { base: "" },
      { tps: "" },
      { stage: "I-III" },
      { regimen: "other" },
      { line: 2 },
      { tps: 1 },
      { hist: "other" },
      { duration: "", event: "" },
      { duration: 24 },
      { bor: "PD", duration: "", event: "" },
    ].map((opt, i) => row(30 + i, opt)),
  );
  const data = analyzePanel(parsePanel(text), true);
  assert.deepEqual(data.funnel, [21, 20, 19, 18, 17, 16, 15]);
  const [c] = data.contrasts;
  assert.equal(c.eligible, 14);
  assert.equal(c.unknown, 1);
  assert.equal(c.censored, 1);
  assert.equal(c.classified, 12);
  assert.equal(c.tests[0].paired, 10);
  assert.equal(c.tests[0].result.delta, 1);
  assert.equal(c.tests[2].result.delta, 0);
  assert.equal(c.tests[4].result, null);
  assert.doesNotMatch(JSON.stringify(data), /200000|row_id|scores/);
});
test("Concordancia sin tiempos iguales ni censuras anteriores", () => {
  const s = [
    { time: 1, event: false, score: 9 },
    { time: 2, event: true, score: 1 },
    { time: 2, event: true, score: 3 },
    { time: 3, event: false, score: 3 },
  ];
  assert.deepEqual(concordance(s), { pairs: 2, c: 0.75 });
  assert.equal(concordance(s.slice(0, 3)), null);
});
test("Referencia pública sin filas individuales ni estimaciones para grupos insuficientes", () => {
  assert.deepEqual(summary.funnel, [393, 77, 29, 16, 3, 2, 0]);
  assert.equal(summary.comparisons, 18);
  assert.equal(summary.contrasts.length, 22);
  for (const c of summary.contrasts) {
    assert.equal(c.classified + c.unknown + c.censored, c.eligible);
    assert.equal(c.tests.length, 6);
    for (const t of c.tests) {
      assert.ok(t.measured >= t.paired && t.paired <= c.classified);
      if (c.endpoint !== "bor" || c.group === "negative" || c.group === "negativeIV")
        assert.equal(t.result, null);
      if (t.result) {
        assert.equal(t.result.m + t.result.n, t.paired);
        assert.ok(t.result.m >= 5 && t.result.n >= 5 && t.result.q >= t.result.p);
      }
    }
  }
  const neo = summary.contrasts.find((c) => c.group === "nsclc" && c.endpoint === "bor").tests[2].result;
  assert.deepEqual([neo.m, neo.n, neo.a, neo.b], [10, 39, 137, 34]);
  assert.ok(summary.follow.every((f) => f.n === 21 && f.events === 13 && f.low < 0.5 && f.high > 0.5));
  assert.doesNotMatch(
    JSON.stringify(summary),
    /SU2CLC|row_id|scores|Harmonized|"(rows|id|time|event|response|tps)":/,
  );
});

test("La solicitud descargable incluye el cruce molecular y coincide con el archivo", async () => {
  const { requestText } = await import("../src/landmark.ts");
  const { readFileSync } = await import("node:fs");
  assert.equal(requestText.trim(), readFileSync("KEYNOTE-407-request.txt", "utf8").trim());
  assert.match(requestText, /clonal neoantigen/);
});
