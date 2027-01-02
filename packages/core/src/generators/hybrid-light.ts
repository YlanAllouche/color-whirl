import { updateSceneBackground, disposeSceneBackground } from './scene-background.js';
import { updateGradientEnvironment } from './gradient-environment.js';
import { updateStudioFloor } from './studio-floor.js';
import { updateSoftbox } from './softbox.js';
import * as THREE from 'three';
import type { WallpaperConfig } from '../types.js';
import { chainOnBeforeCompile } from '../materials/utils.js';
import { createWallpaperScene } from './index.js';
import { renderWithOptionalBloom } from './postprocessing.js';

export type HybridConfig = Extract<WallpaperConfig, { type: 'liquid3d' | 'sculpture3d' | 'relief3d' | 'filaments3d' | 'papercut3d' | 'popsicle' | 'spheres3d' | 'triangles3d' | 'svg3d' }>;

export function supportsHybrid(config: WallpaperConfig): config is HybridConfig {
  return config.type === 'liquid3d' || config.type === 'sculpture3d' || config.type === 'relief3d' || config.type === 'filaments3d' || config.type === 'papercut3d' || config.type === 'popsicle' || config.type === 'spheres3d' || config.type === 'triangles3d' || config.type === 'svg3d';
}

export function hybridSamples(config: HybridConfig) {
  const n = Number(config.lighting.traceSamples);
  return Number.isFinite(n) ? THREE.MathUtils.clamp(Math.round(n), 4, 128) : 24;
}

interface Surface {
  positions: Float32Array;
  normals?: Float32Array;
  indices?: Uint32Array;
  groups: { start: number; count: number; materialIndex?: number }[];
}

interface Finish {
  color: number[];
  emission: number[];
  opacity: number;
  flat: boolean;
}

export interface HybridInput {
  surfaces: Surface[];
  objects: { surface: number; matrix: number[]; finishes: Finish[] }[];
  light: number[];
  up: number[];
  keyColor?: number[];
  intensity: number;
  ambient: number;
  samples: number;
  width: number;
  height: number;
  spanX: number;
  spanY: number;
  near: number;
  far: number;
}

export interface HybridFrame {
  width: number;
  height: number;
  samples: number;
  // The two RGBA textures store reflected RGB + visibility and view normal + Z.
  light: Float32Array;
  surface: Float32Array;
}

function finish(mat: THREE.MeshPhysicalMaterial): Finish {
  return {
    color: mat.color.toArray(),
    emission: mat.emissive?.clone().multiplyScalar(mat.emissiveIntensity).toArray() ?? [0, 0, 0],
    opacity: mat.opacity * (1 - 0.75 * (mat.transmission || 0)),
    flat: !!mat.flatShading
  };
}

function visitSurfaces(scene: THREE.Scene, visit: (mesh: THREE.Mesh, materials: THREE.MeshPhysicalMaterial[]) => void) {
  scene.traverseVisible(object => {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh) return;
    const materials = (Array.isArray(mesh.material) ? mesh.material : [mesh.material]) as THREE.MeshPhysicalMaterial[];
    // Exclude silhouette helpers and depth-only collision passes.
    if (materials.length && materials.every(m => m.color && m.type !== 'MeshBasicMaterial')) {
      visit(mesh, materials);
    }
  });
}

// Serialize shared geometry once. Instance transforms already include the
// camera so that a single orthographic light field can cover every generator.
export function createHybridInput(config: HybridConfig, scene: THREE.Scene, camera: THREE.Camera): HybridInput {
  scene.updateMatrixWorld(true);
  camera.updateMatrixWorld(true);
  const view = camera.matrixWorldInverse;
  const surfaces: Surface[] = [], objects: HybridInput['objects'] = [];
  const ids = new Map<THREE.BufferGeometry, number>();
  const matrix = new THREE.Matrix4();
  visitSurfaces(scene, (mesh, materials) => {
    const geo = mesh.geometry;
    if (!ids.has(geo)) {
      ids.set(geo, surfaces.length);
      surfaces.push({
        positions: new Float32Array(geo.getAttribute('position').array),
        normals: geo.hasAttribute('normal') ? new Float32Array(geo.getAttribute('normal').array) : undefined,
        indices: geo.index ? new Uint32Array(geo.index.array) : undefined,
        groups: geo.groups
      });
    }
    const finishes = materials.map(finish);
    const inst = mesh as THREE.InstancedMesh;
    const count = inst.isInstancedMesh ? inst.count : 1;
    for (let i = 0; i < count; i++) {
      if (inst.isInstancedMesh) inst.getMatrixAt(i, matrix);
      else matrix.identity();
      matrix.premultiply(mesh.matrixWorld).premultiply(view);
      if (matrix.determinant() !== 0) objects.push({ surface: ids.get(geo)!, matrix: matrix.toArray(), finishes });
    }
  });
  const { lighting, environment } = config;
  const { x, y, z } = lighting.position;
  const aspect = config.width / config.height;
  const width = Math.max(1, Math.min(384, Math.round(Math.sqrt(36000 * aspect))));
  const height = Math.max(1, Math.min(384, Math.round(width / aspect)));
  const ortho = camera as THREE.OrthographicCamera;
  return {
    surfaces, objects, width, height, samples: hybridSamples(config),
    near: ortho.near, far: ortho.far,
    spanX: 2 / camera.projectionMatrix.elements[0], spanY: 2 / camera.projectionMatrix.elements[5],
    light: new THREE.Vector3(x, y, z).transformDirection(view).toArray(),
    up: new THREE.Vector3(0, 1, 0).transformDirection(view).toArray(),
    keyColor: new THREE.Color(lighting.keyColor ?? '#ffffff').toArray(),
    intensity: lighting.enabled ? lighting.intensity : 0,
    ambient: (lighting.enabled ? lighting.ambientIntensity : 1) + (environment.enabled ? environment.intensity * 0.45 : 0)
  };
}

