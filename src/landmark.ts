import { allowances, analyzeBounds, type Allowance } from "./bounds.ts";
import { title, download, esc, icon, link } from "./view.ts";
import { toCsv } from "./screen.ts";
import { treatments, trialURL } from "./trial.ts";

const protocol = "https://cdn.clinicaltrials.gov/large-docs/35/NCT02775435/Prot_SAP_001.pdf#page=94";
const note = "https://github.com/pescamill/atlas-lusc-public/blob/main/DURACION.md";
const scenario = (a: Allowance) =>
  a === null
    ? "Sin usar la SLP"
    : a === 0
      ? "Seguimiento compatible"
      : a === 1
        ? "Hasta 1 excepción"
        : "Hasta 2 excepciones";
export function landmarkView() {
  return (
    title(
      "KEYNOTE-407 · Análisis de sensibilidad · v1.0",
      "¿Cuántas respuestas superaron dos años?",
      "Explora qué recuentos permiten las tablas publicadas en el grupo con PD-L1 inferior al 1 %. El seguimiento individual sigue sin estar disponible.",
    ) +
    `<section id="limits">
 <section class="panel pathcard">
 <div class="limitfilters"><label>Brazo del ensayo<select id="larm">${treatments.map((t, i) => `<option value="${i}">${t}</option>`).join("")}</select></label>
 <label>Supuesto a los 24 meses<select id="lassume">${allowances.map((v, i) => `<option value="${i}">${scenario(v)}</option>`).join("")}</select></label>
 <button class="btn" id="lout">${icon("download")} Todos los escenarios</button></div>
 <p>El supuesto considera que quienes siguen en observación para duración de respuesta también siguen en observación para supervivencia libre de progresión (SLP) al mes 24 de sus respectivas escalas. El protocolo no confirma esa relación persona por persona.</p>
 </section>
 <div id="lresults" aria-live="polite"></div>
 <article class="panel pathcard"><h2>Qué falta para responder la pregunta clínica</h2>
 <p>El ensayo informa el estadio al ingreso y admite otras histologías. No podemos aislar los casos escamosos puros en estadio IV desde el diagnóstico ni distinguir todas las censuras. Para estimar la probabilidad a dos años necesitamos la curva por TPS, con su intervalo de confianza y tabla de riesgo.</p>
 <p>El borrador en inglés solicita los recuentos necesarios para comprobar el supuesto y separar los eventos y censuras del mes 24. Se descarga en tu equipo. No se envía a terceros.</p>
 <button class="btn" id="lrequest">${icon("download")} Solicitud de datos agregados</button>
 <div class="refs">${link(trialURL, "Figuras 1 y 2A y tabla A2")} ${link(protocol, "Protocolo · tabla 8")} ${link(note, "Cálculo reproducible")} <a href="#neg/dor">Volver a Resultados</a></div></article></section>`
  );
}

function show(arm: 0 | 1, limit: Allowance) {
  const { at24, total, neg, ranges } = analyzeBounds(arm, limit);
  const simple = analyzeBounds(arm, null).neg;
  return `<section class="limitcards">
 <article class="panel pathcard"><div class="kicker">Publicado · tabla A2</div><strong>${neg.long} de ${neg.responded}</strong><h2>Con al menos 48 meses</h2>
 <p>Estas respuestas confirmadas superaron los 24 meses. Podría haber otras que duraron menos de cuatro años.</p></article>
 <article class="panel pathcard"><div class="kicker">Cálculo · ${scenario(limit)}</div><strong id="lrisk">${neg.low}–${neg.high}</strong><h2>En riesgo al mes 24</h2><p>Personas que seguían en observación justo antes del plazo. Pueden incluir eventos o censuras exactamente al mes 24.</p></article>
 <article class="panel pathcard verdictbox"><div class="kicker">Límites del recuento observado</div><strong id="lstrict">${neg.long}–${neg.high}</strong><h2>Con más de 24 meses documentados</h2>
 <p>${limit === null ? "Solo se aplican los recuentos de duración." : "El máximo depende del supuesto elegido."} Sin usar la SLP, los límites son ${simple.long}–${simple.high}. No son probabilidades ni intervalos de confianza.</p></article>
 </section>
 <section class="panel pathcard"><h2>Cómo se reparte el seguimiento</h2>
 <p>En el brazo elegido, ${at24} de ${total.responded} respondedores estaban en riesgo a 24 meses desde la primera respuesta. La SLP se mide desde la asignación al azar y tenía ${total.capacity} personas en riesgo a 24 meses.</p>
 <div class="limittable">${ranges.map((r) => `<div><b>${esc(r.name)}</b><span>${r.responded} respuestas · ${r.long} de ≥ 48 meses</span><span>En riesgo para SLP · ${r.capacity}</span><strong>${r.low}–${r.high} en riesgo para duración</strong></div>`).join("")}</div>
 <p>${limit === 0 ? `Fuera del grupo negativo hay ${total.capacity - neg.capacity} personas en riesgo para SLP. De las ${at24} en riesgo para duración, como mínimo ${Math.max(0, at24 - (total.capacity - neg.capacity))} tendrían que pertenecer al grupo negativo por esa restricción. También se respeta el mínimo documentado de ${neg.long}.` : limit === null ? `Se reservan las ${total.long - neg.long} respuestas de al menos cuatro años de los demás grupos antes de calcular el máximo para el grupo negativo.` : `Se permiten hasta ${limit} excepciones en todo el brazo, por ejemplo por diferencias de censura. No se sabe cuántas hubo.`} Los extremos de cada fila se calculan por separado y no se suman.</p>
 <p>Se enumeran distribuciones enteras compatibles. Los datos publicados no indican cuál ocurrió ni permiten considerar todos los resultados igual de probables.</p>
 </section>`;
}

