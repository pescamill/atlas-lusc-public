import { test } from "node:test";
import assert from "node:assert/strict";
import { compare, fields, register, markers, match, plate, simulate } from "../pathology/paper.ts";

test("Public sheet is pixel-exact after a digital round trip", () => {
  const a = plate(),
    p = markers(a),
    tiles = register(a, p);
  assert.equal(tiles.length, 9);
  for (const [i, t] of tiles.entries()) {
    assert.deepEqual(t.raw.data, fields[i].a.data);
    assert.deepEqual(t.corrected.data, t.raw.data);
  }
  const [base, raw, adjusted] = compare(tiles, true);
  assert.equal(base.stats.truth, 365);
  assert.equal(base.stats.hits, 202);
  assert.equal(raw.stats.retained, base.stats.hits);
  assert.deepEqual(adjusted.stats, base.stats);
  assert.equal(compare(tiles, false)[0].stats.truth, 462);
});
test("Perspective registration rejects blank, mismatched and upside-down sheets", () => {
  const a = plate(),
    p = markers(a);
  assert.throws(() => register(a, []));
  assert.throws(() => register(a, [p[2], p[3], p[0], p[1]]));
  assert.throws(() => register(a, [p[0], p[0], p[1], p[2]]));
  a.data.fill(255);
  assert.deepEqual(markers(a), []);
  assert.throws(() => register(a, p));
});
test("Simulations keep true matches distinct from extra calls and spatial controls", () => {
  for (const [mode, preserved, total, called] of [
    [1, 183, 223, 244],
    [2, 173, 239, 254],
  ]) {
    const a = simulate(mode);
    const [base, , corrected] = compare(register(a, markers(a)), true);
    assert.equal(corrected.stats.retained, preserved);
    assert.equal(corrected.stats.hits, total);
    assert.equal(corrected.stats.calls, called);
    assert.ok(corrected.stats.retained <= base.stats.hits);
    assert.ok(corrected.control < corrected.stats.hits);
  }
});
test("A reference center cannot be counted twice", () => {
  const p = { x: 10, y: 20 };
  const r = match([p, p], [p, { x: 10, y: 27 }]);
  assert.equal(r.found.size, 1);
  assert.equal(r.used.size, 1);
});