function installLight(scene: THREE.Scene, frame: HybridFrame, shadows: boolean) {
  const { width, height } = frame;
  const texture = (data: Float32Array<ArrayBuffer>) => {
    const map = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.FloatType);
    map.needsUpdate = true;
    return map;
  };
  const pixels = new Float32Array(frame.light);
  const light = texture(pixels), surface = texture(new Float32Array(frame.surface));
  const patched = new Set<THREE.Material>();
  visitSurfaces(scene, (_, materials) => {
    for (const mat of materials) {
      if (patched.has(mat)) continue;
      patched.add(mat);
      chainOnBeforeCompile(mat, shader => {
        shader.uniforms.hybridShadows = { value: shadows };
        shader.uniforms.bounceMap = { value: light };
        shader.uniforms.surfaceMap = { value: surface };
        shader.fragmentShader = `
          uniform bool hybridShadows;
          uniform sampler2D bounceMap;
          uniform sampler2D surfaceMap;
          // Three's transmission_pars_fragment supplies this for glass.
          #ifndef USE_TRANSMISSION
            uniform mat4 projectionMatrix;
          #endif
        ` + shader.fragmentShader.replace('#include <opaque_fragment>', `
          // Reconstruct only lighting. Reject probes across a silhouette or
          // crease, using distance from the local tangent plane on slopes.
          vec2 resolution = vec2(textureSize(bounceMap, 0));
          vec2 scale = vec2(projectionMatrix[0][0], projectionMatrix[1][1]) * 0.5;
          vec2 stepSize = 1.0 / (scale * resolution);
          vec2 grid = (0.5 - vViewPosition.xy * scale) * resolution - 0.5;
          vec4 field = vec4(0.0);
          float total = 0.0;
          for (int j = -1; j <= 2; j++) for (int i = -1; i <= 2; i++) {
            ivec2 p = ivec2(floor(grid)) + ivec2(i, j);
            if (any(lessThan(p, ivec2(0))) || any(greaterThanEqual(p, ivec2(resolution)))) continue;
            vec4 probe = texelFetch(surfaceMap, p, 0);
            vec2 delta = vec2(p) - grid;
            vec3 offset = vec3(delta * stepSize, probe.w + vViewPosition.z);
            float alignment = max(dot(probe.xyz, normal), 0.0);
            float distance = abs(dot(probe.xyz, offset)) / stepSize.x;
            float weight = exp(-1.5 * dot(delta, delta));
            weight *= alignment * alignment * exp(-5.0 * distance * distance);
            field += weight * texelFetch(bounceMap, p, 0);
            total += weight;
          }
          if (total > 0.0001) {
            field /= total;
            vec3 bounced = diffuseColor.rgb * field.rgb;
            float visibility = hybridShadows ? (0.14 + 0.90 * field.a) : 1.0;
            vec3 shaded = outgoingLight * visibility + bounced * 0.64;
            outgoingLight = mix(outgoingLight, shaded, smoothstep(0.0, 0.08, total));
          }
          #include <opaque_fragment>
        `);
      }, 'hybrid-light');
    }
  });
  return {
    update(next: HybridFrame) {
      pixels.set(next.light);
      light.needsUpdate = true;
    },
    dispose() { light.dispose(); surface.dispose(); }
  };
}

// Use the same scene and projection for preview, editor downloads and CLI.
// Interactive frames can draw immediately while the worker prepares the light.
// A supplied scene must use the same orthographic projection and light as
// the config. As with generated scenes, the view takes ownership on dispose.
export function createHybridView(
  config: HybridConfig,
  canvas?: HTMLCanvasElement,
  built = createWallpaperScene(config, { canvas, pixelRatio: 1, preserveDrawingBuffer: true })
) {
  const { scene, camera, renderer } = built;
  let maps: ReturnType<typeof installLight> | undefined;
  return {
    canvas: renderer.domElement,
    input: () => createHybridInput(config, scene, camera),
    updateBackground(current: HybridConfig) {
      updateSceneBackground(scene, current);
      updateStudioFloor(scene, current.studioFloor);
    },
    updateSoftbox: (lighting: HybridConfig['lighting']) => updateSoftbox(scene, lighting),
    updateGradientEnvironment: (env: HybridConfig['environment']) => updateGradientEnvironment(scene, env),
    draw(width: number, height: number, frame?: HybridFrame) {
      if (frame) {
        if (maps) maps.update(frame);
        else {
          renderer.shadowMap.enabled = false;
          maps = installLight(scene, frame, config.shadows.enabled);
        }
      }
      renderer.setSize(width, height, false);
      renderWithOptionalBloom({ renderer, scene, camera, width, height, bloom: config.bloom });
    },
    dispose() {
      maps?.dispose();
      scene.userData.__wmDisposeCollisionMasking?.();
      disposeSceneBackground(scene);
      scene.userData.__wmDisposeProceduralEnvironment?.();
      scene.traverse(obj => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.geometry.dispose();
        for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) material.dispose();
        if ((mesh as THREE.InstancedMesh).isInstancedMesh) (mesh as THREE.InstancedMesh).dispose();
      });
      renderer.dispose();
    }
  };
}
