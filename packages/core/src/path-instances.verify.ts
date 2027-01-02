import assert from 'node:assert/strict';
import { Color, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, Scene, SphereGeometry, Texture } from 'three';
import { PathTracingSceneGenerator } from 'three-gpu-pathtracer';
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
