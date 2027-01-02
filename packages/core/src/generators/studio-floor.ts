import {
  DataTexture, LinearFilter, LinearMipmapLinearFilter, Mesh, PlaneGeometry, RGFormat, ShaderMaterial, type Scene
} from 'three';
import type { StudioFloor } from '../config/studio-floor.js';
import { floorFootprint, MASK_SIZE, paintFloorMask } from './floor-mask.js';

function createFloor(subject: Mesh) {
  const footprint = floorFootprint(subject);
  if (!footprint) return;
  const { span, center, base, depth } = footprint;
  const pixels = new Uint8Array(MASK_SIZE * MASK_SIZE * 2);
  const map = new DataTexture(pixels, MASK_SIZE, MASK_SIZE, RGFormat);
  map.generateMipmaps = true;
  map.magFilter = LinearFilter;
  map.minFilter = LinearMipmapLinearFilter;
  const uniforms = { mask: { value: map }, gap: { value: 0 }, strength: { value: 0 } };
  // The transparent catcher always sits behind the subject. Keep its depth
  // inside even a tight auto-fit frustum without changing the camera planes.
  const material = new ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    vertexShader: `
      varying vec2 vUv;
      varying float fade;
      void main() {
        vUv = uv;
        fade = smoothstep(0., 0.15, viewMatrix[1].z);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        gl_Position.z = gl_Position.w * 0.99999;
      }`,
    fragmentShader: `
      uniform sampler2D mask;
      uniform float gap, strength;
      varying vec2 vUv;
      varying float fade;
      void main() {
        vec2 weights = vec2(0.62, 0.38) * exp(-gap * vec2(22., 4.));
        float shadow = dot(texture2D(mask, vUv).rg, weights);
        gl_FragColor = vec4(0., 0., 0., fade * strength * shadow);
      }`
  });
  material.addEventListener('dispose', () => map.dispose());
  const plane = new Mesh(new PlaneGeometry(2 * span, 2 * span), material);
  plane.rotation.x = -Math.PI / 2;
  plane.renderOrder = -1;
  plane.position.copy(center);
  let softness = -1;
  return {
    plane,
    update(settings: StudioFloor) {
      if (softness !== settings.softness) {
        softness = settings.softness;
        paintFloorMask(depth, softness, pixels);
        map.needsUpdate = true;
      }
      plane.position.y = base + settings.height * span;
      uniforms.gap.value = -settings.height;
      uniforms.strength.value = settings.strength;
    }
  };
}

const rigs = new WeakMap<Scene, { subject: Mesh; floor?: ReturnType<typeof createFloor> }>();

export function registerFloorSubject(scene: Scene, subject: Mesh, settings?: StudioFloor) {
  rigs.set(scene, { subject });
  updateStudioFloor(scene, settings);
}

export function studioFloorSubject(scene: Scene) {
  return rigs.get(scene)?.subject;
}

export function updateStudioFloor(scene: Scene, settings?: StudioFloor) {
  const rig = rigs.get(scene);
  if (!rig) return;
  if (!settings?.enabled || !settings.strength) {
    if (rig.floor) {
      const { plane } = rig.floor;
      scene.remove(plane);
      plane.geometry.dispose();
      plane.material.dispose();
      rig.floor = undefined;
    }
    return;
  }
  if (!rig.floor) {
    rig.floor = createFloor(rig.subject);
    if (rig.floor) scene.add(rig.floor.plane);
  }
  rig.floor?.update(settings);
}
