import data from "../spatial/persistence.json";
import { analyzeClearance, clearanceHeader, margin, overlap, simulation } from "./clearance.ts";
import { csv } from "./contrast.ts";
import { groups, trialURL } from "./trial.ts";
import { choices, download, icon, link, title } from "./view.ts";

const repo = "https://github.com/pescamill/atlas-lusc-public/blob/main/";
const methods = `${repo}PERSISTENCIA.md`;
const tabs = {
  trial30: "KEYNOTE-407",
  case30: "Clones en sangre",
  lab30: "Prueba en mi cohorte",
  report30: "Informe ATLAS",
};
const f = (v: number, n = 2) => v.toFixed(n).replace(".", ",");
const stats = (label: string, n: string, text: string) =>
  `<div class="spplot"><h3>${label}</h3><strong>${n}</strong><p>${text}</p></div>`;

function range(n: number) {
  const { low, high } = overlap(n);
  return `<p>Con <b>${n} de ${margin.responded}</b> personas evaluables, podrían coincidir <b>entre ${low} y ${high}</b> de las ${margin.long} respuestas documentadas de al menos cuatro años.</p>`;
}
function trial() {
  const a = data.amendment08;
  return `<div class="kicker">Brazo de pembrolizumab y quimioterapia · TPS inferior al 1 %</div>
 <h2>¿Hay muestras suficientes y en el orden correcto?</h2>
 <div class="spcards">${stats("PD-L1 negativo", String(groups.neg[0].n), "Participantes del brazo experimental.")}${stats("Respuesta objetiva", String(margin.responded), "Respuesta parcial o completa.")}${stats("Al menos cuatro años", String(margin.long), "Respuestas prolongadas documentadas.")}</div>
 <p>El ensayo confirma que existen respuestas largas. El cruce de esas respuestas con ADN tumoral circulante (ctDNA) y receptores de células T (TCR) sigue sin publicarse en las fuentes revisadas.</p>
 <div class="spborder"><h3>Calendario del protocolo · Enmiendas 05 y 08</h3>
 <div class="mc"><b>Plasma</b><span>Ciclos ${a.plasmaCycles.join(" y ")} y al suspender</span><span>Solo un control fijo después de la muestra basal.</span></div>
 <div class="mc"><b>ARN en sangre</b><span>Ciclos ${a.rnaCycles.join(", ")} y al suspender</span><span>La extracción no confirma que se midieran receptores T específicos.</span></div>
 <div class="mc"><b>Para probar la hipótesis</b><span>Dos controles de plasma negativos tras una muestra positiva</span><span>Después, dos mediciones de los mismos clones antes del corte del mes seis.</span></div>
 <p>El momento de suspensión varía y puede depender de la progresión. El calendario público por sí solo no cubre la prueba. Hace falta verificar el inventario y los permisos de uso.</p></div>
 <details><summary>¿Cuántas respuestas largas podrían tener mediciones completas?</summary>
 <p>Escenario hipotético. Elige cuántas personas entre quienes respondieron pasarían todos los filtros clínicos y de laboratorio. Calculamos los extremos compatibles sin suponer cómo se eligieron las muestras.</p>
 <label for="coverage30">Personas evaluables entre quienes respondieron</label><input id="coverage30" type="range" min="0" max="${margin.responded}" value="32">
 <div id="range30" aria-live="polite">${range(32)}</div>
 <p>El ejercicio usa cuatro años porque el ensayo publica ese recuento por TPS. El objetivo de ATLAS es superar 24 meses desde la primera respuesta.</p></details>
 <div class="actions">${link(trialURL, "Seguimiento a cinco años")}${link("https://cdn.clinicaltrials.gov/large-docs/35/NCT02775435/Prot_SAP_001.pdf#page=75", "Protocolo · sección 7.1.3.4")}${link(`${repo}KEYNOTE-407-persistence.txt`, "Propuesta para MSD · sin enviar")}</div>`;
}

