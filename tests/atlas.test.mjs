import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { groups, evidence } from "../src/trial.ts";
import { km, at, select, initial, all, parseCsv, header } from "../src/cohort.ts";
import { csv, markdown } from "../src/notebook.ts";

const source = JSON.parse(
  execFileSync("python3", ["auditoria/su2c.py", "--json"], { encoding: "utf8" }),
);
test("Se conservan las siete etapas de la auditoría original", () => {
  const result = select(source, initial);
  assert.deepEqual(
    result.steps.map((s) => s.n),
    [393, 77, 29, 16, 3, 2, 0],
  );
  assert.equal(result.rows.length, 0);
  assert.equal(result.steps[3].missing, 13);
  assert.equal(result.steps[6].missing, 0);
  assert.equal(JSON.stringify(source).includes("SU2CLC"), false);
});
test("S1 y S5 en los escamosos, con faltantes explícitos", () => {
  const a = select(source, all);
  assert.equal(a.rows.length, 77);
  assert.equal(a.rows.filter((x) => x.tmb).length, 57);
  assert.equal(a.rows.filter((x) => x.pfs).length, 70);
  assert.equal(a.rows.filter((x) => x.dor).length, 0);
  assert.equal(a.rows.filter((x) => x.response === "CR" || x.response === "PR").length, 31);
  assert.equal(a.rows.filter((x) => !x.response).length, 4);
  const iv = select(source, { ...all, stage: "IV" });
  assert.equal(iv.rows.length, 29);
  assert.equal(iv.rows.filter((x) => x.tmb).length, 20);
  assert.equal(iv.rows.filter((x) => x.pfs).length, 27);
});
test("Los grupos por TPS particionan a los medidos sin incluir faltantes", () => {
  for (const [stage, n] of [
    ["all", 38],
    ["IV", 16],
  ]) {
    const counts = ["neg", "mid", "high"].map(
      (tps) => select(source, { ...all, stage, tps }).rows.length,
    );
    assert.equal(
      counts.reduce((a, b) => a + b),
      n,
    );
  }
});
test("A2 y figuras 1 y 2A, con denominadores distintos", () => {
  const expected = { neg: [64, 41], mid: [56, 45], high: [47, 22], total: [173, 109] };
  for (const group of Object.keys(groups)) {
    const arms = groups[group];
    assert.deepEqual(
      arms.map((a) => a.cr + a.pr),
      expected[group],
    );
    for (const a of arms) {
      assert.equal(a.n, a.cr + a.pr + a.sd + a.pd + a.ne + a.na);
      assert.equal(+(((a.cr + a.pr) * 100) / a.n).toFixed(1), a.orr);
      assert.equal(a.os.values.length, 5);
      assert.equal(a.pfs.values.length, 5);
      for (const series of [a.os, a.pfs, a.dor]) {
        assert.equal(series.values[3] === null, false);
        const visible = series.values.filter((x) => x !== null);
        assert.deepEqual(
          visible,
          [...visible].sort((a, b) => b - a),
        );
        const risks = series.risk.filter((x) => x !== null);
        assert.deepEqual(
          risks,
          [...risks].sort((a, b) => b - a),
        );
      }
    }
  }
  assert.equal(groups.neg[0].dor.values[1], null);
  assert.equal(groups.neg[0].dor.values[3], 16.8);
  assert.equal(groups.neg[0].dor.median, 6.9);
  assert.equal(groups.total[0].dor.values[1], 30.6);
  assert.equal(groups.total[0].dor.risk[1], 49);
  assert.equal(groups.high[1].pfs.values[4], null);
  assert.equal(groups.total[1].dor.values[4], null);
  assert.equal(groups.total[0].n + groups.total[1].n, 559);
  for (const [idx, missing] of [
    [0, 7],
    [1, 5],
  ]) {
    assert.equal(
      groups.total[idx].n - groups.neg[idx].n - groups.mid[idx].n - groups.high[idx].n,
      missing,
    );
  }
  const m = markdown(evidence("neg", "dor"));
  assert.match(m, /6[,.]9/);
  assert.match(m, /16[,.]8/);
  assert.doesNotMatch(m, /30[,.]6/);
});
test("KM trata los empates, censuras y seguimiento insuficiente", () => {
  const s = km([
    { time: 2, event: false },
    { time: 2, event: true },
    { time: 4, event: true },
    { time: 5, event: false },
  ]);
  assert.deepEqual(
    s.map((p) => [p.time, p.risk, p.events, p.censors, p.s]),
    [
      [2, 4, 1, 1, 0.75],
      [4, 2, 1, 0, 0.375],
      [5, 1, 0, 1, 0.375],
    ],
  );
  assert.equal(at(s, 0)?.s, 1);
  assert.equal(at(s, 2)?.s, 0.75);
  assert.equal(at(s, 5)?.risk, 1);
  assert.equal(at(s, 24), null);
  assert.equal(at([], 24), null);
  assert.equal(at(km([{ time: 1, event: true }]), 24)?.s, 0);
  assert.equal(at(km([{ time: 24, event: false }]), 24)?.s, 1);
  assert.equal(at(km([{ time: 24, event: true }]), 24)?.s, 0);
});
const valid = "1,IV,0,1,407,never,PR,28,0,1";
test("CSV local, TPS en porcentaje y duración solo en respondedores", () => {
  const data = parseCsv(
    `\ufeff${header}\r\n${valid}\r\n2,IV,1,1,407,former,CR,12,1,0\n3,IV,50,2,other,current,PD,,,\n4,IV,,1,407,,,,,\n`,
  );
  assert.equal(select(data, initial).rows.length, 1);
  assert.equal(select(data, { ...all, tps: "mid" }).rows.length, 1);
  assert.equal(select(data, { ...all, tps: "high" }).rows.length, 1);
  assert.equal(select(data, { ...all, tps: "missing" }).rows.length, 1);
  assert.deepEqual(data.rows[0].dor, { time: 28, event: false });
});
test("CSV rechaza duplicados, valores extraños, columnas personales o eventos incompletos", () => {
  for (const row of [
    `${valid}\n${valid}`,
    valid.replace(",PR,", ",SD,"),
    valid.replace("28,0", "28,"),
    valid.replace("28,0", "0,2"),
    valid.replace("IV,0", "IV,101"),
    valid.replace("IV,0", "IV,-1"),
    valid.replace("IV,0", "IV,1e1"),
    `${valid},nombre`,
    valid.replace("28,0", "-3,1"),
    "",
  ]) {
    assert.throws(() => parseCsv(`${header}\n${row}`));
  }
  assert.throws(() => parseCsv(`nombre,${header}\nJuan,${valid}`));
});
test("La exportación CSV es legible, trazable y evita fórmulas", () => {
  const out = csv([{ ...evidence("neg", "dor"), note: "=1+1" }]);
  assert.match(out, /KEYNOTE-407/);
  assert.match(out, /10.1200/);
  assert.ok(!out.includes('"=1+1"'));
});
test("La censura precoz y la duración ausente no se cuentan como fracasos", async () => {
  const { analyze } = await import("../src/cohort.ts");
  const cohort = parseCsv(
    `${header}\n${[
      "1,IV,0,1,407,current,PR,25,0,1",
      "2,IV,0,1,407,never,PR,7,1,0",
      "3,IV,0,1,407,former,CR,24,0,1",
      "4,IV,0,1,407,current,PR,,,1",
      "5,IV,0,1,407,current,CR,24,1,1",
      "6,IV,0,1,407,current,SD,,,0",
    ].join("\n")}`,
  );
  const a = analyze(cohort, initial);
  assert.deepEqual(
    a.counts.map((r) => r[1]),
    ["1", "2", "2", "2"],
  );
  assert.equal(a.point.s, 0.5);
  assert.equal(a.point.risk, 3);
  assert.equal(a.evaluated, 6);
  assert.equal(a.responses, 5);
  assert.match(markdown(analyze(source, initial).report), /No disponible en S1/);
});
test("Las ocho columnas preservan por separado los casos de cuatro años y los porcentajes", () => {
  assert.deepEqual(
    ["neg", "mid", "high", "total"].flatMap((g) => groups[g].map((a) => a.count48)),
    [6, 2, 8, 2, 8, 3, 24, 7],
  );
});
test("Todas las combinaciones de filtros conservan filas y denominadores", async () => {
  const { filters } = await import("../src/cohort.ts");
  let tried = 0;
  function visit(q, keys) {
    if (keys.length) {
      const [key, ...rest] = keys;
      for (const option of Object.keys(filters[key])) visit({ ...q, [key]: option }, rest);
      return;
    }
    const { steps, rows } = select(source, q);
    assert.equal(rows.length, steps.at(-1).n);
    for (let i = 1; i < steps.length; i++) assert.ok(steps[i].n + steps[i].missing <= steps[i - 1].n);
    tried++;
  }
  visit({}, Object.keys(filters));
  assert.equal(tried, 4320);
});

