import assert from 'node:assert/strict';
import { DEFAULT_STUDIO_FLOOR, normalizeStudioFloor, supportsStudioFloor } from './config/studio-floor.js';
import { DEFAULT_CONFIG_BY_TYPE, normalizeWallpaperConfig, pruneWallpaperConfigForType } from './types.js';
import { decodeAppStateFromBase64Url, encodeAppStateToBase64Url } from './state.js';

const studioFloor = { ...DEFAULT_STUDIO_FLOOR, enabled: true };
assert.deepEqual(normalizeStudioFloor({ enabled: true }), studioFloor);
assert.deepEqual(normalizeStudioFloor({ enabled: 1, height: -3, softness: NaN, strength: 2 }),
  { ...DEFAULT_STUDIO_FLOOR, height: -0.3, strength: 1 });
assert.equal(normalizeStudioFloor([]), undefined);
for (const type of Object.keys(DEFAULT_CONFIG_BY_TYPE)) {
  const original = pruneWallpaperConfigForType(normalizeWallpaperConfig({ type }));
  assert.ok(!('studioFloor' in original));
  const c = pruneWallpaperConfigForType(normalizeWallpaperConfig({ type, studioFloor }));
  const supported = supportsStudioFloor(c.type);
  assert.deepEqual(c, supported ? { ...original, studioFloor } : original);
  const saved = encodeAppStateToBase64Url({ v: 1, c, m: 'raster', f: 'png' });
  assert.deepEqual(decodeAppStateFromBase64Url(saved).c.studioFloor, supported ? studioFloor : undefined);
}
