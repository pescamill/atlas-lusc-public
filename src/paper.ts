// SPDX-License-Identifier: MIT
import {
  compare,
  markers,
  plate,
  register,
  simulate,
  summary,
  type Point,
  type Reading,
} from "../pathology/paper.ts";
import type { Raster } from "../pathology/photo.ts";
import { title, download, icon, link } from "./view.ts";
import { toCsv } from "./screen.ts";
import { decode } from "./photo.ts";

const credit =
  "MoNuSAC 2020 · Verma y cols. · TCGA · RationAI / MedOtter · Recortes y anotaciones adaptados bajo CC BY-NC-SA 4.0";
const method = "https://github.com/pescamill/atlas-lusc-public/blob/main/PAPEL.md";
const pct = (n: number | null) =>
  n === null ? "Sin dato" : `${(100 * n).toFixed(1).replace(".", ",")} %`;
const names = ["Original digital", "Captura alineada", "Con ajuste de grises"];
export function paperView() {
  return (
    title(
      "Patología · Prueba de impresión · v0.8",
      "Del microscopio al papel",
      "Compara los mismos nueve campos pulmonares antes y después de fotografiar la hoja. Las anotaciones públicas permiten comprobar cada detección.",
    ) +
    `<section id="paper">
 <section class="panel pathcard sheetbar">
 <div><div class="kicker">Hoja 08-A · 7 personas · 462 núcleos</div><h2>Prueba con una hoja impresa</h2>
 <p>Imprime en color. Mantén el teléfono paralelo a la hoja y los cuatro cuadrados negros dentro del encuadre. Usa luz uniforme y conserva la orientación.</p>
 <div class="actions"><button id="sprint" class="btn">${icon("print")} Imprimir hoja</button><label class="btn primary upload">${icon("upload")} Foto de mi hoja<input id="sfile" type="file" accept="image/jpeg,image/png,image/webp" aria-label="Foto de mi hoja"></label></div>
 <p>Solo para la hoja 08-A. La foto queda en esta pestaña. Para un informe usa <a href="#foto">Foto rápida</a>.</p></div>
 <canvas id="stemplate" aria-label="Hoja con nueve campos de referencia"></canvas></section>
 <section id="sedit" class="panel pathcard" hidden><h2>Alinear la foto</h2><p>Para corregir la selección, pulsa Marcar de nuevo. Toca el centro de cada cuadrado negro en sentido horario desde la esquina superior izquierda.</p>
 <div class="actions"><button id="sredo" class="btn">Marcar de nuevo</button><button class="text" id="sclose">Cerrar foto</button></div>
 <canvas id="scamera" aria-label="Imagen local y centros de las cuatro marcas"></canvas></section>
 <p role="status" id="sstatus"></p>
 <div class="scontrols"><label>Captura<select id="ssource"><option value="1">Simulación suave</option><option value="2" selected>Simulación intensa</option><option value="file" disabled>Foto de mi hoja</option></select></label>
 <label>Objetivo<select id="starget"><option value="lymph">Linfocitos</option><option value="all">Todos los núcleos</option></select></label>
 <label>Campo<select id="sfield">${Array.from({ length: 9 }, (_, i) => `<option value="${i}">${i + 1} de 9</option>`).join("")}</select></label>
 <label><input type="checkbox" checked id="soverlay"> Ver marcas</label></div>
 <section id="sresults" hidden>
 <div id="sheadline" class="panel pathcard" aria-live="polite"></div>
 <div class="strio" id="sviews"></div>
 <p class="skey"><b>○</b> Acierto en verde · <b>×</b> Detección sin pareja en amarillo · <b>□</b> Anotación omitida en blanco. Los recuentos de cada imagen corresponden al campo elegido.</p>
 <div class="between"><h2>Resultados de los nueve campos</h2><button class="btn" id="scsv">${icon("download")} CSV</button></div>
 <div class="strio" id="sscores"></div></section>
 <details class="panel pathcard qmethod"><summary>Cómo interpretar la prueba ${icon("down")}</summary>
 <p>Se emparejan centros de uno en uno a un máximo de 6 píxeles. La precisión indica qué fracción de las detecciones coincidió con una anotación. La sensibilidad indica qué fracción de las anotaciones se recuperó. El control desplaza las detecciones dentro de cada campo y promedia los aciertos en 16 posiciones.</p>
 <p>Las simulaciones cambian el enfoque, la perspectiva, la trama y el color. Ajustar grises puede corregir dominantes de color, pero no recupera el detalle perdido. La selección favorece campos con muchas células. Esta prueba técnica no predice respuesta al tratamiento.</p>
 <p>${credit}. ${link(method, "Método, resultados y licencia")}</p></details></section>
 <article id="sprintpage"><h2>ATLAS LUSC · Hoja 08-A</h2><p>Imprime en color. Fotografía los cuatro cuadrados negros y las dos escalas de grises con luz uniforme.</p><canvas id="ssheet"></canvas><p>Abre pescamill.github.io/atlas-lusc-public/#papel y selecciona Foto de mi hoja.</p><small>${credit} · creativecommons.org/licenses/by-nc-sa/4.0/</small></article>`
  );
}
function paint(c: HTMLCanvasElement, a: Raster) {
  const ctx = c.getContext("2d");
  if (!ctx) throw Error("Lienzo no disponible.");
  c.width = a.width;
  c.height = a.height;
  ctx.putImageData(new ImageData(new Uint8ClampedArray(a.data), a.width, a.height), 0, 0);
  return ctx;
}
function show(c: HTMLCanvasElement, r: Reading, overlay: boolean) {
  const ctx = paint(c, r.a);
  if (!overlay) return;
  ctx.lineWidth = 1;
  ctx.shadowBlur = 1.5;
  ctx.shadowColor = "#101029";
  r.truth.forEach((p, j) => {
    if (r.found.has(j)) return;
    ctx.strokeStyle = "white";
    ctx.strokeRect(p.x - 2, p.y - 2, 4, 4);
  });
  r.calls.forEach((p, i) => {
    ctx.beginPath();
    if (r.used.has(i)) {
      ctx.strokeStyle = "#00ffae";
      ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2);
    } else {
      ctx.strokeStyle = "#ffe245";
      ctx.moveTo(p.x - 2, p.y - 2);
      ctx.lineTo(p.x + 2, p.y + 2);
      ctx.moveTo(p.x + 2, p.y - 2);
      ctx.lineTo(p.x - 2, p.y + 2);
    }
    ctx.stroke();
  });
}
export function bindPaper() {
  const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(`s${id}`) as T;
  const source = $<HTMLSelectElement>("source"),
    target = $<HTMLSelectElement>("target"),
    field = $<HTMLSelectElement>("field"),
    overlay = $<HTMLInputElement>("overlay"),
    file = $<HTMLInputElement>("file"),
    camera = $<HTMLCanvasElement>("camera");
  const reference = plate();
  paint($("template"), reference);
  paint($("sheet"), reference);
  $("print").onclick = () => window.print();
  let input: Raster | undefined,
    marks: Point[] = [],
    data: ReturnType<typeof compare> = [],
    tiles: ReturnType<typeof register> = [],
    gen = 0;
  function draw() {
    const index = Number(field.value);
    $("views").innerHTML = data
      .map(({ rows }, i) => {
        const r = rows[index];
        if (!r) return "";
        return `<article class="panel"><h3>${names[i]}</h3><canvas aria-label="${names[i]}, campo ${index + 1}"></canvas><p>${r.found.size} aciertos · ${r.calls.length - r.found.size} sin pareja · ${r.truth.length - r.found.size} omitidos</p></article>`;
      })
      .join("");
    $("views")
      .querySelectorAll("canvas")
      .forEach((c, i) => {
        const r = data[i]?.rows[index];
        if (r) show(c, r, overlay.checked);
      });
  }
  function clear() {
    data = [];
    tiles = [];
    $("results").hidden = true;
    for (const id of ["headline", "views", "scores", "status"]) $(id).replaceChildren();
  }
  const origin = () => source.selectedOptions[0]?.textContent ?? "";
  function calculate() {
    if (!tiles.length) return;
    data = compare(tiles, target.value === "lymph");
    const s = data[2]?.stats;
    if (!s) return;
    $("results").hidden = false;
    $("headline").innerHTML =
      `<div class="kicker">${origin()} · ${source.value === "file" ? "Archivo local sin verificación de origen" : "Prueba digital sin impresión física"}</div>
 <h2>Se conservaron ${s.retained} de ${s.original} aciertos del original</h2>
 <p>Tras ajustar los grises, se identificaron ${s.hits} de ${s.truth} anotaciones en total. De las ${s.calls} detecciones, ${s.calls - s.hits} quedaron sin pareja. Los aciertos nuevos no cuentan como conservados.</p>`;
    $("scores").innerHTML = data
      .map(
        ({ stats: v, control }, i) =>
          `<article class="panel"><h3>${names[i]}</h3>${[
            ["Aciertos", v.hits],
            ["Sin pareja", v.calls - v.hits],
            ["Omitidos", v.truth - v.hits],
            ["Precisión", pct(v.precision)],
            ["Sensibilidad", pct(v.recall)],
            ["F1", v.f1?.toFixed(3) ?? "—"],
            ["Aciertos conservados", v.retained],
            ["Control desplazado", control.toFixed(1)],
          ]
            .map(([label, value]) => `<div><span>${label}</span><b>${value}</b></div>`)
            .join("")}</article>`,
      )
      .join("");
    draw();
  }
  function align() {
    clear();
    const live = source.value === "file";
    $("edit").hidden = !live;
    try {
      const a = live ? input : simulate(source.value === "2" ? 2 : 1);
      if (!a) return;
      const points = live ? marks : markers(a);
      if (live) {
        const ctx = paint(camera, a);
        ctx.lineWidth = Math.max(2, a.width * 0.004);
        ctx.strokeStyle = "#00ffaf";
        for (const p of points) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, a.width * 0.024, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (points.length !== 4) {
          $("status").textContent = `${points.length} de 4 marcas. Selecciona los centros en la foto.`;
          return;
        }
      }
      tiles = register(a, points);
      if (live)
        $("status").textContent =
          `9 campos alineados. Correlación mínima de brillo ${Math.min(...tiles.map((t) => t.correlation)).toFixed(2)}.`;
      calculate();
    } catch (e) {
      clear();
      $("status").textContent = e instanceof Error ? e.message : "Revisa el archivo.";
    }
  }
  function release() {
    gen++;
    input = undefined;
    marks = [];
    camera.width = 0;
    file.value = "";
    source.options[2]?.setAttribute("disabled", "");
  }
  source.onchange = () => {
    release();
    align();
  };
  field.onchange = draw;
  overlay.onchange = draw;
  target.onchange = calculate;
  $("close").onclick = () => {
    release();
    source.value = "2";
    align();
  };
  $("redo").onclick = () => {
    marks = [];
    align();
  };
  camera.onclick = (e) => {
    if (!input || marks.length >= 4) return;
    const r = camera.getBoundingClientRect();
    marks.push({
      x: ((e.clientX - r.left) * camera.width) / r.width,
      y: ((e.clientY - r.top) * camera.height) / r.height,
    });
    align();
  };
  file.onchange = async () => {
    const f = file.files?.[0];
    if (!f) return;
    release();
    clear();
    $("edit").hidden = true;
    const token = gen;
    $("status").textContent = "Buscando las cuatro marcas…";
    try {
      const { pixels } = await decode(f);
      if (token !== gen || !file.isConnected) return;
      input = pixels;
      marks = markers(input);
      source.options[2]?.removeAttribute("disabled");
      source.value = "file";
      align();
    } catch {
      if (token === gen) {
        source.value = "2";
        align();
        $("status").textContent =
          "Archivo no válido. Usa PNG, JPEG o WebP de hasta 20 MB. Se muestra la simulación.";
      }
    }
  };
  $("csv").onclick = () => {
    const base = data[0];
    if (!base) return;
    const csv = [
      [
        "ATLAS v0.8 · hoja 08-A",
        "Objetivo",
        "Versión",
        "Campo",
        "Referencia",
        "Detecciones",
        "Aciertos",
        "Sin pareja",
        "Omitidos",
        "Conservados",
        "Aciertos originales",
        "Precisión",
        "Sensibilidad",
        "F1",
        "Control desplazado (total)",
      ],
    ];
    data.forEach(({ rows, stats, control }, i) => {
      const push = (name: string, s: typeof stats) =>
        csv.push(
          [
            origin(),
            target.value === "lymph" ? "Linfocitos" : "Núcleos",
            names[i],
            name,
            s.truth,
            s.calls,
            s.hits,
            s.calls - s.hits,
            s.truth - s.hits,
            s.retained,
            s.original,
            s.precision ?? "",
            s.recall ?? "",
            s.f1 ?? "",
            name === "Total" ? control : "",
          ].map(String),
        );
      push("Total", stats);
      rows.forEach((r, j) => {
        push(String(j + 1), summary([r], base.rows.slice(j, j + 1)));
      });
    });
    download("ATLAS-papel.csv", toCsv(csv), "text/csv");
  };
  align();
}
