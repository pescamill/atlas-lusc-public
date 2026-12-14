import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import { reviews } from "../src/evidence.ts";
import { candidates, classify, evaluate, questions, screen, search, toCsv } from "../src/screen.ts";
import { parseCsv, header } from "../src/cohort.ts";
const index = JSON.parse(readFileSync("discovery/index.json", "utf8"));
const checks = JSON.parse(readFileSync("discovery/checks.json", "utf8"));
const all = candidates(index, checks, reviews);
test("Snapshot identities, counts and provenance", () => {
  assert.equal(index.at, checks.indexAt);
  assert.equal(new Set(all.map((r) => r.id)).size, all.length);
  for (const run of index.runs) {
    assert.equal(run.records.length, run.total, "Review truncated input");
    assert.ok(run.calls.length > 0);
    for (const c of run.calls) assert.match(c.sha256, /^[a-f0-9]{64}$/);
  }
  assert.equal(search(all, "PDL1_SCORE", "cBioPortal")[0].id, "nsclc_pd1_msk_2018");
  assert.equal(search(all, "PDL1_SCORE", "PubMed").length, 0);
  assert.match(search(all, "NCT04956692", "")[0].detail, /sin publicar/);
  assert.match(search(all, "NCT03631199", "")[0].detail, /publicada/);
  assert.equal(Object.keys(checks.trials).length, 133);
  assert.equal(all.filter((r) => r.posted).length, 12);
  assert.equal(search(all, "NCT05226598", "")[0].posted, false);
  assert.equal(checks.trials.NCT03631199.dor[1].participants["Part 2: Placebo+Pembro+CTx"], 147);
  assert.equal(checks.msk[1].discordant_binary_histology, 16);
  assert.equal(checks.msk[0].squamous_pdl1_known, 12);
  assert.equal(checks.su2c.initialIV.both, 12);
  assert.equal(checks.su2c.initialIV.responders, 14);
  assert.equal(checks.su2c.initialIV.evaluable, 28);
  assert.ok(all.every((r) => /^https:\/\//.test(r.url)));
});
test("Primary, sensitivity and descriptive analysis require a verified intersection", () => {
  for (const [key, n] of Object.entries({ strict: 0, metastatic: 0, response: 1, coverage: 2 })) {
    assert.ok(key in questions);
    assert.equal(evaluate(reviews, key, false).filter((r) => r.verdict === "ready").length, n);
  }
  const su = reviews.find((r) => r.name.includes("SU2C"));
  assert.equal(screen(su, "response", false).n, checks.su2c.initialIV.evaluable);
  assert.equal(screen(su, "response", true).n, checks.su2c.initialIV.evaluableWithTmb);
  assert.equal(screen(su, "coverage", true).n, checks.su2c.squamous.tmb);
  assert.equal(screen({ ...su, linked: {} }, "response", false).verdict, "check");
  assert.equal(screen({ ...su, access: "request" }, "response", false).verdict, "request");
  assert.equal(
    screen({ ...su, facts: { ...su.facts, response: "partial" } }, "response", false).verdict,
    "check",
  );
});
test("Boundary at 24 months, unknowns, missing TPS and incomplete regimens", () => {
  const d = parseCsv(
    [
      header,
      "1,IV,0,1,407,,PR,24,0,1",
      "2,IV,0.4,1,407,,CR,24,1,1",
      "3,IV,0,1,407,,PR,24.1,0,0",
      "4,IV,0,1,407,,PR,,,1",
      "5,IV,0,1,407,,NE,,,",
      "6,IV,1,1,407,,PR,32,1,1",
      "7,IV,,1,407,,PR,31,1,1",
      "8,IV,0,1,pembro,,PR,35,1,1",
      "9,I-III,0,1,407,,PR,51,1,1",
      "10,IV,0,2,407,,PR,39,0,1",
      "11,IV,0,1,407,,PR,32,1,1",
    ].join("\n"),
  );
  assert.deepEqual(classify(d, false), {
    eligible: 6,
    responders: 5,
    long: 2,
    early: 1,
    censored: 1,
    missing: 1,
    unevaluable: 1,
  });
  assert.equal(classify(d, true).long, 1);
  assert.equal(toCsv([["=1+1", 'a"b']]), '\uFEFF"\'=1+1","a""b"');
});
