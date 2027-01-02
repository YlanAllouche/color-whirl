import assert from 'node:assert/strict';
import { BufferAttribute, BufferGeometry, Color, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, Scene, SphereGeometry, Texture } from 'three';
import { PathTracingSceneGenerator } from 'three-gpu-pathtracer';
import { updateGradientEnvironment } from './generators/gradient-environment.js';
import { createPathPreviewScene } from './generators/path-environment.js';

const off = { enabled: false, style: 'studio', rotation: 0, intensity: 1 } as const;
const geometry = new SphereGeometry(1, 16, 8);
const material = new MeshStandardMaterial({ color: 0x80ff40 });
const pair = new InstancedMesh(geometry, material, 2);
pair.setMatrixAt(0, new Matrix4().makeTranslation(-3, 0, 0));
pair.setMatrixAt(1, new Matrix4().makeTranslation(3, 0, 0));
const source = new Scene();
source.add(pair);

// Use the installed tracer's actual geometry preparation, without a WebGL context.
function bounds(scene: Scene) {
  scene.updateMatrixWorld(true);
  const generator = new PathTracingSceneGenerator(scene);
  generator.generateBVH = false;
  const { geometry } = generator.generate();
  geometry.computeBoundingBox();
  const box = geometry.boundingBox!;
  const result = [geometry.index!.count / 3, box.min.x, box.max.x];
  geometry.dispose();
  return result;
}
const view = createPathPreviewScene(source, off);
assert.deepEqual(bounds(view.scene), [448, -4, 4]);
view.dispose();

// Nested nonuniform transforms, linear tint multiplication and resource ownership.
const parent = new Group();
parent.rotation.z = Math.PI / 2;
parent.scale.set(2, 3, 1);
parent.add(pair);
source.add(parent);
source.position.set(0, 4, 0);
pair.position.y = 1;
pair.setColorAt(0, new Color(0.25, 0.5, 1));
pair.setColorAt(1, new Color(1, 0.25, 0.5));
material.map = new Texture();
const original = material.color.clone();
const borrowed = () => assert.fail('disposed a borrowed resource');
material.addEventListener('dispose', borrowed);
geometry.addEventListener('dispose', borrowed);
material.map.addEventListener('dispose', borrowed);
const colored = createPathPreviewScene(source, off);
const meshes: Mesh[] = [];
colored.scene.traverseVisible(o => {
  assert.ok(!(o instanceof InstancedMesh));
  if (o instanceof Mesh) meshes.push(o);
});
assert.equal(meshes.length, 2);
let releases = 0;
for (const [i, mesh] of meshes.entries()) {
  const tint = new Color();
  pair.getColorAt(i, tint);
  const transform = new Matrix4();
  pair.getMatrixAt(i, transform);
  assert.deepEqual(mesh.matrixWorld, transform.premultiply(pair.matrixWorld));
  assert.equal(mesh.geometry, geometry);
  assert.notEqual(mesh.material, material);
  assert.ok(mesh.material instanceof MeshStandardMaterial);
  assert.equal(mesh.material.map, material.map);
  assert.deepEqual(mesh.material.color, original.clone().multiply(tint));
  mesh.material.addEventListener('dispose', () => releases++);
}
assert.deepEqual(material.color, original);
assert.equal(pair.parent, parent);
pair.setMatrixAt(0, new Matrix4().makeTranslation(-5, 0, 0));
pair.setColorAt(0, new Color(1, 1, 1));
for (let i = 0; i < 3; i++) colored.refresh();
assert.deepEqual(meshes[0].matrixWorld, new Matrix4().makeTranslation(-5, 0, 0).premultiply(pair.matrixWorld));
assert.deepEqual((meshes[0].material as MeshStandardMaterial).color, original);
colored.dispose();
colored.dispose();
assert.equal(releases, 2);

// Reject the whole scene before expanding the first batch. Hidden batches
// and spare capacity outside the active count do not consume the budget.
const large = new InstancedMesh(geometry, material, 513);
const small = new InstancedMesh(geometry, material, 1);
const mixed = new Scene();
mixed.add(small, large);
small.setColorAt(0, new Color());
small.getColorAt = () => assert.fail('expanded before checking the whole scene');
assert.throws(() => createPathPreviewScene(mixed, off), /512 meshes/);
mixed.remove(small);
large.visible = false;
assert.equal(createPathPreviewScene(mixed, off).scene, mixed);
large.visible = true;
large.count = 2;
const active = createPathPreviewScene(mixed, off);
assert.equal(active.scene.children[0].children.length, 2);
assert.equal((active.scene.children[0].children[0] as Mesh).material, material);
active.dispose();
const dense = new InstancedMesh(new SphereGeometry(1, 56, 56), material, 50);
assert.throws(() => createPathPreviewScene(new Scene().add(dense), off), /300000 triangles/);
const sparse = new BufferGeometry();
sparse.setAttribute('position', new BufferAttribute(new Float32Array(3001 * 3), 3));
sparse.setIndex([0, 1, 2]);
const vertices = new InstancedMesh(sparse, material, 100);
assert.throws(() => createPathPreviewScene(new Scene().add(vertices), off), /300000 vertices/);
const grouped = new InstancedMesh(geometry, [material, material, material], 342);
assert.throws(() => createPathPreviewScene(new Scene().add(grouped), off), /1024 materials/);
grouped.count = 1;
grouped.setColorAt(0, new Color(0.5, 1, 0.75));
const groups = createPathPreviewScene(new Scene().add(grouped), off);
const copies = (groups.scene.children[0].children[0] as Mesh).material;
assert.ok(Array.isArray(copies));
assert.equal(copies.length, 3);
for (const copy of copies) {
  assert.notEqual(copy, material);
  assert.deepEqual((copy as MeshStandardMaterial).color, original.clone().multiply(new Color(0.5, 1, 0.75)));
  copy.addEventListener('dispose', () => releases++);
}
groups.dispose();
assert.equal(releases, 5);

const gradient = { ...off, enabled: true, style: 'gradient' } as const;
const owner = updateGradientEnvironment(source, gradient)!;
const live = createPathPreviewScene(source, gradient);
const first = live.scene.children[0];
const changed = updateGradientEnvironment(source, {
  ...gradient, intensity: 2, rotation: 90,
  gradient: { sky: '#aabbcc', horizon: '#ffccaa', ground: '#121212', tilt: 30 }
})!;
live.refresh();
assert.equal(live.scene.children[0], first);
assert.notEqual(owner.texture, changed.texture);
assert.equal(live.scene.environment, changed.texture);
assert.equal(Reflect.get(live.scene, 'environmentIntensity'), 2);
assert.equal(Reflect.get(live.scene, 'environmentRotation').y, Math.PI / 2);
live.dispose();
assert.equal(source.environment, changed.texture);
owner.dispose();
