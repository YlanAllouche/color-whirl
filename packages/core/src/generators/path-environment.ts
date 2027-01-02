import {
  Color, CubeUVReflectionMapping, DataTexture, DataUtils, EquirectangularReflectionMapping,
  HalfFloatType, LinearFilter, LinearSRGBColorSpace, RepeatWrapping, RGBAFormat, Scene
} from 'three';
import type { EnvironmentConfig } from '../types.js';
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

// Keep the raster scene intact while the asynchronous BVH build is running.
// Only the path panorama belongs to this view. Geometry and lights stay with
// the original scene, including when the editor switches back to Raster.
export function createPathPreviewScene(source: Scene, env: EnvironmentConfig) {
  if (!env.enabled || env.style === 'gradient' || source.environment?.mapping !== CubeUVReflectionMapping) {
    return { scene: source, dispose() {} };
  }

  // The generator may center its root after its last matrix update. Refresh
  // the original parent before the tracer traverses the borrowed children.
  source.updateMatrixWorld(true);
  const scene = new Scene();
  scene.background = source.background;
  scene.children = source.children.slice();
  scene.environment = linearPanorama(env);
  // Scene.environmentIntensity is available in Three ahead of its typings.
  (scene as Scene & { environmentIntensity: number }).environmentIntensity = env.intensity;
  return {
    scene,
    dispose() {
      scene.environment?.dispose();
      scene.environment = null;
    }
  };
}
