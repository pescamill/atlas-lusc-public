import report from "../molecular/summary.json" with { type: "json" };
import {
  analyzePanel,
  parsePanel,
  markers,
  groups,
  endpoints,
  molecularHeader,
  type Analysis,
  type Contrast,
} from "./markers.ts";
import { esc, icon, title, download, link } from "./view.ts";

const publicData = report as Analysis;
const method = "https://github.com/pescamill/atlas-lusc-public/blob/main/MOLECULAR.md";
const steps = ["Origen", "LUSC", "IV inicial", "TPS medido", "TPS < 1 %", "1.ª línea", "Esquema 407"];
const fmt = (v: number, digits = 2) => v.toFixed(digits).replace(".", ",");
const descriptions = {
  bor: "A · Respuesta completa o parcial confirmada. B · Enfermedad estable o progresiva. Se excluyen respuestas ausentes o no evaluables.",
  pfs: "A · Supervivencia libre de progresión superior a 730 días desde el inicio del tratamiento. B · Evento hasta el día 730. Se incluyen también quienes no respondieron.",
  responders:
    "Solo respuestas completas o parciales confirmadas. A · Supervivencia libre de progresión superior a 730 días desde el inicio del tratamiento. B · Evento hasta ese día.",
  dor: "Solo respuestas completas o parciales confirmadas. A · Duración superior a 24 meses desde la primera evidencia de respuesta. B · Progresión o muerte hasta el mes 24 inclusive.",
};

function funnel(data: Analysis) {
  return `<div class="mfunnel">${steps.map((s, i) => `<div><b>${data.funnel[i]}</b>${esc(s)}</div>`).join("")}</div>`;
}
function axis(d: number, lo: number, hi: number) {
  return `<div class="maxis" aria-hidden="true"><i style="left:${(lo + 1) * 50}%;width:${(hi - lo) * 50}%"></i><b style="left:${(d + 1) * 50}%"></b></div>`;
}
function results(c: Contrast) {
  const any = c.tests.some((t) => t.result);
  return `<p>${descriptions[c.endpoint]} ${c.endpoint === "responders" || c.endpoint === "pfs" ? "La SLP y la duración de respuesta empiezan en fechas distintas." : ""}</p>
 <div class="mflow">${[
   ["Selección", c.total],
   ["Elegibles", c.eligible],
   ["Sin dato útil", c.unknown],
   ["Censura temprana", c.censored],
   ["Clasificables", c.classified],
 ]
   .map(([key, n]) => `<span>${key} <b>${n}</b></span>`)
   .join("")}</div>
 ${any ? `<p>El punto muestra el delta de Cliff y la línea, su intervalo bootstrap del 95 %. A la derecha de cero predominan valores mayores en A. La escala va de −1 a +1.</p>` : `<p class="mwarn"><strong>Comparación insuficiente.</strong> Se requieren cinco personas con medición y desenlace en cada grupo. ${c.total === 0 ? "No se identificaron casos con todos los criterios." : ""}</p>`}
 ${c.tests.map(({ marker, measured, paired, result: r }, i) => `<div class="mrow"><div><small>${i < 3 ? "ADN · recuento" : "ARN · puntuación"}</small><h3>${markers[marker]}</h3></div>${r ? `<div>Medianas A / B<strong>${fmt(r.a)} / ${fmt(r.b)}</strong>n = ${r.m} / ${r.n}</div><div>${axis(r.delta, r.low, r.high)}<b>δ ${fmt(r.delta)}</b> [${fmt(r.low)}, ${fmt(r.high)}]</div><div>p ${fmt(r.p, 4)}<strong>q ${fmt(r.q, 4)}</strong></div>` : `<div class="mblocked">${measured} con medición · ${paired} con desenlace clasificable y medición</div>`}</div>`).join("")}`;
}

