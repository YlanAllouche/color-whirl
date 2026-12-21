import assert from 'node:assert/strict';
import {
  applyRandomizedWidgetPaths, DEFAULT_FLUIDINK2D_CONFIG, generateRandomConfigNoPresetsFromSeed,
  normalizeWallpaperConfig, pruneWallpaperConfigForType
} from './types.js';
import { fluidInkPixels, fluidInkSize } from './generators/fluidink2d.js';
import { exportToSVG } from './export/svg.js';

function ink(fluidInk: Record<string, unknown> = {}) {
  const config = normalizeWallpaperConfig({ type: 'fluidink2d', width: 160, height: 90, fluidInk });
  assert.equal(config.type, 'fluidink2d');
  return config;
}

const original = ink();
assert.deepEqual(original.fluidInk, DEFAULT_FLUIDINK2D_CONFIG.fluidInk);
assert.deepEqual(ink({ swirl: -1, mixing: 2, flowSteps: 300, scale: 0 }).fluidInk,
  { swirl: 0, mixing: 1, flowSteps: 32, scale: 0.4 });
assert.equal(ink({ flowSteps: 3.8 }).fluidInk.flowSteps, 4);
assert.deepEqual(ink({ scale: Infinity, mixing: 'bad', flowSteps: NaN }).fluidInk, original.fluidInk);
const saved = pruneWallpaperConfigForType(original);
assert.deepEqual(pruneWallpaperConfigForType(normalizeWallpaperConfig(JSON.parse(JSON.stringify(saved)))), saved);
assert.ok(!('sheets' in saved));
await assert.rejects(exportToSVG(original), /not supported/);

const random = generateRandomConfigNoPresetsFromSeed(314, 'fluidink2d');
assert.equal(random.type, 'fluidink2d');
assert.deepEqual(generateRandomConfigNoPresetsFromSeed(314, 'fluidink2d'), random);
assert.deepEqual(applyRandomizedWidgetPaths({
  currentConfig: original, randomizedConfig: random, widgetId: 'fluidink2d'
}), { ...original, fluidInk: random.fluidInk });

const { pixels } = fluidInkPixels(original);
assert.deepEqual(fluidInkPixels(original).pixels, pixels);
assert.ok(new Set(pixels).size > 100);
for (const variant of [ink({ swirl: 0 }), ink({ flowSteps: 1 }), ink({ mixing: 1 }), ink({ scale: 2 }),
  { ...original, seed: 2 }, { ...original, colors: ['#ffffff'] }]) {
  assert.notDeepEqual(fluidInkPixels(variant).pixels, pixels);
}

// Compare aligned pixel centers at 3x. Only footprint filtering should change.
const larger = fluidInkPixels({ ...original, width: 480, height: 270 });
let error = 0;
for (let y = 0; y < 90; y++) {
  for (let x = 0; x < 160; x++) {
    for (let c = 0; c < 3; c++) {
      error += Math.abs(pixels[4 * (y * 160 + x) + c] - larger.pixels[4 * ((3*y+1)*480 + 3*x+1) + c]);
    }
  }
}
assert.ok(error / (160 * 90 * 3) < 8);
assert.deepEqual(fluidInkSize(7680, 4320), { width: 3840, height: 2160 });
assert.deepEqual(fluidInkSize(16384, 1), { width: 8192, height: 1 });
assert.deepEqual(fluidInkSize(1920, 1080, true), { width: 320, height: 180 });