type Series = typeof data.selected.s9;
function pair(s: Series, name: string) {
  const bar = (week: number, value: number, color: string) =>
    `<div class="spbar"><span>Semana ${week}</span><div aria-hidden="true"><i style="width:${value}%;background:var(--${color})"></i></div><b>${f(value, 1)} %</b></div>`;
  return `<div class="spplot"><h3>${name}</h3><strong>${s.retained} de ${s.initial} redetectados</strong>
 ${bar(s.weekA, s.start, "second")}${bar(s.weekB, s.end, "teal")}
 <b>${s.change > 0 ? "+" : ""}${f(s.change, 1)} puntos porcentuales</b>
 <p>Al retirar un clon por vez, el cambio va de ${f(s.dropOneLow, 1)} a ${f(s.dropOneHigh, 1)} puntos.</p></div>`;
}
const floors = { any: "Cualquier señal", hundredth: "≥ 0,01 %", tenth: "≥ 0,1 %", one: "≥ 1 %" };
function sensitivity(floor: keyof typeof floors) {
  const display = (r: Series) => {
    const x = floor === "any" ? r : r.floors[floor];
    return `<b>${x.retained} de ${x.initial}</b>`;
  };
  return `Respuesta mantenida · ${display(data.selected.s9)}<br>Resistencia adquirida · ${display(data.selected.s13)}`;
}
function cases() {
  const { s9, s13 } = data.selected;
  return `<div class="kicker">Anagnostou y cols. · Dos casos publicados de carcinoma escamoso en estadio IV</div>
 <h2>Los mismos clones seguían presentes en ambos casos</h2>
 <p>Las barras muestran la suma de las frecuencias de los clones seleccionados en sangre. Las semanas se cuentan desde el inicio del tratamiento.</p>
 <div class="spsplit">${pair(s9, "Respuesta mantenida · S9")}${pair(s13, "Resistencia adquirida · S13")}</div>
 <div class="spnote"><b>La dirección del cambio fue distinta.</b> En S13, ${s13.increased} de ${s13.rows} clones aumentaron, aunque la frecuencia conjunta bajó. Una sola caída explica gran parte de ese descenso.</div>
 <p>En S9 se informó aclaramiento en la semana 4. En S13 faltó plasma basal. Se seleccionaron clones por cambios de frecuencia y presencia en tumor. Su especificidad funcional, el TPS negativo y la duración excepcional según nuestra definición no están acreditados conjuntamente.</p>
 <div class="spborder"><h3>¿Qué cambia al exigir más señal?</h3>
 <p>Solo entran los clones que alcanzan el mínimo en la primera visita. Contamos cuántos lo mantienen en la segunda. Este filtro exploratorio cambia el denominador y deja las barras originales intactas.</p>
 ${choices("floor30", floors, "any", "Frecuencia mínima en ambas visitas", "spchoices")}
 <div class="spplot" aria-live="polite" id="sensitivity30">${sensitivity("any")}</div></div>
 <details><summary>Revisar las cinco series y la sensibilidad a un solo clon</summary>
 <p>Cada fila corresponde a una persona. S9 tuvo respuesta mantenida. Las otras cuatro se describieron con resistencia adquirida. S10 tuvo enfermedad estable como mejor respuesta RECIST. Los intervalos muestran el cambio al omitir sucesivamente cada clon.</p>
 ${Object.entries(data.selected)
   .map(
     ([k, r]) =>
       `<div class="mc"><h3>${k.toUpperCase()} · ${r.squamous ? "Escamoso" : "Adenocarcinoma"}</h3><span>Semanas ${r.weekA} a ${r.weekB}<br>${r.retained}/${r.initial} redetectados</span><span>Cambio de ${f(r.change)} puntos<br>Sin un clon · ${f(r.dropOneLow)} a ${f(r.dropOneHigh)}</span></div>`,
   )
   .join("")}
 <p>Las visitas y la profundidad de lectura varían. Son ilustraciones seleccionadas. Los clones de una persona no son observaciones clínicas independientes.</p></details>
 <div class="actions">${link("https://pmc.ncbi.nlm.nih.gov/articles/PMC6432636/", "Estudio y figura 2")}${link("https://doi.org/10.1158/0008-5472.22422375.v1", "Tablas suplementarias")}</div>`;
}

