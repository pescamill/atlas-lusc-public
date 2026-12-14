import { createServer } from "node:http";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, readFile, readdir } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import { evidence } from "../src/trial.ts";
import { csv } from "../src/notebook.ts";

const file = resolve("docs/index.html");
const url = pathToFileURL(file).href;

const html = await readFile(file, "utf8");
assert.deepEqual((await readdir("docs")).sort(), [".nojekyll", "index.html"]);
const js = html.match(/<script>([\s\S]+)<\/script>/)?.[1];
assert.ok(js);
assert.ok(html.includes(`'sha256-${createHash("sha256").update(js).digest("base64")}'`));
assert.doesNotMatch(
  js,
  /localStorage|indexedDB|fetch\(|XMLHttpRequest|sendBeacon|SU2C_DATA|\.xlsx|row_id|type="file"/,
);
const browser = await chromium.launch({ channel: "chrome" });
try {
  const context = await browser.newContext({ locale: "es-MX", offline: true, acceptDownloads: true });
  const p = await context.newPage();
  p.setDefaultTimeout(5000);
  const issues = [];
  p.on("pageerror", (e) => issues.push(e.message));
  p.on("request", (r) => {
    if (/^https?:/.test(r.url())) issues.push(r.url());
  });
  await mkdir(".local/visor", { recursive: true });
  async function screen(name, width) {
    await p.setViewportSize({ width, height: 900 });
    await p.evaluate(() => document.fonts.ready);
    const height = await p.evaluate(() => document.documentElement.scrollHeight);
    await p.setViewportSize({ width, height });
    assert.equal(await p.locator("header").count(), 1);
    const overflows = await p.evaluate(() =>
      [...document.querySelectorAll("nav,button,h1,h2,a,table,div:not(#feedback),p,ol,span,li,.panel")]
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
    if (overflows.length) issues.push({ name, width, overflows });
    await p.screenshot({ path: `.local/visor/${name}-${width}.png`, fullPage: false });
  }
  async function audit() {
    const results = await new AxeBuilder({ page: p })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    for (const v of results.violations) issues.push([v.id, v.nodes.map((n) => n.target)]);
  }
  await p.goto(url);
  await p.waitForSelector(".response");
  assert.equal(await p.locator("input,textarea,form,iframe").count(), 0);
  await audit();
  for (const w of [320, 390, 768, 1024, 1440]) await screen("inicio", w);
  for (const [g, n] of Object.entries({ total: 559, neg: 194, mid: 207, high: 146 })) {
    await p.click(`.segments [data-group="${g}"]`);
    for (const m of ["dor", "os", "pfs"]) {
      await p.click(`[data-metric="${m}"]`);
      assert.ok(p.url().endsWith(`#${g}/${m}`));
      assert.equal((await p.innerText(".count")).trim(), `${n} participantes`);
      if (m === "dor") assert.equal(await p.locator(".matrix circle").count(), n);
      else assert.equal(await p.locator(".bar").count(), 10);
      const [download] = await Promise.all([p.waitForEvent("download"), p.click('[data-act="csv"]')]);
      assert.equal(await readFile(await download.path(), "utf8"), csv([evidence(g, m)]));
      await p.reload();
      assert.equal(await p.getAttribute(".segments [aria-pressed=true]", "data-group"), g);
      assert.equal(await p.getAttribute(".tabs [aria-pressed=true]", "data-metric"), m);
    }
  }
  await screen("pfs", 390);
  await audit();
  await p.click("summary");
  await screen("tabla", 320);
  await p.click('nav [data-route="proyecto"]');
  await audit();
  assert.deepEqual(await p.locator(".counts b").allTextContents(), [
    "393",
    "77",
    "29",
    "16",
    "3",
    "2",
    "0",
  ]);
  for (const w of [320, 390, 768, 1024, 1440]) await screen("proyecto", w);
  await p.click(".comparison button");
  assert.match(await p.innerText(".explain"), /6 casos/);
  assert.doesNotMatch(await p.innerText(".duration"), /30,6/);
  await p.goBack();
  await p.waitForSelector(".comparison");
  await p.goForward();
  await p.waitForSelector(".explain");
  await p.click(".explain button");
  assert.match(await p.innerText(".duration"), /30,6/);
  await p.evaluate(() => {
    window.print = () => {};
  });
  await p.click('[data-act="pdf"]');
  const print = await p.locator(".print-report article").textContent();
  assert.ok(print.includes("Población completa") && print.includes("10.1200/JCO.22.01990"));
  await p.emulateMedia({ media: "print" });
  const pdf = await p.pdf({ preferCSSPageSize: true, printBackground: true });
  assert.equal(pdf.subarray(0, 5).toString(), "%PDF-");
  assert.equal(pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)?.length, 1);
  assert.deepEqual(issues, []);

  // Test the actual browser download against a loopback-only static server.
  const server = createServer((req, res) => {
    if (!["/atlas-lusc-public/", "/atlas-lusc-public/index.html"].includes(req.url)) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }).end(html);
  });
  await new Promise((ok, fail) => server.once("error", fail).listen(0, "127.0.0.1", ok));
  try {
    const site = `http://127.0.0.1:${server.address().port}/atlas-lusc-public/`;
    const web = await browser.newPage({ acceptDownloads: true });
    web.setDefaultTimeout(5000);
    await web.goto(site);
    const [offline] = await Promise.all([web.waitForEvent("download"), web.click("footer [download]")]);
    assert.equal(await readFile(await offline.path(), "utf8"), html);
    await web.close();
  } finally {
    server.close();
  }
  console.log(
    "PASS · visor sin red, 12 selecciones y CSV, historial, PDF, proyecto, descarga, accesibilidad y 5 anchos.",
  );
} finally {
  await browser.close();
}
