// SPDX-License-Identifier: MIT
// Public calibration plate only. Never infer labels for an unknown photograph.
import reference from "./paper-reference.json" with { type: "json" };
import type { Raster } from "./photo.ts";
import { study } from "./structure.ts";

export type Point = { x: number; y: number };
export const edge = 600,
  size = 150;
const anchors = [
  { x: 20, y: 20 },
  { x: 580, y: 20 },
  { x: 580, y: 580 },
  { x: 20, y: 580 },
];
const loc = (i: number) => ({ x: 55 + 170 * (i % 3), y: 55 + 170 * Math.floor(i / 3) });
function blank(width: number, height = width) {
  return { width, height, data: new Uint8ClampedArray(width * height * 4).fill(255) };
}
export const fields = reference.map(({ rgb, ignore, centers }) => {
  const a = blank(size),
    bytes = atob(rgb),
    mask = atob(ignore);
  if (bytes.length !== size * size * 3 || mask.length !== Math.ceil((size * size) / 8))
    throw Error("Referencia incompleta.");
  for (let i = 0; i < size * size; i++)
    for (let j = 0; j < 3; j++) a.data[i * 4 + j] = bytes.charCodeAt(i * 3 + j);
  const points = centers.map(([x = 0, y = 0, k = 0]) => ({ x, y, k }));
  return {
    a,
    points,
    skip: (p: Point) => {
      const i = p.y * size + p.x;
      return !!(mask.charCodeAt(i >> 3) & (128 >> (i % 8)));
    },
  };
});
export function plate() {
  const a = blank(edge);
  function square(p: Point, r: number, v: number) {
    for (let y = p.y - r; y < p.y + r; y++)
      for (let x = p.x - r; x < p.x + r; x++) {
        const i = 4 * (y * edge + x);
        a.data.fill(v, i, i + 3);
      }
  }
  for (const p of anchors) square(p, 12, 0);
  for (const y of [20, 580])
    for (let k = 0; k < 5; k++) square({ x: 100 + 100 * k, y }, 10, 45 + k * 42);
  fields.forEach(({ a: t }, i) => {
    const { x, y } = loc(i);
    for (let j = 0; j < size; j++)
      a.data.set(t.data.subarray(4 * j * size, 4 * (j + 1) * size), 4 * ((y + j) * edge + x));
  });
  return a;
}
const brightness = (a: Raster, i: number) =>
  ((a.data[i * 4] ?? 0) + 2 * (a.data[i * 4 + 1] ?? 0) + (a.data[i * 4 + 2] ?? 0)) / 4;