function lab() {
  return `<div class="kicker">Análisis en la pestaña · Datos autorizados</div><h2>Medir la persistencia después del aclaramiento</h2>
 <p>LUSC en estadio IV inicial, TPS inferior al 1 %, primera línea de pembrolizumab con carboplatino y taxano. El reloj empieza en la primera respuesta luego confirmada. Los meses y ventanas son decisiones de investigación de ATLAS.</p>
 <div class="spcards">${stats("ADN tumoral", "Meses 1 y 3", "Basal detectable, dos controles negativos y sin reaparición observada hasta el corte.")}${stats("Clones específicos", "Meses 4 y 6", "Fracción de clones basales verificados que reaparecen en ambos controles.")}${stats("Duración", "Más de 24 meses", "Entre quienes continuaban en respuesta después del mes seis.")}</div>
 <div class="actions"><button class="btn" id="template30">${icon("download")} Plantilla CSV</button>${link(methods, "Ventanas, diccionario y criterios")}</div>
 <p>Una fila por persona. No incluyas identificadores clínicos, secuencias ni fechas. Deja vacío lo desconocido. Solo se aceptan clones con especificidad tumoral verificada para la prueba principal.</p>
 <label>Archivo CSV · hasta 4 MB y 2 000 personas<input type="file" id="file30" accept=".csv"></label>
 <div class="actions"><button class="btn primary" id="run30">Analizar CSV</button><button class="btn" id="demo30">Ejemplo sintético</button><button class="btn" id="clear30">Limpiar</button></div>
 <div id="result30" aria-live="polite"></div>`;
}