function save(data: Analysis, local: boolean) {
  // Only controlled strings and calculated numbers. Keep signed results numeric.
  const origin = local ? "CSV local" : "SU2C-MARK";
  const rows: (string | number)[][] = [
    [
      "fuente_v1",
      "poblacion",
      "desenlace",
      "definicion",
      "seleccion",
      "elegibles",
      "sin_dato",
      "censura_temprana",
      "clasificables",
      "marcador",
      "medidos",
      "vinculados",
      "n_A",
      "n_B",
      "mediana_A",
      "mediana_B",
      "estadistico",
      "valor",
      "ic95_inf",
      "ic95_sup",
      "p_perm",
      "q_BH",
      "pruebas_BH",
      "eventos",
      "pares_comparables",
      ...steps,
    ],
  ];
  for (const c of data.contrasts)
    for (const t of c.tests) {
      const r = t.result;
      rows.push([
        origin,
        groups[c.group],
        endpoints[c.endpoint],
        descriptions[c.endpoint],
        c.total,
        c.eligible,
        c.unknown,
        c.censored,
        c.classified,
        t.marker,
        t.measured,
        t.paired,
        r?.m ?? "",
        r?.n ?? "",
        r?.a ?? "",
        r?.b ?? "",
        r ? "delta_Cliff" : "insuficiente",
        r?.delta ?? "",
        r?.low ?? "",
        r?.high ?? "",
        r?.p ?? "",
        r?.q ?? "",
        data.comparisons,
        "",
        "",
        ...data.funnel,
      ]);
    }
  if (!local)
    for (const f of report.follow)
      rows.push([
        origin,
        groups.lusc,
        "SLP continua en respondedores",
        "Mayor valor con SLP más larga desde inicio de tratamiento",
        77,
        31,
        "",
        "",
        "",
        f.marker,
        "",
        f.n,
        "",
        "",
        "",
        "",
        "concordancia",
        f.c,
        f.low,
        f.high,
        "",
        "",
        "",
        f.events,
        f.pairs,
        ...data.funnel,
      ]);
  download(
    local ? "ATLAS-molecular-cohorte.csv" : "ATLAS-molecular-SU2C.csv",
    "\uFEFF" +
      rows
        .map((row) =>
          row.map((x) => (typeof x === "number" ? String(x) : `"${x.replaceAll('"', '""')}"`)).join(","),
        )
        .join("\r\n"),
    "text/csv",
  );
}

