// SPDX-License-Identifier: MIT
import type { Raster } from "./photo.ts";

export type Row = { x: number; y: number; values: number[] };
export const side = 96;
export function features(a: Raster, task: "cells" | "tissue"): Row[] {
  const { width: w, height: h, data: d } = a;
  if (
    !Number.isInteger(w) ||
    !Number.isInteger(h) ||
    w <= 0 ||
    h <= 0 ||
    w * h > 16000000 ||
    d.length !== 4 * w * h
  )
    throw Error("Dimensiones incompatibles");
  const rows: Row[] = [];
  const n = w * h;
  const gray = new Uint8Array(n),
    smooth = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const j = 4 * i;
    gray[i] = Math.round(((d[j] ?? 0) + 2 * (d[j + 1] ?? 0) + (d[j + 2] ?? 0)) / 4);
  }
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const k = y * w + x;
      let v = 0;
      for (const u of [k - w, k, k + w]) v += (gray[u - 1] ?? 0) + (gray[u] ?? 0) + (gray[u + 1] ?? 0);
      smooth[k] = v / 9;
    }
  if (task === "tissue") {
    for (let y = 0; y + side <= h; y += side)
      for (let x = 0; x + side <= w; x += side) {
        const values: number[] = [];
        for (const step of [1, 4, 12]) {
          const s = Array(10).fill(0) as number[],
            sq = s.slice();
          let count = 0;
          for (let j = y + step; j < y + side; j += 2)
            for (let i = x + step; i < x + side; i += 2) {
              const k = j * w + i,
                r = d[4 * k] ?? 0,
                g = d[4 * k + 1] ?? 0,
                b = d[4 * k + 2] ?? 0,
                l = gray[k] ?? 0;
              const dif =
                (Math.abs(l - (gray[k - step] ?? 0)) + Math.abs(l - (gray[k - step * w] ?? 0))) / 2;
              let m = 0;
              for (const v of [r, g, b, l, r - g, b - r, b - g, dif, +(l < 135), +(b > r && l < 180)]) {
                s[m] = (s[m] ?? 0) + v;
                sq[m] = (sq[m] ?? 0) + v * v;
                m++;
              }
              count++;
            }
          s.forEach((sum, i) => {
            values.push(sum / count, Math.sqrt(Math.max(0, (sq[i] ?? 0) / count - (sum / count) ** 2)));
          });
        }
        rows.push({ x, y, values });
      }
    return rows;
  }
  // Rank dark local extrema, resolving plateaus deterministically.
  for (let y = 5; y < h - 5; y++)
    for (let x = 5; x < w - 5; x++) {
      const k = y * w + x,
        l = smooth[k] ?? 255;
      if (l > 202) continue;
      let ok = true;
      outer: for (let dy = -4; dy <= 4; dy++)
        for (let dx = -4; dx <= 4; dx++) {
          if (dx * dx + dy * dy > 16) continue;
          const p = k + dy * w + dx;
          if ((smooth[p] ?? 255) < l || (smooth[p] === l && p < k)) {
            ok = false;
            break outer;
          }
        }
      if (!ok) continue;
      const values = [l];
      let contrast = 0;
      for (const radius of [2, 4, 7, 11, 16]) {
        let sum = 0,
          sq = 0,
          dark = 0,
          red = 0,
          blue = 0,
          green = 0,
          lo = 255,
          hi = 0;
        for (let t = 0; t < 16; t++) {
          const angle = (t * Math.PI) / 8;
          const i = Math.min(w - 1, Math.max(0, x + Math.round(radius * Math.cos(angle))));
          const j = Math.min(h - 1, Math.max(0, y + Math.round(radius * Math.sin(angle))));
          const p = w * j + i;
          const v = gray[p] ?? 0;
          sum += v;
          sq += v * v;
          lo = Math.min(lo, v);
          hi = Math.max(hi, v);
          dark += Number(v < l + 24);
          red += d[4 * p] ?? 0;
          green += d[4 * p + 1] ?? 0;
          blue += d[4 * p + 2] ?? 0;
        }
        const mean = sum / 16;
        if (radius <= 11) contrast = Math.max(contrast, mean - l);
        values.push(
          mean - l,
          Math.sqrt(Math.max(0, sq / 16 - mean * mean)),
          lo - l,
          hi - l,
          dark,
          red / 16,
          green / 16,
          blue / 16,
          (blue - red) / 16,
          (red - green) / 16,
        );
      }
      if (contrast >= 12) rows.push({ x, y, values });
    }
  return rows;
}
