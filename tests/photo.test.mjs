import test from "node:test";
import assert from "node:assert/strict";
import { checkFraming, analyzePhoto, frame, panels, comparison } from "../pathology/photo.ts";

function raster(width, height, pixel) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) data.set([...pixel(x, y), 255], (y * width + x) * 4);
  return { data, width, height };
}
const pink = [210, 151, 175],
  purple = [100, 53, 113],
  gray = [80, 80, 80];
const field = raster(120, 120, (x, y) => (x < 40 && y < 40 ? purple : [210, 151 + (x % 2) * 5, 175]));
test("Violet coverage and fractional ties in the darkest fifth", () => {
  const s = analyzePhoto(field, frame(field));
  assert.equal(s.share, 100 / 9);
  assert.equal(s.peak, 0);
  assert.equal(s.tiles[0], 100);
  assert.ok(Math.abs(s.tiles.reduce((a, b) => a + b, 0) - 180) < 1e-6);
  assert.ok(s.low <= s.share && s.share <= s.high);
  assert.match(comparison(s, s), /superponen/);
});
test("A uniformly patterned grid has no distinct peak", () => {
  const a = raster(120, 120, (x) => (x % 2 ? pink : purple));
  const s = analyzePhoto(a, frame(a));
  assert.equal(s.share, 50);
  assert.equal(s.peak, null);
});
test("Unsupported fields abstain and invalid bounds are rejected", () => {
  for (const a of [
    raster(120, 120, () => pink),
    raster(120, 120, () => gray),
    raster(120, 120, (x) => (x < 60 ? pink : purple)),
    raster(63, 120, (x) => (x % 2 ? pink : purple)),
  ]) {
    const s = analyzePhoto(a, frame(a));
    assert.ok(s.refusal);
    assert.equal(s.share, null);
    assert.equal(s.peak, null);
    assert.ok(s.tiles.every((v) => v === null));
  }
  assert.throws(() => analyzePhoto(field, { ...frame(field), x: 1 }));
  assert.throws(() => panels({ ...field, width: 1 }));
});
test("Two pink panels split on a dark rule, ignoring narrow decorative strips", () => {
  const a = raster(600, 400, (x, y) =>
    y > 330 ? pink : y >= 40 && y < 220 && x >= 20 && x < 580 && x !== 300 ? pink : gray,
  );
  const boxes = panels(a);
  assert.equal(boxes.length, 2);
  assert.ok(boxes[0].x + boxes[0].w < 300 && boxes[1].x > 300);
  assert.deepEqual(panels(raster(90, 90, () => gray)), []);
});

test("Framing check repeats on independent inset grids and skips refused crops", () => {
  assert.match(checkFraming(field, frame(field)).framing, /mismo sector/);
  assert.equal(checkFraming(field, { ...frame(field), w: 40 }).framing, "");
});
