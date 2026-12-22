import * as THREE from 'three';
import { normalizeVellum } from '../config/materials.js';
import type { VellumSettings } from '../types.js';
import { chainOnBeforeCompile } from './utils.js';

const controls = new WeakMap<THREE.Material, THREE.Vector2>();

// Continuous fields through the volume keep the grain aligned across UV cuts,
// extruded walls and instanced geometry. Fade frequencies below a pixel.
const paper = `
  uniform vec2 vellumSettings;
  uniform uint vellumSeed;

  vec4 pulpHash(uvec4 p) {
    p = (p ^ (p >> 16u)) * 0x7feb352du;
    p = (p ^ (p >> 15u)) * 0x846ca68bu;
    return vec4(p >> 8u) / 16777216.0 - 0.5;
  }

  float pulp(vec3 p) {
    float pixel = max(length(dFdx(p)), length(dFdy(p)));
    vec3 f = fract(p);
    f *= f * (3.0 - 2.0 * f);
    uvec3 cell = uvec3(ivec3(floor(p)));
    uvec4 corners = vellumSeed + cell.x + 65537u * cell.y + 1664525u * cell.z + uvec4(0u, 1u, 65537u, 65538u);
    vec4 xy = mix(pulpHash(corners), pulpHash(corners + 1664525u), f.z);
    vec2 x = mix(xy.xy, xy.zw, f.y);
    return mix(x.x, x.y, f.x) * (1.0 - smoothstep(0.65, 2.0, pixel));
  }
`;

const scatter = `
{
  float diffusion = vellumSettings.x;
  vec3 paperPos = cameraPosition - vViewPosition * mat3(viewMatrix);
  float grain = pulp(paperPos * 74.0) + 0.28 * pulp(paperPos * 10.0);
  // Two crossing families of short fibers, with a little local curl.
  vec3 strand = paperPos + 0.005 * grain;
  strand.xy = mat2(0.8, 0.6, -0.6, 0.8) * strand.xy;
  grain += 0.68 * pulp(strand * vec3(9., 112., 72.));
  grain += 0.55 * pulp(strand * vec3(95., 11., 70.));

  // Approximate a thin scattering sheet without alpha sorting. Integrate
  // light from the reverse hemisphere, preserving the front shadow pass.
  vec3 through = vec3(0.);
  #if NUM_DIR_LIGHTS > 0
    for (int i = 0; i < NUM_DIR_LIGHTS; i++) {
      float facing = dot(normal, directionalLights[i].direction);
      float wrap = 0.32 * (1.0 - abs(facing));
      through += directionalLights[i].color * RECIPROCAL_PI * (max(-facing, 0.0) + wrap);
    }
  #endif
  #if NUM_RECT_AREA_LIGHTS > 0
    ReflectedLight back = ReflectedLight(vec3(0.), vec3(0.), vec3(0.), vec3(0.));
    for (int i = 0; i < NUM_RECT_AREA_LIGHTS; i++) {
      RE_Direct_RectArea(rectAreaLights[i], geometryPosition, -normal, -geometryViewDir,
        -normal, material, back);
    }
  #endif

  vec3 tint = sqrt(max(material.diffuseColor, vec3(0.)));
  vec3 scattered = through * tint;
  #if NUM_RECT_AREA_LIGHTS > 0
    scattered += back.directDiffuse;
  #endif
  // More stock lies along a grazing ray. Let less light through the
  // edge so overlapping silhouettes stay distinct under a rear panel.
  float facingView = abs(dot(normal, geometryViewDir));
  float attenuation = mix(0.32, 0.78, smoothstep(0.0, 0.85, facingView));
  totalDiffuse = mix(totalDiffuse, totalDiffuse * 0.88 + scattered * attenuation, diffusion);
  totalDiffuse *= 1.0 + grain * vellumSettings.y * 0.54;
}
`;

export function applyVellum(material: THREE.Material, seed: number, settings?: VellumSettings) {
  const { diffusion, fibers } = normalizeVellum(settings);
  const value = new THREE.Vector2(diffusion, fibers);
  controls.set(material, value);
  chainOnBeforeCompile(material, shader => {
    shader.uniforms.vellumSettings = { value };
    shader.uniforms.vellumSeed = { value: seed >>> 0 };
    shader.fragmentShader = paper + shader.fragmentShader
      .replace('#include <lights_physical_fragment>', `
        #include <lights_physical_fragment>
        // Light scattering in unpigmented fibers softens the base color.
        material.diffuseColor = mix(material.diffuseColor, sqrt(max(material.diffuseColor, vec3(0.))), 0.32 * vellumSettings.x);
      `)
      .replace('#include <transmission_fragment>', scatter + '\n#include <transmission_fragment>');
  }, 'vellum');
}

export function updateVellum(scene: THREE.Scene, settings: VellumSettings) {
  const { diffusion, fibers } = normalizeVellum(settings);
  scene.traverse(object => {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh) return;
    for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      controls.get(material)?.set(diffusion, fibers);
    }
  });
}
