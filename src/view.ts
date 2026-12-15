import type { Report } from "./notebook.ts";
import {
  type Group,
  type Metric,
  evidence,
  groups,
  labels,
  metrics,
  months,
  fmt,
  pct,
  scope,
  responders,
  interval,
  treatments,
  trialURL,
  locator,
} from "./trial.ts";

const paths = {
  pathology:
    '<path d="m8 4 3-2 6 8-4 3zM5 21h14M10 17h9M7 14a7 7 0 0 1 2-7M3 14h8m-5 1a7 7 0 0 0 6 6"/>',
  discover: '<circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/>',
  trial: '<path d="M3 20h18M5 16l5-6 4 3 6-9M15 4h5v5"/>',
  cohort:
    '<circle cx="9" cy="8" r="3.5"/><path d="M2 20v-1a6 5 0 0 1 6-5h2a6 5 0 0 1 6 5v1m0-15a3.5 3.5 0 0 1 0 6.5M18.5 15Q22 16 22 20"/>',
  book: '<rect x="5" y="3" width="15" height="18" rx="2"/><path d="M10 3v18M3 8h4m-4 4h4m-4 4h4"/>',
  sources: '<path d="M12 6c-3-2-6-2-10-1v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1v14"/>',
  save: '<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3h11A1.5 1.5 0 0 1 19 4.5V21l-7-4.5L5 21Z"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  right: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  external: '<path d="M14 4h6v6m0-6-10 10m0-9H5a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.3"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
  upload: '<path d="M12 15V3m-5 5 5-5 5 5M4 16v4h16v-4"/>',
  table: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M10 10v10"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  back: '<path d="M4 12h16M10 6l-6 6 6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  print: '<path d="M6 9V3h12v6M6 18H3V9h18v9h-3M6 14h12v7H6z"/>',
  reset: '<path d="M4 5v6h6M5 10a8 8 0 1 1 1 8"/>',
};
export function icon(k: keyof typeof paths) {
  return `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[k]}</svg>`;
}
const lung = `<path d="M16 8c-3 1-7 5-9 10S2 31 4 35c1 2 4 2 8 0l5-3c1-1 1-2 1-5V11q0-4-2-3Z" fill="currentColor" />
<path d="M19 16 10 26m5-5-1-5m-1 7 2 5" stroke="white" stroke-width="1.8" fill="none" stroke-linecap="round"/>`;
export const logo = `<svg width="38" height="38" viewBox="0 0 42 42" aria-hidden="true"><path d="M21 3v11l-5 5m5-5 5 5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>${lung}<g transform="translate(42) scale(-1 1)">${lung}</g></svg>`;
export function esc(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
export function link(href: string, text: string) {
  return `<a href="${esc(href)}" target="_blank" rel="noreferrer">${esc(text)} ${icon("external")}</a>`;
}
export function table(columns: string[], rows: string[][]) {
  return `<table><thead><tr>${columns.map((x) => `<th scope="col">${esc(x)}</th>`).join("")}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((x, i) => (i === 0 ? `<th scope="row">${esc(x)}</th>` : `<td>${esc(x)}</td>`)).join("")}</tr>`).join("")}</tbody></table>`;
}
export function detail(r: Report) {
  return `<details class="panel detail"><summary>${icon("table")} Datos y método ${icon("down")}</summary><div>${table(r.columns, r.rows)}
 <ul>${r.limits.map((x) => `<li>${esc(x)}</li>`).join("")}</ul><p class="hash">${esc(r.source)}</p></div></details>`;
}
export function title(kicker: string, title: string, sub: string, buttons = "") {
  return `<div class="intro"><div><div class="kicker">${kicker}</div><h1 tabindex="-1">${title}</h1><p>${sub}</p></div>${buttons ? `<div class="actions">${buttons}</div>` : ""}</div>`;
}
export function analysisActions(saved: boolean) {
  return `<button data-act="export" class="btn">${icon("download")} Exportar</button><button class="btn primary" data-act="${saved ? "book" : "save"}">${icon(saved ? "check" : "save")} ${saved ? "Ver en cuaderno" : "Guardar análisis"}</button>`;
}
export function choices(
  key: string,
  values: Record<string, string>,
  current: string,
  description: string,
  style = "segments",
) {
  return `<div class="${style}" role="group" aria-label="${description}">${Object.entries(values)
    .map(
      ([v, label]) =>
        `<button data-${key}="${v}" aria-pressed="${v === current}">${esc(label)}</button>`,
    )
    .join("")}</div>`;
}

function dots(n: number, yes: number) {
  const cols = n > 120 ? 28 : 20;
  const count = Math.ceil(n / cols);
  return `<svg class="matrix" aria-hidden="true" viewBox="0 0 ${cols * 12} ${count * 12}" preserveAspectRatio="xMinYMid meet">${Array.from({ length: n }, (_, i) => `<circle cx="${6 + (i % cols) * 12}" cy="${6 + Math.floor(i / cols) * 12}" r="4.3" fill="${i < yes ? "currentColor" : "#dce1e4"}"/>`).join("")}</svg>`;
}
function response(g: Group) {
  const pair = groups[g];
  return `<div class="response">
 <div class="rates">
   <h2>Respuesta objetiva</h2><p>Cada punto equivale a un participante del grupo.</p>
   ${pair
     .map(
       (a, i) => `<div class="arm tone${i}"><h3>${treatments[i]}</h3>
   <div class="picture">${dots(a.n, responders(a))}<div class="number"><strong>${pct(a.orr)}</strong><span>${responders(a)} de ${a.n}</span></div></div>
   <p class="ci">IC del 95 % · ${interval(a)}</p></div>`,
     )
     .join("")}
   <div class="legend"><span><i></i><i class="violet"></i>Respuesta confirmada</span><span><i class="gray"></i>Sin respuesta confirmada</span></div>
 </div>
 <div class="duration">
   <h2>Duración de la respuesta</h2><p>Solo en personas con respuesta completa o parcial.</p>
   <div class="compare">
    <div class="cols"><span>Medida</span><span class="tone0">Pembrolizumab</span><span class="tone1">Placebo</span></div>
    <div><span>Respondieron</span>${pair.map((a) => `<b>${responders(a)}</b>`).join("")}</div>
    <div><span>Mediana</span>${pair.map((a) => `<b>${fmt(a.dor.median)} meses</b>`).join("")}</div>
    ${[1, 3].map((i) => `<div><span>A ${months[i]} meses</span>${pair.map((a) => `<b class="${a.dor.values[i] == null ? "empty" : ""}">${pct(a.dor.values[i])}</b>`).join("")}</div>`).join("")}
   </div>
   <div class="explain">${icon("info")}<div>${g !== "total" ? `<strong>¿Y a los 24 meses?</strong><p>La tabla no separa ese plazo por PD-L1. Documenta ${pair[0].count48} casos con al menos 48 meses de respuesta en el primer grupo y ${pair[1].count48} en el segundo.</p><button class="text" data-group="total">Ver población completa ${icon("right")}</button>` : `<strong>¿A quién corresponde el porcentaje?</strong><p>El ${pct(pair[0].dor.values[1])} a 24 meses se estima entre los ${responders(pair[0])} respondedores del primer grupo. A ese plazo quedaban ${pair[0].dor.risk[1]} en riesgo.</p>`}</div></div>
 </div></div>`;
}
function survival(g: Group, m: "os" | "pfs") {
  const pair = groups[g];
  return `<div class="survival"><h2>${m === "os" ? "Supervivencia global" : "Supervivencia libre de progresión"}</h2>
 <p>Desde la asignación al azar · ${esc(scope(g))} · Estimaciones de Kaplan–Meier</p>
 <div class="serieskey">${pair.map((a, i) => `<div class="tone${i}">${treatments[i]} <span>· Mediana de ${fmt(a[m].median)} meses</span></div>`).join("")}</div>
 <div class="bars">${months
   .map(
     (month, k) =>
       `<div class="period"><span>${month} meses</span><div>${pair
         .map((a, i) => {
           const value = a[m].values[k];
           return `<div class="bar tone${i}" role="group" aria-label="${treatments[i]}"><div class="track"><i style="width:${value ?? 0}%"></i></div><b>${value == null ? "NR" : pct(value)}</b><small>n = ${a[m].risk[k]}</small></div>`;
         })
         .join("")}</div></div>`,
   )
   .join("")}</div>
 <p class="legend">n = personas todavía en riesgo a ese plazo. Con pocas personas, la estimación pierde precisión. NR = sin estimación numérica en la figura.</p></div>`;
}
export function trialView(g: Group, m: Metric, actions: string) {
  const [a, b] = groups[g];
  const linkTarget = m === "dor" ? "tblA2" : "fig1";
  return (
    title(
      "KEYNOTE-407 &nbsp; / &nbsp; Fase III",
      m === "dor"
        ? "¿Cuánto dura la respuesta?"
        : m === "os"
          ? "Supervivencia global"
          : "Supervivencia libre de progresión",
      "Cáncer pulmonar escamoso · Estadio IV · Primera línea",
      actions,
    ) +
    `<section class="panel analysis"><div class="filters"><div><strong>PD-L1 <span>(TPS)</span></strong>${choices("group", labels, g, "PD-L1 (TPS)")}</div><span class="count">${icon("cohort")} ${a.n + b.n} participantes</span></div>
 ${choices("metric", metrics, m, "Resultado clínico", "tabs")}
 ${m === "dor" ? response(g) : survival(g, m)}
 <div class="reference"><div class="refs">${link(`${trialURL}#${linkTarget}`, `Novello et al. · ${m === "dor" ? "Tabla A2" : locator(g, m)}`)}${g === "total" && m === "dor" ? link(`${trialURL}#fig2`, "Figura 2A") : ""}</div><span>Corte del 23 feb 2022</span></div></section>
 <p class="readout">${m === "dor" ? "Ambos grupos recibieron carboplatino y paclitaxel o nab-paclitaxel. Los porcentajes de duración son estimaciones de Kaplan–Meier. Comparar solo a quienes respondieron puede introducir sesgo." : "Ambos grupos recibieron carboplatino y paclitaxel o nab-paclitaxel. Consulta las cifras y las limitaciones de la comparación."}${g === "total" ? " El total incluye 12 personas sin TPS evaluable." : " Los resultados por subgrupo son exploratorios."}</p>
 ${m === "dor" ? `<a class="text" href="#duracion">Explorar los límites a dos años con TPS &lt; 1 % ${icon("right")}</a>` : ""}
 ${detail(evidence(g, m))}`
  );
}

export function download(name: string, value: string, type: string) {
  const a = document.createElement("a");
  a.download = name;
  a.href = URL.createObjectURL(new Blob([value], { type: `${type};charset=utf-8` }));
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