export function markers(a: Raster) {
  const { width: w, height: h } = a,
    n = w * h;
  // Four connected dark squares, one in each image quadrant.
  const seen = new Uint8Array(n);
  const out: Point[] = [];
  for (const [k, corner] of anchors.entries()) {
    let score = -1;
    for (let y = corner.y === 20 ? 0 : Math.floor(h / 2); y < (corner.y === 20 ? h / 2 : h); y++)
      for (let x = corner.x === 20 ? 0 : Math.floor(w / 2); x < (corner.x === 20 ? w / 2 : w); x++) {
        const i = y * w + x;
        if (seen[i] || brightness(a, i) > 78) continue;
        const q = [i];
        seen[i] = 1;
        let l = w,
          t = h,
          r = 0,
          b = 0,
          sx = 0,
          sy = 0;
        for (const p of q) {
          const xx = p % w,
            yy = Math.floor(p / w);
          l = Math.min(l, xx);
          r = Math.max(r, xx);
          t = Math.min(t, yy);
          b = Math.max(b, yy);
          sx += xx;
          sy += yy;
          for (const j of [xx ? p - 1 : -1, xx < w - 1 ? p + 1 : -1, p - w, p + w]) {
            if (j >= 0 && j < n && !seen[j] && brightness(a, j) <= 78) {
              seen[j] = 1;
              q.push(j);
            }
          }
        }
        const u = r - l + 1,
          v = b - t + 1,
          ratio = Math.min(u / v, v / u),
          fill = q.length / (u * v);
        if (ratio < 0.55 || fill < 0.56 || q.length < Math.max(36, n * 0.00012) || q.length > n * 0.008)
          continue;
        const rank = Math.sqrt(q.length) * ratio * fill;
        if (rank > score) {
          out[k] = { x: sx / q.length + 0.5, y: sy / q.length + 0.5 };
          score = rank;
        }
      }
  }
  return anchors.every((_, k) => out[k]) ? out : [];
}
function project(c: Point[]) {
  const [a, b, d, e] = c;
  if (!a || !b || !d || !e || c.length !== 4) throw Error("Faltan marcas.");
  const u = b.x - d.x,
    v = e.x - d.x,
    s = b.y - d.y,
    t = e.y - d.y;
  const dx = a.x - b.x + d.x - e.x,
    dy = a.y - b.y + d.y - e.y,
    det = u * t - v * s;
  if (Math.abs(det) < 1) throw Error("Marcas superpuestas.");
  const g = (dx * t - v * dy) / det,
    h = (u * dy - dx * s) / det;
  return (x: number, y: number) => {
    const z = 1 + g * x + h * y;
    return {
      x: (a.x + ((1 + g) * b.x - a.x) * x + ((1 + h) * e.x - a.x) * y) / z,
      y: (a.y + ((1 + g) * b.y - a.y) * x + ((1 + h) * e.y - a.y) * y) / z,
    };
  };
}
function sample(a: Raster, p: Point, c: number) {
  const x = p.x - 0.5,
    y = p.y - 0.5,
    i = Math.floor(x),
    j = Math.floor(y);
  if (i < 0 || j < 0 || i + 1 >= a.width || j + 1 >= a.height) return 255;
  const m = 4 * (j * a.width + i) + c,
    l = m + 4 * a.width,
    u = x - i,
    v = y - j;
  return (
    ((a.data[m] ?? 0) * (1 - u) + (a.data[m + 4] ?? 0) * u) * (1 - v) +
    ((a.data[l] ?? 0) * (1 - u) + (a.data[l + 4] ?? 0) * u) * v
  );
}
function similarity(a: Raster, b: Raster) {
  let x = 0,
    y = 0,
    u = 0,
    v = 0,
    z = 0;
  const n = size * size;
  for (let j = 0; j < n; j++) {
    const s = brightness(a, j),
      t = brightness(b, j);
    x += s;
    y += t;
    u += s * s;
    v += t * t;
    z += s * t;
  }
  return (z - (x * y) / n) / Math.sqrt(Math.max(1, (u - (x * x) / n) * (v - (y * y) / n)));
}
export function register(a: Raster, marks: Point[]) {
  const invalid = "Marca los cuatro centros negros en sentido horario, desde arriba a la izquierda.";
  if (marks.length !== 4) throw Error(invalid);
  for (let i = 0; i < 4; i++) {
    const p = marks[i],
      q = marks[(i + 1) % 4],
      r = marks[(i + 2) % 4];
    if (
      !p ||
      !q ||
      !r ||
      ![p.x, p.y].every(Number.isFinite) ||
      p.x < 0 ||
      p.x >= a.width ||
      p.y < 0 ||
      p.y >= a.height ||
      (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x) < 40000
    )
      throw Error(invalid);
  }
  const warp = project(marks);
  function read(x: number, y: number, c: number) {
    return sample(a, warp((x - 20) / 560, (y - 20) / 560), c);
  }
  const tiles = fields.map(({ a: orig }, i) => {
    const { x, y } = loc(i),
      raw = blank(size);
    for (let j = 0; j < size; j++)
      for (let k = 0; k < size; k++)
        for (let c = 0; c < 3; c++) raw.data[(j * size + k) * 4 + c] = read(x + k + 0.5, y + j + 0.5, c);
    return { raw, correlation: similarity(orig, raw) };
  });
  if (tiles.some((t) => !Number.isFinite(t.correlation) || t.correlation < 0.48))
    throw Error(
      "La alineación no coincide en los nueve campos. Revisa las marcas, el enfoque y la orientación de la hoja.",
    );
  // Per-channel fit using only printed gray patches. No fitting to cell annotations.
  const fits = [0, 1, 2].map((c) => {
    const pairs = [];
    for (const y of [20, 580])
      for (let k = 0; k < 5; k++) {
        let value = 0;
        for (let j = -5; j <= 5; j++)
          for (let i = -5; i <= 5; i++) value += read(100 + 100 * k + i, y + j, c);
        pairs.push({ printed: value / 121, nominal: 45 + k * 42 });
      }
    const avg = pairs.reduce((s, p) => s + p.printed, 0) / 10;
    const gain =
      pairs.reduce((s, p) => s + (p.printed - avg) * (p.nominal - 129), 0) /
      pairs.reduce((s, p) => s + (p.printed - avg) ** 2, 0);
    if (!Number.isFinite(gain) || gain < 0.45 || gain > 3)
      throw Error("No se puede medir la escala de grises. Evita sombras y reflejos.");
    return (v: number) => 129 + gain * (v - avg);
  });
  return tiles.map(({ raw, correlation }) => {
    const corrected = blank(size);
    for (let j = 0; j < raw.data.length; j += 4)
      fits.forEach((f, c) => {
        corrected.data[j + c] = f(raw.data[j + c] ?? 0);
      });
    return { raw, corrected, correlation };
  });
}
export function match(detected: Point[], truth: Point[]) {
  const pairs: { i: number; j: number; d: number }[] = [];
  detected.forEach((p, i) => {
    truth.forEach((q, j) => {
      const d = (p.x - q.x) ** 2 + (p.y - q.y) ** 2;
      if (d <= 36) pairs.push({ i, j, d });
    });
  });
  const found = new Set<number>(),
    used = new Set<number>();
  for (const { i, j } of pairs.sort((a, b) => a.d - b.d))
    if (!found.has(j) && !used.has(i)) {
      found.add(j);
      used.add(i);
    }
  return { found, used };
}
export function evaluate(a: Raster, i: number, lymph: boolean) {
  const f = fields[i];
  if (!f) throw Error("Campo desconocido");
  const truth = f.points.filter((p) => !lymph || p.k === 2);
  const calls = study(a, "20x").points.filter((p) => (!lymph || p.label === 2) && !f.skip(p));
  return { a, truth, calls, ...match(calls, truth) };
}
export type Reading = ReturnType<typeof evaluate>;
export function summary(rows: Reading[], base: Reading[]) {
  let hits = 0,
    calls = 0,
    truth = 0,
    retained = 0,
    original = 0;
  rows.forEach((r, i) => {
    hits += r.found.size;
    calls += r.calls.length;
    truth += r.truth.length;
    const b = base[i];
    if (!b) throw Error("Referencia incompleta");
    original += b.found.size;
    for (const j of r.found) if (b.found.has(j)) retained++;
  });
  return {
    hits,
    calls,
    truth,
    retained,
    original,
    precision: calls ? hits / calls : null,
    recall: truth ? hits / truth : null,
    f1: truth + calls ? (2 * hits) / (truth + calls) : null,
  };
}

