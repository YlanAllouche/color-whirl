import { MathUtils, RectAreaLight, type Scene } from 'three';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { SOFTBOX_SHAPES } from '../config/softbox.js';
import type { LightingConfig } from '../types.js';

const panels = new WeakMap<Scene, [RectAreaLight, RectAreaLight]>();
let initialized = false;
const distance = 16;

// Face the scene center from a world-space orbit. Softness moves flux from
// the main panel into a wider, dimmer rectangle without adding shadow maps.
export function updateSoftbox(scene: Scene, lighting: LightingConfig) {
  const box = lighting.softbox;
  let pair = panels.get(scene);
  if (!lighting.enabled || !box?.enabled || !box.power) {
    if (pair) {
      scene.remove(...pair);
      panels.delete(scene);
    }
    return;
  }
  if (!initialized) {
    RectAreaLightUniformsLib.init();
    initialized = true;
  }
  if (!pair) {
    pair = [new RectAreaLight(), new RectAreaLight()];
    panels.set(scene, pair);
    scene.add(...pair);
  }

  const [center, spread] = pair;
  center.position.setFromSphericalCoords(distance, MathUtils.degToRad(90 - box.elevation), MathUtils.degToRad(box.azimuth));
  center.lookAt(0, 0, 0);
  center.rotateZ(MathUtils.degToRad(box.rotation));
  center.color.set(lighting.keyColor ?? '#ffffff');
  center.width = box.size;
  center.height = box.size / SOFTBOX_SHAPES[box.shape];
  spread.position.copy(center.position);
  spread.quaternion.copy(center.quaternion);
  spread.color.copy(center.color);
  spread.width = center.width * 2;
  spread.height = center.height * 2;

  // RectAreaLight.power accounts for emitting area. Scale the control so
  // one unit approximates a unit directional light at the origin for a small panel.
  const flux = box.power * Math.PI * distance * distance;
  center.power = flux * (1 - 0.9 * box.softness);
  spread.power = flux * 0.9 * box.softness;
}
