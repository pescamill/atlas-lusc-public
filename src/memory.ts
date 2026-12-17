import data from "../spatial/memory.json";
import { csv } from "./contrast.ts";
import { analyzeLongitudinal, example, longitudinalHeader, measures } from "./longitudinal.ts";
import { difference } from "./resistance.ts";
import { choices, download, icon, link, title } from "./view.ts";

const methods = "https://github.com/pescamill/atlas-lusc-public/blob/main/MEMORIA.md";
const tabs = {
  dna25: "ADN tumoral",
  tcell25: "Memoria y clones T",
  tls25: "Maduración de TLS",
  lab25: "Mi cohorte",
};
const fmt = (x: number, n = 2) => x.toFixed(n).replace(".", ",");
const article = (id: string, label: string) =>
  link(`https://pmc.ncbi.nlm.nih.gov/articles/PMC${id}/`, label);
function bar(label: string, x: number, n: number, other = false) {
  return `<div class="spbar"><span>${label} · ${x}/${n}</span><div aria-hidden="true"><i style="width:${(100 * x) / n}%;background:var(--${other ? "second" : "teal"})"></i></div><b>${fmt((100 * x) / n, 1)} %</b></div>`;
}
type Effect = { a: number; b: number; delta: number; low: number; high: number; p: number; q: number };
function summary(name: string, a: number, b: number, r: Effect | null, extra: string) {
  return `<div class="mc"><h3>${name}</h3><div>A · ${a} personas<br>B · ${b} personas<br>${extra}</div><div>${r ? `<b>${fmt(r.a, 3)} frente a ${fmt(r.b, 3)}</b><br>δ ${fmt(r.delta)} · IC 95 % [${fmt(r.low)}, ${fmt(r.high)}]<br>p ${fmt(r.p, 3)} · q ${fmt(r.q, 3)}` : "Se requieren cinco evaluables por grupo."}</div></div>`;
}
function row(name: string, r: { nA: number; nB: number; effect: Effect | null; unresolved: number }) {
  return summary(name, r.nA, r.nB, r.effect, `${r.unresolved} sin clasificar`);
}
function tcr(group: "clear" | "benefit") {
  const r = data.murray.tcr[group];
  return `<p>${group === "clear" ? "A tuvo aclaramiento de ADN tumoral y B mantuvo señal detectable." : "A llegó a seis meses sin progresión ni muerte y B tuvo uno de esos eventos."} Comparamos medianas entre personas con trayectoria molecular clasificable y datos de cada marcador.</p>
 ${row("Clones en expansión · %", r.expanded)}${row("Cambio de clonalidad", r.clonality)}`;
}
function dna() {
  const m = data.murray,
    h = data.hellmann;
  const d = difference(m.cleared.benefit, m.cleared.n, m.persistent.benefit, m.persistent.n);
  return `<div class="kicker">Dos cohortes de cáncer pulmonar no microcítico avanzado</div>
 <h2>¿Qué cambia cuando el ADN tumoral deja de detectarse en sangre?</h2>
 <div class="spsplit"><div class="spplot"><h3>Beneficio a los seis meses</h3><p>Murray · Sin progresión ni muerte desde el inicio del tratamiento.</p>
 ${bar("Se aclaró", m.cleared.benefit, m.cleared.n)}${bar("Persistió", m.persistent.benefit, m.persistent.n, true)}
 ${d ? `<b>Diferencia de ${fmt(d.delta * 100, 1)} puntos</b><br>IC 95 % [${fmt(d.low * 100, 1)}, ${fmt(d.high * 100, 1)}] · q ${fmt(m.fisher.q, 3)}` : ""}</div>
 <div class="spplot"><h3>Progresión tras la muestra de vigilancia</h3><p>Hellmann · Personas que ya llevaban al menos 12 meses sin progresión al seleccionarlas.</p>
 ${bar("Detectable", h.progressedDetected, h.detected, true)}${bar("Indetectable", h.progressedUndetected, h.undetected)}
 <b>Solo cuatro tenían señal detectable.</b> Seguimiento variable. Cifras publicadas.</div></div>
 <div class="spnote"><b>En ${m.again} de ${m.cleared.n} casos volvió a detectarse ADN tumoral tras el aclaramiento.</b> En otros ${m.undetectable.n} nunca se detectó. Los separamos del análisis. Las categorías de Murray usan la trayectoria observada y pueden incluir información posterior al mes seis.</div>
 <p>Murray incluyó ${m.n} personas, ${m.negative} con PD-L1 negativo. La tabla clínica no especifica histología. Los dos gráficos usan desenlaces y momentos diferentes.</p>
 <p><b>¿Y las respuestas excepcionales?</b> Entre las ${m.responders.n} personas con respuesta radiológica completa o parcial en Murray, ${m.responders.pfsOver24} superaron 24 meses sin progresión documentada y ${m.responders.censored} quedó con seguimiento incompleto. Falta la fecha de primera respuesta.</p>
 <div class="spborder"><h3>¿La expansión de clones T acompaña al aclaramiento?</h3>
 <p>Hay ${m.linked} coincidencias entre las tres tablas de Murray. ${m.evaluable} tienen trayectoria clasificable. Cada análisis aprovecha también las coincidencias de dos tablas. Ambos intervalos para el aclaramiento incluyen cero.</p>
 ${choices("tcr25", { clear: "Por aclaramiento", benefit: "Por beneficio clínico" }, "clear", "Comparar cambios de repertorio", "spchoices")}
 <div id="changes25" aria-live="polite">${tcr("clear")}</div>
 <p>Los cambios globales del repertorio de receptores T (TCR) no permiten saber si los mismos clones siguen presentes meses después.</p></div>
 <div class="actions">${article("10792359", "Murray · Tablas S1, S6 y S10")}${article("7299781", "Hellmann · Vigilancia")}</div>`;
}

