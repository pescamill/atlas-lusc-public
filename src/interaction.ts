import { field } from "./escape.ts";
import { molecularHeader, parsePanel } from "./markers.ts";
import { wilson } from "./resistance.ts";

export const combinedHeader = `${molecularHeader},tumor_hla_i_pct,interface_mycaf_pct,distal_mycaf_pct,same_lesion`;
export const sample = [
  combinedHeader,
  ...Array.from({ length: 80 }, (_, i) => {
    const group = Math.floor(i / 20);
    const pd = [2, 5, 4, 13][group] ?? 0;
    return [
      i + 1,
      "IV",
      0,
      1,
      "407",
      "",
      i % 20 < pd ? "PD" : i % 2 ? "SD" : "PR",
      "",
      "",
      "",
      "LUSC",
      1,
      "",
      "",
      80,
      "",
      "",
      "",
      group % 2 ? 30 : 85,
      group >= 2 ? 35 : 10,
      8,
      1,
    ].join(",");
  }),
].join("\n");

type Group = { pd: number; other: number; unknown: number };
const blank = (): Group => ({ pd: 0, other: 0, unknown: 0 });
export function interaction(rows: Group[]) {
  if (rows.length !== 4 || rows.some((g) => g.pd + g.other < 5)) return null;
  let delta = 0,
    left = 0,
    right = 0,
    min = 0,
    max = 0;
  for (const [idx, g] of rows.entries()) {
    const sign = idx === 0 || idx === 3 ? 1 : -1;
    const n = g.pd + g.other;
    const w = wilson(g.pd, n);
    delta += sign * w.p;
    left += (sign > 0 ? w.left : w.right) ** 2;
    right += (sign > 0 ? w.right : w.left) ** 2;
    min += (sign * (g.pd + (sign < 0 ? g.unknown : 0))) / (n + g.unknown);
    max += (sign * (g.pd + (sign > 0 ? g.unknown : 0))) / (n + g.unknown);
  }
  return {
    delta,
    low: Math.max(-2, delta - Math.sqrt(left)),
    high: Math.min(2, delta + Math.sqrt(right)),
    min,
    max,
  };
}
export function analyzeInteraction(text: string, neo: string, hla: string, enrichment: string) {
  const cutoff = field(neo),
    limit = field(hla, true),
    margin = field(enrichment, true);
  if (!cutoff || !limit || !margin) throw Error("Fija tres umbrales positivos antes de analizar.");
  const [header, ...lines] = text
    .replace(/^\uFEFF/, "")
    .trimEnd()
    .split(/\r?\n/);
  if (header !== combinedHeader || !lines.length || lines.length > 2000)
    throw Error("Se requiere la plantilla de interacción con 1 a 2 000 filas.");
  const values = lines.map((line) => line.split(",").map((v) => v.trim()));
  const people = parsePanel(
    [molecularHeader, ...values.map((v) => v.slice(0, -4).join(","))].join("\n"),
  );
  const counts = {
    total: people.length,
    cutoff,
    limit,
    margin,
    eligible: 0,
    missingNeo: 0,
    lower: 0,
    unlinked: 0,
    incomplete: 0,
    linked: 0,
  };
  const groups = { neither: blank(), lowHlaOnly: blank(), mycafOnly: blank(), both: blank() };
  for (const [i, r] of people.entries()) {
    const [h, a, b, same] = values[i]?.slice(-4) ?? [];
    const pct = field(h, true),
      near = field(a, true),
      far = field(b, true);
    if (!["0", "1", ""].includes(same ?? "?")) throw Error("same_lesion admite 1, 0 o vacío.");
    if (!r.iv || !r.squamous || r.tps === null || r.tps >= 1 || !r.first || !r.triplet) continue;
    counts.eligible++;
    if (r.scores.neo === undefined) {
      counts.missingNeo++;
      continue;
    }
    if (r.scores.neo < cutoff) {
      counts.lower++;
      continue;
    }
    if (same !== "1") {
      counts.unlinked++;
      continue;
    }
    if (pct === null || near === null || far === null) {
      counts.incomplete++;
      continue;
    }
    counts.linked++;
    const low = pct < limit;
    const rich = near - far >= margin - 1e-12;
    const cell = rich
      ? low
        ? groups.both
        : groups.mycafOnly
      : low
        ? groups.lowHlaOnly
        : groups.neither;
    if (r.response === "PD") cell.pd++;
    else if (!r.response || r.response === "NE") cell.unknown++;
    else cell.other++;
  }
  const cells = Object.values(groups);
  const effect = interaction(cells);
  return { counts, groups, contrast: { effect } };
}
