import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { CopyShader } from 'three/examples/jsm/shaders/CopyShader.js';

import type { EnvironmentStyle, Sheets3DConfig } from '../types.js';
import { createRng } from '../types.js';
import { chainOnBeforeCompile } from '../materials/utils.js';
import { createSurfaceMaterial } from '../materials.js';
import { renderWithOptionalBloom } from './postprocessing.js';
import { applyOrthographicCameraFromConfig, autoFitOrthographicCameraToBox } from './camera-fit.js';
import { applySheetLight, type SheetLightFrame } from './sheet-light.js';
import { sheetDepthRange } from './sheet-sweep.js';
import { createFoldedLayers, SHEET_HEIGHT } from './sheets-geometry.js';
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

// Interpolate in linear light. Mirror the ramp around closed contours
// so the first and last vertices share a color at the UV seam.
export function applySheetGradient(
  geometry: THREE.BufferGeometry, sheets: Sheets3DConfig['sheets'], layer: number, stops: THREE.Color[]
): void {
  const uv = geometry.getAttribute('uv');
  const colors = new Float32Array(uv.count * 3);
  const tint = new THREE.Color();
  for (let i = 0; i < uv.count; i++) {
    let t = layer / Math.max(1, sheets.layers - 1);
    if (sheets.paletteMode === 'along') {
      t = uv.getX(i);
      if (sheets.form === 'radial' && sheets.wrap === 1) t = 1 - Math.abs(2 * t - 1);
    } else if (sheets.paletteMode === 'depth') {
      t = Math.sqrt(1 - uv.getY(i));
    }
    const pos = t * (stops.length - 1);
    const index = Math.floor(pos);
    tint.lerpColors(stops[index], stops[Math.min(index + 1, stops.length - 1)], pos - index);
    tint.toArray(colors, i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

function usesLayerOrder(sheets: Sheets3DConfig['sheets']): boolean {
  return sheets.keepLayerOrder !== false && sheets.form !== 'radial' && sheets.layers > 1;
}

// Approximate soft occlusion inside the pleats and light scattering at
// the thin upper rim. The derivative keeps the glint legible at preview size.
function shadePleats(material: THREE.Material, sheets: Sheets3DConfig['sheets']): void {
  chainOnBeforeCompile(material, (shader) => {
    shader.uniforms.sheenTint = { value: new THREE.Color(sheets.sheenColor) };
    shader.uniforms.sheetSheen = { value: sheets.sheen };
    shader.uniforms.rimLight = { value: sheets.rimLight };
    shader.uniforms.occlusion = { value: sheets.layers > 1 ? sheets.occlusion : 0 };
    shader.vertexShader = `
      attribute float sheetGap;
      ${sheets.form === 'cascade' ? 'attribute float bounceLight; attribute float returnFold;' : ''}
      centroid varying float vBounce;
      centroid varying float vReturn;
      varying vec2 vSheet;
    ` + shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       vBounce = ${sheets.form === 'cascade' ? 'bounceLight' : '0.0'};
       vReturn = ${sheets.form === 'cascade' ? 'returnFold' : '0.0'};
       vSheet = vec2(${SHEET_HEIGHT.toFixed(1)} * (1.0 - uv.y), sheetGap);`
    );
    shader.fragmentShader = `
      varying vec2 vSheet;
      uniform float rimLight;
      uniform float sheetSheen;
      uniform vec3 sheenTint;
      centroid varying float vBounce;
      centroid varying float vReturn;
      uniform float occlusion;
    ` + shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      float depthFromRim = vSheet.x;
      float gap = max(0.05, vSheet.y);
      float sky = exp(-max(0.0, depthFromRim) / (0.12 + 1.12 * gap));
      float grazing = pow(clamp(1.0 - abs(normal.z), 0.0, 1.0), 3.0);
      // Use the screen-space gradient length so turning a corner doesn't
      // change the line weight. Fade subpixel rims instead of dropping samples.
      float pixel = length(vec2(dFdx(depthFromRim), dFdy(depthFromRim)));
      float rimWidth = max(0.008, 0.9 * pixel);
      float coverage = min(1.0, 0.032 / rimWidth);
      float lip = coverage * (1.0 - smoothstep(0.0, rimWidth * 1.65, depthFromRim));
      // The rolled edge catches light again halfway down the front sheet.
      float hem = depthFromRim - 0.492 * ${SHEET_HEIGHT.toFixed(1)};
      float hemLight = vReturn * coverage * (1.0 - smoothstep(0.0, 1.1 * rimWidth, abs(hem)));
      lip += hemLight;
      float softbox = 0.7 + 0.3 * dot(normal, normalize(vec3(-0.6, 0.8, 0.4)));
      outgoingLight *= mix(1.0, 0.06 + 1.2 * sky, occlusion);
      outgoingLight += diffuseColor.rgb * (0.03 + 0.54 * sky) * occlusion;
      float gleam = pow(max(0., dot(normal, normalize(vec3(-0.45, 0.3, 0.85)))), 4.);
      float edge = pow(max(0., dot(normal, normalize(vec3(0.75, -0.24, 0.62)))), 6.);
      vec3 reflected = (sky * sky * (0.11 + 0.48 * gleam + edge * 0.68) + vBounce + 0.032 * grazing) * sheenTint;
      outgoingLight += sheetSheen * reflected;
      outgoingLight += (0.38 * hemLight + 0.46 * vReturn * smoothstep(0., 0.4, hem)) * diffuseColor.rgb;
      outgoingLight += rimLight * softbox * (
        sqrt(diffuseColor.rgb) * (0.75 * sky * sky + 0.22 * grazing)
        + vec3(0.8) * lip
      );
      #include <opaque_fragment>`
    );
  }, `sheets-${sheets.form}`);
}

// Use a screen-space gradient so camera motion doesn't move the background.
function createBackdrop(config: Sheets3DConfig): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  const aspect = config.width / config.height;
  canvas.width = 768;
  canvas.height = Math.max(1, Math.min(1536, Math.round(canvas.width / aspect)));
  const ctx = canvas.getContext('2d')!;
  const x = canvas.width / 2;
  const y = canvas.height * 0.57;
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, 0.78 * canvas.height);
  const base = new THREE.Color(config.backgroundColor);
  const glow = base.clone().multiplyScalar(1 + config.sheets.halo);
  gradient.addColorStop(0, glow.getStyle());
  gradient.addColorStop(1, base.getStyle());
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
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
  if (config.sheets.halo > 0) scene.background = createBackdrop(config);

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

  const group = addSheetLayers(scene, config);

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

// Light transport is independent of output size and camera. An export can
// start tracing before the preview has created its WebGL context.
export function addSheetLayers(scene: THREE.Scene, config: Sheets3DConfig) {
  const useShadows = !!config.shadows.enabled;
  const envIntensity = config.environment.enabled ? Number(config.environment.intensity) || 0 : 0;
  const colors = config.colors.length > 0 ? config.colors : ['#ffffff'];
  const nColors = colors.length;
  const rng = createRng(config.seed);
  const weights = normalizeWeights(config.sheets.colorWeights, nColors);

  const opacity = clamp01(config.sheets.opacity);

  const { paletteMode } = config.sheets;
  const gradient = paletteMode !== 'cycle' && paletteMode !== 'weighted';
  const stops = colors.map(color => new THREE.Color(color));
  const paletteMaterials = Array.from({ length: gradient ? 1 : nColors }, (_, pi) => {
    const mat = createSurfaceMaterial(config, pi, gradient ? '#ffffff' : colors[pi], envIntensity, opacity);
    mat.vertexColors = gradient;
    shadePleats(mat, config.sheets);
    mat.side = THREE.DoubleSide;
    // Near edge-on, a single pixel can span more depth than the gap between
    // folds. Bias those triangles away by one pixel's depth slope so MSAA
    // samples from a concealed lip don't show through the front surface.
    if (config.sheets.form === 'cascade' && !mat.transparent) {
      mat.polygonOffset = true;
      mat.polygonOffsetFactor = 1;
    }
    if (mat.transparent) mat.depthWrite = false;
    return mat;
  });

  const group = new THREE.Group();
  const ordered = usesLayerOrder(config.sheets);
  const layerCount = config.sheets.layers;
  for (const [i, geometry] of createFoldedLayers(config).entries()) {
    if (gradient) applySheetGradient(geometry, config.sheets, i, stops);
    const paletteIndex = gradient ? 0 : pickPaletteIndex(paletteMode, i, rng, weights, nColors);
    const mesh = new THREE.Mesh(geometry, paletteMaterials[paletteIndex]);
    // Interpolate the weave across curved folds instead of using one direction per triangle.
    if (mesh.material instanceof THREE.MeshPhysicalMaterial && mesh.material.anisotropy) geometry.computeTangents();
    if (ordered) {
      // Assign depth after camera clipping. Self-occlusion, lighting and
      // shadow maps still use the original mesh, including its curled lip.
      mesh.onBeforeRender = (renderer, _scene, view) => {
        const facing = view.matrixWorldInverse.elements[10];
        renderer.getContext().depthRange(...sheetDepthRange(i, layerCount, facing));
      };
      mesh.onAfterRender = renderer => renderer.getContext().depthRange(0, 1);
    }
    mesh.castShadow = useShadows;
    mesh.receiveShadow = useShadows;
    group.add(mesh);
  }

  scene.add(group);
  if (ordered && paletteMaterials.some(mat => mat.transparent)) {
    // Translucent sheets test depth but don't write it. Composite them
    // back to front in the same order as the opaque depth bands.
    scene.onBeforeRender = (_renderer, _scene, view) => {
      const facing = view.matrixWorldInverse.elements[10];
      const direction = Math.abs(facing) < 0.05 ? 0 : Math.sign(facing);
      group.children.forEach((child, i) => { child.renderOrder = direction * i; });
    };
  }

  return group;
}

// Swept sheets have long, exposed hairline edges. Radial stacks can shade
// the entire frame many times, and bloom's radius depends on pixel size.
export function shouldSupersampleSheets(config: Sheets3DConfig): boolean {
  return config.sheets.form !== 'radial' && !config.bloom.enabled;
}

// Average each 2×2 block after tone mapping, without reading pixels back
// to the CPU or replacing a WebGL canvas supplied by the CLI or editor.
function resolveSheetFrame(renderer: THREE.WebGLRenderer, width: number, height: number): void {
  const frame = new THREE.FramebufferTexture(width * 2, height * 2);
  frame.minFilter = frame.magFilter = THREE.LinearFilter;
  const copy = new THREE.ShaderMaterial({
    ...CopyShader,
    uniforms: { tDiffuse: { value: frame }, opacity: { value: 1 } }
  });
  const quad = new FullScreenQuad(copy);
  try {
    // @ts-expect-error Three r180 takes the texture first, unlike the installed r160 types.
    renderer.copyFramebufferToTexture(frame);
    renderer.setSize(width, height, false);
    quad.render(renderer);
  } finally {
    quad.dispose();
    copy.dispose();
    frame.dispose();
  }
}

export function renderSheets3DToCanvas(config: Sheets3DConfig, canvas?: HTMLCanvasElement, light?: SheetLightFrame): HTMLCanvasElement {
  const { scene, camera, renderer } = createSheets3DScene(config, { canvas, preserveDrawingBuffer: true, pixelRatio: 1 });
  const { width, height, bloom } = config;
  try {
    if (light) applySheetLight(scene, config.sheets, light);
    // MSAA samples triangle coverage but shades the glint only once per pixel.
    // Supersample within a 4K budget and fall back if the GPU clamps the buffer.
    const limit = Math.min(4096, renderer.capabilities.maxTextureSize);
    let scale = 1;
    if (shouldSupersampleSheets(config) && width * height <= 1920 * 1080 && 2 * Math.max(width, height) <= limit) {
      renderer.setSize(width * 2, height * 2, false);
      const gl = renderer.getContext();
      if (gl.drawingBufferWidth === width * 2 && gl.drawingBufferHeight === height * 2) scale = 2;
      else renderer.setSize(width, height, false);
    }
    renderWithOptionalBloom({ renderer, scene, camera, width: width * scale, height: height * scale, bloom });
    if (scale === 2) resolveSheetFrame(renderer, width, height);
    return renderer.domElement;
  } finally {
    scene.userData.__wmDisposeProceduralEnvironment?.();
    if (scene.background instanceof THREE.Texture) scene.background.dispose();
    scene.traverse(obj => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        obj.material.dispose();
      }
    });
    renderer.dispose();
  }
}
