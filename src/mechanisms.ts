import data from "../spatial/escape.json";
import { csv } from "./contrast.ts";
import { analyzeMechanisms, demoPanel, mechanismHeader } from "./escape.ts";
import { choices, download, icon, link, title } from "./view.ts";
declare const MECHANISM_PLAN: string;
const methods = "https://github.com/pescamill/atlas-lusc-public/blob/main/MECANISMOS.md";
const tabs = {
  rna22: "Comparar las tres",
  dna22: "Presentación",
  space22: "Barrera estromal",
  lab22: "Validación directa",
};
const names = ["Menor expresión de MHC-I", "Señal de TGF-β", "Firma de exclusión"];
const pairs = ["MHC-I bajo − TGF-β", "MHC-I bajo − exclusión", "TGF-β − exclusión"];
const ids = ["low_mhc_i", "tgf_beta", "exclusion"];
const gapIds = ["mhc_minus_tgf", "mhc_minus_exclusion", "tgf_minus_exclusion"];
const regions = ["Alteración y exclusión", "Solo alteración", "Solo exclusión", "Ninguna de las dos"];
const stages = [
  "Exoma y respuesta",
  "≥ 57 neoantígenos clonales",
  "Histología escamosa",
  "TPS medido < 1 %",
  "Estadio IV inicial",
  "Primera línea 407",
];
const f = (x: number, d = 2) => x.toFixed(d).replace(".", ",");
type Interval = { delta: number; low: number; high: number };
function forest(name: string, r: Interval, note: string, scale = 1) {
  const pos = (v: number) => 50 * (1 + v / scale);
  return `<div class="mc"><h3>${name}</h3><div><div class="maxis" aria-hidden="true"><i style="left:${pos(r.low)}%;width:${pos(r.high) - pos(r.low)}%"></i><b style="left:${pos(r.delta)}%"></b></div><b>${scale === 1 ? "δ" : "Δδ"} ${f(r.delta)}</b> · IC 95 % [${f(r.low)}, ${f(r.high)}]</div><div>${note}</div></div>`;
}
const stats = (r: { p: number; q: number }) => `p ${f(r.p, 3)} · q ${f(r.q, 3)}`;
function rna(mode: string) {
  if (mode === "difference")
    return `<p>Restamos el delta de carga menor al de carga alta. Un valor positivo indica una asociación más fuerte con progresión en el estrato alto. Los tres intervalos cruzan cero.</p>${data.su.difference.map((r, i) => forest(String(names[i]), r, "Alta menos menor · escala de −2 a 2", 2)).join("")}`;
  const high = mode === "high",
    g = data.su.paired[high ? 0 : 1];
  if (!g) return "";
  return `<p><b>${g.pd} con progresión y ${g.n - g.pd} con respuesta o estabilidad.</b> ${high ? "TGF-β muestra la mayor diferencia observada. Los tres intervalos incluyen cero." : "La señal más marcada es MHC-I bajo. Al ajustar las seis pruebas, q supera 0,05."}</p>
 ${g.effects.map((r, i) => forest(String(names[i]), r, stats(r))).join("")}
 <p>δ de Cliff va de −1 a 1. A la derecha del cero, la señal tiende a ser mayor en quienes progresaron. Las barras muestran el intervalo de confianza del 95 %. Ajustamos por seis comparaciones.</p>
 ${
   high
     ? `<div class="spnote"><b>Los 7 casos de progresión analizados proceden de otras histologías.</b> Entre los 34 casos escamosos de carga alta, hubo ${data.su.selection.pdWithRNA} progresiones en ${data.su.selection.withRNA} con ARN evaluable y ${data.su.selection.pdWithoutRNA} en ${data.su.selection.withoutRNA} sin él. No podemos estimar la asociación en LUSC.</div>
 <details><summary>¿Influye la composición de los grupos?</summary>${Object.entries(data.su.checks)
   .map(
     ([key, c]) =>
       `<p><b>${key === "other_histology" ? "Sin casos escamosos" : "Sin enfermedad estable"}</b> · ${c.pd} con progresión frente a ${c.n - c.pd} sin progresión</p>${c.effects.map((e, i) => forest(String(names[i]), e, "Análisis de sensibilidad")).join("")}`,
   )
   .join("")}</details>`
     : ""
 }
 <details><summary>¿Se distinguen las señales entre sí?</summary><p>Comparamos los deltas de dos marcadores en las mismas personas. La escala va de −2 a 2. Ningún intervalo descarta un empate. La correlación de rangos (ρ) mide cuánto varían juntos los marcadores.</p>${g.gaps.map((r, i) => forest(String(pairs[i]), r, `ρ ${f(r.rho)}`, 2)).join("")}</details>
 <details><summary>¿Qué cambia al retirar personas o genes?</summary>
 ${g.effects.map((r, i) => `<p><b>${names[i]}</b> · δ de ${f(r.omitMin)} a ${f(r.omitMax)} al retirar una persona cada vez. δ ${f(r.residual)} al descontar la relación lineal de sus rangos con las otras dos señales.</p>`).join("")}
 <p>Al quitar TAP1, compartido con MHC-I, el delta de exclusión es ${f(g.withoutTAP1)}. Al sustituir TGF-β por la firma de transición epitelio-mesénquima es ${f(g.emt)}. Son análisis de sensibilidad exploratorios.</p></details>`;
}
function dna(mode: string) {
  const g = data.su.genomic.find((x) => x.label === mode);
  if (!g) return "";
  return `<p>${g.n} personas con exoma y respuesta · progresión como mejor respuesta</p><div class="spsplit">${g.markers.map((m, i) => `<div class="spplot"><h3>${i ? "Alteración de B2M" : "Pérdida alélica de HLA"}</h3>${m ? `<strong>${m.pdPositive}/${m.positive} frente a ${m.pdNegative}/${m.negative}</strong><p>Con alteración frente a sin ella</p>${stats(m)}` : "<p>Menos de cinco en al menos un grupo. Sin contraste.</p>"}</div>`).join("")}</div>`;
}
function tissue() {
  const u = data.uq;
  return `<div class="kicker">UQ · 30 personas con cáncer pulmonar no microcítico</div><h2>¿Se interpone el estroma entre CD8 y tumor?</h2>
 <p>Para cada uno de 10 847 linfocitos CD8 trazamos un círculo cuyo diámetro une su centro con el de la célula tumoral más cercana. Buscamos algún centro estromal dentro del círculo. Luego calculamos qué esperaríamos al redistribuir las etiquetas entre las demás células de la muestra.</p>
 <div class="spcards">${u.all.medians.map((v, i) => `<div class="spplot">${["Observado", "Esperado por azar", "Exceso individual"][i]}<strong>${f(v, 1)} ${i === 2 ? "puntos" : "%"}</strong></div>`).join("")}</div>
 <p>Son tres medianas. Primero restamos observado menos esperado en cada persona. El exceso mediano fue de ${f(u.nonresponse.medians[2] ?? 0, 1)} puntos en 19 sin respuesta y ${f(u.response.medians[2] ?? 0, 1)} en 11 con respuesta.</p>
 ${forest("Exceso de interposición", u.effect, `Sin respuesta frente a respuesta · p ${f(u.effect.p, 3)}`)}
 <p>El resultado no respalda una mayor interposición en quienes no respondieron. Al exigir 20 CD8 o más por muestra, δ fue ${f(u.dense.delta)}. Solo 11 tenían histología escamosa. Faltan TPS y carga clonal vinculados. El tejido resecado precede al tratamiento y la etiqueta estromal no distingue fibroblastos ni mide la migración.</p>
 <div class="spborder"><div class="kicker">BIP · 4 tumores infiltrados y 4 excluidos</div><h2>La ubicación importa al interpretar el colágeno</h2>
 <p>En las regiones infiltradas aumentaron tanto la expresión tumoral de genes de presentación como la expresión estromal de COL1A1 y COL1A2. En otra medición, los autores observaron fibroblastos miofibroblásticos (myCAF) cerca del tumor en el patrón excluido. La abundancia de colágeno por sí sola no identifica esa disposición.</p>
 <details><summary>Revisar la expresión por compartimento</summary><p>logFC publicado · positivo indica mayor expresión en infiltrados. Las regiones de una misma persona no son observaciones independientes.</p>${data.bip.map((g, i) => `<p>${i < 5 ? "Tumor" : "Estroma"} · <b>${g.gene}</b> · ${f(g.logFC)}</p>`).join("")}</details></div>`;
}
type Output = ReturnType<typeof analyzeMechanisms>;
function local(d: Output, demo: boolean) {
  const a = d.counts;
  return `<div class="spborder"><div class="kicker">${demo ? "Ejemplo sintético · Sin valor clínico" : "Cohorte local"} · Umbral ≥ ${a.cutoff}</div>
 <h3>${a.pd} con progresión y ${a.other} con respuesta o estabilidad</h3>
 <p>De ${a.total} personas, ${a.target} cumplen el perfil clínico. Se excluyen en orden ${a.noBaselineNeo} sin carga basal, ${a.lower} con carga menor, ${a.unlinked} sin lesión vinculada, ${a.incomplete} con mediciones incompletas, ${a.desert} con desierto y ${a.unknown} sin desenlace.</p>
 ${Object.values(d.effects)
   .map((r, i) =>
     r
       ? forest(String(["Déficit de HLA-I", "myCAF en la interfaz", "Exclusión de CD8"][i]), r, stats(r))
       : "",
   )
   .join("")}
 <p>${d.effects.excluded ? "Un δ positivo indica una señal mayor con progresión. Las tres pruebas comparten participantes y se ajustan juntas." : "Se necesitan al menos cinco personas en cada grupo para calcular los tres contrastes."}</p>
 <button class="btn" id="xout">${icon("download")} Exportar resumen</button></div>`;
}
function lab() {
  return `<div class="kicker">KEYNOTE-407 · Propuesta sin enviar</div><h2>Contrastar las tres hipótesis en la misma lesión</h2>
 <p>El primer paso es confirmar cuántas personas cuentan con tejido basal vinculado, neoantígenos clonales y respuesta. La figura pública de KEYNOTE-407 solo permite cruzar TPS, carga mutacional total y respuesta objetiva por brazo.</p>
 <div class="actions"><button class="btn" id="xplan">${icon("download")} Propuesta en inglés</button><button class="btn" id="xtemplate">${icon("download")} Plantilla CSV</button></div>
 <div class="spborder"><h3>Analizar una cohorte autorizada</h3><p>Usa una fila por persona sin identificadores. Los datos se procesan en la pestaña. El filtro exige LUSC, estadio IV inicial, TPS &lt; 1 % y primera línea de pembrolizumab, carboplatino y taxano.</p>
 <details><summary>Cómo preparar las mediciones</summary><p>Fija de antemano el umbral de neoantígenos clonales. Registra el porcentaje de células tumorales con HLA-I membranoso y de células estromales de la interfaz clasificadas como myCAF. Confirma que todo proviene de la misma lesión basal. Deja los datos ausentes vacíos.</p><p>El déficit equivale a 100 menos el porcentaje HLA-I positivo. Usamos 2 % de CD8 como corte en cada compartimento. Con CD8 bajo en los nidos y alto en estroma se clasifica como excluido. Con CD8 alto en los nidos se clasifica como infiltrado. Los desiertos quedan aparte.</p>${link(methods, "Diccionario y criterios")}</details>
 <div class="spsplit"><label>Umbral clonal<input type="number" id="xcut" min="1" step="1" placeholder="Recuento mínimo"></label><label>Archivo CSV · hasta 4 MB<input type="file" accept=".csv" id="xfile"></label></div><div class="actions"><button class="btn primary" id="xrun">Analizar CSV</button><button class="btn" id="xdemo">Ejemplo sintético</button><button class="btn" id="xclear">Limpiar</button></div><div aria-live="polite" id="xresult"></div></div>`;
}
export function mechanismsView() {
  return (
    title(
      "Mecanismos de resistencia · v2.2",
      "¿Qué podría impedir la respuesta?",
      "Comparamos tres posibles explicaciones en cáncer pulmonar escamoso metastásico con PD-L1 negativo y alta carga de neoantígenos clonales.",
      `<button class="btn" id="xpublic">${icon("download")} Resultados públicos CSV</button>`,
    ) +
    `<div id="spatial"><div class="spnote"><b>El subgrupo sigue sin una comparación directa.</b> En SU2C-MARK, solo una persona con carga alta, histología escamosa y TPS negativo tenía estadio IV inicial documentado. No contaba con ARN evaluable. Los resultados siguientes proceden de grupos más amplios.</div>
 ${choices("xview", tabs, "rna22", "Mecanismos de resistencia", "spnav")}
 <section class="panel" id="rna22"><div class="kicker">SU2C-MARK · Cáncer pulmonar no microcítico · 66 personas</div>
 <h2>¿Qué señales aumentan con la progresión?</h2>
 <p>Medimos las tres señales de ARN en las mismas personas. MHC-I bajo podría reflejar menor presentación de antígenos, TGF-β podría indicar actividad estromal y la tercera firma se basa en patrones de exclusión de CD8. Ninguna mide directamente la función o la ubicación celular.</p>
 ${choices("xlevel", { high: "Carga alta · ≥ 57", low: "Carga menor · < 57", difference: "Alta menos menor" }, "high", "Neoantígenos clonales", "spchoices")}
 <div id="xdraw" aria-live="polite">${rna("high")}</div>
 <details><summary>Del exoma al perfil objetivo</summary><p>Filtros acumulados. El umbral de 57 es la mediana de esta cohorte.</p>${data.su.coverage.map((c, i) => `<p>${stages[i]} · <b>${c.dna}</b> con exoma · <b>${c.both}</b> también con ARN</p>`).join("")}</details></section>
 <section class="panel" id="dna22" hidden><div class="kicker">SU2C-MARK · ADN tumoral</div><h2>¿Hay más progresión con alteraciones de presentación?</h2>
 <p>La pérdida de un alelo de HLA puede dejar otros activos. La etiqueta de cambio de copias en B2M no establece pérdida funcional.</p>
 ${choices("xdna", { high: "Carga alta", low: "Carga menor", squamous: "Alta · solo LUSC" }, "high", "Selección genómica", "spchoices")}
 <div id="xgenes" aria-live="polite">${dna("high")}</div>
 <p>En el estudio BIP, los autores observaron más CD8 alrededor de células tumorales positivas para HLA-ABC a 15 y 50 µm. No se sabe si la menor expresión precede a la exclusión o resulta de menor estimulación inmune. ${link("https://pmc.ncbi.nlm.nih.gov/articles/PMC13723571/", "Guegan y cols.")}</p>
 <div class="spborder"><div class="kicker">TRACERx · 41 regiones de 20 personas con LUSC resecado</div><h2>La alteración y la exclusión pueden coexistir</h2>
 <p>En 6 de 12 regiones con exclusión también se detectó una alteración de la presentación de clase I. En las otras 6 se conservó la clasificación de vía intacta. La exclusión aquí incluye linfocitos y macrófagos.</p>
 ${data.regions.map((r, i) => `<div class="mc"><h3>${regions[i]}</h3><div>${r.regions} regiones · ${r.people} personas</div><div>${f(r.weighted * 100, 1)} % con igual peso por persona</div></div>`).join("")}
 <p>Una persona puede aportar regiones a varias categorías. Estos tumores tempranos sin tratamiento no permiten estimar resistencia en enfermedad metastásica.</p></div></section>
 <section class="panel" id="space22" hidden>${tissue()}</section><section class="panel" id="lab22" hidden>${lab()}</section>
 <div class="actions"><a href="#investigar">${icon("back")} Investigación</a><a href="#resistencia">KEYNOTE-407</a>${link(methods, "Fuentes y métodos")}</div></div>`
  );
}
function publicResults() {
  const named = (names: string[], rows: unknown[]) =>
    Object.fromEntries(rows.map((v, i) => [names[i], v]));
  const out: Record<string, object> = {
    SU2C: { cutoff: 57 },
    SU2C_filters: named(
      ["wes", "high", "lusc", "negative", "initial_iv", "first_407"],
      data.su.coverage,
    ),
    SU2C_high_LUSC_selection: data.su.selection,
    SU2C_high_minus_low: named(ids, data.su.difference),
    TRACERx: named(["both", "apm_only", "excluded_only", "neither"], data.regions),
    BIP: Object.fromEntries(data.bip.map((r, i) => [`${i < 5 ? "tumor" : "stroma"}_${r.gene}`, r])),
    UQ: {
      effect: data.uq.effect,
      dense: data.uq.dense,
      ...Object.fromEntries(
        Object.entries({
          all: data.uq.all,
          sq: data.uq.sq,
          nonresponse: data.uq.nonresponse,
          response: data.uq.response,
        }).map(([key, r]) => [
          key,
          { n: r.n, ...named(["observed_pct", "expected_pct", "excess_pp"], r.medians) },
        ]),
      ),
    },
    Tempus: named(["all", "negative", "typed", "high_total_tmb"], data.tempus),
  };
  for (const [label, { effects, ...rest }] of Object.entries(data.su.checks))
    out[`SU2C_high_${label}`] = { ...rest, ...named(ids, effects) };
  data.su.paired.forEach(({ effects, gaps, ...rest }, i) => {
    out[`SU2C_RNA_${i ? "low" : "high"}`] = { ...rest, ...named(ids, effects), ...named(gapIds, gaps) };
  });
  for (const g of data.su.genomic)
    out[`SU2C_DNA_${g.label}`] = { n: g.n, ...named(["hla_loh", "b2m_altered"], g.markers) };
  return csv("publico", out);
}
export function bindMechanisms() {
  const el = (id: string) => document.getElementById(id) as HTMLElement;
  function bind(key: string, fn: (value: string) => void) {
    const nodes = document.querySelectorAll<HTMLButtonElement>(`[data-${key}]`);
    for (const node of nodes)
      node.onclick = () => {
        for (const n of nodes) n.setAttribute("aria-pressed", String(n === node));
        fn(node.dataset[key] ?? "");
      };
  }
  bind("xview", (v) => {
    for (const key of Object.keys(tabs)) el(key).hidden = key !== v;
  });
  bind("xlevel", (v) => {
    el("xdraw").innerHTML = rna(v);
  });
  bind("xdna", (v) => {
    el("xgenes").innerHTML = dna(v);
  });
  const save = (name: string, text: string) => download(`ATLAS-2.2-${name}.csv`, text, "text/csv");
  el("xpublic").onclick = () => save("mecanismos", publicResults());
  el("xplan").onclick = () => download("KEYNOTE-407-mechanisms.txt", MECHANISM_PLAN, "text/plain");
  el("xtemplate").onclick = () => save("plantilla", `${mechanismHeader}\n`);
  const file = el("xfile") as HTMLInputElement,
    cut = el("xcut") as HTMLInputElement,
    box = el("xresult");
  let version = 0;
  function clear(reset = false) {
    version++;
    box.replaceChildren();
    if (reset) file.value = cut.value = "";
  }
  function run(text: string, demo = false) {
    const result = analyzeMechanisms(text, demo ? "60" : cut.value);
    box.innerHTML = local(result, demo);
    const name = demo ? "sintetico" : "local";
    el("xout").onclick = () => save(name, csv(name, result));
  }
  file.onchange = cut.oninput = () => clear();
  el("xclear").onclick = () => clear(true);
  el("xdemo").onclick = () => {
    clear(true);
    run(demoPanel, true);
  };
  el("xrun").onclick = async () => {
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
