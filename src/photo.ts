// SPDX-License-Identifier: MIT
import {
  type Box,
  type Scan,
  analyzePhoto,
  comparison,
  checkFraming,
  frame,
  panels,
  sectors,
} from "../pathology/photo.ts";
import { title, icon, link, download, esc } from "./view.ts";
import {
  benchmark,
  scores,
  structureTools,
  runStudy,
  describeStudy,
  structureCsv,
} from "./structure.ts";
import { toCsv } from "./screen.ts";

const method = "https://github.com/pescamill/atlas-lusc-public/blob/main/FOTO.md";
const letter = (i: number) => "ABCD"[i] ?? "";
const fmt = (v: number | null) => (v === null ? "Sin dato" : `${v.toFixed(1)} %`);
const areaKeys = ["x", "y", "w", "h"] as const;
const views = ["Original", "Zonas oscuras", "Violeta", "Estructuras"];
const brief =
  "Señal de color y contraste. No determina células, infiltración inmune, necrosis, PD-L1 ni respuesta al tratamiento.";
export function photoView() {
  return (
    title(
      "Patología · Foto rápida · v0.9",
      "Explorar una foto de la biopsia",
      "Busca patrones que persisten al reducir una foto o explora núcleos y tejido en un recorte H&E digital calibrado.",
    ) +
    `<section id="quick">
 <p><a class="text" href="#papel">Probar la hoja de impresión 08-A ${icon("right")}</a></p>
 <div class="panel qbar"><div><h2>Foto o captura de pantalla</h2>
 <p>PNG, JPEG o WebP hasta 20 MB. Puedes arrastrar la imagen aquí.</p>
 <p>Se procesa en la pestaña. Recorta los datos personales antes de abrir la imagen.</p></div>
 <div class="actions"><label class="btn primary upload">${icon("upload")}<span id="qchoose">Abrir foto</span><input type="file" id="qfile" accept="image/jpeg,image/png,image/webp" aria-label="Abrir foto"></label>
 <button class="text" id="qclose" hidden>Cerrar foto</button></div></div>
 <p id="qstatus" role="status"></p>
 <div id="qstart" class="pgrid">
 <article class="panel pathcard"><div class="kicker">Cómo funciona</div>
 <h2>Primero, comprueba el encuadre</h2><p>Buscaremos hasta cuatro zonas rosadas o violetas. Si el papel, un borde o un reflejo entran en la selección, puedes volver a delimitar cada campo.</p>
 <p>Estructuras compara puntos oscuros a dos resoluciones. Con una imagen H&E digital y su escala original puedes activar los modelos de núcleos y tejido.</p>
 <button id="qdemo" class="text">Probar con un ejemplo sintético ${icon("right")}</button></article>
 <aside class="panel pathcard verdictbox"><div class="kicker">Alcance exploratorio</div><h2>El color depende de la captura</h2>
 <p>La impresión, la iluminación y el desenfoque pueden cambiar la lectura. ${brief}</p>
 <p>Si tienes un recorte calibrado o una máscara, usa el laboratorio de patología.</p><a class="text" href="#patologia">Ir a Patología ${icon("right")}</a></aside></div>
 <section id="qwork" hidden>
 <div class="qtools"><div class="actions" id="qbuttons">${views.map((name, i) => `<button class="btn" data-qmode="${i}" aria-pressed="${i === 3}">${name}</button>`).join("")}</div>
 <div class="actions"><button class="text" id="qedit">Ajustar recortes</button><button class="btn" id="qcsv">${icon("download")} CSV de color</button></div></div>
 ${structureTools()}
 <div id="qcrop" class="panel pathcard" hidden>
 <h2>Ajustar un campo</h2>
 <p>La vista de ajuste muestra el documento completo. Arrastra un rectángulo dentro de la microfotografía o usa las coordenadas en píxeles de la vista de trabajo.</p>
 <div class="qeditor"><canvas id="qpage" aria-label="Imagen completa con el recorte propuesto"></canvas>
 <div><label>Campo<select id="qtarget"></select></label><div class="qcoords">${areaKeys.map((k, i) => `<label>${["Izquierda", "Arriba", "Ancho", "Alto"][i]}<input id="q${k}" type="number" min="${i < 2 ? 0 : 1}" step="1"></label>`).join("")}</div>
 <div class="actions"><button class="btn primary" id="qapply">Aplicar</button><button class="btn" id="qremove">Quitar campo</button><button class="text" id="qcancel">Cancelar</button></div><p id="qerror" role="alert"></p></div></div></div>
 <p id="qlegend"></p><div id="qfields"></div>
 <article class="panel pathcard qconclusion"><h2>Lectura exploratoria</h2><p id="qread"></p><p>${brief} En la prueba con imágenes públicas, la zona más oscura coincidió con la de mayor inflamación anotada en solo 2 de 6 campos evaluables.</p><p>El CSV contiene mediciones y resultados de los filtros, sin imágenes, nombres ni ubicaciones en la página.</p></article>
 </section>
 ${benchmark()}
 <details class="panel pathcard qmethod"><summary>¿Qué tan estable es esta lectura? ${icon("down")}</summary>
 <p>La cuadrícula muestra qué porcentaje de los píxeles rosados o violetas de cada sector pertenece al 20 % más oscuro de todo el campo. El control de encuadre repite la búsqueda quitando el 5 % y luego el 10 % de cada borde del original. Se omiten los sectores con menos de 35 % de color compatible. El resaltado indica concentración relativa, sin significado clínico.</p>
 <p>En 14 imágenes públicas de personas diferentes, la zona máxima coincidió en 14 al recomprimir a JPEG, en 10 al reducir también el tamaño y en 8 al añadir desenfoque. Un cambio de color alteró la fracción violeta en una mediana de 19,1 puntos porcentuales. No se validó la impresión en papel.</p>
 <p>La fracción violeta usa un filtro RGB fijo y se recalcula con dos umbrales alternativos. El intervalo es sensibilidad al filtro, no un intervalo estadístico. ${link(method, "Método y pruebas")}</p></details>
 </section>`
  );
}

