import { updateSceneBackground, disposeSceneBackground } from '../scene-background.js';
import { updateGradientEnvironment } from '../gradient-environment.js';
import * as THREE from 'three';
import type { PaperCut3DConfig } from '../../types.js';
import { createSurfaceMaterial } from '../../materials.js';
import { applyOrthographicCameraFromConfig } from '../camera-fit.js';
import { renderWithOptionalBloom } from '../postprocessing.js';
import { createProceduralEnvironment } from '../triangles3d/utils.js';
import { addStudioLights } from '../studio.js';
import { paperGeometry } from './geometry.js';

export function applyPaperCutCamera(camera: THREE.OrthographicCamera, view: PaperCut3DConfig['camera']) {
  applyOrthographicCameraFromConfig(camera, view);
  if (view.mode === 'auto') {
    // Frame the opening, leaving the stock outside the crop.
    camera.zoom *= view.padding / 0.92;
    camera.updateProjectionMatrix();
  }
}

export function createPaperCut3DScene(config: PaperCut3DConfig, options?: {
  canvas?: HTMLCanvasElement;
  pixelRatio?: number;
  preserveDrawingBuffer?: boolean;
}) {
  const { camera: view, lighting, environment, rendering, shadows, paper } = config;
  const scene = new THREE.Scene();
  const w = 5 * config.width / config.height;
  const camera = new THREE.OrthographicCamera(-w, w, 5, -5, 0.01, 1000);
  applyPaperCutCamera(camera, view);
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
    const key = addStudioLights(scene, lighting, 'papercut');
    key.position.setLength(45);
    key.castShadow = shadows.enabled;
    const size = THREE.MathUtils.clamp(shadows.mapSize, 256, 8192);
    key.shadow.mapSize.set(size, size);
    key.shadow.bias = shadows.bias;
    key.shadow.normalBias = Math.min(shadows.normalBias, paper.spacing / 4);
    const extent = Math.max(12, paper.radius * paper.stretch * 1.5);
    key.shadow.camera = new THREE.OrthographicCamera(-extent, extent, extent, -extent, 0.1, 90);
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
  const materials = colors.slice(0, paper.layers).map((color, index) =>
    createSurfaceMaterial(config, index, color, environment.enabled ? environment.intensity : 0, 1));
  paperGeometry(config).forEach((geometry, i) => {
    const mesh = new THREE.Mesh(geometry, materials[i % materials.length]);
    mesh.position.z = ((paper.layers - 1) / 2 - i) * paper.spacing;
    mesh.castShadow = mesh.receiveShadow = shadows.enabled;
    scene.add(mesh);
  });
  return { scene, camera, renderer };
}

export function renderPaperCut3DToCanvas(config: PaperCut3DConfig, canvas?: HTMLCanvasElement) {
  const view = createPaperCut3DScene(config, { canvas });
  renderWithOptionalBloom({ ...view, width: config.width, height: config.height, bloom: config.bloom });
  disposeSceneBackground(view.scene);
  view.scene.userData.__wmDisposeProceduralEnvironment?.();
  return view.renderer.domElement;
}
