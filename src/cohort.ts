import type { Report } from "./notebook.ts";
import { fmt, pct } from "./trial.ts";

export const supplement = "https://pmc.ncbi.nlm.nih.gov/articles/PMC10181943/#associated-data";
export const filters = {
  stage: {
    all: "Cualquier estadio",
    IV: "IV al diagnóstico",
    "I-III": "I a III al diagnóstico",
    missing: "Sin registro",
  },
  tps: { all: "Todos", neg: "< 1 %", mid: "1–49 %", high: "≥ 50 %", missing: "Sin medición" },
  line: { all: "Cualquier línea", first: "Primera", later: "2.ª o posterior" },
  regimen: {
    all: "Cualquier esquema",
    "407": "KEYNOTE-407",
    pembro: "Pembrolizumab",
    nivo: "Nivolumab",
    "nivo-ipi": "Nivo + ipi",
    other: "Otros esquemas",
  },
  smoking: { all: "Todos", never: "Nunca fumó", former: "Exfumador", current: "Fumador actual" },
  tmb: { all: "Con o sin dato", yes: "Con dato de TMB", no: "Sin TMB registrada" },
} as const;
export type Query = { [K in keyof typeof filters]: keyof (typeof filters)[K] };
export const all: Query = {
  stage: "all",
  tps: "all",
  line: "all",
  regimen: "all",
  smoking: "all",
  tmb: "all",
};
export const iv: Query = { ...all, stage: "IV" };
export const initial: Query = { ...iv, line: "first", tps: "neg", regimen: "407" };
export type Follow = { time: number; event: boolean };
type Response = "CR" | "PR" | "SD" | "PD" | "NE" | null;
type Person = {
  stage: "IV" | "I-III" | null;
  tps: number | null;
  line: number | null;
  regimen: Exclude<Query["regimen"], "all"> | null;
  smoking: Exclude<Query["smoking"], "all"> | null;
  response: Response;
  tmb: boolean | null;
  dor: Follow | null;
  pfs: Follow | null;
};
export type Dataset = { kind: "su2c" | "local"; total: number; rows: Person[]; digest: string };
export type Step = { label: string; n: number; missing: number };
export function select(data: Dataset, q: Query) {
  let rows = data.rows;
  const steps: Step[] = [
    { label: "Cohorte de origen", n: data.total, missing: 0 },
    { label: "Histología escamosa", n: rows.length, missing: 0 },
  ];
  function keep(label: string, predicate: (r: Person) => boolean | null) {
    let missing = 0;
    rows = rows.filter((r) => {
      const decision = predicate(r);
      if (decision === null) missing++;
      return decision === true;
    });
    steps.push({ label, n: rows.length, missing });
  }
  if (q.stage !== "all")
    keep(`Estadio · ${filters.stage[q.stage]}`, (r) =>
      q.stage === "missing" ? r.stage === null : r.stage === null ? null : r.stage === q.stage,
    );
  if (q.tps === "missing") keep("Sin medición de TPS", (r) => r.tps === null);
  else if (q.tps !== "all") {
    keep("TPS numérico", (r) => (r.tps === null ? null : true));
    keep(
      `TPS ${filters.tps[q.tps]}`,
      (r) =>
        r.tps !== null &&
        (q.tps === "neg" ? r.tps < 1 : q.tps === "mid" ? r.tps >= 1 && r.tps < 50 : r.tps >= 50),
    );
  }
  if (q.line !== "all")
    keep(q.line === "first" ? "Primera línea" : "Segunda línea o posterior", (r) =>
      r.line === null ? null : q.line === "first" ? r.line === 1 : r.line > 1,
    );
  if (q.regimen !== "all")
    keep(`Esquema · ${filters.regimen[q.regimen]}`, (r) =>
      r.regimen === null ? null : r.regimen === q.regimen,
    );
  if (q.smoking !== "all")
    keep(filters.smoking[q.smoking], (r) => (r.smoking === null ? null : r.smoking === q.smoking));
  if (q.tmb !== "all") keep(filters.tmb[q.tmb], (r) => (q.tmb === "yes" ? r.tmb : r.tmb !== true));
  return { steps, rows };
}

