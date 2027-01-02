import assert from 'node:assert/strict';
import {
  Color, CubeUVReflectionMapping, DataTexture, DataUtils, EquirectangularReflectionMapping,
  HalfFloatType, LinearSRGBColorSpace, Object3D, Scene, Texture
} from 'three';
import { updateGradientEnvironment } from './generators/gradient-environment.js';
import { createPathPreviewScene } from './generators/path-environment.js';

const source = new Scene();
const studio = { enabled: true, style: 'studio', rotation: 0, intensity: 1.2 } as const;
source.background = new Color('#17163b');
const mesh = new Object3D();
source.add(mesh);
source.position.set(1, 2, 3);
const disabled = createPathPreviewScene(source, { ...studio, enabled: false });
assert.equal(disabled.scene, source);
disabled.dispose();
assert.equal(source.environment, null);

const gradient = { ...studio, style: 'gradient', rotation: 95 } as const;
const original = updateGradientEnvironment(source, gradient)!;
let released = 0;
original.texture.addEventListener('dispose', () => released++);
const borrowed = createPathPreviewScene(source, gradient);
assert.equal(borrowed.scene, source);
borrowed.dispose();
assert.equal(source.environment, original.texture);
assert.equal(released, 0);
original.dispose();
assert.equal(released, 1);

const pmrem = new Texture();
pmrem.mapping = CubeUVReflectionMapping;
source.environment = pmrem;
pmrem.addEventListener('dispose', () => assert.fail('Raster owns the PMREM'));
for (const style of ['studio', 'overcast', 'sunset'] as const) {
  const view = createPathPreviewScene(source, { ...studio, style });
  assert.equal(source.environment, pmrem);
  assert.equal(view.scene.background, source.background);
  assert.equal(view.scene.children[0], mesh);
  assert.equal(mesh.parent, source);
  view.scene.updateMatrixWorld(true);
  assert.deepEqual(mesh.matrixWorld.elements.slice(12, 15), [1, 2, 3]);
  assert.equal(Reflect.get(view.scene, 'environmentIntensity'), studio.intensity);
  const texture = view.scene.environment;
  assert.ok(texture instanceof DataTexture);
  assert.equal(texture.type, HalfFloatType);
  assert.equal(texture.mapping, EquirectangularReflectionMapping);
  assert.equal(texture.colorSpace, LinearSRGBColorSpace);
  const pixels: unknown = texture.image.data;
  assert.ok(pixels instanceof Uint16Array);
  assert.equal(pixels.length, 256 * 128 * 4);
  if (style === 'studio') {
    // Top-left studio sky is 0.80 sRGB, exactly 204/255.
    assert.ok(Math.abs(DataUtils.fromHalfFloat(pixels[0]) - 0.60383) < 0.001);
  }
  const turned = createPathPreviewScene(source, { ...studio, style, rotation: 180 });
  const rotated: unknown = (turned.scene.environment as DataTexture).image.data;
  assert.ok(rotated instanceof Uint16Array);
  assert.deepEqual(rotated.slice(0, 512), pixels.slice(512, 1024));
  turned.dispose();
  let disposed = 0;
  texture.addEventListener('dispose', () => disposed++);
  view.dispose();
  view.dispose();
  assert.equal(disposed, 1);
  assert.equal(source.environment, pmrem);
}
