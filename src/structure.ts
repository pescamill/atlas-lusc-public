// SPDX-License-Identifier: MIT
import cells from "../pathology/cells-scores.json" with { type: "json" };
import tissue from "../pathology/tissue-scores.json" with { type: "json" };
import { study, draw, type Scale, type Study } from "../pathology/structure.ts";
import { link, esc } from "./view.ts";
import { toCsv } from "./screen.ts";
import { analyzePhoto, frame, type Scan } from "../pathology/photo.ts";

const pct = (x: number) => (x * 100).toFixed(1).replace(".", ",") + " %";
const labels = ["Núcleos", "Linfocitos", "Epitelio tumoral", "Estroma", "Inflamación"];
const method = "https://github.com/pescamill/atlas-lusc-public/blob/main/ESTRUCTURAS.md";
type Variant = "digital" | "jpeg" | "blur";
export function scores(state: Variant) {
  const a = cells.scores[state],
    b = tissue.scores[state];
  return [a.nuclei, a.lymphocytes, b.tumor, b.stroma, b.inflammation]
    .map(
      (
        s,
        i,
      ) => `<div class="qscore"><div><strong>${labels[i]}</strong><small>${i < 2 ? "MoNuSAC · centros" : "IGNITE · bloques"}</small></div>
 <div><meter min="0" max="1" value="${s.f1}" aria-label="F1 de ${labels[i]}"></meter><b>${s.f1.toFixed(2).replace(".", ",")}</b></div>
 <small>Precisión ${pct(s.precision)} · Sensibilidad ${pct(s.recall)}</small></div>`,
    )
    .join("");
}
export function benchmark() {
  return `<section class="panel pathcard qbench">
 <div class="kicker">Prueba con imágenes públicas · v0.7</div>
 <h2>¿Qué se pierde al degradar la imagen?</h2>
 <p>Compara predicciones con anotaciones en los mismos campos. Se reservaron 22 campos pulmonares de 7 personas para células y 14 campos escamosos de 14 personas para tejido. Ninguna participó en el entrenamiento de su modelo.</p>
 <label>Calidad de la prueba <select id="qquality"><option value="digital">Digital original</option><option value="jpeg">JPEG comprimido</option><option value="blur">Reducida, borrosa y comprimida</option></select></label>
 <div id="qscores" aria-live="polite">${scores("digital")}</div>
 <p>F1 combina precisión y sensibilidad en una escala de 0 a 1. Un valor mayor indica mejor concordancia. La precisión mide cuántas detecciones acertó el modelo y la sensibilidad cuántas anotaciones recuperó. Son resultados agrupados, no la confianza en tu foto.</p>
 <p>Se oculta la predicción de inflamación en imágenes individuales. Solo 49 de 217 bloques marcados en la prueba digital y 22 de 329 en la degradada coincidieron con las anotaciones.</p>
 <p>Las pruebas no incluyen impresiones, fotos de teléfonos ni resultados de tratamiento. ${link(method, "Ver protocolo, resultados y licencias")}</p></section>`;
}
export function structureTools() {
  return `<div class="panel pathcard" id="qstructure">
 <div class="kicker">Exploración de estructuras · v0.9</div>
 <h2>¿Qué tipo de imagen tienes?</h2>
 <label>Origen y escala <select id="qscale"><option value="photo">Foto o captura sin escala</option><option value="20x">H&E digital · 0,50 µm/px</option><option value="40x">H&E digital · 0,25 µm/px</option></select></label>
 <p id="qscalehelp"></p>
 <button class="text" id="qmeasure">Descargar CSV de estructuras</button>
 </div>`;
}
type Output = { result?: Study; error?: string; trims?: (number | null)[] };
const line = (name: string, value: string | number) =>
  `<div class="qresult"><span>${name}</span><b>${value}</b></div>`;
