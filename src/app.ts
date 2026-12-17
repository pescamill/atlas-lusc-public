import { persistenceView, bindPersistence } from "./persistence.ts";
import { memoryView, bindMemory } from "./memory.ts";
import { immuneView, bindImmune } from "./immune.ts";
import { pairedView, bindPaired } from "./paired.ts";
import { mechanismsView, bindMechanisms } from "./mechanisms.ts";
import {validationView,bindValidation} from "./validation.ts";
import { spaceView, bindSpace } from "./space.ts";
import { jointView, bindJoint } from "./combine.ts";
import { molecularView, bindMolecular } from "./molecular.ts";
import { landmarkView, bindLandmark } from "./landmark.ts";
import { paperView, bindPaper } from "./paper.ts";
import { photoView, bindPhoto } from "./photo.ts";
import { pathology, bindPathology } from "./pathology.ts";
import { discovery, bindDiscovery, inFileMode } from "./discover.ts";
import { type Source, type Published, keys, cohortReport } from "./aggregate.ts";
import { project, repo } from "./project.ts";
import { printReport } from "./print.ts";
import { type Dataset, type Query, all, initial, iv, filters, template, parseCsv } from "./cohort.ts";
import { type Group, type Metric, evidence, scope, metrics, labels } from "./trial.ts";
import { type Entry, type Route, storageKey, csv, markdown } from "./notebook.ts";
import { esc, icon, logo, trialView, analysisActions, download, link, title } from "./view.ts";
import { explorer, guide } from "./explorer.ts";
import { library, notebook } from "./library.ts";

declare const SU2C_SUMMARY: Published;
const source = SU2C_SUMMARY;
const nav = {
  discover: "Investigar",
  pathology: "Patología",
  trial: "Resultados",
  cohort: "Cohortes",
  book: "Cuaderno",
  sources: "Fuentes",
};
type Page =
  keyof typeof nav | "persistence" | "memory" | "immune" | "paired" | "mechanisms" | "validation" | "space" | "joint" | "molecular" | "limits" | "paper" | "photo" | "project" | "missing";
let page: Page = "trial",
  group: Group = "total",
  metric: Metric = "dor";
let imported: Dataset | undefined;
let data: Source = source,
  query = { ...iv };
let entries: Entry[] = [],
  persistent = true;
const root = document.getElementById("app") as HTMLElement;
const feedback = document.getElementById("feedback") as HTMLElement;
const modal = document.createElement("dialog");
modal.setAttribute("aria-labelledby", "dialogtitle");
document.body.append(modal);
let pending: Entry | undefined;
let timer = 0;
function message(s: string) {
  window.clearTimeout(timer);
  feedback.textContent = s;
  timer = window.setTimeout(() => {
    feedback.textContent = "";
  }, 3600);
}
function strings(a: unknown): a is string[] {
  return Array.isArray(a) && a.every((x) => typeof x === "string");
}
function validEntry(e: Entry) {
  const r = e?.route;
  if (
    !r ||
    !strings([e.title, e.context, e.source, e.note, e.when]) ||
    !strings(e.columns) ||
    !strings(e.limits) ||
    !Array.isArray(e.rows) ||
    !e.rows.every(strings)
  )
    return false;
  if (r.page === "trial")
    return (
      typeof r.group === "string" &&
      typeof r.metric === "string" &&
      Object.hasOwn(labels, r.group) &&
      Object.hasOwn(metrics, r.metric)
    );
  return (
    r.page === "cohort" &&
    typeof r.digest === "string" &&
    /^[a-f0-9]{64}$/.test(r.digest) &&
    r.query &&
    keys.every((k) => typeof r.query[k] === "string" && Object.hasOwn(filters[k], r.query[k]))
  );
}
try {
  const stored = localStorage.getItem(storageKey);
  if (stored) {
    const book = JSON.parse(stored);
    if (!Array.isArray(book) || !book.every(validEntry)) throw Error("Formato no compatible");
    entries = book;
  }
} catch {
  persistent = false;
}
function persist() {
  try {
    if (!persistent) throw Error();
    localStorage.setItem(storageKey, JSON.stringify(entries));
  } catch {
    persistent = false;
    message("Este navegador no conserva el cuaderno. Exporta una copia antes de cerrar la pestaña.");
  }
}
const route = (): Route =>
  page === "trial"
    ? { page: "trial", group, metric }
    : { page: "cohort", query: { ...query }, digest: data.digest };