test("Los intervalos de las tasas y el HR de cada panel son distintos", async () => {
  const { survivalPanels } = await import("../src/trial.ts");
  for (const [g, arms] of Object.entries(groups)) {
    for (const m of ["os", "pfs"]) {
      const {
        hr: [ratio, lo, hi],
        ratesCI,
      } = survivalPanels[g][m];
      assert.ok(lo < ratio && ratio < hi);
      const r = evidence(g, m);
      assert.equal(r.rows.at(-1)[2], "Referencia");
      for (const [i, arm] of arms.entries()) {
        const rate = arm[m].values[4],
          ci = ratesCI[i];
        if (rate === null) {
          assert.equal(ci, null);
          assert.equal(r.rows.at(-2)[i + 1], "NR");
        } else assert.ok(ci[0] < rate && rate < ci[1]);
      }
    }
    assert.ok(!evidence(g, "dor").rows.some((r) => r[0].includes("(HR)")));
  }
  assert.deepEqual(evidence("neg", "os").rows.at(-1).slice(1), ["0,83 (0,61–1,13)", "Referencia"]);
  assert.deepEqual(evidence("total", "pfs").rows.at(-2).slice(1), ["6,9–15,6 %", "1,4–7,1 %"]);
});

test("Las 4320 selecciones web reproducen la auditoría sin distribuir registros individuales", async () => {
  const { aggregate, publishedAnalysis, minimum } = await import("../src/aggregate.ts");
  const { analyze, filters } = await import("../src/cohort.ts");
  const data = aggregate(source);
  assert.deepEqual(Object.keys(data), ["kind", "digest", "total", "steps", "paths", "stats"]);
  assert.equal(data.paths.length, 4320);
  assert.equal(data.digest, source.digest);
  assert.doesNotMatch(
    JSON.stringify(data),
    /"(rows|time|curve|event|smoking|tps|pfs|response|stage|regimen|dor|line)":/,
  );
  assert.throws(() => aggregate(parseCsv(`${header}\n${valid}`)));
  const funnel = select(source, initial).steps;
  let published = 0;
  function visit(q, ks) {
    if (ks.length) {
      const [k, ...rest] = ks;
      for (const v of Object.keys(filters[k])) visit({ ...q, [k]: v }, rest);
      return;
    }
    const actual = publishedAnalysis(data, q);
    const { rows, steps } = select(source, q);
    assert.equal(actual.steps.length, steps.length);
    let known = true;
    for (const [i, s] of steps.entries()) {
      known = known && s.label === funnel[i]?.label;
      assert.equal(actual.steps[i].label, s.label);
      assert.equal(actual.steps[i].n, known || s.n === 0 || s.n >= minimum ? s.n : -1);
      assert.equal(actual.steps[i].missing, s.missing === 0 || s.missing >= minimum ? s.missing : -1);
    }
    if (rows.length < minimum) {
      assert.equal(actual.stats, undefined);
      assert.ok(!actual.report.rows.some(([name]) => name.includes("Supervivencia libre")));
    } else {
      published++;
      const { evaluated, responses, tmb, n, events, estimates } = analyze(source, q);
      assert.deepEqual(actual.stats, { evaluated, responses, tmb, n, events, estimates });
    }
  }
  visit({}, Object.keys(filters));
  assert.equal(published, 122);
  assert.equal(Object.keys(data.stats).length, published);
  assert.deepEqual(
    publishedAnalysis(data, initial).steps.map((s) => s.n),
    [393, 77, 29, 16, 3, 2, 0],
  );
});
