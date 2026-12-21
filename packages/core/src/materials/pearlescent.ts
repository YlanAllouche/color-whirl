import * as THREE from 'three';
import { normalizePearlescent } from '../config/materials.js';
import type { PearlescentSettings } from '../types.js';
import { chainOnBeforeCompile } from './utils.js';

// Keep the same uniform object across recompiles and live inspector edits.
const controls = new WeakMap<THREE.Material, THREE.Vector3>();

export function applyPearlescent(material: THREE.Material, settings?: PearlescentSettings) {
  const { shift, strength, softness } = normalizePearlescent(settings);
  const value = new THREE.Vector3(THREE.MathUtils.degToRad(shift), strength, softness);
  controls.set(material, value);
  chainOnBeforeCompile(material, shader => {
    shader.uniforms.pearlSettings = { value };
    // Tint the scattering and reflection before Three evaluates direct and
    // environment lights. Emission, shadowing and the stored albedo stay intact.
    shader.fragmentShader = 'uniform vec3 pearlSettings;\n' + shader.fragmentShader.replace(
      '#include <lights_physical_fragment>', `
      vec3 pearlView = isOrthographic ? vec3(0., 0., 1.) : normalize(vViewPosition);
      float pearlEdge = 1.0 - clamp(abs(dot(normal, pearlView)), 0.0, 1.0);
      float pearlSoft = pearlSettings.z;
      float pearlWeight = pearlSettings.y * mix(0.05, 0.84, pow(pearlEdge, mix(1.3, 0.48, pearlSoft)));
      // A single broad sweep from blush through violet to aqua. Reverse
      // the phase for warmer tones. Zero travel gives a neutral luster.
      float pearlPhase = -0.3 - pearlSettings.x * (1.0 - pow(1.0 - pearlEdge, 1.45));
      vec3 pearlWave = cos(pearlPhase + vec3(0., -2.094395, 2.094395));
      float chroma = smoothstep(0., 1.2, abs(pearlSettings.x)) * mix(1.0, 0.56, pearlSoft);
      vec3 pearlTint = vec3(0.61) + 0.59 * chroma * pearlWave;
      roughnessFactor = clamp(roughnessFactor + (pearlSoft - 0.5) * 0.46, 0.12, 1.0);
      #include <lights_physical_fragment>
      material.diffuseColor = mix(material.diffuseColor, pearlTint * (1.0 - metalnessFactor), pearlWeight);
      material.specularColor += pearlSettings.y * pearlTint * 0.13;
    `);
  }, 'pearlescent');
}

export function updatePearlescent(scene: THREE.Scene, settings: PearlescentSettings) {
  const { shift, strength, softness } = normalizePearlescent(settings);
  const radians = THREE.MathUtils.degToRad(shift);
  scene.traverse(object => {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh) return;
    for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      controls.get(material)?.set(radians, strength, softness);
    }
  });
}
