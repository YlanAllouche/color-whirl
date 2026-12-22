import { DirectionalLight, Scene } from 'three';
import { addSceneLighting, addStudioLights } from './generators/studio.js';
import assert from 'node:assert/strict';
import { applyStudioPreset, STUDIO_PRESETS, studioSettings } from './config/studio.js';
import { normalizeWallpaperConfig, pruneWallpaperConfigForType } from './types.js';
import { decodeAppStateFromBase64Url, encodeAppStateToBase64Url } from './state.js';

for (const type of ['spheres3d', 'triangles3d', 'popsicle', 'sheets3d', 'svg3d', 'liquid3d', 'papercut3d']) {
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

const { lighting, shadows } = normalizeWallpaperConfig({ type: 'spheres3d', shadows: { enabled: true } });
const lights = (scene: Scene) => scene.children.filter((obj): obj is DirectionalLight => obj instanceof DirectionalLight);
const legacy = new Scene();
addSceneLighting(legacy, lighting, shadows);
assert.deepEqual(lights(legacy).map(l => l.intensity), [lighting.intensity, lighting.intensity * 0.3]);
const paper = normalizeWallpaperConfig({ type: 'papercut3d' });
for (const settings of [paper.lighting, applyStudioPreset(paper.lighting, STUDIO_PRESETS[0])]) {
  const scene = new Scene();
  const key = addStudioLights(scene, settings, 'papercut');
  assert.deepEqual(lights(scene), [key]);
  assert.equal(key.color.getHex(), 0xffffff);
  assert.equal(key.intensity, paper.lighting.intensity);
}
const popsicle = new Scene();
addStudioLights(popsicle, lighting, 'popsicle-web');
assert.equal(lights(popsicle)[2].intensity, lighting.intensity * 0.25);
const colored = { ...lighting, keyColor: '#ff0000', fillColor: '#00ff00', rimColor: '#0000ff' };
for (const rig of ['standard', 'sheets', 'popsicle-web', 'papercut'] as const) {
  const scene = new Scene();
  addSceneLighting(scene, colored, shadows, rig);
  const lamps = lights(scene);
  assert.deepEqual(lamps.map(l => l.color.getHexString()), ['ff0000', '00ff00', '0000ff']);
  assert.deepEqual(lamps.map(l => l.castShadow), [true, false, false]);
  assert.equal(lamps[1].intensity, lighting.intensity * (rig === 'sheets' ? 0.26 : 0.3));
  assert.ok(lamps[2].position.z < 0);
}
const disabled = new Scene();
addSceneLighting(disabled, { ...colored, enabled: false }, shadows);
assert.equal(lights(disabled).length, 0);
