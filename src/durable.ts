import { field } from "./escape.ts";
import { molecularHeader, parsePanel } from "./markers.ts";
import { interaction } from "./interaction.ts";
import { difference } from "./resistance.ts";

export const durableHeader = `${molecularHeader},mature_tls,interface_mycaf_pct,distal_mycaf_pct,same_lesion`;
export const synthetic = [
  durableHeader,
  ...Array.from({ length: 48 }, (_, i) => {
    const group = Math.floor(i / 12),
      j = i % 12;
    const long = j < ([4, 6, 2, 7][group] ?? 0);
    return [
      i + 1,
      "IV",
      0,
      1,
      407,
      "",
      "PR",
      long ? 30 : j === 11 ? 24 : 12,
      long || j === 11 ? 0 : 1,
      "",
      "LUSC",
      1,
      "",
      "",
      80,
      "",
      "",
      "",
      group % 2,
      group >= 2 ? 35 : 10,
      5,
      1,
    ].join(",");
  }),
].join("\n");

const empty = () => ({ long: 0, early: 0, censored: 0, missing: 0 });
type Cell = ReturnType<typeof empty>;
function compare(a: Cell, b: Cell) {
  const x = a.long + a.early,
    y = b.long + b.early;
  const effect = difference(a.long, x, b.long, y);
  if (!effect) return null;
  const u = a.censored + a.missing,
    v = b.censored + b.missing;
  return {
    ...effect,
    min: a.long / (x + u) - (b.long + v) / (y + v),
    max: (a.long + u) / (x + u) - b.long / (y + v),
  };
}
export function analyzeDurable(text: string, neo: string, enrichment: string) {
  const cutoff = field(neo),
    margin = field(enrichment, true);
  if (!cutoff || !margin) throw Error("Define dos umbrales positivos antes del análisis.");
  const [head, ...lines] = text
    .replace(/^\uFEFF/, "")
    .trimEnd()
    .split(/\r?\n/);
  if (head !== durableHeader || !lines.length || lines.length > 2000)
    throw Error("Usa la plantilla de duración con 1 a 2 000 filas.");
  const values = lines.map((l) => l.split(",").map((v) => v.trim()));
  const people = parsePanel(
    [molecularHeader, ...values.map((v) => v.slice(0, -4).join(","))].join("\n"),
  );
  const counts = {
    total: people.length,
    cutoff,
    margin,
    clinical: 0,
    responders: 0,
    noBaseline: 0,
    lower: 0,
    unlinked: 0,
    incomplete: 0,
    linked: 0,
  };
  const cells = { lowerAbsent: empty(), lowerMature: empty(), richAbsent: empty(), richMature: empty() };
  for (const [i, r] of people.entries()) {
    const [tls, a, b, link] = values[i]?.slice(-4) ?? [];
    const near = field(a, true),
      far = field(b, true);
    if (![tls, link].every((v) => v === "1" || v === "0" || v === ""))
      throw Error("mature_tls y same_lesion admiten 1, 0 o vacío.");
    if (!r.squamous || !r.iv || !r.first || !r.triplet || r.tps === null || r.tps >= 1) continue;
    counts.clinical++;
    if (r.response !== "PR" && r.response !== "CR") continue;
    counts.responders++;
    if (r.scores.neo === undefined) {
      counts.noBaseline++;
      continue;
    }
    if (r.scores.neo < cutoff) {
      counts.lower++;
      continue;
    }
    if (link !== "1") {
      counts.unlinked++;
      continue;
    }
    if (tls === "" || near === null || far === null) {
      counts.incomplete++;
      continue;
    }
    counts.linked++;
    const rich = near - far >= margin - 1e-12;
    const g = rich
      ? tls === "1"
        ? cells.richMature
        : cells.richAbsent
      : tls === "1"
        ? cells.lowerMature
        : cells.lowerAbsent;
    if (!r.dor) g.missing++;
    else if (r.dor.time > 24) g.long++;
    else if (r.dor.event) g.early++;
    else g.censored++;
  }
  const contrasts = {
    rich: compare(cells.richMature, cells.richAbsent),
    lower: compare(cells.lowerMature, cells.lowerAbsent),
    gap: interaction(
      Object.values(cells).map((c) => ({ pd: c.long, other: c.early, unknown: c.censored + c.missing })),
    ),
  };
  return { counts, cells, contrasts };
}
