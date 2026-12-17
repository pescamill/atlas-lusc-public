import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { build } from "esbuild";

import { aggregate } from "./src/aggregate.ts";
const output = "docs/index.html";
const dataset = JSON.parse(
  execFileSync("python3", ["auditoria/su2c.py", "--json"], { encoding: "utf8" }),
);
const summary = aggregate(dataset);
if (
  summary.paths.length !== 4320 ||
  summary.total !== 393 ||
  /"(rows|pfs|dor|curve|time|event|smoking|tps|regimen|stage|response)":/.test(JSON.stringify(summary))
) {
  throw Error("Verificar los agregados antes de publicar.");
}
const index = JSON.parse(readFileSync("discovery/index.json", "utf8"));
const checks = JSON.parse(readFileSync("discovery/checks.json", "utf8"));
if (index.at !== checks.indexAt || checks.su2c.sha256 !== dataset.digest)
  throw Error("Repetir la auditoría del índice.");
const catalog = {
  at: index.at,
  runs: index.runs.map(({ source, query, total, records }) => ({
    source,
    query,
    total,
    records: records.map(({ id, url, title, hints }) => {
      if (
        !/^https:\/\/(pubmed\.ncbi\.nlm\.nih\.gov|clinicaltrials\.gov|www\.cbioportal\.org)\//.test(url)
      )
        throw Error("Enlace externo inesperado.");
      return { id, url, title, hints };
    }),
  })),
};
const define = {
  MECHANISM_PLAN: JSON.stringify(readFileSync("KEYNOTE-407-mechanisms.txt", "utf8")),
  VALIDATION_SAP: JSON.stringify(readFileSync("KEYNOTE-407-validation.txt", "utf8")),
  SU2C_SUMMARY: JSON.stringify(summary),
  DISCOVERY_DATA: JSON.stringify({
    index: catalog,
    checks: { dictionaries: checks.dictionaries, trials: checks.trials },
  }),
};
const bundle = await build({
  entryPoints: ["src/app.ts"],
  bundle: true,
  minify: true,
  write: false,
  metafile: true,
  format: "iife",
  target: "es2022",
  define,
});
for (const input of Object.keys(bundle.metafile.inputs)) {
  if (
    input !== "<define:DISCOVERY_DATA>" &&
    input !== "<define:SU2C_SUMMARY>" &&
    input !== "pathology/paper-reference.json" &&
    input !== "<define:VALIDATION_SAP>" &&
    input !== "<define:MECHANISM_PLAN>" &&
    input !== "spatial/persistence.json" &&
    input !== "spatial/memory.json" &&
    input !== "spatial/immune.json" &&
    input !== "spatial/interaction.json" &&
    input !== "spatial/escape.json" &&
    input !== "spatial/resistance.json" &&
    input !== "spatial/summary.json" &&
    input !== "molecular/joint.json" &&
    input !== "molecular/summary.json" &&
    input !== "pathology/summary.json" &&
    !/^pathology\/(cells|tissue)-(model|scores)\.json$/.test(input) &&
    !/^pathology\/(core|linked|images|annotate|photo|features|structure|paper)\.ts$/.test(input) &&
    !/^src\/[a-z]+\.ts$/.test(input)
  )
    throw Error(`Entrada no prevista · ${input}`);
}
const code = bundle.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
const hash = createHash("sha256").update(code).digest("base64");
const fonts = ["inter", "source-serif-4"].map((name) => {
  const base = `node_modules/@fontsource-variable/${name}`;
  const font = readFileSync(`${base}/files/${name}-latin-wght-normal.woff2`).toString("base64");
  const license = readFileSync(`${base}/LICENSE`, "utf8");
  return `/* ${license} */\n@font-face{font-family:"${name}";font-weight:300 800;font-style:normal;font-display:swap;src:url(data:font/woff2;base64,${font}) format("woff2")}`;
});
const css =
  readFileSync("src/app.css", "utf8") +
  readFileSync("src/visor.css", "utf8") +
  readFileSync("src/discover.css", "utf8") +
  readFileSync("src/pathology.css", "utf8") +
  readFileSync("src/photo.css", "utf8") +
  readFileSync("src/paper.css", "utf8") +
  readFileSync("src/landmark.css", "utf8") +
  readFileSync("src/molecular.css", "utf8") +
  readFileSync("src/joint.css", "utf8") +
  readFileSync("src/spatial.css", "utf8");
const title = "Investigación en cáncer pulmonar escamoso";
const page = `<!doctype html>
<html lang="es"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-${hash}'; style-src 'unsafe-inline'; font-src data:; img-src data:; base-uri 'none'; form-action 'none'; object-src 'none'; connect-src 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta name="description" content="Busca cohortes, verifica su viabilidad e investiga respuestas excepcionales en cáncer pulmonar escamoso metastásico con PD-L1 negativo.">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' fill='%23006e65' rx='10'/%3E%3Cpath fill='white' d='M18 8Q9 9 6 29Q6 35 18 29ZM22 8Q31 9 34 29Q34 35 22 29Z'/%3E%3C/svg%3E">
<title>ATLAS LUSC · ${title}</title>
<style>${fonts.join("\n")}\n${css}</style>
</head><body><div id="app"></div><div id="feedback" role="status" aria-live="polite"></div>
<div id="selection-status" role="status" aria-live="polite"></div>
<noscript>Activa JavaScript para utilizar la plataforma. También puedes consultar el <a href="https://doi.org/10.1200/JCO.22.01990">artículo de KEYNOTE-407</a>.</noscript>
<script>${code}</script></body></html>`;
if (/SU2C_DATA|Harmonized_SU2C_|SU2CLC\d+|\.xlsx|file:\/\/|\/Users\/|\.local\//i.test(page))
  throw Error("Contenido no publicable");
writeFileSync(output, page);
console.log(`${output} · ${Buffer.byteLength(page)} bytes`);
