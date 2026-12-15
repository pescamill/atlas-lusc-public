import data from "../spatial/resistance.json";
import { analyzeResistance, difference, directHeader, mock, template } from "./resistance.ts";
import { choices, download, icon, link, title } from "./view.ts";
declare const VALIDATION_SAP: string;
const url = "https://github.com/pescamill/atlas-lusc-public/blob/main/RESISTENCIA.md";
const labels = {
  trial21: "KEYNOTE-407",
  tissue21: "Exclusión en tejido",
  rna21: "Carga clonal y ARN",
  local21: "Validación directa",
};
const rnaLabels: Record<string, string> = {
  high: "Carga alta · ≥ 57",
  low: "Carga menor · < 57",
  upper: "Cuartil superior · ≥ 105",
  cd8: "Carga alta · CD8A sobre la mediana o igual",
  ex: "Carga alta · genes de exclusión",
  inf: "Carga alta · genes de infiltración",
  nonresponse: "Carga alta · progresión o estabilidad",
  lusc: "Carga alta · LUSC",
  negative: "Carga alta · TPS < 1 %",
  target: "Carga alta · población objetivo",
};
const f = (x: number, d = 1) => x.toFixed(d).replace(".", ",");
const rate = (x: number, n: number) => `${f((100 * x) / n)} %`;
const arms = ["Pembrolizumab + quimioterapia", "Placebo + quimioterapia"];
const names = ["Desierto", "Excluido", "Infiltrado"];
const burden = (key: string) =>
  key === "high" ? "Carga alta" : key === "low" ? "Carga menor" : "Diferencia entre contrastes";
