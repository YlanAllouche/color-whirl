import assert from 'node:assert/strict';
import { generateRandomConfigNoPresetsFromSeed, normalizeWallpaperConfig } from './types.js';
import { createFoldedLayers } from './generators/sheets-geometry.js';

function recipe(sheets: Record<string, unknown>, seed = 15) {
  const config = normalizeWallpaperConfig({ type: 'sheets3d', sheets, seed, geometry: { quality: 0 } });
  assert.equal(config.type, 'sheets3d');
  return config;
}

const clamped = recipe({ layers: 900, folds: -1, spacing: 0, wrap: 3, twistDeg: 200, amplitude: 'invalid' });
assert.equal(clamped.sheets.layers, 24);
assert.equal(clamped.sheets.folds, 1);
assert.equal(clamped.sheets.spacing, 0.05);
assert.equal(clamped.sheets.wrap, 1);
assert.equal(clamped.sheets.twistDeg, 180);
assert.equal(clamped.sheets.amplitude, recipe({}).sheets.amplitude);

const stack = createFoldedLayers(recipe({}));
assert.equal(stack.length, 8);
const positions = stack[0].getAttribute('position');
assert.deepEqual(positions.array, createFoldedLayers(recipe({}))[0].getAttribute('position').array);
assert.notDeepEqual(positions.array, createFoldedLayers(recipe({}, 16))[0].getAttribute('position').array);

for (const layer of stack) {
  const uv = layer.getAttribute('uv');
  let end = 0;
  while (end < uv.count && uv.getX(end) < 1) end++;
  assert.ok(end > 0 && end < uv.count);
  for (const key of ['position', 'normal', 'sheetGap']) {
    const attr = layer.getAttribute(key);
    assert.ok(attr.array.every(Number.isFinite));
    for (let i = 0; i < attr.count; i += end + 1) {
      for (let k = 0; k < attr.itemSize; k++) {
        const a = attr.array[i * attr.itemSize + k];
        const b = attr.array[(i + end) * attr.itemSize + k];
        assert.ok(Math.abs(a - b) < 1e-5, `discontinuous ${key} at wrap seam`);
      }
    }
  }
}

const open = createFoldedLayers(recipe({ layers: 1, wrap: 0.25, pinch: 1, twistDeg: -180 }));
assert.equal(open.length, 1);
const edge = open[0].getAttribute('position');
assert.ok(edge.array.every(Number.isFinite));
assert.ok(edge.count < positions.count);

for (let seed = 1; seed <= 50; seed++) {
  const config = generateRandomConfigNoPresetsFromSeed(seed, 'sheets3d');
  assert.equal(config.type, 'sheets3d');
  const normalized = normalizeWallpaperConfig(config);
  assert.equal(normalized.type, 'sheets3d');
  assert.deepEqual(config.sheets, normalized.sheets);
  assert.ok(config.camera.elevation > 0);
}
console.log('Sheets geometry, seam continuity and seeded recipes verified.');
