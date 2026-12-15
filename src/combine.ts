import report from "../molecular/joint.json" with { type: "json" };
import { independent, measures, molecularHeader, type Joint } from "./joint.ts";
import { title, esc, icon, download, link } from "./view.ts";

const method = "https://github.com/pescamill/atlas-lusc-public/blob/main/CONJUNTO.md";
const names = {
  moscow: "Moscú · Serie externa",
  cm: "CheckMate 153 · Serie externa",
  su: "SU2C-MARK · Referencia v1.0",
};
const assays = {
  moscow:
    "Neoantígenos sin clonalidad y actividad citolítica estimada con GZMA y PRF1 (CPM). El estado negativo es una etiqueta sin TPS numérico verificable.",
  cm: "Suma de neoantígenos de SNV e indels, sin clonalidad, y firma citotóxica basal. No consta TPS en la tabla clínica. Ningún caso escamoso dispone de ambas medidas.",
  su: "Neoantígenos clonales y firma citotóxica de ARN. Es la cohorte que generó la hipótesis. No aporta validación externa.",
};
const scopes = {
  sq: "LUSC · cualquier PD-L1",
  negative: "LUSC · PD-L1 negativo",
  all: "Todas las histologías",
  flagged: "LUSC · RECIST con indicador disponible",
};
type Study = keyof typeof names;
type Scope = keyof typeof scopes;
type Source = { source: Study } & Record<Scope, Joint | null>;
const studies = report.studies as Source[];
type Entry = {
  name: string;
  scope: string;
  assay: string;
  analysis: Joint | null;
  origin?: number;
  target?: number;
};
function entries(): Entry[] {
  return studies.flatMap((s) =>
    (Object.keys(scopes) as Scope[])
      .filter((k) => k !== "flagged" || s.source === "moscow")
      .map((k) => ({
        name: names[s.source],
        scope: scopes[k],
        assay: assays[s.source],
        analysis: s[k],
      })),
  );
}
const number = (n: number) => n.toFixed(2).replace(".", ",");
function renderResults(data: Joint | null, local = false) {
  if (!data)
    return '<p class="mwarn">No se puede identificar el subgrupo. Falta el TPS y no se asigna un valor negativo por omisión.</p>';
  const e = data.estimate;
  return `<div class="mflow">${[
    [local ? "Respondedores" : "Selección", data.total],
    ["Neoantígenos", data.dna],
    ["Actividad", data.rna],
    ["Ambos", data.both],
    [local ? "Ambos y duración clasificable" : "Ambos y RECIST", data.known],
  ]
    .map(([k, v]) => `<span>${k} <b>${v}</b></span>`)
    .join("")}</div>
 ${local ? `<p>Entre quienes tienen ambas mediciones hay ${data.censored} censuras hasta el mes 24 y ${data.missing} duraciones ausentes.</p>` : ""}
 ${data.rho !== null ? `<p>Correlación entre marcadores · ρ de Spearman ${number(data.rho)} en ${data.both} personas con ambas medidas, independientemente del desenlace.</p>` : ""}
 ${
   !e
     ? '<p class="mwarn">Comparación insuficiente. Se requieren al menos cinco personas evaluables en cada grupo.</p>'
     : `<p><b>${local ? `${e.m} con duración superior a 24 meses y ${e.n} con evento hasta el mes 24.` : `${e.m} respuestas completas o parciales frente a ${e.n} casos estables o progresivos.`}</b> Un delta de Cliff positivo indica valores habitualmente mayores en el primer grupo. La línea muestra el intervalo bootstrap del 95 %.</p>
 <div class="jrows">${e.values
   .map(({ key, value, low, high }, i) => {
     const range = i < 4 ? 1 : 2;
     const pos = (x: number) => (1 + x / range) * 50;
     return `${i === 4 ? "<p><b>Aporte de la combinación</b> · Delta del mínimo menos el delta de cada marcador. La escala cambia de ±1 a ±2.</p>" : ""}<div class="mc"><b>${measures[key]}</b>
 <div class="maxis" aria-hidden="true"><i style="left:${pos(low)}%;width:${pos(high) - pos(low)}%"></i><b style="left:${pos(value)}%"></b></div>
 <span>${i < 4 ? "δ" : "Δ"} <strong>${number(value)}</strong> [${number(low)} a ${number(high)}]</span></div>`;
   })
   .join("")}</div>`
 }`;
}

