import assert from 'node:assert/strict';
import { Mesh, MeshPhysicalMaterial, Scene, ShaderLib, Vector4 } from 'three';
import {
  DEFAULT_TITANIUM, SOFTBOX_PRESETS, createStickMeshMaterial, createSurfaceMaterial, decodeAppStateFromBase64Url,
  encodeAppStateToBase64Url, materialPreset, normalizeTitanium, normalizeWallpaperConfig, pruneWallpaperConfigForType,
  updateTitanium
} from './index.js';

assert.deepEqual(normalizeTitanium(), DEFAULT_TITANIUM);
assert.deepEqual(normalizeTitanium({ angle: NaN, grain: Infinity }), DEFAULT_TITANIUM);
assert.deepEqual(normalizeTitanium({ angle: -3, grain: 2, detail: -1 }), { angle: 0, grain: 1, detail: 0 });
assert.equal(normalizeTitanium({ angle: 360 }).angle, 180);

const edited = { angle: 62, grain: 0.83, detail: 0.31 };
const config = normalizeWallpaperConfig({
  type: 'popsicle', seed: 1073, texture: 'glossy', lighting: { softbox: SOFTBOX_PRESETS.Window },
  facades: { side: { enabled: true, tintAmount: 0.25 } }, textureParams: { satin: { direction: 45 } }
});
assert.equal(config.textureParams.titanium, undefined);
const original = structuredClone(config);
Object.assign(config, materialPreset('titanium', config.textureParams));
config.textureParams.titanium = edited;
const c = pruneWallpaperConfigForType(config);
const state = decodeAppStateFromBase64Url(encodeAppStateToBase64Url({ v: 1, c, m: 'hybrid', f: 'png' }));
for (const input of [state.c, JSON.parse(JSON.stringify(c))]) {
  const restored = normalizeWallpaperConfig(input);
  assert.deepEqual(pruneWallpaperConfigForType(restored), c);
  Object.assign(restored, materialPreset(original.texture, restored.textureParams));
  assert.deepEqual(restored, { ...original, textureParams: { ...original.textureParams, titanium: edited } });
}

// Cloning loses Three's compile hooks. Both faces must receive live edits
// and retain the same seed, even when a wall has its own color.
const split = createStickMeshMaterial(config, 0, '#20242b', 1.2, 0.8);
assert.ok(Array.isArray(split));
const scene = new Scene();
scene.add(new Mesh(undefined, split));
const uniforms = split.map(material => {
  assert.ok(material instanceof MeshPhysicalMaterial);
  assert.equal(material.opacity, 0.8);
  const shader = { uniforms: {}, vertexShader: ShaderLib.physical.vertexShader, fragmentShader: ShaderLib.physical.fragmentShader };
  Reflect.apply(material.onBeforeCompile, material, [shader]);
  assert.equal(Reflect.get(shader.uniforms, 'tiSeed').value, config.seed);
  const uniform = Reflect.get(shader.uniforms, 'tiBrush').value;
  assert.ok(uniform instanceof Vector4);
  return uniform;
});
assert.deepEqual(uniforms[0], uniforms[1]);
const before = uniforms[0].clone();
updateTitanium(scene, { ...edited, angle: 0 });
const zero = uniforms[0].clone();
assert.notEqual(zero.x, before.x);
updateTitanium(scene, { ...edited, angle: 180 });
for (const v of uniforms) assert.deepEqual(v, zero);
updateTitanium(scene, { ...edited, grain: 0, detail: 1 });
for (const [i, v] of uniforms.entries()) {
  assert.ok(v.w > before.w);
  assert.equal(v.z, 0);
  assert.equal((split[i] as MeshPhysicalMaterial).anisotropy, 0);
}
config.palette.overrides = [{ enabled: true, texture: { type: 'metallic' } }];
const legacy = createSurfaceMaterial(config, 0, '#20242b', 1, 1);
assert.ok(legacy instanceof MeshPhysicalMaterial);
assert.equal(legacy.metalness, 0.95);
assert.equal(legacy.anisotropy, 0);