const report = () => (page === "trial" ? evidence(group, metric) : cohortReport(data, query));
function saved() {
  const key = JSON.stringify(route());
  return entries.some((e) => JSON.stringify(e.route) === key);
}
function section() {
  switch (page) {
    case "persistence":
      return persistenceView();
    case "memory":
      return memoryView();
    case "immune":
      return immuneView();
    case "paired":
      return pairedView();
    case "mechanisms":
      return mechanismsView();
    case "validation":
      return validationView();
    case "space":
      return spaceView();
    case "joint":
      return jointView();
    case "molecular":
      return molecularView();
    case "limits":
      return landmarkView();
    case "paper":
      return paperView();
    case "photo":
      return photoView();
    case "pathology":
      return pathology();
    case "discover":
      return discovery(imported);
    case "trial":
      return (
        trialView(group, metric, analysisActions(saved())) +
        `<button class="next panel" data-act="exact"><span>${icon("cohort")} ¿Cuántos casos cumplen los criterios del proyecto?</span><b>Explorar SU2C-MARK ${icon("right")}</b></button>`
      );
    case "missing":
      return (
        title(
          "Datos propios",
          "Vuelve a seleccionar el archivo",
          "El CSV solo está disponible en la pestaña donde lo abres. Tras recargar la página puedes volver a importarlo o consultar las cifras públicas.",
        ) +
        `<div class="actions"><button class="btn primary" data-act="import">${icon("upload")} Importar CSV</button><button class="btn" data-act="su2c">Explorar SU2C-MARK</button></div>`
      );
    case "cohort":
      return explorer(data, query, saved(), !!imported);
    case "book":
      return notebook(
        entries,
        persistent,
        imported ? [imported.digest, source.digest] : [source.digest],
      );
    case "project":
      return project();
    case "sources":
      return library(source.digest);
  }
}
function path() {
  if (page === "persistence") return "persistencia";
  if (page === "memory") return "memoria";
  if (page === "immune") return "inmunidad";
  if (page === "paired") return "interaccion";
  if (page === "mechanisms") return "mecanismos";
  if (page === "validation") return "resistencia";
  if (page === "space") return "espacial";
  if (page === "joint") return "conjunto";
  if (page === "molecular") return "molecular";
  if (page === "limits") return "duracion";
  if (page === "paper") return "papel";
  if (page === "photo") return "foto";
  if (page === "pathology") return "patologia";
  if (page === "discover") return "investigar";
  if (page === "trial") return `${group}/${metric}`;
  if (page === "project") return "proyecto";
  if (page === "missing") return "archivo";
  if (page === "book") return "cuaderno";
  if (page === "sources") return "fuentes";
  if (data.kind === "local") return "archivo";
  const params = new URLSearchParams();
  for (const k of keys) if (query[k] !== "all") params.set(k, query[k]);
  return `cohortes?${params.toString() || "todos"}`;
}
function restore() {
  if (modal.open) modal.close();
  const [name, params] = location.hash.slice(1).split("?");
  if (!name || name === "investigar") page = "discover";
  else if (name === "persistencia") page = "persistence";
  else if (name === "memoria") page = "memory";
  else if (name === "inmunidad") page = "immune";
  else if (name === "interaccion") page = "paired";
  else if (name === "mecanismos") page = "mechanisms";
  else if (name === "resistencia") page = "validation";
  else if (name === "espacial") page = "space";
  else if (name === "conjunto") page = "joint";
  else if (name === "molecular") page = "molecular";
  else if (name === "duracion") page = "limits";
  else if (name === "papel") page = "paper";
  else if (name === "foto") page = "photo";
  else if (name === "patologia") page = "pathology";
  else if (name === "proyecto") page = "project";
  else if (name === "cuaderno") page = "book";
  else if (name === "fuentes") page = "sources";
  else if (name === "cohortes" || name === "archivo") {
    page = "cohort";
    if (name === "archivo" && imported) {
      data = imported;
      query = { ...all };
    } else {
      data = source;
      query = params ? { ...all } : { ...iv };
      const values = new URLSearchParams(params);
      for (const k of keys) {
        const v = values.get(k);
        if (v && Object.hasOwn(filters[k], v)) query = { ...query, [k]: v };
      }
      if (name === "archivo") page = "missing";
    }
  } else {
    const [g, m] = (name ?? "").split("/");
    page = "trial";
    group = g && Object.hasOwn(labels, g) ? (g as Group) : "total";
    metric = m && Object.hasOwn(metrics, m) ? (m as Metric) : "dor";
  }
  render(true, undefined, false);
}
function render(scroll = false, focus?: string, sync = true) {
  const previousFilters = root.querySelector("details.filter-panel");
  const expanded =
    previousFilters instanceof HTMLDetailsElement && !scroll
      ? previousFilters.open
      : window.matchMedia("(min-width:851px)").matches;
  const content = section();
  const slug = path();
  if (sync && location.hash !== `#${slug}`) history.pushState(null, "", `#${slug}`);
  document.title = `${page === "project" ? "El proyecto" : page === "trial" ? `KEYNOTE-407 · ${scope(group)} · ${metrics[metric]}` : page === "missing" ? "Importar CSV" : page === "persistence" ? "Persistencia clonal" : page === "memory" ? "Memoria y seguimiento" : page === "immune" ? "Organización inmune" : page === "paired" ? "Interacción" : page === "mechanisms" ? "Mecanismos" : page === "validation" ? "Resistencia" : page === "space" ? "Inmunidad espacial" : page === "joint" ? "Análisis conjunto" : page === "molecular" ? "Exploración molecular" : page === "limits" ? "Duración a dos años" : page === "paper" ? "Prueba de impresión" : page === "photo" ? "Foto rápida" : nav[page]} · ATLAS LUSC`;
  root.innerHTML = `<header><div class="wrap top"><button class="brand" data-act="home" aria-label="Inicio de ATLAS LUSC">${logo}<span>ATLAS <b>LUSC</b></span></button>
 <nav aria-label="Secciones">${(Object.keys(nav) as (keyof typeof nav)[]).map((key) => `<button data-act="${key}" ${page === key || ((page === "persistence" || page === "memory" || page === "immune" || page === "paired" || page === "mechanisms" || page === "validation" || page === "space" || page === "limits" || page === "joint" || page === "molecular") && key === "discover") || ((page === "photo" || page === "paper") && key === "pathology") ? 'aria-current="page"' : ""}>${icon(key)}${nav[key]}${key === "book" && entries.length ? `<small>${entries.length}</small>` : ""}</button>`).join("")}</nav>
 <button class="project-link" data-act="project" ${page === "project" ? 'aria-current="page"' : ""}>El proyecto ${icon("right")}</button></div></header>
 <main class="wrap">${content}</main><footer class="wrap"><span>ATLAS LUSC &nbsp; / &nbsp; v3.0</span><span>Investigación descriptiva · Sin pronósticos ni recomendaciones individuales</span>${link(repo, "Código en GitHub")}</footer>`;
  if (page === "pathology") bindPathology();
  if (page === "persistence") bindPersistence();
  else if (page === "memory") bindMemory();
  else if (page === "immune") bindImmune();
  if (page === "paired") bindPaired();
  if (page === "mechanisms") bindMechanisms();
  if (page === "validation") bindValidation();
  if (page === "space") bindSpace();
  if (page === "joint") bindJoint();
  if (page === "molecular") bindMolecular();
  if (page === "limits") bindLandmark();
  if (page === "paper") bindPaper();
  if (page === "photo") bindPhoto();
  if (page === "discover") bindDiscovery(imported, message);
  const filterPanel = root.querySelector("details.filter-panel");
  if (filterPanel instanceof HTMLDetailsElement) filterPanel.open = expanded;
  const announcer = document.getElementById("selection-status");
  if (announcer)
    announcer.textContent =
      page === "trial"
        ? `${scope(group)} · ${metrics[metric]} · ${root.querySelector(".count")?.textContent}`
        : page === "cohort"
          ? `Selección · ${root.querySelector(".count")?.textContent}`
          : "";
  if (scroll) {
    window.scrollTo(0, 0);
    root.querySelector("h1")?.focus({ preventScroll: true });
  } else if (focus) root.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
}
function go(to: Page) {
  page = to;
  render(true);
}
function dialog(heading: string, content: string) {
  modal.innerHTML = `<div class="dialogbody"><div class="between"><h2 id="dialogtitle">${heading}</h2><button class="close" data-act="close" aria-label="Cerrar">${icon("close")}</button></div>${content}</div>`;
  modal.showModal();
}
modal.addEventListener("close", () => {
  if (!modal.open) modal.replaceChildren();
});
modal.addEventListener("click", (e) => {
  if (e.target === modal) modal.close();
});
function exportFile(format: "csv" | "md") {
  const items = page === "book" ? entries : [report()];
  const base =
    page === "book" ? "Cuaderno" : page === "trial" ? `KEYNOTE407-${group}-${metric}` : "Cohorte";
  const text =
    format === "csv"
      ? csv(items)
      : `# ATLAS LUSC · Investigación descriptiva (v3.0)\n\n${items.map(markdown).join("\n\n---\n\n")}\n`;
  download(`ATLAS-${base}.${format}`, text, format === "csv" ? "text/csv" : "text/markdown");
  modal.close();
}
async function loadLocal(file: File) {
  const input = modal.querySelector("input");
  const error = modal.querySelector("#error");
  if (!input || !error) return;
  input.disabled = true;
  error.textContent = "Validando filas…";
  try {
    if (!file.name.toLowerCase().endsWith(".csv") || file.size > 5000000)
      throw Error("Elige un CSV de hasta 5 MB.");
    const raw = await file.arrayBuffer();
    const hash = await crypto.subtle.digest("SHA-256", raw);
    const digest = Array.from(new Uint8Array(hash), (n) => n.toString(16).padStart(2, "0")).join("");
    const incoming = parseCsv(new TextDecoder("utf-8", { fatal: true }).decode(raw), digest);
    if (!modal.open || !input.isConnected) return;
    imported = incoming;
    data = incoming;
    query = { ...all };
    modal.close();
    go(page === "discover" && inFileMode() ? "discover" : "cohort");
    message(`${data.total} filas válidas en esta pestaña.`);
  } catch (err) {
    error.textContent =
      err instanceof TypeError
        ? "Usa codificación UTF-8 en un navegador moderno."
        : err instanceof Error
          ? err.message
          : "No se pudo leer el archivo.";
    input.value = "";
  } finally {
    input.disabled = false;
  }
}
document.addEventListener("change", (e) => {
  const el = e.target;
  if (el instanceof HTMLSelectElement && el.dataset.filter) {
    const key = el.dataset.filter as keyof Query;
    if (!Object.hasOwn(filters[key], el.value)) return;
    query = { ...query, [key]: el.value };
    render(false, `[data-filter="${key}"]`);
  } else if (el instanceof HTMLInputElement && el.id === "file" && el.files?.[0]) {
    void loadLocal(el.files[0]);
  }
});
document.addEventListener("input", (e) => {
  const el = e.target;
  if (el instanceof HTMLTextAreaElement && el.dataset.note !== undefined) {
    const entry = entries[Number(el.dataset.note)];
    if (entry) {
      entry.note = el.value;
      persist();
    }
  }
});
function save() {
  if (saved()) return go("book");
  const entry = {
    ...report(),
    when: new Date().toLocaleDateString("es-MX", { day: "numeric", month: "short", year: "numeric" }),
    note: "",
    route: route(),
  };
  entries.unshift(entry);
  persist();
  go("book");
  root.querySelector("textarea")?.focus({ preventScroll: true });
}
function open(entry: Entry) {
  const r = entry.route;
  if (r.page === "trial") {
    group = r.group;
    metric = r.metric;
  } else {
    const match = [source, imported].find((x) => x?.digest === r.digest);
    if (!match) return message("Carga la misma fuente para repetir el análisis.");
    data = match;
    query = { ...r.query };
  }
  go(r.page);
}
document.addEventListener("click", (e) => {
  const btn = e.target instanceof Element ? e.target.closest("button") : null;
  if (!btn) return;
  const d = btn.dataset;
  if (d.group) {
    group = d.group as Group;
    render(btn.closest(".explain") !== null, `button[data-group="${group}"]`);
    return;
  }
  if (d.metric) {
    metric = d.metric as Metric;
    render(false, `button[data-metric="${metric}"]`);
    return;
  }
  if (d.open !== undefined) {
    const r = entries[Number(d.open)];
    if (r) open(r);
    return;
  }
  if (d.remove !== undefined) {
    pending = entries[Number(d.remove)];
    if (pending)
      dialog(
        "Quitar del cuaderno",
        `<p>Se quitarán «${esc(pending.title)}» y su nota en este navegador.</p><div class="actions"><button class="btn" data-act="close">Cancelar</button><button class="btn primary" data-act="remove">Quitar análisis</button></div>`,
      );
    return;
  }
  if (d.act && Object.hasOwn(nav, d.act)) return go(d.act as Page);
  switch (d.act) {
    case "home":
      return go("discover");
    case "subgroup":
      group = "neg";
      metric = "dor";
      go("trial");
      break;
    case "project":
      go("project");
      break;
    case "forget":
      imported = undefined;
      if (data.kind === "local") {
        data = source;
        query = { ...iv };
      }
      go(page === "discover" ? "discover" : "cohort");
      message("CSV cerrado. Los análisis guardados permanecen en tu cuaderno.");
      break;
    case "share": {
      if (page !== "trial" && !(page === "cohort" && data.kind === "aggregate")) return;
      const url = new URL(location.pathname, location.origin);
      url.hash = path();
      if (!navigator.clipboard) {
        modal.querySelector("input")?.select();
        break;
      }
      navigator.clipboard
        .writeText(url.href)
        .then(() => {
          modal.close();
          message("Enlace copiado. Solo contiene la selección pública.");
        })
        .catch(() => {
          modal.querySelector("input")?.select();
        });
      break;
    }
    case "close":
      modal.close();
      break;
    case "save":
      save();
      break;
    case "export":
      dialog(
        page === "book" ? "Exportar cuaderno" : "Exportar análisis",
        `<p>${page === "book" ? "Incluye los análisis guardados y tus notas." : page === "trial" ? esc(`${metrics[metric]} · ${scope(group)}`) : esc(report().context)} Se exportan cifras agregadas, método y procedencia.</p>
   ${(page === "trial" || (page === "cohort" && data.kind === "aggregate")) && location.protocol === "https:" ? `<div class="share"><label>Enlace a esta selección<input aria-label="Enlace a esta selección" readonly value="${esc(`${location.origin}${location.pathname}#${path()}`)}"></label><button class="btn" data-act="share">Copiar enlace</button></div>` : ""}
   <div class="actions"><button class="btn primary" data-act="md">${icon("download")} Informe .md</button><button class="btn" data-act="csv">${icon("download")} Tabla .csv</button><button class="btn" data-act="print">${icon("print")} Imprimir / PDF</button></div>`,
      );
      break;
    case "md":
    case "csv":
      exportFile(d.act);
      break;
    case "remove":
      if (pending) {
        entries = entries.filter((r) => r !== pending);
        persist();
        pending = undefined;
        modal.close();
        render();
      }
      break;
    case "reset":
      query = { ...all };
      render(false, '.toolbar [data-act="reset"]');
      break;
    case "any-drug":
      query = { ...query, regimen: "all" };
      render(false, '[data-filter="regimen"]');
      break;
    case "exact":
      query = { ...initial };
      if (page !== "cohort") {
        data = source;
        go("cohort");
      } else render(false, '[data-act="exact"]');
      break;
    case "local":
      if (imported) {
        data = imported;
        query = { ...all };
        go("cohort");
      }
      break;
    case "su2c":
      data = source;
      query = { ...iv };
      go("cohort");
      break;
    case "import":
      dialog("Importar cohorte escamosa", guide);
      break;
    case "template":
      download("ATLAS-plantilla.csv", template, "text/csv");
      break;
    case "print":
      modal.close();
      printReport(page === "book" ? entries : [report()]);
      break;
  }
});
window.addEventListener("hashchange", restore);
restore();
