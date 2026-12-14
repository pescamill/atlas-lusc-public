import { type Source, countText, publishedAnalysis, minimum } from "./aggregate.ts";
import { type Point, type Query, analyze, filters, initial, supplement } from "./cohort.ts";
import { analysisActions, esc, icon, link, table, title, detail } from "./view.ts";
import { pct, fmt } from "./trial.ts";

export const filterNames = {
  stage: "Estadio al diagnóstico",
  tps: "PD-L1 (TPS)",
  line: "Línea de tratamiento",
  regimen: "Esquema registrado",
  smoking: "Tabaquismo",
  tmb: "Carga mutacional (TMB)",
};
type Analysis = ReturnType<typeof analyze>;
function kmPlot(points: Point[], end: number, unit: string) {
  const step = unit === "días" ? 365 : 12;
  const every = step * Math.ceil(end / (5 * step));
  const ticks = Array.from({ length: Math.floor(end / every) + 1 }, (_, i) => i * every);
  const x = (t: number) => 52 + (535 * t) / end;
  const y = (s: number) => 182 - 166 * s;
  let path = `M52 ${y(1)}`;
  let censored = "";
  for (const p of points) {
    if (p.time > end) break;
    path += ` H${x(p.time)} V${y(p.s)}`;
    if (p.censors)
      censored += `<path d="M${x(p.time)} ${y(p.s) - 4}v8" stroke="#9c510f" stroke-width="2"/>`;
  }
  const last = points.at(-1);
  if (last && (last.time >= end || last.s === 0)) path += ` H${x(end)}`;
  return `<svg class="curve" role="img" aria-label="Curva de Kaplan–Meier en ${unit}. Los puntos de referencia están en la tabla." viewBox="0 0 610 224">
  ${[0, 25, 50, 75, 100].map((v) => `<text text-anchor="end" x="44" y="${y(v / 100) + 5}">${v} %</text><path stroke="#dce4e5" d="M52 ${y(v / 100)}h535"/>`).join("")}
  ${ticks.map((t) => `<text text-anchor="middle" x="${x(t)}" y="205">${t}</text>`).join("")}
  <path d="${path}" stroke="currentColor" stroke-width="2.5" fill="none"/>${censored}</svg>`;
}
function result(a: Analysis, query: Query) {
  const count = a.rows.length;
  const message = `<div class="feasibility"><h2>Seguimiento de quienes respondieron</h2>${table(["Desenlace individual", "Casos"], a.counts)}
 <p>Sin seguimiento o con censura hasta el mes 24 inclusive, el resultado individual queda indeterminado. Estos recuentos no son las estimaciones de la curva.</p></div>`;
  if (!count) {
    const zero = a.steps.find((s) => s.n === 0);
    return `<div class="zero"><h2>Sin coincidencias documentadas</h2><p>El recuento llega a cero en «${esc(zero?.label ?? "")}». No podemos estimar una tasa con esta selección.</p>
    <button class="btn" data-act="${query.regimen === "407" ? "any-drug" : "reset"}">${icon("reset")} ${query.regimen === "407" ? "Quitar filtro de esquema" : "Restablecer filtros"}</button></div>`;
  }
  const stats = [
    [count, "Seleccionados"],
    [a.evaluated, "Respuesta evaluable"],
    [a.responses, "Respuesta completa o parcial"],
    [a.tmb, "Con TMB documentada"],
  ];
  const summary = `<div class="stats">${stats.map(([n, name]) => `<div><strong>${n}</strong><span>${name}</span></div>`).join("")}</div>`;

  if (a.n === 0)
    return `${summary + message}<div class="zero"><h2>Falta seguimiento para esta selección</h2><p>Se requiere respuesta completa o parcial confirmada, duración en meses y estado del evento.</p></div>`;
  const max = a.curve.at(-1)?.time ?? 0;
  const end = Math.max(24, Math.ceil(max / 12) * 12);
  const info = a.point
    ? `<strong>${pct(a.point.s * 100)}</strong><span>En riesgo · ${a.point.risk}</span><span>${a.point.ci ? `IC 95 % · ${a.point.ci.map((x) => fmt(x * 100)).join("–")} %` : "IC no estimable"}</span>`
    : "<strong>Sin estimación</strong><span>Seguimiento insuficiente</span>";
  const missing = a.responses - a.n;
  return `${summary + message}<div class="km">
 <h2>${a.name}</h2><p>Desde la primera respuesta. Seguimiento (${a.n}) · Eventos (${a.events}) · Censuras (${a.n - a.events})</p>
 ${missing ? `<p class="warning">Sin seguimiento utilizable · ${missing}. Excluir estos casos puede sesgar la estimación.</p>` : ""}
 <div class="km-value"><span>A ${a.horizon} ${a.unit}</span>${info}</div>
 ${kmPlot(a.curve, end, a.unit)}
 <div class="axis"><span>Tiempo en ${a.unit}</span><span>┊ Censura</span></div>
 ${table(["Plazo", "Estimación", "IC 95 %", "En riesgo"], a.estimates)}
 <p>Las personas censuradas dejan de aportar seguimiento sin un evento observado. «En riesgo» cuenta las que seguían en observación justo antes del plazo. Con pocas personas, las estimaciones son inestables.</p></div>`;
}
function publishedResult(a: ReturnType<typeof publishedAnalysis>, query: Query) {
  const { stats, count } = a;
  if (!stats) {
    const empty = count === 0;
    const reset = query.regimen === "407" && empty;
    return `<div class="zero"><h2>${empty ? "Sin coincidencias documentadas" : "Grupo pequeño"}</h2><p>${empty ? `El recuento llega a cero en «${esc(a.steps.find((s) => s.n === 0)?.label ?? "")}». Revisa los criterios y los datos disponibles.` : `Con menos de ${minimum} casos mostramos solo el recuento. Amplía la selección para ver resultados.`}</p>
    <button class="btn" data-act="${reset ? "any-drug" : "reset"}">${icon("reset")} ${reset ? "Quitar filtro de esquema" : "Quitar filtros"}</button></div>`;
  }
  return `<div class="stats">${[["Seleccionados", count], ...a.highlights].map(([label, n]) => `<div><strong>${n}</strong><span>${label}</span></div>`).join("")}</div>
  <div class="km"><h2>Supervivencia libre de progresión</h2>
  <p>Con seguimiento · ${stats.n} &nbsp; Eventos · ${stats.events} &nbsp; Censuras · ${stats.n - stats.events}</p>
  ${stats.n < count ? `<p class="warning">Quedan fuera de la estimación ${count - stats.n} casos sin seguimiento utilizable.</p>` : ""}
  <div class="rates-table">${table(["Plazo", "Estimación", "IC 95 %", "En riesgo"], stats.estimates)}</div>
  <p>Estimaciones de Kaplan–Meier a plazos fijos. «En riesgo» cuenta a quienes seguían en observación justo antes de cada plazo. Con pocas personas aumenta la incertidumbre.</p></div>`;
}
export function explorer(data: Source, query: Query, saved: boolean, hasLocal: boolean) {
  const local = data.kind === "local";
  const analysis = data.kind === "aggregate" ? publishedAnalysis(data, query) : analyze(data, query);
  const selected = "count" in analysis ? analysis.count : analysis.rows.length;
  const content = "count" in analysis ? publishedResult(analysis, query) : result(analysis, query);
  const isInitial = Object.keys(initial).every(
    (k) => query[k as keyof Query] === initial[k as keyof Query],
  );
  return (
    title(
      local
        ? "Datos propios &nbsp; / &nbsp; En este navegador"
        : "SU2C-MARK &nbsp; / &nbsp; Tablas S1 y S5",
      "Explorar la cohorte",
      local
        ? "El archivo se procesa en esta pestaña. Solo se guardan los análisis que elijas."
        : "Explora los casos de cáncer pulmonar escamoso con los filtros de la cohorte.",
      analysisActions(saved),
    ) +
    `<div class="toolbar"><div class="actions"><button class="btn" data-act="exact" aria-pressed="${isInitial}">Pregunta del proyecto</button>
 <button class="text" data-act="reset">${icon("reset")} Quitar filtros</button></div>
 <div class="actions">${hasLocal ? `<button data-act="${local ? "su2c" : "local"}" class="text">${local ? "Ver SU2C-MARK" : "Ver mi CSV"}</button>` : ""}<button class="btn" data-act="import">${icon("upload")} Importar CSV</button>${hasLocal ? `<button class="text" data-act="forget">Cerrar CSV</button>` : ""}</div></div>
 <div class="explorer"><details class="panel filter-panel"><summary>Filtros <span>${Object.values(query).filter((v) => v !== "all").length || "Todos"}</span> ${icon("down")}</summary><div class="criteria">${(
   Object.keys(filters) as (keyof Query)[]
 )
   .map(
     (k) =>
       `<label>${filterNames[k]}<select data-filter="${k}">${Object.entries(filters[k])
         .map(
           ([value, text]) =>
             `<option value="${value}" ${query[k] === value ? "selected" : ""}>${esc(text)}</option>`,
         )
         .join("")}</select></label>`,
   )
   .join("")}
 <p>«Pregunta del proyecto» selecciona estadio IV al diagnóstico, TPS &lt; 1 %, primera línea y esquema KEYNOTE-407.</p>
 <p>KEYNOTE-407 combina pembrolizumab, carboplatino y paclitaxel o nab-paclitaxel. Nivo + ipi indica nivolumab e ipilimumab.</p></div></details>
 <section class="panel results">
 <div class="flow"><div class="between"><h2>Recuento acumulado</h2><span class="count">${countText(selected)} de ${data.total}</span></div>
 ${analysis.steps.map((s) => `<div class="step"><span>${esc(s.label)}</span><div class="track"><i style="width:${(100 * Math.max(s.n, 0)) / data.total}%"></i></div><b>${countText(s.n)}</b>${s.missing ? `<small>${countText(s.missing)} sin dato</small>` : ""}</div>`).join("")}</div>
 ${!local ? `<div class="explain">${icon("info")}<div><strong>Falta la fecha de la primera respuesta</strong><p>Estas cifras miden el tiempo libre de progresión. Para estudiar cuánto duró la respuesta necesitamos conocer su fecha de inicio.</p></div></div>` : ""}
 ${content}<div class="reference">${local ? `<span>Mi CSV · SHA-256 ${esc(data.digest.slice(0, 12))}…</span>` : link(supplement, "Ravi et al. · Tablas S1 y S5")}<span>Exploratorio</span></div></section>
 </div>${detail(analysis.report)}`
  );
}
export const guide = `<p>Usa una fila por persona con histología escamosa. Importa únicamente datos anonimizados cuyo uso esté autorizado. Los datos se procesan en tu navegador. Cierra el CSV o recarga la página para retirarlo. Si guardas un análisis, el cuaderno conserva sus resultados agregados.</p>
 <button class="btn" data-act="template">${icon("download")} Plantilla CSV</button>
 <details><summary>Diccionario de las diez columnas ${icon("down")}</summary>
 <p>CSV en UTF-8, separado por comas, sin comillas. Utiliza punto decimal. Deja vacíos los datos desconocidos.</p>
 ${table(
   ["Columna", "Valores"],
   [
     ["row_id", "Entero positivo y único, creado para este archivo. Sin datos identificables."],
     ["stage", "IV o I-III al diagnóstico inicial."],
     ["tps_pct", "Porcentaje de PD-L1 entre 0 y 100. El valor 1 significa 1 %."],
     ["line", "Línea de la terapia registrada. Entero desde 1."],
     [
       "regimen",
       "407 (pembrolizumab + carboplatino + paclitaxel o nab-paclitaxel), pembro, nivo, nivo-ipi u other. Usa 407 solo para la combinación documentada.",
     ],
     ["smoking", "never, former o current (nunca, anterior o actual)."],
     [
       "response",
       "CR o PR confirmada (completa o parcial), SD (estable), PD (progresión), NE (no evaluable). RECIST 1.1.",
     ],
     [
       "dor_months",
       "Solo CR o PR. Meses desde la primera evidencia de respuesta hasta el evento o la última evaluación válida.",
     ],
     [
       "dor_event",
       "1 si progresión o muerte, 0 si censura. Siempre junto a dor_months. Aplicar la misma regla de censura a toda la cohorte.",
     ],
     ["tmb_available", "1 con medición de carga mutacional, 0 sin medición. No se importa el valor."],
   ],
 )}
 <p>Hasta 50 000 filas y 5 MB. La plantilla presupone un solo protocolo de seguimiento. El programa no verifica la procedencia ni la clasificación clínica.</p></details>
 <label class="btn primary upload">${icon("upload")} Seleccionar archivo CSV<input id="file" type="file" accept=".csv,text/csv" aria-label="Elegir CSV"></label><div id="error" role="alert"></div>`;
