// SPDX-License-Identifier: MIT
import { type Region, validate } from "./core.ts";

// No service receives files. Only same-grid PNG tiles are accepted.
export async function pixels(file: File, mask: boolean) {
  if (file.size > 32 * 1024 * 1024) throw Error("Cada PNG debe ocupar como máximo 32 MiB.");
  const head = new DataView(await file.slice(0, 33).arrayBuffer());
  if (
    head.byteLength < 33 ||
    head.getUint32(0) !== 0x89504e47 ||
    head.getUint32(4) !== 0x0d0a1a0a ||
    head.getUint32(12) !== 0x49484452
  )
    throw Error("Se requiere un PNG válido.");
  const width = head.getUint32(16),
    height = head.getUint32(20);
  if (!width || !height || width > 8192 || height > 8192 || width * height > 10000000)
    throw Error("Utiliza regiones de hasta 10 megapíxeles y 8192 por lado.");
  if (mask && (head.getUint8(24) !== 8 || head.getUint8(25) !== 0))
    throw Error("Se necesita una máscara PNG gris de 8 bits, sin canal alfa ni paleta.");
  const bitmap = await createImageBitmap(file, {
    colorSpaceConversion: "none",
    imageOrientation: "none",
  });
  try {
    if (width !== bitmap.width || height !== bitmap.height)
      throw Error("Verifica la orientación del PNG.");
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw Error("No se pudo abrir el lienzo.");
    ctx.drawImage(bitmap, 0, 0);
    return ctx.getImageData(0, 0, width, height);
  } finally {
    bitmap.close();
  }
}
export async function openMask(file: File, mpp: number): Promise<Region> {
  const { data, width, height } = await pixels(file, true);
  const labels = new Uint8Array(width * height);
  for (let i = 0; i < labels.length; i++) {
    if (data[4 * i + 3] !== 255) throw Error("No se permite transparencia en la máscara.");
    labels[i] = data[4 * i] ?? 0;
  }
  const region = { width, height, mpp, labels };
  validate(region);
  return region;
}
export function demo(): Region {
  const width = 640,
    height = 410,
    labels = new Uint8Array(width * height);
  // Deliberately synthetic compartments for testing spatial calculations.
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const u = x + 10 * Math.sin(y / 19) + 5 * Math.sin((x + y) / 7) + 2 * Math.sin(y / 3);
      const v = y + 12 * Math.cos(x / 17) + 4 * Math.cos((x - y) / 9) + 2 * Math.cos(x / 3);
      const a = Math.hypot((u - 121) / 77, (v - 111) / 60),
        b = Math.hypot((u - 341) / 112, (v - 244) / 93),
        c = Math.hypot((u - 540) / 63, (v - 85) / 43),
        d = Math.hypot((u - 78) / 55, (v - 341) / 59),
        e = Math.hypot((u - 541) / 37, (v - 358) / 68);
      const s = Math.min(a, b, c, d, e);
      const f =
        Math.sin(u / 31) * Math.cos(v / 16) + 0.38 * Math.sin((u - v) / 19) + 0.17 * Math.cos(x / 9);
      labels[y * width + x] = b < 0.33 ? 8 : s < 1 ? 2 : f > 0.59 && s < 1.75 ? 5 : f > 1.13 ? 5 : 4;
    }
  return { width, height, labels, mpp: 1 };
}