const groups = {
  all: "Toda la serie",
  squamous: "Escamoso",
  negative: "PD-L1 < 1 %",
  both: "Escamoso y PD-L1 < 1 %",
};
type Group = keyof typeof groups;
type End = "label" | "pfs";
function ito(group: Group, end: End) {
  const g = data.ito[group];
  const note = `<p><b>${g.n} personas · ${g.paired} con dos mediciones.</b> `;
  if (!("pfs" in g))
    return `${note}El grupo es demasiado pequeño para comparar. Sin datos vinculados de duración desde la primera respuesta.</p>`;
  const r = g[end];
  return `${note}${end === "label" ? "A y B corresponden a las etiquetas de respondedor y no respondedor a seis meses del estudio." : "A superó 730 días sin progresión desde el inicio del tratamiento. B tuvo un evento hasta el día 730. Las censuras anteriores o en el corte quedan sin clasificar."}</p>
 <p>Medianas de células circulantes con marcadores de posible reactividad tumoral (pTR-T) y de la fracción que expresa CD38.</p>
 ${row("pTR-T basales entre CD8 · %", r.ptr)}${row("CD38+ entre pTR-T basales · %", r.cd38)}${row("Cambio de pTR-T · puntos", r.change)}`;
}
function cells() {
  const m = data.ito.memory,
    selected = data.ito.responders;
  return `<div class="kicker">Memoria antitumoral · Tres preguntas distintas</div><h2>¿Qué sabemos de las células que persisten?</h2>
 <div class="spsplit"><div class="spplot"><h3>Fenotipo de memoria</h3><strong>${m.up} de ${m.n} aumentaron</strong>
 <p>En adenocarcinoma, aumentó la fracción de células con perfil de memoria efectora en clones rastreados después de la primera dosis. Cambio mediano de ${fmt(m.median, 1)} puntos · q ${fmt(m.q, 3)}.</p>Una medición temprana no acredita memoria funcional duradera.</div>
 <div class="spplot"><h3>Persistencia de clonotipos</h3><strong>Hasta casi tres años</strong><p>Pai siguió clones CD8 en tres personas con respuesta mixta. El seguimiento más largo corresponde a una de ellas.</p>Hubo clones persistentes incluso con focos resistentes. ${article("10563767", "Pai · Figura 4")}</div></div>
 <h3>Marcadores en sangre y seguimiento en enfermedad metastásica</h3>
 <p>La serie clínica de Ito midió un fenotipo por citometría. Un valor bajo de CD38 admite varias explicaciones. Estas mediciones por sí solas no identifican memoria ni clones específicos.</p>
 ${choices("group25", groups, "all", "Subgrupo de Ito", "spchoices")}
 ${choices("time25", { pfs: "Sin progresión a 730 días", label: "Clasificación a seis meses" }, "pfs", "Desenlace de Ito", "spchoices")}
 <div id="ito25" aria-live="polite">${ito("all", "pfs")}</div>
 <details><summary>Si limitamos el análisis a quienes respondieron a seis meses</summary>
 <p>Todas las histologías de Ito · A superó 730 días sin progresión y B tuvo un evento hasta el corte. La diferencia en CD38 se reduce y su intervalo incluye cero. El δ de CD38 va de ${fmt(selected.cd38.effect.min)} a ${fmt(selected.cd38.effect.max)} al variar el desenlace de las tres personas censuradas. Estos límites describen el efecto del seguimiento incompleto.</p>
 ${row("pTR-T basales entre CD8 · %", selected.ptr)}${row("CD38+ entre pTR-T basales · %", selected.cd38)}${row("Cambio de pTR-T · puntos", selected.change)}</details>
 <p>Los grupos se solapan. El tiempo sin progresión incluye el periodo previo a la respuesta.</p>${article("13022356", "Ito · Figuras 4 y 6")}`;
}
function tls() {
  const t = data.schmid;
  return `<div class="kicker">Estructuras linfoides terciarias · TLS</div><h2>¿Crecieron o adquirieron un centro germinal?</h2>
 <p>Schmid comparó biopsia inicial y resección tras tratamiento en estadio IIIA. De ${t.total} pares de la figura 3d, ${t.n} tenían tamaño de TLS medido en ambos momentos.</p>
 <div class="spsplit"><div class="spplot"><h3>Cambio del tamaño medio</h3>
 ${bar("Aumento", t.up, t.n)}${bar("Descenso", t.down, t.n, true)}
 <p>Prueba de signos · p ${fmt(t.p, 3)} · q ${fmt(t.q, 3)}</p></div>
 <div class="spplot"><h3>Qué pudo cambiar con el muestreo</h3><p>En ${t.appeared} pares el tamaño pasó de cero a un valor positivo y en ${t.lost} ocurrió lo inverso. Una resección cubre más tejido que una biopsia.</p>El tamaño no identifica centros germinales.</div></div>
 <div class="spnote"><b>¿Qué evidencia hay en tumores escamosos?</b> Li evaluó TLS con centro germinal en resecciones. La asociación con supervivencia libre de enfermedad se observó en un subgrupo de 38 personas con hasta dos ciclos de quimioinmunoterapia antes de cirugía. Falta medir la transición en tejido comparable en enfermedad metastásica.</div>
 <div class="actions">${article("12484868", "Schmid · Figura 3d")}${article("12463958", "Li · Tabla 2")}<a href="#inmunidad">TLS maduras al inicio</a></div>`;
}

