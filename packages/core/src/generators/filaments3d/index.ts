import { MathUtils, type BufferGeometry } from 'three';
import { DEFAULT_FILAMENTS3D_CONFIG, type Filaments3DConfig } from '../../types.js';
import { normalizeFilaments } from '../../config/filaments.js';
import { createMeshScene, renderMeshScene, type MeshSceneOptions } from '../mesh-scene.js';
import { filamentMesh } from './mesh.js';

let cached: { key: string; geometry: BufferGeometry } | undefined;

export function createFilamentsGeometry(config: Filaments3DConfig) {
  // Public scene callers can bypass recipe loading. Enforce the allocation
  // bounds here too, before creating any buffers.
  const settings = normalizeFilaments(config.filaments, DEFAULT_FILAMENTS3D_CONFIG.filaments);
  const { rotation, ...shape } = settings;
  const quality = MathUtils.clamp(Number(config.geometry.quality) || 0, 0, 1);
  const key = JSON.stringify([config.seed, shape, quality]);
  if (cached?.key !== key) {
    cached = { key, geometry: filamentMesh(settings, config.seed, quality) };
  }
  // The scene owns its materials, groups and disposal. Keep the same sampled
  // silhouette for interactive, settled and exported frames.
  return cached.geometry.clone();
}

export function createFilaments3DScene(config: Filaments3DConfig, options?: MeshSceneOptions) {
  return createMeshScene(config, createFilamentsGeometry(config), config.filaments.rotation, options);
}

export function renderFilaments3DToCanvas(config: Filaments3DConfig, canvas?: HTMLCanvasElement) {
  return renderMeshScene(config, createFilaments3DScene(config, { canvas }));
}
