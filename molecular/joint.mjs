import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { jointAnalysis } from "../src/joint.ts";

const { sources, coverage, sha256 } = JSON.parse(
  execFileSync("python3", ["-m", "auditoria.joint", "--json"], { encoding: "utf8" }),
);
const analyze = (rows) =>
  jointAnalysis(
    rows.map(({ neo, immune, response }) => ({
      neo,
      immune,
      outcome: ["CR", "PR"].includes(response)
        ? "yes"
        : ["SD", "PD"].includes(response)
          ? "no"
          : "unknown",
    })),
  );
const studies = Object.entries(sources).map(([source, rows]) => {
  const sq = rows.filter((r) => r.sq);
  return {
    source,
    all: analyze(rows),
    sq: analyze(sq),
    flagged:
      source === "moscow" ? analyze(sq.map((r) => (r.flag ? r : { ...r, response: null }))) : null,
    negative: source === "cm" ? null : analyze(sq.filter((r) => r.neg)),
  };
});
for (const s of studies) console.log(s.source, s.all.both, s.sq.both, s.negative?.both);
const content = `${JSON.stringify({ studies, coverage, sha256 }, null, 2)}\n`;
const path = "molecular/joint.json";
if (process.argv.includes("--check")) {
  if (readFileSync(path, "utf8") !== content) throw Error("Revisar el análisis conjunto.");
} else writeFileSync(path, content);