function lab() {
  return `<div class="kicker">Datos autorizados · Análisis en esta pestaña</div>
 <h2>¿Qué distingue a quienes superan dos años de respuesta?</h2>
 <p>Seleccionamos LUSC en estadio IV inicial con TPS inferior al 1 % y primera línea de pembrolizumab, carboplatino y taxano. Comparamos solo personas con respuesta confirmada que continuaba después del mes seis desde su inicio.</p>
 <div class="actions"><button id="template25" class="btn">${icon("download")} Plantilla CSV</button>${link(methods, "Diccionario y criterios")}</div>
 <details><summary>Cómo alinear las muestras</summary><p>Una fila por persona, sin identificadores clínicos ni secuencias. Registra una muestra previa al tratamiento y controles a uno y seis meses desde la primera respuesta luego confirmada. Deja vacíos los datos desconocidos. Las mediciones deben estar disponibles al corte de seis meses.</p><p>Usa un fenotipo de memoria definido de antemano, el conjunto basal de clones tumorales rastreables, patología de la misma lesión y un ensayo comparable de ADN tumoral circulante. El filtro de carga requiere recuento basal de neoantígenos clonales.</p></details>
 <label>Mínimo de neoantígenos clonales · opcional<input type="number" min="1" id="neo25"></label>
 <label>Archivo CSV · hasta 4 MB<input type="file" accept=".csv" id="file25"></label>
 <div class="actions"><button id="run25" class="btn primary">Analizar CSV</button><button class="btn" id="demo25">Ejemplo sintético</button><button class="btn" id="clear25">Limpiar</button></div><div id="result25" aria-live="polite"></div>`;
}
function local(d: ReturnType<typeof analyzeLongitudinal>, demo: boolean) {
  const c = d.counts,
    b = d.dna;
  return `<div class="spborder"><div class="kicker">${demo ? "Ejemplo sintético · Sin valor clínico" : "Cohorte local"} · ${c.cutoff ? `≥ ${c.cutoff} neoantígenos` : "Todas las cargas"}</div>
 <h3>${c.eligible} en respuesta después del mes seis · ${c.complete} con las cuatro mediciones evaluables</h3>
 <p>De ${c.total} personas, ${c.clinical} cumplen el perfil clínico y ${c.responders} respondieron. Se excluyen en orden ${c.excludedLoad} por el filtro clonal, ${c.noFollow} sin seguimiento, ${c.earlyEvent} con evento temprano y ${c.earlyCensor} con censura hasta el mes seis.</p>
 <p>ADN tumoral · ${b.sustained} con aclaramiento mantenido, ${b.rebound} con reaparición, ${b.late} con aclaramiento tardío, ${b.persistent} con detección persistente, ${b.never} siempre indetectables, ${b.newSignal} con señal nueva y ${b.missing} incompletos.</p>
 <p>A superó 24 meses de respuesta. B tuvo progresión o muerte entre el corte y el mes 24 inclusive. Hay ${c.censored} personas con seguimiento insuficiente tras el corte. Cada fila usa sus propios casos evaluables. Se muestran medianas para mediciones continuas y proporciones de 0 a 1 para eventos binarios.</p>
 ${d.results.map((r) => summary(measures[r.key], r.long, r.short, r.effect, `${r.censored} censuras · ${r.missing} sin medida aplicable`)).join("")}
 ${d.results.some((r) => r.effect) ? `<button class="btn" id="out25">${icon("download")} Exportar agregados</button>` : "<p>Sin contrastes exportables.</p>"}</div>`;
}
export function memoryView() {
  return (
    title(
      "Seguimiento · v2.5",
      "¿Qué sostiene una respuesta excepcional?",
      "Investigamos memoria inmune, persistencia de clones T, maduración de TLS y ADN tumoral circulante en cáncer pulmonar escamoso metastásico con PD-L1 negativo.",
      `<button id="public25" class="btn">${icon("download")} Resultados públicos CSV</button>`,
    ) +
    `<div id="spatial"><div class="spnote"><b>La pregunta sigue abierta.</b> Ninguna serie revisada vincula las cuatro mediciones con más de 24 meses de respuesta en este perfil. En la serie metastásica de Ito solo ${data.ito.both.n} casos coinciden en histología y PD-L1.</div>
 ${choices("memview", tabs, "dna25", "Seguimiento", "spnav")}
 <section class="panel" id="dna25">${dna()}</section><section class="panel" hidden id="tcell25">${cells()}</section><section class="panel" hidden id="tls25">${tls()}</section><section class="panel" hidden id="lab25">${lab()}</section>
 <details><summary>Cómo leer los resultados</summary><p>δ de Cliff compara A con B en una escala de −1 a 1. Un valor positivo favorece valores mayores en A. Para variables binarias equivale a la diferencia de proporciones. Los intervalos del 95 % se calculan por remuestreo para δ y con el método de Newcombe para la diferencia de beneficio clínico.</p><p>q ajusta por las ${data.tests} pruebas públicas o por las comparaciones evaluables de la cohorte local, por separado. Ninguna prueba pública alcanzó q inferior a 0,05. Las series seleccionadas y el seguimiento desigual limitan la interpretación.</p></details>
 <div class="actions"><a href="#investigar">${icon("back")} Investigación</a><a href="#inmunidad">Organización inmune</a>${link(methods, "Fuentes y métodos")}</div></div>`
  );
}

