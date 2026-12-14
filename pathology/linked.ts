// SPDX-License-Identifier: MIT
import { median, type Radius } from "./core.ts";
export type Case = {
  id: string;
  stage: string | null;
  tps: number | null;
  line: number | null;
  regimen: string | null;
  response: string | null;
  dor: { time: number; event: boolean } | null;
};
export type Reading = {
  id: string;
  roi: string;
  bands: { radius: Radius; near: number; den: number }[];
};
export function linked(cases: Case[], readings: Reading[], radius: Radius) {
  const lookup = new Map(cases.map((r) => [r.id, r]));
  if (lookup.size !== cases.length) throw Error("Identificadores repetidos en la cohorte.");
  const seen = new Set<string>();
  const totals = new Map<string, { near: number; den: number }>();
  for (const r of readings) {
    if (!lookup.has(r.id)) throw Error("Una imagen no corresponde a ningún caso del CSV.");
    const key = `${r.id}_${r.roi}`;
    if (seen.has(key)) throw Error("Región duplicada.");
    seen.add(key);
    const b = r.bands.find((b) => b.radius === radius);
    if (
      !b ||
      b.near < 0 ||
      b.near > b.den ||
      !Number.isSafeInteger(b.near) ||
      !Number.isSafeInteger(b.den)
    )
      throw Error("Recuento espacial inválido.");
    const total = totals.get(r.id) ?? { near: 0, den: 0 };
    totals.set(r.id, { near: total.near + b.near, den: total.den + b.den });
  }
  const eligible = cases.filter(
    (r) =>
      r.stage === "IV" &&
      r.line === 1 &&
      r.regimen === "407" &&
      r.tps !== null &&
      r.tps >= 0 &&
      r.tps < 1,
  );
  const responders = eligible.filter((r) => r.response === "PR" || r.response === "CR");
  const groups = { long: [] as number[], early: [] as number[] };
  const audit = {
    input: cases.length,
    regions: readings.length,
    eligible: eligible.length,
    responders: responders.length,
    missing: 0,
    censored: 0,
    noSlide: 0,
    empty: 0,
  };
  for (const r of responders) {
    if (!r.dor) {
      audit.missing++;
      continue;
    }
    if (r.dor.time <= 24 && !r.dor.event) {
      audit.censored++;
      continue;
    }
    const v = totals.get(r.id);
    if (!v) {
      audit.noSlide++;
      continue;
    }
    if (!v.den) {
      audit.empty++;
      continue;
    }
    groups[r.dor.time > 24 ? "long" : "early"].push((100 * v.near) / v.den);
  }
  const describe = (v: number[]) => ({ n: v.length, median: median(v) });
  return { audit, long: describe(groups.long), early: describe(groups.early) };
}
