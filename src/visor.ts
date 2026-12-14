import { csv } from "./notebook.ts";
import { printReport } from "./print.ts";
import {
  type Group,
  type Metric,
  groups,
  labels,
  metrics,
  evidence,
  scope,
  responders,
  pct,
  trialURL,
  trialDOI,
} from "./trial.ts";
import { download, icon, link, logo, title, trialView } from "./view.ts";

const repo = "https://github.com/pescamill/atlas-lusc-public";
const root = document.getElementById("app") as HTMLElement;
const status = document.getElementById("feedback") as HTMLElement;
let group: Group = "total",
  metric: Metric = "dor";
const actions = `<button class="btn" data-act="pdf">${icon("print")} Imprimir / PDF</button>
<button class="btn primary" data-act="csv">${icon("download")} Descargar CSV</button>`;
const project = () => {
  const all = groups.total[0],
    neg = groups.neg[0];
  return (
    title(
      "El proyecto",
      "¿Qué sabemos a los 24 meses?",
      "ATLAS LUSC investiga cuánto dura la respuesta al tratamiento en cáncer pulmonar escamoso.",
    ) +
    `<div class="library project">
    <article class="panel wide focus">
      <div><div class="kicker">La pregunta</div>
      <h2>De quienes respondieron, ¿cuántos mantienen la respuesta más de dos años?</h2>
      <p>Estudiamos a personas con estadio IV al diagnóstico y menos del 1 % de células tumorales con expresión de PD-L1 (TPS). Nos interesa la primera línea con pembrolizumab, carboplatino y paclitaxel o nab-paclitaxel.</p>
      <p>En KEYNOTE-407, la duración se mide desde la primera evidencia de respuesta confirmada hasta la progresión o la muerte. El ensayo documenta el estadio IV al ingreso, que también puede corresponder a una recaída.</p></div>
      <div class="comparison">
        <h3>Respuesta mantenida a 24 meses</h3>
        <p>Con pembrolizumab y quimioterapia</p>
        <div><span>Todos los niveles de PD-L1<small>${responders(all)} respondedores</small></span><b>${pct(all.dor.values[1])}</b></div>
        <div><span>PD-L1 &lt; 1 %<small>${responders(neg)} respondedores</small></span><b>Sin dato</b></div>
        <button class="text" data-route="neg/dor">Ver el subgrupo ${icon("right")}</button>
      </div>
    </article>
    <section class="panel"><div class="kicker">01 &nbsp; / &nbsp; Ensayo aleatorizado</div><h2>KEYNOTE-407</h2>
      <p>De las ${neg.n} personas con PD-L1 inferior al 1 % asignadas a la combinación con pembrolizumab, ${responders(neg)} tuvieron una respuesta confirmada. Se documentaron ${neg.count48} respuestas de al menos cuatro años.</p>
      <p>La figura 2A estima la duración a dos años para el conjunto de respondedores de cada brazo. La tabla A2 desglosa los cuatro años por PD-L1. Para conocer el porcentaje a dos años en el subgrupo hace falta otra estimación.</p>
      <div class="refs">${link(`${trialURL}#tblA2`, "Tabla A2")}${link(`${trialURL}#fig2`, "Figura 2A")}${link(trialDOI, "Novello y cols.")}</div>
    </section>
    <section class="panel"><div class="kicker">02 &nbsp; / &nbsp; Cohorte observacional</div><h2>SU2C-MARK</h2>
      <p>Revisamos si una segunda fuente permite estudiar la misma pregunta. Cada fila conserva a quienes cumplen también los criterios anteriores.</p>
      <ol class="counts">${[
        ["Participantes de la cohorte", 393],
        ["Histología escamosa", 77],
        ["Estadio IV al diagnóstico", 29],
        ["PD-L1 medido", 16],
        ["PD-L1 inferior al 1 %", 3],
        ["Primera línea", 2],
        ["Esquema completo documentado", 0],
      ]
        .map(([step, n]) => `<li><span>${step}</span><b>${n}</b></li>`)
        .join("")}</ol>
      <p>El cero indica que ningún registro documenta los tres fármacos juntos. Además, falta la fecha de inicio de la respuesta.</p>
      <div class="refs">${link("https://pmc.ncbi.nlm.nih.gov/articles/PMC10181943/", "Ravi y cols.")}${link(`${repo}/blob/main/auditoria/su2c.py`, "Reproducir recuentos")}</div>
    </section>
    <section class="panel wide"><div class="kicker">Próximo paso</div><h2>Medir la incertidumbre del subgrupo</h2>
      <p>Buscamos una estimación a los 24 meses con intervalo de confianza, personas en riesgo, eventos y censuras. Antes de estudiar biomarcadores habrá que comprobar la disponibilidad de muestras previas al tratamiento y de seguimiento suficiente.</p>
      <p>La versión local permite explorar cohortes, guardar un cuaderno y exportar análisis. El visor web solo muestra resultados agregados. Evita compartir información clínica individual en GitHub.</p>
      <div class="refs">${link(`${repo}/blob/main/PROYECTO.md`, "Método y preguntas abiertas")}${link(`${repo}#uso-local`, "Usar la plataforma local")}${link("https://clinicaltrials.gov/study/NCT02775435", "Registro del ensayo")}</div>
    </section>
  </div>`
  );
};

function render(focus?: string) {
  const path = location.hash.slice(1);
  const about = path === "proyecto";
  if (!about) {
    const [g, m] = path.split("/");
    group = g && Object.hasOwn(labels, g) ? (g as Group) : "total";
    metric = m && Object.hasOwn(metrics, m) ? (m as Metric) : "dor";
  }
  document.title = `${about ? "El proyecto" : `KEYNOTE-407 · ${scope(group)} · ${metrics[metric]}`} · ATLAS LUSC`;
  root.innerHTML = `<header><div class="wrap top">
  <button class="brand" data-route="total/dor" aria-label="Inicio de ATLAS LUSC">${logo}<span>ATLAS <b>LUSC</b></span></button>
  <nav aria-label="Secciones">
    <button data-route="${group}/${metric}" ${about ? "" : 'aria-current="page"'}>${icon("trial")} Resultados</button>
    <button data-route="proyecto" ${about ? 'aria-current="page"' : ""}>${icon("sources")} El proyecto</button>
  </nav>
  <div class="refs">${link(repo, "GitHub")}</div></div></header>
  <main class="wrap">${
    about
      ? project()
      : trialView(group, metric, actions) +
        `<button class="next panel" data-route="proyecto"><span>${icon("sources")} ¿Qué sabemos a los 24 meses?</span><b>El proyecto ${icon("right")}</b></button>`
  }</main>
  <footer class="wrap"><span>ATLAS LUSC &nbsp; / &nbsp; v0.2</span><span>Investigación descriptiva · Sin pronósticos ni recomendaciones individuales</span>
  ${location.protocol !== "file:" ? `<a href="./index.html" download="ATLAS-LUSC-visor.html">${icon("download")} Usar sin conexión</a>` : ""}</footer>`;
  if (focus) root.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
  if (focus === "h1") window.scrollTo(0, 0);
  status.textContent = about
    ? "El proyecto"
    : `${scope(group)} · ${metrics[metric]} · ${groups[group][0].n + groups[group][1].n} participantes`;
}
function navigate(path: string, focus = "h1") {
  if (location.hash !== `#${path}`) history.pushState(null, "", `#${path}`);
  render(focus);
}
root.addEventListener("click", (event) => {
  const button = event.target instanceof Element ? event.target.closest("button") : null;
  if (!button) return;
  const d = button.dataset;
  if (d.route) navigate(d.route);
  if (d.group)
    navigate(
      `${d.group}/${metric}`,
      button.closest(".explain") ? "h1" : `.segments [data-group="${d.group}"]`,
    );
  if (d.metric) navigate(`${group}/${d.metric}`, `[data-metric="${d.metric}"]`);
  if (d.act === "csv")
    download(`ATLAS-KEYNOTE407-${group}-${metric}.csv`, csv([evidence(group, metric)]), "text/csv");
  if (d.act === "pdf") printReport([evidence(group, metric)]);
});
window.addEventListener("hashchange", () => render("h1"));
render();
