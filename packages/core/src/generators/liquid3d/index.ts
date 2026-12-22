import * as THREE from 'three';
import type { Liquid3DConfig } from '../../types.js';
import { createMeshScene, renderMeshScene, type MeshSceneOptions } from '../mesh-scene.js';
import { liquidField } from './field.js';
import { liquidSurface } from './surface.js';

let cached: { key: string; geometry: THREE.BufferGeometry } | undefined;

function geometryKey(config: Liquid3DConfig) {
  const { rotation, ...shape } = config.liquid;
  return JSON.stringify([config.seed, shape, config.geometry.quality]);
}

// Drag a coarse mesh only while changing the field. Keep the settled
// mesh for palette, camera, lighting, rotation and finish edits.
export function interactiveLiquid(config: Liquid3DConfig): Liquid3DConfig {
  return cached?.key === geometryKey(config) ? config : {
    ...config, geometry: { ...config.geometry, quality: 0 }
  };
}

export function createLiquidGeometry(config: Liquid3DConfig) {
  const key = geometryKey(config);
  const quality = THREE.MathUtils.clamp(Number(config.geometry.quality) || 0, 0, 1);
  if (key !== cached?.key) {
    cached = { key, geometry: liquidSurface(liquidField(config.liquid, config.seed), quality) };
  }
  // Preview and export dispose independently. Rotation is a mesh transform.
  return cached.geometry.clone();
}

export function createLiquid3DScene(config: Liquid3DConfig, options?: MeshSceneOptions) {
  return createMeshScene(config, createLiquidGeometry(config), config.liquid.rotation, options);
}

export function renderLiquid3DToCanvas(config: Liquid3DConfig, canvas?: HTMLCanvasElement) {
  return renderMeshScene(config, createLiquid3DScene(config, { canvas }));
}
