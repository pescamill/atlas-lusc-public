import { printReport } from "./print.ts";
import {
  type Dataset,
  type Query,
  all,
  initial,
  iv,
  filters,
  template,
  parseCsv,
  analyze,
} from "./cohort.ts";
import { type Group, type Metric, evidence, scope, metrics } from "./trial.ts";
import { type Entry, type Route, storageKey, csv, markdown } from "./notebook.ts";
import { esc, icon, logo, trialView, analysisActions, download } from "./view.ts";
import { explorer, guide } from "./explorer.ts";
import { library, notebook } from "./library.ts";

declare const SU2C_DATA: Dataset;
const source = SU2C_DATA;
const nav = { trial: "Evidencia", cohort: "Cohortes", book: "Cuaderno", sources: "Fuentes" };
type Page = keyof typeof nav;
let page: Page = "trial",
  group: Group = "neg",
  metric: Metric = "dor";
let imported: Dataset | undefined;
let data = source,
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
try {
  const stored = localStorage.getItem(storageKey);
  if (stored) {
    const book = JSON.parse(stored);
    if (!Array.isArray(book)) throw Error("Formato no compatible");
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
    message("Sin almacenamiento local. Exporta el cuaderno para conservarlo.");
  }
}
const route = (): Route =>
  page === "trial"
    ? { page: "trial", group, metric }
    : { page: "cohort", query: { ...query }, digest: data.digest };
const report = () => (page === "trial" ? evidence(group, metric) : analyze(data, query).report);
function saved() {
  const key = JSON.stringify(route());
  return entries.some((e) => JSON.stringify(e.route) === key);
}
function section() {
  switch (page) {
    case "trial":
      return (
        trialView(group, metric, analysisActions(saved())) +
        `<button class="next panel" data-act="exact"><span>${icon("cohort")} Explorar la misma pregunta en otra fuente</span>Ir a SU2C-MARK ${icon("right")}</button>`
      );
    case "cohort":
      return explorer(data, query, saved(), !!imported);
    case "book":
      return notebook(
        entries,
        persistent,
        imported ? [imported.digest, source.digest] : [source.digest],
      );
    case "sources":
      return library(source.digest);
  }
}
function render(scroll = false, focus?: string) {
  const content = section();
  document.title = `${nav[page]} · ATLAS LUSC`;
  root.innerHTML = `<header><div class="wrap top"><button class="brand" data-act="trial" aria-label="Inicio de Atlas LUSC">${logo}<span>ATLAS <b>LUSC</b></span></button>
 <nav aria-label="Secciones">${(Object.keys(nav) as Page[]).map((key) => `<button data-act="${key}" ${page === key ? 'aria-current="page"' : ""}>${icon(key)}${nav[key]}${key === "book" && entries.length ? `<small>${entries.length}</small>` : ""}</button>`).join("")}</nav>
 <span class="status"><i></i>Uso local</span></div></header>
 <main class="wrap">${content}</main><footer class="wrap"><span>ATLAS LUSC &nbsp; / &nbsp; v0.2</span><span>Investigación de cohortes · Sin pronósticos individuales</span></footer>`;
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
      : `# ATLAS LUSC · Investigación descriptiva (v0.2)\n\n${items.map(markdown).join("\n\n---\n\n")}\n`;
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
    go("cohort");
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
        `<p>Se quitarán «${esc(pending.title)}» y su nota local.</p><div class="actions"><button class="btn" data-act="close">Cancelar</button><button class="btn primary" data-act="remove">Quitar análisis</button></div>`,
      );
    return;
  }
  if (d.act && Object.hasOwn(nav, d.act)) return go(d.act as Page);
  switch (d.act) {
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
      render(false, '[data-act="reset"]');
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
render();
