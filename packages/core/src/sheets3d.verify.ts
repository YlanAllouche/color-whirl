import assert from 'node:assert/strict';
import { BufferAttribute, Color, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Scene, Vector2, Vector3 } from 'three';
import { addSheetLayers, applySheetGradient, shouldSupersampleSheets } from './generators/sheets3d.js';
import { generateRandomConfigNoPresetsFromSeed, normalizeWallpaperConfig } from './types.js';
import { createFoldedLayers } from './generators/sheets-geometry.js';
import { traceSheetLight } from './generators/sheet-trace.js';
import { applySheetLight, createSheetLightInput, sheetLightDepth } from './generators/sheet-light.js';
import { sheetDepthRange } from './generators/sheet-sweep.js';

function recipe(sheets: Record<string, unknown>, seed = 15) {
  const config = normalizeWallpaperConfig({ type: 'sheets3d', sheets, seed, geometry: { quality: 0 } });
  assert.equal(config.type, 'sheets3d');
  return config;
}

const clamped = recipe({ layers: 900, folds: -1, spacing: 0, wrap: 3, twistDeg: 200, amplitude: 'invalid' });
assert.equal(clamped.sheets.layers, 24);
assert.equal(clamped.sheets.folds, 1);
assert.equal(clamped.sheets.spacing, 0.05);
assert.equal(clamped.sheets.wrap, 1);
assert.equal(clamped.sheets.twistDeg, 180);
assert.equal(clamped.sheets.amplitude, recipe({}).sheets.amplitude);

const rippled = recipe({ layers: 2, fluting: 1.2, fluteCount: 99, layerRise: -6 });
assert.equal(rippled.sheets.fluting, 1);
assert.equal(rippled.sheets.fluteCount, 28);
assert.equal(rippled.sheets.layerRise, -3);
assert.equal(recipe({}).sheets.fluting, 0);
assert.equal(recipe({}).sheets.layerRise, 0);

const traced = recipe({ form: 'cascade', spacing: 0.05, thickness: 1, roughness: 5, translucency: -2, traceSamples: 999 });
assert.equal(traced.sheets.thickness, 0.06);
assert.equal(traced.sheets.roughness, 1);
assert.equal(traced.sheets.translucency, 0);
assert.equal(traced.sheets.traceSamples, 128);
for (const y of [-9, 0, 5]) {
  const back = sheetLightDepth(100, y, 1, traced.sheets);
  const front = sheetLightDepth(-100, y, 2, traced.sheets);
  assert.ok(front - back > traced.sheets.thickness);
}
assert.equal(sheetLightDepth(9, 2, 0, { ...traced.sheets, keepLayerOrder: false }), 9);
assert.equal(sheetLightDepth(9, 2, 0, { ...traced.sheets, form: 'radial' }), 9);

// A red wall facing a dark one contributes red indirect light even under
// white illumination. Removing the red albedo must remove that contribution.
const planes = {
  columns: 1, rows: 1, layers: 2, closed: false,
  positions: new Float32Array([0,1,0, 1,1,0, 0,0,0, 1,0,0, 0,1,0.3, 1,1,0.3, 0,0,0.3, 1,0,0.3]),
  albedo: new Float32Array(24), emission: new Float32Array(6),
  light: [0, 1, 0] as [number, number, number], intensity: 0, ambient: 1,
  opacity: 1, transmission: 0, samples: 24
};
const dark = traceSheetLight(planes);
for (let i = 12; i < 24; i += 3) planes.albedo[i] = 1;
const passes: number[] = [];
const bounced = traceSheetLight(planes, frame => passes.push(frame.samples));
assert.deepEqual(passes, [3, 9, 24]);
assert.ok(bounced.irradiance[0] > dark.irradiance[0]);
assert.equal(bounced.irradiance[1], dark.irradiance[1]);
assert.deepEqual(bounced, traceSheetLight(planes));

