import assert from 'node:assert/strict';
import { applyStudioPreset, STUDIO_PRESETS, studioSettings } from './config/studio.js';
import { normalizeWallpaperConfig, pruneWallpaperConfigForType } from './types.js';
import { decodeAppStateFromBase64Url, encodeAppStateToBase64Url } from './state.js';

for (const type of ['spheres3d', 'triangles3d', 'popsicle', 'sheets3d', 'svg3d']) {
  const config = normalizeWallpaperConfig({ type, lighting: { traceSamples: 12 } });
  const original = structuredClone(config);
  assert.equal(config.lighting.keyColor, undefined);
  assert.deepEqual(studioSettings(config.lighting), {
    keyColor: '#ffffff', fillColor: '#ffffff', rimColor: '#ffffff', rimStrength: 0
  });
  for (const preset of STUDIO_PRESETS) {
    const { name, ...settings } = preset;
    const c = pruneWallpaperConfigForType({ ...config, lighting: applyStudioPreset(config.lighting, preset) });
    assert.deepEqual(c.lighting, { ...original.lighting, ...settings }, name);
    const encoded = encodeAppStateToBase64Url({ v: 1, m: 'raster', f: 'png', c });
    assert.deepEqual(normalizeWallpaperConfig(decodeAppStateFromBase64Url(encoded).c).lighting, c.lighting);
  }
  assert.deepEqual(config, original);
}

const invalid = normalizeWallpaperConfig({ lighting: {
  keyColor: '#FFAAbb', fillColor: 'pink', rimColor: 42, rimStrength: 100
} });
assert.deepEqual(studioSettings(invalid.lighting), {
  keyColor: '#ffaabb', fillColor: '#ffffff', rimColor: '#ffffff', rimStrength: 2
});
assert.equal('lighting' in pruneWallpaperConfigForType(normalizeWallpaperConfig({ type: 'bands2d' })), false);