function save(cohorts: Entry[], local: boolean) {
  const rows: (string | number)[][] = [
    [
      "ATLAS_1.1",
      "seleccion",
      "mediciones",
      "desenlace",
      "origen",
      "criterios",
      "total",
      "neo",
      "actividad",
      "ambos",
      "clasificables_con_ambos",
      "censura_con_ambos",
      "desconocido_con_ambos",
      "rho",
      "n_A",
      "n_B",
      "medida",
      "efecto",
      "IC95_inf",
      "IC95_sup",
    ],
  ];
  for (const { name, scope, assay, analysis: r, origin, target } of cohorts) {
    const e = r?.estimate;
    for (const v of e?.values ?? [null])
      rows.push([
        name,
        scope,
        assay,
        local ? "DOR >24 meses vs evento hasta 24" : "RECIST CR/PR vs SD/PD",
        origin ?? "",
        target ?? "",
        r?.total ?? "",
        r?.dna ?? "",
        r?.rna ?? "",
        r?.both ?? "",
        r?.known ?? "",
        r?.censored ?? "",
        r?.missing ?? "",
        r?.rho ?? "",
        e?.m ?? "",
        e?.n ?? "",
        v ? measures[v.key] : r ? "Insuficiente" : "Sin TPS",
        v?.value ?? "",
        v?.low ?? "",
        v?.high ?? "",
      ]);
  }
  // Only fixed labels and aggregate numbers, never user strings or keys.
  download(
    local ? "ATLAS-conjunto-local.csv" : "ATLAS-conjunto.csv",
    "\uFEFF" +
      rows
        .map((row) =>
          row.map((x) => (typeof x === "number" ? String(x) : `"${x.replaceAll('"', '""')}"`)).join(","),
        )
        .join("\r\n"),
    "text/csv",
  );
}
const request = `Lung-MAP S1400I (NCT02785952, phs003412.v1.p1) | Aggregate feasibility inquiry
Please confirm whether the baseline WES and expression or multiplex immunofluorescence subsets can be linked within the same trial participants. Please report disclosure-controlled counts by treatment arm, tumor PD-L1 TPS below 1%, metastatic status at diagnosis versus recurrence, RECIST CR/PR confirmation, and availability of pretreatment clonal neoantigen burden and cytotoxic activity. Please describe assays, timing, clonality definitions and whether scores are available or would require further analysis.
Among confirmed responders, please separate documented duration over 24 months from progression or death by 24 months, censoring by 24 months, and missing follow-up, measured from first evidence of the subsequently confirmed response. Please distinguish these groups from the published PFS and survival-based exceptional responder definition. Please indicate how overlap with other released collections can be assessed without disclosing identifiers, and the route for secure analysis if feasible.
The regimen differs from first-line pembrolizumab plus carboplatin and taxane. This is a separate exploratory study. No individual records are requested.`;

