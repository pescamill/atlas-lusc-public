import { readFileSync } from "node:fs";
import { reviews } from "../src/evidence.ts";
import { candidates, evaluate, questions, search, verdicts } from "../src/screen.ts";

const index = JSON.parse(readFileSync("discovery/index.json", "utf8"));
const checks = JSON.parse(readFileSync("discovery/checks.json", "utf8"));
if (checks.indexAt !== index.at) throw Error("Actualizar auditoría");
const records = candidates(index, checks, reviews);
const terms = process.argv.slice(2).join(" ");
console.log(index.at, records.length, "registros");
if (terms) {
  for (const r of search(records, terms, "")) console.log(r.id, r.title, r.detail, r.url);
} else {
  for (const [key, label] of Object.entries(questions)) {
    const list = evaluate(reviews, key, false);
    console.log(label, list.filter((r) => r.verdict === "ready").length, "de", list.length);
    if (key === "strict")
      for (const r of list)
        console.log(" ", verdicts[r.verdict], r.e.name, "·", r.missing.map((m) => m.field).join(", "));
  }
  console.table({ escamosos: checks.su2c.squamous, IV: checks.su2c.initialIV });
}
