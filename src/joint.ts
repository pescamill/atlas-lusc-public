import { classify, parsePanel, molecularHeader } from "./markers.ts";

export type Pair = { neo: number; immune: number };
type Endpoint = "yes" | "no" | "unknown" | "censored";
type Input = { neo: number | null; immune: number | null; outcome: Endpoint };
type Observation = Pair & { outcome: Endpoint };
type Labelled = Pair & { outcome: "yes" | "no" };

// Average tied ranks, doubled to keep the joint ordering exact.
export function ranks(x: number[]) {
  const order = x.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v);
  const result = new Float64Array(x.length);
  for (let start = 0; start < x.length; ) {
    let end = start + 1;
    while (end < x.length && order[start]?.v === order[end]?.v) end++;
    for (let j = start; j < end; j++) {
      const item = order[j];
      if (item) result[item.i] = start + end + 1;
    }
    start = end;
  }
  return result;
}
export function correlation(pairs: Pair[]) {
  if (pairs.length < 10) return null;
  const a = ranks(pairs.map((t) => t.neo)),
    b = ranks(pairs.map((t) => t.immune));
  let ab = 0,
    aa = 0,
    bb = 0;
  for (const [i, v] of a.entries()) {
    const x = v - a.length - 1,
      y = Number(b[i]) - b.length - 1;
    aa += x * x;
    bb += y * y;
    ab += x * y;
  }
  return aa && bb ? ab / Math.sqrt(aa * bb) : null;
}

export const measures = {
  neo: "Neoantígenos",
  immune: "Actividad citotóxica",
  joint: "Ambos altos · mínimo de rangos",
  average: "Sensibilidad · promedio de rangos",
  vsNeo: "Cambio frente a neoantígenos",
  vsImmune: "Cambio frente a actividad",
};
const keys = Object.keys(measures) as (keyof typeof measures)[];
function effects(rows: Labelled[], m: number) {
  const n = rows.length - m;
  function delta(r: Float64Array) {
    let sum = 0;
    for (let i = 0; i < m; i++) sum += Number(r[i]);
    return (sum - m * (m + n + 1)) / (m * n);
  }
  const a = ranks(rows.map((t) => t.neo)),
    b = ranks(rows.map((t) => t.immune));
  const neo = delta(a),
    immune = delta(b);
  const joint = delta(ranks(rows.map((_, i) => Math.min(Number(a[i]), Number(b[i])))));
  const average = delta(ranks(rows.map((_, i) => Number(a[i]) + Number(b[i]))));
  return { neo, immune, joint, average, vsNeo: joint - neo, vsImmune: joint - immune };
}
export function jointAnalysis(rows: Input[]) {
  const paired: Observation[] = [];
  for (const { neo, immune, outcome } of rows) {
    if (neo === null || immune === null) continue;
    if (!Number.isFinite(neo) || !Number.isFinite(immune) || neo < 0) throw Error("Medición no válida.");
    paired.push({ neo, immune, outcome });
  }
  const yes: Labelled[] = [],
    no: Labelled[] = [];
  for (const { neo, immune, outcome } of paired) {
    if (outcome === "yes" || outcome === "no")
      (outcome === "yes" ? yes : no).push({ neo, immune, outcome });
  }
  const info = {
    total: rows.length,
    dna: rows.filter((r) => r.neo !== null).length,
    rna: rows.filter((r) => r.immune !== null).length,
    both: paired.length,
    known: yes.length + no.length,
    censored: paired.filter((r) => r.outcome === "censored").length,
    missing: paired.filter((r) => r.outcome === "unknown").length,
    rho: correlation(paired),
  };
  if (Math.min(yes.length, no.length) < 5) return { ...info, estimate: null };
  // Sort first for reproducibility even when the input file is reordered.
  const byMarker = (a: Pair, b: Pair) => a.neo - b.neo || a.immune - b.immune;
  yes.sort(byMarker);
  no.sort(byMarker);
  const point = effects([...yes, ...no], yes.length);
  let seed = 40711;
  function draw(group: Labelled[]) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const obs = group[Math.floor((seed / 4294967296) * group.length)];
    if (!obs) throw Error("Grupo vacío.");
    return obs;
  }
  // Preserve within-person pairing and group sizes. Refit ranks in every replicate.
  const boot = Array.from({ length: 2000 }, () =>
    effects([...yes.map(() => draw(yes)), ...no.map(() => draw(no))], yes.length),
  );
  const values = keys.map((key) => {
    const sorted = boot.map((d) => d[key]).sort((a, b) => a - b);
    return { key, value: point[key], low: Number(sorted[49]), high: Number(sorted[1949]) };
  });
  return { ...info, estimate: { m: yes.length, n: no.length, values } };
}
export type Joint = ReturnType<typeof jointAnalysis>;

// The same person must use the same synthetic key across the two files.
export function independent(files: string[]) {
  if (files.length < 1 || files.length > 2) throw Error("Elige una o dos cohortes.");
  const seen = new Set<number>();
  const parsed = files.map((text) => {
    const rows = parsePanel(text);
    const lines = text.trimEnd().split(/\r?\n/).slice(1);
    for (const line of lines) {
      const id = Number(line.split(",")[0]?.trim());
      if (!id || seen.has(id))
        throw Error("Hay claves compartidas. Verifica el solapamiento entre cohortes.");
      seen.add(id);
    }
    return rows;
  });
  return parsed.map((rows) => {
    const target = rows.filter(
      (r) => r.squamous && r.iv && r.tps !== null && r.tps < 1 && r.first && r.triplet,
    );
    const study: Input[] = [];
    for (const r of target) {
      const outcome = classify(r, "dor");
      if (outcome !== "excluded")
        study.push({ neo: r.scores.neo ?? null, immune: r.scores.cyto ?? null, outcome });
    }
    return { origin: rows.length, target: target.length, analysis: jointAnalysis(study) };
  });
}
export { molecularHeader };
