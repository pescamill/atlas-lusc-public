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
  /indexedDB|fetch\(|XMLHttpRequest|sendBeacon|SU2C_DATA|\.xlsx|Harmonized_SU2C_|SU2CLC[0-9]+/,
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
      [
        ...document.querySelectorAll(
          "nav,button,h1,h2,a,table,div:not(#feedback,#selection-status),p,ol,span,li,.panel",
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
  await p.waitForSelector("#ready");
  assert.match(await p.innerText("#ready"), /0 de 14/);
  await audit();
  for (const w of [320, 390, 768, 1024, 1440]) await screen("investigar", w);

  await p.click('a[href="#persistencia"]');
  assert.match(await p.innerText("#trial30"), /95/);
  const get30 = async (id) => {
    const [dl] = await Promise.all([p.waitForEvent("download"), p.click(id)]);
    return readFile(await dl.path(), "utf8");
  };
  const public30 = await get30("#public30");
  assert.match(public30, /selected\/s13,retained,48/);
  assert.doesNotMatch(public30, /CGLU|row_id|xlsx|CDR3/);
  await p.locator("#trial30 summary").click();
  await p.locator("#coverage30").press("End");
  assert.match(await p.innerText("#range30"), /entre 6 y 6/);
  await audit();
  for (const w of [320, 390, 768, 1024, 1440]) await screen("persistencia", w);
  await p.click('[data-pv="case30"]');
  assert.match(await p.innerText("#case30"), /48 de 48/);
  await p.click('[data-floor30="tenth"]');
  assert.match(await p.innerText("#sensitivity30"), /25 de 32/);
  await p.locator("#case30 summary").click();
  await audit();
  for (const w of [320, 390, 768, 1024, 1440]) await screen("semanas", w);
  await p.click('[data-pv="lab30"]');
  await p.click("#demo30");
  assert.match(await p.innerText("#result30"), /28 personas/);
  assert.match(await p.innerText("#result30"), /AUC 0,63/);
  assert.match(await get30("#out30"), /sintetico,persistence\/effect,auc,/);
  await audit();
  for (const w of [320, 390, 768, 1024, 1440]) await screen("local30", w);
  await p.click("#clear30");
  const synthetic30 = (await import("../src/clearance.ts")).simulation.replace("\n1,IV", "\n991212,IV");
  await p.setInputFiles("#file30", {
    name: "mock30.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(synthetic30),
  });
  await p.click("#run30");
  await p.waitForSelector("#out30");
  const result30 = await get30("#out30");
  assert.match(result30, /local,counts,eligible,28/);
  assert.doesNotMatch(result30, /mock30|991212|row_id/);
  await p.setInputFiles("#file30", {
    name: "wrong.csv",
    mimeType: "text/csv",
    buffer: Buffer.from("wrong"),
  });
  assert.equal(await p.innerText("#result30"), "");
  await p.click("#run30");
  await p.waitForSelector("#result30:not(:empty)");
  assert.match(await p.innerText("#result30"), /plantilla/);
  await p.click("#clear30");
  assert.equal(await p.inputValue("#file30"), "");
  await p.click('[data-pv="report30"]');
  assert.match(await p.innerText("#report30"), /Seis respuestas/);
  await audit();
  for (const w of [320, 390, 768, 1024, 1440]) await screen("informe30", w);
  await p.click("nav [data-act=discover]");
  await p.click('a[href="#memoria"]');
  assert.match(await p.innerText("#dna25"), /7 de 13 casos/);
  const get25 = async (id) => {
    const [dl] = await Promise.all([p.waitForEvent("download"), p.click(id)]);
    return readFile(await dl.path(), "utf8");
  };
  const pub25 = await get25("#public25");
  assert.match(pub25, /ito\/both,paired,2/);
  assert.doesNotMatch(pub25, /CGLU|row_id|xlsx/);
  await p.click('[data-tcr25="benefit"]');
  assert.match(await p.innerText("#changes25"), /0,277/);
  await audit();
  for (const w of [320, 390, 768, 1024, 1440]) await screen("memoria", w);
  await p.click('[data-memview="tcell25"]');
  assert.match(await p.innerText("#ito25"), /16,910/);
  await p.click('[data-group25="both"]');
  assert.match(await p.innerText("#ito25"), /3 personas · 2/);
  await p.click('[data-group25="squamous"]');
  await p.click('[data-time25="label"]');
  assert.match(await p.innerText("#ito25"), /39,686/);
  await audit();
  for (const w of [320, 390, 768, 1024, 1440]) await screen("clones", w);
  await p.click('[data-memview="tls25"]');
  assert.match(await p.innerText("#tls25"), /5\/8/);
  await audit();
  for (const w of [320, 390, 768, 1024, 1440]) await screen("madurez", w);
  await p.click('[data-memview="lab25"]');
  await p.click("#demo25");
  assert.match(await p.innerText("#result25"), /17 con aclaramiento/);
  const simulated = await get25("#out25");
  assert.match(simulated, /sintetico,retained,long,10/);
  assert.doesNotMatch(simulated, /row_id|tracked_tcr/);
  await audit();
  for (const w of [320, 390, 768, 1024, 1440]) await screen("local25", w);
  await p.fill("#neo25", "60");
  assert.equal(await p.innerText("#result25"), "");
  const sample = (await import("../src/longitudinal.ts")).example.replace("\n1,IV", "\n990231,IV");
  await p.setInputFiles("#file25", {
    name: "mock25.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(sample),
  });
  await p.click("#run25");
  await p.waitForSelector("#out25");
  const result25 = await get25("#out25");
  assert.match(result25, /local,counts,eligible,32/);
  assert.doesNotMatch(result25, /mock25|990231|row_id/);
  await p.click("#clear25");
  assert.equal(await p.inputValue("#file25"), "");
  assert.equal(await p.innerText("#result25"), "");
  await p.click("nav [data-act=discover]");
  await p.click('a[href="#inmunidad"]');
  assert.match(await p.innerText("#tls24"), /3 de 5 personas/);
  await p.locator("#split24").press("End");
  assert.match(await p.innerText("#bounds24"), /3 con densidad alta y 0/);
  await audit();
  for (const w of [320, 390, 768, 1024, 1440]) await screen("inmunidad", w);
  const get24 = async (id) => {
    const [dl] = await Promise.all([p.waitForEvent("download"), p.click(id)]);
    return readFile(await dl.path(), "utf8");
  };
  const pub24 = await get24("#public24");
  assert.match(pub24, /Peyraud\/s5,responsesBoth,3/);
  assert.match(pub24, /Visium\/scores\/rich_t_1,positive,14/);
  assert.doesNotMatch(pub24, /hipotético|.xlsx|row_id/);
  await p.click('[data-iview="region24"]');
  assert.match(await p.innerText("#scores24"), /14 de 16/);
  await p.click('[data-ring24="second"]');
  await p.click('[data-area24="gap"]');
  assert.match(await p.innerText("#scores24"), /0,004/);
  await p.click('[data-near24="5"]');
  assert.match(await p.innerText("#cells24"), /16 muestras/);
  await screen("region24", 320);
  await audit();
  await p.click('[data-iview="pfs24"]');
  assert.match(await p.innerText("#outcomes24"), /8 superaron 730/);
  await p.click('[data-group24="negative"]');
  assert.match(await p.innerText("#outcomes24"), /No hay contraste/);
  await p.click('[data-time24="one"]');
  await p.click('[data-group24="clonal"]');
  assert.match(await p.innerText("#outcomes24"), /9 superaron 365/);
  await screen("pfs24", 320);
  await audit();
  await p.click('[data-iview="test24"]');
  await p.click("#demo24");
  assert.match(await p.innerText("#result24"), /27,3 puntos/);
  await screen("durable24", 320);
  await audit();
  assert.match(await get24("#out24"), /sintetico,counts,total,48/);
  const header24 = await get24("#template24");
  const input24 =
    header24 +
    Array.from(
      { length: 24 },
      (_, i) =>
        `${864321 + i},IV,0,1,407,,PR,${i < 6 ? 30 : 12},1,,LUSC,1,,,65,,,,${i % 2},${i % 4 < 2 ? 35 : 10},5,1`,
    ).join("\n");
  await p
    .locator("#file24")
    .setInputFiles({ name: "privado24.csv", mimeType: "text/csv", buffer: Buffer.from(input24) });
  await p.fill("#neo24", "60");
  await p.fill("#caf24", "15");
  assert.equal(await p.innerText("#result24"), "");
  await p.click("#run24");
  await p.waitForSelector("#out24");
  const out24 = await get24("#out24");
  assert.match(out24, /local,counts,linked,24/);
  assert.doesNotMatch(
    out24 + JSON.stringify(await context.storageState()) + p.url(),
    /864321|privado24|row_id/,
  );
  await p.fill("#neo24", "80");
  assert.equal(await p.innerText("#result24"), "");
  await p.click("#run24");
  await p.getByText(/La exportación requiere/).waitFor();
  assert.equal(await p.locator("#out24").count(), 0);
  await p.click("#clear24");
  await p.click("nav [data-act=discover]");
  await p.click('a[href="#interaccion"]');
  assert.match(await p.innerText("#draw23"), /0,158/);
  await audit();
  for (const w of [320, 390, 768, 1024, 1440]) await screen("interaccion", w);
  const get23 = async (id) => {
    const [dl] = await Promise.all([p.waitForEvent("download"), p.click(id)]);
    return readFile(await dl.path(), "utf8");
  };
  const pub23 = await get23("#public23");
  assert.match(pub23, /Visium\/nrOrder\/measures\/ring1,maxP,0.157692/);
  assert.match(pub23, /SU2C\/high\/validation\/brier,product,0.185719/);
  await p.click('[data-ring="ring2"]');
  assert.match(await p.innerText("#draw23"), /0,267/);
  await p.click('[data-ring="localEnrichment"]');
  assert.match(await p.innerText("#draw23"), /0,601/);
  await p.click('[data-pairview="prediction23"]');
  assert.match(await p.innerText("#clinical23"), /0,1857/);
  await p.click('[data-burdenlevel="lower"]');
  assert.match(await p.innerText("#clinical23"), /14 progresiones/);
  await screen("prediction23", 320);
  await audit();
  await p.click('[data-pairview="local23"]');
  await p.click("#demo23");
  assert.match(await p.innerText("#result23"), /30,0 puntos/);
  await screen("local23", 320);
  await audit();
  assert.match(await get23("#out23"), /sintetico,counts,total,80/);
  const header23 = await get23("#template23");
  const input23 =
    header23 +
    Array.from(
      { length: 24 },
      (_, i) =>
        `${761239 + i},IV,0,1,407,,${i < 6 ? "PD" : "SD"},,,,LUSC,1,,,65,,,,${i % 2 ? 20 : 80},${i % 4 < 2 ? 35 : 10},5,1`,
    ).join("\n");
  await p
    .locator("#file23")
    .setInputFiles({ name: "privado23.csv", mimeType: "text/csv", buffer: Buffer.from(input23) });
  for (const [id, v] of [
    ["neo", "55"],
    ["hla", "50"],
    ["caf", "15"],
  ])
    await p.fill(`#${id}23`, v);
  assert.equal(await p.innerText("#result23"), "");
  await p.click("#run23");
  await p.waitForSelector("#out23");
  const out23 = await get23("#out23");
  assert.match(out23, /local,counts,linked,24/);
  assert.doesNotMatch(
    out23 + JSON.stringify(await context.storageState()) + p.url(),
    /761239|privado23|row_id/,
  );
  await p.fill("#caf23", "40");
  assert.equal(await p.innerText("#result23"), "");
  await p.click("#run23");
  await p.getByText(/Sin estimación ni exportación/).waitFor();
  assert.equal(await p.locator("#out23").count(), 0);
  await p.click("#clear23");
  await p.click("nav [data-act=discover]");
  await p.click('a[href="#mecanismos"]');
  assert.match(await p.innerText("#xdraw"), /7 con progresión y 29/);
  await audit();
  for (const w of [320, 390, 768, 1024, 1440]) await screen("mecanismos", w);
  const get22 = async (id) => {
    const [dl] = await Promise.all([p.waitForEvent("download"), p.click(id)]);
    return readFile(await dl.path(), "utf8");
  };
  await p.getByText("¿Influye la composición de los grupos?").click();
  assert.match(await p.innerText("#xdraw"), /7 con progresión frente a 20/);
  const report22 = await get22("#xpublic");
  assert.match(report22, /SU2C_RNA_high\/tgf_beta,delta,0.399015/);
  assert.match(report22, /TRACERx\/both,regions,6/);
  await p.click('[data-xlevel="low"]');
  assert.match(await p.innerText("#xdraw"), /14 con progresión y 16/);
  await p.click('[data-xlevel="difference"]');
  assert.match(await p.innerText("#xdraw"), /0,36/);
  await p.click('[data-xview="dna22"]');
  assert.match(await p.innerText("#xgenes"), /1\/11 frente a 38\/144/);
  await p.click('[data-xdna="squamous"]');
  assert.match(await p.innerText("#xgenes"), /Sin contraste/);
  await screen("dna22", 320);
  await audit();
  await p.click('[data-xview="space22"]');
  assert.match(await p.innerText("#space22"), /19,5 %/);
  await screen("space22", 320);
  await audit();
  await p.click('[data-xview="lab22"]');
  await p.click("#xdemo");
  assert.match(await p.innerText("#xresult"), /7 con progresión y 10/);
  await screen("lab22", 320);
  await audit();
  assert.match(await get22("#xout"), /sintetico,counts,total,18/);
  assert.equal(await get22("#xplan"), await readFile("KEYNOTE-407-mechanisms.txt", "utf8"));
  const header22 = await get22("#xtemplate");
  const input22 =
    header22 +
    Array.from(
      { length: 12 },
      (_, i) =>
        `${957312 + i},IV,0,1,407,,${i < 6 ? "PD" : "SD"},,,,LUSC,1,,,65,,,,100,${i < 6 ? 1 : 2},100,3,80,25,1`,
    ).join("\n");
  await p
    .locator("#xfile")
    .setInputFiles({ name: "reservado.csv", mimeType: "text/csv", buffer: Buffer.from(input22) });
  await p.fill("#xcut", "60");
  assert.equal(await p.innerText("#xresult"), "");
  await p.click("#xrun");
  await p.waitForSelector("#xout");
  const out22 = await get22("#xout");
  assert.match(out22, /local,effects\/excluded,delta,1/);
  assert.doesNotMatch(
    out22 + JSON.stringify(await context.storageState()) + p.url(),
    /957312|reservado|row_id/,
  );
  await p.click("#xclear");
  assert.equal(await p.innerText("#xresult"), "");
  await p.click("nav [data-act=discover]");
  await p.click('a[href="#resistencia"]');
  assert.match(await p.innerText("#rtrial"), /16\/28/);
  await audit();
  for (const w of [320, 390, 768, 1024, 1440]) await screen("resistencia", w);
  await p.click('[data-rtps="all"]');
  assert.match(await p.innerText("#rtrial"), /31\/79/);
  await p.click('[data-rview="tissue21"]');
  assert.match(await p.innerText("#rtissue"), /28,4 puntos/);
  await p.click('[data-rpd="both"]');
  assert.match(await p.innerText("#rtissue"), /39\/63/);
  await screen("tissue21", 320);
  await audit();
  await p.click('[data-rview="rna21"]');
  assert.match(await p.innerText("#rna21"), /0,826/);
  await screen("rna21", 320);
  await audit();
  const [rvpub] = await Promise.all([p.waitForEvent("download"), p.click("#rpublic")]);
  const results21 = await readFile(await rvpub.path(), "utf8");
  assert.match(results21, /KEYNOTE_407_negative\/high,response,16/);
  assert.match(results21, /SU2C_high\/result,delta,0.1133/);
  const [rvplan] = await Promise.all([p.waitForEvent("download"), p.click("#rsap")]);
  assert.equal(
    await readFile(await rvplan.path(), "utf8"),
    await readFile("KEYNOTE-407-validation.txt", "utf8"),
  );
  await p.click('[data-rview="local21"]');
  await p.click("#rdemo");
  assert.match(await p.innerText("#rresult"), /29,2 puntos/);
  await screen("local21", 320);
  await audit();
  const [rvtemplate] = await Promise.all([p.waitForEvent("download"), p.click("#rperson")]);
  const rvheader = await readFile(await rvtemplate.path(), "utf8");
  const rvcsv =
    rvheader +
    Array.from(
      { length: 12 },
      (_, i) =>
        `${985219 + i},IV,0,1,407,,${i % 3 ? "PR" : "PD"},,,,LUSC,1,,,61,,,,100,${i < 6 ? 1 : 3},100,2`,
    ).join("\n");
  await p
    .locator("#rfile")
    .setInputFiles({ name: "confidencial.csv", mimeType: "text/csv", buffer: Buffer.from(rvcsv) });
  await p.fill("#rcut", "51");
  assert.equal(await p.innerText("#rresult"), "");
  await p.click("#rrun");
  await p.waitForSelector("#rout");
  assert.match(await p.innerText("#rresult"), /12 vinculadas/);
  const [rvc] = await Promise.all([p.waitForEvent("download"), p.click("#rout")]);
  const rvtext = await readFile(await rvc.path(), "utf8");
  assert.match(rvtext, /local,407_high\/effect,delta,0/);
  assert.doesNotMatch(
    rvtext + JSON.stringify(await context.storageState()) + p.url(),
    /985219|confidencial/,
  );
  await p.click("#rclear");
  assert.equal(await p.innerText("#rresult"), "");
  await p.click("nav [data-act=discover]");
  await p.click('a[href="#espacial"]');
  assert.match(await p.innerText("#spdraw"), /7 de 11/);
  assert.match(await p.innerText("#spdraw"), /52,8/);
  await audit();
  for (const w of [320, 390, 768, 1024, 1440]) await screen("espacial", w);
  await p.click('[data-spset="hla"]');
  assert.match(await p.innerText("#spdraw"), /6 de 9/);
  await p.click("#spdraw summary");
  await p.click(".spborder summary");
  await screen("spdetalle", 320);
  await p.click('[data-spview="cell"]');
  assert.match(await p.innerText("#spcell"), /0,6630/);
  await p.click('[data-spk="20"]');
  assert.match(await p.innerText("#spcell"), /0,7941/);
  await screen("spcell", 320);
  await audit();
  await p.click('[data-spview="clinical"]');
  assert.match(await p.innerText("#spclinical"), /3,62 vs. 0,00/);
  await p.click('[data-spcomp="1"]');
  assert.match(await p.innerText("#spclinical"), /4,85 vs. 0,00/);
  await p.click('[data-spneg="negative"]');
  assert.match(await p.innerText("#spmarginal"), /0–100,0/);
  await screen("spclinical", 320);
  await audit();
  const [spcsv] = await Promise.all([p.waitForEvent("download"), p.click("#spout")]);
  const sptext = await readFile(await spcsv.path(), "utf8");
  assert.match(sptext, /Queensland/);
  assert.match(sptext, /Lung-MAP/);
  assert.ok(
    sptext
      .trim()
      .split("\n")
      .every((line) => line.split(",").length === 4),
  );
  await p.click('[data-spview="lab"]');
  await p.click("#spdemo");
  assert.match(await p.innerText("#splocal"), /28 de 32/);
  await screen("sptest", 320);
  await audit();
  const [synth] = await Promise.all([p.waitForEvent("download"), p.click("#spexport")]);
  assert.match(await readFile(await synth.path(), "utf8"), /sintetico,triple_lo/);
  const spinput = async (id, template, make) => {
    const [d] = await Promise.all([p.waitForEvent("download"), p.click(template)]);
    const header = await readFile(await d.path(), "utf8");
    await p.locator(id).setInputFiles({
      name: "reservado.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(header + Array.from({ length: 10 }, (_, i) => make(993411 + i, i)).join("\n")),
    });
  };
  await spinput(
    "#sppanel",
    "#sppt",
    (n, i) => `${n},IV,0,1,407,,PR,${i < 5 ? "25,0" : "24,1"},,LUSC,1,,,${i},,,`,
  );
  assert.equal(await p.innerText("#splocal"), "");
  await spinput("#spregions", "#sprt", (n, i) => `${n},1,1,1,2,10,2,${i}`);
  await p.click("#sprun");
  await p.waitForSelector("#spexport");
  assert.match(await p.innerText("#splocal"), /10 de 10/);
  const [spagg] = await Promise.all([p.waitForEvent("download"), p.click("#spexport")]);
  const spresult = await readFile(await spagg.path(), "utf8");
  assert.match(spresult, /local,neo_delta,-1/);
  assert.doesNotMatch(
    spresult + JSON.stringify(await context.storageState()) + p.url(),
    /993411|reservado/,
  );
  await p.click("#spclear");
  assert.equal(await p.innerText("#splocal"), "");
  await p.click("nav [data-act=discover]");
  await p.click('a[href="#conjunto"]');
  await p.waitForSelector("#jresult .jrows");
  assert.match(await p.innerText("#jresult"), /6 respuestas completas/);
  await p.selectOption("#jscope", "flagged");
  assert.match(await p.innerText("#jresult"), /insuficiente/);
  await p.selectOption("#jscope", "negative");
  await p.selectOption("#jsource", "cm");
  assert.match(await p.innerText("#jresult"), /Falta el TPS/);
  await p.selectOption("#jscope", "sq");
  await p.selectOption("#jsource", "su");
  assert.match(await p.innerText("#jresult"), /5 respuestas completas/);
  await p.selectOption("#jsource", "moscow");

  await audit();
  for (const w of [320, 390, 768, 1024, 1440]) await screen("conjunto", w);
  const [jstudy] = await Promise.all([p.waitForEvent("download"), p.click("#jout")]);
  const publicCsv = await readFile(await jstudy.path(), "utf8");
  assert.equal(publicCsv.trim().split("\n").length, 31);
  assert.match(publicCsv, /Sin TPS/);
  const [jrequest] = await Promise.all([p.waitForEvent("download"), p.click("#jrequest")]);
  assert.match(await readFile(await jrequest.path(), "utf8"), /phs003412/);
  const [jt] = await Promise.all([p.waitForEvent("download"), p.click("#jtemplate")]);
  const jointHeader = await readFile(await jt.path(), "utf8");
  const filesFor = (start) => ({
    name: "privado.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(
      jointHeader +
        Array.from(
          { length: 10 },
          (_, i) => `${start + i},IV,0,1,407,,PR,${i < 5 ? "26,0" : "24,1"},,LUSC,1,,,${i},${i},,`,
        ).join("\n"),
    ),
  });
  await p.locator("#jfiles").setInputFiles([filesFor(775200), filesFor(775300)]);
  await p.waitForSelector("#jexport");
  assert.equal(await p.locator("#jlocal .jrows").count(), 2);
  await audit();
  await screen("jointlocal", 320);
  const [jagg] = await Promise.all([p.waitForEvent("download"), p.click("#jexport")]);
  const agg = await readFile(await jagg.path(), "utf8");
  assert.match(agg, /Cohorte B/);
  assert.doesNotMatch(agg + JSON.stringify(await context.storageState()), /775200|775300|privado.csv/);
  await p.locator("#jfiles").setInputFiles([filesFor(775200), filesFor(775200)]);
  await p.waitForFunction(() => document.querySelector("#jlocal").textContent.includes("compartidas"));
  assert.equal(await p.locator("#jexport").count(), 0);
  await p.click("#jclear");
  assert.equal(await p.innerText("#jlocal"), "");
  await p.click("nav [data-act=discover]");
  await p.click('a[href="#molecular"]');
  await p.waitForSelector("#mresults .mrow");
  assert.match(await p.innerText("#mresults"), /86,50 \/ 57,00/);
  await p.click('[data-pop="nsclc"]');
  assert.match(await p.innerText("#mresults"), /137,00 \/ 34,00/);
  await p.click('[data-pop="rest"]');
  assert.match(await p.innerText("#mresults"), /149,00 \/ 28,00/);
  await p.click('[data-pop="negative"]');
  assert.match(await p.innerText("#mresults"), /Comparación insuficiente/);
  await p.selectOption("#mend", "responders");
  assert.match(await p.innerText("#mresults"), /730/);
  await p.selectOption("#mend", "bor");
  await p.selectOption("#mpop", "lusc");

  await audit();
  for (const w of [320, 390, 768, 1024, 1440]) await screen("molecular", w);
  const [mout] = await Promise.all([p.waitForEvent("download"), p.click("#mout")]);
  const allM = (await readFile(await mout.path(), "utf8")).trim().split("\n");
  assert.equal(allM.length, 136);
  assert.ok(allM.every((row) => row.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).length === 32));
  const [mt] = await Promise.all([p.waitForEvent("download"), p.click("#mtemplate")]);
  const mh = await readFile(await mt.path(), "utf8");
  const mf =
    mh +
    Array.from(
      { length: 10 },
      (_, i) => `${980700 + i},IV,0,1,407,,PR,${i < 5 ? "25,0" : "24,1"},1,LUSC,1,${i + 10},,,,,`,
    ).join("\n");
  const openPanel = async (text) =>
    p
      .locator("#mfile")
      .setInputFiles({ name: "ficticio.csv", mimeType: "text/csv", buffer: Buffer.from(text) });
  await openPanel(mf);
  await p.waitForSelector("#mexport");
  await audit();
  await screen("mcohorte", 320);
  const [mo] = await Promise.all([p.waitForEvent("download"), p.click("#mexport")]);
  const panelExport = await readFile(await mo.path(), "utf8");
  assert.match(panelExport, /delta_Cliff/);
  assert.doesNotMatch(panelExport + JSON.stringify(await context.storageState()), /98070|ficticio/);
  await openPanel(mf.replace("980701", "980700"));
  await p.waitForFunction(() => document.querySelector("#mlocal").textContent.includes("repetido"));
  assert.equal(await p.locator("#mexport").count(), 0);
  await p.click("#mclear");
  assert.equal(await p.innerText("#mlocal"), "");
  await p.click("nav [data-act=discover]");
  await p.click('a[href="#duracion"]');
  await p.waitForSelector("#lstrict");
  assert.equal(await p.innerText("#lstrict"), "6–14");
  assert.equal(await p.innerText("#lrisk"), "7–14");

  await audit();
  for (const w of [320, 390, 768, 1024, 1440]) await screen("duracion", w);
  const [limits] = await Promise.all([p.waitForEvent("download"), p.click("#lout")]);
  assert.equal((await readFile(await limits.path(), "utf8")).trim().split("\n").length, 33);
  const [request] = await Promise.all([p.waitForEvent("download"), p.click("#lrequest")]);
  assert.match(await readFile(await request.path(), "utf8"), /NCT02775435/);

  await p.selectOption("#lassume", "3");
  assert.equal(await p.innerText("#lstrict"), "6–31");
  await p.selectOption("#larm", "1");
  assert.equal(await p.innerText("#lstrict"), "2–10");
  await p.click("nav [data-act=discover]");
  await p.click("nav [data-act=pathology]");

  await p.click('a[href="#papel"]');
  await p.waitForSelector("#sheadline");
  assert.match(await p.innerText("#sheadline"), /173 de 202/);
  await p.selectOption("#ssource", "1");
  assert.match(await p.innerText("#sheadline"), /183 de 202/);
  await p.selectOption("#sfield", "4");
  await p.selectOption("#starget", "all");
  assert.match(await p.innerText("#sheadline"), /462 anotaciones/);

  await audit();
  for (const w of [320, 390, 768, 1440]) await screen("papel", w);
  const ref = Buffer.from(
    await p.locator("#stemplate").evaluate((c) => c.toDataURL().split(",")[1]),
    "base64",
  );
  await p.setInputFiles("#sfile", { name: "public-sheet.png", mimeType: "image/png", buffer: ref });
  await p.waitForSelector("#sedit");
  assert.match(await p.innerText("#sstatus"), /9 campos alineados/);
  await p.click("#sredo");
  assert.ok(await p.isHidden("#sresults"));
  const camera = p.locator("#scamera");
  const bounds = await camera.boundingBox();
  for (const [x, y] of [
    [20, 20],
    [580, 20],
    [580, 580],
    [20, 580],
  ])
    await camera.click({ position: { x: (x * bounds.width) / 600, y: (y * bounds.height) / 600 } });
  await p.waitForSelector("#sresults");
  const [paperExport] = await Promise.all([p.waitForEvent("download"), p.click("#scsv")]);
  const measurements = await readFile(await paperExport.path(), "utf8");
  assert.equal(measurements.trim().split("\n").length, 31);
  assert.doesNotMatch(measurements, /public-sheet|base64/);
  await p.click("#sclose");
  assert.ok(await p.isHidden("#sedit"));
  await p.click("nav [data-act=pathology]");
  await p.click("a.quicklink");
  await p.click("#qdemo");
  assert.equal(await p.locator("#qfields article").count(), 2);
  assert.equal(await p.inputValue("#qscale"), "photo");
  assert.match(await p.innerText("#qfields"), /Persistentes por/);
  assert.match(await p.innerText("#qfields"), /al quitar 5 % y 10 %/);
  await p.selectOption("#qquality", "blur");
  assert.match(await p.innerText("#qscores"), /0,67/);
  await p.selectOption("#qscale", "20x");
  assert.match(await p.innerText("#qfields"), /Posibles linfocitos/);

  await audit();
  await screen("estructuras", 390);
  const [struct] = await Promise.all([p.waitForEvent("download"), p.click("#qmeasure")]);
  const exported = await readFile(await struct.path(), "utf8");
  assert.match(exported, /0.50 um/);
  assert.doesNotMatch(exported, /data:image/);
  await p.selectOption("#qscale", "photo");

  await audit();
  for (const w of [320, 390, 768, 1440]) await screen("foto", w);
  await p.click("[data-qmode='0']");
  const photo = Buffer.from(
    await p
      .locator(".qstage canvas")
      .first()
      .evaluate((c) => c.toDataURL().split(",")[1]),
    "base64",
  );
  await p.click("[data-qmode='2']");
  await p.click("#qedit");
  await audit();
  await screen("recorte", 320);
  for (const k of ["x", "y", "w", "h"]) await p.fill("#q" + k, k === "x" || k === "y" ? "0" : "42");
  await p.click("#qapply");
  assert.match(await p.innerText(".qalert"), /64 píxeles/);
  await p.setInputFiles("#qfile", { name: "private-example.png", mimeType: "image/png", buffer: photo });
  await p.waitForSelector(".qresult");
  assert.equal(await p.locator("#qfields article").count(), 1);
  assert.equal(await p.inputValue("#qscale"), "photo");
  const [pointsFile] = await Promise.all([p.waitForEvent("download"), p.click("#qmeasure")]);
  const pointsCsv = await readFile(await pointsFile.path(), "utf8");
  assert.doesNotMatch(pointsCsv, /private-example|base64/);
  assert.match(pointsCsv, /Puntos sin identidad celular/);
  const [colorFile] = await Promise.all([p.waitForEvent("download"), p.click("#qcsv")]);
  const output = await readFile(await colorFile.path(), "utf8");
  assert.match(output, /Imagen local/);
  assert.doesNotMatch(output, /private-example|base64|image\/png/);
  assert.ok(!JSON.stringify(await context.storageState()).includes("private-example"));
  await p.click("#qclose");
  assert.ok(await p.isHidden("#qwork"));
  await p.click("nav [data-act=pathology]");
  assert.equal(await p.innerText("#pmedian"), "3.16 %");
  await p.click("[data-radius='25']");
  assert.equal(await p.innerText("#pmedian"), "1.19 %");
  await audit();
  for (const w of [320, 390, 851, 1024, 1440]) await screen("patologia", w);
  await p.click("[data-path=lab]");
  await audit();
  for (const w of [320, 390, 1024, 1440]) await screen("region", w);
  const tile = await p.locator("#tissue").screenshot();
  await p.fill("#mpp", "0.5");
  await p
    .locator("#rawslide")
    .setInputFiles({ name: "fiction.png", mimeType: "image/png", buffer: tile });
  await p.waitForSelector("#manual");
  for (const [x, y] of [
    [16, 20],
    [145, 27],
    [125, 150],
  ])
    await p.locator("#tissue").click({ position: { x, y } });
  await p.click("#apply");
  await p.selectOption("#classpick", "5");
  for (const [x, y] of [
    [100, 20],
    [230, 22],
    [180, 105],
  ])
    await p.locator("#tissue").click({ position: { x, y } });
  await p.click("#apply");
  const [maskDownload] = await Promise.all([p.waitForEvent("download"), p.click("#save-mask")]);
  const maskBuffer = await readFile(await maskDownload.path());
  const previous = await p.innerText("#spatial");
  assert.match(previous, /100.00 %/);
  await p.locator("#mask").setInputFiles({ name: "map.png", mimeType: "image/png", buffer: maskBuffer });
  await p.waitForFunction(() => document.querySelector("#vertices").textContent.includes("0 polígonos"));
  assert.equal(await p.innerText("#spatial"), previous);
  await p.click("[data-path=compare]");
  await audit();
  await screen("cruce", 320);
  await p.fill("#mpp", "0.5");
  const paired =
    "row_id,stage,tps_pct,line,regimen,smoking,response,dor_months,dor_event,tmb_available\n803812,IV,0,1,407,,PR,36,1,0\n2,IV,0,1,407,,PR,24,0,1";
  await p
    .locator("#clinical")
    .setInputFiles({ name: "test.csv", mimeType: "text/csv", buffer: Buffer.from(paired) });
  await p
    .locator("#masks")
    .setInputFiles({ name: "803812_1.png", mimeType: "image/png", buffer: maskBuffer });
  await p.click("#runpath");
  await p.waitForSelector("#paired .tally");
  assert.match(await p.innerText("#paired"), /Censura hasta 24 meses\s*1/);
  const [pathFile] = await Promise.all([p.waitForEvent("download"), p.click("#path-export")]);
  assert.doesNotMatch(await readFile(await pathFile.path(), "utf8"), /803812/);
  assert.ok(!JSON.stringify(await context.storageState()).includes("803812"));
  await p.click("nav [data-act=discover]");
  await p.selectOption("#question", "coverage");
  assert.match(await p.innerText("#ready"), /2 de 14/);
  await p.check("#needtmb");
  assert.match(await p.innerText("#ready"), /1 de 14/);
  await p.uncheck("#needtmb");
  await p.click("[data-mode=index]");
  await p.fill("#words", "NCT03631199");
  await p.click("[data-mark=NCT03631199]");
  await p.check("#marked");
  assert.match(await p.innerText("#hits"), /DOR publicada/);
  await audit();
  for (const w of [320, 390, 768, 1440]) await screen("buscar", w);
  const [fileList] = await Promise.all([p.waitForEvent("download"), p.click("[data-engine=export]")]);
  const exportText = await readFile(await fileList.path(), "utf8");
  assert.match(exportText, /NCT03631199/);
  assert.doesNotMatch(exportText, /NCT04956692/);
  await p.click("[data-mode=file]");
  await audit();
  await p.click("[data-act=import]");
  const synthetic =
    "row_id,stage,tps_pct,line,regimen,smoking,response,dor_months,dor_event,tmb_available\n111,IV,0,1,407,,PR,30,0,1";
  await p
    .locator("#file")
    .setInputFiles({ name: "fiction.csv", mimeType: "text/csv", buffer: Buffer.from(synthetic) });
  await p.waitForSelector(".registry .tally");
  assert.match(await p.innerText(".tally"), /Duración observada > 24 meses\s*1/);
  await p.click("[data-act=forget]");
  await p.click("nav [data-act=trial]");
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
      await p.click('[data-act="export"]');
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
  await p.click("[data-act=project]");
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
  await p.click('[data-act="export"]');
  await p.click('[data-act="print"]');
  const print = await p.locator(".print-report article").textContent();
  assert.ok(print.includes("Población completa") && print.includes("10.1200/JCO.22.01990"));
  await p.emulateMedia({ media: "print" });
  const pdf = await p.pdf({ preferCSSPageSize: true, printBackground: true });
  assert.equal(pdf.subarray(0, 5).toString(), "%PDF-");
  assert.equal(pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)?.length, 1);
  assert.deepEqual(issues, []);

  // Exercise the HTTPS application in an isolated browser, with no live service.
  const site = "https://pescamill.github.io/atlas-lusc-public/";
  const web = await context.newPage();
  web.setDefaultTimeout(5000);
  const requests = [];
  await web.route("**/*", (r) => {
    if (r.request().url() === site)
      return r.fulfill({ body: html, contentType: "text/html; charset=utf-8" });
    requests.push(r.request().url());
    return r.abort();
  });
  await web.goto(`${site}#cohortes`);
  await web.waitForSelector(".rates-table");
  assert.match(await web.innerText(".results"), /29 de 393/);
  await web.selectOption('[data-filter="tmb"]', "yes");
  assert.match(await web.innerText(".results"), /20 de 393/);
  await web.click('[data-act="export"]');
  const shared = await web.inputValue(".share input");
  assert.equal(shared, `${site}#cohortes?stage=IV&tmb=yes`);
  await web.keyboard.press("Escape");
  await web.click('[data-act="save"]');
  await web.fill("textarea", "Nota de prueba");
  await web.reload();
  assert.equal(await web.inputValue("textarea"), "Nota de prueba");
  await web.click("[data-open]");
  assert.equal(web.url(), shared);
  await web.click("[data-act=import]");
  const rows =
    "row_id,stage,tps_pct,line,regimen,smoking,response,dor_months,dor_event,tmb_available\n919919,IV,1,1,407,former,PR,25,1,1";
  await web
    .locator("#file")
    .setInputFiles({ name: "prueba.csv", mimeType: "text/csv", buffer: Buffer.from(rows) });
  await web.waitForSelector("[data-act=forget]");
  await web.selectOption('[data-filter="stage"]', "IV");
  assert.equal(web.url(), `${site}#archivo`);
  assert.equal((await web.evaluate(() => JSON.stringify(localStorage))).includes("919919"), false);
  await web.click('[data-act="export"]');
  assert.equal(await web.locator(".share").count(), 0);
  await web.keyboard.press("Escape");
  await web.click("[data-act=forget]");
  assert.equal(await web.locator("[data-act=local]").count(), 0);
  await web.goto(`${site}#cohortes?stage=constructor&tps=__proto__`);
  await web.getByText("77 de 393", { exact: true }).waitFor();
  assert.deepEqual(requests, []);
  console.log(
    "PASS · 12 enlaces y CSV, historial, PDF, cinco anchos, accesibilidad, cohortes, cuaderno y CSV sin envío.",
  );
} finally {
  await browser.close();
}
