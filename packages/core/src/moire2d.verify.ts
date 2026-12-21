import assert from 'node:assert/strict';
import {
  applyRandomizedWidgetPaths, DEFAULT_MOIRE2D_CONFIG, generateRandomConfigNoPresetsFromSeed,
  normalizeWallpaperConfig, pruneWallpaperConfigForType
} from './types.js';
import { moirePixels } from './generators/moire2d.js';
import { exportToSVG } from './export/svg.js';

function recipe(moire: unknown = {}) {
  const c = normalizeWallpaperConfig({ type: 'moire2d', width: 160, height: 90, moire });
  assert.equal(c.type, 'moire2d');
  return c;
}

const base = recipe();
assert.deepEqual(base.moire, DEFAULT_MOIRE2D_CONFIG.moire);
const bad = recipe({ a: { pitch: -1, phase: 4, angleDeg: -270, pattern: 'dots' }, b: null, detail: Infinity });
assert.deepEqual(bad.moire.a, { pitch: 2, phase: 1, angleDeg: -180, pattern: 'waves' });
assert.deepEqual(bad.moire.b, base.moire.b);
assert.equal(bad.moire.detail, base.moire.detail);
const saved = pruneWallpaperConfigForType(base);
assert.deepEqual(pruneWallpaperConfigForType(normalizeWallpaperConfig(JSON.parse(JSON.stringify(saved)))), saved);
assert.ok(!('fluidInk' in saved));
await assert.rejects(exportToSVG(base), /not supported/);
const random = generateRandomConfigNoPresetsFromSeed(762, 'moire2d');
assert.equal(random.type, 'moire2d');
assert.deepEqual(generateRandomConfigNoPresetsFromSeed(762, 'moire2d'), random);
assert.deepEqual(applyRandomizedWidgetPaths({
  currentConfig: base, randomizedConfig: random, widgetId: 'moire2d'
}), { ...base, moire: random.moire });

const frame = moirePixels(base).pixels;
assert.deepEqual(frame, moirePixels(base).pixels);
assert.notDeepEqual(frame, moirePixels({ ...base, seed: 31 }).pixels);
for (const key of ['a', 'b'] as const) {
  for (const edit of [{ pitch: 17 }, { angleDeg: 3 }, { phase: 0.5 },
    { pattern: 'rings' }, { pattern: 'lines' }, { pattern: 'mesh' }]) {
    const other = key === 'a' ? 'b' : 'a';
    const changed = recipe({ [key]: edit });
    assert.deepEqual(changed.moire[other], base.moire[other]);
    assert.notDeepEqual(frame, moirePixels(changed).pixels);
  }
}

// Both gratings exceed Nyquist at these sizes. Equal phases should give
// uniform coverage, while a small pitch difference must retain the slow beat.
const grid = { pattern: 'lines', pitch: 3, angleDeg: 0, phase: 0 };
function gray(pitch: number, phase = 0) {
  return { ...recipe({ a: grid, b: { ...grid, pitch, phase } }), colors: ['#fff'], backgroundColor: '#000' };
}
const uniform = moirePixels(gray(3)).pixels;
assert.ok(uniform.every((v, i) => v === uniform[i % 4]));
assert.deepEqual(moirePixels(gray(3, 1)).pixels, uniform);
const beat = gray(3.03);
const small = moirePixels(beat).pixels;
const large = moirePixels(beat, 480, 270).pixels;
assert.ok(new Set(small).size > 50);
for (let y = 0; y < 90; y++) {
  for (let x = 0; x < 160; x++) {
    assert.equal(small[4 * (160 * y + x)], large[4 * (480 * (3 * y + 1) + 3 * x + 1)]);
  }
}
