// SPDX-License-Identifier: MIT
// Pixel centers, isotropic scale. Labels follow the IGNITE H&E tissue dictionary.
export type Region = { width: number; height: number; labels: Uint8Array; mpp: number };
export const radii = [25, 50, 100] as const;
export type Radius = (typeof radii)[number];
export const ratio = (n: number, d: number) => (d > 0 ? n / d : null);
export function validate(r: Region) {
  const { width: w, height: h, labels, mpp } = r;
  if (
    !Number.isSafeInteger(w) ||
    !Number.isSafeInteger(h) ||
    w < 1 ||
    h < 1 ||
    w > 8192 ||
    h > 8192 ||
    w * h > 10000000 ||
    w * h !== labels.length
  )
    throw Error("Dimensiones no válidas. Usa hasta 10 megapíxeles y 8192 por lado.");
  if (!Number.isFinite(mpp) || mpp < 0.05 || mpp > 10)
    throw Error("La escala debe estar entre 0,05 y 10 µm/píxel.");
  for (const v of labels) if (v > 16) throw Error("Clase fuera del mapa IGNITE (0–16).");
}
// Exact squared Euclidean distance to tumor. Horizontal nearest neighbor,
// then lower envelope of parabolas down each column. Missing tumor stays infinite.
export function distances(region: Region) {
  validate(region);
  const { width: w, height: h, labels } = region;
  const out = new Int32Array(w * h),
    sites = new Int32Array(h),
    cut = new Float64Array(h),
    col = new Int32Array(h);
  const far = 2147483647;
  for (let y = 0; y < h; y++) {
    let last = -1;
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (labels[i] === 2) last = x;
      out[i] = last < 0 ? far : (x - last) ** 2;
    }
    last = w;
    for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x;
      if (labels[i] === 2) last = x;
      if (last < w) out[i] = Math.min(out[i] ?? far, (last - x) ** 2);
    }
  }
  for (let x = 0; x < w; x++) {
    let k = -1;
    for (let y = 0; y < h; y++) {
      const d = out[y * w + x] ?? far;
      col[y] = d;
      if (d === far) continue;
      let boundary = -Infinity;
      while (k >= 0) {
        const j = sites[k] ?? 0;
        boundary = (d + y * y - (col[j] ?? 0) - j * j) / (2 * (y - j));
        if (boundary > (cut[k] ?? -Infinity)) break;
        k--;
      }
      sites[++k] = y;
      cut[k] = k ? boundary : -Infinity;
    }
    if (k < 0) continue;
    let n = 0;
    for (let y = 0; y < h; y++) {
      while (n < k && (cut[n + 1] ?? Infinity) < y) n++;
      const j = sites[n] ?? 0;
      out[y * w + x] = (col[j] ?? 0) + (y - j) ** 2;
    }
  }
  return out;
}
export function measure(region: Region) {
  const d2 = distances(region);
  const { labels, mpp } = region;
  let tumor = 0,
    stroma = 0,
    inflammation = 0,
    tissue = 0,
    necrosis = 0;
  const bands = radii.map((radius) => ({ radius, near: 0, den: 0, limit: (radius / mpp) ** 2 }));
  for (let i = 0; i < labels.length; i++) {
    const v = labels[i] ?? 0;
    if (v < 2) continue;
    tissue++;
    if (v === 2) tumor++;
    if (v === 8) necrosis++;
    if (v !== 4 && v !== 5) continue;
    if (v === 4) stroma++;
    else inflammation++;
    for (const b of bands)
      if ((d2[i] ?? Infinity) <= b.limit) {
        if (v === 5) b.near++;
        b.den++;
      }
  }
  const counts = { tissue, tumor, stroma, inflammation, necrosis };
  return {
    d2,
    counts,
    bands: bands.map(({ radius, near, den }) => ({ radius, near, den, value: ratio(near, den) })),
  };
}
// Optional externally reviewed lymphocyte centers. A tissue label is never a cell call.
export function cells(text: string, r: Region, counts: ReturnType<typeof measure>["counts"]) {
  const lines = text
    .replace(/^\uFEFF/, "")
    .trim()
    .split(/\r?\n/);
  if (lines.shift() !== "x,y" || lines.length > 200000)
    throw Error("Se requiere x,y y hasta 200 000 puntos.");
  const unique = new Set<number>();
  let tumor = 0,
    stroma = 0,
    other = 0;
  for (const line of lines) {
    if (!/^\d+,\d+$/.test(line))
      throw Error("Coordenadas enteras en píxeles, sin columnas adicionales.");
    const [x = -1, y = -1] = line.split(",").map(Number);
    if (x < 0 || x >= r.width || y < 0 || y >= r.height) throw Error("Centro fuera de la imagen.");
    const i = y * r.width + x;
    if (unique.has(i)) throw Error("Centro duplicado.");
    unique.add(i);
    if (r.labels[i] === 2) tumor++;
    else if (r.labels[i] === 4) stroma++;
    else other++;
  }
  const area = r.mpp ** 2 / 1e6;
  return {
    tumor,
    stroma,
    other,
    inTumor: ratio(tumor, counts.tumor * area),
    inStroma: ratio(stroma, counts.stroma * area),
  };
}
export function median(values: number[]) {
  const ordered = [...values].sort((a, b) => a - b);
  if (!ordered.length) return null;
  return (
    ((ordered[Math.floor((ordered.length - 1) / 2)] ?? 0) +
      (ordered[Math.floor(ordered.length / 2)] ?? 0)) /
    2
  );
}