export async function decode(file: File) {
  if (file.size > 20_000_000) throw Error("La imagen supera los 20 MB.");
  const sig = new DataView(await file.slice(0, 16).arrayBuffer());
  if (
    sig.byteLength < 16 ||
    !(
      sig.getUint16(0) === 0xffd8 ||
      (sig.getUint32(0) === 0x89504e47 && sig.getUint32(4) === 0x0d0a1a0a) ||
      (sig.getUint32(0) === 0x52494646 && sig.getUint32(8) === 0x57454250)
    )
  )
    throw Error("Usa un PNG, JPEG o WebP.");
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 2200 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw Error("Lienzo no disponible.");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return { pixels: ctx.getImageData(0, 0, canvas.width, canvas.height), resized: scale !== 1 };
  } finally {
    bitmap.close();
  }
}
function example() {
  const a = new ImageData(700, 300);
  for (let y = 0; y < a.height; y++)
    for (let x = 0; x < a.width; x++) {
      const k = 4 * (y * a.width + x);
      const left = x < 350;
      const block =
        Math.hypot((x % 32) - 16, (y % 35) - 17) < 5 ||
        Math.hypot(x - (left ? 110 : 580), y - (left ? 100 : 186)) < 86;
      const v = Math.floor(8 * Math.sin(0.47 * x) + 8 * Math.cos(0.81 * y));
      const border = x < 12 || x > 687 || y < 12 || y > 287 || Math.abs(x - 350) < 6;
      const color = border
        ? [60, 60, 60, 255]
        : block
          ? [102 + v, 53 + v, 113 + v, 255]
          : [209 + v, 151 + v, 175 + v, 255];
      a.data.set(color, k);
    }
  return a;
}
type Checked = ReturnType<typeof checkFraming>;
function card(scan: Checked, i: number) {
  const { w, h } = scan.box;
  return `<article class="panel pathcard"><div class="phead"><h2>Campo ${letter(i)}</h2><button data-qadjust="${i}" class="text">Ajustar ${icon("right")}</button></div>
 <div class="qstage"><canvas aria-label="Campo ${letter(i)}"></canvas></div>
 <div class="qanalysis"></div><p>${w} × ${h} px · ${fmt(scan.coverage * 100)} de tonos compatibles</p>
 ${
   scan.refusal
     ? `<p class="qalert">Sin estimación. ${esc(scan.refusal)}</p>`
     : `<div class="qresult"><span>Zona con mayor concentración oscura</span><b>${scan.peak === null ? "Sin máximo claro" : `Zona ${sectors[scan.peak]}`}</b></div>
 ${scan.framing ? `<p>${scan.framing}</p>` : ""}
 <div class="qresult"><span>Fracción violeta oscura</span><b>${fmt(scan.share)}</b></div>
 <p>Con otros umbrales, de ${fmt(scan.low)} a ${fmt(scan.high)}.</p>`
 }</article>`;
}
function paintField(canvas: HTMLCanvasElement, image: ImageData, s: Scan, mode: number) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { x, y, w, h } = s.box;
  canvas.width = w;
  canvas.height = h;
  ctx.putImageData(image, -x, -y);
  if (s.refusal || mode === 0 || mode === 3) return;
  if (mode === 2) {
    const layer = ctx.getImageData(0, 0, w, h);
    for (let j = 0; j < s.mask.length; j++)
      if (s.mask[j]) {
        layer.data[4 * j] = 255;
        layer.data[4 * j + 1] = 214;
        layer.data[4 * j + 2] = 40;
      }
    ctx.putImageData(layer, 0, 0);
    return;
  }
  const scale = Math.min(w / 3, h / 3);
  for (let i = 0; i < 9; i++) {
    const u = ((i % 3) * w) / 3,
      v = (Math.floor(i / 3) * h) / 3;
    const score = s.tiles[i] ?? null;
    ctx.fillStyle = i === s.peak ? "#00ae9c35" : "#15383e15";
    ctx.fillRect(u, v, w / 3, h / 3);
    ctx.strokeStyle = i === s.peak ? "#90ffdc" : "#ffffffd9";
    ctx.lineWidth = scale * (i === s.peak ? 0.05 : 0.014);
    ctx.strokeRect(
      u + ctx.lineWidth / 2,
      v + ctx.lineWidth / 2,
      w / 3 - ctx.lineWidth,
      h / 3 - ctx.lineWidth,
    );
    ctx.fillStyle = i === s.peak ? "#005b54" : "#102931dc";
    ctx.fillRect(u + 0.06 * scale, v + 0.06 * scale, 0.58 * scale, 0.27 * scale);
    ctx.fillStyle = "white";
    ctx.font = `600 ${scale * 0.16}px sans-serif`;
    ctx.fillText(score === null ? "–" : `${Math.round(score)}%`, u + 0.11 * scale, v + 0.25 * scale);
  }
}
export function bindPhoto() {
  const root = document.getElementById("quick");
  if (!root) return;
  const $ = <T extends HTMLElement = HTMLElement>(id: string) => root.querySelector<T>(`#q${id}`) as T;
  const file = $<HTMLInputElement>("file"),
    page = $<HTMLCanvasElement>("page"),
    target = $<HTMLSelectElement>("target");
  const scale = $<HTMLSelectElement>("scale"),
    quality = $<HTMLSelectElement>("quality");
  quality.onchange = () => {
    $("scores").innerHTML = scores(
      quality.value === "blur" ? "blur" : quality.value === "jpeg" ? "jpeg" : "digital",
    );
  };
  let studies: ReturnType<typeof runStudy>[] = [];
  let image: ImageData | undefined,
    boxes: Box[] = [],
    scans: Checked[] = [],
    mode = 3,
    version = 0,
    demo = false;
  const describe = (s: string) => {
    $("status").textContent = s;
  };
  function reset() {
    version++;
    image = undefined;
    boxes = [];
    scans = [];
    studies = [];
    scale.value = "photo";
    scale.disabled = false;
    file.value = "";
    demo = false;
    mode = 3;
    start = undefined;
    target.replaceChildren();
    for (const k of areaKeys) field(k).value = "";
    for (const id of ["read", "error", "legend"]) $(id).textContent = "";
    page.width = 0;
    $("fields").replaceChildren();
    $("work").hidden = true;
    $("crop").hidden = true;
    $("start").hidden = false;
    $("close").hidden = true;
    $("choose").textContent = "Abrir foto";
    describe("");
  }
  function display() {
    if (!image) return;
    const a = image;
    studies = [];
    $("structure").hidden = mode !== 3;
    const origin = scale.disabled
      ? "photo"
      : scale.value === "20x"
        ? "20x"
        : scale.value === "40x"
          ? "40x"
          : "photo";
    $("scalehelp").textContent = scale.disabled
      ? "La imagen superaba 2200 px y se redujo. Para usar los modelos abre un recorte digital original más pequeño."
      : origin === "photo"
        ? "Deja esta opción para documentos impresos y fotos de teléfono. Los modelos celulares y de tejido están desactivados sin escala."
        : "Solo para recortes digitales originales con escala confirmada en el archivo. Las etiquetas son hipótesis de investigación. No uses esta opción para fotos de informes.";
    $("legend").textContent =
      [
        "Recortes sin superposición. Comprueba que solo incluyan tejido.",
        "Cada cifra indica qué parte del sector pertenece al 20 % más oscuro del campo. El máximo se marca en verde.",
        "El amarillo señala píxeles que cumplen el filtro violeta oscuro.",
        origin === "photo"
          ? "Los puntos verdes siguen visibles a mitad de resolución. Los blancos solo se detectaron en la vista original. Ninguno identifica células."
          : "Verde · posible linfocito. Blanco · otro candidato a núcleo. Bloques violetas · epitelio tumoral, azules · posible estroma. Sin relleno · otros, mixtos o borde incompleto.",
      ][mode] ?? "";
    for (const button of root?.querySelectorAll<HTMLElement>("[data-qmode]") ?? [])
      button.setAttribute("aria-pressed", String(Number(button.dataset.qmode) === mode));
    $("fields")
      .querySelectorAll("canvas")
      .forEach((c, i) => {
        const s = scans[i];
        if (!s) return;
        paintField(c, a, s, mode);
        const el = c.closest("article")?.querySelector(".qanalysis");
        if (!el) return;
        el.innerHTML = "";
        if (mode === 3) {
          const out = runStudy(c, s, origin);
          studies.push(out);
          el.innerHTML = describeStudy(out);
        }
      });
    $("measure").hidden = !studies.some((s) => s.result);
  }
  scale.onchange = display;
  function redraw() {
    if (!image) return;
    const a = image;
    scans = boxes.map((b) => checkFraming(a, b));
    $("work").hidden = false;
    $("start").hidden = true;
    $("close").hidden = false;
    $("crop").hidden = true;
    $("choose").textContent = "Cambiar foto";
    $("fields").innerHTML = scans.map(card).join("");
    $("csv").hidden = !scans.some((s) => s.share !== null);
    describe(
      `${demo ? "Ejemplo sintético · " : ""}${boxes.length ? `${boxes.length} ${boxes.length === 1 ? "campo" : "campos"} · Verifica cada recorte antes de interpretar el mapa.` : "No se encontraron campos claros. Selecciona una región manualmente."}`,
    );
    $("read").textContent =
      scans[0] && scans[1]
        ? comparison(scans[0], scans[1])
        : "La oscuridad depende del recorte y la exposición. Repite con otra toma de la misma zona.";
    display();
  }
  async function load(f: File) {
    reset();
    const token = version;
    describe("Buscando campos de microscopía…");
    try {
      const next = await decode(f);
      if (token !== version || !root?.isConnected) return;
      image = next.pixels;
      scale.disabled = next.resized;
      boxes = panels(image);
      redraw();
    } catch (e) {
      if (token === version) {
        reset();
        describe(
          e instanceof Error && !(e instanceof DOMException)
            ? e.message
            : "No se pudo leer la foto. Usa PNG, JPEG o WebP.",
        );
      }
    }
  }
  const field = (key: string) => $<HTMLInputElement>(key);
  const proposed = (): Box => ({
    x: field("x").valueAsNumber,
    y: field("y").valueAsNumber,
    w: field("w").valueAsNumber,
    h: field("h").valueAsNumber,
  });
  function outline(b: Box) {
    if (!image) return;
    const ctx = page.getContext("2d");
    if (!ctx) return;
    ctx.putImageData(image, 0, 0);
    ctx.fillStyle = "#081a2c99";
    ctx.beginPath();
    ctx.rect(0, 0, image.width, image.height);
    ctx.rect(b.x, b.y, b.w, b.h);
    ctx.fill("evenodd");
    ctx.strokeStyle = "#58f1c5";
    ctx.lineWidth = Math.max(2, image.width * 0.005);
    ctx.strokeRect(b.x, b.y, b.w, b.h);
  }
  function setBox(b: Box) {
    for (const k of areaKeys) field(k).value = String(b[k]);
    outline(b);
  }
  function change() {
    if (!image) return;
    const b = boxes[Number(target.value)];
    $("remove").hidden = !b;
    $("error").textContent = "";
    setBox(b ?? frame(image));
  }
  function edit(i: number) {
    if (!image) return;
    $("crop").hidden = false;
    page.width = image.width;
    page.height = image.height;
    target.innerHTML =
      boxes.map((_, j) => `<option value="${j}">Campo ${letter(j)}</option>`).join("") +
      (boxes.length < 4 ? `<option value="${boxes.length}">Nuevo campo</option>` : "");
    target.value = String(i);
    change();
    $("crop").scrollIntoView({ block: "nearest" });
  }
  let start: { x: number; y: number } | undefined;
  function pos(e: PointerEvent) {
    const bounds = page.getBoundingClientRect();
    return {
      x: Math.round(Math.max(0, Math.min(1, (e.clientX - bounds.left) / bounds.width)) * page.width),
      y: Math.round(Math.max(0, Math.min(1, (e.clientY - bounds.top) / bounds.height)) * page.height),
    };
  }
  page.onpointerdown = (e) => {
    if (!e.isPrimary) return;
    page.setPointerCapture(e.pointerId);
    start = pos(e);
  };
  page.onpointermove = (e) => {
    if (!start || !e.isPrimary) return;
    const p = pos(e);
    setBox({
      x: Math.min(p.x, start.x),
      y: Math.min(p.y, start.y),
      w: Math.abs(p.x - start.x),
      h: Math.abs(p.y - start.y),
    });
  };
  page.onlostpointercapture = () => {
    start = undefined;
  };
  for (const k of areaKeys) field(k).oninput = () => outline(proposed());
  target.onchange = change;
  file.onchange = () => {
    const f = file.files?.[0];
    if (f) void load(f);
  };
  root.ondragover = (e) => e.preventDefault();
  root.ondrop = (e) => {
    e.preventDefault();
    const f = e.dataTransfer?.files[0];
    if (f) void load(f);
  };
  root.onclick = (e) => {
    const b = e.target instanceof Element ? e.target.closest("button") : null;
    if (!b) return;
    if (b.id === "qclose") return reset();
    if (b.id === "qdemo") {
      reset();
      demo = true;
      image = example();
      boxes = panels(image);
      redraw();
      return;
    }
    if (!image) return;
    if (b.dataset.qmode !== undefined) {
      mode = Number(b.dataset.qmode);
      display();
    }
    if (b.dataset.qadjust !== undefined || b.id === "qedit") edit(Number(b.dataset.qadjust ?? 0));
    if (b.id === "qcancel") $("crop").hidden = true;
    if (b.id === "qremove") {
      boxes.splice(Number(target.value), 1);
      redraw();
    }
    if (b.id === "qapply") {
      const next = proposed();
      try {
        analyzePhoto(image, next);
      } catch {
        $("error").textContent =
          `El recorte debe quedar dentro de ${image.width} × ${image.height} píxeles.`;
        return;
      }
      boxes[Number(target.value)] = next;
      redraw();
    }
    if (b.id === "qmeasure") {
      if (!$("crop").hidden) {
        $("error").textContent = "Aplica o cancela los cambios antes de exportar.";
        return;
      }
      download("ATLAS-estructuras.csv", structureCsv(studies, demo), "text/csv");
      return;
    }
    if (b.id === "qcsv") {
      if (!$("crop").hidden) {
        $("error").textContent = "Aplica o cancela los cambios antes de exportar.";
        return;
      }
      const csv = toCsv([
        [
          "ATLAS v0.9 · solo color, sin interpretación clínica",
          "Campo",
          "Ancho px",
          "Alto px",
          "Color compatible %",
          "Violeta %",
          "Estricto %",
          "Flexible %",
          "Zona más oscura",
          "Estabilidad del encuadre",
          "Incidencia",
          ...sectors,
        ],
        ...scans.map((s, i) => [
          demo ? "Ejemplo sintético" : "Imagen local",
          letter(i),
          String(s.box.w),
          String(s.box.h),
          ...[s.coverage * 100, s.share, s.low, s.high].map((v) => v?.toFixed(2) ?? ""),
          s.peak === null ? "" : (sectors[s.peak] ?? ""),
          s.framing,
          s.refusal,
          ...s.tiles.map((v) => v?.toFixed(2) ?? ""),
        ]),
      ]);
      download("ATLAS-color.csv", csv, "text/csv");
    }
  };
}
