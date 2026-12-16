import data from "../spatial/immune.json";
import { csv } from "./contrast.ts";
import { analyzeDurable, durableHeader, synthetic } from "./durable.ts";
import { difference, wilson } from "./resistance.ts";
import { choices, download, icon, link, title } from "./view.ts";

const methods = "https://github.com/pescamill/atlas-lusc-public/blob/main/INMUNIDAD.md";
const tabs = {
  tls24: "Estructuras maduras",
  region24: "Vecindad de B y T",
  pfs24: "Seguimiento",
  test24: "Duración en mi cohorte",
};
const signals: Record<string, string> = {
  b: "Linfocitos B",
  t: "Linfocitos T",
  chem: "Quimiocinas",
  cyto: "Actividad citotóxica",
  ifn: "Interferón γ",
  combined: "Índice conjunto",
};
const groups = {
  all: "Todos",
  rich: "Estroma alto",
  lower: "Estroma menor",
  clonal: "Carga clonal alta",
  lusc: "LUSC",
  negative: "LUSC · TPS < 1 %",
};
const f = (x: number, n = 2) => x.toFixed(n).replace(".", ",");
const pct = (x: number) => `${f(100 * x, 1)} %`;
const points = (x: number) => `${f(100 * x, 1)} puntos`;
type Result = { delta: number; low: number; high: number };
const interval = (r: Result) =>
  `<b>${points(r.delta)}</b> · IC 95 % [${f(100 * r.low, 1)}, ${f(100 * r.high, 1)}]`;
