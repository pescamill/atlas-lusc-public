import { initial, select, type Dataset } from "./cohort.ts";

export const fields = {
  hist: "Histología escamosa",
  metastatic: "Metástasis al iniciar 1L",
  initialIV: "Estadio IV al diagnóstico",
  score: "PD-L1 cuantificado",
  negative: "TPS < 1 %",
  first: "Primera línea",
  drugs: "Pembrolizumab + carboplatino + taxano",
  response: "RC / RP confirmada",
  start: "Primera evidencia de respuesta",
  end: "Progresión, muerte o censura",
  follow: "Seguimiento más allá de 24 meses",
  tmb: "TMB disponible en tejido",
};
type Field = keyof typeof fields;
export const states = {
  yes: "Documentado",
  partial: "Parcial",
  no: "No utilizable",
  unknown: "Sin verificar",
};
type State = keyof typeof states;
export const questions = {
  strict: "Respuesta > 24 meses · IV al diagnóstico",
  metastatic: "Respuesta > 24 meses · incluye recaídas",
  response: "Respuesta objetiva · IV inicial, cualquier esquema",
  coverage: "Cobertura de PD-L1 · población escamosa",
};
export type Question = keyof typeof questions;
const target: Field[] = [
  "hist",
  "metastatic",
  "negative",
  "first",
  "drugs",
  "response",
  "start",
  "end",
  "follow",
];
const criteria: Record<Question, Field[]> = {
  strict: [...target, "initialIV"],
  metastatic: target,
  response: ["hist", "initialIV", "response"],
  coverage: ["hist", "score"],
};
export const access = {
  open: "Datos públicos",
  request: "Acceso por solicitud",
  check: "Acceso por verificar",
};
export type Evidence = {
  name: string;
  ids: string[];
  access: keyof typeof access;
  facts: Partial<Record<Field, State>>;
  // Positive counts at the intersection must be directly verified, never inferred from marginals.
  linked: Partial<Record<Question, number>>;
  withTmb?: Partial<Record<Question, number>>;
  finding: string;
  next: string;
  links: [string, string][];
};
export const verdicts = {
  ready: "Analizable",
  request: "Solicitar datos",
  check: "Verificar",
  blocked: "No apta",
};
export function screen(e: Evidence, q: Question, tmb: boolean) {
  const required: Field[] = tmb ? [...criteria[q], "tmb"] : criteria[q];
  const checks = required.map((key) => ({ field: fields[key], status: e.facts[key] ?? "unknown" }));
  const missing = checks.filter((x) => x.status !== "yes");
  const n = (tmb ? e.withTmb : e.linked)?.[q];
  const verdict =
    n === 0 || checks.some((c) => c.status === "no")
      ? "blocked"
      : e.access === "open" && !missing.length && n !== undefined && n > 0
        ? "ready"
        : e.access === "request"
          ? "request"
          : "check";
  return { e, checks, missing, n, verdict } as const;
}
export function evaluate(list: Evidence[], q: Question, tmb: boolean) {
  const order = Object.keys(verdicts);
  return list
    .map((e) => screen(e, q, tmb))
    .sort((a, b) => order.indexOf(a.verdict) - order.indexOf(b.verdict));
}
export type Index = {
  at: string;
  runs: {
    source: string;
    query: string;
    total: number;
    records: { id: string; url: string; title: string; hints: string[] }[];
  }[];
};
export type Checks = {
  dictionaries: Record<string, string[]>;
  trials: Record<
    string,
    {
      updated: string;
      dor: { status: string; numeric: boolean; participants: Record<string, number> }[];
    }
  >;
};
export function candidates(index: Index, checks: Checks, list: Evidence[]) {
  return index.runs
    .flatMap((run) =>
      run.records.map((r) => {
        const trial = checks.trials[r.id];
        const posted =
          trial?.dor.some(
            (x) =>
              x.status === "POSTED" && x.numeric && Object.values(x.participants).some((n) => n > 0),
          ) ?? false;
        const flagged = trial?.dor.some((x) => x.status === "POSTED");
        const dictionary = checks.dictionaries[r.id] ?? [];
        const review = list.find((e) => e.ids.includes(r.id))?.name ?? "";
        const detail = trial
          ? (posted
              ? "DOR publicada con valor numérico"
              : flagged
                ? "DOR registrada sin cifra verificable"
                : trial.dor.length
                  ? "DOR sin publicar"
                  : "Sin coincidencia en resultados") +
            " · " +
            trial.updated
          : "";
        return {
          ...r,
          source: run.source,
          dictionary,
          review,
          detail,
          posted,
          rank: r.hints.length + (posted ? 3 : 0),
        };
      }),
    )
    .sort((a, b) => b.rank - a.rank || a.id.localeCompare(b.id));
}
export type Candidate = ReturnType<typeof candidates>[number];
export function search(records: Candidate[], words: string, source: string) {
  const normalize = (s: string) =>
    s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[-_]/g, "");
  const terms = normalize(words).trim().split(/\s+/);
  return records.filter((r) => {
    if (source && r.source !== source) return false;
    const match = normalize([r.id, r.title, r.review, r.detail, ...r.dictionary, ...r.hints].join(" "));
    return terms.every((term) => match.includes(term));
  });
}
export function toCsv(rows: string[][]) {
  return (
    "\uFEFF" +
    rows
      .map((row) =>
        row.map((v) => `"${/^\s*[=+\-@]/.test(v) ? "'" : ""}${v.replaceAll('"', '""')}"`).join(","),
      )
      .join("\r\n")
  );
}
// The import contract requires one squamous case per row and stage at diagnosis.
export function classify(data: Dataset, tmb: boolean) {
  const { rows } = select(data, { ...initial, tmb: tmb ? "yes" : "all" });
  const out = {
    eligible: rows.length,
    responders: 0,
    long: 0,
    early: 0,
    censored: 0,
    missing: 0,
    unevaluable: 0,
  };
  for (const row of rows) {
    if (!row.response || row.response === "NE") out.unevaluable++;
    if (row.response !== "CR" && row.response !== "PR") continue;
    out.responders++;
    if (!row.dor) out.missing++;
    else if (row.dor.time > 24) out.long++;
    else if (row.dor.event) out.early++;
    else out.censored++;
  }
  return out;
}