function bar(name: string, x: number, n: number, violet = false) {
  return `<div class="spbar"><span>${name} · ${x}/${n}</span><div aria-hidden="true"><i style="width:${(100 * x) / n}%;background:var(--${violet ? "second" : "teal"})"></i></div><b>${rate(x, n)}</b></div>`;
}
function interval(r: { delta: number; low: number; high: number } | null) {
  return r
    ? `<b>${f(100 * r.delta)} puntos</b> · IC 95 % [${f(100 * r.low)}, ${f(100 * r.high)}]`
    : "Comparación insuficiente";
}
function trial(negative: boolean) {
  return `<div class="spsplit">${data.keynote
    .map((a, i) => {
      const [hi, lo] = negative ? a.negative : a.plotted;
      if (!hi || !lo) return "";
      return `<div class="spplot"><h3>${arms[i]}</h3><p>Respuesta objetiva · ${hi.n + lo.n} observaciones</p>${bar("Alta", hi.response, hi.n)}${bar("Menor", lo.response, lo.n, true)}<p>Alta menos menor, en puntos porcentuales</p>${interval(difference(hi.response, hi.n, lo.response, lo.n))}</div>`;
    })
    .join("")}</div>
 <p>${negative ? "En el brazo de pembrolizumab, 12 de 28 con carga mutacional alta no figuran como respondedores. La figura no distingue progresión, estabilidad y falta de evaluación." : "Se muestran solo los símbolos recuperados de la figura. El denominador de carga menor del brazo control es 79 en el gráfico y 80 en la tabla de respuesta."}</p>`;
}
function tissue(pd: boolean) {
  return `<div class="spsplit">${data.tissue
    .map((rows, i) => {
      const pairs = rows.map((r) => ({ n: r.PD + r.SD + r.OR, x: pd ? r.PD : r.PD + r.SD }));
      const a = pairs[1],
        b = pairs[2];
      if (!a || !b) return "";
      return `<div class="spplot"><h3>${i ? "Validación interna · 117" : "Descubrimiento · 144"}</h3>${pairs.map(({ x, n }, j) => bar(String(names[j]), x, n, j === 1)).join("")}<p>Excluido menos infiltrado</p>${interval(difference(a.x, a.n, b.x, b.n))}</div>`;
    })
    .join("")}</div>
 <p>${pd ? "El exceso de progresión se reduce de 28,4 a 3,3 puntos en la segunda serie. El intervalo de validación incluye diferencias en ambos sentidos." : "Al incluir la enfermedad estable se mide ausencia de respuesta objetiva. Algunas personas con enfermedad estable pueden mantener el control durante meses."}</p>`;
}
function rna() {
  const gap = data.rna.difference;
  return `<div class="kicker">SU2C-MARK · 66 personas con ambas mediciones</div><h2>¿Hay más señales de exclusión cuando el tumor progresa pese a su carga clonal?</h2>
 <p>En 36 personas con al menos 57 neoantígenos clonales, 7 presentaron progresión como mejor respuesta. El contraste frente a las otras 29 fue impreciso. Ninguna reunía todo el perfil clínico objetivo.</p>
 <div class="spnote"><b>Medida indirecta.</b> Comparamos la expresión de 20 genes asociados a exclusión y 20 asociados a infiltración en el estudio de Guegan. El ARN de tejido completo no localiza los linfocitos ni distingue por sí solo exclusión de desierto.</div>
 ${data.rna.tests.map(({ label, n, cases, result: r }) => `<div class="mc"><h3>${rnaLabels[label]}</h3>${r ? `<div><div class="maxis" aria-hidden="true"><i style="left:${50 * (1 + r.low)}%;width:${50 * (r.high - r.low)}%"></i><b style="left:${50 * (1 + r.delta)}%"></b></div><b>δ ${f(r.delta, 2)}</b> · IC 95 % [${f(r.low, 2)}, ${f(r.high, 2)}]</div><div>${cases} de ${n} con desenlace de interés<br>p ${f(r.p, 3)} · q ${f(r.q, 3)}</div>` : `<div>${n} evaluables</div><div>Grupos insuficientes</div>`}</div>`).join("")}
 <p>Un delta positivo indica una puntuación mayor en progresión que en respuesta o estabilidad, salvo en la fila que agrupa progresión y estabilidad. En las dos filas de genes se usa solo el componente indicado. Se necesitan cinco personas por grupo.</p>
 <p><b>Diferencia de deltas entre carga alta y menor · ${f(gap.delta, 2)} [${f(gap.low, 2)}, ${f(gap.high, 2)}].</b> Los datos no permiten afirmar que la señal se intensifique con la carga clonal. El umbral es la mediana de 309 exomas de esta serie.</p>
 ${link("https://doi.org/10.1038/s41588-023-01355-5", "Ravi y cols. · SU2C-MARK")}`;
}
type Output = ReturnType<typeof analyzeResistance>;
function local(d: Output, demo: boolean) {
  const a = d.audit;
  return `<div class="spborder"><div class="kicker">${demo ? "Datos sintéticos · Sin valor clínico" : a ? "Cohorte local" : "Agregados locales"}</div>
 ${a ? `<p>${a.total} personas · ${a.target} con perfil clínico · ${a.noNeo} sin recuento basal · ${a.noTissue} adicionales sin tejido · ${a.linked} vinculadas. Umbral ≥ ${a.cutoff}.</p>` : ""}
 <h3>Exceso de progresión en el patrón excluido frente al infiltrado</h3>
 ${d.results.map(({ arm, burden: key, effect }) => `<div class="mc"><div>${arm === "407" ? "Pembrolizumab" : "Control"}<h3>${burden(key)}</h3></div><div>${interval(effect)}</div><div>${effect ? `Límites por desenlaces desconocidos<br>${f(100 * effect.min)} a ${f(100 * effect.max)} puntos` : "Mínimo de cinco evaluables por patrón"}</div></div>`).join("")}
 <p>Una diferencia de contrastes positiva indica mayor exceso de progresión en carga alta. Los límites asignan todos los desenlaces desconocidos de cada grupo a los extremos. El intervalo de confianza se basa solo en los evaluables.</p>
 <details><summary>Revisar denominadores y desiertos</summary>${d.rows.map((r) => `<p>${r.arm === "407" ? "407" : "Control"} · ${burden(r.burden)} · ${r.pattern === "excluded" ? "Excluido" : r.pattern === "infiltrated" ? "Infiltrado" : "Desierto"} · ${r.pd} progresiones de ${r.pd + r.sd + r.response} evaluables · ${r.unknown} sin clasificar</p>`).join("")}</details>
 <div class="actions"><button class="btn" id="rout">${icon("download")} Exportar contrastes</button></div></div>`;
}
function lab() {
  return `<div class="kicker">Análisis en la pestaña · Solo datos autorizados</div><h2>Medir exclusión y carga clonal en las mismas personas</h2>
 <p>Incluye a quienes progresaron, respondieron o tuvieron enfermedad estable. Separa los desenlaces desconocidos y los desiertos inmunes. Usa una de las dos plantillas y revisa los grupos pequeños antes de compartir resultados.</p>
 <div class="spsplit"><div class="spplot"><h3>Recuentos por grupo</h3><p>Seis filas por brazo ya filtrado. No sustituyas valores suprimidos por ceros.</p><button class="text" id="ragg">${icon("download")} Plantilla agregada</button></div>
 <div class="spplot"><h3>Una fila por persona</h3><p>Solo esquema 407. Suma células y CD8 en cada compartimento basal de la misma lesión.</p><button class="text" id="rperson">${icon("download")} Plantilla individual</button></div></div>
 <details><summary>Criterios y unidades</summary><p>LUSC estadio IV inicial, TPS medido &lt; 1 %, primera línea de pembrolizumab, carboplatino y taxano. El formato agregado requiere aplicar estos filtros antes de importar. Para el brazo control usa placebo y quimioterapia.</p>
 <p>Exclusión requiere menos del 2 % de CD8 entre las células tumorales y del microambiente dentro de los nidos y al menos un 2 % en estroma. Con 2 % o más dentro de los nidos se clasifica como infiltrado. Con menos de 2 % en ambos se clasifica como desierto.</p>${link(url, "Diccionario de datos")}</details>
 <div class="spsplit"><label>Umbral clonal para filas individuales<input id="rcut" type="number" min="1" step="1" placeholder="Fijar antes del análisis"></label>
 <label>Archivo CSV · hasta 4 MB<input id="rfile" type="file" accept=".csv"></label></div>
 <div class="actions"><button class="btn primary" id="rrun">Analizar CSV</button><button class="btn" id="rdemo">Ejemplo sintético</button><button class="btn" id="rclear">Limpiar</button></div>
 <div id="rresult" aria-live="polite"></div>`;
}
export function validationView() {
  return (
    title(
      "Validación biológica · v2.1",
      "¿Por qué progresa el tumor si hay muchos neoantígenos?",
      "Estudiamos si la exclusión de linfocitos CD8 se asocia con progresión como mejor respuesta en LUSC metastásico con PD-L1 negativo.",
      `<button class="btn" id="rpublic">${icon("download")} Resultados públicos CSV</button>`,
    ) +
    `<div id="spatial"><div class="spnote"><b>Hipótesis sin confirmar.</b> KEYNOTE-407 permite estudiar carga mutacional y respuesta. Aún falta el cruce de neoantígenos clonales, ubicación de los CD8 y progresión en las mismas personas.</div>
 ${choices("rview", labels, "trial21", "Evidencia sobre resistencia", "spnav")}
 <section class="panel" id="trial21"><div class="kicker">KEYNOTE-407 · Figura suplementaria 2B · Mayo de 2019</div><h2>Respuesta según carga mutacional total</h2>
 <p>El umbral publicado de 175 mutaciones por exoma divide la carga alta de la menor. Esta medida cuenta mutaciones y no identifica cuántos neoantígenos son clonales.</p>
 ${choices("rtps", { negative: "TPS < 1 %", all: "Todos los puntos" }, "negative", "Grupo de PD-L1", "spchoices")}
 <div id="rtrial" aria-live="polite">${trial(true)}</div>
 <details><summary>Cómo recuperamos los recuentos</summary><p>Contamos los símbolos vectoriales de la figura original, incluso cuando se superponen. Aparecen 311 de las 312 personas evaluables para carga mutacional. Los 111 puntos con TPS negativo coinciden con la tabla 1. La clasificación de los puntos requiere confirmación del equipo del ensayo. Estos intervalos no incluyen posibles errores del gráfico.</p>${link("https://pmc.ncbi.nlm.nih.gov/articles/PMC9923193/", "Garassino y cols. · Artículo y suplemento")}</details></section>
 <section class="panel" id="tissue21" hidden><div class="kicker">Estudio BIP · CD8 y tejido tumoral</div><h2>¿Se repite la diferencia entre patrones inmunes?</h2><p>Dos series sin solapamiento del mismo estudio de cáncer pulmonar no microcítico. Incluyen varias histologías y niveles de PD-L1. Falta la carga clonal cruzada.</p>
 ${choices("rpd", { pd: "Progresión", both: "Progresión o estabilidad" }, "pd", "Desenlace", "spchoices")}
 <div id="rtissue" aria-live="polite">${tissue(true)}</div>
 ${link("https://doi.org/10.1038/s41392-026-02980-2", "Guegan y cols. · Tabla S2")}</section>
 <section class="panel" id="rna21" hidden>${rna()}</section>
 <section class="panel" id="local21" hidden>${lab()}</section>
 <section class="panel"><div class="kicker">Acceso a KEYNOTE-407 · NCT02775435</div><h2>Propuesta para el custodio de los datos</h2>
 <p>El borrador en inglés solicita primero la viabilidad del cruce. MSD exige un equipo investigador, currículos con participación de bioestadística y un plan para biomarcadores acordado con sus especialistas. La solicitud sigue sin enviar.</p>
 <div class="actions"><button class="btn" id="rsap">${icon("download")} Descargar propuesta</button>${link("https://externaldatasharing-msd.com/", "Portal de MSD")}${link("https://trialstransparency.msdclinicaltrials.com/pdf/ProcedureAccessClinicalTrialData.pdf", "Procedimiento")}</div></section>
 <div class="actions"><a href="#investigar">${icon("back")} Investigación</a><a href="#espacial">Inmunidad espacial</a>${link(url, "Métodos y reproducción")}</div></div>`
  );
}
function csv(name: string, source: object) {
  const lines = ["origen,grupo,medida,valor"];
  function visit(path: string, v: object) {
    for (const [k, x] of Object.entries(v)) {
      if (x === null || typeof x === "number")
        lines.push([name, path, k, x ?? "insuficiente"].join(","));
      else if (typeof x === "object") visit(`${path}/${k}`, x);
    }
  }
  for (const [k, v] of Object.entries(source)) if (v) visit(k, v);
  return `${lines.join("\n")}\n`;
}
function byName(d: Output) {
  return {
    audit: d.audit,
    ...Object.fromEntries(
      d.rows.map((r) => [
        `${r.arm}_${r.burden}_${r.pattern}`,
        { known: r.pd + r.sd + r.response, unknown: r.unknown },
      ]),
    ),
    ...Object.fromEntries(d.results.map((r) => [`${r.arm}_${r.burden}`, { effect: r.effect }])),
  };
}
function publicData() {
  const out: Record<string, object> = {};
  for (const [i, arm] of data.keynote.entries())
    for (const [group, v] of Object.entries(arm)) {
      const [a, b] = v;
      if (a && b)
        out[`KEYNOTE_${i ? "control" : "407"}_${group}`] = {
          high: a,
          low: b,
          diff: difference(a.response, a.n, b.response, b.n),
        };
    }
  for (const [i, group] of data.tissue.entries()) {
    const [desert, a, b] = group;
    if (a && b)
      out[`BIP_${i ? "validation" : "discovery"}`] = {
        desert,
        excluded: a,
        infiltrated: b,
        ...Object.fromEntries(
          [false, true].map((both) => {
            const event = (v: typeof a) => v.PD + (both ? v.SD : 0);
            return [
              both ? "no_response" : "pd",
              difference(event(a), a.PD + a.SD + a.OR, event(b), b.PD + b.SD + b.OR),
            ];
          }),
        ),
      };
  }
  for (const r of data.rna.tests) out[`SU2C_${r.label}`] = r;
  out.SU2C_cutoffs = { median: data.rna.mid, quartile75: data.rna.upper };
  out.SU2C_difference = data.rna.difference;
  return csv("publico", out);
}
export function bindValidation() {
  const el = (id: string) => document.getElementById(id) as HTMLElement;
  function bind(key: string, fn: (value: string) => void) {
    const nodes = document.querySelectorAll<HTMLButtonElement>(`[data-${key}]`);
    for (const node of nodes)
      node.onclick = () => {
        for (const n of nodes) n.setAttribute("aria-pressed", String(n === node));
        fn(node.dataset[key] ?? "");
      };
  }
  bind("rview", (v) => {
    for (const id of Object.keys(labels)) el(id).hidden = v !== id;
  });
  bind("rtps", (v) => {
    el("rtrial").innerHTML = trial(v === "negative");
  });
  bind("rpd", (v) => {
    el("rtissue").innerHTML = tissue(v === "pd");
  });
  const save = (name: string, text: string) => download(`ATLAS-2.1-${name}.csv`, text, "text/csv");
  el("rpublic").onclick = () => save("resistencia", publicData());
  el("rsap").onclick = () => download("KEYNOTE-407-validation.txt", VALIDATION_SAP, "text/plain");
  el("ragg").onclick = () => save("grupos", template);
  el("rperson").onclick = () => save("personas", `${directHeader}\n`);
  const file = el("rfile") as HTMLInputElement,
    cut = el("rcut") as HTMLInputElement,
    box = el("rresult");
  let version = 0;
  function clear(reset = false) {
    version++;
    box.replaceChildren();
    if (reset) file.value = cut.value = "";
  }
  function run(s: string, demo = false) {
    const d = analyzeResistance(s, cut.value);
    box.innerHTML = local(d, demo);
    const name = demo ? "sintetico" : "local";
    el("rout").onclick = () => save(name, csv(name, byName(d)));
  }
  file.onchange = cut.oninput = () => clear();
  el("rclear").onclick = () => clear(true);
  el("rdemo").onclick = () => {
    clear(true);
    run(mock, true);
  };
  el("rrun").onclick = async () => {
    clear();
    const token = version,
      src = file.files?.[0];
    if (!src || src.size > 4000000) {
      box.textContent = "Selecciona un CSV de hasta 4 MB.";
      return;
    }
    try {
      const text = await src.text();
      if (token === version && box.isConnected) run(text);
    } catch (e) {
      if (token === version && box.isConnected)
        box.textContent =
          e instanceof Error && !(e instanceof DOMException) ? e.message : "No se pudo leer el archivo.";
    }
  };
}
