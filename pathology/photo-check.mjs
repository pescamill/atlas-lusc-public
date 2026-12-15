// SPDX-License-Identifier: MIT
// Controlled perturbations on public tiles only. Does not read personal photos.
import { execFileSync } from "node:child_process";
import { chromium } from "playwright";
import { build } from "esbuild";
import { readdir } from "node:fs/promises";
import { resolve } from "node:path";
import { median } from "./core.ts";

const folder = resolve(".local/pathology/tiles");
const files = (await readdir(folder)).filter((f) => /^patient\d+_he_roi\d+\.png$/.test(f)).sort();
if (files.length !== 14) throw Error("Run pathology/tiles.py --download first");
const grids = JSON.parse(
  execFileSync(process.env.PYTHON || "python3", ["pathology/sectors.py"], { encoding: "utf8" }),
);
const truth = files.map((name) => {
  const cells = grids[name];
  if (cells?.length !== 9) throw Error("Missing reference grid");
  const eligible = cells.filter((v) => v !== null);
  const top = Math.max(...eligible);
  if (eligible.length < 5 || top <= 0 || eligible.filter((v) => v === top).length !== 1) return null;
  return { cells, peak: cells.indexOf(top) };
});
const bundle = await build({
  entryPoints: ["pathology/photo.ts"],
  bundle: true,
  format: "iife",
  globalName: "AtlasPhoto",
  write: false,
});
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ offline: true });
  await page.setContent('<input type="file" id="tile">');
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  const results = [];
  for (const name of files) {
    await page.setInputFiles("#tile", resolve(folder, name));
    results.push(
      await page.evaluate(async () => {
        const bitmap = await createImageBitmap(document.querySelector("#tile").files[0]);
        async function sample(divisor, blur, jpeg, shift) {
          const c = document.createElement("canvas");
          c.width = Math.round(bitmap.width / divisor);
          c.height = Math.round(bitmap.height / divisor);
          const ctx = c.getContext("2d", { willReadFrequently: true });
          ctx.filter = `blur(${blur}px)`;
          ctx.drawImage(bitmap, 0, 0, c.width, c.height);
          if (jpeg) {
            const compressed = await createImageBitmap(
              await new Promise((done) => c.toBlob(done, "image/jpeg", 0.45)),
            );
            ctx.filter = "none";
            ctx.drawImage(compressed, 0, 0);
            compressed.close();
          }
          const img = ctx.getImageData(0, 0, c.width, c.height);
          if (shift)
            for (let k = 0; k < img.data.length; k += 4) {
              img.data[k] += shift;
              img.data[k + 2] -= shift;
            }
          const v = window.AtlasPhoto.analyzePhoto(img, window.AtlasPhoto.frame(img));
          return { share: v.share, peak: v.peak };
        }
        const v = {
          reference: await sample(1, 0, false, 0),
          jpeg: await sample(1, 0, true, 0),
          smaller: await sample(3, 0, true, 0),
          blur: await sample(3, 1.5, true, 0),
          tint: await sample(1, 0, false, 8),
        };
        bitmap.close();
        return v;
      }),
    );
  }
  const summary = {
    fields: results.length,
    chrome: browser.version(),
    reference: results.filter((v) => v.reference.share !== null).length,
  };
  for (const key of ["jpeg", "smaller", "blur", "tint"]) {
    const delta = results.flatMap((r) =>
      r.reference.share === null || r[key].share === null
        ? []
        : [Math.abs(r.reference.share - r[key].share)],
    );
    summary[key] = {
      peakMatches: results.filter((r) => r.reference.peak !== null && r.reference.peak === r[key].peak)
        .length,
      peaks: results.filter((r) => r.reference.peak !== null).length,
      paired: delta.length,
      medianAbsoluteChange: median(delta),
      maxAbsoluteChange: delta.length ? Math.max(...delta) : null,
    };
  }
  summary.inflammation = { uniquePeak: truth.filter(Boolean).length };
  for (const key of ["reference", "jpeg", "smaller", "blur", "tint"]) {
    const pairs = results.flatMap((r, i) => {
      const grid = truth[i],
        peak = r[key].peak;
      if (!grid || peak === null || grid.cells[peak] === null) return [];
      return [
        {
          matched: grid.peak === peak,
          share: grid.cells[peak] * 100,
          highest: grid.cells[grid.peak] * 100,
        },
      ];
    });
    summary.inflammation[key] = {
      paired: pairs.length,
      peakMatches: pairs.filter((r) => r.matched).length,
      medianAtDarkPeak: pairs.length ? median(pairs.map((r) => r.share)) : null,
      medianAtAnnotationPeak: pairs.length ? median(pairs.map((r) => r.highest)) : null,
    };
  }
  console.log(
    JSON.stringify(
      summary,
      (_key, value) => (typeof value === "number" ? Number(value.toFixed(3)) : value),
      2,
    ),
  );
} finally {
  await browser.close();
}
