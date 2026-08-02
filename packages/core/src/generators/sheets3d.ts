import * as THREE from 'three';

import type { EnvironmentStyle, Sheets3DConfig } from '../types.js';
import { createRng } from '../types.js';
import { createSurfaceMaterial } from '../materials.js';
import { renderWithOptionalBloom } from './postprocessing.js';
import { applyOrthographicCameraFromConfig, autoFitOrthographicCameraToBox } from './camera-fit.js';
import { clamp, createProceduralEnvironment, degToRad } from './triangles3d/utils.js';

function clamp01(n: number): number {
  return clamp(n, 0, 1);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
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

function createSheetGeometry(input: {
  width: number;
  length: number;
  bendStrength: number;
  curlStrength: number;
  twistDeg: number;
  jitter: number;
  quality: number;
  layerT: number;
  fold: {
    ridgePos: number;
    ridgeWidth: number;
    primary: number;
    secondary: number;
    dir: number;
  };
  rng: () => number;
}): THREE.BufferGeometry {
  const safeWidth = Number.isFinite(input.width) && input.width > 0 ? input.width : 1;
  const safeLength = Number.isFinite(input.length) && input.length > 0 ? input.length : 1;
  const quality = Number.isFinite(input.quality) ? input.quality : 0.6;
  const rng = input.rng;
  const bendStrength = clamp01(input.bendStrength);
  const curlStrength = clamp01(input.curlStrength);
  const jitter = clamp01(input.jitter);
  const layerT = clamp01(input.layerT);
  const twistDeg = Number.isFinite(input.twistDeg) ? input.twistDeg : 0;

  const segX = Math.max(6, Math.min(36, Math.round(8 + quality * 24)));
  const segY = Math.max(8, Math.min(52, Math.round(12 + quality * 40)));
  const geom = new THREE.PlaneGeometry(safeWidth, safeLength, segX, segY);

  const pos = geom.getAttribute('position') as THREE.BufferAttribute;
  const halfW = Math.max(1e-6, safeWidth * 0.5);
  const halfL = Math.max(1e-6, safeLength * 0.5);

  const bendAmp = bendStrength * safeLength * 0.22;
  const curlAmp = curlStrength * safeWidth * 0.38;
  const twistRad = degToRad(twistDeg) * (0.55 + rng() * 0.9);
  const flutter = jitter * safeLength * 0.06;
  const phase = rng() * Math.PI * 2;

  const ridgePos = clamp(input.fold.ridgePos, -0.8, 0.8);
  const ridgeWidth = clamp(input.fold.ridgeWidth, 0.08, 0.95);
  const primaryFold = Math.max(0, Number(input.fold.primary) || 0);
  const secondaryFold = Math.max(0, Number(input.fold.secondary) || 0);
  const foldDir = input.fold.dir >= 0 ? 1 : -1;
  const layerFoldGain = 0.75 + layerT * 0.55;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const tx = x / halfW;
    const ty = y / halfL;

    const edgeFade = clamp01(1 - Math.abs(tx));
    const along = clamp01((ty + 1) * 0.5);
    const curve = 1 - ty * ty;
    const ridgeDelta = (tx - ridgePos) / ridgeWidth;
    const ridgeBand = Math.exp(-ridgeDelta * ridgeDelta);
    const secondaryDelta = (tx + ridgePos * 0.35) / (ridgeWidth * 1.7);
    const secondaryBand = Math.exp(-secondaryDelta * secondaryDelta);

    let z = 0;
    z += bendAmp * curve * Math.sin((tx - ridgePos * 0.3) * Math.PI * 0.65);
    z += foldDir * curlAmp * Math.pow(along, 1.8) * edgeFade;
    z += foldDir * primaryFold * layerFoldGain * ridgeBand * (0.25 + along * 0.75);
    z -= foldDir * secondaryFold * (0.5 + along * 0.5) * secondaryBand;

    const a = twistRad * ty;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const xr = x * c - z * s;
    const zr = x * s + z * c;

    const yy = y + flutter * Math.sin(tx * Math.PI * 2 + phase) * (0.2 + 0.8 * along);
    pos.setXYZ(i, xr, yy, zr);
  }

  pos.needsUpdate = true;
  geom.computeVertexNormals();
  geom.computeBoundingBox();
  geom.computeBoundingSphere();
  return geom;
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

  const count = Math.max(0, Math.round(config.sheets.count));
  const spread = Math.max(0.01, Number(config.sheets.spread) || 0.01);
  const depth = Math.max(0, Number(config.sheets.depth) || 0);
  const layers = Math.max(1, Math.round(Number(config.sheets.layers) || 1));
  const centerBias = clamp01(Number(config.sheets.centerBias) || 0);
  const radialFlow = clamp01(Number(config.sheets.radialFlow) || 0);
  const stagger = clamp01(Number(config.sheets.stagger) || 0);
  const tiltDeg = Number(config.sheets.tiltDeg) || 0;
  const jitter = clamp01(Number(config.sheets.jitter) || 0);
  const widthMin = Math.max(0.01, Number(config.sheets.widthMin) || 0.01);
  const widthMax = Math.max(widthMin, Number(config.sheets.widthMax) || widthMin);
  const lengthMin = Math.max(0.01, Number(config.sheets.lengthMin) || 0.01);
  const lengthMax = Math.max(lengthMin, Number(config.sheets.lengthMax) || lengthMin);
  const bendStrength = clamp01(Number(config.sheets.bendStrength) || 0);
  const curlStrength = clamp01(Number(config.sheets.curlStrength) || 0);
  const twistDeg = Number(config.sheets.twistDeg) || 0;
  const opacity = clamp01(Number(config.sheets.opacity) || 0);
  const quality = clamp01(Number(config.geometry?.quality) || 0.6);

  const paletteMaterials = Array.from({ length: nColors }, (_, pi) => {
    const mat = createSurfaceMaterial(config, pi, colors[pi], envIntensity, opacity) as THREE.Material;
    (mat as any).side = THREE.DoubleSide;
    if ((mat as any).transparent) (mat as any).depthWrite = false;
    return mat;
  });

  const group = new THREE.Group();
  const sheets: THREE.Mesh[] = [];
  const foldStacks = Math.max(2, Math.min(3, Math.round(2 + radialFlow * 1.15)));

  const stackParams = Array.from({ length: foldStacks }, (_, si) => {
    const baseAngle = (si / foldStacks) * Math.PI * 2 + (rng() - 0.5) * 0.5;
    return {
      baseAngle,
      ridgePos: lerp(-0.28, 0.28, rng()),
      ridgeWidth: lerp(0.18, 0.42, rng()),
      primary: (0.28 + bendStrength * 0.95 + curlStrength * 0.45) * lerp(0.7, 1.1, rng()),
      secondary: (0.08 + bendStrength * 0.3 + curlStrength * 0.2) * lerp(0.65, 1.25, rng()),
      dir: (si + (rng() < 0.5 ? 0 : 1)) % 2 === 0 ? 1 : -1,
      centerRadius: spread * lerp(0.05, 0.26, rng())
    };
  });

  for (let i = 0; i < count; i++) {
    const layerIndex = i % layers;
    const layerT = layers <= 1 ? 0.5 : layerIndex / (layers - 1);
    const stackIndex = i % foldStacks;
    const stack = stackParams[stackIndex];

    const width = lerp(widthMin, widthMax, rng());
    const length = lerp(lengthMin, lengthMax, rng());
    const geometry = createSheetGeometry({
      width,
      length,
      bendStrength,
      curlStrength,
      twistDeg,
      jitter,
      quality,
      layerT,
      fold: {
        ridgePos: stack.ridgePos + (rng() - 0.5) * 0.12 * jitter,
        ridgeWidth: stack.ridgeWidth,
        primary: stack.primary,
        secondary: stack.secondary,
        dir: stack.dir
      },
      rng
    });

    const paletteIndex = pickPaletteIndex(config.sheets.paletteMode, i, rng, weights, nColors);
    const mesh = new THREE.Mesh(geometry, paletteMaterials[paletteIndex]);
    mesh.castShadow = useShadows;
    mesh.receiveShadow = useShadows;

    const radial = spread * Math.pow(rng(), 1.5 + centerBias * 1.8);
    const angleJitter = (rng() - 0.5) * (0.6 + stagger * 0.55);
    const flowAngle = stack.baseAngle + angleJitter + radialFlow * (layerT - 0.5) * 0.95;
    const stackCx = Math.cos(stack.baseAngle) * stack.centerRadius;
    const stackCy = Math.sin(stack.baseAngle) * stack.centerRadius * 0.75;

    const x = stackCx + Math.cos(flowAngle) * radial + (rng() - 0.5) * spread * jitter * 0.12;
    const y = stackCy + Math.sin(flowAngle) * radial * 0.72 + (rng() - 0.5) * spread * jitter * 0.18;
    const z = lerp(-depth * 0.5, depth * 0.5, layerT) + (rng() - 0.5) * depth * jitter * 0.35;

    mesh.position.set(x, y, z);
    mesh.rotation.set(
      degToRad(tiltDeg + stack.dir * (6 + layerT * 12) + (rng() - 0.5) * 14 * jitter),
      stack.dir * 0.16 + (rng() - 0.5) * stagger * 0.45,
      stack.baseAngle + Math.PI * 0.5 + (rng() - 0.5) * (0.28 + stagger * 0.4)
    );

    group.add(mesh);
    sheets.push(mesh);
  }

  sheets.sort((a, b) => a.position.z - b.position.z);
  for (let i = 0; i < sheets.length; i++) sheets[i].renderOrder = 1000 + i;

  scene.add(group);

  scene.updateWorldMatrix(true, true);
  const box = new THREE.Box3().setFromObject(scene);
  if (!box.isEmpty()) {
    const center = box.getCenter(new THREE.Vector3());
    scene.position.sub(center);
  }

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
