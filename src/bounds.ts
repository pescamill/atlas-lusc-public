import { groups, responders } from "./trial.ts";

export type Band = { name: string; responded: number; long: number; capacity: number };
export const allowances = [0, 1, 2, null] as const;
export type Allowance = (typeof allowances)[number];
const sum = (xs: number[]) => xs.reduce((x, y) => x + y, 0);

export function counts(arm: 0 | 1) {
  const group = (key: keyof typeof groups, name: string) => {
    const a = groups[key][arm],
      capacity = a.pfs.risk[1];
    if (capacity === null) throw Error("Falta tabla de riesgo de SLP");
    return { name, responded: responders(a), long: a.count48, capacity };
  };
  const total = group("total", "Total");
  const bands = [group("neg", "TPS < 1 %"), group("mid", "TPS 1–49 %"), group("high", "TPS ≥ 50 %")];
  bands.push({
    name: "TPS no evaluable",
    responded: total.responded - sum(bands.map((x) => x.responded)),
    long: total.long - sum(bands.map((x) => x.long)),
    capacity: total.capacity - sum(bands.map((x) => x.capacity)),
  });
  const at24 = groups.total[arm].dor.risk[1];
  if (at24 === null || groups.total[arm].dor.risk[3] !== total.long)
    throw Error("Verifica la figura 2A");
  return { bands, at24, total };
}

// Enumerate integer margins, never impute people or assign likelihood to a feasible count.
export function feasible(bands: Band[], target: number, allowance: Allowance) {
  const valid = (x: number) => Number.isSafeInteger(x) && x >= 0;
  if (
    !valid(target) ||
    !bands.length ||
    bands.some((b) => ![b.responded, b.long, b.capacity].every(valid) || b.long > b.responded)
  )
    throw Error("Márgenes incompatibles");
  const low = bands.map((b) => b.responded + 1),
    high = bands.map(() => -1);
  let solutions = 0;
  function visit(i: number, left: number, budget: number, values: number[]) {
    const b = bands[i];
    if (!b) {
      if (left !== 0) return;
      solutions++;
      values.forEach((v, j) => {
        low[j] = Math.min(low[j] ?? v, v);
        high[j] = Math.max(high[j] ?? v, v);
      });
      return;
    }
    const other = bands.slice(i + 1);
    const min = Math.max(b.long, left - sum(other.map((x) => x.responded)));
    const max = Math.min(b.responded, b.capacity + budget, left - sum(other.map((x) => x.long)));
    for (let n = min; n <= max; n++)
      visit(i + 1, left - n, budget - Math.max(0, n - b.capacity), [...values, n]);
  }
  visit(0, target, allowance ?? target, []);
  if (!solutions) throw Error("No hay distribución compatible");
  return bands.map((b, i) => ({ ...b, low: low[i] ?? 0, high: high[i] ?? 0 }));
}

export function analyzeBounds(arm: 0 | 1, allowance: Allowance) {
  const { bands, at24, total } = counts(arm);
  const ranges = feasible(bands, at24, allowance);
  const neg = ranges[0];
  if (!neg) throw Error("Falta TPS < 1 %");
  return { at24, total, neg, ranges };
}
