import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { createFilamentsGeometry } from './generators/filaments3d/index.js';
import { supportsHybrid } from './generators/hybrid-light.js';
import {
  DEFAULT_CONFIG_BY_TYPE, generateRandomConfigNoPresetsFromSeed, normalizeWallpaperConfig,
  pruneWallpaperConfigForType, type Filaments3DConfig
} from './types.js';

function recipe(filaments: Partial<Filaments3DConfig['filaments']>, quality = 0) {
  const c = normalizeWallpaperConfig({ type: 'filaments3d', filaments, geometry: { quality } });
  assert.ok(c.type === 'filaments3d' && supportsHybrid(c));
  return c;
}

const sparse = recipe({ density: 4, thickness: 0.01, bend: 0, taper: 1, stiffness: 1, bundles: 6 });
const dense = recipe({ density: 500, thickness: 0.24, curl: 1, bend: 1, taper: 0, stiffness: 0, spread: 2 }, 1);
assert.equal(dense.filaments.density, 112);
assert.equal(recipe({ bundles: 2.8, taper: -1 }).filaments.bundles, 3);
assert.equal(recipe({ taper: -1 }).filaments.taper, 0);
for (const c of [sparse, dense, recipe({ density: 29, bend: 0.51, bundles: 5 })]) {
  const start = performance.now();
  const g = createFilamentsGeometry(c);
  const { position, normal, tangent } = g.attributes;
  const indices = g.index!.array;
  // Check the actual work and allocations, independent of CI machine speed.
  console.log(c.filaments.density, 'strands,', indices.length / 3, 'triangles,', Math.round(performance.now() - start), 'ms');
  assert.ok(indices.length > 0 && indices.length <= 223776 * 3);
  assert.ok(position.count * 40 + indices.byteLength < 8_000_000);
  assert.equal(g.groups.length, Math.min(c.filaments.bundles, c.filaments.density));
  assert.equal(g.groups.reduce((sum, group) => sum + group.count, 0), indices.length);
  const p = new Vector3(), n = new Vector3(), t = new Vector3();
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i);
    n.fromBufferAttribute(normal, i);
    t.fromBufferAttribute(tangent, i);
    assert.ok(p.length() < 18);
    assert.ok(Math.abs(n.length() - 1) < 1e-5 && Math.abs(t.length() - 1) < 1e-5);
    assert.ok(Math.abs(n.dot(t)) < 1e-5);
  }
  const edges = new Set<number>();
  for (let i = 0; i < indices.length; i++) {
    const a = indices[i], b = indices[i % 3 === 2 ? i - 2 : i + 1];
    assert.ok(a < position.count && a !== b);
    if (c !== dense) edges.add(a * position.count + b);
  }
  if (c !== dense) {
    assert.equal(edges.size, indices.length);
    for (const e of edges) assert.ok(edges.has((e % position.count) * position.count + Math.floor(e / position.count)));
    assert.equal(position.count - edges.size / 2 + indices.length / 3, 2 * c.filaments.density);
  }
}

const direct = createFilamentsGeometry({ ...dense, filaments: { ...dense.filaments, density: 1000 } });
assert.equal(direct.index!.count, 223776 * 3);

const positions = (c: Filaments3DConfig) => createFilamentsGeometry(c).attributes.position.array;
const base = recipe({ density: 12 });
const original = positions(base);
assert.notDeepEqual(positions({ ...base, seed: 587 }), original);
assert.deepEqual(positions(base), original);
assert.deepEqual(positions(recipe({ density: 48 })).slice(0, original.length), original);
for (const change of [{ curl: 1 }, { stiffness: 1 }, { taper: 0 }, { bend: 0.8 }]) {
  assert.notDeepEqual(positions(recipe({ ...base.filaments, ...change })), original);
}
assert.deepEqual(positions({ ...base, width: 390, height: 220, colors: ['#abcdef'],
  camera: { ...base.camera, elevation: -75 }, filaments: { ...base.filaments, rotation: 27 } }), original);
const random = () => pruneWallpaperConfigForType(generateRandomConfigNoPresetsFromSeed(123, 'filaments3d'));
assert.deepEqual(random(), random());
assert.deepEqual(random(), pruneWallpaperConfigForType(normalizeWallpaperConfig(random())));
for (const c of Object.values(DEFAULT_CONFIG_BY_TYPE)) {
  if (c.type === 'filaments3d') continue;
  const old = pruneWallpaperConfigForType(normalizeWallpaperConfig({ ...c, renderVersion: undefined }));
  assert.equal(old.type, c.type);
  assert.ok(!('filaments' in old));
}