export function bindMemory() {
  const el = (id: string) => document.getElementById(id) as HTMLElement;
  const input = (id: string) => el(id) as HTMLInputElement;
  function bind(key: string, fn: (v: string) => void) {
    const nodes = document.querySelectorAll<HTMLButtonElement>(`[data-${key}]`);
    for (const node of nodes)
      node.onclick = () => {
        for (const n of nodes) n.setAttribute("aria-pressed", String(n === node));
        fn(node.dataset[key] ?? "");
      };
  }
  bind("memview", (v) => {
    for (const id of Object.keys(tabs)) el(id).hidden = v !== id;
  });
  let group: Group = "all",
    end: End = "pfs";
  bind("group25", (v) => {
    group = v as Group;
    el("ito25").innerHTML = ito(group, end);
  });
  bind("time25", (v) => {
    end = v as End;
    el("ito25").innerHTML = ito(group, end);
  });
  bind("tcr25", (v) => {
    el("changes25").innerHTML = tcr(v as "clear" | "benefit");
  });
  const save = (name: string, text: string) => download(`ATLAS-2.5-${name}.csv`, text, "text/csv");
  el("public25").onclick = () => save("memoria", csv("publico", data));
  el("template25").onclick = () => save("plantilla", `${longitudinalHeader}\n`);
  const file = input("file25"),
    neo = input("neo25"),
    box = el("result25");
  let version = 0;
  function clear(reset = false) {
    version++;
    box.replaceChildren();
    if (reset) file.value = neo.value = "";
  }
  function show(d: ReturnType<typeof analyzeLongitudinal>, demo = false) {
    box.innerHTML = local(d, demo);
    const label = demo ? "sintetico" : "local";
    if (d.results.some((r) => r.effect))
      el("out25").onclick = () =>
        save(
          label,
          csv(label, {
            counts: d.counts,
            dna: d.dna,
            ...Object.fromEntries(d.results.map((r) => [r.key, r])),
          }),
        );
  }
  file.onchange = neo.oninput = () => clear();
  el("clear25").onclick = () => clear(true);
  el("demo25").onclick = () => {
    clear(true);
    show(analyzeLongitudinal(example), true);
  };
  el("run25").onclick = async () => {
    clear();
    const token = version,
      src = file.files?.[0];
    if (!src || src.size > 4000000) {
      box.textContent = "Selecciona un CSV de hasta 4 MB.";
      return;
    }
    if (neo.validity.badInput) {
      box.textContent = "Revisa el corte clonal.";
      return;
    }
    try {
      const text = await src.text();
      if (token === version && box.isConnected) show(analyzeLongitudinal(text, neo.value));
    } catch (e) {
      if (token === version && box.isConnected)
        box.textContent =
          e instanceof Error && !(e instanceof DOMException) ? e.message : "No se pudo leer el archivo.";
    }
  };
}
