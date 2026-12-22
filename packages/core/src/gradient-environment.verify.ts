import assert from 'node:assert/strict';
import { GRADIENT_PRESETS } from './config/gradient-environment.js';
import { normalizeWallpaperConfig, pruneWallpaperConfigForType } from './types.js';
import { decodeAppStateFromBase64Url, encodeAppStateToBase64Url } from './state.js';

for (const type of ['spheres3d', 'triangles3d', 'sheets3d', 'popsicle', 'svg3d', 'papercut3d', 'liquid3d']) {
  const config = normalizeWallpaperConfig({ type, texture: 'pearlescent' });
  assert.equal('gradient' in config.environment, false);
  for (const gradient of Object.values(GRADIENT_PRESETS)) {
    const environment = { enabled: true, style: 'gradient', rotation: 235, intensity: 1.5, gradient };
    const c = pruneWallpaperConfigForType(normalizeWallpaperConfig({ ...config, environment }));
    assert.deepEqual(c, { ...pruneWallpaperConfigForType(config), environment });
    const encoded = encodeAppStateToBase64Url({ v: 1, m: 'raster', f: 'png', c });
    assert.deepEqual(decodeAppStateFromBase64Url(encoded).c.environment, environment);
  }
}

const gradientConfig = (gradient?: unknown) => normalizeWallpaperConfig({
  type: 'spheres3d', environment: { style: 'gradient', gradient, intensity: -1, rotation: Infinity }
}).environment;
assert.deepEqual(gradientConfig().gradient, GRADIENT_PRESETS.Aurora);
assert.deepEqual(gradientConfig({ sky: '#AABBCC', horizon: 'blue', ground: 10, tilt: 110 }), {
  enabled: true, style: 'gradient', intensity: 0, rotation: 0,
  gradient: { ...GRADIENT_PRESETS.Aurora, sky: '#aabbcc', tilt: 90 }
});
