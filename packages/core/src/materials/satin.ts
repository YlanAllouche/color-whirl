import * as THREE from 'three';
import { normalizeSatin } from '../config/materials.js';
import type { SatinSettings } from '../types.js';
import { chainOnBeforeCompile } from './utils.js';

export function createSatin(base: THREE.MeshPhysicalMaterialParameters, envIntensity: number, settings?: SatinSettings) {
  const { strength, direction } = normalizeSatin(settings);
  const material = new THREE.MeshPhysicalMaterial({
    ...base,
    roughness: 0.36,
    anisotropy: strength,
    anisotropyRotation: THREE.MathUtils.degToRad(direction),
    ior: 1.85,
    sheen: 0.4,
    sheenColor: new THREE.Color(0xffffff),
    sheenRoughness: 0.55,
    envMapIntensity: envIntensity
  });
  material.userData.satin = true;
  alignSatin(material);
  return material;
}

// Three's derivative frame retains UV stretch for normal maps. On a long
// fold that can collapse one axis of the specular lobe. Follow constant-V
// curves and rebuild a unit frame before Three rotates the anisotropy.
export function alignSatin(material: THREE.Material) {
  chainOnBeforeCompile(material, shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_physical_fragment>', `
      #ifdef USE_ANISOTROPY
        vec3 along = cross(tbn[1], normal);
        if (dot(along, along) < 1e-10) along = tbn[0];
        if (dot(along, along) < 1e-10) {
          along = cross(abs(normal.z) < 0.99 ? vec3(0.,0.,1.) : vec3(0.,1.,0.), normal);
        }
        tbn[0] = normalize(along);
        tbn[1] = normalize(cross(normal, tbn[0]));
      #endif
      #include <lights_physical_fragment>
    `);
  }, 'satin');
}

// Both controls are uniforms. Keep the mesh and its lighting while dragging.
export function updateSatin(scene: THREE.Scene, settings: SatinSettings) {
  const { strength, direction } = normalizeSatin(settings);
  const rotation = THREE.MathUtils.degToRad(direction);
  scene.traverse(object => {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh) return;
    for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      if (!material.userData.satin || !(material instanceof THREE.MeshPhysicalMaterial)) continue;
      material.anisotropy = strength;
      material.anisotropyRotation = rotation;
    }
  });
}
