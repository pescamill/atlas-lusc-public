import { ranks } from "./joint.ts";
import { classify, parsePanel, molecularHeader, compare, adjust } from "./markers.ts";
export { molecularHeader };
export const regionHeader =
  "row_id,region_id,baseline,tumor_mm2,stroma_mm2,tumor_cd8,stroma_cd8,tumor_active_cd8";

type Region = { ta: number; sa: number; t: number; s: number; active: number };
function parseRegions(text: string, ids: Set<number>) {
  const lines = text
    .replace(/^\uFEFF/, "")
    .trimEnd()
    .split(/\r?\n/);
  if (lines.shift() !== regionHeader || !lines.length || lines.length > 20000)
    throw Error("Usa la plantilla espacial con 1 a 20 000 regiones.");
  const seen = new Set<string>();
  const tissue = new Map<number, Region[]>();
  let after = 0;
  for (const [i, line] of lines.entries()) {
    const row = line.split(",").map((v) => v.trim());
    function field(j: number, count = true, min = 0, max = 1e9) {
      const raw = row[j] ?? "";
      const n = Number(raw);
      if (
        !/^(0|[1-9]\d*)(\.\d+)?$/.test(raw) ||
        n < min ||
        n > max ||
        (count && !Number.isSafeInteger(n))
      )
        throw Error(`Región, fila ${i + 2} · Revisa la columna ${j + 1}.`);
      return n;
    }
    const id = field(0, true, 1, Number.MAX_SAFE_INTEGER),
      roi = field(1, true, 1);
    if (row.length !== 8 || !ids.has(id))
      throw Error(`Fila ${i + 2} · Columnas incorrectas o persona sin enlace.`);
    const key = `${id}/${roi}`;
    if (seen.has(key)) throw Error("Región repetida para la misma persona.");
    seen.add(key);
    const base = field(2, true, 0, 1);
    const reg = {
      ta: field(3, false, 1e-8),
      sa: field(4, false, 1e-8),
      t: field(5),
      s: field(6),
      active: field(7),
    };
    if (reg.active > reg.t) throw Error("La población activa excede el total CD8 tumoral.");
    if (!base) {
      after++;
      continue;
    }
    const list = tissue.get(id) ?? [];
    list.push(reg);
    tissue.set(id, list);
  }
  return { tissue, after, regions: seen.size };
}

export function pool(regions: Region[]) {
  const total = regions.reduce(
    (p, r) => ({
      ta: p.ta + r.ta,
      sa: p.sa + r.sa,
      t: p.t + r.t,
      s: p.s + r.s,
      active: p.active + r.active,
    }),
    { ta: 0, sa: 0, t: 0, s: 0, active: 0 },
  );
  if (!total.ta || !total.sa || total.t + total.s === 0) return null;
  const tumor = total.t / total.ta,
    stroma = total.s / total.sa;
  return { access: tumor / (tumor + stroma), activation: total.active / total.ta };
}

