import type { Report } from "./notebook.ts";

export const trialURL = "https://pmc.ncbi.nlm.nih.gov/articles/PMC10082300/";
export const trialDOI = "https://doi.org/10.1200/JCO.22.01990";
export const labels = { neg: "< 1 %", mid: "1–49 %", high: "≥ 50 %", total: "Todos" };
export type Group = keyof typeof labels;
export const metrics = {
  dor: "Respuesta y duración",
  os: "Supervivencia global",
  pfs: "Sin progresión",
};
export type Metric = keyof typeof metrics;
export const treatments = ["Pembrolizumab + quimioterapia", "Placebo + quimioterapia"] as const;
export const months = [12, 24, 36, 48, 60] as const;
type Five = [number | null, number | null, number | null, number | null, number | null];
type Series = { median: number; values: Five; risk: Five };
type Arm = {
  n: number;
  cr: number;
  pr: number;
  sd: number;
  pd: number;
  ne: number;
  na: number;
  count48: number;
  orr: number;
  ci: [number, number];
  dor: Series;
  os: Series;
  pfs: Series;
};
function series(median: number, values: Five, risk: Five): Series {
  return { median, values, risk };
}
// Table A2 provides 4-year counts, not complete risk tables by TPS.
function subgroup(median: number, percent: number): Series {
  return series(median, [null, null, null, percent, null], [null, null, null, null, null]);
}
// Novello et al. 2023. Table A2 and Figures 1A–H and 2A, cutoff 2022-02-23.
// Each pair follows the paper: experimental arm then control. Null means unreported/NR.
export const groups: Record<Group, [Arm, Arm]> = {
  neg: [
    {
      n: 95,
      cr: 1,
      pr: 63,
      sd: 21,
      pd: 5,
      ne: 3,
      na: 2,
      count48: 6,
      orr: 67.4,
      ci: [57, 76.6],
      dor: subgroup(6.9, 16.8),
      os: series(15, [64.2, 29.5, 22.1, 15.8, 10.7], [61, 28, 21, 15, 3]),
      pfs: series(6.3, [31.6, 14.7, 11.6, 9.5, 7.1], [30, 14, 11, 8, 3]),
    },
    {
      n: 99,
      cr: 5,
      pr: 36,
      sd: 34,
      pd: 18,
      ne: 2,
      na: 4,
      count48: 2,
      orr: 41.4,
      ci: [31.6, 51.8],
      dor: subgroup(5.7, 21),
      os: series(11, [45.1, 31.8, 16.4, 13.1, 13.1], [44, 31, 15, 12, 3]),
      pfs: series(5.9, [20.7, 12.4, 9, 6.7, 6.7], [20, 11, 8, 6, 1]),
    },
  ],
  mid: [
    {
      n: 103,
      cr: 6,
      pr: 50,
      sd: 30,
      pd: 9,
      ne: 1,
      na: 7,
      count48: 8,
      orr: 54.4,
      ci: [44.3, 64.2],
      dor: subgroup(11.1, 23.9),
      os: series(18, [66, 38.8, 31.1, 24.1, 20.6], [68, 40, 32, 24, 5]),
      pfs: series(8.2, [39.8, 22.3, 16.1, 14.9, 11.8], [41, 23, 13, 11, 3]),
    },
    {
      n: 104,
      cr: 3,
      pr: 42,
      sd: 40,
      pd: 9,
      ne: 2,
      na: 8,
      count48: 2,
      orr: 43.3,
      ci: [33.6, 53.3],
      dor: subgroup(4.8, 8.1),
      os: series(13.1, [53.4, 25.3, 17.5, 9.7, 7.6], [55, 26, 18, 10, 1]),
      pfs: series(6, [19.2, 7.7, 5.8, 3.8, null], [20, 8, 6, 2, 0]),
    },
  ],
  high: [
    {
      n: 73,
      cr: 3,
      pr: 44,
      sd: 14,
      pd: 3,
      ne: 2,
      na: 7,
      count48: 8,
      orr: 64.4,
      ci: [52.3, 75.3],
      dor: subgroup(10.4, 24),
      os: series(19.9, [63, 39.7, 37, 24.7, 23.3], [46, 29, 27, 18, 2]),
      pfs: series(8.3, [36.8, 25.5, 21, 15, 15], [26, 17, 14, 9, 1]),
    },
    {
      n: 73,
      cr: 3,
      pr: 19,
      sd: 26,
      pd: 12,
      ne: 3,
      na: 10,
      count48: 3,
      orr: 30.1,
      ci: [19.9, 42],
      dor: subgroup(4.6, 17.5),
      os: series(11.5, [48.7, 37.6, 23.1, 14.4, 8.3], [35, 26, 16, 10, 3]),
      pfs: series(4.2, [15.3, 9.8, 7, 5.6, null], [11, 7, 5, 4, 0]),
    },
  ],
  total: [
    {
      n: 278,
      cr: 10,
      pr: 163,
      sd: 66,
      pd: 17,
      ne: 6,
      na: 16,
      count48: 24,
      orr: 62.2,
      ci: [56.2, 68],
      dor: series(9, [39.2, 30.6, 24.7, 21.6, 20.1], [64, 49, 35, 24, 2]),
      os: series(17.2, [64.7, 36, 29.9, 21.9, 18.4], [180, 100, 83, 60, 10]),
      pfs: series(8, [36.3, 20.7, 16.1, 13.3, 10.8], [100, 56, 40, 30, 7]),
    },
    {
      n: 281,
      cr: 11,
      pr: 98,
      sd: 102,
      pd: 40,
      ne: 7,
      na: 23,
      count48: 7,
      orr: 38.8,
      ci: [33.1, 44.8],
      dor: series(4.9, [27, 20.5, 17.6, 16, null], [23, 15, 12, 7, 0]),
      os: series(11.6, [49.6, 30.8, 18.6, 12.3, 9.7], [137, 84, 50, 33, 7]),
      pfs: series(5.1, [19.2, 10.1, 7.5, 5.6, 3.5], [53, 27, 20, 14, 1]),
    },
  ],
};
// Figure 1. Hazard ratios compare the two arms over follow-up. The two
// confidence intervals after each HR belong to the 60-month rates.
type Interval = [number, number];
type SurvivalPanel = { hr: [number, number, number]; ratesCI: [Interval, Interval | null] };
export const survivalPanels: Record<Group, Record<"os" | "pfs", SurvivalPanel>> = {
  total: {
    os: {
      hr: [0.71, 0.59, 0.85],
      ratesCI: [
        [13.8, 23.4],
        [6.5, 13.7],
      ],
    },
    pfs: {
      hr: [0.62, 0.52, 0.74],
      ratesCI: [
        [6.9, 15.6],
        [1.4, 7.1],
      ],
    },
  },
  high: {
    os: {
      hr: [0.68, 0.47, 0.97],
      ratesCI: [
        [14.4, 33.5],
        [3.2, 16.4],
      ],
    },
    pfs: { hr: [0.48, 0.33, 0.69], ratesCI: [[7.8, 24.4], null] },
  },
  mid: {
    os: {
      hr: [0.61, 0.45, 0.83],
      ratesCI: [
        [13.2, 29.0],
        [3.5, 13.8],
      ],
    },
    pfs: { hr: [0.6, 0.45, 0.81], ratesCI: [[6.1, 19.6], null] },
  },
  neg: {
    os: {
      hr: [0.83, 0.61, 1.13],
      ratesCI: [
        [4.8, 19.2],
        [7.3, 20.7],
      ],
    },
    pfs: {
      hr: [0.7, 0.52, 0.95],
      ratesCI: [
        [2.6, 14.6],
        [2.8, 13.1],
      ],
    },
  },
};
const panels = { neg: ["D", "H"], mid: ["C", "G"], high: ["B", "F"], total: ["A", "E"] };
export const fmt = (x: number) => x.toFixed(1).replace(".", ",");
export const pct = (x: number | null | undefined) => (x == null ? "Sin dato" : `${fmt(x)} %`);
export const interval = (a: Arm) => `${a.ci.map(fmt).join("–")} %`;
export const scope = (g: Group) => (g === "total" ? "Población completa" : `PD-L1 (TPS) ${labels[g]}`);
export const responders = (a: Arm) => a.cr + a.pr;
export function locator(g: Group, m: Metric): string {
  if (m === "dor") return g === "total" ? "Tabla A2 y figura 2A" : "Tabla A2";
  return `Figura 1${panels[g][m === "os" ? 0 : 1]}`;
}
export function evidence(g: Group, m: Metric): Report {
  const arms = groups[g];
  const row = (key: string, get: (a: Arm) => number | string) => [
    key,
    ...arms.map((a) => String(get(a))),
  ];
  const dor = m === "dor";
  const rows = [row("Participantes asignados", (a) => a.n)];
  if (dor)
    rows.push(
      row("Respuesta completa", (a) => a.cr),
      row("Respuesta parcial", (a) => a.pr),
      row("Enfermedad estable u otra sin progresión", (a) => a.sd),
      row("Progresión", (a) => a.pd),
      row("No evaluable", (a) => a.ne),
      row("Sin evaluación", (a) => a.na),
      row("Respuesta objetiva", (a) => pct(a.orr)),
      row("IC del 95 % para la respuesta", interval),
      row("Respondedores para el análisis de duración", responders),
    );
  rows.push(row(dor ? "Mediana de duración (meses)" : "Mediana (meses)", (a) => fmt(a[m].median)));
  if (dor) rows.push(row("Casos con duración ≥ 48 meses (A2)", (a) => a.count48));
  for (const [i, month] of months.entries()) {
    rows.push(
      row(`${dor ? "Respuesta mantenida" : metrics[m]} a ${month} meses`, (a) =>
        m === "pfs" && a[m].values[i] === null ? "NR" : pct(a[m].values[i]),
      ),
    );
    if (!dor || g === "total")
      rows.push(row(`En riesgo a ${month} meses`, (a) => a[m].risk[i] ?? "Sin dato"));
  }
  if (m !== "dor") {
    const { hr, ratesCI } = survivalPanels[g][m];
    const [ratio, low, high] = hr.map((x) => x.toFixed(2).replace(".", ","));
    rows.push(
      [
        "IC del 95 % de la tasa a 60 meses",
        ...ratesCI.map((ci) => (ci ? `${ci.map(fmt).join("–")} %` : "NR")),
      ],
      [
        "Razón de riesgos (HR) e IC del 95 % durante el seguimiento",
        `${ratio} (${low}–${high})`,
        "Referencia",
      ],
    );
  }
  return {
    title: `KEYNOTE-407 · ${metrics[m]}`,
    context: `${scope(g)} · Primera línea, estadio IV en el ensayo · Corte 23 feb 2022`,
    columns: ["Medida", ...treatments],
    rows,
    limits: [
      dor
        ? "Duración desde la primera evidencia de respuesta confirmada hasta progresión o muerte. Comparar solo a los respondedores puede introducir sesgo."
        : m === "os"
          ? "Tiempo desde la asignación hasta la muerte por cualquier causa. Se permitió el cruce al tratamiento experimental."
          : "Tiempo desde la asignación hasta progresión o muerte. Es distinto de la duración de la respuesta.",
      ...(m !== "dor"
        ? [
            "El HR compara el riesgo instantáneo del evento entre los brazos durante el seguimiento. El grupo con placebo y quimioterapia es la referencia.",
          ]
        : []),
      g === "total"
        ? "Incluye 12 participantes sin TPS evaluable."
        : "Subgrupo exploratorio. El ensayo exigió estadio IV al ingreso. La tabla no identifica el estadio al diagnóstico.",
      m === "pfs"
        ? "Kaplan–Meier. NR indica ausencia de estimación numérica en la figura. Con pocas personas en riesgo la precisión disminuye."
        : "Kaplan–Meier. Sin dato indica un plazo sin cifra publicada en la tabla o figura. Con pocas personas en riesgo la precisión disminuye.",
    ],
    source: `Novello et al. J Clin Oncol (2023) · ${locator(g, m)} · ${trialDOI}`,
  };
}
