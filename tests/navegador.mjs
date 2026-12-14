import assert from "node:assert/strict";
import { resolve } from "node:path";
import { mkdir, readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { chromium, firefox, webkit } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import { header } from "../src/cohort.ts";

const url = pathToFileURL(resolve("docs/index.html")).href;
const engine = process.argv[2] ?? "chrome";
const browser =
  engine === "firefox"
    ? await firefox.launch()
    : engine === "webkit"
      ? await webkit.launch()
      : await chromium.launch({ channel: "chrome" });
console.log(engine, browser.version());
const dir = `.local/screens/${engine}`;
await mkdir(dir, { recursive: true });
const errors = [],
  requests = [],
  problems = [];
const context = await browser.newContext({ offline: true, acceptDownloads: true, locale: "es-MX" });
const page = await context.newPage();
page.setDefaultTimeout(5500);
page.on("pageerror", (e) => errors.push(e.message));
page.on("request", (r) => {
  if (/^https?:/.test(r.url())) requests.push(r.url());
});
const click = (q) => page.locator(q).click();
const act = (a) => click(`[data-act="${a}"]`);
const body = () => page.locator("body").innerText();
const viewport = (width, height = 860) => page.setViewportSize({ width, height });
async function screen(name, width) {
  await viewport(width);
  await page.evaluate(() => document.fonts.ready);
  const size = await page.evaluate(() => document.documentElement.scrollHeight);
  await viewport(width, Math.max(860, size));
  const issues = await page.evaluate(() =>
    [
      ...document.querySelectorAll(
        "nav,button,h1,h2,main,table,p,aside,summary,textarea,div:not(#selection-status),span,label",
      ),
    ]
      .filter((el) => {
        const r = el.getBoundingClientRect();
        return (
          r.width &&
          (r.right > innerWidth + 1 ||
            r.left < -1 ||
            (el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).display !== "inline"))
        );
      })
      .map((el) => [el.tagName, el.className, el.textContent.slice(0, 35)]),
  );
  if (issues.length) problems.push({ name, width, issues: issues.slice(0, 4) });
  await page.screenshot({ path: `${dir}/${name}-${width}.png` });
}
async function accessibility(name) {
  if (engine !== "chrome") return;
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  for (const v of results.violations)
    problems.push([name, v.id, v.nodes.map((n) => n.target).slice(0, 3), v.nodes[0].failureSummary]);
}
async function download(actName) {
  const [file] = await Promise.all([page.waitForEvent("download"), act(actName)]);
  const text = await readFile(await file.path(), "utf8");
  assert.ok(text.length > 10);
  return text;
}
const upload = (content) =>
  page
    .locator("#file")
    .setInputFiles({ name: "test.csv", mimeType: "text/csv", buffer: Buffer.from(content) });
