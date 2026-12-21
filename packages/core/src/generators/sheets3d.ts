import * as THREE from 'three';

import type { EnvironmentStyle, Sheets3DConfig } from '../types.js';
import { createRng } from '../types.js';
import { chainOnBeforeCompile } from '../materials/utils.js';
import { createSurfaceMaterial } from '../materials.js';
import { renderWithOptionalBloom } from './postprocessing.js';
import { applyOrthographicCameraFromConfig, autoFitOrthographicCameraToBox } from './camera-fit.js';
import { createFoldedLayers } from './sheets-geometry.js';
import { clamp, createProceduralEnvironment } from './triangles3d/utils.js';

function clamp01(n: number): number {
  return clamp(n, 0, 1);
}

function normalizeWeights(weights: number[], n: number): number[] {
  const w = Array.from({ length: n }, (_, i) => Math.max(0, Number(weights[i] ?? 0)));
  const sum = w.reduce((acc, x) => acc + x, 0);
  if (!(sum > 0)) return Array.from({ length: n }, () => 1 / Math.max(1, n));
  return w.map((x) => x / sum);
}

function pickPaletteIndex(mode: 'cycle' | 'weighted', i: number, rng: () => number, weights: number[], n: number): number {
  if (mode === 'cycle') return i % n;
  const u = rng();
  let acc = 0;
  for (let k = 0; k < weights.length; k++) {
    acc += weights[k];
    if (u <= acc) return k;
  }
  return Math.max(0, n - 1);
}

// Approximate soft occlusion inside the pleats and light scattering at
// the thin upper rim. The derivative keeps the glint legible at preview size.
function shadePleats(material: THREE.Material, spacing: number): void {
  chainOnBeforeCompile(material, (shader) => {
    shader.uniforms.sheetGap = { value: spacing };
    shader.vertexShader = 'varying float sheetDepth;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       sheetDepth = 7.5 * (1.0 - uv.y);`
    );
    shader.fragmentShader = 'varying float sheetDepth;\nuniform float sheetGap;\n' + shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      float sky = exp(-sheetDepth / (1.35 * sheetGap));
      float grazing = pow(1.0 - abs(normal.z), 3.0);
      float rimWidth = clamp(0.7 * fwidth(sheetDepth), 0.008, 0.036);
      float lip = 1.0 - smoothstep(0.0, rimWidth * 1.65, sheetDepth);
      outgoingLight *= 0.18 + 1.1 * sky;
      outgoingLight += diffuseColor.rgb * (0.024 + 0.50 * sky);
      outgoingLight += sqrt(diffuseColor.rgb) * (0.35 * sky * sky + 0.13 * grazing);
      outgoingLight += vec3(0.38) * lip;
      #include <opaque_fragment>`
    );
  }, 'sheets-v1');
}

