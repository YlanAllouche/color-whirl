import { updateSoftbox } from './softbox.js';
import { AmbientLight, DirectionalLight, type Scene } from 'three';
import type { LightingConfig, ShadowConfig } from '../types.js';
import { studioSettings } from '../config/studio.js';

type Rig = 'standard' | 'sheets' | 'popsicle-web' | 'papercut';

export function updateStudioLights(
  lighting: LightingConfig, key: DirectionalLight, fill: DirectionalLight, rim: DirectionalLight, rig: Rig
) {
  const { keyColor, fillColor, rimColor, rimStrength } = studioSettings(lighting);
  const { x, y, z } = lighting.position;
  const intensity = Number(lighting.intensity) || 0;
  key.color.set(keyColor);
  key.intensity = intensity;
  key.position.set(x, y, z);
  fill.color.set(fillColor);
  fill.intensity = intensity * (rig === 'sheets' ? 0.26 : 0.3);
  fill.position.set(-x, -y, z * (rig === 'sheets' ? 0.4 : 0.5));

  // Popsicle's original web rig includes a white front accent. Restore
  // that exact light when the studio backlight is off.
  const legacy = rig === 'popsicle-web' && !rimStrength;
  rim.visible = legacy || rimStrength > 0;
  rim.color.set(legacy ? '#ffffff' : rimColor);
  rim.intensity = intensity * (legacy ? 0.25 : rimStrength);
  if (legacy) rim.position.set(x * 0.2, -y, z * 1.2);
  else rim.position.set(-x, Math.abs(y) * 0.65, -Math.max(1, z * 0.6));
}

export function addStudioLights(scene: Scene, lighting: LightingConfig, rig: Rig = 'standard') {
  const key = new DirectionalLight(), fill = new DirectionalLight(), rim = new DirectionalLight();
  updateStudioLights(lighting, key, fill, rim, rig);
  scene.add(key);
  // Paper Cut's original rig has no fill. White is its neutral setting.
  if (rig !== 'papercut' || fill.color.getHex() !== 0xffffff) scene.add(fill);
  if (rim.visible) scene.add(rim);
  updateSoftbox(scene, lighting);
  return key;
}

export function addSceneLighting(scene: Scene, lighting: LightingConfig, shadows: ShadowConfig, rig: Rig = 'standard') {
  scene.add(new AmbientLight(0xffffff, lighting.enabled ? Number(lighting.ambientIntensity) || 0 : 1));
  if (!lighting.enabled) return;
  const key = addStudioLights(scene, lighting, rig);
  if (shadows?.enabled) {
    key.castShadow = true;
    const map = Math.max(256, Math.min(8192, Math.round(Number(shadows.mapSize) || 2048)));
    key.shadow.mapSize.set(map, map);
    key.shadow.bias = Number(shadows.bias) || 0;
    key.shadow.normalBias = Number(shadows.normalBias) || 0;
  }
}