try {
  await page.goto(`${url}#total/dor`);
  await page.getByRole("heading", { name: "¿Cuánto dura la respuesta?" }).waitFor();
  await accessibility("initial");
  for (const w of [320, 390, 768, 1024, 1440, 1920]) await screen("evidencia", w);
  for (const [k, n] of Object.entries({ neg: 194, mid: 207, high: 146, total: 559 })) {
    await click(`.segments [data-group=${k}]`);
    for (const m of ["dor", "os", "pfs"]) {
      await click(`[data-metric=${m}]`);
      assert.match(await body(), new RegExp(`${n} participantes`));
      if (m === "dor") assert.equal(await page.locator(".matrix circle").count(), n);
      else assert.equal(await page.locator(".bar").count(), 10);
    }
  }
  await screen("progresion", 390);
  await screen("progresion", 1440);
  await accessibility("pfs");
  await click('[data-metric="dor"]');
  await click('.segments [data-group="neg"]');
  await click('.explain [data-group="total"]');
  assert.match(await body(), /30,6 %/);
  await click("summary");
  await screen("tabla", 320);
  await act("export");
  assert.match(await download("md"), /10.1200\/JCO/);
  await click(".next");
  assert.deepEqual(await page.locator(".step b").allTextContents(), [
    "393",
    "77",
    "29",
    "16",
    "3",
    "2",
    "0",
  ]);
  await screen("pregunta", 1280);
  await act("any-drug");
  assert.match(await body(), /2 de 393/);
  await click(".toolbar [data-act=reset]");
  if (!(await page.locator("[data-filter=stage]").isVisible())) await click(".filter-panel summary");
  assert.match(await body(), /77 de 393/);
  for (const [k, v] of Object.entries({
    regimen: "nivo",
    smoking: "former",
    tmb: "yes",
    line: "later",
    tps: "neg",
  })) {
    await page.selectOption(`[data-filter=${k}]`, v);
  }
  await click(".toolbar [data-act=reset]");
  await page.selectOption('[data-filter="stage"]', "IV");
  assert.match(await body(), /29 de 393/);
  for (const w of [320, 390, 768, 1024, 1366]) await screen("cohorte", w);
  await accessibility("cohort");
  await viewport(390);
  await click(".filter-panel summary");
  await screen("compacta", 390);
  await accessibility("compacta");
  await act("import");
  const template = await download("template");
  assert.equal(template.trim(), header);
  await upload(`${header}\n1,IV,23,1,407,current,SD,18,1,0`);
  await page.getByText(/Fila 2/).waitFor();
  await screen("error", 390);
  await accessibility("import");
  const csv = `${header}\n831901,IV,0,1,407,never,PR,12,1,0\n2,IV,0,1,407,never,CR,31,0,1\n3,IV,0,1,407,current,SD,,,`;
  await upload(csv);
  await page.locator("dialog").waitFor({ state: "hidden" });
  assert.match(await body(), /50,0 %/);
  await screen("local", 1366);
  await act("save");
  const note = 'Prueba <img> áéíóú, "datos"\nVerificar seguimiento.';
  await page.fill("textarea", note);
  await page.reload();
  await click("nav [data-act=book]");
  assert.equal(await page.inputValue("textarea"), note);
  assert.match(await body(), /importa el mismo CSV/);
  assert.ok(!(await page.evaluate(() => JSON.stringify(localStorage))).includes("831901"));
  await act("export");
  const result = await download("csv");
  assert.ok(result.includes("50,0 %") && result.includes("SHA-256") && !result.includes("831901"));
  await click("nav [data-act=trial]");
  await act("save");
  await click(".note:first-of-type summary");
  await screen("cuaderno", 390);
  await screen("cuaderno", 1366);
  await accessibility("notebook");
  await act("export");
  assert.match(await download("md"), /Verificar seguimiento/);
  await click("[data-open='0']");
  assert.match(await body(), /559 participantes/);
  await click("nav [data-act=book]");
  await click("[data-remove='1']");
  await page.keyboard.press("Escape");
  assert.equal(await page.locator(".note").count(), 2);
  await click("[data-remove='0']");
  await act("remove");
  assert.equal(await page.locator(".note").count(), 1);
  await click("nav [data-act=sources]");
  await click(".library .detail summary");
  await screen("fuentes", 320);
  await screen("fuentes", 1440);
  await accessibility("sources");
  assert.equal(await page.locator('a[href$="/PROYECTO.md"]').count(), 1);
  await click("nav [data-act=cohort]");
  await act("save");
  await click("nav [data-act=cohort]");
  await act("import");
  await upload(csv);
  await page.locator("dialog").waitFor({ state: "hidden" });
  await click("nav [data-act=book]");
  await click("[data-open='0']");
  assert.match(await body(), /Falta la fecha de la primera respuesta/);
  await click("nav [data-act=book]");
  await click("[data-open='1']");
  assert.match(await body(), /Duración observada mayor de 24 meses/);
  await act("export");
  await page.mouse.click(1, 1);
  assert.equal(await page.locator("dialog").isVisible(), false);
  await page.reload();
  assert.equal(await page.locator("textarea").count(), 0);
  assert.match(await body(), /Vuelve a seleccionar/);
  await click("nav [data-act=book]");
  assert.equal(await page.locator("textarea").count(), 2);
  assert.match(await body(), /importa el mismo CSV/);
  console.log(JSON.stringify({ requests, errors, problems }).slice(0, 2500));
  assert.deepEqual([errors, requests, problems], [[], [], []]);
  console.log(
    "PASS · 12 combinaciones del ensayo, filtros, CSV, cuaderno, persistencia, descargas y vistas adaptables",
  );
} finally {
  await browser.close();
}
