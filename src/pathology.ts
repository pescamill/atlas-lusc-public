// SPDX-License-Identifier: MIT
import { paint, encode, type Polygon, type Vertex } from "../pathology/annotate.ts";
import { type Region, type Radius, cells, measure, ratio, radii } from "../pathology/core.ts";
import { demo, pixels, openMask } from "../pathology/images.ts";
import { linked, type Reading } from "../pathology/linked.ts";
import study from "../pathology/summary.json";
import { download, esc, icon, link, title } from "./view.ts";
import { parseCsv, template } from "./cohort.ts";
import { toCsv } from "./screen.ts";

const fmt = (v: number | null, n = 2) =>
  v === null
    ? "Sin dato"
    : v.toLocaleString("es-MX", { maximumFractionDigits: n, minimumFractionDigits: n });
const pct = (v: number | null) => (v === null ? "Sin dato" : `${fmt(v * 100)} %`);
const publish = (name: string, rows: string[][]) =>
  download(`ATLAS-patologia-${name}.csv`, toCsv(rows), "text/csv");
const source = "https://zenodo.org/records/17735903";
const report = "https://github.com/pescamill/atlas-lusc-public/blob/main/PATOLOGIA.md";
const phases = { study: "Estudio IGNITE", lab: "Medir una región", compare: "Cruzar con respuesta" };
type Mode = keyof typeof phases;
const colors: Record<number, string> = { 2: "#006c69", 4: "#e2d9cb", 5: "#a53c77", 8: "#d7933e" };
const labels: Record<number, string> = { 2: "Tumor", 4: "Estroma", 5: "Inflamación", 8: "Necrosis" };
const legend = () =>
  Object.entries(labels)
    .map(([k, v]) => `<span><i style="background:${colors[Number(k)]}"></i>${v}</span>`)
    .join("");
const scale = `<label>Escala · µm/píxel<input id="mpp" type="number" min="0.05" max="10" step="any" placeholder="Ej. 0.5" required></label>`;
const upload = (id: string, name: string, kind = "png", multi = false) =>
  `<label class="btn upload">${icon("upload")}${name}<input type="file" id="${id}" accept=".${kind}" ${multi ? "multiple" : ""} aria-label="${name}"></label>`;
const bands = () =>
  `<div class="bandselect" role="group" aria-label="Distancia máxima al tumor">${radii.map((r) => `<button data-radius="${r}" aria-pressed="${r === 50}">${r} µm</button>`).join("")}</div>`;
const instructions = `<details class="pathnote"><summary>Formato y límites ${icon("down")}</summary>
<p>Usa regiones sin identificadores, con autorización, de hasta 10 megapíxeles, 8192 por lado y 32 MiB por PNG. La máscara debe ser un PNG gris de 8 bits con etiquetas enteras IGNITE. 0 y 1 se excluyen, 2 es epitelio tumoral, 4 estroma, 5 inflamación y 8 necrosis. Las demás etiquetas de tejido cuentan solo en el área total. Indica la escala del archivo actual con píxeles cuadrados.</p>
<p>El porcentaje de la banda divide el área de inflamación entre el área combinada de estroma e inflamación hasta la distancia elegida al tumor. Un denominador vacío queda sin dato. Los bordes de la región limitan lo que se puede medir. La inflamación anotada no identifica por sí sola linfocitos ni estructuras linfoides terciarias.</p></details>`;
const exportBtn = `<button class="btn" id="path-export">${icon("download")} Exportar CSV</button>`;
const stats = (rows: string[][]) =>
  rows.map(([k, v]) => `<div><span>${esc(k ?? "")}</span><b>${esc(v ?? "")}</b></div>`).join("");
