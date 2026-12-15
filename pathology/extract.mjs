// SPDX-License-Identifier: MIT
import { readFileSync } from "node:fs";
import { features } from "./features.ts";
const [task, w, h] = process.argv.slice(2);
const rows = features({ width: Number(w), height: Number(h), data: readFileSync(0) }, task);
process.stdout.write(JSON.stringify(rows));