// Deterministic stress tests. They are not samples from a physical printer.
export function simulate(level: 1 | 2) {
  const sheet = plate();
  const a = blank(800, 880);
  const transform = project([
    { x: -25, y: -57 },
    { x: 655, y: -95 },
    { x: 704, y: 656 },
    { x: -83, y: 705 },
  ]);
  const b = blank(800, 880);
  for (let y = 0; y < a.height; y++)
    for (let x = 0; x < a.width; x++) {
      const p = transform((x + 0.5) / a.width, (y + 0.5) / a.height);
      const dot = Math.cos(p.x * 2.17) * Math.sin(p.y * 2.43);
      const shade = 1 - (0.035 + 0.06 * (y / a.height)) * level;
      for (const [c, offset] of [21, 12, 2].entries()) {
        const v = sample(sheet, p, c);
        b.data[4 * (y * a.width + x) + c] =
          (v * (1 - 0.115 * level) + offset * level + dot * level * 13) * shade;
      }
    }
  for (let axis = 0; axis < 2; axis++) {
    const input = axis ? a : b,
      output = axis ? b : a;
    for (let y = 0; y < a.height; y++)
      for (let x = 0; x < a.width; x++) {
        for (let c = 0; c < 3; c++) {
          let s = 0,
            n = 0;
          const r = level === 1 ? 1 : 3;
          for (let j = -r; j <= r; j++) {
            const u = x + (axis ? 0 : j),
              v = y + (axis ? j : 0);
            if (u >= 0 && u < a.width && v >= 0 && v < a.height) {
              s += input.data[(v * a.width + u) * 4 + c] ?? 0;
              n++;
            }
          }
          output.data[(y * a.width + x) * 4 + c] = s / n;
        }
      }
  }
  return b;
}

// Spatial negative control. Shift calls within the same field, then match again.
export function shifted(rows: Reading[]) {
  const offsets = [30, 60, 90, 120];
  const values = offsets.flatMap((dx) =>
    offsets.map((dy) =>
      rows.reduce(
        (n, r) =>
          n +
          match(
            r.calls.map((p) => ({ x: (p.x + dx) % size, y: (p.y + dy) % size })),
            r.truth,
          ).found.size,
        0,
      ),
    ),
  );
  return values.reduce((s, v) => s + v, 0) / values.length;
}
export function compare(tiles: ReturnType<typeof register>, lymph: boolean) {
  const base = fields.map((f, i) => evaluate(f.a, i, lymph));
  return [
    base,
    tiles.map((t, i) => evaluate(t.raw, i, lymph)),
    tiles.map((t, i) => evaluate(t.corrected, i, lymph)),
  ].map((rows) => ({ rows, stats: summary(rows, base), control: shifted(rows) }));
}