export function createSheets3DScene(
  config: Sheets3DConfig,
  options?: {
    canvas?: HTMLCanvasElement;
    preserveDrawingBuffer?: boolean;
    pixelRatio?: number;
    collisionMaskScale?: number;
  }
): { scene: THREE.Scene; camera: THREE.OrthographicCamera; renderer: THREE.WebGLRenderer } {
  const scene = new THREE.Scene();
  scene.background = null;

  const aspect = config.width / config.height;
  const frustumSize = 10;
  const camera = new THREE.OrthographicCamera(
    (frustumSize * aspect) / -2,
    (frustumSize * aspect) / 2,
    frustumSize / 2,
    frustumSize / -2,
    0.1,
    1000
  );
  applyOrthographicCameraFromConfig(camera, config.camera);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: options?.preserveDrawingBuffer ?? true,
    canvas: options?.canvas
  });

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = config.rendering.toneMapping === 'none' ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = Number.isFinite(Number(config.rendering.exposure)) ? Number(config.rendering.exposure) : 1.0;
  (renderer as any).physicallyCorrectLights = true;

  renderer.setClearColor(new THREE.Color(config.backgroundColor), 1);
  renderer.setSize(config.width, config.height);
  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio : 1;
  const pr = Number.isFinite(Number(options?.pixelRatio)) ? Number(options?.pixelRatio) : Math.min(dpr, 2);
  renderer.setPixelRatio(pr);

  const useShadows = !!config.shadows.enabled;
  renderer.shadowMap.enabled = useShadows;
  renderer.shadowMap.type = config.shadows.type === 'vsm' ? THREE.VSMShadowMap : THREE.PCFSoftShadowMap;

  if (config.lighting.enabled) {
    scene.add(new THREE.AmbientLight(0xffffff, config.lighting.ambientIntensity));
    const key = new THREE.DirectionalLight(0xffffff, config.lighting.intensity);
    key.position.set(config.lighting.position.x, config.lighting.position.y, config.lighting.position.z);
    key.castShadow = useShadows;
    scene.add(key);
    if (useShadows) {
      const map = Math.max(256, Math.min(8192, Math.round(Number(config.shadows.mapSize) || 2048)));
      key.shadow.mapSize.set(map, map);
      key.shadow.bias = Number(config.shadows.bias) || 0;
      key.shadow.normalBias = Number(config.shadows.normalBias) || 0;
    }
    const fill = new THREE.DirectionalLight(0xffffff, config.lighting.intensity * 0.26);
    fill.position.set(-config.lighting.position.x, -config.lighting.position.y, config.lighting.position.z * 0.4);
    scene.add(fill);
  } else {
    scene.add(new THREE.AmbientLight(0xffffff, 1));
  }

  if (config.environment.enabled) {
    const style: EnvironmentStyle =
      config.environment.style === 'overcast' || config.environment.style === 'sunset' ? config.environment.style : 'studio';
    const rot = Number(config.environment.rotation) || 0;
    const env = createProceduralEnvironment(renderer, style, rot);
    scene.environment = env.texture;
    (scene.userData as any).__wmDisposeProceduralEnvironment = () => {
      try {
        env.dispose();
      } finally {
        scene.environment = null;
      }
    };
  } else {
    scene.environment = null;
  }

  const envIntensity = config.environment.enabled ? Number(config.environment.intensity) || 0 : 0;
  const colors = config.colors.length > 0 ? config.colors : ['#ffffff'];
  const nColors = colors.length;
  const rng = createRng(config.seed);
  const weights = normalizeWeights(config.sheets.colorWeights, nColors);

  const opacity = clamp01(config.sheets.opacity);

  const paletteMaterials = Array.from({ length: nColors }, (_, pi) => {
    const mat = createSurfaceMaterial(config, pi, colors[pi], envIntensity, opacity) as THREE.Material;
    shadePleats(mat, config.sheets.spacing);
    mat.side = THREE.DoubleSide;
    if (mat.transparent) mat.depthWrite = false;
    return mat;
  });

  const group = new THREE.Group();
  for (const [i, geometry] of createFoldedLayers(config).entries()) {
    const paletteIndex = pickPaletteIndex(config.sheets.paletteMode, i, rng, weights, nColors);
    const mesh = new THREE.Mesh(geometry, paletteMaterials[paletteIndex]);
    mesh.castShadow = useShadows;
    mesh.receiveShadow = useShadows;
    group.add(mesh);
  }

  scene.add(group);

  const box = new THREE.Box3().setFromObject(group, true);
  group.position.sub(box.getCenter(new THREE.Vector3()));

  if (config.camera.mode !== 'manual') {
    try {
      scene.updateWorldMatrix(true, true);
      const bounds = new THREE.Box3().setFromObject(scene);
      const padding = clamp(Number(config.camera.padding), 0.5, 0.999);
      autoFitOrthographicCameraToBox(camera, bounds, { padding, minNear: 0.001, pushBackIfSlicing: true });
    } catch {
      // Ignore auto-fit failures.
    }
  }

  return { scene, camera, renderer };
}

export function renderSheets3DToCanvas(config: Sheets3DConfig, canvas?: HTMLCanvasElement): HTMLCanvasElement {
  const { scene, camera, renderer } = createSheets3DScene(config, { canvas, preserveDrawingBuffer: true, pixelRatio: 1 });
  renderWithOptionalBloom({ renderer, scene, camera, width: config.width, height: config.height, bloom: config.bloom });
  (scene.userData as any).__wmDisposeProceduralEnvironment?.();
  delete (scene.userData as any).__wmDisposeProceduralEnvironment;
  return renderer.domElement;
}
