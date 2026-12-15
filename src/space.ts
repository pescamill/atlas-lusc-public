import data from "../spatial/summary.json";
import { choices, download, icon, link, title } from "./view.ts";
import {
  example,
  features,
  integrate,
  molecularHeader,
  regionHeader,
  type Integrated,
} from "./spatial.ts";

const { tracer, tps, lung, uq } = data;
const method = "https://github.com/pescamill/atlas-lusc-public/blob/main/ESPACIAL.md";
const fmt = (x: number, n = 2) => x.toFixed(n).replace(".", ",");
const pct = (x: number) => `${fmt(x * 100, 1)} %`;
const classes = [
  "Exclusión de linfocitos y macrófagos",
  "Linfocitos y macrófagos altos",
  "Inmunidad baja",
  "Neutrófilos altos",
];
const markers = ["CD3+ CD8+", "CD3+ CD8+ GZB+", "CD3+ CD8+ CD45RO+"];
const compartments = ["Tumor", "Estroma", "Total"];
const phenotypes = ["Desierto", "Excluido", "Infiltrado"];
const contexts = [
  "CD8 frente a todas las células no tumorales",
  "CD8 con CD107a alto frente al resto de CD8",
];
const series = ["Descubrimiento", "Validación interna"];
const sections = {
  sample: "Muestreo",
  cell: "Vecindad celular",
  clinical: "Respuesta clínica",
  lab: "Analizar cohorte",
};
function bar(label: string, value: number, display = pct(value), purple = false) {
  return `<div class="spbar"><span>${label}</span><div aria-hidden="true"><i style="width:${100 * value}%;background:var(--${purple ? "second" : "teal"})"></i></div><b>${display}</b></div>`;
}
function axis(r: { delta: number; low: number; high: number; p: number; q: number }) {
  return `<div><div class="maxis" aria-hidden="true"><i style="left:${50 * (1 + r.low)}%;width:${50 * (r.high - r.low)}%"></i><b style="left:${50 * (1 + r.delta)}%"></b></div><b>δ ${fmt(r.delta)}</b> · IC 95 % [${fmt(r.low)}, ${fmt(r.high)}]<br>p ${fmt(r.p, 4)} · q ${fmt(r.q, 4)}</div>`;
}
function sample(hla: boolean) {
  const g = hla ? tracer.hla : tracer.all;
  return `<div class="spsplit">
 <div><div class="kicker">${g.cores} regiones clasificadas · ${g.people} personas</div>
 <h2>${g.mixed} de ${g.multi} mostraron patrones distintos entre regiones</h2>
 <p>En ${g.positiveMulti} de esas ${g.multi} personas hubo exclusión en al menos una región. Al elegir una sola al azar se perdería, en promedio, el <strong>${pct(g.miss)}</strong> de esos casos. Al retirar a una persona por turno, la estimación varía de ${pct(g.looLow)} a ${pct(g.looHigh)}.</p>
 <p>${hla ? "Selección con imagen paninmune y datos de pérdida de HLA para el análisis de neoantígenos. El suplemento indica disponibilidad, sin recuentos clonales por región." : "Se partió de 54 regiones de 24 personas con LUSC temprano sin tratamiento. Se omitieron cuatro sin clase y dos indeterminadas."}</p></div>
 <div class="spplot"><h3>Probabilidad de detectar exclusión</h3><p>Las mismas ${g.multi} personas · con o sin exclusión</p>
 ${bar("Una región", g.one)}${bar("Dos regiones", g.two)}${bar("Todas", g.full, pct(g.full), true)}
 <p>Elegimos sin reemplazo y damos el mismo peso a cada persona. Dos regiones discrepan en su clasificación el ${pct(g.discordant)} de las veces.</p></div></div>
 <details><summary>¿Coinciden la pérdida de HLA y la exclusión?</summary><p>En las regiones con ambas medidas, se observó exclusión en algún sitio en ${g.loss.ever} de ${g.loss.people} personas con pérdida de heterocigosidad en HLA en al menos una región y en ${g.intact.ever} de ${g.intact.people} con HLA íntegro en todas las regiones evaluables. Las dos alteraciones pueden aparecer por separado. El número de regiones influye en ambas detecciones. La pérdida de HLA no cuantifica neoantígenos.</p></details>`;
}
function cell(k: number) {
  return `<p>En cada muestra calculamos el porcentaje de células tumorales entre las ${k} vecinas más cercanas. Comparamos las diferencias en puntos porcentuales entre 11 personas con respuesta y 19 sin ella, según la tabla clínica.</p>
 ${uq.results
   .filter((r) => r.k === k)
   .map(
     (r) =>
       `<div class="mc"><div><h3>${contexts[r.feature]}</h3>Medianas con y sin respuesta<br><b>${fmt(r.a)} y ${fmt(r.b)} puntos</b></div>${axis(r)}<div>Sin muestras con menos de 20 CD8 · δ ${fmt(r.robust)}<br>Mediana en los 11 casos escamosos juntos · ${fmt(r.sqMedian)} puntos</div></div>`,
   )
   .join("")}
 <p>El delta de Cliff va de −1 a 1. Un valor positivo indica mayor proximidad relativa en quienes respondieron. Los intervalos cruzan cero en las tres escalas. En LUSC hay menos de cinco personas en uno de los grupos.</p>`;
}
function clinical(i: number) {
  return `<div class="spcards">${lung.markers.map((m, j) => `<div class="spplot"><h3>${markers[j]}</h3><strong>${fmt(Number(m.er[i]))} vs. ${fmt(Number(m.early[i]))}</strong><p>p ${fmt(Number(m.p[i]), 3)} · q ${fmt(Number(m.q[i]), 3)}</p></div>`).join("")}</div>
 <p>Medianas en células/mm² para 8 respondedores excepcionales frente a 21 personas con progresión temprana y muerte. El estudio exigió al menos 18 meses sin progresión y supervivencia hasta el mes 24. Incluye otros niveles de PD-L1 y nivolumab con o sin ipilimumab.</p>
 <p><b>La señal intratumoral GZB+ pasa de p 0,027 a q 0,350.</b> ATLAS ajustó a posteriori las 51 pruebas de la tabla S7 con Benjamini–Hochberg. Ninguna quedó por debajo de 0,05. Las medianas de grupo no permiten reconstruir la exclusión de cada persona.</p>`;
}
function marginal(negative: boolean) {
  return `<div class="spsplit">${tps.map((s, i) => `<div class="spplot"><h3>${series[i]} · ${s.reduce((a, r) => a + (negative ? r.negative : r.n), 0)} personas</h3>${s.map((r, j) => (negative ? bar(`${phenotypes[j]} · ${r.negative}`, r.upper / r.negative, `0–${pct(r.upper / r.negative)}`, true) : bar(`${phenotypes[j]} · ${r.response}/${r.n}`, r.response / r.n))).join("")}</div>`).join("")}</div>
 <p>${negative ? "Las barras cubren todo el intervalo compatible con los totales publicados. En los seis grupos el mínimo es cero. Incluso el orden de las tasas puede invertirse. Se excluyen del denominador los TPS desconocidos." : "Respuesta objetiva observada por localización de los CD8. La tendencia de ambas series mezcla histologías y niveles de PD-L1. Cambia la selección para ver qué queda identificado en TPS negativo."}</p>`;
}
function lab() {
  return `<div class="kicker">Protocolo de investigación · Solo datos autorizados</div><h2>Contrastar los tres marcadores en las mismas personas</h2>
 <p>LUSC en estadio IV al diagnóstico, TPS medido &lt; 1 %, primera línea de pembrolizumab con carboplatino y taxano. Entre respuestas completas o parciales confirmadas comparamos duración superior a 24 meses frente a progresión o muerte hasta ese mes.</p>
 <div class="spsplit"><div class="spplot"><label for="sppanel">1 · Clínica y neoantígenos basales</label><input id="sppanel" type="file" accept=".csv"><button class="text" id="sppt">${icon("download")} Plantilla por persona</button></div>
 <div class="spplot"><label for="spregions">2 · Regiones de tejido</label><input id="spregions" type="file" accept=".csv"><button class="text" id="sprt">${icon("download")} Plantilla por región</button></div></div>
 <p>CSV sin identificadores personales. Usa la misma clave numérica aleatoria en ambos archivos. Máximo 2 000 personas y 20 000 regiones, 4 MB por archivo. El cálculo se realiza en la pestaña. Revisa grupos pequeños antes de compartir agregados.</p>
 <details><summary>Cómo preparar los datos</summary><p>Una fila clínica por persona. Registra en neo el recuento de neoantígenos clonales, en baseline el valor 1 para muestras previas al tratamiento y en regimen el código 407 para el esquema indicado. Cuenta la duración en meses desde la primera evidencia de la respuesta luego confirmada. Evento 1 indica progresión o muerte y 0 indica censura.</p>
 <p>Regiones basales sin solapamiento de la misma lesión. Registra áreas en mm² de tumor y estroma, recuentos CD3+ CD8+ por compartimento y el subconjunto tumoral GZB+. El acceso equivale a la densidad tumoral dividida entre la suma de ambas densidades. Un acceso bajo sugiere predominio estromal. Sin CD8 en ambos compartimentos queda indefinido.</p>${link(method, "Diccionario y criterios completos")}</details>
 <div class="actions"><button class="btn primary" id="sprun">Analizar archivos</button><button class="btn" id="spdemo">Ejemplo sintético</button><button class="btn" id="spclear">Limpiar</button></div>
 <div id="splocal" aria-live="polite"></div>`;
}
export function spaceView() {
  return (
    title(
      "Inmunidad espacial · v2.0",
      "¿Dónde están los linfocitos activos?",
      "¿Distinguen la carga de neoantígenos clonales, el acceso al tumor y la actividad de los CD8 a quienes mantienen la respuesta más de dos años?",
      `<button class="btn" id="spout">${icon("download")} Resultados públicos CSV</button>`,
    ) +
    `<div id="spatial"><div class="spnote"><b>La pregunta sigue abierta en LUSC metastásico con PD-L1 negativo.</b> Ninguna fuente revisada reúne las tres mediciones con duración de respuesta en el grupo definido. Cada análisis responde una parte distinta de la pregunta.</div>
 ${choices("spview", sections, "sample", "Análisis espacial", "spnav")}
 <section class="panel" id="sample"><div class="kicker">TRACERx · LUSC temprano</div>
 ${choices("spset", { all: "Todas las clasificadas", hla: "Con datos para neoantígenos" }, "all", "Regiones incluidas", "spchoices")}
 <div id="spdraw" aria-live="polite">${sample(false)}</div>
 <div class="spborder"><h2>¿Qué relación tienen los neoantígenos con la exclusión?</h2>
 <p>En LUSC, Enfield y colaboradores asociaron una mayor carga de neoantígenos clonales expresados con zonas ricas en células B y plasmáticas. Esas zonas eran más frecuentes en el patrón de exclusión. Esto permite plantear que el reconocimiento potencial y la entrada de células T al tumor pueden diferir. No demuestra causalidad ni predice respuesta.</p>
 <details><summary>Densidades de CD8 por patrón · todas las regiones clasificadas</summary><div class="spdens">${tracer.classes.map((r, i) => `<div><h3>${classes[i]} · ${r.n} regiones</h3>${bar("Tumor", r.tumor / 800, fmt(r.tumor))}${bar("Estroma", r.stroma / 800, fmt(r.stroma), true)}</div>`).join("")}</div><p>Medianas por separado en células/mm². Escala de 0 a 800.</p></details>
 ${link("https://pmc.ncbi.nlm.nih.gov/articles/PMC11145179/", "Enfield y cols. · Figura 3, tablas S2 y S4")}</div></section>
 <section class="panel" id="cell" hidden><div class="kicker">Queensland · Cáncer pulmonar no microcítico</div><h2>¿Están los CD8 más cerca de las células tumorales en quienes responden?</h2>
 <div class="mfunnel"><div><b>36</b>Muestras iniciales</div><div><b>30</b>Estadio IV al tratar</div><div><b>184 369</b>Células analizadas</div><div><b>10 847</b>Células CD8</div></div>
 ${choices("spk", { "5": "5 vecinas", "10": "10 vecinas", "20": "20 vecinas" }, "10", "Escala de vecindad", "spchoices")}
 <div id="spcell" aria-live="polite">${cell(10)}</div>
 <p>Tejido quirúrgico previo a la recaída. El contraste CD107a usa la señal por encima de la mediana de CD8 de cada muestra. Es una medida exploratoria de tinción. La proximidad no confirma activación ni exclusión. Faltan TPS, duración de respuesta y carga clonal enlazados.</p>
 <div class="actions">${link("https://doi.org/10.1186/s12967-024-05035-8", "Monkman y cols.")}${link("https://zenodo.org/records/10258578", "CODEX · Zenodo")}${link("https://doi.org/10.1038/s41588-025-02351-7", "Aung y cols. · Datos 2")}</div></section>
 <section class="panel" id="clinical" hidden><div class="kicker">Lung-MAP S1400I · LUSC metastásico</div><h2>Actividad citotóxica en respondedores excepcionales</h2>
 ${choices("spcomp", Object.fromEntries(compartments.entries()), "0", "Compartimento", "spchoices")}
 <div id="spclinical" aria-live="polite">${clinical(0)}</div>
 ${link("https://pmc.ncbi.nlm.nih.gov/articles/PMC11016892/", "Parra y cols. · Tabla S7")}
 <div class="spborder"><div class="kicker">Guegan y cols. · Histologías mixtas</div><h2>¿Se conserva la diferencia al exigir PD-L1 negativo?</h2>
 ${choices("spneg", { all: "Todos los TPS", negative: "TPS < 1 % · límites posibles" }, "all", "PD-L1", "spchoices")}
 <div id="spmarginal" aria-live="polite">${marginal(false)}</div>
 ${link("https://doi.org/10.1038/s41392-026-02980-2", "Guegan y cols. · Tabla S2")}</div></section>
 <section class="panel" id="lab" hidden>${lab()}</section>
 <div class="actions"><a href="#investigar">${icon("back")} Investigación</a>${link(method, "Métodos, fuentes y reproducción")}<button class="text" id="sprequest">${icon("download")} Solicitud de datos agregados</button></div></div>`
  );
}
const request = `ATLAS LUSC 2.0 | Feasibility request for the data custodian
Please return disclosure-reviewed aggregate counts only, suppressing small or inferable cells under your policy. No identifiers, dates, tissue images, sequences or individual records are requested.

In the pembrolizumab + carboplatin + paclitaxel or nab-paclitaxel arm of KEYNOTE-407 or a comparable first-line cohort, how many unique individuals with squamous NSCLC, stage IV at diagnosis and measured pretreatment PD-L1 TPS <1% had a confirmed RECIST 1.1 CR or PR? Please report missing TPS separately.

Among responders, please count the overlap of pretreatment clonal neoantigen burden (specify method, expression and HLA integrity filters), spatially segmented tumor and stroma with CD3+CD8+ counts and areas, and intratumoral CD3+CD8+GZB+ counts from the same lesion. Separate one vs multiple nonoverlapping regions. Indicate which assays exist and whether linkage is possible inside the controlled environment.

For fully linked cases, count DOR >24 months, progression or death by 24 months, earlier or month-24 censoring, and missing follow-up. Start DOR at first evidence of the subsequently confirmed response. Specify review method, follow-up rules and potential cohort overlap. Please advise on the governed route for a prespecified independent analysis. No external transfer is needed.`;

