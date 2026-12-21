import * as THREE from 'three';
import type { Sheets3DConfig } from '../types.js';
import { chainOnBeforeCompile } from '../materials/utils.js';

// The lighting mesh follows the UV grid of the full-resolution sheets.
// Share the same light field across camera moves and different output sizes.
export interface SheetLightGrid {
  columns: number;
  rows: number;
  layers: number;
  closed: boolean;
}

export interface SheetLightInput extends SheetLightGrid {
  positions: Float32Array;
  albedo: Float32Array;
  emission: Float32Array;
  light: [number, number, number];
  keyColor?: number[];
  intensity: number;
  ambient: number;
  transmission: number;
  opacity: number;
  samples: number;
}

export interface SheetLightFrame extends SheetLightGrid {
  // Linear RGB, two consecutive blocks per sheet for front and back.
  irradiance: Float32Array;
  samples: number;
}

type SheetMesh = THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>;

function sheetsIn(scene: THREE.Scene) {
  const sheets: SheetMesh[] = [];
  scene.traverse(obj => {
    const mesh = obj as SheetMesh;
    if (mesh.isMesh && mesh.geometry.hasAttribute('sheetGap')) sheets.push(mesh);
  });
  return sheets;
}

// The raster depth bands don't exist for secondary rays. Give each ordered
// drape a disjoint slab on a common slope in the lighting mesh. A smooth
// compression preserves local depth order and leaves room for the material.
export function sheetLightDepth(z: number, y: number, layer: number, s: Sheets3DConfig['sheets']) {
  if (!s.keepLayerOrder || s.form === 'radial' || s.layers === 1) return z;
  const step = s.spacing * (s.form === 'wave' ? 2.6 : 2);
  const center = (layer - (s.layers - 1) / 2) * step + 0.32 * y;
  const extent = 0.5 * (step - s.thickness - 0.01);
  return center + extent * Math.tanh((z - center) / 1.2);
}

export function createSheetLightInput(scene: THREE.Scene, config: Sheets3DConfig): SheetLightInput {
  const meshes = sheetsIn(scene);
  const { sheets: s, lighting, environment } = config;
  const { widthSegments, heightSegments } = meshes[0].geometry.parameters;
  // Spend more samples across the rim than down the wall. Quadratic spacing
  // concentrates rows where light changes fastest, just inside the lip.
  const columns = Math.min(widthSegments, Math.max(96, 5 * s.fluteCount, 12 * s.folds));
  const rows = 14;
  const size = (columns + 1) * (rows + 1) * meshes.length;
  const positions = new Float32Array(size * 3);
  const albedo = new Float32Array(size * 3);
  const emission = new Float32Array(meshes.length * 3);
  const p = new THREE.Vector3(), q = new THREE.Vector3();
  let k = 0;
  meshes.forEach(({ geometry, material }, layer) => {
    const position = geometry.getAttribute('position');
    const color = geometry.getAttribute('color');
    material.emissive?.clone().multiplyScalar(material.emissiveIntensity).toArray(emission, layer * 3);
    for (let row = 0; row <= rows; row++) {
      const v = (row / rows) ** 2 * heightSegments;
      const r = Math.min(heightSegments - 1, Math.floor(v));
      for (let col = 0; col <= columns; col++, k += 3) {
        const i = r * (widthSegments + 1) + Math.round(col / columns * widthSegments);
        p.fromBufferAttribute(position, i).lerp(q.fromBufferAttribute(position, i + widthSegments + 1), v - r);
        p.z = sheetLightDepth(p.z, p.y, layer, s);
        p.toArray(positions, k);
        if (color) p.fromBufferAttribute(color, i).toArray(albedo, k);
        else material.color.toArray(albedo, k);
      }
    }
  });
  const { x, y, z } = lighting.position;
  return {
    columns, rows, layers: meshes.length, closed: s.form === 'radial' && s.wrap === 1,
    positions, albedo, emission, light: [x, y, z],
    keyColor: new THREE.Color(lighting.keyColor ?? '#ffffff').toArray(),
    intensity: lighting.enabled ? lighting.intensity : 0,
    ambient: (lighting.enabled ? lighting.ambientIntensity : 1) + (environment.enabled ? environment.intensity : 0),
    transmission: s.translucency * Math.exp(-24 * s.thickness),
    opacity: s.opacity, samples: s.traceSamples
  };
}