export function jointView() {
  return (
    title(
      "Descubrimiento molecular · v1.1",
      "Neoantígenos y actividad inmune",
      "¿La combinación distingue respuestas que duran más de dos años en cáncer pulmonar escamoso metastásico con PD-L1 negativo?",
      `<a class="btn" href="#molecular">${icon("back")} Análisis molecular</a>`,
    ) +
    `<div id="joint">
 <section class="panel pathcard verdictbox"><div class="kicker">Cuatro estudios externos revisados</div>
 <h2>La hipótesis sigue sin validación independiente</h2>
 <p>Ninguna de las cuatro fuentes permitió unir carga clonal, actividad inmune basal y duración de respuesta en las mismas personas del subgrupo exacto. Tampoco pudimos confirmar que no hubiera participantes compartidos entre estudios. Analizamos cada serie por separado.</p></section>
 <section class="panel pathcard"><div class="kicker">Evidencia externa · Qué se pudo medir</div>
 <h2>¿Dónde coinciden las dos mediciones?</h2>
 <div class="jcards">
 <article><h3>Moscú</h3><strong>21 de 27</strong><p>Casos escamosos con neoantígenos sin clonalidad y ARN. Solo dos de los 21 figuran como PD-L1 negativos. No hay duración de respuesta.</p>${link("https://doi.org/10.3389/fimmu.2024.1493877", "Poddubskaya y cols.")}</article>
 <article><h3>CheckMate 153</h3><strong>0 de 3</strong><p>Casos escamosos con las dos mediciones. En toda la serie, solo ${report.coverage.panelRNA} de ${report.coverage.panel} con un panel seleccionado de unión y clonalidad tienen ARN basal. El panel no cuantifica la carga clonal completa.</p>${link("https://doi.org/10.1038/s41591-024-03240-y", "Alban y cols.")}</article>
 <article><h3>Lung-MAP S1400I</h3><strong>Sin cruce público</strong><p>En enfermedad escamosa metastásica, el estudio comparó tejido de 8 respondedores excepcionales y 21 casos de progresión temprana. Usó otra definición y otro tratamiento.</p>${link("https://doi.org/10.1158/1078-0432.CCR-23-0251", "Parra y cols.")}</article>
 <article><h3>RATIONALE-307</h3><strong>Firma de 11 genes</strong><p>El beneficio en supervivencia libre de progresión con tislelizumab y quimioterapia varió con la firma inmune. No se publicó el cruce de carga clonal y duración en LUSC negativo.</p>${link("https://doi.org/10.1016/j.xcrm.2023.101302", "Estudio de primera línea")}</article>
 </div></section>
 <section class="panel pathcard"><div class="kicker">Exploración secundaria · Respuesta objetiva</div>
 <h2>Comparar ambos marcadores en las mismas personas</h2>
 <p>En LUSC de Moscú, la combinación no separó claramente a quienes respondieron de quienes no. El desenlace aquí es la respuesta según RECIST, sin exigir duración. Se admiten distintos tratamientos y estadios.</p>
 <div class="limitfilters"><label>Serie<select id="jsource">${Object.entries(names)
   .map(([k, v]) => `<option value="${k}">${v}</option>`)
   .join("")}</select></label><label>Población<select id="jscope"></select></label>
 <button class="btn" id="jout">${icon("download")} Exportar series</button></div>
 <div id="jresult" aria-live="polite"></div>
 <details><summary>Qué significa el resultado</summary>
 <p>Ordenamos los valores de cada marcador dentro de la misma selección evaluable. El mínimo de los dos rangos solo es alto si ambos lo son. El promedio explora qué ocurre si un marcador alto compensa al otro. No hay punto de corte clínico ni prueba de interacción.</p>
 <p>Recalculamos los rangos en 2 000 remuestreos de personas por grupo, conservando ambos marcadores juntos. Los intervalos son exploratorios, sin ajuste por comparaciones múltiples. Las diferencias pueden depender del tamaño de los grupos, del ensayo y de quién tenía tejido disponible.</p>${link(method, "Métodos y resultados completos")}</details>
 </section>
 <section class="panel pathcard"><div class="kicker">Respuesta excepcional · Otro criterio</div><h2>Lung-MAP aporta evidencia sobre actividad inmune</h2>
 <p>El estudio informó una mediana de 3,6 linfocitos T citotóxicos GZB+ por mm² de tumor frente a 0 en el grupo de progresión temprana. Definió respuesta excepcional como al menos 18 meses sin progresión y supervivencia hasta el mes 24. Evaluó nivolumab con o sin ipilimumab. El resultado no está restringido a TPS &lt; 1 %. Tras ajustar por las 51 pruebas de la tabla S7, q = 0,350. <a href="#espacial">Revisar la evidencia espacial</a></p>
 <button class="btn" id="jrequest">${icon("download")} Solicitud para Lung-MAP</button><p>Borrador en inglés. No se envía automáticamente.</p></section>
 <section class="panel pathcard"><div class="kicker">Duración de respuesta · Datos autorizados</div>
 <h2>Evaluar una o dos cohortes por separado</h2>
 <p>Incluye LUSC en estadio IV inicial, TPS basal &lt; 1 % y primera línea con pembrolizumab, carboplatino y paclitaxel o nab-paclitaxel. Entre respuestas confirmadas, se compara duración superior a 24 meses con progresión o muerte hasta ese mes. Solo se usan mediciones basales.</p>
 <details><summary>Preparar los archivos</summary>
 <p>Usa la plantilla molecular de ATLAS con una fila por persona. Introduce el recuento de neoantígenos clonales en neo y la firma citotóxica en cyto. Usa baseline 1 para muestras previas al tratamiento, response CR o PR y dor_months desde la primera respuesta luego confirmada. dor_event vale 1 para evento y 0 para censura.</p>
 <p>Asigna claves numéricas artificiales estables en row_id para ambos archivos. Se bloquean claves compartidas. Claves distintas no garantizan independencia. Verifica el origen y el solapamiento antes de comparar. Hasta 2 000 filas y 2 MB por CSV. ${link("https://github.com/pescamill/atlas-lusc-public/blob/main/MOLECULAR.md", "Diccionario")}</p></details>
 <div class="actions"><button class="btn" id="jtemplate">${icon("download")} Plantilla</button><button class="btn primary" id="jopen">${icon("upload")} Elegir archivos CSV</button><input id="jfiles" type="file" accept=".csv" multiple hidden aria-label="Cohortes moleculares"><button id="jclear" class="btn" hidden>Borrar</button></div>
 <p>Sin nombres ni identificadores reales. El análisis se realiza en la pestaña y se descarta al salir de esta sección. Revisa los grupos pequeños antes de compartir los agregados.</p>
 <div id="jlocal" aria-live="polite"></div></section></div>`
  );
}