export type Point = {
  time: number;
  risk: number;
  events: number;
  censors: number;
  s: number;
  ci: [number, number] | null;
};
// Kaplan–Meier product limit. Count events before censoring at the same time.
// The complementary log-log transform has no finite interval at S=0 or 1.
export function km(input: Follow[]): Point[] {
  const sorted = [...input].sort((a, b) => a.time - b.time);
  const points: Point[] = [];
  let variance = 0,
    s = 1,
    i = 0;
  while (i < sorted.length) {
    const time = sorted[i]?.time;
    if (time === undefined || !Number.isFinite(time) || time < 0) throw Error("Tiempo no válido");
    const start = i,
      risk = input.length - start;
    let events = 0;
    while (i < sorted.length && sorted[i]?.time === time) {
      if (sorted[i]?.event) events++;
      i++;
    }
    s *= (risk - events) / risk;
    if (risk > events) variance += events / (risk * (risk - events));
    const delta = (1.959963984540054 * Math.sqrt(variance)) / Math.abs(Math.log(s));
    const ci: Point["ci"] = s > 0 && s < 1 ? [s ** Math.exp(delta), s ** Math.exp(-delta)] : null;
    points.push({ time, risk, events, censors: i - start - events, s, ci });
  }
  return points;
}
export function at(points: Point[], t: number) {
  if (!points.length) return null;
  let s = 1,
    ci: Point["ci"] = null;
  for (const p of points) {
    if (p.time > t) return { risk: p.risk, s, ci };
    s = p.s;
    ci = p.ci;
    if (p.time === t) return { risk: p.risk, s, ci };
  }
  return s === 0 ? { s, ci, risk: 0 } : null;
}
export const header =
  "row_id,stage,tps_pct,line,regimen,smoking,response,dor_months,dor_event,tmb_available";
