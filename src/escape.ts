import { adjust, compare, molecularHeader, parsePanel } from "./markers.ts";
import { directHeader, phenotype } from "./resistance.ts";

export const mechanismHeader = `${directHeader},tumor_hla_i_pct,interface_mycaf_pct,same_lesion`;
export const demoPanel = [
  mechanismHeader,
  ...Array.from({ length: 18 }, (_, i) =>
    [
      i + 1,
      "IV",
      0,
      1,
      407,
      "",
      i < 7 ? "PD" : i % 2 ? "PR" : "SD",
      "",
      "",
      "",
      "LUSC",
      1,
      "",
      "",
      61 + i,
      "",
      "",
      "",
      100,
      i % 3 ? 1 : 3,
      100,
      i === 17 ? 0 : 4,
      35 + ((i * 17) % 60),
      10 + ((i * 13) % 35),
      1,
    ].join(","),
  ),
].join("\n");

export function field(v: string | undefined, percent = false) {
  if (v === "") return null;
  if (
    v === undefined ||
    !(percent ? /^(0|[1-9]\d*)(\.\d+)?$/ : /^(0|[1-9]\d*)$/).test(v) ||
    Number(v) > (percent ? 100 : 999999999)
  )
    throw Error(
      percent ? "Usa porcentajes de 0 a 100." : "Se requieren recuentos enteros no negativos.",
    );
  return Number(v);
}
type Measures = { hla_deficit: number; mycaf_pct: number; excluded: number };
export function analyzeMechanisms(text: string, threshold: string) {
  const cutoff = field(threshold);
  if (!cutoff) throw Error("Define un umbral clonal entero positivo.");
  const [head, ...lines] = text
    .replace(/^\uFEFF/, "")
    .trimEnd()
    .split(/\r?\n/);
  if (head !== mechanismHeader || !lines.length || lines.length > 2000)
    throw Error("Usa la plantilla de mecanismos con 1 a 2 000 filas.");
  const values = lines.map((l) => l.split(",").map((v) => v.trim()));
  const people = parsePanel(
    [molecularHeader, ...values.map((v) => v.slice(0, -7).join(","))].join("\n"),
  );
  const counts = {
    total: people.length,
    cutoff,
    target: 0,
    noBaselineNeo: 0,
    lower: 0,
    unlinked: 0,
    incomplete: 0,
    desert: 0,
    unknown: 0,
    pd: 0,
    other: 0,
  };
  const a: Measures[] = [],
    b: Measures[] = [];
  for (const [i, r] of people.entries()) {
    const [t, c, s, d, h, f, same] = values[i]?.slice(-7) ?? [];
    if (same !== "0" && same !== "1" && same !== "")
      throw Error("same_lesion solo admite 1, 0 o vacío.");
    const tumor = field(t),
      tc = field(c),
      stroma = field(s),
      sc = field(d),
      hla = field(h, true),
      caf = field(f, true);
    if (
      tumor === 0 ||
      stroma === 0 ||
      (tumor !== null && tc !== null && tc > tumor) ||
      (stroma !== null && sc !== null && sc > stroma)
    )
      throw Error("Revisa los totales celulares y los recuentos CD8.");
    if (!r.iv || !r.squamous || r.tps === null || r.tps >= 1 || !r.first || !r.triplet) continue;
    counts.target++;
    if (r.scores.neo === undefined) {
      counts.noBaselineNeo++;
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
    if (
      tumor === null ||
      tc === null ||
      stroma === null ||
      sc === null ||
      hla === null ||
      caf === null
    ) {
      counts.incomplete++;
      continue;
    }
    const pattern = phenotype(tumor, tc, stroma, sc);
    if (pattern === "desert") {
      counts.desert++;
      continue;
    }
    if (!r.response || r.response === "NE") {
      counts.unknown++;
      continue;
    }
    (r.response === "PD" ? a : b).push({
      hla_deficit: 100 - hla,
      mycaf_pct: caf,
      excluded: Number(pattern === "excluded"),
    });
  }
  counts.pd = a.length;
  counts.other = b.length;
  const run = (k: keyof Measures) =>
    compare(
      a.map((v) => v[k]),
      b.map((v) => v[k]),
    );
  const effects = {
    hla_deficit: run("hla_deficit"),
    mycaf_pct: run("mycaf_pct"),
    excluded: run("excluded"),
  };
  adjust(Object.values(effects).filter((v) => v !== null));
  return { counts, effects };
}
