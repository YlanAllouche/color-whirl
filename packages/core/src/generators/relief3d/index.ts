import { MathUtils, type BufferGeometry } from 'three';
import type { Relief3DConfig } from '../../types.js';
import { createMeshScene, renderMeshScene, type MeshSceneOptions } from '../mesh-scene.js';
import { reliefMesh } from './mesh.js';

let cached: { key: string; geometry: BufferGeometry } | undefined;

function geometryKey(config: Relief3DConfig) {
  const { rotation, ...relief } = config.relief;
  return JSON.stringify([config.seed, relief, config.geometry.quality]);
}

export function interactiveRelief(config: Relief3DConfig): Relief3DConfig {
  return cached?.key === geometryKey(config) ? config : {
    ...config, geometry: { ...config.geometry, quality: 0 }
  };
}

export function createReliefGeometry(config: Relief3DConfig) {
  const key = geometryKey(config);
  if (key !== cached?.key) {
    const quality = MathUtils.clamp(Number(config.geometry.quality) || 0, 0, 1);
    cached = { key, geometry: reliefMesh(config.relief, config.seed, quality) };
  }
  return cached.geometry.clone();
}

export function createRelief3DScene(config: Relief3DConfig, options?: MeshSceneOptions) {
  return createMeshScene(config, createReliefGeometry(config), config.relief.rotation, options);
}

export function renderRelief3DToCanvas(config: Relief3DConfig, canvas?: HTMLCanvasElement) {
  return renderMeshScene(config, createRelief3DScene(config, { canvas }));
}
