// SPDX-License-Identifier: MIT
import type { Region } from "./core.ts";
export type Vertex = [number, number];
export type Polygon = { points: Vertex[]; label: number };
// Even-odd polygon fill at pixel centers, without anti-aliasing between class labels.
export function paint(r: Region, polygon: Polygon) {
  const { points, label } = polygon;
  if (points.length < 3 || points.length > 2048 || !Number.isInteger(label) || label < 0 || label > 16)
    throw Error("Usa de 3 a 2048 vértices y una clase válida.");
  let top = r.height,
    bottom = 0;
  for (const [x, y] of points) {
    if (!Number.isFinite(x + y) || x < 0 || x > r.width || y < 0 || y > r.height)
      throw Error("Coordenadas fuera de la imagen.");
    top = Math.min(top, Math.floor(y));
    bottom = Math.max(bottom, Math.ceil(y));
  }
  let changed = 0;
  for (let y = top; y < bottom; y++) {
    const line = y + 0.5;
    const hits: number[] = [];
    let a = points.at(-1);
    for (const b of points) {
      if (a && a[1] > line !== b[1] > line)
        hits.push(a[0] + ((line - a[1]) * (b[0] - a[0])) / (b[1] - a[1]));
      a = b;
    }
    hits.sort((a, b) => a - b);
    for (let i = 0; i + 1 < hits.length; i += 2) {
      const start = Math.ceil((hits[i] ?? 0) - 0.5),
        end = Math.ceil((hits[i + 1] ?? 0) - 0.5);
      r.labels.fill(label, y * r.width + start, y * r.width + end);
      changed += end - start;
    }
  }
  if (!changed) throw Error("El polígono no cubre píxeles. Revisa los vértices.");
}
// A one-channel, lossless, metadata-free PNG. Browser canvas export produces RGBA instead.
function chunk(name: string, data: Uint8Array) {
  const block = new Uint8Array(data.length + 12);
  const view = new DataView(block.buffer);
  view.setUint32(0, data.length);
  block.set(new TextEncoder().encode(name), 4);
  block.set(data, 8);
  let crc = 0xffffffff;
  for (const v of block.subarray(4, -4)) {
    crc ^= v;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  view.setUint32(block.length - 4, crc ^ 0xffffffff);
  return block;
}
export async function encode(r: Region) {
  const head = new Uint8Array(13),
    view = new DataView(head.buffer);
  view.setUint32(0, r.width);
  view.setUint32(4, r.height);
  head[8] = 8;
  const rows = new Uint8Array((r.width + 1) * r.height);
  for (let y = 0; y < r.height; y++)
    rows.set(r.labels.subarray(y * r.width, (y + 1) * r.width), y * (r.width + 1) + 1);
  const compressed = new Blob([rows]).stream().pipeThrough(new CompressionStream("deflate"));
  const data = new Uint8Array(await new Response(compressed).arrayBuffer());
  return new Blob(
    [
      new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
      chunk("IHDR", head),
      chunk("IDAT", data),
      chunk("IEND", new Uint8Array()),
    ],
    { type: "image/png" },
  );
}
