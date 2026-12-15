import { molecularHeader, parsePanel } from "./markers.ts";
export const countsHeader = "arm,burden,pattern,pd,sd,cr_pr,unknown";
export const directHeader = `${molecularHeader},tumor_cells,tumor_cd8,stroma_cells,stroma_cd8`;
const strata = ["high", "low"] as const;
const classes = ["excluded", "infiltrated", "desert"] as const;
type Cell = { pd: number; sd: number; response: number; unknown: number };
type Row = Cell & {
  arm: "407" | "control";
  burden: (typeof strata)[number];
  pattern: (typeof classes)[number];
};
export const template = `${countsHeader}\n${strata.flatMap((b) => classes.map((c) => `407,${b},${c},,,,`)).join("\n")}\n`;
export const mock = `${countsHeader}
407,high,excluded,12,4,8,2
407,high,infiltrated,5,4,15,3
407,high,desert,7,1,4,0
407,low,excluded,9,6,10,2
407,low,infiltrated,8,4,13,2
407,low,desert,10,5,5,1`;

function integer(value: string | undefined) {
  if (!value || !/^(0|[1-9]\d{0,8})$/.test(value))
    throw Error("Se requieren recuentos enteros. Un valor oculto o vacío no equivale a cero.");
  return Number(value);
}
export function phenotype(t: number, c: number, s: number, d: number) {
  if (!t || !s || c > t || d > s) throw Error("Revisa los totales celulares y sus subconjuntos CD8.");
  return 50 * c >= t ? "infiltrated" : 50 * d >= s ? "excluded" : "desert";
}
function parseCounts(lines: string[]) {
  if (![6, 12].includes(lines.length))
    throw Error("Incluye seis filas por brazo, con sus tres patrones y dos niveles de carga.");
  const seen = new Set<string>();
  const rows: Row[] = [];
  for (const line of lines) {
    const [arm, burden, pattern, pd, sd, response, unknown, ...rest] = line
      .split(",")
      .map((x) => x.trim());
    const key = `${arm}/${burden}/${pattern}`;
    if (
      (arm !== "407" && arm !== "control") ||
      (burden !== "high" && burden !== "low") ||
      (pattern !== "excluded" && pattern !== "infiltrated" && pattern !== "desert") ||
      seen.has(key) ||
      rest.length
    )
      throw Error("Combinación repetida o fuera de la plantilla.");
    seen.add(key);
    rows.push({
      arm,
      burden,
      pattern,
      pd: integer(pd),
      sd: integer(sd),
      response: integer(response),
      unknown: integer(unknown),
    });
  }
  if (rows.filter((r) => r.arm === "407").length !== 6) throw Error("Falta el brazo 407 completo.");
  return rows;
}
function direct(lines: string[], threshold: string) {
  const cutoff = integer(threshold);
  if (!cutoff) throw Error("Fija un umbral de carga clonal positivo antes de analizar.");
  const rows = parseCounts(
    template
      .trimEnd()
      .split("\n")
      .slice(1)
      .map((s) => s.replace(",,,,", ",0,0,0,0")),
  );
  const values = lines.map((s) => s.split(",").map((v) => v.trim()));
  const people = parsePanel(
    [molecularHeader, ...values.map((v) => v.slice(0, -4).join(","))].join("\n"),
  );
  const audit = { total: people.length, target: 0, noNeo: 0, noTissue: 0, linked: 0, cutoff };
  for (const [i, r] of people.entries()) {
    const cells = values[i]?.slice(-4) ?? [];
    const absent = cells.every((v) => v === "");
    const pattern = absent
      ? null
      : phenotype(integer(cells[0]), integer(cells[1]), integer(cells[2]), integer(cells[3]));
    if (!r.squamous || !r.iv || r.tps === null || r.tps >= 1 || !r.first || !r.triplet) continue;
    audit.target++;
    if (r.scores.neo === undefined) {
      audit.noNeo++;
      continue;
    }
    if (!pattern) {
      audit.noTissue++;
      continue;
    }
    audit.linked++;
    const burden = r.scores.neo >= cutoff ? "high" : "low";
    const group = rows.find((v) => v.burden === burden && v.pattern === pattern);
    if (!group) throw Error("Patrón sin clasificar.");
    const key =
      r.response === "PD"
        ? "pd"
        : r.response === "SD"
          ? "sd"
          : r.response === "CR" || r.response === "PR"
            ? "response"
            : "unknown";
    group[key]++;
  }
  return { rows, audit };
}
export function wilson(x: number, n: number) {
  const z = 1.959963984540054,
    p = x / n,
    w = 1 + (z * z) / n;
  const center = (p + (z * z) / (2 * n)) / w,
    half = (z * Math.sqrt((p * (1 - p) + (z * z) / (4 * n)) / n)) / w;
  return { p, left: p - center + half, right: center + half - p };
}
// Independent proportions. Newcombe hybrid score interval, no continuity correction.
export function difference(x: number, n: number, y: number, m: number) {
  if (n < 5 || m < 5) return null;
  const a = wilson(x, n),
    b = wilson(y, m);
  const delta = a.p - b.p;
  return { delta, low: delta - Math.hypot(a.left, b.right), high: delta + Math.hypot(a.right, b.left) };
}
export function compareCells(a: Cell, b: Cell) {
  const n = a.pd + a.sd + a.response,
    m = b.pd + b.sd + b.response;
  const result = difference(a.pd, n, b.pd, m);
  if (!result) return null;
  const min = a.pd / (n + a.unknown) - (b.pd + b.unknown) / (m + b.unknown);
  const max = (a.pd + a.unknown) / (n + a.unknown) - b.pd / (m + b.unknown);
  return { ...result, min, max };
}
export function analyzeResistance(csv: string, threshold = "") {
  const [header, ...lines] = csv
    .replace(/^\uFEFF/, "")
    .trimEnd()
    .split(/\r?\n/);
  if (header !== countsHeader && header !== directHeader)
    throw Error("Usa una de las dos plantillas sin cambiar encabezados.");
  if (lines.length > 2000) throw Error("Máximo 2 000 filas.");
  const { rows, audit } =
    header === directHeader ? direct(lines, threshold) : { rows: parseCounts(lines), audit: null };
  const results = [];
  for (const arm of ["407", "control"]) {
    const comparisons = [];
    for (const burden of strata) {
      const group = rows.filter((r) => r.arm === arm && r.burden === burden);
      if (!group.length) continue;
      const a = group.find((r) => r.pattern === "excluded"),
        b = group.find((r) => r.pattern === "infiltrated");
      if (!a || !b) throw Error("Faltan grupos.");
      const effect = compareCells(a, b);
      comparisons.push(effect);
      results.push({ arm, burden, effect });
    }
    const [hi, lo] = comparisons;
    if (comparisons.length)
      results.push({
        arm,
        burden: "high_minus_low",
        effect:
          hi && lo
            ? {
                delta: hi.delta - lo.delta,
                low: hi.delta - lo.delta - Math.hypot(hi.delta - hi.low, lo.high - lo.delta),
                high: hi.delta - lo.delta + Math.hypot(hi.high - hi.delta, lo.delta - lo.low),
                min: hi.min - lo.max,
                max: hi.max - lo.min,
              }
            : null,
      });
  }
  return { audit, rows, results };
}
