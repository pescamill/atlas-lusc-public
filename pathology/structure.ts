// SPDX-License-Identifier: MIT
import cells from "./cells-model.json" with { type: "json" };
import tissue from "./tissue-model.json" with { type: "json" };
import { features, side } from "./features.ts";
import type { Raster } from "./photo.ts";

export type Scale = "photo" | "20x" | "40x";
type Point = { x: number; y: number };
export function vote(trees: number[][][], values: number[], classes: number) {
  const scores = Array<number>(classes).fill(0);
  for (const t of trees) {
    let i = 0;
    for (;;) {
      const node = t[i];
      if (!node) throw Error("Modelo incompleto");
      const [f = -1, cut = 0, right = 0] = node;
      if (f === -1) {
        for (let j = 0; j < classes; j++) scores[j] = (scores[j] ?? 0) + (node[j + 1] ?? 0);
        break;
      }
      i = (values[f] ?? 0) <= cut ? i + 1 : right;
    }
  }
  const high = Math.max(...scores);
  return { label: scores.indexOf(high), strength: high / trees.length };
}

export function half(a: Raster): Raster {
  const width = Math.floor(a.width / 2),
    height = Math.floor(a.height / 2);
  const data = new Uint8ClampedArray(4 * width * height);
  for (let j = 0; j < height; j++)
    for (let i = 0; i < width; i++) {
      for (let c = 0; c < 4; c++) {
        const k = (j * 2 * a.width + i * 2) * 4 + c,
          b = k + 4 * a.width;
        data[(j * width + i) * 4 + c] = Math.round(
          ((a.data[k] ?? 0) + (a.data[k + 4] ?? 0) + (a.data[b] ?? 0) + (a.data[b + 4] ?? 0)) / 4,
        );
      }
    }
  return { width, height, data };
}

export function persistence(points: Point[], small: Point[], w: number) {
  const occupied = new Map(points.map((p, i) => [p.y * w + p.x, i]));
  const matched = new Set<number>();
  for (const p of small) {
    const u = 2 * p.x,
      v = 2 * p.y;
    let best = 25,
      index = -1;
    for (let dy = -4; dy <= 5; dy++)
      for (let dx = -4; dx <= 5; dx++) {
        const dist = (dx - 0.5) ** 2 + (dy - 0.5) ** 2;
        if (dist > best || u + dx < 0 || u + dx >= w) continue;
        const j = occupied.get((v + dy) * w + u + dx);
        if (j !== undefined && !matched.has(j)) {
          index = j;
          best = dist;
        }
      }
    if (index >= 0) matched.add(index);
  }
  return matched;
}

export function study(input: Raster, scale: Scale) {
  const a = scale === "40x" ? half(input) : input;
  const { width, height } = a;
  if (Math.min(width, height) < 96 || width * height > 1600000)
    throw Error(
      "Elige un campo de al menos 96 px por lado y hasta 1,6 megapíxeles a la escala de trabajo.",
    );
  const calibrated = scale !== "photo";
  const candidates = features(a, "cells");
  const matches = calibrated
    ? new Set<number>()
    : persistence(candidates, features(half(a), "cells"), width);
  const points = candidates.flatMap(({ x, y, values }, i) => {
    if (!calibrated) return [{ x, y, label: matches.has(i) ? 2 : 1, strength: 0 }];
    const call = vote(cells, values, 3);
    return call.label ? [{ x, y, ...call }] : [];
  });
  const blocks = calibrated
    ? features(a, "tissue").map(({ x, y, values }) => {
        const prediction = vote(tissue, values, 4);
        // Suppress inflammation calls because of poor precision on held-out fields.
        return {
          x,
          y,
          label: prediction.label === 3 ? 0 : prediction.label,
          strength: prediction.strength,
        };
      })
    : [];
  const count = points.length,
    marked = points.filter((p) => p.label === 2).length;
  const counts = [0, 1, 2].map((label) => blocks.filter((t) => t.label === label).length);
  const area = width * height;
  return {
    scale,
    width,
    height,
    points,
    blocks,
    count,
    marked,
    counts,
    rate: calibrated ? Math.round((marked * 4000000) / area) : Math.round((100000 * marked) / area) / 10,
    grid: Array.from(
      { length: 9 },
      (_, i) =>
        points.filter(
          (p) =>
            p.label === 2 && Math.floor((p.x * 3) / width) + 3 * Math.floor((p.y * 3) / height) === i,
        ).length,
    ),
  };
}
export type Study = ReturnType<typeof study>;
export function draw(ctx: CanvasRenderingContext2D, s: Study) {
  ctx.save();
  ctx.scale(ctx.canvas.width / s.width, ctx.canvas.height / s.height);
  for (const b of s.blocks) {
    if (!b.label) continue;
    ctx.fillStyle = ["transparent", "#ad43ef60", "#1e98ea60"][b.label] ?? "transparent";
    ctx.fillRect(b.x, b.y, side, side);
    ctx.strokeStyle = "#ffffff99";
    ctx.lineWidth = 1;
    ctx.strokeRect(b.x, b.y, side, side);
  }
  for (const p of s.points) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.label === 2 ? 3.4 : 1.8, 0, Math.PI * 2);
    ctx.fillStyle = p.label === 2 ? "#00ffbb" : "#ffffffb5";
    ctx.fill();
    ctx.strokeStyle = "#08282b";
    ctx.lineWidth = 0.85;
    ctx.stroke();
  }
  ctx.restore();
}