function markup(s: Study, trims?: (number | null)[]) {
  if (s.scale === "photo")
    return `<div class="kicker">Patrones sin escala</div>${line("Puntos oscuros", s.count)}${line("Persisten al reducir a la mitad", s.count ? `${s.marked} de ${s.count}` : "Sin puntos")}${line("Persistentes por 10 000 px", s.rate.toFixed(1))}${trims?.length ? line("Por 10 000 px al quitar 5 % y 10 % de cada borde", trims.map((n) => n?.toFixed(1) ?? "Sin dato").join(" / ")) : ""}<p>La impresión, los pliegues y los bordes pueden producir puntos. Se desconoce qué estructuras los originan.</p>`;
  return `<div class="kicker">Predicciones experimentales</div>${line("Candidatos a núcleo", s.count)}${line("Posibles linfocitos", s.marked)}${line("Posibles linfocitos por mm² de imagen", s.rate)}
 ${line("Posibles linfocitos con apoyo débil", s.points.filter((p) => p.label === 2 && p.strength < 0.6).length)}<p>Apoyo débil significa que la puntuación media de la clase fue inferior a 0,60. No mide la probabilidad de acierto.</p>
 <p>Clasificación de ${s.blocks.length} bloques completos de 48 × 48 µm</p>${[1, 2, 0].map((i) => line(["Sin asignar", "Posible epitelio tumoral", "Posible estroma"][i] ?? "", s.counts[i] ?? 0)).join("")}
 <p>El área incluye el fondo. En la prueba digital se omitió el 62 % de núcleos y solo el 49 % de los bloques señalados como estroma coincidió con la referencia. No equivale a una medición de TIL ni de PD-L1.</p>`;
}
export function runStudy(canvas: HTMLCanvasElement, scan: Scan, scale: Scale): Output {
  if (scan.refusal) return { error: scan.refusal };
  if (scale !== "photo" && (scan.detail < 3 || scan.contrast < 14))
    return { error: "Falta detalle para aplicar los modelos. Busca el archivo digital original." };
  try {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw Error("Lienzo no disponible.");
    const result = study(ctx.getImageData(0, 0, canvas.width, canvas.height), scale);
    const trims =
      scale === "photo" && result.width * result.height <= 400000
        ? [0.05, 0.1].map((f) => {
            const x = Math.round(result.width * f),
              y = Math.round(result.height * f);
            const patch = ctx.getImageData(x, y, result.width - 2 * x, result.height - 2 * y);
            if (Math.min(patch.width, patch.height) < 96 || analyzePhoto(patch, frame(patch)).refusal)
              return null;
            return study(patch, "photo").rate;
          })
        : [];
    draw(ctx, result);
    return { result, trims };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "No se pudo calcular." };
  }
}
export function describeStudy(out: Output) {
  return out.result
    ? markup(out.result, out.trims)
    : `<p class="qalert">Sin análisis de estructuras. ${esc(out.error ?? "")}</p>`;
}
export function structureCsv(data: Output[], demo: boolean) {
  return toCsv([
    [
      "ATLAS v0.9 · exploratorio",
      "Campo",
      "Origen",
      "Ancho trabajo",
      "Alto trabajo",
      "Puntos",
      "Persistentes",
      "Persistentes por 10000 px",
      "Persistentes por 10000 px al quitar 5%",
      "Persistentes por 10000 px al quitar 10%",
      "Candidatos a núcleo",
      "Posibles linfocitos",
      "Posibles linfocitos por mm2 de imagen",
      "Posibles linfocitos con apoyo débil",
      "Bloques sin asignar",
      "Bloques tumor",
      "Bloques estroma",
      "Aviso",
    ],
    ...data.map(({ result: s, error, trims }, i) => {
      const photo = s?.scale === "photo";
      return [
        demo ? "Ejemplo sintético" : "Imagen local",
        "ABCD"[i] ?? "",
        s ? (photo ? "Sin escala" : s.scale === "40x" ? "0.25 um/px" : "0.50 um/px") : "",
        s?.width ?? "",
        s?.height ?? "",
        ...(s && photo ? [s.count, s.marked, s.rate] : ["", "", ""]),
        trims?.[0] ?? "",
        trims?.[1] ?? "",
        ...(s && !photo
          ? [
              s.count,
              s.marked,
              s.rate,
              s.points.filter((p) => p.label === 2 && p.strength < 0.6).length,
              ...s.counts,
            ]
          : Array(7).fill("")),
        error ?? (photo ? "Puntos sin identidad celular" : "Predicciones sin validación clínica"),
      ].map(String);
    }),
  ]);
}
