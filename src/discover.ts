import { reviews } from "./evidence.ts";
import {
  type Index,
  type Checks,
  type Question,
  questions,
  access,
  verdicts,
  states,
  candidates,
  search,
  evaluate,
  toCsv,
  classify,
} from "./screen.ts";
import { esc, link, title, icon, download } from "./view.ts";
import type { Dataset } from "./cohort.ts";

declare const DISCOVERY_DATA: { index: Index; checks: Checks };
const { index, checks } = DISCOVERY_DATA;
const records = candidates(index, checks, reviews);
const date = index.at.slice(0, 10);
const marks = new Set<string>();
const storage = "atlas-lusc-public.screen.v1";
try {
  const stored = JSON.parse(localStorage.getItem(storage) ?? "[]");
  if (Array.isArray(stored)) for (const r of records) if (stored.includes(r.id)) marks.add(r.id);
} catch {}
let question: Question = "strict",
  tmb = false,
  words = "",
  source = "",
  onlyMarked = false,
  offset = 0;
const size = 8;
const modes = { studies: "Viabilidad", index: "Buscar registros", file: "Evaluar mi cohorte" };
let mode: keyof typeof modes = "studies";
const results = () => evaluate(reviews, question, tmb);
const matches = () => search(records, words, source).filter((r) => !onlyMarked || marks.has(r.id));
const exportButton = (text: string) =>
  `<button class="btn" data-engine="export">${icon("download")} ${text}</button>`;
