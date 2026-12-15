import data from "../spatial/interaction.json";
import { csv } from "./contrast.ts";
import { analyzeInteraction, combinedHeader, sample } from "./interaction.ts";
import { choices, download, icon, link, title } from "./view.ts";
const url = "https://github.com/pescamill/atlas-lusc-public/blob/main/INTERACCION.md";
const views = {
  map23: "Proximidad en tejido",
  prediction23: "Carga clonal y progresión",
  local23: "Probar una cohorte",
};
const fmt = (v: number, d = 2) => v.toFixed(d).replace(".", ",");
const pts = (v: number) => `${fmt(100 * v, 1)} puntos`;
const { counts: c, scores, nrOrder } = data.visium;
const metrics = {
  ring1: "Vecinos inmediatos",
  ring2: "Segundo anillo",
  localEnrichment: "Primer anillo menos segundo",
  sameSpotAdjusted: "Ajuste por estroma local",
  unadjusted: "Sin ajuste",
  tapOnly: "Solo TAP1 y TAP2",
  matrixOnly: "Solo matriz",
  contractileOnly: "Solo señal contráctil",
  processingDeficit: "Procesamiento bajo por sí solo",
  stromalSignal: "Señal estromal por sí sola",
};
const models = {
  baseline: "Frecuencia de progresión",
  presentation: "MHC-I bajo",
  stroma: "Señal miofibroblástica",
  additive: "Ambas señales",
  product: "Ambas e interacción",
};
const changes: Record<string, string> = {
  weak: "Menor penalización",
  strong: "Mayor penalización",
  processing: "B2M y TAP en lugar de MHC-I",
  tgf: "TGF-β en lugar de señal miofibroblástica",
  nonSquamous: "Sin casos escamosos",
  noStable: "Sin enfermedad estable",
};
function card(k: string, value: string, note: string) {
  return `<div class="spplot"><h3>${k}</h3><strong>${value}</strong><p>${note}</p></div>`;
}
function diagram(k: string) {
  const nodes = [];
  for (let r = -2; r <= 2; r++)
    for (let a = -2; a <= 2; a++) {
      const ring = Math.max(Math.abs(r), Math.abs(a), Math.abs(a + r));
      if (ring > 2) continue;
      const selected =
        (k === "ring1" && ring === 1) || (k === "ring2" && ring === 2) || k === "localEnrichment";
      nodes.push(
        `<circle cx="${110 + 42 * a + 21 * r}" cy="${95 + 36 * r}" r="17" fill="${!ring ? "#113e41" : selected ? (ring === 1 ? "#07766f" : "#76509b") : "#dce5e5"}"/>`,
      );
    }
  return `<svg viewBox="0 0 220 190" style="display:block;width:210px;max-width:100%;margin:auto" aria-hidden="true">${nodes.join("")}<text x="110" y="100" text-anchor="middle" fill="white">E</text></svg>`;
}
function spatial(k: "ring1" | "ring2" | "localEnrichment") {
  const s = scores[k],
    r = nrOrder.measures[k];
  return `<div class="spsplit"><div class="spplot">${diagram(k)}<p><b>Esquema de medición.</b> E marca un punto con señal epitelial alta. ${k === "ring1" ? "En verde, hasta seis vecinos inmediatos." : k === "ring2" ? "En violeta, hasta doce vecinos del segundo anillo." : "Se resta la señal media violeta de la verde para estudiar concentración local."}</p></div>
 <div><h3>${metrics[k]}</h3><p>Una correlación positiva indica que los puntos con menor señal de procesamiento de antígenos tienen más señal miofibroblástica en su entorno.</p>
 <p><b>ρ mediana ${fmt(s.median, 3)}</b> · IC 95 % [${fmt(s.low, 3)}, ${fmt(s.high, 3)}]</p>
 <p>${s.positive} de ${c.people} personas con correlación positiva · p bilateral de signos ${fmt(s.signP, 3)}</p>
 <p><b>Sin respuesta frente a respuesta</b><br>δ ${fmt(r.delta)} · p ${fmt(r.p, 3)} · p ajustada ${fmt(r.maxP, 3)}</p><p>Al quitar una persona cada vez, δ varía entre ${fmt(r.omitMin)} y ${fmt(r.omitMax)}.</p></div></div>`;
}
function tissue() {
  return `<div class="kicker">Visium · 16 personas con cáncer pulmonar no microcítico en estadio IV</div>
 <h2>¿Coinciden las señales en regiones vecinas?</h2>
 <p>Estudiamos 29 732 puntos con señal epitelial alta en biopsias previas al tratamiento. Comparamos la expresión baja de B2M, TAP1 y TAP2 con la señal contráctil y de matriz en puntos vecinos. Cada persona aporta una correlación.</p>
 ${choices("ring", { ring1: "Primer anillo", ring2: "Segundo anillo", localEnrichment: "Diferencia local" }, "ring1", "Vecindad espacial", "spchoices")}
 <div id="draw23" aria-live="polite">${spatial("ring1")}</div>
 <div class="spnote"><b>Las dos comparaciones responden preguntas distintas.</b> La correlación puede ser negativa en la mayoría de los tumores y aun así ser más alta en las cuatro personas sin respuesta que en las doce con respuesta. La etiqueta de falta de respuesta no equivale a progresión.</div>
 <div class="spborder"><h2>¿Puede explicarlo el sitio de la biopsia?</h2><p>Las ocho biopsias cerebrales corresponden a personas con respuesta. Tres de las cuatro personas sin respuesta tenían PD-L1 negativo. Reasignamos las etiquetas conservando los tamaños de grupo para comprobar cuánto se puede comparar.</p>
 <div class="spcards">${card("Sin restricciones", "1 820", "Asignaciones posibles · p = 0,030 para el primer anillo.")}${card("Mismo sitio", "4", "Asignaciones posibles · p = 0,750. Con histología y PD-L1 fijos también quedan cuatro, con p = 0,500.")}${card("Todos los filtros", "1", "Solo queda la asignación original. No se puede separar la asociación de estos factores.")}</div>
 <details><summary>Comparar las diez mediciones y los controles</summary>
 <p>δ positivo indica valores mayores sin respuesta. La p ajustada usa el máximo absoluto de los diez contrastes en cada permutación. La señal estromal sola tuvo un contraste numéricamente mayor que la proximidad conjunta.</p>
 ${(Object.keys(metrics) as (keyof typeof metrics)[])
   .map((k) => {
     const r = nrOrder.measures[k];
     return `<div class="mc"><h3>${metrics[k]}</h3><b>δ ${fmt(r.delta)}</b><div>p ${fmt(r.p, 3)} · ajustada ${fmt(r.maxP, 3)}</div></div>`;
   })
   .join("")}</details>
 <details><summary>Qué permiten medir estas biopsias</summary><p>Hay tres casos escamosos y cuatro con PD-L1 negativo, sin coincidencias. Falta el recuento clonal. Los puntos mezclan varias células. La matriz carece de HLA-A, HLA-B y HLA-C. La señal de ARN no comprueba pérdida de presentación ni identifica fibroblastos individuales.</p><p>De ${c.spots} puntos conservamos ${c.retained} con al menos 500 cuentas de ARN. El análisis principal ajusta por señal epitelial, leucocitos, profundidad y marcadores vasculares.</p>${link("https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE292299", "GSE292299 · Datos de Behera y cols.")}</details></div>`;
}
function clinical(high: boolean) {
  const d = high ? data.su.high : data.su.lower;
  const b = d.validation.brier;
  const list = [
    "MHC-I bajo",
    "Señal miofibroblástica",
    "Ambas a la vez",
    "Ambas menos MHC-I bajo",
    "Ambas menos señal miofibroblástica",
  ];
  return `<p><b>${d.pd} progresiones frente a ${d.n - d.pd} respuestas o casos estables.</b> ${high ? "Las siete progresiones con ARN evaluable pertenecen a otras histologías. Los nueve casos escamosos con ARN no tuvieron progresión como mejor respuesta." : "La señal de MHC-I bajo por sí sola tuvo el menor error en este estrato."}</p>
 <div class="spnote"><b>El término de interacción aumentó el error en ${fmt(-d.validation.gain, 4)}.</b> Para cada persona entrenamos los modelos con el resto y evaluamos a la persona excluida. Un índice de Brier menor indica menos error.</div>
 <div class="spborder"><h3>Error medio al dejar fuera una persona</h3>
 ${(Object.keys(models) as (keyof typeof models)[]).map((k) => `<div class="spbar"><span>${models[k]}</span><div aria-hidden="true"><i style="width:${(b[k] / 0.35) * 100}%;background:var(--${k === "product" ? "second" : "teal"})"></i></div><b>${fmt(b[k], 4)}</b></div>`).join("")}
 <p>Escala de 0 a 0,35. El modelo con ambas señales suma sus contribuciones a la escala logística. El último añade su producto. La frecuencia de referencia se calcula en cada grupo de entrenamiento.</p></div>
 <details><summary>¿Qué cambia al modificar el análisis?</summary><p>Cambio del error al añadir el producto. Un valor positivo indica peor rendimiento.</p>
 ${Object.entries(d.checks)
   .map(
     ([k, r]) =>
       `<div class="mc"><h3>${changes[k]}</h3><b>${fmt(-r.gain, 4)}</b><div>${r.gain > 0 ? "Menor error" : "Mayor error"}</div></div>`,
   )
   .join("")}
 ${high ? "<p>El sentido se invierte al excluir los nueve casos escamosos. Esta inestabilidad impide extrapolar el resultado a LUSC.</p>" : ""}</details>
 <details><summary>¿Son más altas las dos señales cuando hay progresión?</summary><p>Usamos el menor de los dos rangos relativos para que una señal alta no compense la otra. δ positivo indica valores mayores en progresión. Las últimas dos filas restan contrastes con remuestreo de las mismas personas.</p>
 ${Object.values(d.joint)
   .map(
     (v, i) =>
       `<div class="mc"><h3>${list[i]}</h3><b>${i < 3 ? "δ" : "Δδ"} ${fmt(v.delta)}</b><div>IC 95 % [${fmt(v.low)}, ${fmt(v.high)}]</div></div>`,
   )
   .join("")}</details>`;
}
const groups = ["Ningún rasgo", "Solo HLA-I bajo", "Solo enriquecimiento de myCAF", "Ambos rasgos"];
function local(d: ReturnType<typeof analyzeInteraction>, demo: boolean) {
  const a = d.counts,
    r = d.contrast.effect;
  return `<div class="spborder"><div class="kicker">${demo ? "Ejemplo sintético · Sin valor clínico" : "Análisis en esta pestaña"}</div>
 <h3>${a.linked} de ${a.total} personas con el perfil y las mediciones requeridas</h3><p>${a.eligible} con perfil clínico. Se excluyen en orden ${a.missingNeo} sin carga basal, ${a.lower} con carga menor, ${a.unlinked} sin lesión vinculada y ${a.incomplete} con datos incompletos.</p>
 <p>Neoantígenos ≥ ${a.cutoff} · HLA-I &lt; ${a.limit} % · enriquecimiento ≥ ${a.margin} puntos</p>
 ${Object.values(d.groups)
   .map(
     (g, i) =>
       `<div class="mc"><h3>${groups[i]}</h3><b>${g.pd} progresiones de ${g.pd + g.other} evaluables</b><div>${g.unknown} sin desenlace</div></div>`,
   )
   .join("")}
 ${r ? `<p><b>Interacción aditiva · ${pts(r.delta)}</b><br>IC aproximado del 95 % [${fmt(100 * r.low, 1)}, ${fmt(100 * r.high, 1)}] puntos</p><p>Al asignar los desenlaces desconocidos a los extremos, el contraste varía de ${pts(r.min)} a ${pts(r.max)}. Este rango refleja datos faltantes. El intervalo se calcula sobre casos evaluables.</p><button class="btn" id="out23">${icon("download")} Exportar agregados</button>` : "<p>Se requieren cinco personas evaluables en cada grupo. Sin estimación ni exportación.</p>"}</div>`;
}
function lab() {
  return `<div class="kicker">Mediciones directas · Análisis en esta pestaña</div><h2>¿Hay más progresión de la esperada al sumar los efectos?</h2>
 <p>Selecciona una cohorte autorizada con LUSC, estadio IV inicial, TPS &lt; 1 % y primera línea de pembrolizumab, carboplatino y taxano. Una fila por persona, sin identificadores. Todas las mediciones deben proceder de la misma lesión basal.</p>
 <div class="actions"><button class="btn" id="template23">${icon("download")} Plantilla CSV</button>${link(url, "Diccionario de datos")}</div>
 <details><summary>Mediciones y fórmula</summary><p>Registra el porcentaje de células tumorales con HLA-I membranoso y dos porcentajes de fibroblastos miofibroblásticos (myCAF) entre células estromales. Resta el valor distal del valor en la interfaz. Define ambas bandas, el ensayo y los tres umbrales antes de consultar la respuesta.</p><p>Calculamos la proporción con progresión en el grupo con ambos rasgos menos las proporciones con cada rasgo aislado más la proporción sin ninguno. Un valor positivo sugiere un exceso sobre la suma de diferencias de riesgo. Por sí solo no demuestra causalidad.</p></details>
 <div class="spcards"><label>Recuento clonal mínimo<input id="neo23" type="number" min="1"></label><label>HLA-I bajo si es menor que (%)<input id="hla23" type="number" min="0" max="100" step="any"></label><label>Enriquecimiento mínimo (puntos)<input id="caf23" type="number" min="0" max="100" step="any"></label></div>
 <label>Archivo CSV · hasta 4 MB<input type="file" accept=".csv" id="file23"></label>
 <div class="actions"><button class="btn primary" id="run23">Analizar CSV</button><button class="btn" id="demo23">Ejemplo sintético</button><button class="btn" id="clear23">Limpiar</button></div><div id="result23" aria-live="polite"></div>`;
}
export function pairedView() {
  return (
    title(
      "Interacción · v2.3",
      "¿Actúan juntos el déficit de presentación y el estroma?",
      "Investigamos si la ubicación de los fibroblastos miofibroblásticos ayuda a explicar la resistencia en LUSC metastásico con PD-L1 negativo y alta carga de neoantígenos clonales.",
      `<button class="btn" id="public23">${icon("download")} Resultados públicos CSV</button>`,
    ) +
    `<div id="spatial"><div class="spnote"><b>La interacción sigue sin confirmarse.</b> Ninguna de las dos series permite probarla en el perfil exacto. Una aporta ubicación y respuesta. La otra aporta carga clonal y progresión. Las analizamos por separado.</div>
 ${choices("pairview", views, "map23", "Estudio de interacción", "spnav")}
 <section class="panel" id="map23">${tissue()}</section>
 <section class="panel" id="prediction23" hidden><div class="kicker">SU2C-MARK · 66 personas con exoma y ARN</div><h2>¿Combinar las señales mejora la estimación de progresión?</h2><p>El ARN de tejido completo permite comparar las dos señales en la misma persona. No revela la posición de los fibroblastos. Usamos la mediana de 309 exomas como corte exploratorio.</p>
 ${choices("burdenlevel", { high: "Carga alta · ≥ 57", lower: "Carga menor · < 57" }, "high", "Neoantígenos clonales", "spchoices")}
 <div id="clinical23" aria-live="polite">${clinical(true)}</div></section>
 <section class="panel" id="local23" hidden>${lab()}</section>
 <div class="actions"><a href="#investigar">${icon("back")} Investigación</a><a href="#mecanismos">Tres mecanismos</a>${link(url, "Fuentes y métodos")}</div></div>`
  );
}
export function bindPaired() {
  const el = (id: string) => document.getElementById(id) as HTMLElement;
  function bind(key: string, fn: (v: string) => void) {
    const nodes = document.querySelectorAll<HTMLButtonElement>(`[data-${key}]`);
    for (const node of nodes)
      node.onclick = () => {
        for (const n of nodes) n.setAttribute("aria-pressed", String(n === node));
        fn(node.dataset[key] ?? "");
      };
  }
  bind("pairview", (v) => {
    for (const id of Object.keys(views)) el(id).hidden = v !== id;
  });
  bind("ring", (v) => {
    el("draw23").innerHTML = spatial(v === "ring2" || v === "localEnrichment" ? v : "ring1");
  });
  bind("burdenlevel", (v) => {
    el("clinical23").innerHTML = clinical(v === "high");
  });
  const save = (name: string, text: string) => download(`ATLAS-2.3-${name}.csv`, text, "text/csv");
  el("public23").onclick = () =>
    save("interaccion", csv("publico", { Visium: data.visium, SU2C: data.su }));
  el("template23").onclick = () => save("plantilla", `${combinedHeader}\n`);
  const input = (id: string) => el(id) as HTMLInputElement;
  const file = input("file23"),
    neo = input("neo23"),
    hla = input("hla23"),
    caf = input("caf23"),
    box = el("result23");
  let version = 0;
  function clear(reset = false) {
    version++;
    box.replaceChildren();
    if (reset) file.value = neo.value = hla.value = caf.value = "";
  }
  function show(d: ReturnType<typeof analyzeInteraction>, demo = false) {
    box.innerHTML = local(d, demo);
    const label = demo ? "sintetico" : "local";
    if (d.contrast.effect) el("out23").onclick = () => save(label, csv(label, d));
  }
  file.onchange = neo.oninput = hla.oninput = caf.oninput = () => clear();
  el("clear23").onclick = () => clear(true);
  el("demo23").onclick = () => {
    clear(true);
    show(analyzeInteraction(sample, "60", "50", "15"), true);
  };
  el("run23").onclick = async () => {
    clear();
    const token = version,
      src = file.files?.[0];
    if (!src || src.size > 4000000) {
      box.textContent = "Selecciona un CSV de hasta 4 MB.";
      return;
    }
    try {
      const text = await src.text();
      if (token === version && box.isConnected)
        show(analyzeInteraction(text, neo.value, hla.value, caf.value));
    } catch (e) {
      if (token === version && box.isConnected)
        box.textContent =
          e instanceof Error && !(e instanceof DOMException) ? e.message : "No se pudo leer el archivo.";
    }
  };
}
