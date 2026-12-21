import assert from 'node:assert/strict';
import { Mesh, MeshBasicMaterial, Raycaster, Vector3, type BufferGeometry } from 'three';
import { createLiquidGeometry, interactiveLiquid } from './generators/liquid3d/index.js';
import { liquidDrops, liquidField } from './generators/liquid3d/field.js';
import { liquidSurface } from './generators/liquid3d/surface.js';
import { generateRandomConfigNoPresetsFromSeed, normalizeWallpaperConfig, pruneWallpaperConfigForType } from './types.js';

function closedSkin(mesh: BufferGeometry) {
  const { position, normal, tangent } = mesh.attributes;
  const indices = mesh.index!.array;
  const edges = new Set<number>();
  assert.ok(indices.length > 0);
  for (let i = 0; i < indices.length; i++) {
    const a = indices[i], b = indices[i % 3 === 2 ? i - 2 : i + 1];
    assert.notEqual(a, b);
    const edge = a * position.count + b;
    assert.ok(!edges.has(edge), 'duplicate directed edge');
    edges.add(edge);
  }
  for (const edge of edges) {
    const a = Math.floor(edge / position.count), b = edge % position.count;
    assert.ok(edges.has(b * position.count + a), 'open seam or reversed face');
  }
  const n = new Vector3(), t = new Vector3();
  for (let i = 0; i < position.count; i++) {
    n.fromBufferAttribute(normal, i);
    t.fromBufferAttribute(tangent, i);
    assert.ok(Math.abs(n.length() - 1) < 1e-5 && Math.abs(t.length() - 1) < 1e-5);
    assert.ok(Math.abs(n.dot(t)) < 1e-5);
  }
  return position.count - edges.size / 2 + indices.length / 3;
}

const config = normalizeWallpaperConfig({ type: 'liquid3d', geometry: { quality: 0 } });
assert.ok(config.type === 'liquid3d');
const drops = [-1.15, 1.15].map(x => ({ x, y: 0, z: 0, radius: 1 }));
for (const [blendRadius, count] of [[0.1, 2], [1.5, 1]]) {
  const field = liquidField({ ...config.liquid, turbulence: 0, viscosity: 0, blendRadius }, 1, drops);
  const geometry = liquidSurface(field, 0);
  assert.equal(geometry.groups.length, count);
  assert.equal(closedSkin(geometry), 2 * count, 'each test droplet is topologically a sphere');
  const mesh = new Mesh(geometry, new MeshBasicMaterial());
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6;
    const origin = new Vector3(0, Math.sin(angle), Math.cos(angle)).multiplyScalar(5);
    const ray = new Raycaster(origin, origin.clone().normalize().negate());
    assert.equal(ray.intersectObject(mesh).length > 0, count === 1);
  }
}

const settings = { ...config.liquid, turbulence: 1, viscosity: 1 };
assert.deepEqual(liquidDrops(settings, 73), liquidDrops(settings, 73));
assert.notDeepEqual(liquidDrops(settings, 73), liquidDrops(settings, 74));
const field = liquidField(settings, 73);
const warped = liquidSurface(field, 0);
closedSkin(warped);
const delta = 0.0001;
for (let i = 0; i < warped.attributes.position.count; i += 19) {
  const { x, y, z } = new Vector3().fromBufferAttribute(warped.attributes.position, i);
  const s = field.sample;
  const gradient = new Vector3(s(x + delta, y, z) - s(x - delta, y, z),
    s(x, y + delta, z) - s(x, y - delta, z), s(x, y, z + delta) - s(x, y, z - delta));
  assert.ok(gradient.normalize().dot(new Vector3().fromBufferAttribute(warped.attributes.normal, i)) > 0.9999);
}

const random = () => generateRandomConfigNoPresetsFromSeed(47, 'liquid3d');
assert.deepEqual(random(), random());
const saved = pruneWallpaperConfigForType(random());
assert.deepEqual(pruneWallpaperConfigForType(normalizeWallpaperConfig(JSON.parse(JSON.stringify(saved)))), saved);
const original = createLiquidGeometry(config);
const recolored = { ...config, colors: ['#110022'], width: 640, height: 360 };
assert.equal(interactiveLiquid(recolored), recolored);
assert.deepEqual(createLiquidGeometry(recolored).attributes.position.array, original.attributes.position.array);
const changed = { ...config, seed: 90, geometry: { quality: 1 } };
assert.equal(interactiveLiquid(changed).geometry.quality, 0);
assert.equal(changed.geometry.quality, 1);
console.log('Liquid components, closure, gradients, tangent frames and reproducibility verified.');