export const template = `${header}\r\n`;
function code<T extends string>(
  raw: string | undefined,
  allowed: readonly T[],
  column: string,
): T | null {
  if (!raw) return null;
  const value = allowed.find((x) => raw === x);
  if (!value) throw Error(`${column} fuera del catálogo`);
  return value;
}
function numeric(raw: string | undefined, max: number, column: string, integer = false): number | null {
  if (!raw) return null;
  const x = Number(raw);
  if (
    !/^(0|[1-9]\d*)(\.\d+)?$/.test(raw) ||
    x > max ||
    !Number.isFinite(x) ||
    (integer && (!Number.isSafeInteger(x) || x === 0))
  )
    throw Error(`${column} inválido`);
  return x;
}
// Intentionally closed vocabulary. Do not store or display any input identifiers.
export function parseCsv(text: string, digest = ""): Dataset {
  const lines = text
    .replace(/^\uFEFF/, "")
    .trimEnd()
    .split(/\r?\n/);
  if (lines.shift() !== header)
    throw Error("Encabezados incorrectos. Utiliza la plantilla sin columnas adicionales.");
  if (!lines.length || lines.length > 50000) throw Error("Se requieren de 1 a 50 000 filas.");
  const ids = new Set<number>();
  const rows = lines.map((line, i): Person => {
    try {
      const cells = line.split(",").map((v) => v.trim());
      if (cells.length !== 10) throw Error("se requieren diez columnas separadas por comas");
      const [id, stage, tps, therapy, regimen, smoking, bor, duration, event, tmb] = cells;
      const key = numeric(id, Number.MAX_SAFE_INTEGER, "row_id", true);
      if (!key || ids.has(key)) throw Error("row_id vacío o repetido");
      ids.add(key);
      const response = code(bor, ["CR", "PR", "SD", "PD", "NE"], "response");
      const time = numeric(duration, Number.MAX_SAFE_INTEGER, "dor_months");
      const status = code(event, ["0", "1"], "dor_event");
      if ((time === null) !== (status === null)) throw Error("faltan tiempo o evento de duración");
      if (time !== null && response !== "CR" && response !== "PR")
        throw Error("duración sin respuesta confirmada");
      const available = code(tmb, ["0", "1"], "tmb_available");
      return {
        stage: code(stage, ["IV", "I-III"], "stage"),
        tps: numeric(tps, 100, "tps_pct"),
        line: numeric(therapy, Number.MAX_SAFE_INTEGER, "line", true),
        regimen: code(regimen, ["407", "pembro", "nivo", "nivo-ipi", "other"], "regimen"),
        smoking: code(smoking, ["current", "former", "never"], "smoking"),
        response,
        dor: time === null ? null : { time, event: status === "1" },
        pfs: null,
        tmb: available === null ? null : available === "1",
      };
    } catch (error) {
      throw Error(`Fila ${i + 2} · ${error instanceof Error ? error.message : "dato no válido"}.`);
    }
  });
  return { kind: "local", total: rows.length, rows, digest };
}
export function analyze(data: Dataset, query: Query) {
  const { steps, rows } = select(data, query);
  const local = data.kind === "local";
  const times = rows.flatMap((r) => (local ? r.dor : r.pfs) ?? []);
  const curve = km(times);
  const responded = rows.filter((r) => r.response === "PR" || r.response === "CR");
  const responses = responded.length;
  const known = responded.filter((r) => r.dor && (r.dor.event || r.dor.time > 24));
  const beyond = known.filter((r) => r.dor && r.dor.time > 24).length;
  const paired = known.filter((r) => r.tmb).length;
  const available = responded.filter((r) => r.tmb).length;
  const counts = [
    ["Duración observada mayor de 24 meses", String(beyond)],
    ["Progresión o muerte hasta el mes 24", String(known.length - beyond)],
    ["Duración indeterminada a 24 meses", String(responses - known.length)],
    ["Desenlace conocido a 24 meses y TMB documentada", String(paired)],
  ];
  const evaluated = rows.filter((r) => r.response && r.response !== "NE").length;
  const tmb = rows.filter((r) => r.tmb).length;
  const events = times.filter((x) => x.event).length;
  const name = local ? "Duración de respuesta" : "Supervivencia libre de progresión";
  const unit = local ? "meses" : "días";
  const horizons = local ? [6, 12, 24, 36, 48] : [90, 180, 365, 730, 1095];
  const horizon = local ? 24 : 730;
  const point = at(curve, horizon);
  const estimates = horizons.map((t) => {
    const p = at(curve, t);
    return [
      `${t} ${unit}`,
      p ? pct(p.s * 100) : "Sin estimación",
      p?.ci ? `${p.ci.map((x) => fmt(x * 100)).join("–")} %` : "—",
      String(p?.risk ?? 0),
    ];
  });
  const notes = local
    ? [
        "Duración desde la primera respuesta confirmada a progresión o muerte. Solo se incluyen respondedores con tiempo y evento registrados.",
        "Cohorte local declarada como escamosa. Verificar clasificación, protocolo de censura y unidades con la fuente.",
      ]
    : [
        "S1 no indica cuándo comenzó la respuesta. La supervivencia libre de progresión (SLP) no mide su duración.",
        "Se usan los días de SLP armonizados de S1. Un esquema ausente en Agent_PD1 no descarta tratamientos adicionales.",
      ];
  if (local && responses > times.length)
    notes.push(
      `Falta seguimiento de ${responses - times.length} respondedores. El resultado parcial puede estar sesgado.`,
    );
  if (local)
    notes.push(
      "Para el recuento individual, la censura hasta el mes 24 inclusive o la falta de seguimiento deja la duración indeterminada. Estos recuentos no sustituyen la estimación Kaplan–Meier.",
    );
  const outcomeRows =
    times.length === 0
      ? []
      : [
          [`${name} · con tiempo y evento`, String(times.length)],
          ["Eventos", String(events)],
          ["Censuras", String(times.length - events)],
          ...estimates.flatMap(([t, s, ci, risk]) => [
            [`${name} a ${t}`, `${s} · IC 95 % ${ci} · en riesgo ${risk}`],
          ]),
        ];
  const report: Report = {
    title: `${local ? "CSV en el navegador" : "SU2C-MARK"} · ${rows.length} de ${data.total}`,
    context:
      steps
        .slice(2)
        .map((x) => x.label)
        .join(" · ") || "Toda la histología escamosa",
    columns: ["Medida", "Valor"],
    rows: [
      ...steps.flatMap((x) => [
        [x.label, String(x.n)],
        ...(x.missing ? [[`${x.label} · excluidos sin dato`, String(x.missing)]] : []),
      ]),
      ...(rows.length
        ? [
            ["Respuesta evaluable", String(evaluated)],
            ["Respuesta completa o parcial", String(responses)],
            ["Con TMB documentada", String(tmb)],
            ["Respondedores con TMB documentada", String(available)],
          ]
        : [["Resultado", "Sin personas elegibles documentadas"]]),
      ...(local
        ? responses
          ? counts
          : [["Duración de respuesta", "Sin respondedores documentados"]]
        : [["Duración de respuesta", "No disponible en S1"]]),
      ...outcomeRows,
    ],
    limits: [
      ...notes,
      times.length === 0
        ? "Sin estimación de duración. Se requieren personas elegibles, respuesta confirmada y seguimiento."
        : "Kaplan–Meier con IC del 95 % de Greenwood (log-log). Los faltantes se excluyen del cálculo correspondiente. Resultados exploratorios, sin inferencia individual.",
    ],
    source: `${local ? "CSV en el navegador" : `Ravi et al. Nat Genet (2023), tablas S1 y S5 · ${supplement}`} · SHA-256 ${data.digest}`,
  };
  return {
    steps,
    counts,
    rows,
    responses,
    evaluated,
    tmb,
    curve,
    events,
    n: times.length,
    name,
    unit,
    horizon,
    point,
    estimates,
    report,
  };
}
