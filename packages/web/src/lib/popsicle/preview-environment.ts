import * as THREE from 'three';
import { updateGradientEnvironment, type EnvironmentStyle, type EnvironmentConfig } from '@wallpaper-maker/core';

function createProceduralEquirectDataTexture(style: EnvironmentStyle): THREE.DataTexture {
  const width = 256;
  const height = 128;
  const data = new Uint8Array(width * height * 4);

  const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

  const addSoftbox = (u: number, v: number, radius: number, strength: number) => {
    return (x: number, y: number) => {
      const dx = x - u;
      const dy = y - v;
      const d2 = dx * dx + dy * dy;
      const r2 = radius * radius;
      if (d2 >= r2) return 0;
      const t = 1 - d2 / r2;
      return strength * t * t;
    };
  };

  const spotA = addSoftbox(0.25, 0.22, 0.12, 0.9);
  const spotB = addSoftbox(0.72, 0.18, 0.16, 0.7);
  const spotC = addSoftbox(0.52, 0.55, 0.22, 0.45);

  for (let y = 0; y < height; y++) {
    const v = y / (height - 1);
    for (let x = 0; x < width; x++) {
      const u = x / (width - 1);

      let r = 0;
      let g = 0;
      let b = 0;

      if (style === 'overcast') {
        const top = 0.78;
        const bot = 0.46;
        const t = clamp01(1 - v);
        const k = bot + (top - bot) * Math.pow(t, 1.4);
        r = k;
        g = k;
        b = k;
      } else if (style === 'sunset') {
        const t = clamp01(1 - v);
        const warm = 0.55 + 0.4 * Math.pow(t, 1.2);
        r = warm;
        g = 0.35 + 0.25 * Math.pow(t, 1.1);
        b = 0.32 + 0.18 * Math.pow(1 - t, 1.7);
      } else {
        const t = clamp01(1 - v);
        const sky = 0.74 * Math.pow(t, 1.6);
        const floor = 0.06 + 0.05 * (1 - t);
        const k = floor + sky;
        r = k;
        g = k;
        b = k;
      }

      const s = spotA(u, v) + spotB(u, v) + spotC(u, v);
      r = clamp01(r + s);
      g = clamp01(g + s);
      b = clamp01(b + s);

      const i = (y * width + x) * 4;
      data[i + 0] = Math.round(r * 255);
      data[i + 1] = Math.round(g * 255);
      data[i + 2] = Math.round(b * 255);
      data[i + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.needsUpdate = true;
  return tex;
}

export class EnvironmentCache {
  private envTargets = new Map<EnvironmentStyle, THREE.WebGLRenderTarget>();

  apply(scene: THREE.Scene, renderer: THREE.WebGLRenderer, env: EnvironmentConfig) {
    if (updateGradientEnvironment(scene, env)) return;
    scene.environment = env.enabled ? this.get(renderer, env.style) : null;
    if ('environmentRotation' in scene) {
      scene.environmentRotation = new THREE.Euler(0, env.enabled ? THREE.MathUtils.degToRad(env.rotation) : 0, 0);
    }
  }

  private get(renderer: THREE.WebGLRenderer, style: EnvironmentStyle): THREE.Texture {
    const existing = this.envTargets.get(style);
    if (existing) return existing.texture;

    const tex = createProceduralEquirectDataTexture(style);
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const target = pmrem.fromEquirectangular(tex);
    pmrem.dispose();
    tex.dispose();

    this.envTargets.set(style, target);
    return target.texture;
  }

  dispose(): void {
    for (const t of this.envTargets.values()) t.dispose();
    this.envTargets.clear();
  }
}
