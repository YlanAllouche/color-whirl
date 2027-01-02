import assert from 'node:assert/strict';
import { normalizeBackgroundGradient } from './config/background.js';
import { DEFAULT_CONFIG_BY_TYPE, normalizeWallpaperConfig, pruneWallpaperConfigForType } from './types.js';
import { decodeAppStateFromBase64Url, encodeAppStateToBase64Url } from './state.js';

const red = { position: 0, color: '#ff0000' };
const blue = { position: 1, color: '#0000ff' };
const linear = { type: 'linear', stops: [red, blue], angle: 0, centerX: 0.5, centerY: 0.5, size: 0.75 } as const;
assert.deepEqual(normalizeBackgroundGradient({ type: 'linear', angle: 0, stops: [
  blue, null, { position: -1, color: '#FF0000' }, { position: NaN, color: red.color }
]}), linear);
assert.equal(normalizeBackgroundGradient({ ...linear, stops: [red, { ...blue, color: 'bad' }] }), undefined);
assert.deepEqual(normalizeBackgroundGradient({ ...linear, stops: Array(12).fill(red), size: 0, centerX: 4 }),
  { ...linear, stops: Array(8).fill(red), size: 0.05, centerX: 1 });
for (const type of Object.keys(DEFAULT_CONFIG_BY_TYPE)) {
  const solid = pruneWallpaperConfigForType(normalizeWallpaperConfig({ type }));
  assert.equal('backgroundGradient' in solid, false);
  const c = pruneWallpaperConfigForType(normalizeWallpaperConfig({ type, backgroundGradient: linear }));
  assert.deepEqual(c, { ...solid, backgroundGradient: linear });
  const saved = encodeAppStateToBase64Url({ v: 1, m: 'raster', f: 'png', c });
  assert.deepEqual(decodeAppStateFromBase64Url(saved).c.backgroundGradient, linear);
}

const { backgroundSampler, svgBackground } = await import('./generators/background.js');
const radial = { ...linear, type: 'radial', centerX: 0.25, size: 0.5 } as const;
assert.deepEqual(backgroundSampler(linear, 200, 100)(100, 50), [127.5, 0, 127.5]);
assert.deepEqual(backgroundSampler(radial, 200, 100)(50, 50), [255, 0, 0]);
assert.deepEqual(backgroundSampler(radial, 200, 100)(100, 50), [0, 0, 255]);
assert.equal(svgBackground(100, 100, 'red'), '<rect width="100%" height="100%" fill="red"/>');
assert.match(svgBackground(200, 100, 'red', radial), /cx="50" cy="50" r="50"/);
const { exportToSVG } = await import('./export/svg.js');
for (const type of ['spheres3d', 'circles2d', 'topography2d']) {
  const recipe = normalizeWallpaperConfig({ type, width: 160, height: 90, backgroundGradient: linear });
  const { data } = await exportToSVG(recipe);
  assert.match(String(data), /linearGradient id="cw-background"/);
  assert.match(String(data), /fill="url\(#cw-background\)"/);
}

// These generators incorporate the backdrop in their pigment equations.
// A constant gradient must reduce to the old solid, within byte rounding.
const { fluidInkPixels } = await import('./generators/fluidink2d.js');
const { moirePixels } = await import('./generators/moire2d.js');
for (const type of ['fluidink2d', 'moire2d']) {
  const sample = (stops?: readonly { color: string; position: number }[]) => {
    const c = normalizeWallpaperConfig({
      type, width: 64, height: 48, backgroundColor: red.color,
      backgroundGradient: stops && { ...linear, stops }
    });
    if (c.type === 'fluidink2d') return fluidInkPixels(c).pixels;
    if (c.type === 'moire2d') return moirePixels(c).pixels;
    throw new Error('Unexpected sampled generator');
  };
  const solid = sample();
  const constant = sample([red, { ...red, position: 1 }]);
  assert.ok(solid.every((v, i) => Math.abs(v - constant[i]) <= 1));
  assert.notDeepEqual(solid, sample(linear.stops));
}
