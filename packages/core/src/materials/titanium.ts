import * as THREE from 'three';
import { normalizeTitanium } from '../config/materials.js';
import type { TitaniumSettings } from '../types.js';
import { chainOnBeforeCompile } from './utils.js';

const controls = new WeakMap<THREE.Material, THREE.Vector4>();

function setBrush(value: THREE.Vector4, settings?: TitaniumSettings) {
  const { angle, grain, detail } = normalizeTitanium(settings);
  // Brushing is an axis. The two ends of the dial must agree exactly.
  const radians = THREE.MathUtils.degToRad(angle % 180);
  return value.set(Math.cos(radians), -Math.sin(radians), grain, 36 * 2 ** (3.2 * detail));
}

const shared = `
  uniform vec4 tiBrush;
  varying vec3 tiPosition;
  varying vec3 tiWeights;
  varying vec3 tiAcross;
`;

// Project into local planes, including on geometry without a UV chart. Rotate
// the wider specular axis across the grooves with each stick or instance.
const frame = `
  vec3 tiN = normal * normal;
  tiWeights = tiN * tiN;
  tiWeights /= max(dot(tiWeights, vec3(1.0)), 1e-6);
  vec3 axis = vec3(tiBrush.xy, 0.0);
  vec3 across = axis * tiWeights.z + axis.xzy * tiWeights.y + axis.zyx * tiWeights.x;
  #ifdef USE_INSTANCING
    mat3 basis = mat3(instanceMatrix);
    across = basis * (across / max(vec3(dot(basis[0], basis[0]), dot(basis[1], basis[1]),
      dot(basis[2], basis[2])), vec3(1e-8)));
  #endif
  tiAcross = normalMatrix * across;
  tiPosition = position;
`;

const grooves = `
  uniform uint tiSeed;

  // Interpolate individual passes along their length. Filter across the
  // scratches so the narrowest marks disappear first as the view recedes.
  float tiPass(vec2 p) {
    float footprint = max(length(dFdx(p)), length(dFdy(p)));
    uvec2 cell = uvec2(ivec2(floor(p)));
    uvec4 h = tiSeed + cell.x + cell.y * 65537u + uvec4(0u, 1u, 65537u, 65538u);
    h = (h ^ (h >> 16u)) * 0x7feb352du;
    h = (h ^ (h >> 15u)) * 0x846ca68bu;
    vec4 samples = vec4(h >> 8u) / 16777216.0 - 0.5;
    vec2 f = smoothstep(vec2(0.), vec2(1.), fract(p));
    vec2 row = mix(samples.xy, samples.zw, f.y);
    return mix(row.x, row.y, f.x) * (1.0 - smoothstep(0.5, 1.8, footprint));
  }

  float tiGrain(vec2 plane) {
    vec2 p = vec2(dot(plane, tiBrush.xy), dot(plane, vec2(-tiBrush.y, tiBrush.x)));
    p.x *= tiBrush.w;
    return tiPass(p * vec2(0.28, 0.65)) * 0.32 + tiPass(p * vec2(1., 2.2))
      + tiPass(p * vec2(2.7, 4.)) * 0.72;
  }
`;

const brush = `
  vec3 strokes = vec3(tiGrain(tiPosition.zy), tiGrain(tiPosition.xz), tiGrain(tiPosition.xy));
  float score = dot(strokes, tiWeights) * tiBrush.z;
  vec3 transverse = tiAcross - normal * dot(tiAcross, normal);
  // At a pole the projected direction collapses. Ease into an isotropic
  // reflection before the tangent flips, even on scaled instances.
  float alignment = smoothstep(0.0, 0.36, length(transverse) / max(length(tiAcross), 1e-6));
  score *= alignment;
  if (dot(transverse, transverse) < 1e-8) {
    transverse = cross(normal, abs(normal.y) < 0.9 ? vec3(0,1,0) : vec3(1,0,0));
  }
  transverse = normalize(transverse);
  normal = normalize(normal + transverse * (0.135 * score));
  #ifdef USE_ANISOTROPY
    tbn[1] = normalize(cross(normal, transverse));
    tbn[0] = cross(tbn[1], normal);
  #endif
  roughnessFactor = clamp(roughnessFactor + 0.22 * score, 0.18, 0.82);
  // A cool, reflective substrate under the palette tint.
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.48, 0.52, 0.57), 0.22) * (1.0 + 0.46 * score);
  #include <lights_physical_fragment>
  #ifdef USE_ANISOTROPY
    material.anisotropy *= alignment;
    material.alphaT = mix(pow2(material.roughness), 1.0, pow2(material.anisotropy));
  #endif
`;

export function applyTitanium(material: THREE.MeshPhysicalMaterial, seed: number, settings?: TitaniumSettings) {
  const value = setBrush(new THREE.Vector4(), settings);
  controls.set(material, value);
  material.anisotropy = 0.86 * value.z;
  chainOnBeforeCompile(material, shader => {
    shader.uniforms.tiBrush = { value };
    shader.uniforms.tiSeed = { value: seed >>> 0 };
    shader.vertexShader = shared + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + frame);
    shader.fragmentShader = shared + grooves + shader.fragmentShader.replace(
      '#include <lights_physical_fragment>', brush
    );
  }, 'titanium');
}

export function updateTitanium(scene: THREE.Scene, settings: TitaniumSettings) {
  scene.traverse(object => {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh) return;
    for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      const value = controls.get(material);
      if (value && material instanceof THREE.MeshPhysicalMaterial) material.anisotropy = 0.86 * setBrush(value, settings).z;
    }
  });
}
