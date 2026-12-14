import { icon, link, esc, title, table } from "./view.ts";
import { trialURL, trialDOI } from "./trial.ts";
import { supplement } from "./cohort.ts";
import type { Entry } from "./notebook.ts";

export function library(digest: string) {
  return (
    title(
      "Procedencia y método",
      "Fuentes",
      "Qué permite responder cada fuente y dónde termina la evidencia.",
    ) +
    `<div class="library">
 <section class="panel"><div class="kicker">Ensayo aleatorizado</div><h2>KEYNOTE-407</h2>
 <p>Novello y cols. · Journal of Clinical Oncology, 2023. Análisis a cinco años, con corte del 23 de febrero de 2022.</p>
 <p>La tabla A2 contiene respuesta objetiva y duración por PD-L1. La figura 2A aporta duración a 24 meses en el conjunto de respondedores. La figura 1 muestra supervivencia desde la asignación. Transcripción manual de los valores publicados.</p>
 <div class="refs">${link(`${trialURL}#tblA2`, "Tabla A2")}${link(`${trialURL}#fig1`, "Figura 1")}${link(`${trialURL}#fig2`, "Figura 2")}${link(trialDOI, "Artículo")}${link("https://clinicaltrials.gov/study/NCT02775435", "Registro")}</div>
 <details><summary>Qué significan los resultados ${icon("down")}</summary>
 <p>El TPS indica el porcentaje de células tumorales viables con tinción de membrana para PD-L1. Para las categorías se usó el TPS del ensayo. El estadio IV al ingreso puede incluir recaídas metastásicas. La tabla 1 registra 545 casos escamosos, 13 adenoescamosos y 1 de otra histología. La tabla A2 no permite cruzar estos diagnósticos con TPS.</p>
 <p>La respuesta objetiva suma respuestas completas y parciales confirmadas según RECIST 1.1, con revisión central independiente. La duración empieza en la primera evidencia de esa respuesta y termina con progresión o muerte. El porcentaje a un plazo se estima con el seguimiento disponible, no dividiendo el número aún observado entre todos los respondedores.</p>
 <p>Los resultados por PD-L1 son exploratorios. Después de seleccionar a quienes respondieron, la comparación entre tratamientos pierde la protección de la asignación aleatoria.</p>
 ${link("https://pmc.ncbi.nlm.nih.gov/articles/PMC12113349/", "Comparación entre respondedores")}</details>
 </section>
 <section class="panel"><div class="kicker">Cohorte observacional</div><h2>SU2C-MARK</h2>
 <p>Ravi y cols. · Nature Genetics, 2023. Datos clínicos de 393 participantes con cáncer pulmonar de células no pequeñas avanzado. ATLAS extrae 77 casos escamosos.</p>
 <p>S1 aporta respuesta y tiempo libre de progresión, pero falta el inicio de respuesta. S5 permite comprobar qué muestras tienen carga mutacional tumoral (TMB). El cruce se hace por muestra tumoral y se descartan los identificadores.</p>
 <div class="refs">${link("https://doi.org/10.1038/s41588-023-01355-5", "Artículo")}${link(supplement, "Suplemento")}${link("https://creativecommons.org/licenses/by/4.0/", "CC BY 4.0")}</div>
 <details><summary>Transformaciones y comprobaciones ${icon("down")}</summary>
 <p>La web contiene recuentos y estimaciones a plazos fijos. Se omiten los desenlaces de selecciones con menos de diez personas. Salvo los pasos de la pregunta inicial, los recuentos positivos inferiores a diez se agrupan. Initial_Stage se agrupa en IV, I a III o desconocido. PDL1_TPS se multiplica por 100. Un valor vacío se conserva como desconocido. Agent_PD1 es la descripción disponible del esquema. El filtro 407 requiere los tres componentes registrados.</p>
 <p>Harmonized_PFS_Days y Harmonized_PFS_Event se analizan en días tal como se publicaron. No se ha inferido otra fecha de origen. El campo TMB se utiliza como disponibilidad, sin convertir recuentos en mutaciones por megabase.</p>
 <p class="hash">SHA-256 del suplemento · ${esc(digest)}</p></details>
 </section>
 <section class="panel wide"><div class="kicker">Pregunta de investigación</div><h2>¿Qué distingue a quienes mantienen la respuesta más de 24 meses?</h2>
 <p>Faltan datos que permitan vincular una medición molecular previa al tratamiento con la duración individual en la población objetivo. Un análisis de KEYNOTE-189 y KEYNOTE-407 no encontró asociación entre carga mutacional continua y supervivencia global o libre de progresión. La relación con la duración en este subgrupo sigue abierta.</p>
 <p>El siguiente paso es comprobar cuántas personas con respuesta confirmada tienen seguimiento suficiente y mediciones comparables. La primera meta es obtener estimaciones agregadas con sus intervalos de confianza.</p>
 <div class="refs">${link("https://pubmed.ncbi.nlm.nih.gov/36793385/", "Estudio de biomarcadores")}${link("https://github.com/pescamill/atlas-lusc-public/blob/main/PROYECTO.md", "Proyecto y método")}</div>
 </section>
 <details class="panel wide detail"><summary>Método estadístico y límites ${icon("down")}</summary><div>
 <p>La cohorte y el ensayo se analizan por separado. Los cálculos de la cohorte usan Kaplan–Meier, multiplicando la fracción sin evento en cada tiempo. En empates se cuentan primero los eventos. Las censuras reducen el grupo en riesgo para el siguiente tiempo. Si se agota el seguimiento antes del plazo y la curva sigue por encima de cero, no se extrapola.</p>
 <p>Los intervalos de confianza (IC) son puntuales al 95 %, con la varianza de Greenwood y transformación log-log. Se omiten en los extremos 0 y 1. La estimación presupone censura independiente del desenlace. Las pérdidas de seguimiento, la selección de casos completos y los grupos pequeños pueden sesgar los resultados.</p>
 <p>El ensayo usa sus propios cálculos publicados. Los archivos CSV se procesan en tu navegador por separado con el formato documentado al importar. Todo el contenido está pensado para investigación descriptiva, sin recomendaciones clínicas ni pronósticos personales.</p>${link("https://lifelines.readthedocs.io/en/stable/fitters/univariate/KaplanMeierFitter.html", "Referencia estadística")}</div></details>
 </div>`
  );
}
export function notebook(entries: Entry[], persistent: boolean, digests: string[]) {
  const tools = entries.length
    ? `<button data-act="export" class="btn primary">${icon("download")} Exportar cuaderno</button>`
    : "";
  const head = title(
    "Notas de investigación",
    "Cuaderno",
    persistent
      ? "Guardado en este navegador, sin sincronización. Evita incluir datos personales en tus notas."
      : "Almacenamiento restringido. Exporta los análisis antes de cerrar esta pestaña.",
    tools,
  );
  if (!entries.length)
    return `${head}<section class="panel zero">${icon("book")}<h2>Guarda tu primer análisis</h2><p>Selecciona una población en Evidencia o Cohortes. Usa «Guardar análisis» para conservar filtros, cifras, fuentes y notas.</p><button data-act="trial" class="btn primary">Explorar evidencia ${icon("right")}</button></section>`;
  return (
    head +
    entries
      .map(
        (
          r,
          index,
        ) => `<article class="panel note"><div class="between"><span class="kicker">${esc(r.when)}</span><button data-remove="${index}" class="text">Quitar</button></div>
 <h2>${esc(r.title)}</h2><p>${esc(r.context)}</p>
 <label>Nota de investigación<textarea maxlength="5000" data-note="${index}" placeholder="Hipótesis, dudas o próximo análisis…" rows="3">${esc(r.note)}</textarea></label>

 <div class="between"><details><summary>${icon("table")} Ver resultados ${icon("down")}</summary><div>${table(r.columns, r.rows)}
 <ul>${r.limits.map((x) => `<li>${esc(x)}</li>`).join("")}</ul><p class="hash">${esc(r.source)}</p></div></details></div>
 ${r.route.page === "trial" || digests.includes(r.route.digest) ? `<button data-open="${index}" class="text">Abrir análisis ${icon("right")}</button>` : "<p>Para repetir este análisis importa el mismo CSV. La huella debe coincidir.</p>"}
 </article>`,
      )
      .join("")
  );
}
