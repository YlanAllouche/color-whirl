import { CanvasTexture, Color, LinearFilter, SRGBColorSpace, type Scene } from 'three';
import type { WallpaperConfig } from '../types.js';
import { backgroundPaint } from './background.js';

const backgrounds = new WeakMap<Scene, { key: string; texture: CanvasTexture }>();

// Preserve the Sheets glow's screen-space center, radius and linear-light
// gain. Fade a brighter copy of the gradient over the base.
function addHalo(ctx: CanvasRenderingContext2D, config: WallpaperConfig, halo: number) {
  const { width, height } = ctx.canvas;
  const layer = document.createElement('canvas');
  layer.width = width;
  layer.height = height;
  const glow = layer.getContext('2d')!;
  const gradient = config.backgroundGradient!;
  const stops = gradient.stops.map(stop => ({
    ...stop, color: new Color(stop.color).multiplyScalar(1 + halo).getStyle()
  }));
  glow.fillStyle = backgroundPaint(glow, { backgroundColor: config.backgroundColor, backgroundGradient: { ...gradient, stops } });
  glow.fillRect(0, 0, width, height);
  const x = width / 2, y = height * 0.57;
  const mask = glow.createRadialGradient(x, y, 0, x, y, height * 0.78);
  mask.addColorStop(0, 'white');
  mask.addColorStop(1, 'transparent');
  glow.globalCompositeOperation = 'destination-in';
  glow.fillStyle = mask;
  glow.fillRect(0, 0, width, height);
  ctx.drawImage(layer, 0, 0);
}

export function disposeSceneBackground(scene: Scene) {
  const old = backgrounds.get(scene);
  if (!old) return;
  backgrounds.delete(scene);
  old.texture.dispose();
  if (scene.background === old.texture) scene.background = null;
}

// Never use the backdrop as an environment map. Keep the allocation bounded
// even for large exports and reuse it across edits that leave the paint alone.
export function updateSceneBackground(scene: Scene, config: WallpaperConfig) {
  const g = config.backgroundGradient;
  if (!g) return disposeSceneBackground(scene);
  const halo = config.type === 'sheets3d' ? config.sheets.halo : 0;
  const scale = Math.min(1, 1536 / Math.max(config.width, config.height));
  const width = Math.max(1, Math.round(config.width * scale));
  const height = Math.max(1, Math.round(config.height * scale));
  const key = JSON.stringify([width, height, halo, g]);
  const old = backgrounds.get(scene);
  if (old?.key === key) return;
  if (old && (old.texture.image.width !== width || old.texture.image.height !== height)) disposeSceneBackground(scene);
  const texture = backgrounds.get(scene)?.texture ?? new CanvasTexture(document.createElement('canvas'));
  const canvas = texture.image as HTMLCanvasElement;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = backgroundPaint(ctx, config);
  ctx.fillRect(0, 0, width, height);
  if (halo > 0) addHalo(ctx, config, halo);
  texture.colorSpace = SRGBColorSpace;
  texture.generateMipmaps = false;
  texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  scene.background = texture;
  backgrounds.set(scene, { key, texture });
}