export function pathology() {
  return (
    title(
      "Patología computacional · v1.0",
      "Inflamación alrededor del tumor",
      "¿La distribución del tejido inflamatorio antes del tratamiento se relaciona con respuestas de más de 24 meses?",
      `<a class="btn" href="#papel">${icon("print")} Prueba de impresión</a>`,
    ) +
    `<div id="pathology"><div class="tabs"><a class="quicklink" href="#foto">Foto rápida ${icon("right")}</a>${Object.entries(
      phases,
    )
      .map(([k, v]) => `<button data-path="${k}" aria-pressed="${k === "study"}">${v}</button>`)
      .join("")}</div><div id="labspace"></div>
 <p class="pathfoot">Investigación exploratoria · El procesamiento se realiza en esta pestaña. Cambiar de vista descarta los archivos. ${link(report, "Método y código")}</p></div>`
  );
}
function studyView() {
  return `<div class="pgrid"><section class="panel pathcard">
 <div class="kicker">IGNITE · H&amp;E · Histología escamosa</div>
 <h2>${study.squamous} regiones de ${study.cases} personas</h2>
 <p>Medimos tejido inflamatorio en las máscaras de referencia. Sumamos las áreas de las regiones de cada persona para obtener un único porcentaje.</p>
 <div class="pmetric"><div><small>Mediana de inflamación en la banda</small><strong id="pmedian"></strong></div>${bands()}</div>
 <div id="pquartiles" aria-live="polite"></div>
 <p>Se calcula sobre el estroma y la inflamación dentro de la banda. Cambia la distancia para evaluar la sensibilidad de la medida.</p>
 <div class="actions"><button class="btn primary" data-jump="lab">Probar el análisis ${icon("right")}</button>${exportBtn}</div>
 </section><aside class="panel pathcard verdictbox"><div class="kicker">Resultado clínico · pendiente</div>
 <h2>¿Podemos identificar respondedores excepcionales?</h2>
 <p>IGNITE no proporciona TPS clínico, tratamiento ni duración de respuesta. Solo ${study.pdl1Overlap} de los ${study.cases} casos escamosos con H&amp;E aparecen también en la tarea de detección de PD-L1, en regiones distintas.</p>
 <p>Para estudiar la hipótesis hacen falta imágenes basales y seguimiento de las mismas personas.</p>
 <button class="text" data-jump="compare">Analizar una cohorte vinculada ${icon("right")}</button>
 </aside></div>
 <div class="pgrid"><section class="panel pathcard"><h2>¿Qué tan bien coinciden las máscaras?</h2>
 <p>Comparación de las predicciones publicadas de IGNITE con sus anotaciones en ${study.testRegions} regiones de prueba de ${study.testCases} personas. Dice mide el solapamiento por píxel, de 0 a 1.</p>
 ${Object.entries(study.dice)
   .map(
     ([k, v]) =>
       `<div class="dicerow"><span>${labels[Number(k)]}</span><div><i style="width:${v.pooled * 100}%;background:${colors[Number(k)]}"></i></div><b>${fmt(v.pooled, 3)}</b></div>`,
   )
   .join("")}
 <p>A 50 µm, la diferencia absoluta mediana entre los porcentajes calculados con ambas máscaras fue de ${fmt(study.pairedError50.quartiles[1] ?? null)} puntos porcentuales.</p>
 </section><section class="panel pathcard"><h2>La región elegida importa</h2><p>En ${study.roiSpread.n} personas con varias regiones evaluables, la diferencia mediana entre el máximo y el mínimo individual fue de <b>${fmt(study.roiSpread.quartiles[1] ?? null)} puntos porcentuales</b> a 50 µm.</p>
 <p>Por eso proponemos revisar varias regiones sin solapamiento y mantener el mismo protocolo de muestreo. La medida describe tejido, sin clasificar a las personas por beneficio clínico.</p>
 <p>${link(source, "Spronck y cols. · IGNITE")} · ${link("https://creativecommons.org/licenses/by-nc-sa/4.0/", "CC BY-NC-SA 4.0")}</p></section></div>
 <div class="pgrid"><section class="panel pathcard"><div class="kicker">Evidencia clínica · TPS &lt; 1 %</div>
 <h2>¿Un tumor inflamado responde mejor?</h2>
 <p>En el estudio de Park y cols., los porcentajes publicados corresponden a <b>1 de 33</b> respuestas en tumores inflamados y <b>4 de 71</b> en los demás. La razón de momios condicional fue 0,53 (IC exacto del 95 % de 0,01 a 5,61). Cinco respuestas dejan mucha incertidumbre.</p>
 <p>Es un recálculo a partir de datos agregados de cáncer pulmonar no microcítico con un clasificador distinto. No informa cuánto duró la respuesta en la población escamosa de interés.</p>
 <p>${link("https://ascopubs.org/doi/full/10.1200/JCO.21.02010", "Park y cols. · Figura 4")}</p></section>
 <section class="panel pathcard"><div class="kicker">Próximo análisis</div><h2>Vincular tejido basal y respuesta</h2>
 <p>En el brazo experimental de KEYNOTE-407 con TPS &lt; 1 % hubo 64 respondedores y al menos seis respuestas de cuatro años. Falta vincular la histología, el estadio inicial y la duración con las imágenes basales.</p>
 <p>Solicitar primero un recuento de casos con esos datos para diseñar una revisión de las imágenes sin conocer los desenlaces.</p>
 <p>${link("https://pmc.ncbi.nlm.nih.gov/articles/PMC10082300/#tblA2", "KEYNOTE-407 · Tabla A2")}</p></section></div>`;
}
function labView() {
  return `<div class="pgrid"><section class="panel pathcard">
 <div class="phead"><h2 id="region-name">Ejemplo sintético</h2>${bands()}</div>
 <canvas id="tissue" role="img" aria-label="Mapa de etiquetas de tejido y banda de análisis"></canvas>
 <div class="pkey">${legend()}</div>
 <p id="scale-note"></p><div class="actions"><button class="text" id="outline" aria-pressed="true">Resaltar banda</button><button class="text" id="overlay" hidden>Ver H&amp;E</button></div>
 <div id="manual" hidden><label>Tejido a marcar<select id="classpick"><option value="2">Epitelio tumoral</option><option value="4">Estroma</option><option value="5">Inflamación</option><option value="8">Necrosis</option><option value="0">Borrar área</option></select></label>
 <p>Toca al menos tres puntos en la imagen para delimitar cada zona. La última marca reemplaza las anteriores donde se solapan. Las áreas sin marcar quedan excluidas.</p>
 <p id="vertices" role="status"></p>
 <div class="actions"><button class="btn primary" id="apply">Cerrar polígono</button><button class="btn" id="undo">Deshacer</button><button class="btn" id="save-mask">Exportar máscara</button></div></div>
 <div id="spatial" aria-live="polite"></div>
 </section><aside class="panel pathcard"><h2>Medir una región propia</h2>
 <p>Indica la escala y abre un recorte H&amp;E para anotar polígonos, o usa una máscara ya segmentada. Abrir otra región sustituye la actual.</p>
 ${scale}${upload("rawslide", "Anotar H&E PNG")}${upload("mask", "Abrir máscara PNG")}<div id="extra" hidden>${upload("slide", "Superponer H&E PNG")}${upload("cells", "Cargar centros CSV", "csv")}
 <p>Encabezado x,y. Un centro por línea, coordenadas enteras en píxeles desde cero, origen arriba a la izquierda. Se requiere revisión externa de las células.</p></div>
 ${instructions}<div class="actions">${exportBtn}<button class="text" data-jump="lab">Restablecer</button></div>
 </aside></div>`;
}
function compareView() {
  return `<div class="pgrid"><section class="panel pathcard"><h2>Vincular máscaras y evolución clínica</h2>
 <p>Selecciona un CSV de la plantilla de ATLAS y máscaras basales no superpuestas, con la misma escala. Usa una fila por persona y nombres como <b>7_1.png</b> y <b>7_2.png</b> para las regiones 1 y 2 de la fila con row_id 7.</p>
 <p>El análisis selecciona casos escamosos en estadio IV al diagnóstico, TPS &lt; 1 %, primera línea 407 y respuesta completa o parcial confirmada. Verifica estos datos y el origen previo al tratamiento antes de importar.</p>
 ${scale}${upload("clinical", "Elegir CSV clínico", "csv")}${upload("masks", "Elegir máscaras PNG", "png", true)}
 <p id="filecount">Sin archivos. Hasta 300 máscaras por análisis.</p><div class="actions"><button id="runpath" class="btn primary">Calcular por persona</button><button class="text" id="path-template">Plantilla CSV</button></div>
 <p>${link(`${report}#archivos`, "Diccionario y criterios de inclusión")}</p>${instructions}</section>
 <aside class="panel pathcard"><h2>Duración de respuesta</h2>${bands()}
 <div id="paired" aria-live="polite"><p>Verás la mediana del porcentaje de inflamación en cada grupo. Si falta un grupo, no se puede comparar.</p></div>
 <p>El tiempo se mide desde la primera evidencia de RC o RP después confirmada. La censura hasta el mes 24 se separa de los eventos. El contraste descriptivo puede tener sesgo de seguimiento.</p>
 <div class="actions">${exportBtn}<button class="text" data-jump="compare">Cerrar archivos</button></div>
 </aside></div>`;
}

function draw(
  canvas: HTMLCanvasElement,
  r: Region,
  result: ReturnType<typeof measure>,
  radius: Radius,
  highlight: boolean,
  slide: ImageData | undefined,
  raw: boolean,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error("Lienzo no disponible.");
  canvas.width = r.width;
  canvas.height = r.height;
  if (slide && raw) {
    ctx.putImageData(slide, 0, 0);
    return;
  }
  const frame = ctx.createImageData(r.width, r.height);
  const palette = Array.from({ length: 17 }, (_, v) =>
    Number.parseInt((colors[v] ?? (v < 2 ? "#ffffff" : "#9ca6ae")).slice(1), 16),
  );
  const limit = (radius / r.mpp) ** 2;
  for (let i = 0; i < r.labels.length; i++) {
    const v = r.labels[i] ?? 0,
      color = palette[v] ?? 0;
    const fade =
      highlight && ((v !== 4 && v !== 5) || (result.d2[i] ?? Infinity) > limit)
        ? v === 2
          ? 0.75
          : 0.24
        : 1;
    for (let j = 0; j < 3; j++) {
      const c = (color >> ((2 - j) * 8)) & 255;
      if (slide && v === 0) {
        frame.data[i * 4 + j] = slide.data[i * 4 + j] ?? 0;
        continue;
      }
      const layer = c * fade + 255 * (1 - fade);
      frame.data[i * 4 + j] = slide ? layer * 0.45 + (slide.data[i * 4 + j] ?? 0) * 0.55 : layer;
    }
    frame.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(frame, 0, 0);
}
export function bindPathology() {
  const root = document.querySelector<HTMLElement>("#pathology");
  if (!root) return;
  function activate(mode: Mode) {
    if (!root) return;
    for (const btn of root.querySelectorAll<HTMLElement>("[data-path]"))
      btn.setAttribute("aria-pressed", String(btn.dataset.path === mode));
    const area = root.querySelector<HTMLElement>("#labspace");
    if (!area) return;
    area.innerHTML = `<p id="path-error" role="alert"></p>${mode === "study" ? studyView() : mode === "lab" ? labView() : compareView()}`;
    const el = <T extends HTMLElement = HTMLElement>(id: string) => area.querySelector<T>(`#${id}`) as T;
    const input = (id: string) => el<HTMLInputElement>(id);
    const scaleValue = () => input("mpp").valueAsNumber;
    const error = el("path-error");
    let radius: Radius = 50,
      rows: string[][] = [],
      busy = false;
    let region = demo(),
      custom = false,
      highlight = true,
      raw = false;
    let result = mode === "lab" ? measure(region) : undefined,
      slide: ImageData | undefined,
      points: string | undefined;
    let paired: ((r: Radius) => ReturnType<typeof linked>) | undefined;
    let base = new Uint8Array(),
      pending: Vertex[] = [],
      done: Polygon[] = [];
    function preview() {
      const canvas = el<HTMLCanvasElement>("tissue");
      if (!result) return;
      draw(canvas, region, result, radius, highlight, slide, raw);
      const ctx = canvas.getContext("2d");
      if (!ctx || !custom) return;
      el("vertices").textContent =
        `${pending.length} vértices pendientes · ${done.length} polígonos aplicados`;
      if (!pending.length) return;
      const size = Math.max(1, region.width / 300);
      ctx.strokeStyle = "#122530";
      ctx.fillStyle = "#f8ff76";
      ctx.lineWidth = size;
      ctx.beginPath();
      for (const [x, y] of pending) ctx.lineTo(x, y);
      ctx.stroke();
      for (const [x, y] of pending) {
        ctx.beginPath();
        ctx.arc(x, y, size * 2, 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();
      }
    }
    function update() {
      if (!error.isConnected) return;
      rows = [];
      if (mode === "study") {
        const { n, quartiles } = study.bands[radius];
        const [q1 = 0, q2 = 0, q3 = 0] = quartiles;
        el("pmedian").textContent = `${fmt(q2)} %`;
        el("pquartiles").innerHTML =
          `<strong>${n} casos evaluables</strong> · Entre ${fmt(q1)} % y ${fmt(q3)} % en el 50 % central`;
        rows = [
          ["IGNITE 17735903", "Radio µm", "Personas", "Q1 %", "Mediana %", "Q3 %"],
          ...radii.map((r) => [
            "Inflamación / (inflamación + estroma)",
            String(r),
            String(study.bands[r].n),
            ...study.bands[r].quartiles.map(String),
          ]),
        ];
      } else if (mode === "lab" && result) {
        const band = result.bands.find((b) => b.radius === radius);
        if (!band) return;
        const c = result.counts;
        const areaFactor = region.mpp ** 2 / 1e6;
        el("region-name").textContent = custom ? "Región importada" : "Ejemplo sintético";
        el("scale-note").textContent =
          `${region.width} × ${region.height} píxeles · ${region.mpp} µm/píxel · ${highlight && !raw ? "El tejido alejado se atenúa." : "Vista completa."}`;
        preview();
        const data = [
          ["Inflamación en la banda", pct(band.value)],
          ["Estroma + inflamación en la banda (mm²)", fmt(band.den * areaFactor, 5)],
          ["Área de tejido (mm²)", fmt(c.tissue * areaFactor, 5)],
          ["Epitelio tumoral / tejido", pct(ratio(c.tumor, c.tissue))],
          ["Estroma / tejido", pct(ratio(c.stroma, c.tissue))],
          ["Inflamación / tejido", pct(ratio(c.inflammation, c.tissue))],
          ["Necrosis / tejido", pct(ratio(c.necrosis, c.tissue))],
        ];
        if (points !== undefined) {
          const p = cells(points, region, c);
          data.push(
            ["Linfocitos en tumor por mm²", fmt(p.inTumor)],
            ["Linfocitos en estroma por mm²", fmt(p.inStroma)],
            ["Centros en otras clases", String(p.other)],
          );
        }
        el("spatial").innerHTML =
          `<div class="tally">${stats(data)}</div>${!band.den ? "<p>Sin tumor o sin estroma e inflamación medibles en esta banda.</p>" : ""}`;
        rows = [
          ["Origen", "Escala µm/px", "Radio µm", "Medida", "Valor"],
          ...data.map((d) => [
            custom ? "Importado" : "Sintético",
            String(region.mpp),
            String(radius),
            ...d,
          ]),
        ];
      } else if (paired) {
        const { audit: a, long, early } = paired(radius);
        const data = [
          ["Personas del CSV", String(a.input)],
          ["Regiones cargadas", String(a.regions)],
          ["Elegibles", String(a.eligible)],
          ["RC o RP confirmada", String(a.responders)],
          ["Sin duración", String(a.missing)],
          ["Censura hasta 24 meses", String(a.censored)],
          ["Sin imagen tras clasificar", String(a.noSlide)],
          ["Banda no evaluable", String(a.empty)],
          ["Más de 24 meses · n", String(long.n)],
          ["Mediana · más de 24 meses", pct(long.median === null ? null : long.median / 100)],
          ["Evento hasta 24 meses · n", String(early.n)],
          ["Mediana · evento hasta 24 meses", pct(early.median === null ? null : early.median / 100)],
        ];
        el("paired").innerHTML =
          `<div class="tally">${stats(data)}</div>${!early.n || !long.n ? "<p>Comparación no estimable. Falta al menos un grupo.</p>" : ""}`;
        rows = [
          ["Criterios", "Escala µm/px", "Radio µm", "Medida", "Valor"],
          ...data.map((d) => [
            "IV inicial, TPS <1%, 1L 407",
            String(scaleValue()),
            String(radius),
            ...d,
          ]),
        ];
      }
      el<HTMLButtonElement>("path-export").disabled = !rows.length;
    }
    const status = (s: string) => {
      error.textContent = s;
    };
    function clearComparison() {
      paired = undefined;
      el("paired").textContent = "Selecciona los datos y vuelve a calcular.";
      el("filecount").textContent =
        `${input("clinical").files?.length ?? 0} CSV y ${input("masks").files?.length ?? 0} máscaras.`;
      update();
    }
    async function run() {
      clearComparison();
      const file = input("clinical").files?.[0],
        files = Array.from(input("masks").files ?? []);
      if (!file || !files.length || files.length > 300 || file.size > 5000000)
        throw Error("Selecciona un CSV de hasta 5 MB y entre 1 y 300 máscaras.");
      const text = await file.text(),
        data = parseCsv(text);
      const lines = text.trimEnd().split(/\r?\n/).slice(1);
      const cases = data.rows.map((r, i) => ({ ...r, id: lines[i]?.split(",")[0]?.trim() ?? "" }));
      const readings: Reading[] = [];
      const seen = new Set<string>();
      for (const f of files) {
        if (!error.isConnected) return;
        const m = /^([1-9]\d*)_([1-9]\d*)\.png$/i.exec(f.name);
        if (!m?.[1] || !m[2]) throw Error("Usa nombres con dos enteros positivos como 7_1.png.");
        status(`Procesando imagen ${readings.length + 1} de ${files.length}…`);
        if (f.size > 32 * 1024 * 1024) throw Error("Cada PNG debe ocupar como máximo 32 MiB.");
        const hash = Array.from(
          new Uint8Array(await crypto.subtle.digest("SHA-256", await f.arrayBuffer())),
        ).join(",");
        if (seen.has(hash))
          throw Error("Dos archivos son idénticos. Revisa las regiones antes de combinarlas.");
        seen.add(hash);
        if (!error.isConnected) return;
        const { bands } = measure(await openMask(f, scaleValue()));
        readings.push({ id: m[1], roi: m[2], bands });
      }
      linked(cases, readings, radius);
      paired = (r) => linked(cases, readings, r);
      status("");
      update();
    }
    async function fileChange(field: HTMLInputElement) {
      if (mode === "compare") {
        clearComparison();
        return;
      }
      if (field.id === "mpp") {
        status("");
        if (custom && result) {
          if (!Number.isFinite(scaleValue()) || scaleValue() < 0.05 || scaleValue() > 10) {
            field.value = String(region.mpp);
            throw Error("Indica una escala válida.");
          }
          region.mpp = scaleValue();
          result = measure(region);
          update();
        }
        return;
      }
      const file = field.files?.[0];
      if (!file) return;
      field.value = "";
      if (field.id === "mask" || field.id === "rawslide") {
        const image = field.id === "rawslide" ? await pixels(file, false) : undefined;
        if (!error.isConnected) return;
        const regionNext = image
          ? {
              width: image.width,
              height: image.height,
              labels: new Uint8Array(image.width * image.height),
              mpp: scaleValue(),
            }
          : await openMask(file, scaleValue());
        if (!error.isConnected) return;
        const measured = measure(regionNext);
        region = regionNext;
        result = measured;
        custom = true;
        raw = false;
        slide = image;
        pending = [];
        done = [];
        base = region.labels.slice();
        el("manual").hidden = false;
        el("tissue").classList.add("editable");
        el("slide").parentElement?.toggleAttribute("hidden", !!image);
        points = undefined;
        el("extra").hidden = false;
        el("overlay").hidden = !image;
        el("overlay").textContent = "Ver H&E";
      } else if (field.id === "slide") {
        const layer = await pixels(file, false);
        if (!error.isConnected) return;
        if (layer.width !== region.width || layer.height !== region.height)
          throw Error("Las dimensiones de H&E y máscara deben coincidir.");
        slide = layer;
        el("overlay").hidden = false;
      } else if (field.id === "cells" && result) {
        if (file.size > 5000000) throw Error("El CSV de centros supera 5 MB.");
        const text = await file.text();
        if (!error.isConnected) return;
        cells(text, region, result.counts);
        points = text;
      }
      update();
    }
    async function task(fn: () => Promise<void>) {
      if (busy) return;
      busy = true;
      status("");
      const controls = area?.querySelectorAll<HTMLInputElement>("input,button") ?? [];
      for (const c of controls) c.disabled = true;
      try {
        await fn();
      } catch (e) {
        status(e instanceof Error ? e.message : "Revisa el archivo.");
      } finally {
        busy = false;
        for (const c of controls) c.disabled = false;
        if (error.isConnected) el<HTMLButtonElement>("path-export").disabled = !rows.length;
      }
    }
    area.onchange = (e) => {
      const f = e.target;
      if (f instanceof HTMLInputElement) {
        if (f.id === "mpp") {
          void fileChange(f).catch((e) => status(e.message));
        } else void task(() => fileChange(f));
      }
    };
    root.onclick = (e) => {
      const b = e.target instanceof Element ? e.target.closest("button") : null;
      if (mode === "lab" && custom && !busy && e.target === el("tissue")) {
        const rect = el("tissue").getBoundingClientRect();
        const scale = Math.min(rect.width / region.width, rect.height / region.height);
        const x = (e.clientX - rect.left - rect.width / 2) / scale + region.width / 2;
        const y = (e.clientY - rect.top - rect.height / 2) / scale + region.height / 2;
        if (x >= 0 && x <= region.width && y >= 0 && y <= region.height && pending.length < 2048) {
          pending.push([x, y]);
          preview();
          status("");
        }
      }
      if (!b) return;
      if (b.id === "apply" || b.id === "undo") {
        status("");
        if (b.id === "apply") {
          const polygon = { points: pending, label: Number(el<HTMLSelectElement>("classpick").value) };
          try {
            paint(region, polygon);
          } catch {
            status("Traza un área con tres o más vértices.");
            return;
          }
          done.push(polygon);
          pending = [];
        } else if (pending.length) {
          pending.pop();
          preview();
          return;
        } else {
          done.pop();
          region.labels.set(base);
          for (const polygon of done) paint(region, polygon);
        }
        raw = false;
        el("overlay").textContent = "Ver H&E";
        result = measure(region);
        update();
      }
      if (b.id === "save-mask") {
        if (pending.length || !result?.counts.tissue) {
          status("Cierra el polígono y marca tejido antes de exportar.");
          return;
        }
        void task(async () => {
          const blob = await encode(region);
          if (!error.isConnected) return;
          const a = document.createElement("a");
          a.href = URL.createObjectURL(blob);
          a.download = "mascara.png";
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 30000);
        });
      }
      const to = b.dataset.path ?? b.dataset.jump;
      if (to && Object.hasOwn(phases, to)) {
        if (b.dataset.path === mode) return;
        activate(to as Mode);
        root.querySelector<HTMLElement>(`[data-path="${to}"]`)?.focus();
        return;
      }
      if (b.dataset.radius) {
        radius = Number(b.dataset.radius) as Radius;
        for (const c of root.querySelectorAll("[data-radius]"))
          c.setAttribute("aria-pressed", String(c === b));
        update();
      }
      if (b.id === "path-export") {
        if (pending.length) return status("Cierra el polígono antes de exportar.");
        publish(mode, rows);
      }
      if (b.id === "path-template") download("ATLAS-plantilla.csv", template, "text/csv");
      if (b.id === "runpath") void task(run);
      if (b.id === "outline") {
        highlight = !highlight;
        b.setAttribute("aria-pressed", String(highlight));
        update();
      }
      if (b.id === "overlay") {
        raw = !raw;
        b.textContent = raw ? "Ver superposición" : "Ver H&E";
        update();
      }
    };
    update();
  }
  activate("study");
}
