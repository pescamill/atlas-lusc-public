import {
  type Dataset,
  type Query,
  type Step,
  all,
  analyze,
  filters,
  initial,
  select,
  supplement,
} from "./cohort.ts";
import type { Report } from "./notebook.ts";

type Stats = {
  evaluated: number;
  responses: number;
  tmb: number;
  n: number;
  events: number;
  estimates: string[][];
};
export type Published = {
  kind: "aggregate";
  digest: string;
  total: number;
  steps: Step[];
  paths: number[][];
  stats: Record<number, Stats>;
};
export type Source = Published | Dataset;

export const keys = Object.keys(filters) as (keyof Query)[];
const options = keys.map((key) => Object.keys(filters[key]));
function position(q: Query) {
  return keys.reduce((index, key, i) => {
    const values = options[i] ?? [];
    const offset = values.indexOf(q[key]);
    if (offset < 0) throw Error("Filtro desconocido");
    return index * values.length + offset;
  }, 0);
}
export const minimum = 10;
export function countText(n: number) {
  return n < 0 ? `1–${minimum - 1}` : String(n);
}

// Only used by the build. The browser receives a dictionary of cumulative
// counts and estimates at fixed horizons, never the underlying event histories.
export function aggregate(data: Dataset): Published {
  if (data.kind !== "su2c") throw Error("Se requiere el suplemento verificado");
  const output: Published = {
    kind: "aggregate",
    digest: data.digest,
    total: data.total,
    steps: [],
    paths: [],
    stats: {},
  };
  const dictionary = new Map<string, number>();
  const funnel = select(data, initial).steps;
  function add(q: Query) {
    const i = position(q);
    const { rows, steps } = select(data, q);
    let publishedPrefix = true;
    output.paths[i] = steps.map((step, k) => {
      publishedPrefix = publishedPrefix && step.label === funnel[k]?.label;
      const shown = {
        label: step.label,
        n: publishedPrefix || !step.n || step.n >= minimum ? step.n : -1,
        missing: !step.missing || step.missing >= minimum ? step.missing : -1,
      };
      const key = JSON.stringify(shown);
      let id = dictionary.get(key);
      if (id === undefined) {
        id = output.steps.push(shown) - 1;
        dictionary.set(key, id);
      }
      return id;
    });
    if (rows.length < minimum) return;
    const { evaluated, responses, tmb, n, events, estimates } = analyze(data, q);
    output.stats[i] = { evaluated, responses, tmb, n, events, estimates };
  }
  function visit(q: Query, i: number) {
    const key = keys[i];
    if (!key) return add(q);
    for (const v of Object.keys(filters[key])) visit({ ...q, [key]: v }, i + 1);
  }
  visit(all, 0);
  return output;
}

export function publishedAnalysis(data: Published, q: Query) {
  const i = position(q);
  const steps = (data.paths[i] ?? []).map((id) => {
    const step = data.steps[id];
    if (!step) throw Error("Recuento no disponible");
    return step;
  });
  const count = steps.at(-1)?.n ?? 0;
  const stats = data.stats[i];
  const highlights = stats
    ? [
        ["Respuesta evaluable", String(stats.evaluated)],
        ["Respuesta completa o parcial", String(stats.responses)],
        ["Con TMB documentada", String(stats.tmb)],
      ]
    : [];
  const report: Report = {
    title: `SU2C-MARK · ${countText(count)} de ${data.total}`,
    context:
      steps
        .slice(2)
        .map((s) => s.label)
        .join(" · ") || "Toda la histología escamosa",
    columns: ["Medida", "Valor"],
    rows: [
      ...steps.flatMap((s) => [
        [s.label, countText(s.n)],
        ...(s.missing ? [[`${s.label} · sin dato`, countText(s.missing)]] : []),
      ]),
      ...highlights,
      ["Duración de respuesta", "No disponible en S1"],
      ...(stats
        ? [
            ["Seguimiento utilizable", String(stats.n)],
            ["Eventos", String(stats.events)],
            ["Censuras", String(stats.n - stats.events)],
            ...stats.estimates.map(([t, s, ci, risk]) => [
              `Supervivencia libre de progresión a ${t}`,
              `${s} · IC 95 % ${ci} · en riesgo ${risk}`,
            ]),
          ]
        : [
            [
              "Resultado",
              count === 0 ? "Sin coincidencias documentadas" : "Sin desglose para grupos pequeños",
            ],
          ]),
    ],
    limits: [
      "S1 registra el tiempo libre de progresión en días y carece de la fecha de primera respuesta. El esquema registrado puede ser incompleto.",
      `Con menos de ${minimum} casos se omiten los desenlaces y se agrupan los recuentos positivos pequeños salvo los del recorrido publicado.`,
      ...(stats
        ? [
            "Kaplan–Meier en plazos fijos. IC puntual del 95 % de Greenwood con transformación log-log. Los casos sin seguimiento quedan fuera de la estimación.",
          ]
        : []),
    ],
    source: `Ravi et al. Nat Genet (2023), tablas S1 y S5 · ${supplement} · SHA-256 ${data.digest}`,
  };
  return { steps, count, stats, highlights, report };
}
export function cohortReport(data: Source, q: Query) {
  return data.kind === "aggregate" ? publishedAnalysis(data, q).report : analyze(data, q).report;
}