export function molecularView() {
  return (
    title(
      "Descubrimiento molecular · v1.0",
      "¿Qué distingue a quienes responden?",
      "Seis medidas de ADN y ARN en SU2C-MARK. Compara respuesta inicial y seguimiento por separado.",
      `<a class="btn primary" href="#conjunto">Análisis conjunto ${icon("right")}</a><a class="btn" href="#investigar">${icon("back")} Viabilidad</a>`,
    ) +
    `<div id="molecular">
 <section class="panel pathcard verdictbox"><div class="kicker">Pregunta principal · Duración superior a 24 meses</div>
 <h2>Falta el vínculo entre moléculas y respuesta excepcional</h2>
 <p>Hay 10 casos escamosos (LUSC) con PD-L1 negativo. Tres tenían estadio IV al diagnóstico. Ninguno de esos tres tiene documentada la combinación de pembrolizumab, carboplatino y paclitaxel o nab-paclitaxel en primera línea. Tampoco se publicó la duración individual de respuesta.</p>
 <a class="btn" href="#duracion">Ver solicitud para KEYNOTE-407 ${icon("right")}</a>
 ${funnel(publicData)}</section>
 <section class="panel pathcard"><div class="kicker">Hallazgo exploratorio · Otras poblaciones</div>
 <h2>La asociación con neoantígenos persiste al excluir LUSC</h2>
 <p>En cáncer de pulmón de células no pequeñas (CPNM) con TPS inferior al 1 %, la mediana de neoantígenos clonales fue 137 en 10 respondedores y 34 en 39 personas sin respuesta objetiva. Al retirar los casos escamosos, las medianas fueron 149 y 28. Las dos comparaciones comparten participantes. La asociación no demuestra una respuesta prolongada ni permite predecir un caso individual.</p>
 <div class="actions"><button class="btn" data-pop="nsclc">Ver CPNM negativo</button><button class="btn" data-pop="rest">Excluir LUSC</button><button class="btn" data-pop="negative">Solo LUSC negativo</button></div></section>
 <section class="panel pathcard"><div class="kicker">SU2C-MARK · Análisis secundario</div>
 <h2 id="mheading" tabindex="-1">Comparar los marcadores</h2>
 <div class="limitfilters"><label>Población<select id="mpop">${(["lusc", "stageIV", "negative", "negativeIV", "nsclc", "rest", "adeno"] as const).map((g) => `<option value="${g}">${esc(groups[g])}</option>`).join("")}</select></label>
 <label>Desenlace<select id="mend">${(["bor", "responders", "pfs"] as const).map((e) => `<option value="${e}">${endpoints[e]}</option>`).join("")}</select></label>
 <button class="btn" id="mout">${icon("download")} Todos los análisis</button></div>
 <p>Se admiten distintas líneas y tratamientos. Solo las selecciones con TPS &lt; 1 % exigen PD-L1 negativo. SLP significa supervivencia libre de progresión.</p>
 <div id="mresults" aria-live="polite"></div>
 <p>q ajusta las ${report.comparisons} comparaciones estimables por Benjamini–Hochberg. El ajuste incluye los análisis adicionales sin LUSC y de adenocarcinoma. Las comparaciones comparten participantes y marcadores correlacionados.</p></section>
 <section class="panel pathcard"><div class="kicker">Seguimiento · Todo LUSC, cualquier TPS</div><h2>¿Una medición mayor acompañó a una SLP más larga?</h2>
 <p>De 31 respondedores, 21 tenían exoma y seguimiento, con 13 eventos. Comparamos el orden de los tiempos en 122 pares evaluables. Los tres intervalos incluyen 0,50, el valor sin preferencia de orden. Este análisis descriptivo incluye censuras y mide el tiempo desde el inicio del tratamiento.</p>
 ${report.follow.map((f) => `<div class="mc"><b>${markers[f.marker as keyof typeof markers]}</b>${axis(2 * f.c - 1, 2 * f.low - 1, 2 * f.high - 1)}<span>Concordancia ${fmt(f.c)} · IC 95 % [${fmt(f.low)}, ${fmt(f.high)}]</span></div>`).join("")}</section>
 <section class="panel pathcard"><div class="kicker">Pregunta principal · CSV autorizado</div><h2>Analizar la duración en otra cohorte</h2>
 <p>Usa una fila por persona, sin identificadores reales. Hasta 2 000 filas y 2 MB. El cálculo se hace en esta pestaña y se descarta al salir de la sección. Solo se incluyen casos del esquema 407 con LUSC, estadio IV inicial, TPS basal &lt; 1 %, primera línea y respuesta confirmada. Solo se comparan mediciones basales. Revisa los recuentos pequeños antes de compartir un archivo.</p>
 <details><summary>Cómo completar la plantilla</summary>
 <p>CSV UTF-8, comas y punto decimal. Usa un número único en row_id. Para el grupo de interés usa histology LUSC, stage IV, tps_pct en porcentaje de 0 a 100, line 1, regimen 407 y response CR o PR. Indica la duración desde la primera respuesta luego confirmada en dor_months y dor_event 1 para progresión o muerte, 0 para censura. Deja ambos vacíos si faltan.</p>
 <p>baseline 1 si todas las mediciones son previas al tratamiento. tmb_available 1 si hay TMB. tmb, clonal y neo son recuentos enteros. cyto, ifng e inflamed son puntuaciones comparables de expresión dentro de la cohorte. Deja vacías las mediciones ausentes. ${link(method, "Diccionario completo")}</p></details>
 <div class="actions"><button class="btn" id="mtemplate">${icon("download")} Plantilla CSV</button><button class="btn primary" id="mopen">${icon("upload")} Abrir CSV</button><input type="file" hidden id="mfile" accept=".csv" aria-label="CSV molecular"><button class="btn" hidden id="mclear">Borrar análisis</button></div>
 <div aria-live="polite" id="mlocal"></div></section>
 <details class="panel pathcard"><summary>Métodos, fuentes y limitaciones</summary>
 <p>Se enlazaron las tablas S1, S5, S18 y S20 por muestra tumoral. Se utilizaron los recuentos de S5 tal como se publicaron, sin convertir a mutaciones por megabase. Se excluyeron 16 muestras de ARN marcadas por el control de calidad. La fecha basal del ADN no está verificada de forma independiente.</p>
 <p>El delta compara todos los pares entre A y B y resta la fracción con menor valor de la fracción con mayor valor en A. Se hicieron 9 999 permutaciones bilaterales y 2 000 remuestreos por grupo. Los intervalos de concordancia usan 5 000 remuestreos de personas. La selección por respuesta, los datos ausentes y las diferencias de tratamiento pueden sesgar los resultados.</p>
 <p>En el análisis de KEYNOTE-407, la TMB continua no se asoció significativamente con supervivencia global ni libre de progresión. Se necesitarían mediciones basales y duración de respuesta vinculadas en el subgrupo exacto para evaluar la hipótesis.</p>
 <div class="actions">${link("https://doi.org/10.1038/s41588-023-01355-5", "Ravi y cols. · CC BY 4.0")} ${link("https://pmc.ncbi.nlm.nih.gov/articles/PMC9923193/", "KEYNOTE-407")} ${link(method, "Método y reproducción")}</div></details>
 </div>`
  );
}