function rateBar(label: string, x: number, n: number, alt = false) {
  return `<div class="spbar"><span>${label} · ${x}/${n}</span><div aria-hidden="true"><i style="width:${(100 * x) / n}%;background:var(--${alt ? "second" : "teal"})"></i></div><b>${pct(x / n)}</b></div>`;
}
function rates(g: typeof data.tls.caf, a: string, b: string) {
  const d = difference(g.yesA, g.nA, g.yesB, g.nB);
  return `${rateBar(a, g.yesA, g.nA)}${rateBar(b, g.yesB, g.nB, true)}<p>${d ? interval(d) : ""}</p>`;
}
function tls() {
  const { s5, s8, mature, caf, minHigh, maxHigh } = data.tls;
  const r = wilson(s5.responsesBoth, s5.both);
  return `<div class="kicker">Peyraud y cols. · Biopsias antes de inmunoterapia</div>
 <h2>¿Se observa respuesta cuando hay estructuras linfoides maduras?</h2>
 <p>Los patólogos identificaron estructuras linfoides terciarias maduras (TLS) en 146 de 509 tumores pulmonares no microcíticos avanzados. Dentro de ese grupo, el estudio midió fibroblastos en 77 casos.</p>
 <div class="spsplit"><div class="spplot"><h3>Respuesta objetiva según madurez</h3><p>509 personas · Con o sin TLS maduras</p>${rates(mature, "Con", "Sin")}</div>
 <div class="spplot"><h3>Respuesta con TLS maduras</h3><p>77 personas · Densidad de fibroblastos FAP+ αSMA+</p>${rates(caf, "Alta", "Baja")}</div></div>
 <div class="spnote"><b>${s5.responsesBoth} de ${s5.both} personas con LUSC y PD-L1 negativo respondieron.</b> El intervalo del 95 % va de ${pct(r.p - r.left)} a ${pct(r.p + r.right)}. No sabemos cuánto duró la respuesta ni quién tenía estroma denso.</div>
 <div class="spborder"><h3>¿Cuántas de esas tres respuestas pudieron ocurrir con alta densidad de fibroblastos?</h3><p>La tabla pública permite cualquier cifra de ${minHigh} a ${maxHigh}. Prueba una distribución compatible con los totales publicados.</p>
 <label for="split24">Respuestas del subgrupo asignadas a densidad alta</label><input type="range" id="split24" min="${minHigh}" max="${maxHigh}" step="1" value="${minHigh}">
 <div id="bounds24" aria-live="polite">${bounds(minHigh)}</div></div>
 <details><summary>Cómo se delimitó el subgrupo</summary><p>La tabla S5 incluye ${s5.squamous} tumores escamosos y ${s5.negative} con TPS etiquetado como negativo. Coinciden en ${s5.both}. S8 contiene ${s8.both} casos coincidentes entre ${s8.total} y puede compartir personas con S5. No sumamos las series.</p><p>Las barras muestran respuesta completa o parcial. La segunda comparación usa el subgrupo con TLS maduras. No hay recuento clonal, estadio IV inicial ni duración de respuesta vinculados al perfil exacto. Las diferencias son descriptivas.</p>${link("https://doi.org/10.1016/j.xcrm.2025.101934", "Artículo y tablas S5 y S8")}</details>`;
}
function bounds(n: number) {
  const { s5, caf } = data.tls;
  return `<div class="spplot"><b>Escenario hipotético · ${n} con densidad alta y ${s5.responsesBoth - n} con baja</b><p>Entre el resto de quienes respondieron quedarían ${caf.yesA - n} con densidad alta y ${caf.yesB - s5.responsesBoth + n} con baja. Los totales seguirían siendo ${caf.yesA} y ${caf.yesB}.</p></div>`;
}
type Summary = typeof data.visium.scores.rich_t_1;
function spatial(ring: string, area: string) {
  const scores: Record<string, Summary> = data.visium.scores;
  return `<p>${area === "gap" ? "Restamos en cada persona la correlación con menos estroma de la observada con más estroma. Ninguna diferencia fue concluyente." : "Una correlación positiva indica que donde aumenta la señal B también tiende a aumentar la señal indicada en puntos vecinos."}</p>${[
    "t",
    "chem",
    "cyto",
    "ifn",
  ]
    .map((k) => {
      const s = scores[`${area}_${k}_${ring}`];
      if (!s) return "";
      return `<div class="mc"><h3>${signals[k]}</h3><div><b>${area === "gap" ? "Δρ" : "ρ"} ${f(s.median, 3)}</b> · IC 95 % [${f(s.low, 3)}, ${f(s.high, 3)}]</div><div>${s.positive} de 16 valores positivos<br>q ${f(s.q, 3)}</div></div>`;
    })
    .join("")}`;
}
function cells(k: keyof typeof data.uq.scores) {
  const u = data.uq,
    s = u.scores[k],
    alt = u.matched[k],
    r = u.response[k].effect;
  return `<p>Con ${k} vecinos hay ${u.counts[k]} muestras evaluables. La mediana del delta de CD107a fue <b>${f(s.median, 3)}</b> [${f(s.low, 3)}, ${f(s.high, 3)}] · q ${f(s.q, 3)}. Al limitar el análisis a las ${u.common} muestras evaluables a las tres distancias, la mediana fue ${f(alt.median, 3)}.</p>
 <p>${r ? `Al comparar los deltas individuales de quienes respondieron frente a quienes no, δ fue ${f(r.delta)} [${f(r.low)}, ${f(r.high)}].` : "Hay menos de cinco personas en un grupo de respuesta. Sin comparación clínica."}</p>`;
}
function region() {
  return `<div class="kicker">Visium · 16 biopsias de estadio IV · 119 412 puntos</div>
 <h2>¿Qué señales rodean a los linfocitos B?</h2><p>Comparamos la señal de ARN de células B con cuatro programas en los puntos vecinos. Cada biopsia aporta una correlación. Los puntos contienen varias células y no permiten confirmar una TLS madura.</p>
 ${choices("area24", { rich: "Más estroma", lower: "Menos estroma", gap: "Diferencia" }, "rich", "Señal estromal local", "spchoices")}
 ${choices("ring24", { first: "Hasta 6 vecinos", second: "Segundo anillo · hasta 12" }, "first", "Distancia entre puntos", "spchoices")}
 <div id="scores24" aria-live="polite">${spatial("1", "rich")}</div>
 <p>La mediana de las correlaciones se muestra con un intervalo por remuestreo de personas. La prueba de signos evalúa la dirección y q ajusta las 24 comparaciones.</p>
 <details><summary>¿Se relaciona esta vecindad con la respuesta?</summary><p>En el primer anillo con señal estromal alta, comparamos 12 personas con respuesta frente a 4 sin ella. Ninguna de las cuatro medidas distinguió con claridad a los grupos.</p>
 ${Object.entries(data.visium.response.measures)
   .map(
     ([key, r]) =>
       `<p><b>${signals[key.split("_")[1] ?? ""]}</b> · δ ${f(r.delta)} · p ajustada ${f(r.maxP, 3)}</p>`,
   )
   .join("")}
 <p>Al conservar sitio, histología y PD-L1 solo queda la distribución original. Ninguna de estas biopsias combina histología escamosa y PD-L1 negativo documentado.</p></details>
 <div class="spborder"><div class="kicker">Queensland · 30 muestras · 10 847 linfocitos CD8</div><h2>¿Cambia CD107a cuando hay células B cerca?</h2>
 <p>Entre los CD8 con alguna célula estromal cercana, comparamos la señal de CD107a con y sin células B entre sus vecinos. Un delta positivo indica más señal cerca de células B. La tinción aislada no demuestra destrucción tumoral.</p>
 ${choices("near24", { 5: "5 vecinos", 10: "10 vecinos", 20: "20 vecinos" }, "10", "Vecinos de cada CD8", "spchoices")}
 <div id="cells24" aria-live="polite">${cells("10")}</div></div>`;
}
function outcomes(days: "365" | "730", group: keyof typeof groups) {
  const d = data.su.results[days][group];
  const results = Object.entries(d.effects) as [
    string,
    Result & { min: number; max: number; q: number },
  ][];
  return `<p><b>${d.n} personas con respuesta</b> · ${d.long} superaron ${days} días sin progresión · ${d.early} tuvieron un evento hasta ese día · ${d.censored} con censura temprana · ${d.missing} sin seguimiento.</p>
 ${
   results.length
     ? `<div class="spnote">δ positivo indica mayor señal basal entre quienes superaron el plazo. La última columna muestra los valores posibles al asignar cada seguimiento incierto a uno u otro grupo.</div>
 ${results.map(([k, r]) => `<div class="mc"><h3>${signals[k]}</h3><div><b>δ ${f(r.delta)}</b> · IC 95 % [${f(r.low)}, ${f(r.high)}]<br>q ${f(r.q, 3)}</div><div>Por seguimiento incierto<br>${f(r.min)} a ${f(r.max)}</div></div>`).join("")}`
     : "<div class='spnote'>Se necesitan cinco personas con desenlace conocido en cada grupo. No hay contraste estimable.</div>"
 }`;
}
function follow() {
  return `<div class="kicker">SU2C-MARK · ARN basal · Respuesta completa o parcial</div><h2>¿La señal inmune se asocia con más tiempo sin progresión?</h2>
 <p>El reloj empieza al iniciar el tratamiento. La duración de respuesta empieza después, cuando se observa la primera respuesta que se confirma. SU2C-MARK permite estudiar el primer intervalo.</p>
 ${choices("time24", { two: "730 días", one: "365 días" }, "two", "Plazo de seguimiento", "spchoices")}
 ${choices("group24", groups, "all", "Grupo de respondedores", "spchoices")}
 <div id="outcomes24" aria-live="polite">${outcomes("730", "all")}</div>
 <details><summary>Cortes e interpretación</summary><p>El estroma alto se define a partir de la mediana de la firma estromal en 136 muestras. La carga alta corresponde a 57 o más neoantígenos clonales. El índice conjunto promedia los rangos de cinco señales. Las selecciones se solapan. Ajustamos las ${data.su.tests} pruebas evaluables.</p><p>Una censura en el día de corte deja el desenlace sin resolver. Los límites por seguimiento incierto son escenarios extremos, distintos del intervalo de confianza. El ARN de tejido completo no informa de la distribución celular.</p></details>`;
}
function renderLocal(d: ReturnType<typeof analyzeDurable>, demo: boolean) {
  const a = d.counts;
  return `<div class="spborder"><div class="kicker">${demo ? "Ejemplo sintético · Sin valor clínico" : "Cohorte local"} · ≥ ${a.cutoff} neoantígenos · ≥ ${a.margin} puntos</div>
 <h3>${a.linked} personas con mediciones vinculadas</h3><p>De ${a.total} personas, ${a.clinical} cumplen el perfil clínico y ${a.responders} de ellas respondieron. Se excluyen en orden ${a.noBaseline} sin carga basal, ${a.lower} con carga menor, ${a.unlinked} sin lesión vinculada y ${a.incomplete} con mediciones incompletas.</p>
 ${Object.values(d.cells)
   .map(
     (g, i) =>
       `<div class="mc"><h3>${i >= 2 ? "Con" : "Sin"} enriquecimiento · ${i % 2 ? "con" : "sin"} TLS maduras</h3><b>${g.long} de ${g.long + g.early} evaluables superaron 24 meses</b><div>${g.censored} con censura hasta 24 meses · ${g.missing} sin seguimiento</div></div>`,
   )
   .join("")}
 <p>Diferencia en puntos porcentuales entre quienes tienen TLS maduras y quienes no las tienen. La última fila resta el contraste sin enriquecimiento del contraste con enriquecimiento.</p>
 ${Object.values(d.contrasts)
   .map(
     (r, i) =>
       `<p><b>${["Con enriquecimiento de myCAF", "Sin enriquecimiento de myCAF", "Diferencia entre contrastes"][i]}</b> · ${r ? `${interval(r)}<br>Por seguimiento incierto · ${points(r.min)} a ${points(r.max)}` : "Faltan cinco evaluables por grupo para comparar."}</p>`,
   )
   .join("")}
 ${d.contrasts.gap ? `<button class="btn" id="out24">${icon("download")} Exportar agregados</button>` : "<p>La exportación requiere cinco evaluables en cada uno de los cuatro grupos.</p>"}</div>`;
}
function lab() {
  return `<div class="kicker">Datos autorizados · Una fila por persona</div>
 <h2>Medir la duración desde la respuesta</h2><p>Estudia respuestas confirmadas de más de 24 meses en LUSC con estadio IV inicial, TPS inferior al 1 % y primera línea de pembrolizumab, carboplatino y taxano. Solo se procesan archivos en esta pestaña. Omite identificadores personales.</p>
 <div class="actions"><button id="template24" class="btn">${icon("download")} Plantilla CSV</button>${link(methods, "Diccionario y criterios")}</div>
 <details><summary>Qué mediciones incluir</summary><p>Confirma en patología la presencia o ausencia de TLS maduras. Registra los porcentajes de fibroblastos miofibroblásticos (myCAF) en estroma de la interfaz y en estroma distal de la misma lesión basal. El enriquecimiento es la diferencia en puntos porcentuales. Fija ambos cortes antes de analizar.</p><p>Incluye el tiempo desde la primera respuesta luego confirmada hasta progresión, muerte o última evaluación. Una censura hasta el mes 24 inclusive deja el resultado abierto. Mantén vacíos los datos ausentes.</p></details>
 <div class="spsplit"><label>Recuento clonal mínimo<input type="number" id="neo24" min="1"></label><label>Enriquecimiento mínimo de myCAF (puntos)<input type="number" min="0" max="100" step="any" id="caf24"></label></div>
 <label>Archivo CSV · hasta 4 MB<input type="file" accept=".csv" id="file24"></label>
 <div class="actions"><button class="btn primary" id="run24">Analizar CSV</button><button class="btn" id="demo24">Ejemplo sintético</button><button class="btn" id="clear24">Limpiar</button></div><div id="result24" aria-live="polite"></div>`;
}
export function immuneView() {
  return (
    title(
      "Organización inmune · v2.4",
      "¿Puede mantenerse la respuesta pese al estroma denso?",
      "Exploramos la organización de los linfocitos B y T, la actividad citotóxica y la señal de interferón en cáncer pulmonar escamoso con PD-L1 negativo.",
      `<button id="public24" class="btn">${icon("download")} Resultados públicos CSV</button>`,
    ) +
    `<div id="spatial"><div class="spnote"><b>Hay respuestas documentadas. Su duración sigue abierta.</b> Ninguna serie revisada vincula en las mismas personas la carga clonal alta, las estructuras maduras, el estroma y la duración de respuesta en el perfil objetivo.</div>
 ${choices("iview", tabs, "tls24", "Organización inmune", "spnav")}
 <section class="panel" id="tls24">${tls()}</section><section class="panel" hidden id="region24">${region()}</section><section class="panel" hidden id="pfs24">${follow()}</section><section class="panel" hidden id="test24">${lab()}</section>
 <div class="actions"><a href="#investigar">${icon("back")} Investigación</a><a href="#interaccion">Interacción con el estroma</a>${link(methods, "Fuentes y métodos")}</div></div>`
  );
}
export function bindImmune() {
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
  bind("iview", (v) => {
    for (const id of Object.keys(tabs)) el(id).hidden = v !== id;
  });
  const slider = input("split24");
  slider.oninput = () => {
    el("bounds24").innerHTML = bounds(slider.valueAsNumber);
  };
  let ring = "1",
    area = "rich",
    group: keyof typeof groups = "all",
    days: "365" | "730" = "730";
  const draw = () => {
    el("scores24").innerHTML = spatial(ring, area);
  };
  const plot = () => {
    el("outcomes24").innerHTML = outcomes(days, group);
  };
  bind("area24", (v) => {
    area = v;
    draw();
  });
  bind("ring24", (v) => {
    ring = v === "first" ? "1" : "2";
    draw();
  });
  bind("near24", (v) => {
    el("cells24").innerHTML = cells(v as keyof typeof data.uq.scores);
  });
  bind("group24", (v) => {
    group = v as keyof typeof groups;
    plot();
  });
  bind("time24", (v) => {
    days = v === "two" ? "730" : "365";
    plot();
  });
  const save = (name: string, text: string) => download(`ATLAS-2.4-${name}.csv`, text, "text/csv");
  el("public24").onclick = () =>
    save(
      "inmunidad",
      csv("publico", { Peyraud: data.tls, Visium: data.visium, Queensland: data.uq, SU2C: data.su }),
    );
  el("template24").onclick = () => save("plantilla", `${durableHeader}\n`);
  const file = input("file24"),
    neo = input("neo24"),
    caf = input("caf24"),
    box = el("result24");
  let version = 0;
  function clear(reset = false) {
    version++;
    box.replaceChildren();
    if (reset) file.value = neo.value = caf.value = "";
  }
  function show(d: ReturnType<typeof analyzeDurable>, demo = false) {
    box.innerHTML = renderLocal(d, demo);
    const label = demo ? "sintetico" : "local";
    if (d.contrasts.gap) el("out24").onclick = () => save(label, csv(label, d));
  }
  file.onchange = neo.oninput = caf.oninput = () => clear();
  el("clear24").onclick = () => clear(true);
  el("demo24").onclick = () => {
    clear(true);
    show(analyzeDurable(synthetic, "60", "15"), true);
  };
  el("run24").onclick = async () => {
    clear();
    const token = version,
      src = file.files?.[0];
    if (!src || src.size > 4000000) {
      box.textContent = "Selecciona un CSV de hasta 4 MB.";
      return;
    }
    try {
      const text = await src.text();
      if (token === version && box.isConnected) show(analyzeDurable(text, neo.value, caf.value));
    } catch (e) {
      if (token === version && box.isConnected)
        box.textContent =
          e instanceof Error && !(e instanceof DOMException) ? e.message : "No se pudo leer el archivo.";
    }
  };
}
