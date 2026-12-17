import { analyzeBounds } from "./bounds.ts";
import { field } from "./escape.ts";
import { compare, adjust, molecularHeader, parsePanel } from "./markers.ts";

export const margin = analyzeBounds(0, null).neg;
export function overlap(measured: number) {
  if (!Number.isInteger(measured) || measured < 0 || measured > margin.responded)
    throw Error("Denominador fuera del ensayo.");
  return {
    low: Math.max(0, measured + margin.long - margin.responded),
    high: Math.min(measured, margin.long),
  };
}

export const clearanceHeader = `${molecularHeader},pre_positive,plasma_m1,positive_m1,plasma_m3,positive_m3,rebound_to_m6,plasma_qc,specificity,tcr_m4,tcr_m6,tcr_qc,baseline_clones,both_late,freq_m4_pct,freq_m6_pct`;

export const simulation = [
  clearanceHeader,
  ...Array.from({ length: 32 }, (_, i) => {
    const j = i % 16,
      long = i < 16;
    return [
      i + 1,
      "IV",
      0,
      1,
      407,
      "",
      "PR",
      j === 14 ? 24 : long ? 30 : 15,
      long || j === 14 ? 0 : 1,
      "",
      "LUSC",
      1,
      "",
      "",
      "",
      "",
      "",
      "",
      1,
      1,
      0,
      3,
      0,
      j === 15 ? 1 : 0,
      1,
      j === 13 ? "linked" : "verified",
      4,
      6,
      1,
      20,
      5 + ((i * 7) % 12) + (long ? 2 : 0),
      10,
      7 + ((i * 5) % 7) + (long ? 1 : 0),
    ].join(",");
  }),
].join("\n");

// For each possible number of prolonged responses among censored people,
// the two extreme rank assignments bound all binary completions exactly.
export function aucBounds(a: number[], b: number[], unknown: number[]) {
  if (!a.length || !b.length) throw Error("Falta un grupo de respuesta.");
  const pool = [...a, ...b, ...unknown].sort((x, y) => x - y);
  const ranks = new Map<number, number>();
  for (const [i, v] of pool.entries()) {
    if (i && v === pool[i - 1]) continue;
    let j = i + 1;
    while (j < pool.length && pool[j] === v) j++;
    ranks.set(v, (i + j + 1) / 2);
  }
  const rank = (v: number) => {
    const r = ranks.get(v);
    if (r === undefined) throw Error("Medida no válida.");
    return r;
  };
  let lowSum = a.reduce((s, v) => s + rank(v), 0),
    highSum = lowSum,
    min = 1,
    max = 0;
  const u = [...unknown].sort((x, y) => x - y);
  for (let k = 0; k <= u.length; k++) {
    const m = a.length + k,
      n = pool.length - m;
    const auc = (s: number) => (s - (m * (m + 1)) / 2) / (m * n);
    min = Math.min(min, auc(lowSum));
    max = Math.max(max, auc(highSum));
    const lo = u[k],
      hi = u[u.length - 1 - k];
    if (lo !== undefined && hi !== undefined) {
      lowSum += rank(lo);
      highSum += rank(hi);
    }
  }
  return { min, max };
}

