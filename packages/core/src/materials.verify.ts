import assert from 'node:assert/strict';
import { Mesh, MeshPhysicalMaterial, Scene } from 'three';
import {
  STUDIO_PRESETS, applyStudioPreset,
  DEFAULT_PEARLESCENT, DEFAULT_SATIN, DEFAULT_TITANIUM, DEFAULT_VELLUM, MATERIAL_PRESETS, materialPreset, normalizeWallpaperConfig, pruneWallpaperConfigForType,
  encodeAppStateToBase64Url, decodeAppStateFromBase64Url, createSurfaceMaterial, createStickMeshMaterial,
  addSheetLayers, createSheetLightInput, updateSatin
} from './index.js';

const afterglow = STUDIO_PRESETS.find(p => p.name === 'Afterglow');
assert.ok(afterglow);

for (const type of ['sheets3d', 'popsicle', 'spheres3d', 'triangles3d', 'svg3d', 'sculpture3d', 'liquid3d', 'papercut3d']) {
  const original = normalizeWallpaperConfig({
    type, texture: 'matte', seed: 43, width: 720, height: 405,
    colors: ['#241650', '#feaa89'], backgroundColor: '#224466',
    lighting: { intensity: 2.4 }, camera: { zoom: 1.7, azimuth: 48 },
    palette: { overrides: [null, { enabled: true, texture: { type: 'metallic' } }] }
  });
  original.lighting = applyStudioPreset(original.lighting, afterglow);
  const before = structuredClone(original);
  assert.equal(original.textureParams.satin, undefined);
  const matte = createSurfaceMaterial(original, 0, original.colors[0], 1, 1);
  assert.ok(matte instanceof MeshPhysicalMaterial);
  assert.equal(matte.roughness, 0.9);
  assert.equal(matte.anisotropy, 0);

  for (const { value } of MATERIAL_PRESETS) {
    const applied = { ...original, ...materialPreset(value, original.textureParams) };
    const expected = structuredClone(before);
    expected.texture = value;
    if (value === 'pearlescent') expected.textureParams.pearlescent = { ...DEFAULT_PEARLESCENT };
    if (value === 'titanium') expected.textureParams.titanium = { ...DEFAULT_TITANIUM };
    if (value === 'vellum') expected.textureParams.vellum = { ...DEFAULT_VELLUM };
    if (value === 'satin') expected.textureParams.satin = { ...DEFAULT_SATIN };
    assert.deepEqual(applied, expected);
    assert.deepEqual(original, before);
  }

  const satin = { ...original, ...materialPreset('satin', original.textureParams) };
  satin.textureParams.satin = { strength: 0.73, direction: 45 };
  const c = pruneWallpaperConfigForType(satin);
  const m = type === 'sheets3d' ? 'path' : 'hybrid';
  const state = decodeAppStateFromBase64Url(encodeAppStateToBase64Url({ v: 1, c, m, f: 'png' }));
  assert.equal(state.m, m);
  for (const recipe of [state.c, JSON.parse(JSON.stringify(c))]) {
    const restored = normalizeWallpaperConfig(recipe);
    assert.deepEqual(pruneWallpaperConfigForType(restored), c);
    const material = type === 'popsicle'
      ? createStickMeshMaterial(restored, 0, c.colors[0], 1, 0.8)
      : createSurfaceMaterial(restored, 0, c.colors[0], 1, 0.8);
    assert.ok(material instanceof MeshPhysicalMaterial);
    assert.equal(material.anisotropy, 0.73);
    assert.equal(material.anisotropyRotation, Math.PI / 4);
    assert.equal(material.opacity, 0.8);
    const override = createSurfaceMaterial(restored, 1, c.colors[1], 1, 1);
    assert.ok(override instanceof MeshPhysicalMaterial);
    assert.equal(override.metalness, 0.95);
  }
}

const settings = (satin?: unknown) => normalizeWallpaperConfig({ texture: 'satin', textureParams: { satin } }).textureParams.satin;
assert.deepEqual(settings(), DEFAULT_SATIN);
assert.deepEqual(settings({ strength: NaN, direction: 'bad' }), DEFAULT_SATIN);
assert.deepEqual(settings({ strength: -1, direction: 400 }), { strength: 0, direction: 180 });
assert.deepEqual(settings({ strength: 2, direction: -1 }), { strength: 1, direction: 0 });

function sheetInput(texture: string) {
  const config = normalizeWallpaperConfig({ type: 'sheets3d', texture, sheets: { layers: 2 }, geometry: { quality: 0 } });
  assert.equal(config.type, 'sheets3d');
  const scene = new Scene();
  addSheetLayers(scene, config);
  return createSheetLightInput(scene, config);
}
assert.deepEqual(sheetInput('matte'), sheetInput('satin'));

const flat = normalizeWallpaperConfig({
  type: 'sheets3d', texture: 'satin', textureParams: { satin: { strength: 0 } },
  sheets: { layers: 1 }, geometry: { quality: 0 }
});
assert.equal(flat.type, 'sheets3d');
const scene = new Scene();
const group = addSheetLayers(scene, flat);
const mesh = group.children[0] as Mesh;
const tangent = mesh.geometry.getAttribute('tangent');
assert.ok(tangent);
updateSatin(scene, { strength: 0.9, direction: 90 });
assert.ok(mesh.material instanceof MeshPhysicalMaterial);
assert.equal(mesh.material.anisotropy, 0.9);
assert.equal(mesh.material.anisotropyRotation, Math.PI / 2);
assert.equal(mesh.geometry.getAttribute('tangent'), tangent);
