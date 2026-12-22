import {
  Color, DataTexture, DataUtils, EquirectangularReflectionMapping, HalfFloatType,
  LinearFilter, LinearSRGBColorSpace, MathUtils, RepeatWrapping, RGBAFormat, type Euler, type Scene
} from 'three';
import { GRADIENT_PRESETS, type GradientEnvironment } from '../config/gradient-environment.js';
import type { EnvironmentConfig } from '../types.js';

// A linear HDR panorama. Three prefilters this once per texture for raster
// materials, while the path tracer can sample the same equirectangular source.
function panorama(gradient: GradientEnvironment) {
  const width = 256, height = 128;
  const data = new Uint16Array(width * height * 4);
  const sky = new Color(gradient.sky);
  const horizon = new Color(gradient.horizon);
  const ground = new Color(gradient.ground);
  const band = new Color();
  const half = DataUtils.toHalfFloat;
  let offset = 0;
  for (let y = 0; y < height; y++) {
    const latitude = Math.PI * ((y + 0.5) / height - 0.5);
    const up = Math.sin(latitude);
    const radius = Math.cos(latitude);
    band.copy(horizon).lerp(up > 0 ? sky : ground, MathUtils.smoothstep(Math.abs(up), 0, 0.72));
    for (let x = 0; x < width; x++) {
      const longitude = Math.PI * 2 * ((x + 0.5) / width - 0.5);
      // A broad off-axis glow gives yaw a visible highlight even at zero
      // pitch. Angular distance keeps the light continuous across the seam.
      const dot = radius * Math.cos(longitude - 1.1) * Math.cos(0.3) + up * Math.sin(0.3);
      const gain = 0.58 + 5 * Math.exp(13 * (dot - 1));
      data[offset++] = half(band.r * gain);
      data[offset++] = half(band.g * gain);
      data[offset++] = half(band.b * gain);
      data[offset++] = half(1);
    }
  }
  const texture = new DataTexture(data, width, height, RGBAFormat, HalfFloatType);
  texture.mapping = EquirectangularReflectionMapping;
  texture.colorSpace = LinearSRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

// The installed Three runtime exposes these Scene uniforms ahead of its typings.
type LitScene = Scene & { environmentRotation: Euler; environmentIntensity: number };
const sources = new WeakMap<Scene, { key: string; texture: DataTexture }>();

export function disposeGradientEnvironment(scene: Scene) {
  const source = sources.get(scene);
  if (!source) return;
  sources.delete(scene);
  source.texture.dispose();
  scene.environment = null;
  (scene as LitScene).environmentIntensity = 1;
  (scene as LitScene).environmentRotation.set(0, 0, 0);
}

export function updateGradientEnvironment(scene: Scene, env: EnvironmentConfig) {
  if (!env.enabled || env.style !== 'gradient') {
    disposeGradientEnvironment(scene);
    return;
  }
  const gradient = env.gradient ?? GRADIENT_PRESETS.Aurora;
  const key = [gradient.sky, gradient.horizon, gradient.ground].join('/');
  let source = sources.get(scene);
  if (source?.key !== key) {
    source?.texture.dispose();
    source = { key, texture: panorama(gradient) };
    sources.set(scene, source);
  }
  const lit = scene as LitScene;
  lit.environment = source.texture;
  lit.environmentIntensity = env.intensity;
  lit.environmentRotation.set(MathUtils.degToRad(gradient.tilt), MathUtils.degToRad(env.rotation), 0, 'YXZ');
  // Scene cleanup must release the latest texture, including live color edits.
  return { texture: source.texture, dispose: () => disposeGradientEnvironment(scene) };
}
