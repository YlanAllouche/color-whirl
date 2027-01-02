import * as THREE from 'three';
import type { WallpaperConfig } from '../types.js';
import { createSurfaceMaterial } from '../materials.js';
import { applyOrthographicCameraFromConfig, autoFitOrthographicCameraToBox } from './camera-fit.js';
import { renderWithOptionalBloom } from './postprocessing.js';
import { registerFloorSubject, updateStudioFloor } from './studio-floor.js';
import { addStudioLights } from './studio.js';
import { updateSceneBackground, disposeSceneBackground } from './scene-background.js';
import { updateGradientEnvironment } from './gradient-environment.js';
import { createProceduralEnvironment } from './triangles3d/utils.js';

export interface MeshSceneOptions {
  canvas?: HTMLCanvasElement;
  pixelRatio?: number;
  preserveDrawingBuffer?: boolean;
}

export function createMeshScene(
  config: WallpaperConfig, geometry: THREE.BufferGeometry, rotation: number, options?: MeshSceneOptions
) {
  const { lighting, environment, rendering, shadows } = config;
  const scene = new THREE.Scene();
  const w = 5 * config.width / config.height;
  const camera = new THREE.OrthographicCamera(-w, w, 5, -5, 0.01, 1000);
  applyOrthographicCameraFromConfig(camera, config.camera);
  const renderer = new THREE.WebGLRenderer({
    antialias: true, alpha: true, canvas: options?.canvas,
    preserveDrawingBuffer: options?.preserveDrawingBuffer ?? true
  });
  renderer.setPixelRatio(options?.pixelRatio ?? 1);
  renderer.setSize(config.width, config.height);
  renderer.setClearColor(config.backgroundColor);
  updateSceneBackground(scene, config);
  renderer.toneMapping = rendering.toneMapping === 'none' ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = rendering.exposure;
  renderer.shadowMap.enabled = shadows.enabled;
  renderer.shadowMap.type = shadows.type === 'vsm' ? THREE.VSMShadowMap : THREE.PCFSoftShadowMap;
  scene.add(new THREE.AmbientLight(0xffffff, lighting.enabled ? lighting.ambientIntensity : 1));
  if (lighting.enabled) {
    const key = addStudioLights(scene, lighting);
    key.position.setLength(32);
    key.castShadow = shadows.enabled;
    const size = THREE.MathUtils.clamp(shadows.mapSize, 256, 8192);
    key.shadow.mapSize.set(size, size);
    key.shadow.bias = shadows.bias;
    key.shadow.normalBias = shadows.normalBias;
    key.shadow.camera = new THREE.OrthographicCamera(-16, 16, 16, -16, 0.1, 65);
  }
  if (environment.enabled) {
    const env = updateGradientEnvironment(scene, environment) ?? createProceduralEnvironment(renderer, environment.style, environment.rotation);
    scene.environment = env.texture;
    scene.userData.__wmDisposeProceduralEnvironment = () => {
      env.dispose();
      scene.environment = null;
    };
  }
  const colors = config.colors.length ? config.colors : ['#ffffff'];
  const materials = colors.slice(0, geometry.groups.length).map((color, index) =>
    createSurfaceMaterial(config, index, color, environment.enabled ? environment.intensity : 0, 1));
  geometry.groups.forEach((group, i) => group.materialIndex = i % materials.length);
  const mesh = new THREE.Mesh(geometry, materials);
  mesh.rotation.z = THREE.MathUtils.degToRad(rotation);
  mesh.castShadow = mesh.receiveShadow = shadows.enabled;
  scene.add(mesh);
  registerFloorSubject(scene, mesh, config.studioFloor);
  if (config.camera.mode === 'auto') {
    autoFitOrthographicCameraToBox(camera, new THREE.Box3().setFromObject(mesh), { padding: config.camera.padding, minNear: 0.001 });
  }
  return { scene, camera, renderer };
}

export function renderMeshScene(config: WallpaperConfig, view: ReturnType<typeof createMeshScene>) {
  renderWithOptionalBloom({ ...view, width: config.width, height: config.height, bloom: config.bloom });
  updateStudioFloor(view.scene, undefined);
  disposeSceneBackground(view.scene);
  view.scene.userData.__wmDisposeProceduralEnvironment?.();
  return view.renderer.domElement;
}
