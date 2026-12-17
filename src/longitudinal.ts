import { field } from "./escape.ts";
import { adjust, compare, molecularHeader, parsePanel } from "./markers.ts";

export const longitudinalHeader = `${molecularHeader},memory_pre_pct,memory_m6_pct,tracked_tcr,shared_m1_m6,tls_pre,tls_m6,same_lesion,ctdna_pre,ctdna_m1,ctdna_m6`;
export const example = [
  longitudinalHeader,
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
      j === 15 ? 24 : long ? 30 : 12,
      j === 15 || long ? 0 : 1,
      "",
      "LUSC",
      1,
      "",
      "",
      70,
      "",
      "",
      "",
      20,
      17 + ((i * 7) % 11),
      20,
      2 + ((i * 3) % 15),
      "I",
      i % 3 ? "M" : "I",
      1,
      1,
      j === 13 ? 1 : 0,
      j < (long ? 10 : 7) ? 0 : 1,
    ].join(",");
  }),
].join("\n");

export const measures = {
  memory: "Cambio de memoria T · puntos porcentuales",
  persistence: "Clonotipos redetectados en ambos controles · %",
  maturation: "TLS inmaduras que pasan a maduras · proporción de personas",
  clearance: "ADN tumoral indetectable en ambos controles · proporción de personas",
  retained: "Clonotipos redetectados si el ADN sigue indetectable · %",
};
type Key = keyof typeof measures;
const keys = Object.keys(measures) as Key[];
function measurements(cells: string[]) {
  const [base, end, total, shared, first, last, same, b, e, l] = cells;
  if (
    ![same, b, e, l].every((v) => v === "" || v === "1" || v === "0") ||
    ![first, last].every((v) => v !== undefined && ["", "A", "I", "M"].includes(v))
  )
    throw Error("Revisa TLS (A, I, M), lesión y ADN tumoral (0, 1). Deja vacío lo desconocido.");
  const start = field(base, true),
    finish = field(end, true),
    n = field(total),
    k = field(shared);
  if (k !== null && (n === null || k > n))
    throw Error("Los clones compartidos requieren un total igual o mayor.");
  const memory = start === null || finish === null ? null : finish - start;
  const persistence = n && k !== null ? (100 * k) / n : null;
  const maturation = same === "1" && first === "I" && last ? Number(last === "M") : null;
  const clearance = b === "1" && e && l ? Number(e === "0" && l === "0") : null;
  const retained = clearance === 1 ? persistence : null;
  const trajectory =
    !b || !e || !l
      ? "missing"
      : b === "0"
        ? e === "0" && l === "0"
          ? "never"
          : "newSignal"
        : e === "0"
          ? l === "0"
            ? "sustained"
            : "rebound"
          : l === "0"
            ? "late"
            : "persistent";
  return { memory, persistence, maturation, clearance, retained, trajectory } as const;
}

export function analyzeLongitudinal(text: string, neo = "") {
  const cutoff = field(neo);
  if (cutoff === 0) throw Error("Usa un corte positivo o deja vacío para estudiar todas las cargas.");
  const [header, ...lines] = text
    .replace(/^\uFEFF/, "")
    .trimEnd()
    .split(/\r?\n/);
  if (header !== longitudinalHeader || !lines.length || lines.length > 2000)
    throw Error("Usa la plantilla de seguimiento con 1 a 2 000 personas.");
  const values = lines.map((l) => l.split(",").map((v) => v.trim()));
  const people = parsePanel(
    [molecularHeader, ...values.map((v) => v.slice(0, -10).join(","))].join("\n"),
  );
  const counts = {
    total: people.length,
    cutoff,
    clinical: 0,
    responders: 0,
    excludedLoad: 0,
    noFollow: 0,
    earlyEvent: 0,
    earlyCensor: 0,
    eligible: 0,
    censored: 0,
    complete: 0,
  };
  const dna = { missing: 0, never: 0, newSignal: 0, sustained: 0, rebound: 0, late: 0, persistent: 0 };
  const rows: { m: ReturnType<typeof measurements>; outcome: "long" | "short" | "unknown" }[] = [];
  for (const [i, r] of people.entries()) {
    const m = measurements(values[i]?.slice(-10) ?? []);
    if (!r.squamous || !r.iv || !r.first || !r.triplet || r.tps === null || r.tps >= 1) continue;
    counts.clinical++;
    if (r.response !== "PR" && r.response !== "CR") continue;
    counts.responders++;
    if (cutoff !== null && (r.scores.neo === undefined || r.scores.neo < cutoff)) {
      counts.excludedLoad++;
      continue;
    }
    if (!r.dor) {
      counts.noFollow++;
      continue;
    }
    if (r.dor.time <= 6) {
      if (r.dor.event) counts.earlyEvent++;
      else counts.earlyCensor++;
      continue;
    }
    counts.eligible++;
    dna[m.trajectory]++;
    if (keys.slice(0, 4).every((k) => m[k] !== null)) counts.complete++;
    const outcome = r.dor.time > 24 ? "long" : r.dor.event ? "short" : "unknown";
    if (outcome === "unknown") counts.censored++;
    rows.push({ m, outcome });
  }

  const results = keys.map((key) => {
    const a: number[] = [],
      b: number[] = [];
    let censored = 0;
    for (const { m, outcome } of rows) {
      const v = m[key];
      if (v === null) continue;
      if (outcome === "unknown") censored++;
      else (outcome === "long" ? a : b).push(v);
    }
    const effect = compare(a, b);

    const rate = key === "maturation" || key === "clearance";
    return {
      key,
      long: a.length,
      short: b.length,
      censored,
      missing: rows.length - a.length - b.length - censored,
      effect:
        effect && rate
          ? {
              ...effect,
              a: a.reduce((s, x) => s + x, 0) / a.length,
              b: b.reduce((s, x) => s + x, 0) / b.length,
            }
          : effect,
    };
  });
  adjust(results.flatMap((row) => (row.effect ? [row.effect] : [])));
  return { counts, dna, results };
}
