// SPDX-License-Identifier: MIT
// Exploratory colour measurements only. No model of cells or patient outcomes.
export type Raster = { width: number; height: number; data: Uint8ClampedArray | Uint8Array };
export type Box = { x: number; y: number; w: number; h: number };
export const frame = (a: Raster): Box => ({ x: 0, y: 0, w: a.width, h: a.height });
const chromatic = (r: number, g: number, b: number) =>
  r >= 55 && b >= 45 && r - g >= 9 && b - g >= 3 && g < 235;
const light = (r: number, g: number, b: number) => (r + 2 * g + b) / 4;
function check(a: Raster) {
  if (
    !Number.isInteger(a.width) ||
    !Number.isInteger(a.height) ||
    a.width < 1 ||
    a.height < 1 ||
    a.width * a.height > 5000000 ||
    a.data.length !== 4 * a.width * a.height
  )
    throw Error("Dimensiones incompatibles.");
}
function inset(b: Box) {
  const x = Math.round(0.034 * b.w),
    y = Math.round(0.065 * b.h);
  return { x: b.x + x, y: b.y + y, w: b.w - 2 * x, h: b.h - 2 * y };
}
// Connected components of coloured tiles. A dark vertical rule can separate adjacent photos.
export function panels(a: Raster): Box[] {
  check(a);
  const step = Math.max(4, Math.round(Math.max(a.width, a.height) / 155));
  const W = Math.ceil(a.width / step),
    H = Math.ceil(a.height / step);
  const hit = new Uint8Array(W * H),
    components: Box[] = [];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      let n = 0,
        total = 0;
      for (let j = y * step; j < Math.min(a.height, (y + 1) * step); j += 2)
        for (let i = x * step; i < Math.min(a.width, (x + 1) * step); i += 2) {
          const k = (j * a.width + i) * 4;
          if (chromatic(a.data[k] ?? 0, a.data[k + 1] ?? 0, a.data[k + 2] ?? 0)) n++;
          total++;
        }
      if (n >= 0.38 * total) hit[y * W + x] = 1;
    }
  for (let id = 0; id < hit.length; id++) {
    if (!hit[id]) continue;
    let l = W,
      r = 0,
      t = H,
      b = 0;
    const q = [id];
    hit[id] = 0;
    for (const k of q) {
      const u = k % W,
        v = Math.floor(k / W);
      l = Math.min(l, u);
      r = Math.max(r, u);
      t = Math.min(t, v);
      b = Math.max(b, v);
      for (const j of [u ? k - 1 : -1, u < W - 1 ? k + 1 : -1, k + W, k - W]) {
        if (hit[j]) {
          q.push(j);
          hit[j] = 0;
        }
      }
    }
    const x = l * step,
      y = t * step,
      w = Math.min((r + 1) * step, a.width) - x,
      h = Math.min((b + 1) * step, a.height) - y;
    if (
      w < 56 ||
      h < 56 ||
      w > 4.5 * h ||
      h > 4.5 * w ||
      w * h < 0.018 * a.width * a.height ||
      q.length < 0.42 * (1 + r - l) * (1 + b - t)
    )
      continue;
    components.push({ x, y, w, h });
  }
  const boxes: Box[] = [];
  for (const c of components.sort((a, b) => b.w * b.h - a.w * a.h).slice(0, 4)) {
    if (c.w * c.h > 0.85 * a.width * a.height && c.w < 2 * c.h) return [frame(a)];
    if (c.w > 2 * c.h) {
      let best = 0.5,
        split = -1;
      for (let i = Math.floor(c.w * 0.28); i < 0.73 * c.w; i++) {
        let n = 0,
          total = 0;
        for (let j = Math.floor(0.08 * c.h); j < 0.92 * c.h; j++) {
          const k = ((c.y + j) * a.width + c.x + i) * 4;
          const r = a.data[k] ?? 0,
            g = a.data[k + 1] ?? 0,
            b = a.data[k + 2] ?? 0;
          if (light(r, g, b) < 110 && Math.max(r, g, b) - Math.min(r, g, b) < 32) n++;
          total++;
        }
        if (n / total > best) {
          split = i;
          best = n / total;
        }
      }
      if (split > 0) {
        boxes.push(inset({ ...c, w: split }), inset({ ...c, x: c.x + split, w: c.w - split }));
        continue;
      }
    }
    boxes.push(inset(c));
  }
  return boxes
    .sort((a, b) => (Math.abs(a.y - b.y) < Math.min(a.h, b.h) * 0.4 ? a.x - b.x : a.y - b.y))
    .slice(0, 4);
}
export function analyzePhoto(image: Raster, box: Box) {
  check(image);
  const { x, y, w, h } = box;
  if (
    ![x, y, w, h].every(Number.isInteger) ||
    x < 0 ||
    y < 0 ||
    w < 1 ||
    h < 1 ||
    x + w > image.width ||
    y + h > image.height
  )
    throw Error("Revisa los límites del recorte.");
  const grid = Array.from({ length: 9 }, () => ({ valid: 0, dark: 0, total: 0 }));
  const mask = new Uint8Array(w * h),
    shade = new Uint8Array(w * h).fill(255),
    hist = new Uint32Array(256);
  let count = 0,
    standard = 0,
    strict = 0,
    loose = 0,
    sum = 0,
    squares = 0,
    gradient = 0,
    edges = 0;
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const k = ((j + y) * image.width + i + x) * 4;
      const r = image.data[k] ?? 0,
        g = image.data[k + 1] ?? 0,
        b = image.data[k + 2] ?? 0;
      const cell = grid[Math.floor((j * 3) / h) * 3 + Math.floor((i * 3) / w)];
      if (!cell) continue;
      cell.total++;
      if (!chromatic(r, g, b)) continue;
      const lum = light(r, g, b);
      const tone = Math.floor(lum);
      shade[j * w + i] = tone;
      hist[tone] = (hist[tone] ?? 0) + 1;
      count++;
      cell.valid++;
      sum += lum;
      squares += lum * lum;
      const violet = b - (0.8 * r + 0.2 * g);
      if (violet >= 0 && lum < 155) {
        standard++;
        mask[j * w + i] = 1;
      }
      if (violet >= 6 && lum < 145) strict++;
      if (violet >= -6 && lum < 165) loose++;
      if (i > 0 && j > 0) {
        gradient +=
          Math.abs(g - (image.data[k - 3] ?? g)) +
          Math.abs(g - (image.data[k - 4 * image.width + 1] ?? g));
        edges += 2;
      }
    }
  const coverage = count / (w * h),
    contrast = count ? Math.sqrt(Math.max(0, squares / count - (sum / count) ** 2)) : 0;
  const detail = edges ? gradient / edges : 0;
  const refusal =
    Math.min(w, h) < 64
      ? "El recorte tiene menos de 64 píxeles en un lado."
      : coverage < 0.35
        ? "Falta superficie con tonos rosa o violeta. Excluye márgenes, reflejos y texto."
        : contrast < 9 || detail < 1.2
          ? "No hay suficiente contraste o detalle para comparar zonas."
          : "";
  const valid = !refusal;
  const share = valid ? (100 * standard) / count : null;
  const low = valid ? (100 * strict) / count : null,
    high = valid ? (100 * loose) / count : null;
  let remaining = count * 0.2,
    cut = 0;
  while (cut < 255 && remaining > (hist[cut] ?? 0)) {
    remaining -= hist[cut] ?? 0;
    cut++;
  }
  const atCut = remaining / Math.max(1, hist[cut] ?? 0);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const tone = shade[j * w + i] ?? 255;
      if (tone === 255 || tone > cut) continue;
      const cell = grid[Math.floor((j * 3) / h) * 3 + Math.floor((i * 3) / w)];
      if (cell) cell.dark += tone === cut ? atCut : 1;
    }
  const tiles = grid.map((c) => (valid && c.valid >= 0.35 * c.total ? (100 * c.dark) / c.valid : null));
  const ranked = tiles
    .flatMap((value, index) => (value === null ? [] : [{ value, index }]))
    .sort((a, b) => b.value - a.value);
  const strongest = ranked[0],
    weakest = ranked.at(-1);
  const peak =
    strongest &&
    weakest &&
    ranked.length >= 5 &&
    ranked[1]?.value !== strongest.value &&
    strongest.value - weakest.value >= 5
      ? strongest.index
      : null;
  return { box, coverage, detail, contrast, refusal, share, low, high, tiles, peak, mask };
}
export type Scan = ReturnType<typeof analyzePhoto>;
export const sectors = [
  "superior izquierda",
  "superior central",
  "superior derecha",
  "central izquierda",
  "central",
  "central derecha",
  "inferior izquierda",
  "inferior central",
  "inferior derecha",
];
export function comparison(a: Scan, b: Scan) {
  if (a.low === null || b.low === null || a.high === null || b.high === null)
    return "Falta una lectura utilizable en alguno de los dos campos.";
  if (a.low > b.high || b.low > a.high)
    return `El campo ${a.low > b.high ? "A" : "B"} tiene más superficie violeta oscura incluso con los umbrales alternativos.`;
  return "Los intervalos de sensibilidad se superponen. La diferencia entre A y B podría depender del umbral.";
}

export function checkFraming(image: Raster, box: Box) {
  const scan = analyzePhoto(image, box);
  const trims =
    scan.peak === null
      ? []
      : [0.05, 0.1].map((f) => {
          const dx = Math.round(box.w * f),
            dy = Math.round(box.h * f);
          return analyzePhoto(image, {
            x: box.x + dx,
            y: box.y + dy,
            w: box.w - 2 * dx,
            h: box.h - 2 * dy,
          }).peak;
        });
  const framing =
    trims.length === 0
      ? ""
      : trims.some((i) => i === null)
        ? "Al quitar bordes se pierde el máximo o falta detalle."
        : trims.every((i) => i === scan.peak)
          ? "El máximo sigue en el mismo sector al quitar el 5 % y el 10 % de cada borde."
          : "El máximo cambia de sector al quitar bordes. Revisa el encuadre.";
  return { ...scan, framing };
}
