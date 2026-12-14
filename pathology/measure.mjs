// SPDX-License-Identifier: MIT
import { readFileSync } from "node:fs";
import { measure } from "./core.ts";
const [width, height, mpp] = process.argv.slice(2).map(Number);
const { counts, bands } = measure({ width, height, mpp, labels: readFileSync(0) });
console.log(JSON.stringify({ counts, bands }));