function renderEvidence() {
  const rows = results(),
    ready = rows.filter((r) => r.verdict === "ready").length;
  const primary = question === "strict" || question === "metastatic";
  const description = primary
    ? `Cáncer pulmonar escamoso metastásico · TPS de PD-L1 &lt; 1 % · primera línea con pembrolizumab, carboplatino y paclitaxel o nab-paclitaxel.${question === "strict" ? " Solo estadio IV inicial." : " Incluye recaídas metastásicas."}`
    : question === "response"
      ? "Análisis secundario de respuestas completas o parciales entre pacientes evaluables. Cualquier línea, esquema y nivel de PD-L1."
      : "Análisis secundario de disponibilidad de una puntuación de PD-L1 en casos escamosos. Cualquier estadio o tratamiento. Las escalas pueden diferir.";
  return `<section class="panel criteria studyquery"><label>Pregunta de investigación<select id="question">${Object.entries(
    questions,
  )
    .map(
      ([key, label]) =>
        `<option value="${key}" ${question === key ? "selected" : ""}>${esc(label)}</option>`,
    )
    .join(
      "",
    )}</select></label><label class="tick"><input type="checkbox" id="needtmb" ${tmb ? "checked" : ""}>Exigir TMB en tejido</label>${exportButton("Exportar matriz")}
 <p>${description}${tmb ? " Se exige disponibilidad de TMB en los mismos casos. Falta verificar la fecha de la muestra basal." : ""}</p></section>
 <div class="researchgrid">
 <aside><div class="decision"><div class="kicker">Resultado del cribado</div>
 <strong id="ready">${ready} <small>de ${rows.length}</small></strong><h2>${ready === 1 ? "fuente analizable" : "fuentes analizables"} con datos públicos</h2>
 <p>${primary ? "La duración empieza en la primera evidencia de respuesta completa o parcial confirmada. Hace falta conocer la progresión, muerte o última evaluación." : "Se requiere una población identificable con los datos vinculados. Cada fuente se analiza por separado."}</p>
 <div class="tally">${Object.entries(verdicts)
   .map(
     ([key, label]) =>
       `<div><span>${label}</span><b>${rows.filter((r) => r.verdict === key).length}</b></div>`,
   )
   .join("")}</div></div>
 <div class="panel tip"><h3>${primary ? "¿Qué sabemos hoy?" : "SU2C-MARK · análisis secundario"}</h3>
 <p>${primary ? "KEYNOTE-407 documenta seis respuestas de cuatro años o más en el subgrupo negativo. El porcentaje a dos años sigue abierto." : "En estadio IV inicial, 12 de 29 tienen TPS y TMB. Hubo 14 respuestas entre 28 evaluables, con distintos tratamientos y niveles de PD-L1."}</p>
 <button class="text" data-act="${primary ? "subgroup" : "su2c"}">${primary ? "Ver KEYNOTE-407" : "Abrir SU2C-MARK"} ${icon("right")}</button></div>
 </aside>
 <section class="panel reviewed"><h2>Fuentes revisadas</h2><p>Abre cada ficha para ver qué falta y cómo conseguir los datos.</p>
 ${rows
   .map(
     (
       { e, checks: items, verdict, n },
       i,
     ) => `<details ${i === 0 ? "open" : ""}><summary><span class="studyname">${esc(e.name)}<small>${access[e.access]}${verdict === "ready" ? ` · n = ${n}` : ""}</small></span><span class="badge ${verdict}">${verdicts[verdict]}</span>${icon("down")}</summary>
 <div class="evidence"><p>${esc(e.finding)}</p><div class="checks">${items.map((c) => `<div class="${c.status}"><span>${esc(c.field)}</span><b>${states[c.status]}</b></div>`).join("")}</div>
 <p><b>Siguiente paso</b> · ${esc(e.next)}</p>
 <div class="refs">${e.links.map(([label, url]) => link(url, label)).join("")}</div></div></details>`,
   )
   .join("")}
 </section></div>
 <p class="method">La evaluación considera los archivos públicos revisados. «Solicitar datos» indica una vía de acceso sujeta a aprobación. «No apta» se refiere a la versión consultada. Los estudios pueden compartir participantes. ${link("https://github.com/pescamill/atlas-lusc-public/blob/main/INVESTIGACION.md", "Informe y método")}</p>`;
}
function renderHits() {
  const found = matches();
  return `<p role="status">${found.length ? `${offset + 1}–${Math.min(found.length, offset + size)} de ${found.length} registros` : "Sin coincidencias. Prueba otro término o quita los filtros."}</p>
 ${found
   .slice(offset, offset + size)
   .map(
     (
       r,
     ) => `<article class="hit"><div><small>${r.source} · ${esc(r.id)} ${r.review ? ` · Ficha de ${esc(r.review)}` : ""}</small>
 <h3>${link(r.url, r.title)}</h3><p>${esc(r.hints.join(" · ") || "Sin señales en el texto")}${r.detail ? ` | ${esc(r.detail)}` : ""}</p>
 ${r.dictionary.length ? `<details><summary>Ver ${r.dictionary.length} campos ${icon("down")}</summary><p>${esc(r.dictionary.join(" · "))}</p></details>` : ""}</div>
 <button class="btn" data-mark="${esc(r.id)}" aria-pressed="${marks.has(r.id)}" aria-label="${marks.has(r.id) ? "Marcado" : "Marcar"} ${esc(r.id)}">${marks.has(r.id) ? `${icon("check")} Marcado` : "Marcar"}</button></article>`,
   )
   .join("")}
 <div class="actions"><button class="btn" data-engine="previous" ${offset === 0 ? "disabled" : ""}>Anterior</button><button class="btn" data-engine="next" ${offset + size >= found.length ? "disabled" : ""}>Siguiente</button></div>`;
}
function renderIndex() {
  return `<section class="panel registry"><h2>Buscar en ${records.length} registros</h2>
 <p>Índice del ${date} · ${index.runs.map((r) => `${r.records.length} de ${r.total} en ${r.source}`).join(" · ")}. Una cohorte puede aparecer varias veces.</p><p>En ${Object.values(checks.trials).filter((t) => t.dor.length).length} ensayos se identificó una medida de duración de respuesta (DOR). En ${records.filter((r) => r.posted).length} hay una cifra con denominador positivo en algún grupo. Busca «DOR publicada» para revisarlos.</p>
 <div class="searchbar"><label>Palabras, identificador o campo<input id="words" type="search" value="${esc(words)}" placeholder="Ej. NCT03631199, DOR, PDL1_SCORE"></label>
 <label>Fuente<select id="origin"><option value="">Todas</option>${index.runs.map((r) => `<option ${r.source === source ? "selected" : ""}>${r.source}</option>`).join("")}</select></label>
 <label class="tick"><input id="marked" type="checkbox" ${onlyMarked ? "checked" : ""}>Solo marcados</label>${exportButton("Exportar lista")}</div>
 <details class="how"><summary>Cómo se ordenan los resultados ${icon("down")}</summary><p>Un punto por señal en los textos de cada fuente y tres adicionales por DOR publicada con valor numérico y denominador positivo en los registros verificados. Las palabras pueden aparecer negadas, en otro brazo o en una población mixta. Se incluyen medidas intracraneales. Ningún registro pasa a ser analizable por puntuación. Las marcas se guardan en este navegador. La exportación incluye todas las páginas filtradas.</p>
 ${index.runs.map((r) => `<p><b>${r.source}</b> · ${esc(r.query)}</p>`).join("")}</details>
 <div id="hits" tabindex="-1">${renderHits()}</div></section>`;
}
function localPanel(data: Dataset | undefined) {
  const counts = data ? classify(data, tmb) : null;
  return `<section class="panel registry"><h2>¿Cuántas respuestas superan los 24 meses?</h2>
 <p>Selecciona una cohorte escamosa anonimizada y autorizada. Se filtra por estadio IV al diagnóstico, TPS &lt; 1 %, primera línea y triplete KEYNOTE-407. Usa meses desde la primera RC o RP confirmada y documenta el evento o la censura. Verifica el estadio y el tratamiento antes de importar.</p>
 <label class="tick"><input type="checkbox" id="needtmb" ${tmb ? "checked" : ""}>Exigir TMB en tejido</label>
 ${
   counts
     ? `<div class="tally">${localRows(counts)
         .map(([label, n]) => `<div><span>${label}</span><b>${n}</b></div>`)
         .join("")}</div>
 <p>La censura hasta el mes 24 y la falta de seguimiento dejan la duración indeterminada. El recuento observado no estima una probabilidad.</p>`
     : ""
 }
 <div class="actions"><button class="btn primary" data-act="import">${icon("upload")} ${data ? "Cambiar CSV" : "Importar CSV"}</button>${counts ? `${exportButton("Exportar conteos")}<button class="btn" data-act="forget">Cerrar CSV</button>` : ""}</div><p>El archivo solo se procesa en la pestaña actual. Al recargar se descarta.</p></section>`;
}
function localRows(c: ReturnType<typeof classify>) {
  return [
    ["Elegibles", c.eligible],
    ["Respuesta sin evaluar", c.unevaluable],
    ["RC o RP confirmada", c.responders],
    ["Duración observada > 24 meses", c.long],
    ["Progresión o muerte hasta 24 meses", c.early],
    ["Censura hasta 24 meses", c.censored],
    ["Respuesta sin duración", c.missing],
  ].map((row) => row.map(String));
}
export function discovery(data: Dataset | undefined) {
  return (
    title(
      `Investigación · ${date}`,
      "¿Qué cohortes podemos analizar?",
      "Busca evidencia sobre respuestas excepcionales en cáncer pulmonar escamoso con PD-L1 negativo.",
      `<a href="#molecular" class="btn primary">Explorar ADN y ARN ${icon("right")}</a><a href="#duracion" class="btn">Respuestas a dos años ${icon("right")}</a>`,
    ) +
    `<a class="next panel jentry spaceentry" href="#persistencia"><span>${icon("trial")} v3.0 · Persistencia clonal</span><b>Investigar tras el aclaramiento ${icon("right")}</b></a>` +
    `<a class="next panel jentry" href="#memoria"><span>${icon("trial")} v2.5 · Memoria inmune y ADN tumoral</span><b>Explorar el seguimiento ${icon("right")}</b></a>` +
    `<a class="next panel jentry" href="#inmunidad"><span>${icon("pathology")} v2.4 · Organización inmune y respuesta duradera</span><b>Estudiar linfocitos B y T ${icon("right")}</b></a>` +
    `<a class="next panel jentry" href="#interaccion"><span>${icon("trial")} v2.3 · Presentación de antígenos y fibroblastos</span><b>Evaluar la interacción ${icon("right")}</b></a>` +
    `<a class="next panel jentry" href="#mecanismos"><span>${icon("pathology")} v2.2 · Presentación de antígenos, estroma y exclusión</span><b>Comparar mecanismos ${icon("right")}</b></a>` +
    `<a class="next panel jentry" href="#resistencia"><span>${icon("trial")} v2.1 · Resistencia pese a una carga clonal alta</span><b>Investigar KEYNOTE-407 ${icon("right")}</b></a>` +
    `<a class="next panel jentry" href="#espacial"><span>${icon("pathology")} v2.0 · Neoantígenos, activación y exclusión inmune</span><b>Explorar el tejido ${icon("right")}</b></a>` +
    `<a class="next panel jentry" href="#conjunto"><span>${icon("cohort")} v1.1 · Neoantígenos y actividad inmune</span><b>Comparar cohortes ${icon("right")}</b></a>` +
    discoveryContent(data)
  );
}
function discoveryContent(data: Dataset | undefined) {
  return `<div class="research"><div class="tabs">${(Object.keys(modes) as (keyof typeof modes)[]).map((key) => `<button data-mode="${key}" aria-pressed="${key === mode}">${modes[key]}${key === "index" ? ` (${records.length})` : ""}</button>`).join("")}</div>
 <div id="workspace">${mode === "index" ? renderIndex() : mode === "file" ? localPanel(data) : renderEvidence()}</div></div>`;
}
function save(data: Dataset | undefined) {
  const requirement = tmb ? "TMB requerida" : "TMB opcional";
  let rows: string[][];
  if (mode === "studies") {
    rows = [
      [
        "Corte",
        "Pregunta",
        "TMB",
        "Fuente",
        "Acceso",
        "Evaluación",
        "N verificado",
        "Criterios",
        "Hallazgo",
        "Siguiente paso",
        "Referencias",
      ],
      ...results().map((r) => [
        date,
        questions[question],
        requirement,
        r.e.name,
        access[r.e.access],
        verdicts[r.verdict],
        String(r.n ?? ""),
        r.checks.map((c) => `${c.field} · ${states[c.status]}`).join(" | "),
        r.e.finding,
        r.e.next,
        r.e.links.map(([, url]) => url).join(" "),
      ]),
    ];
  } else if (mode === "index") {
    rows = [
      [
        "Corte",
        "Fuente",
        "ID",
        "Título",
        "URL",
        "Señales",
        "Prioridad",
        "Resultado del registro",
        "Ficha",
        "Marcado",
      ],
      ...matches().map((r) => [
        date,
        r.source,
        r.id,
        r.title,
        r.url,
        r.hints.join(" | "),
        String(r.rank),
        r.detail,
        r.review,
        marks.has(r.id) ? "Sí" : "No",
      ]),
    ];
  } else if (data) {
    rows = [
      ["Criterios", "TMB", "Medida", "N"],
      ...localRows(classify(data, tmb)).map((r) => [
        "Escamoso IV inicial, TPS < 1 %, 1L 407",
        requirement,
        ...r,
      ]),
    ];
  } else return;
  download(`ATLAS-${mode}.csv`, toCsv(rows), "text/csv");
}
export function bindDiscovery(data: Dataset | undefined, notify: (s: string) => void) {
  const root = document.querySelector<HTMLElement>(".research");
  if (!root) return;
  function hits(scroll = false) {
    const node = document.getElementById("hits");
    if (!node) return;
    node.innerHTML = renderHits();
    if (scroll) {
      node.focus({ preventScroll: true });
      node.scrollIntoView({ block: "start" });
    }
  }
  function refresh(focus: string) {
    if (!root) return;
    root.outerHTML = discoveryContent(data);
    bindDiscovery(data, notify);
    document.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
  }
  root.oninput = (e) => {
    const el = e.target;
    if (!(el instanceof HTMLInputElement || el instanceof HTMLSelectElement)) return;
    if (el.id === "question" && Object.hasOwn(questions, el.value)) {
      question = el.value as Question;
      return refresh("#question");
    }
    if (el.id === "needtmb" && el instanceof HTMLInputElement) {
      tmb = el.checked;
      return refresh("#needtmb");
    }
    if (el.id === "words") words = el.value;
    if (el.id === "origin") source = el.value;
    if (el.id === "marked" && el instanceof HTMLInputElement) onlyMarked = el.checked;
    offset = 0;
    hits();
  };
  root.onclick = (e) => {
    const b = e.target instanceof Element ? e.target.closest("button") : null;
    if (!b) return;
    const d = b.dataset;
    if (d.mode && Object.hasOwn(modes, d.mode)) {
      mode = d.mode as keyof typeof modes;
      return refresh(`[data-mode="${mode}"]`);
    }
    if (d.engine === "export") return save(data);
    if (d.engine === "next" || d.engine === "previous") {
      offset += d.engine === "next" ? size : -size;
      return hits(true);
    }
    if (d.mark) {
      if (marks.has(d.mark)) marks.delete(d.mark);
      else marks.add(d.mark);
      try {
        localStorage.setItem(storage, JSON.stringify([...marks]));
      } catch {
        notify("Las marcas durarán solo esta sesión.");
      }
      if (offset && offset >= matches().length) offset -= size;
      hits();
      (
        document.querySelector<HTMLElement>(`[data-mark="${CSS.escape(d.mark)}"]`) ??
        document.getElementById("hits")
      )?.focus({ preventScroll: true });
    }
  };
}
export const inFileMode = () => mode === "file";
