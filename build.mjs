import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { build } from "esbuild";

const mode = process.argv[2];
if (mode && mode !== "--visor") throw Error("Modo desconocido");
const visor = mode === "--visor";
const output = visor ? "docs/index.html" : "ATLAS LUSC.html";
const define = {};
if (!visor) {
  const data = JSON.parse(
    execFileSync("python3", ["auditoria/su2c.py", "--json"], { encoding: "utf8" }),
  );
  define.SU2C_DATA = JSON.stringify(data);
}
const bundle = await build({
  entryPoints: [visor ? "src/visor.ts" : "src/app.ts"],
  bundle: true,
  minify: true,
  write: false,
  metafile: true,
  format: "iife",
  target: "es2022",
  define,
});
if (visor) {
  // The online entry point is built without the local app or any cohort.
  const allowed = new Set([
    "src/visor.ts",
    "src/trial.ts",
    "src/view.ts",
    "src/print.ts",
    "src/notebook.ts",
  ]);
  for (const input of Object.keys(bundle.metafile.inputs)) {
    if (!allowed.has(input)) throw Error(`Módulo ajeno al visor · ${input}`);
  }
}
const code = bundle.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
const hash = createHash("sha256").update(code).digest("base64");
const fonts = ["inter", "source-serif-4"].map((name) => {
  const base = `node_modules/@fontsource-variable/${name}`;
  const font = readFileSync(`${base}/files/${name}-latin-wght-normal.woff2`).toString("base64");
  const license = readFileSync(`${base}/LICENSE`, "utf8");
  return `/* ${license} */\n@font-face{font-family:"${name}";font-weight:300 800;font-style:normal;font-display:swap;src:url(data:font/woff2;base64,${font}) format("woff2")}`;
});
const css = readFileSync("src/app.css", "utf8") + (visor ? readFileSync("src/visor.css", "utf8") : "");
const title = visor
  ? "KEYNOTE-407 en cáncer pulmonar escamoso"
  : "Investigación en cáncer pulmonar escamoso";
const page = `<!doctype html>
<html lang="es"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-${hash}'; style-src 'unsafe-inline'; font-src data:; img-src data:; base-uri 'none'; form-action 'none'; object-src 'none'; connect-src 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta name="description" content="Explora la respuesta al tratamiento, su duración y la supervivencia según PD-L1 en KEYNOTE-407. Investigación descriptiva en español.">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' fill='%23006e65' rx='10'/%3E%3Cpath fill='white' d='M18 8Q9 9 6 29Q6 35 18 29ZM22 8Q31 9 34 29Q34 35 22 29Z'/%3E%3C/svg%3E">
<title>ATLAS LUSC · ${title}</title>
<style>${fonts.join("\n")}\n${css}</style>
</head><body><div id="app"></div><div id="feedback" role="status" aria-live="polite"></div>
<noscript>Activa JavaScript para explorar el visor. También puedes consultar el <a href="https://doi.org/10.1200/JCO.22.01990">artículo de KEYNOTE-407</a>.</noscript>
<script>${code}</script></body></html>`;
if (
  visor &&
  /SU2C_DATA|row_id|Harmonized_|localStorage|indexedDB|\.parseCsv|\.xlsx|file:\/\/|\/Users\/|\.local\//i.test(
    page,
  )
)
  throw Error("Contenido local en el visor");
writeFileSync(output, page);
console.log(`${output} · ${Buffer.byteLength(page)} bytes`);
