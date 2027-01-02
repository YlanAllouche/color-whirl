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
