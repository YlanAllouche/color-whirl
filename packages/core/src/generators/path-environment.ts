import {
  Color, CubeUVReflectionMapping, DataTexture, DataUtils, EquirectangularReflectionMapping,
  HalfFloatType, LinearFilter, LinearSRGBColorSpace, RepeatWrapping, RGBAFormat, Scene
} from 'three';
import type { EnvironmentConfig } from '../types.js';
import { pathInstances } from './path-instances.js';
import { proceduralPanorama } from './spheres3d/utils.js';

function linearPanorama(env: EnvironmentConfig) {
  // The legacy panoramas bake rotation into their sRGB pixels. The tracer
  // builds its sampling distribution on the CPU, before any GPU decoding.
  const { data, width, height } = proceduralPanorama(env.style, env.rotation);
  const half = DataUtils.toHalfFloat;
  const linear = new Uint16Array(data.length);
  const color = new Color();
  for (let i = 0; i < data.length; i += 4) {
    color.setRGB(data[i] / 255, data[i + 1] / 255, data[i + 2] / 255).convertSRGBToLinear();
    linear[i] = half(color.r);
    linear[i + 1] = half(color.g);
    linear[i + 2] = half(color.b);
    linear[i + 3] = half(1);
  }
  const texture = new DataTexture(linear, width, height, RGBAFormat, HalfFloatType);
  texture.mapping = EquirectangularReflectionMapping;
  texture.colorSpace = LinearSRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

// Scene topology changes rebuild the view. In-place updates reuse the
// expanded meshes and borrow the latest gradient without taking ownership.
type LitScene = Scene & { environmentIntensity: number; environmentRotation: import('three').Euler };

export function createPathPreviewScene(source: Scene, env: EnvironmentConfig) {
  const scene = new Scene() as LitScene;
  const instances = pathInstances(source, scene);
  const legacy = env.enabled && env.style !== 'gradient' && source.environment?.mapping === CubeUVReflectionMapping;
  if (!instances && !legacy) return { scene: source, refresh() {}, dispose() {} };

  const panorama = legacy ? linearPanorama(env) : null;
  scene.matrixAutoUpdate = false;
  if (!instances) scene.children = source.children.slice();
  let disposed = false;
  function refresh() {
    if (disposed) return;
    // Centering can move the original root after its last matrix update.
    source.updateMatrixWorld(true);
    scene.matrix.copy(source.matrixWorld);
    scene.background = source.background;
    scene.environment = panorama ?? source.environment;
    scene.environmentIntensity = panorama ? env.intensity : (source as LitScene).environmentIntensity;
    if (!panorama) scene.environmentRotation.copy((source as LitScene).environmentRotation);
    instances?.refresh();
    scene.updateMatrixWorld(true);
  }
  refresh();
  return {
    scene, refresh,
    dispose() {
      if (disposed) return;
      disposed = true;
      instances?.dispose();
      panorama?.dispose();
      scene.environment = null;
      scene.children.length = 0;
    }
  };
}
