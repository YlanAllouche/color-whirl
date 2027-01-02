import assert from 'node:assert/strict';
import { Mesh, Raycaster, Vector3, type BufferGeometry } from 'three';
import { createReliefGeometry, interactiveRelief } from './generators/relief3d/index.js';
import { supportsHybrid } from './generators/hybrid-light.js';
import {
  generateRandomConfigNoPresetsFromSeed, normalizeWallpaperConfig, pruneWallpaperConfigForType,
  type Relief3DConfig
} from './types.js';

function recipe(relief: Partial<Relief3DConfig['relief']>): Relief3DConfig {
  const c = normalizeWallpaperConfig({ type: 'relief3d', relief, geometry: { quality: 0 } });
  assert.ok(c.type === 'relief3d' && supportsHybrid(c));
  return c;
}

function checkSolid(mesh: BufferGeometry) {
  const { position, normal, tangent } = mesh.attributes;
  const indices = mesh.index!.array;
  const n = new Vector3(), t = new Vector3();
  // The sharp lip uses separate normals. Weld only identical positions for
  // the edge test, so even a small crack on a wall will fail.
  const ids = new Map<string, number>();
  const vertices = Array.from({ length: position.count }, (_, i) => {
    n.fromBufferAttribute(normal, i);
    t.fromBufferAttribute(tangent, i);
    assert.ok(Math.abs(n.length() - 1) < 1e-5 && Math.abs(t.length() - 1) < 1e-5);
    assert.ok(Math.abs(n.dot(t)) < 1e-5);
    const key = [position.getX(i), position.getY(i), position.getZ(i)].join(',');
    if (!ids.has(key)) ids.set(key, ids.size);
    return ids.get(key)!;
  });
  const edges = new Set<number>();
  for (let i = 0; i < indices.length; i++) {
    const a = vertices[indices[i]], b = vertices[indices[i % 3 === 2 ? i - 2 : i + 1]];
    assert.notEqual(a, b);
    edges.add(a * ids.size + b);
  }
  assert.equal(edges.size, indices.length);
  for (const edge of edges) assert.ok(edges.has((edge % ids.size) * ids.size + Math.floor(edge / ids.size)));
  assert.equal(ids.size - edges.size / 2 + indices.length / 3, 2);
  assert.equal(mesh.groups.reduce((count, g) => count + g.count, 0), indices.length);
}

const panel = recipe({ height: 3, levels: 7, bevel: 0 });
const disc = recipe({ shape: 'disc', height: 2, repeats: 4, levels: 9, bevel: 1, warp: 1 });
for (const c of [panel, disc, recipe({ height: 0, levels: 1 })]) {
  const geometry = createReliefGeometry(c);
  checkSolid(geometry);
  const mesh = new Mesh(geometry);
  const fromSide = (x: number, z: number) =>
    new Raycaster(new Vector3(x, -10, z), new Vector3(0, 1, 0)).intersectObject(mesh);
  assert.equal(fromSide(0.137, -c.relief.height / 2 - 0.15).length, 1);
  assert.equal(fromSide(0.137, c.relief.height / 2 + 0.01).length, 0);
  assert.equal(fromSide(5, -c.relief.height / 2 - 0.15).length, c.relief.shape === 'disc' ? 0 : 1);
}

const top = (c: Relief3DConfig, x: number) =>
  new Raycaster(new Vector3(x, 0.13, 5), new Vector3(0, 0, -1))
    .intersectObject(new Mesh(createReliefGeometry(c)))[0].point.z;
assert.equal(top(recipe({ height: 0 }), 0.2), 0);
const repeat = recipe({ repeats: 2 });
assert.ok(Math.abs(top(repeat, 1.23) - top(repeat, -1.23)) < 0.02);
const positions = (c: Relief3DConfig) => createReliefGeometry(c).attributes.position.array;
const original = positions(panel);
assert.notDeepEqual(original, positions({ ...panel, seed: 922 }));
assert.notDeepEqual(original, positions(recipe({ ...panel.relief, bevel: 1 })));
assert.deepEqual(original, positions({ ...panel, colors: ['#00ffff'], width: 480, height: 270 }));
assert.equal(interactiveRelief(panel), panel);
const bad = recipe({ levels: 30, repeats: 2.9, height: -1, bevel: 8 });
assert.deepEqual([bad.relief.levels, bad.relief.repeats, bad.relief.height, bad.relief.bevel], [9, 3, 0, 1]);
const random = () => pruneWallpaperConfigForType(generateRandomConfigNoPresetsFromSeed(47, 'relief3d'));
assert.deepEqual(random(), random());
assert.deepEqual(random(), pruneWallpaperConfigForType(normalizeWallpaperConfig(random())));