function publicCsv() {
  const rows = ["estudio,seleccion,medida,valor"];
  function push(study: string, group: string, obj: object) {
    for (const [key, value] of Object.entries(obj)) {
      if (typeof value === "number") rows.push([study, group, key, value].join(","));
      else push(study, `${group} / ${key}`, value);
    }
  }
  push("TRACERx", "LUSC", {
    cores: tracer.cores,
    people: tracer.people,
    all: tracer.all,
    hla: tracer.hla,
  });
  for (const [i, r] of tracer.classes.entries()) push("TRACERx", String(classes[i]), r);
  for (const [i, s] of tps.entries())
    for (const [j, r] of s.entries()) push("Guegan", `${series[i]} / ${phenotypes[j]}`, r);
  push("Lung-MAP", "S7", { tests: lung.tests, minimum: lung.minimum });
  for (const [i, m] of lung.markers.entries())
    for (const [j, c] of compartments.entries())
      push("Lung-MAP", `${markers[i]} / ${c}`, { er: m.er[j], early: m.early[j], p: m.p[j], q: m.q[j] });
  const { results, ...counts } = uq;
  push("Queensland", "CODEX", counts);
  for (const { feature, k, ...r } of results) push("Queensland", `${contexts[feature]} / k=${k}`, r);
  return `${rows.join("\n")}\n`;
}
function localCsv(d: Integrated, kind: string) {
  const rows = ["origen,medida,valor"];
  for (const [key, value] of Object.entries(d.audit)) rows.push([kind, key, value].join(","));
  for (const { key, result, limits } of d.tests) {
    if (!result) rows.push([kind, key, "insuficiente"].join(","));
    else
      for (const [field, value] of Object.entries({ ...result, ...limits }))
        rows.push([kind, `${key}_${field}`, value].join(","));
  }
  return `${rows.join("\n")}\n`;
}
function report(d: Integrated, demo: boolean) {
  const a = d.audit;
  const r = d.tests[0]?.result;
  return `<div class="spborder"><div class="kicker">${demo ? "Ejemplo sintético · Datos ficticios" : "Archivos locales · Resultados agregados"}</div>
 <h2>${a.known} de ${a.paired} con las tres mediciones tienen duración clasificable</h2>
 <p>${a.input} personas · ${a.target} cumplen el perfil clínico · ${a.responders} con respuesta confirmada. De ${a.regions} regiones se descartaron ${a.nonbaseline} sin condición basal.</p>
 <p>Entre respondedores, exclusiones sucesivas por falta de carga clonal basal (${a.noNeo}), falta de tejido basal (${a.noTissue}) o ausencia de CD8 en ambos compartimentos (${a.noCD8}). Con varias regiones entre los casos completos, ${a.multiple}. Censura hasta 24 meses en ${a.censored} y duración ausente en ${a.missing}.</p>
 ${
   r
     ? `<h3>Duración &gt; 24 meses (${r.m}) frente a progresión o muerte hasta 24 meses (${r.n})</h3>
 <p>Un delta positivo indica valores mayores en el primer grupo. El intervalo del gráfico resume el remuestreo de personas. Los límites de seguimiento a la derecha cubren las posibles asignaciones de desenlaces sin resolver, manteniendo los rangos fijos.</p>
 ${d.tests.map(({ key, result, limits }) => (result && limits ? `<div class="mc"><h3>${features[key]}</h3>${axis(result)}<div>Límites de seguimiento<br><b>${fmt(limits.lo)} a ${fmt(limits.hi)}</b><br>${limits.lo < 0 && limits.hi > 0 ? "El signo puede invertirse" : limits.lo <= 0 && limits.hi >= 0 ? "Compatible con cero" : "El signo se conserva"}</div></div>` : "")).join("")}
 <p>El mínimo exige valores altos en los tres marcadores. La media permite compensación. Se ajustan las cinco pruebas. El resultado describe esta selección y no demuestra interacción ni utilidad predictiva.</p>`
     : "<p>Comparación insuficiente. Se requieren al menos cinco personas con desenlace conocido en cada grupo.</p>"
 }
 <button class="btn" id="spexport">${icon("download")} Exportar agregados</button></div>`;
}
export function bindSpace() {
  function el(id: string) {
    const node = document.getElementById(id);
    if (!node) throw Error("Control espacial ausente.");
    return node;
  }
  function bind(key: string, fn: (x: string) => void) {
    const nodes = document.querySelectorAll<HTMLButtonElement>(`[data-${key}]`);
    for (const item of nodes)
      item.onclick = () => {
        for (const other of nodes) other.setAttribute("aria-pressed", String(other === item));
        fn(item.dataset[key] ?? "");
      };
  }
  bind("spview", (v) => {
    for (const name of Object.keys(sections)) el(name).hidden = name !== v;
  });
  bind("spset", (v) => {
    el("spdraw").innerHTML = sample(v === "hla");
  });
  bind("spk", (v) => {
    el("spcell").innerHTML = cell(Number(v));
  });
  bind("spcomp", (v) => {
    el("spclinical").innerHTML = clinical(Number(v));
  });
  bind("spneg", (v) => {
    el("spmarginal").innerHTML = marginal(v === "negative");
  });
  const csv = (name: string, s: string) => download(`ATLAS-2.0-${name}.csv`, s, "text/csv");
  el("spout").onclick = () => csv("espacial", publicCsv());
  el("sprequest").onclick = () => download("ATLAS-2.0-feasibility.txt", request, "text/plain");
  el("sppt").onclick = () => csv("personas", `${molecularHeader}\n`);
  el("sprt").onclick = () => csv("regiones", `${regionHeader}\n`);
  const panel = el("sppanel") as HTMLInputElement,
    regions = el("spregions") as HTMLInputElement,
    local = el("splocal");
  let version = 0;
  function reset(clear: boolean) {
    version++;
    local.replaceChildren();
    if (clear) panel.value = regions.value = "";
  }
  panel.onchange = regions.onchange = () => reset(false);
  el("spclear").onclick = () => reset(true);
  function show(d: Integrated, demo: boolean) {
    local.innerHTML = report(d, demo);
    const kind = demo ? "sintetico" : "local";
    el("spexport").onclick = () => csv(kind, localCsv(d, kind));
  }
  el("spdemo").onclick = () => {
    reset(true);
    const ex = example();
    show(integrate(ex.panel, ex.regions), true);
  };
  el("sprun").onclick = async () => {
    reset(false);
    const start = version;
    const a = panel.files?.[0],
      b = regions.files?.[0];
    if (!a || !b || Math.max(a.size, b.size) > 4000000) {
      local.textContent = "Selecciona dos archivos CSV de hasta 4 MB cada uno.";
      return;
    }
    local.textContent = "Verificando las mediciones…";
    try {
      const [x, y] = await Promise.all([a.text(), b.text()]);
      if (!local.isConnected || start !== version) return;
      show(integrate(x, y), false);
    } catch (error) {
      if (local.isConnected && start === version)
        local.textContent =
          error instanceof Error && !(error instanceof DOMException)
            ? error.message
            : "No se pudo leer el archivo.";
    }
  };
}