for (const form of ['radial', 'cascade', 'wave']) {
  const config = recipe({ form, layers: 2, traceSamples: 4, paletteMode: 'along', wrap: 1 });
  const scene = new Scene();
  const group = addSheetLayers(scene, config);
  const input = createSheetLightInput(scene, config);
  const light = traceSheetLight(input);
  assert.ok(light.irradiance.every(n => n >= 0 && Number.isFinite(n)));
  applySheetLight(scene, config.sheets, light);
  for (const mesh of group.children) {
    assert.ok(mesh instanceof Mesh);
    for (const key of ['frontLight', 'backLight']) {
      const attr: BufferAttribute = mesh.geometry.getAttribute(key);
      assert.equal(attr.count, mesh.geometry.getAttribute('position').count);
      assert.ok(attr.array.every(Number.isFinite));
      if (form === 'radial') assert.equal(attr.getX(0), attr.getX(mesh.geometry.parameters.widthSegments));
    }
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
}

const swept = recipe({ form: 'cascade' });
assert.equal(swept.sheets.keepLayerOrder, true);
assert.equal(recipe({ keepLayerOrder: false }).sheets.keepLayerOrder, false);
for (const count of [2, 6, 11, 24]) {
  for (let i = 0; i < count; i++) {
    const [near, far] = sheetDepthRange(i, count, 1);
    assert.ok(0 <= near && near < far && far <= 1);
    if (i) assert.equal(far, sheetDepthRange(i - 1, count, 1)[0]);
    assert.deepEqual(sheetDepthRange(count - 1 - i, count, -1), [near, far]);
    assert.deepEqual(sheetDepthRange(i, count, 0), [0, 1]);
  }
}
assert.equal(shouldSupersampleSheets(swept), true);
assert.equal(shouldSupersampleSheets(recipe({ form: 'wave' })), true);
assert.equal(shouldSupersampleSheets(recipe({ form: 'radial' })), false);
assert.equal(shouldSupersampleSheets({ ...swept, bloom: { ...swept.bloom, enabled: true } }), false);

// The penultimate gold rim used to pierce the pink return in this six-layer
// cascade. Check the actual exposed surface, independently of camera or light.
const tucked = recipe({
  form: 'cascade', layers: 6, spacing: 0.2785, folds: 4, amplitude: 0.6453,
  pinch: 0.474, curlStrength: 0.444, twistDeg: -16.47, tiltDeg: 7.49,
  asymmetry: 0.0734, wrap: 1
}, 1744483221);
for (const quality of [0, 0.6, 1]) {
  const layers = createFoldedLayers({ ...tucked, geometry: { quality } });
  const front = new Mesh(layers[5], new MeshBasicMaterial({ side: DoubleSide }));
  const rim = layers[4].getAttribute('position');
  const uv = layers[4].getAttribute('uv');
  const ray = new Raycaster();
  let checked = 0;
  for (let i = 0; uv.getX(i) < 0.056; i++) {
    if (uv.getX(i) < 0.046) continue;
    const point = new Vector3().fromBufferAttribute(rim, i);
    ray.ray.origin.set(point.x, point.y, point.z + 10);
    const [hit] = ray.intersectObject(front);
    assert.ok(hit && hit.point.z > point.z + 0.04, `exposed rim at quality ${quality}`);
    checked++;
  }
  assert.ok(checked > 0);
  front.material.dispose();
  layers.forEach(layer => layer.dispose());
}

// Cobalt and Ink share this nine-span edge. The seventh join on the right
// wing used to have a visible kink on both middle rims.
const cobalt = recipe({
  form: 'cascade', layers: 11, spacing: 0.26, folds: 4, amplitude: 0.67,
  pinch: 0.6, curlStrength: 0.86, twistDeg: 0, tiltDeg: 0, asymmetry: 0, wrap: 1
});
const cascade = createFoldedLayers({ ...cobalt, geometry: { quality: 0.6 } });
const rimUV = cascade[0].getAttribute('uv');
let columns = 0;
while (rimUV.getX(columns) < 1) columns++;
const span = columns / 9;
for (const layer of [3, 4]) {
  const rim = cascade[layer].getAttribute('position');
  const point = (i: number) => new Vector2(rim.getX(i), rim.getY(i));
  const k = 7 * span;
  const before = point(k).sub(point(k - 1)).normalize();
  const after = point(k + 1).sub(point(k)).normalize();
  assert.ok(before.dot(after) > 0.995, `corner on cascade rim ${layer}`);
}

// Look between the two inner lips as they turn. A gap previously exposed
// the dark wall over halfway down the sheet instead of the shallow fold.
const material = new MeshBasicMaterial({ side: DoubleSide });
const inner = new Mesh(cascade[1], material);
const backing = new Mesh(cascade[0], material);
const ray = new Raycaster();
for (let i = Math.round(5.6 * span); i <= Math.round(6.3 * span); i++) {
  const lip = new Vector3().fromBufferAttribute(cascade[1].getAttribute('position'), i);
  const next = new Vector3().fromBufferAttribute(cascade[2].getAttribute('position'), i);
  ray.ray.origin.copy(lip).lerp(next, 0.5).setZ(10);
  const [surface] = ray.intersectObject(inner);
  assert.ok(surface?.uv && surface.uv.y > 0.9, `exposed inner wall at column ${i}`);
  // Just across the lip, the backing should cover the turn continuously.
  ray.ray.origin.copy(lip).lerp(next, -0.25).setZ(10);
  const [cover] = ray.intersectObject(backing);
  assert.ok(cover?.uv && cover.uv.y > 0.8, `open pocket at column ${i}`);
}
material.dispose();
cascade.forEach(layer => layer.dispose());

const stack = createFoldedLayers(recipe({}));
assert.equal(stack.length, 8);
const positions = stack[0].getAttribute('position');
assert.deepEqual(positions.array, createFoldedLayers(recipe({}))[0].getAttribute('position').array);
assert.notDeepEqual(positions.array, createFoldedLayers(recipe({}, 16))[0].getAttribute('position').array);

for (const layer of [...stack, ...createFoldedLayers(rippled)]) {
  const uv = layer.getAttribute('uv');
  let end = 0;
  while (end < uv.count && uv.getX(end) < 1) end++;
  assert.ok(end > 0 && end < uv.count);
  for (const key of ['position', 'normal', 'sheetGap']) {
    const attr = layer.getAttribute(key);
    assert.ok(attr.array.every(Number.isFinite));
    for (let i = 0; i < attr.count; i += end + 1) {
      for (let k = 0; k < attr.itemSize; k++) {
        const a = attr.array[i * attr.itemSize + k];
        const b = attr.array[(i + end) * attr.itemSize + k];
        assert.ok(Math.abs(a - b) < 1e-5, `discontinuous ${key} at wrap seam`);
      }
    }
  }
}

const open = createFoldedLayers(recipe({ layers: 1, wrap: 0.25, pinch: 1, twistDeg: -180 }));
assert.equal(open.length, 1);
const edge = open[0].getAttribute('position');
assert.ok(edge.array.every(Number.isFinite));
assert.ok(edge.count < positions.count);

const stops = [new Color(0xff0000), new Color(0x0000ff)];
for (const form of ['radial', 'cascade', 'wave'] as const) {
  const config = recipe({ form, layers: 3, paletteMode: 'along' });
  const layers = createFoldedLayers(config);
  assert.equal(layers.length, 3);
  const first = layers[0];
  const uv = first.getAttribute('uv');
  const free = createFoldedLayers({ ...config, sheets: { ...config.sheets, keepLayerOrder: false } });
  const wall = layers[1].getAttribute('position');
  const oldWall = free[1].getAttribute('position');
  if (form === 'cascade') {
    assert.notDeepEqual(wall.array, oldWall.array);
    // Smoothing can rotate the handles, but the middle rim keeps its knots.
    for (let i = 0; i < uv.count && uv.getY(i) === 1; i++) {
      const h = uv.getX(i) * 9;
      if (Math.abs(h - Math.round(h)) > 1e-5) continue;
      assert.equal(wall.getX(i), oldWall.getX(i));
      assert.equal(wall.getY(i), oldWall.getY(i));
    }
  } else {
    assert.deepEqual(wall.array, oldWall.array);
  }
  assert.deepEqual(first.getAttribute('position').array, createFoldedLayers(config)[0].getAttribute('position').array);
  for (const layer of layers) {
    for (const attribute of Object.values(layer.attributes)) {
      assert.ok(attribute.array.every(Number.isFinite), form);
    }
  }
  applySheetGradient(first, config.sheets, 0, stops);
  const along = first.getAttribute('color');
  assert.equal(along.getX(0), 1);
  assert.equal(along.getX(uv.count - 1), form === 'radial' ? 1 : 0);
  applySheetGradient(first, { ...config.sheets, paletteMode: 'depth' }, 0, stops);
  const depth = first.getAttribute('color');
  assert.equal(depth.getX(0), 1);
  assert.equal(depth.getZ(uv.count - 1), 1);
  applySheetGradient(first, { ...config.sheets, paletteMode: 'layers' }, 1, stops);
  assert.equal(first.getAttribute('color').getX(0), 0.5);
  const fixed = generateRandomConfigNoPresetsFromSeed(8, 'sheets3d', { sheetForm: form });
  assert.equal(fixed.type, 'sheets3d');
  assert.equal(fixed.sheets.form, form);
}

const forms = new Set<string>();
const modes = new Set<string>();
for (let seed = 1; seed <= 50; seed++) {
  const config = generateRandomConfigNoPresetsFromSeed(seed, 'sheets3d');
  assert.equal(config.type, 'sheets3d');
  const normalized = normalizeWallpaperConfig(config);
  assert.equal(normalized.type, 'sheets3d');
  assert.deepEqual(config.sheets, normalized.sheets);
  forms.add(config.sheets.form);
  modes.add(config.sheets.paletteMode);
  if (config.sheets.form === 'radial') assert.ok(config.camera.elevation > 0);
  else assert.equal(config.camera.elevation, 0);
}
assert.deepEqual(forms, new Set(['radial', 'cascade', 'wave']));
assert.deepEqual(modes, new Set(['cycle', 'weighted', 'along', 'depth', 'layers']));
console.log('Sheet geometry, gradients, seam continuity and seeded recipes verified.');