export function bindJoint() {
  const el = (key: string) => document.getElementById(key) as HTMLElement;
  const source = el("jsource") as HTMLSelectElement,
    scope = el("jscope") as HTMLSelectElement;
  function refresh() {
    const s = studies.find((v) => v.source === source.value);
    if (!s) return;
    const k = scope.value as Scope;
    el("jresult").innerHTML =
      `<p>${assays[s.source]}</p>${s.source === "moscow" ? "<p>La columna RECIST y el indicador de disponibilidad discrepan. Al exigir también el indicador, quedan 15 casos escamosos evaluables y la comparación es insuficiente.</p>" : ""}${renderResults(s[k])}`;
  }
  function options() {
    const previous = scope.value;
    scope.innerHTML = Object.entries(scopes)
      .filter(([k]) => k !== "flagged" || source.value === "moscow")
      .map(([k, v]) => `<option value="${k}">${esc(v)}</option>`)
      .join("");
    if (Array.from(scope.options).some((o) => o.value === previous)) scope.value = previous;
    refresh();
  }
  source.onchange = options;
  scope.onchange = refresh;
  options();
  el("jout").onclick = () => save(entries(), false);
  el("jrequest").onclick = () => download("ATLAS-Lung-MAP.txt", request, "text/plain");
  el("jtemplate").onclick = () =>
    download("ATLAS-plantilla-molecular.csv", `${molecularHeader}\r\n`, "text/csv");
  const input = el("jfiles") as HTMLInputElement,
    output = el("jlocal"),
    clear = el("jclear");
  let token = 0;
  el("jopen").onclick = () => input.click();
  clear.onclick = () => {
    token++;
    input.value = "";
    output.replaceChildren();
    clear.hidden = true;
  };
  input.onchange = async () => {
    const files = Array.from(input.files ?? []);
    input.value = "";
    if (!files.length) return;
    const current = ++token;
    clear.hidden = false;
    output.textContent = "Validando cohortes…";
    try {
      if (
        files.length > 2 ||
        files.some((f) => f.size > 2000000 || !f.name.toLowerCase().endsWith(".csv"))
      )
        throw Error("Elige uno o dos CSV de hasta 2 MB cada uno.");
      const texts = await Promise.all(files.map((f) => f.text()));
      if (!input.isConnected || token !== current) return;
      const runs = independent(texts).map((r, i) => ({
        ...r,
        name: i ? "Cohorte B" : "Cohorte A",
        scope: "LUSC IV inicial TPS <1% 1L 407",
        assay: "Neoantígenos clonales y firma citotóxica basales",
      }));
      output.innerHTML = `${runs
        .map(
          (r) =>
            `<article><h3>${r.name} · ${r.target} de ${r.origin} cumplen los criterios clínicos</h3>${renderResults(r.analysis, true)}</article>`,
        )
        .join("")}<button class="btn" id="jexport">Exportar agregados</button>`;
      el("jexport").onclick = () => save(runs, true);
    } catch (error) {
      if (current === token)
        output.textContent = error instanceof Error ? error.message : "Revisa los archivos.";
    }
  };
}