function traceMaterial(mat: THREE.MeshStandardMaterial, s: Sheets3DConfig['sheets']) {
  if (mat.isMeshStandardMaterial) mat.roughness = s.roughness;
  chainOnBeforeCompile(mat, shader => {
    shader.uniforms.sheetThickness = { value: s.thickness };
    shader.uniforms.sheetTransmission = { value: s.translucency * Math.exp(-24 * s.thickness) };
    shader.vertexShader = `
      attribute vec3 frontLight;
      attribute vec3 backLight;
      varying vec3 vFrontLight;
      varying vec3 vBackLight;
    ` + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vFrontLight = frontLight;
      vBackLight = backLight;
    `);
    shader.fragmentShader = `
      uniform float sheetThickness;
      uniform float sheetTransmission;
      varying vec3 vFrontLight;
      varying vec3 vBackLight;
    ` + shader.fragmentShader.replace('#include <opaque_fragment>', `
      vec3 incident = gl_FrontFacing ? vFrontLight : vBackLight;
      vec3 through = gl_FrontFacing ? vBackLight : vFrontLight;
      vec3 lit = mix(incident, through, sheetTransmission);
      vec3 indirect = diffuseColor.rgb * lit;
      float openness = mix(1.0, sky, occlusion);
      // Retain the material's view-dependent highlights and the art-directed
      // rim. The transmitted component is attenuated through the sheet.
      float edgeWidth = max(pixel, sheetThickness);
      float edgeLight = 1.0 - smoothstep(0.0, edgeWidth, depthFromRim);
      outgoingLight = outgoingLight * (0.42 + 0.34 * min(lit, vec3(1.5)) + 0.28 * openness)
        + indirect * (0.16 + 0.76 * openness) + edgeLight * sqrt(diffuseColor.rgb) * (0.1 + 4.0 * sheetThickness);
      #include <opaque_fragment>
    `);
  }, 'sheet-trace');
}

// Interpolate the two light fields onto the original mesh, keeping the actual
// silhouettes, UV seams, antialiasing and custom material shaders intact.
export function applySheetLight(scene: THREE.Scene, s: Sheets3DConfig['sheets'], frame: SheetLightFrame) {
  const { columns, rows, irradiance } = frame;
  const stride = columns + 1;
  const size = stride * (rows + 1);
  const initialized = new Set<THREE.Material>();
  sheetsIn(scene).forEach(({ geometry, material }, layer) => {
    const uv = geometry.getAttribute('uv');
    if (!geometry.hasAttribute('frontLight') && !initialized.has(material)) {
      traceMaterial(material, s);
      initialized.add(material);
    }
    for (const [side, key] of ['frontLight', 'backLight'].entries()) {
      const light = geometry.getAttribute(key) ?? new THREE.BufferAttribute(new Float32Array(3 * uv.count), 3);
      const start = (2 * layer + side) * size;
      for (let i = 0; i < uv.count; i++) {
        const u = uv.getX(i) * columns, v = Math.sqrt(1 - uv.getY(i)) * rows;
        const x = Math.min(columns - 1, Math.floor(u)), y = Math.min(rows - 1, Math.floor(v));
        const a = (start + y * stride + x) * 3, b = a + stride * 3;
        for (let c = 0; c < 3; c++) {
          const top = THREE.MathUtils.lerp(irradiance[a + c], irradiance[a + c + 3], u - x);
          const bottom = THREE.MathUtils.lerp(irradiance[b + c], irradiance[b + c + 3], u - x);
          light.array[3 * i + c] = THREE.MathUtils.lerp(top, bottom, v - y);
        }
      }
      light.needsUpdate = true;
      geometry.setAttribute(key, light);
    }
  });
}
