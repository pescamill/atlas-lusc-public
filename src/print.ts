import type { Entry, Report } from "./notebook.ts";
import { esc, logo, table } from "./view.ts";

export function printReport(items: (Report & Partial<Entry>)[]) {
  const print = document.createElement("section");
  print.className = "print-report";
  print.innerHTML = items
    .map(
      (r) => `<article>
  <div class="between"><div class="brand">${logo}<span>ATLAS <b>LUSC</b></span></div><span>Investigación descriptiva · v2.5</span></div>
  <h2>${esc(r.title)}</h2><p>${esc(r.context)}</p>
  ${r.note ? `<aside><b>Nota · ${esc(r.when ?? "")}</b><p>${esc(r.note)}</p></aside>` : ""}
  ${table(r.columns, r.rows)}
  <ul>${r.limits.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>
  <p class="hash">${esc(r.source)}</p></article>`,
    )
    .join("");
  document.body.append(print);
  window.addEventListener("afterprint", () => print.remove(), { once: true });
  window.print();
}
