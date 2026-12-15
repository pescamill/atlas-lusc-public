import { follow } from "./follow.mjs";
import { execFileSync } from "node:child_process";
import { writeFileSync, readFileSync } from "node:fs";
import { analyzePanel } from "../src/markers.ts";

const { digest, rows } = JSON.parse(
  execFileSync("python3", ["-m", "auditoria.molecular"], { encoding: "utf8" }),
);
const report = analyzePanel(rows, false);
if (report.funnel.join(",") !== "393,77,29,16,3,2,0") throw Error("Revisar población objetivo");
const output = `${JSON.stringify({ digest, ...report, follow: follow(rows) }, null, 2)}\n`;
const path = "molecular/summary.json";
if (process.argv.includes("--check")) {
  if (readFileSync(path, "utf8") !== output)
    throw Error("El análisis molecular cambió. Revisa los agregados.");
} else writeFileSync(path, output);
console.log("Comparaciones estimables", report.comparisons);
for (const c of report.contrasts) {
  console.log(
    c.group,
    c.endpoint,
    c.total,
    c.eligible,
    c.censored,
    c.unknown,
    c.tests
      .map((t) =>
        t.result
          ? [t.result.m, t.result.n, t.result.delta.toFixed(2), t.result.q.toFixed(3)].join("/")
          : `–${t.paired}`,
      )
      .join(" "),
  );
}
