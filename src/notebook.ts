import type { Query } from "./cohort.ts";
import type { Group, Metric } from "./trial.ts";

export type Report = {
  title: string;
  context: string;
  columns: string[];
  rows: string[][];
  limits: string[];
  source: string;
};
export type Route =
  { page: "trial"; group: Group; metric: Metric } | { page: "cohort"; query: Query; digest: string };
export type Entry = Report & { note: string; when: string; route: Route };
export const storageKey = "atlas-lusc-public.notebook.v1";

const escapeCell = (x: string) => x.replaceAll("|", "\\|").replace(/\r?\n/g, " ");
export function markdown(r: Report & Partial<Entry>) {
  return [
    `## ${r.title}`,
    r.context,
    r.when && `Guardado el ${r.when}`,
    [r.columns, r.columns.map(() => "---"), ...r.rows]
      .map((row) => `| ${row.map(escapeCell).join(" | ")} |`)
      .join("\n"),
    r.limits.map((t) => `- ${t}`).join("\n"),
    r.source,
    r.note &&
      `### Nota de investigación\n\n${r.note
        .split("\n")
        .map((s) => `> ${s.replaceAll("<", "&lt;")}`)
        .join("\n")}`,
  ]
    .filter(Boolean)
    .join("\n\n");
}
export function csv(entries: (Report & Partial<Entry>)[]) {
  function cell(s: string) {
    const clean = /^\s*[=+\-@]/u.test(s) ? `'${s}` : s;
    return `"${clean.replaceAll('"', '""')}"`;
  }
  const withNotes = entries.some((r) => r.when !== undefined || r.note !== undefined);
  const rows = entries.flatMap((r) =>
    r.rows.flatMap(([measure, ...cells]) =>
      cells.map((value, i) => [
        r.title,
        r.context,
        measure ?? "",
        r.columns[i + 1] ?? "",
        value,
        r.limits.join(" "),
        r.source,
        ...(withNotes ? [r.when ?? "", r.note ?? ""] : []),
      ]),
    ),
  );
  return `\ufeff${[["Análisis", "Selección", "Medida", "Grupo", "Valor", "Límites", "Fuente", ...(withNotes ? ["Fecha", "Nota"] : [])], ...rows].map((row) => row.map(cell).join(",")).join("\r\n")}\r\n`;
}