type Local = ReturnType<typeof analyzeClearance>;
function results(d: Local, demo: boolean) {
  const c = d.counts;
  function result(r: Local["persistence"], name: string) {
    const t = r.effect;
    return `<div class="spplot"><h3>${name}</h3>
 <p>${r.long} con respuesta larga · ${r.short} con evento · ${r.unknown} con censura · ${r.missing} sin medida</p>
 ${
   t
     ? `<strong>AUC ${f(t.auc)}</strong><p>IC 95 % [${f(t.aucLow)}, ${f(t.aucHigh)}] · q ${f(t.q, 3)}</p>
 <p>Medianas · ${f(t.a)} frente a ${f(t.b)}</p><p>Según el desenlace de las censuras, la AUC puede ir de ${f(t.min)} a ${f(t.max)}.</p>`
     : "<p>Se necesitan al menos cinco personas evaluables por grupo.</p>"
 }</div>`;
  }
  return `<div class="spborder"><div class="kicker">${demo ? "Ejemplo sintético · Sin valor clínico" : "Cohorte local"}</div><h3>${c.eligible} personas con medición válida tras el aclaramiento</h3>
 <p>De ${c.total} personas, ${c.clinical} cumplen el perfil clínico, ${c.responders} respondieron y ${c.landmark} superaron el mes seis en respuesta. Se excluyen ${c.noFollow} sin seguimiento, ${c.earlyEvent} con evento temprano y ${c.earlyCensor} con censura temprana.</p>
 <p>Plasma insuficiente o fuera de ventana en ${c.invalidPlasma}, sin patrón de aclaramiento en ${c.notCleared}. De ${c.cleared} con aclaramiento, se excluyen ${c.linkedOnly} con solo presencia en tumor, ${c.unverified} sin verificación y ${c.invalidTcr} sin TCR evaluable.</p>
 <div class="spsplit">${result(d.persistence, "Persistencia · % de clones basales")}${result(d.change, "Cambio de frecuencia · puntos")}</div>
 <p>Comparamos respuestas superiores a 24 meses con progresión o muerte después del mes seis y hasta el 24 inclusive. La AUC es la probabilidad de que una persona del primer grupo tenga un valor mayor que otra del segundo, contando medio punto por empate. Una AUC de 0,50 indica ausencia de separación por rangos. No hay validación externa.</p>
 ${d.persistence.effect ? `<button class="btn" id="out30">${icon("download")} Exportar agregados</button>` : ""}</div>`;
}
function report() {
  return `<div class="kicker">ATLAS LUSC · De la evidencia clínica al seguimiento molecular</div><h2>Qué hemos averiguado hasta hoy</h2>
 <p><b>KEYNOTE-407 documenta respuestas que duran años con PD-L1 negativo.</b> Sigue abierta la pregunta de qué mecanismo distingue a esas personas.</p>
 <div class="mc"><h3>Clínica</h3><span>Seis respuestas de al menos cuatro años entre 64 respondedores del brazo experimental con TPS negativo.</span><a href="#duracion">Duración de respuesta</a></div>
 <div class="mc"><h3>Genómica</h3><span>La carga de neoantígenos y la actividad inmune necesitan medirse en las mismas personas.</span><a href="#conjunto">Análisis conjunto</a></div>
 <div class="mc"><h3>Tejido</h3><span>La organización inmune, el estroma y la presentación de antígenos ofrecen explicaciones que siguen en estudio.</span><a href="#inmunidad">Organización inmune</a></div>
 <div class="mc"><h3>Seguimiento</h3><span>El ADN tumoral puede reaparecer. La frecuencia de un clon puede caer aunque siga siendo detectable.</span><a href="#memoria">Memoria y ADN tumoral</a></div>
 <p>El siguiente paso es comprobar si existen muestras adicionales enlazadas con respuesta y seguimiento. La propuesta sigue sin enviar.</p>
 ${link(`${repo}INFORME.md`, "Leer el informe completo")}`;
}
export function persistenceView() {
  return (
    title(
      "Persistencia clonal · v3.0",
      "¿Qué ocurre después del aclaramiento?",
      "Estudiamos si la persistencia de clones T específicos del tumor distingue respuestas de más de dos años en cáncer pulmonar escamoso metastásico con PD-L1 negativo.",
      `<button id="public30" class="btn">${icon("download")} Resultados públicos CSV</button>`,
    ) +
    `<div id="spatial"><div class="spnote"><b>Falta una comparación directa.</b> En dos casos escamosos se volvieron a detectar todos los clones seleccionados, incluso cuando apareció resistencia. Su frecuencia conjunta cambió en sentidos opuestos.</div>
 ${choices("pv", tabs, "trial30", "Persistencia clonal", "spnav")}
 <section class="panel" id="trial30">${trial()}</section><section class="panel" hidden id="case30">${cases()}</section><section class="panel" hidden id="lab30">${lab()}</section><section class="panel" hidden id="report30">${report()}</section>
 <div class="actions"><a href="#investigar">${icon("back")} Investigación</a><a href="#memoria">Memoria inmune</a>${link(methods, "Reanálisis y métodos")}</div></div>`
  );
}
export function bindPersistence() {
  const el = (id: string) => document.getElementById(id) as HTMLElement;
  const nodes = document.querySelectorAll<HTMLButtonElement>("[data-pv]");
  for (const node of nodes)
    node.onclick = () => {
      for (const n of nodes) n.setAttribute("aria-pressed", String(n === node));
      for (const id of Object.keys(tabs)) el(id).hidden = id !== node.dataset.pv;
    };
  const filters = document.querySelectorAll<HTMLButtonElement>("[data-floor30]");
  for (const button of filters)
    button.onclick = () => {
      for (const n of filters) n.setAttribute("aria-pressed", String(n === button));
      el("sensitivity30").innerHTML = sensitivity(button.dataset.floor30 as keyof typeof floors);
    };
  const slider = el("coverage30") as HTMLInputElement;
  slider.oninput = () => {
    el("range30").innerHTML = range(slider.valueAsNumber);
  };
  const save = (name: string, text: string) => download(`ATLAS-3.0-${name}.csv`, text, "text/csv");
  el("public30").onclick = () =>
    save(
      "persistencia",
      csv("publico", {
        keynote407: { negative: groups.neg[0].n, response: margin.responded, dor48: margin.long },
        selected: data.selected,
      }),
    );
  el("template30").onclick = () => save("plantilla", `${clearanceHeader}\n`);
  const file = el("file30") as HTMLInputElement,
    box = el("result30");
  let version = 0;
  function clear(reset = false) {
    version++;
    box.replaceChildren();
    if (reset) file.value = "";
  }
  function show(d: Local, demo = false) {
    box.innerHTML = results(d, demo);
    const label = demo ? "sintetico" : "local";
    if (d.persistence.effect) el("out30").onclick = () => save(label, csv(label, d));
  }
  file.onchange = () => clear();
  el("clear30").onclick = () => clear(true);
  el("demo30").onclick = () => {
    clear(true);
    show(analyzeClearance(simulation), true);
  };
  el("run30").onclick = async () => {
    clear();
    const token = version,
      src = file.files?.[0];
    if (!src || src.size > 4000000) {
      box.textContent = "Selecciona un CSV de hasta 4 MB.";
      return;
    }
    try {
      const text = await src.text();
      if (token === version && box.isConnected) show(analyzeClearance(text));
    } catch (e) {
      if (token === version && box.isConnected)
        box.textContent =
          e instanceof Error && !(e instanceof DOMException) ? e.message : "No se pudo leer el archivo.";
    }
  };
}