type Outcome = "yes" | "no" | "unknown" | "censored";
// For fixed scores, the sum of positive ranks is minimized (maximized) by assigning
// the k lowest (highest) unresolved scores to DOR >24. Search every possible k.
export function bounds(scores: number[], labels: Outcome[]) {
  if (scores.length !== labels.length || !scores.every(Number.isFinite))
    throw Error("Contraste inválido.");
  let initial = 0,
    m = 0,
    n = 0;
  const free: number[] = [];
  for (const [i, v] of ranks(scores).entries()) {
    if (labels[i] === "yes") {
      initial += v;
      m++;
    } else if (labels[i] === "no") n++;
    else free.push(v);
  }
  if (!m || !n) return null;
  free.sort((a, b) => a - b);
  let small = initial,
    large = initial,
    lo = 1,
    hi = -1;
  for (let k = 0; k <= free.length; k++) {
    const a = m + k,
      b = scores.length - a;
    const delta = (sum: number) => (sum - a * (scores.length + 1)) / (a * b);
    lo = Math.min(lo, delta(small));
    hi = Math.max(hi, delta(large));
    small += free[k] ?? 0;
    large += free[free.length - k - 1] ?? 0;
  }
  return { lo, hi };
}
export const features = {
  neo: "Neoantígenos clonales",
  access: "Acceso CD8 al tumor",
  activation: "CD8 GZB+ en tumor",
  triple: "Mínimo de los tres rangos",
  mean: "Media de los tres rangos",
};
type Point = { neo: number; access: number; activation: number; label: Outcome };
function estimate(data: Point[]) {
  const labels = data.map((d) => d.label);
  const neo = data.map((d) => d.neo),
    access = data.map((d) => d.access),
    activation = data.map((d) => d.activation);
  const a = ranks(neo),
    b = ranks(access),
    c = ranks(activation);
  const triple = data.map((_, i) => Math.min(Number(a[i]), Number(b[i]), Number(c[i])) / 2);
  const mean = data.map((_, i) => (Number(a[i]) + Number(b[i]) + Number(c[i])) / 6);
  const inputs = { neo, access, activation, triple, mean };
  const tests = (Object.keys(inputs) as (keyof typeof inputs)[]).map((key) => {
    const x = inputs[key],
      yes = x.filter((_, i) => labels[i] === "yes"),
      no = x.filter((_, i) => labels[i] === "no");
    const result = compare(yes, no);
    return { key, result, limits: result ? bounds(x, labels) : null };
  });
  adjust(tests.flatMap((t) => t.result ?? []));
  return tests;
}

export function integrate(panel: string, regions: string) {
  const cases = parsePanel(panel);
  const keys = panel
    .replace(/^\uFEFF/, "")
    .trimEnd()
    .split(/\r?\n/)
    .slice(1)
    .map((line) => Number(line.split(",")[0]));
  const { tissue, after, regions: total } = parseRegions(regions, new Set(keys));
  const audit = {
    input: cases.length,
    regions: total,
    nonbaseline: after,
    target: 0,
    responders: 0,
    noNeo: 0,
    noTissue: 0,
    noCD8: 0,
    paired: 0,
    multiple: 0,
    censored: 0,
    missing: 0,
    known: 0,
  };
  const data: Point[] = [];
  cases.forEach((r, i) => {
    if (!r.squamous || !r.iv || r.tps === null || r.tps >= 1 || !r.first || !r.triplet) return;
    audit.target++;
    const label = classify(r, "dor");
    if (label === "excluded") return;
    audit.responders++;
    const neo = r.scores.neo;
    if (neo === undefined) {
      audit.noNeo++;
      return;
    }
    const fields = tissue.get(Number(keys[i]));
    if (!fields) {
      audit.noTissue++;
      return;
    }
    const spatial = pool(fields);
    if (!spatial) {
      audit.noCD8++;
      return;
    }
    audit.paired++;
    if (fields.length > 1) audit.multiple++;
    if (label === "censored") audit.censored++;
    else if (label === "unknown") audit.missing++;
    else audit.known++;
    data.push({ neo, label, ...spatial });
  });
  return { audit, tests: estimate(data) };
}
export type Integrated = ReturnType<typeof integrate>;

export function example() {
  const cases = [molecularHeader],
    regions = [regionHeader];
  for (let i = 1; i <= 32; i++) {
    const d = i > 28 ? (i % 2 ? "18,0" : ",") : i % 2 ? "28,0" : "16,1";
    cases.push(`${i},IV,0,1,407,,PR,${d},,LUSC,1,,,${(i * 13) % 37},,,`);
    for (let j = 1; j <= 2; j++) {
      const t = 10 + ((i * 7 + j * 11) % 30);
      regions.push(`${i},${j},1,${j},1,${t},${(i * 5 + j * 3) % 50},${(i * 3 + j) % 10}`);
    }
  }
  return { panel: cases.join("\n"), regions: regions.join("\n") };
}
