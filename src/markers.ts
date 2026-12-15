import { header, parseCsv, type Follow } from "./cohort.ts";

export const markers = {
  tmb: "Carga mutacional total",
  clonal: "Carga mutacional clonal",
  neo: "Neoantígenos clonales",
  cyto: "Firma citotóxica",
  ifng: "Firma de IFN-γ",
  inflamed: "Inflamación de células T",
};
type Marker = keyof typeof markers;
export const keys = Object.keys(markers) as Marker[];
type Scores = Partial<Record<Marker, number>>;
type Row = {
  squamous: boolean;
  adeno?: boolean;
  iv: boolean;
  tps: number | null;
  first: boolean;
  triplet: boolean;
  response: string | null;
  dor: Follow | null;
  pfs: Follow | null;
  scores: Scores;
};
export const endpoints = {
  responders: "SLP en respondedores",
  pfs: "SLP en toda la selección",
  bor: "Respuesta objetiva",
  dor: "Duración de respuesta",
};
export const groups = {
  exact: "LUSC · IV inicial · TPS < 1 % · 1.ª línea 407",
  negativeIV: "LUSC · IV inicial · TPS < 1 %",
  negative: "LUSC · TPS < 1 %",
  stageIV: "LUSC · IV inicial",
  lusc: "Todo LUSC",
  rest: "Sin casos LUSC · TPS < 1 % · sensibilidad",
  adeno: "Adenocarcinoma · TPS < 1 % · sensibilidad",
  nsclc: "CPNM · TPS < 1 % · todas las histologías",
};
type Endpoint = keyof typeof endpoints;
type Group = keyof typeof groups;
export const molecularHeader = `${header},histology,baseline,${keys.join(",")}`;
export function parsePanel(text: string): Row[] {
  const lines = text
    .replace(/^\uFEFF/, "")
    .trimEnd()
    .split(/\r?\n/);
  if (lines.shift() !== molecularHeader || !lines.length || lines.length > 2000)
    throw Error("Usa la plantilla molecular con 1 a 2 000 filas.");
  const panel = lines.map((line, i) => {
    const cells = line.split(",").map((x) => x.trim());
    const [hist, base, ...values] = cells.slice(10);
    if (
      values.length !== keys.length ||
      !["LUSC", "other", ""].includes(hist ?? "") ||
      !["0", "1", ""].includes(base ?? "")
    )
      throw Error(`Fila ${i + 2} · Revisa histología, muestra basal y número de columnas.`);
    const scores: Scores = {};
    for (const [j, k] of keys.entries()) {
      const v = values[j];
      if (!v) continue;
      const n = Number(v);
      if (
        !/^-?(0|[1-9]\d*)(\.\d+)?$/.test(v) ||
        Math.abs(n) > 1e9 ||
        (j < 3 && (!Number.isInteger(n) || n < 0))
      )
        throw Error(`Fila ${i + 2} · Valor no válido en ${k}.`);
      scores[k] = n;
    }
    if (scores.tmb !== undefined && (cells[9] === "0" || (scores.clonal ?? 0) > scores.tmb))
      throw Error(`Fila ${i + 2} · TMB incoherente.`);
    return {
      clinical: cells.slice(0, 10).join(","),
      squamous: hist === "LUSC",
      scores: base === "1" ? scores : {},
    };
  });
  const data = parseCsv([header, ...panel.map((p) => p.clinical)].join("\n"));
  return data.rows.map((r, i) => ({
    scores: required(panel[i]).scores,
    squamous: required(panel[i]).squamous,
    iv: r.stage === "IV",
    first: r.line === 1,
    triplet: r.regimen === "407",
    response: r.response,
    tps: r.tps,
    dor: r.dor,
    pfs: null,
  }));
}
function random(seed: number) {
  let s = seed;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
function required<T>(value: T | undefined): T {
  if (value === undefined) throw Error("Índice de análisis fuera de rango.");
  return value;
}
const ascending = (a: number, b: number) => a - b;
function median(x: number[]) {
  const i = Math.floor(x.length / 2);
  return (required(x[i]) + required(x[x.length - 1 - i])) / 2;
}
// Cliff's delta. The pooled midranks also give an O(n) permutation statistic.
export function compare(left: number[], right: number[]) {
  const a = [...left].sort(ascending),
    b = [...right].sort(ascending);
  const m = a.length,
    n = b.length;
  if (m < 5 || n < 5) return null;
  const pool = [...a, ...b].sort(ascending);
  const ranks = new Map<number, number>();
  for (let i = 0; i < pool.length; ) {
    let j = i + 1;
    while (j < pool.length && pool[i] === pool[j]) j++;
    ranks.set(required(pool[i]), i + j + 1); // doubled, 1-based average rank
    i = j;
  }
  const weights = pool.map((v) => required(ranks.get(v)) - (pool.length + 1));
  const observed = a.reduce((s, x) => s + required(ranks.get(x)) - (pool.length + 1), 0);
  const rng = random(4072026);
  let hits = 0;
  for (let r = 0; r < 9999; r++) {
    let sum = 0;
    for (let i = 0; i < m; i++) {
      const j = i + Math.floor(rng() * (pool.length - i));
      const pick = required(weights[j]);
      weights[j] = required(weights[i]);
      weights[i] = pick;
      sum += pick;
    }
    if (Math.abs(sum) >= Math.abs(observed)) hits++;
  }
  // Resample people separately within outcome groups. The original order is sorted.
  const x = new Uint32Array(m),
    y = new Uint32Array(n);
  function sample(counts: Uint32Array) {
    counts.fill(0);
    for (let i = 0; i < counts.length; i++) {
      const j = Math.floor(rng() * counts.length);
      counts[j] = required(counts[j]) + 1;
    }
  }
  const boot = [];
  for (let r = 0; r < 2000; r++) {
    sample(x);
    sample(y);
    let score = 0,
      j = 0,
      k = 0,
      below = 0,
      atMost = 0;
    for (let i = 0; i < m; i++) {
      while (j < n && required(b[j]) < required(a[i])) below += required(y[j++]);
      while (k < n && required(b[k]) <= required(a[i])) atMost += required(y[k++]);
      score += required(x[i]) * (below + atMost - n);
    }
    boot.push(score / (m * n));
  }
  boot.sort(ascending);
  return {
    m,
    n,
    a: median(a),
    b: median(b),
    delta: observed / (m * n),
    low: required(boot[49]),
    high: required(boot[1949]),
    p: (hits + 1) / 10000,
    q: 1,
  };
}
export function adjust(results: { p: number; q: number }[]) {
  const ordered = [...results].sort((a, b) => a.p - b.p);
  let q = 1;
  for (let i = ordered.length - 1; i >= 0; i--) {
    const item = required(ordered[i]);
    q = Math.min(q, (item.p * ordered.length) / (i + 1));
    item.q = q;
  }
}
export function classify(r: Row, endpoint: Endpoint) {
  const confirmed = r.response === "CR" || r.response === "PR";
  if (endpoint === "bor")
    return confirmed ? "yes" : r.response === "PD" || r.response === "SD" ? "no" : "unknown";
  if (endpoint !== "pfs" && !confirmed) return "excluded";
  const d = endpoint === "dor" ? r.dor : r.pfs;
  if (!d) return "unknown";
  if (d.time > (endpoint === "dor" ? 24 : 730)) return "yes";
  return d.event ? "no" : "censored";
}
function contrast(rows: Row[], group: Group, endpoint: Endpoint) {
  const labels = rows.map((r) => classify(r, endpoint));
  const count = (key: string) => labels.filter((v) => v === key).length;
  const tests = keys.map((marker) => {
    const left: number[] = [],
      right: number[] = [];
    let measured = 0;
    rows.forEach((r, i) => {
      const v = r.scores[marker];
      if (v === undefined || labels[i] === "excluded") return;
      measured++;
      if (labels[i] === "yes") left.push(v);
      if (labels[i] === "no") right.push(v);
    });
    return { marker, measured, paired: left.length + right.length, result: compare(left, right) };
  });
  return {
    group,
    endpoint,
    total: rows.length,
    eligible: rows.length - count("excluded"),
    unknown: count("unknown"),
    censored: count("censored"),
    classified: count("yes") + count("no"),
    tests,
  };
}
export function analyzePanel(rows: Row[], local: boolean) {
  const lusc = rows.filter((r) => r.squamous);
  const stageIV = lusc.filter((r) => r.iv);
  const tps = stageIV.filter((r) => r.tps !== null);
  const neg = (r: Row) => r.tps !== null && r.tps < 1;
  const negativeIV = tps.filter(neg);
  const first = negativeIV.filter((r) => r.first);
  const exact = first.filter((r) => r.triplet);
  const funnel = [rows, lusc, stageIV, tps, negativeIV, first, exact].map((g) => g.length);
  const contrasts = [contrast(exact, "exact", "dor")];
  if (!local) {
    const populations = {
      negativeIV,
      negative: lusc.filter(neg),
      stageIV,
      lusc,
      nsclc: rows.filter(neg),
      rest: rows.filter((r) => !r.squamous && neg(r)),
      adeno: rows.filter((r) => r.adeno && neg(r)),
    };
    for (const [group, pop] of Object.entries(populations))
      for (const end of ["responders", "pfs", "bor"] as const)
        contrasts.push(contrast(pop, group as Group, end));
  }
  const results = contrasts.flatMap((c) => c.tests.flatMap((t) => t.result ?? []));
  adjust(results);
  return { funnel, contrasts, comparisons: results.length };
}
export type Analysis = ReturnType<typeof analyzePanel>;
export type Contrast = Analysis["contrasts"][number];