export function bindMolecular() {
  const element = (id: string) => document.getElementById(id) as HTMLElement;
  const pop = element("mpop") as HTMLSelectElement,
    end = element("mend") as HTMLSelectElement;
  function refresh() {
    const c = publicData.contrasts.find((v) => v.group === pop.value && v.endpoint === end.value);
    if (c) element("mresults").innerHTML = results(c);
  }
  pop.onchange = end.onchange = refresh;
  refresh();
  for (const b of document.querySelectorAll<HTMLButtonElement>("#molecular [data-pop]")) {
    b.onclick = () => {
      pop.value = b.dataset.pop ?? "lusc";
      end.value = "bor";
      refresh();
      element("mheading").focus();
      element("mheading").scrollIntoView({ block: "start" });
    };
  }
  element("mout").onclick = () => save(publicData, false);
  element("mtemplate").onclick = () =>
    download("ATLAS-plantilla-molecular.csv", `${molecularHeader}\r\n`, "text/csv");
  const input = element("mfile") as HTMLInputElement,
    output = element("mlocal"),
    clear = element("mclear");
  element("mopen").onclick = () => input.click();
  let sequence = 0;
  clear.onclick = () => {
    sequence++;
    output.replaceChildren();
    input.value = "";
    clear.hidden = true;
  };
  input.onchange = async () => {
    const file = input.files?.[0];
    if (!file) return;
    input.value = "";
    const current = ++sequence;
    clear.hidden = false;
    output.textContent = "Revisando datos…";
    try {
      if (!file.name.toLowerCase().endsWith(".csv") || file.size > 2_000_000)
        throw Error("Elige un CSV de hasta 2 MB.");
      const raw = await file.text();
      if (!input.isConnected || current !== sequence) return;
      const data = analyzePanel(parsePanel(raw), true);
      const c = data.contrasts[0];
      if (!c) throw Error("Falta el análisis.");
      output.innerHTML = `<p><b>Cohorte importada · ${data.comparisons} comparaciones estimables · Ajuste BH propio</b></p>${funnel(data)}${results(c)}<button id="mexport" class="btn">Exportar agregados</button>`;
      element("mexport").onclick = () => save(data, true);
    } catch (e) {
      if (current === sequence)
        output.textContent = e instanceof Error ? e.message : "Revisa el archivo.";
    }
  };
}