export function exportBounds() {
  const rows = [
    [
      "KEYNOTE-407 · 23 feb 2022",
      "Supuesto",
      "TPS",
      "Respondedores",
      "DOR ≥48 meses",
      "SLP en riesgo 24",
      "DOR riesgo 24 mínimo",
      "DOR riesgo 24 máximo",
      "DOR observada >24 límite inferior",
      "DOR observada >24 límite superior",
      "Alcance",
    ],
  ];
  for (const arm of [0, 1] as const)
    for (const limit of allowances)
      for (const r of analyzeBounds(arm, limit).ranges) {
        rows.push(
          [
            treatments[arm],
            scenario(limit),
            r.name,
            r.responded,
            r.long,
            r.capacity,
            r.low,
            r.high,
            r.long,
            r.high,
            "Recuentos compatibles con tablas A2 y figuras 1 y 2A según supuesto. No estimación KM ni IC. DOI 10.1200/JCO.22.01990",
          ].map(String),
        );
      }
  return toCsv(rows);
}
export const requestText = `KEYNOTE-407 (NCT02775435) | Aggregate feasibility request
Reference cutoff 23 February 2022, Novello et al., DOI 10.1200/JCO.22.01990

Research question
How many confirmed responders with baseline PD-L1 TPS below 1% had documented response duration strictly exceeding 24 months on first-line pembrolizumab, carboplatin and paclitaxel or nab-paclitaxel? What was the Kaplan-Meier estimate at 24 months?

Please first reconcile the published experimental-arm subgroup of 95 participants, 64 responders and six documented response durations of at least 48 months. Report the trial subgroup separately from a restricted cohort of pure squamous histology and stage IV at initial diagnosis. Distinguish metastatic recurrence, unknown stage and missing TPS. Please show the sequential counts at each restriction and confirm actual regimen exposure.

Requested summaries, separately by arm and cohort, subject to disclosure controls
1. Counts of BICR RECIST 1.1 confirmed CR and PR with duration available or missing. Use first evidence of subsequently confirmed response as time zero.
2. Cross-tabulate duration and PFS risk-set membership immediately before month 24 using their respective origins. Confirm whether anyone at risk for duration was no longer at risk for PFS. Specify censoring rules, date conventions, subsequent therapy and missed assessments.
3. Report progression or death and censoring separately before, exactly at and after 24 months. Use unrounded times. Include risk counts at 12, 24, 36 and 48 months, Kaplan-Meier estimates and pointwise 95% confidence intervals.
4. If feasible, report the number with linkable pretreatment tumor tissue, H&E slides and tissue TMB by assay, units and timing. Please suppress small cells as required.

Molecular addendum (exploratory, conditional on availability)
Among the confirmed responders above, please cross-tabulate the availability of pretreatment whole-exome data and quality-controlled RNA by documented response duration over 24 months, event at or before 24 months, censoring at or before 24 months, and missing duration. Please identify the number of participants shared with the published KEYNOTE-407 tTMB analysis. If disclosure rules permit, provide group sizes, medians and interquartile ranges for clonal neoantigen counts, total and clonal mutation counts, and cytotoxic, IFN-gamma and T-cell-inflamed expression scores where already computed. Describe assays, units, clonality criteria, signature definitions and missingness. Indicate whether an approved analysis in a secure environment could account for censoring and test these measures in the same participants. Please do not pool histologies, treatment arms or PD-L1 strata.

No patient identifiers, images or individual records are requested. This is an exploratory feasibility inquiry. No causal comparison between responder subsets or individual prediction is intended.`;
export function bindLandmark() {
  const arm = document.querySelector<HTMLSelectElement>("#larm"),
    option = document.querySelector<HTMLSelectElement>("#lassume"),
    out = document.getElementById("lresults");
  if (!arm || !option || !out) return;
  function update() {
    if (!arm || !option || !out) return;
    const limit = allowances[option.selectedIndex];
    if (limit !== undefined) out.innerHTML = show(arm.value === "1" ? 1 : 0, limit);
  }
  arm.onchange = option.onchange = update;
  const csv = document.getElementById("lout"),
    request = document.getElementById("lrequest");
  if (csv) csv.onclick = () => download("ATLAS-407-limites.csv", exportBounds(), "text/csv");
  if (request) request.onclick = () => download("ATLAS-407-request.txt", requestText, "text/plain");
  update();
}