function read(values: string[]) {
  const [pre, p1, d1, p3, d3, again, qc, verified, t4, t6, ok, n, k, f4, f6] = values;
  if (
    ![pre, d1, d3, again, qc, ok].every((x) => x === "0" || x === "1" || x === "") ||
    !["verified", "linked", ""].includes(verified ?? "-")
  )
    throw Error("Usa indicadores 0, 1 o vacío y especificidad verified, linked o vacía.");
  const month1 = field(p1, true),
    month3 = field(p3, true),
    month4 = field(t4, true),
    month6 = field(t6, true);
  const count = field(n),
    shared = field(k),
    early = field(f4, true),
    late = field(f6, true);
  if (shared !== null && (count === null || shared > count))
    throw Error("Revisa el total basal y el recuento compartido.");
  if ((shared && (early === 0 || late === 0)) || (count === 0 && (early || late)))
    throw Error("Recuentos y frecuencias incompatibles.");
  if (
    (p1 === "") !== (d1 === "") ||
    (p3 === "") !== (d3 === "") ||
    (early !== null && month4 === null) ||
    (late !== null && month6 === null)
  )
    throw Error("Cada resultado requiere su tiempo relativo.");
  const within = (x: number | null, lo: number, hi: number) => x !== null && x >= lo && x <= hi;
  const plasma =
    qc === "1" && pre !== "" && again !== "" && within(month1, 0.75, 1.25) && within(month3, 2.75, 3.25);
  const clear = pre === "1" && d1 === "0" && d3 === "0" && again === "0";
  const measured = ok === "1" && within(month4, 3.75, 4.25) && within(month6, 5.5, 6);
  const persistence = count && shared !== null ? (100 * shared) / count : null;
  const change = early !== null && late !== null ? Math.round((late - early) * 1e8) / 1e8 : null;
  return { plasma, clear, measured, verified, persistence, change };
}
type Row = { outcome: "long" | "short" | "unknown"; persistence: number; change: number | null };
function contrast(rows: Row[], key: "persistence" | "change") {
  const values = { long: [] as number[], short: [] as number[], unknown: [] as number[] };
  for (const row of rows) {
    const x = row[key];
    if (x !== null) values[row.outcome].push(x);
  }
  const { long: a, short: b, unknown: u } = values;
  const result = compare(a, b);
  return {
    long: a.length,
    short: b.length,
    unknown: u.length,
    missing: rows.length - a.length - b.length - u.length,
    effect: result && {
      ...result,
      auc: (1 + result.delta) / 2,
      aucLow: (1 + result.low) / 2,
      aucHigh: (1 + result.high) / 2,
      ...aucBounds(a, b, u),
    },
  };
}
export function analyzeClearance(text: string) {
  const [header, ...lines] = text
    .replace(/^\uFEFF/, "")
    .trimEnd()
    .split(/\r?\n/);
  if (header !== clearanceHeader || !lines.length || lines.length > 2000)
    throw Error("Usa la plantilla v3.0 con 1 a 2 000 personas.");
  const values = lines.map((l) => l.split(",").map((v) => v.trim()));
  const people = parsePanel(
    [molecularHeader, ...values.map((v) => v.slice(0, -15).join(","))].join("\n"),
  );
  const counts = {
    total: people.length,
    clinical: 0,
    responders: 0,
    noFollow: 0,
    earlyEvent: 0,
    earlyCensor: 0,
    landmark: 0,
    invalidPlasma: 0,
    notCleared: 0,
    cleared: 0,
    linkedOnly: 0,
    unverified: 0,
    invalidTcr: 0,
    eligible: 0,
  };
  const rows: Row[] = [];
  for (const [i, r] of people.entries()) {
    const m = read(values[i]?.slice(-15) ?? []);
    if (!r.squamous || !r.iv || !r.first || !r.triplet || r.tps === null || r.tps >= 1) continue;
    counts.clinical++;
    if (r.response !== "PR" && r.response !== "CR") continue;
    counts.responders++;
    if (!r.dor) {
      counts.noFollow++;
      continue;
    }
    if (r.dor.time <= 6) {
      if (r.dor.event) counts.earlyEvent++;
      else counts.earlyCensor++;
      continue;
    }
    counts.landmark++;
    if (!m.plasma) {
      counts.invalidPlasma++;
      continue;
    }
    if (!m.clear) {
      counts.notCleared++;
      continue;
    }
    counts.cleared++;
    if (m.verified !== "verified") {
      if (m.verified === "linked") counts.linkedOnly++;
      else counts.unverified++;
      continue;
    }
    if (!m.measured || m.persistence === null) {
      counts.invalidTcr++;
      continue;
    }
    counts.eligible++;
    rows.push({
      outcome: r.dor.time > 24 ? "long" : r.dor.event ? "short" : "unknown",
      persistence: m.persistence,
      change: m.change,
    });
  }
  const persistence = contrast(rows, "persistence"),
    change = contrast(rows, "change");
  adjust([persistence, change].flatMap((x) => (x.effect ? [x.effect] : [])));
  return { counts, persistence, change };
}
