import { backgroundSampler } from './background.js';
import type { FluidInk2DConfig } from '../types.js';
import { createRng } from '../config/randomize/rng.js';

const TAU = 2 * Math.PI;
const RAMP = 4096;

export function fluidInkSize(width: number, height: number, interactive = false) {
  const budget = interactive ? 320 * 180 : 3840 * 2160;
  const ratio = Math.min(1, Math.sqrt(budget / (width * height)), 8192 / Math.max(width, height));
  return { width: Math.max(1, Math.floor(width * ratio)), height: Math.max(1, Math.floor(height * ratio)) };
}

function rgb(hex: string) {
  const n = parseInt(hex.replace(/^#/, '').replace(/^(.)(.)(.)$/, '$1$1$2$2$3$3'), 16);
  return [n >> 16 & 255, n >> 8 & 255, n & 255];
}

// Integrate a periodic ribbon of pigment so compressed folds can be averaged
// over a pixel footprint without tracing several trajectories per pixel.
function dyeRamp(config: FluidInk2DConfig) {
  const background = rgb(config.backgroundColor);
  const colors = [background, ...config.colors.map(rgb)];
  const mix = config.fluidInk.mixing;
  const ramp = new Float64Array(3 * (RAMP + 1));
  for (let i = 0; i < RAMP; i++) {
    const t = i / RAMP * colors.length;
    const index = Math.floor(t);
    const f = t - index;
    const a = colors[index];
    const b = colors[(index + 1) % colors.length];
    const vein = colors[(index + 3) % colors.length];
    const striation = Math.sin(63 * f + 2 * Math.sin(34 * f)) * Math.sin(13 * f);
    const dilution = 0.6 * mix * mix + (1 - mix) * (0.075 + 0.06 * striation);
    const edge = Math.min(1, Math.max(0, (f - 0.5) / (0.08 + 0.92 * mix) + 0.5));
    const blend = edge * edge * (3 - 2 * edge);
    const threads = (1 - mix) ** 3 * (
      Math.exp(-(((f - 0.36) / 0.037) ** 2)) +
      0.8 * Math.exp(-(((f - 0.29) / 0.012) ** 2)) +
      0.5 * Math.exp(-(((f - 0.66) / 0.02) ** 2))
    );
    for (let c = 0; c < 3; c++) {
      const dye = a[c] + (b[c] - a[c]) * (blend * 0.75 + f * 0.25);
      const pigment = dye + (vein[c] - dye) * threads;
      ramp[3 * (i + 1) + c] = ramp[3 * i + c] + pigment + (background[c] - pigment) * dilution;
    }
  }
  return ramp;
}

function createFlow(config: FluidInk2DConfig) {
  const rng = createRng(config.seed ^ 0x728ca3f5);
  const angle = rng() * TAU;
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const phase = rng() * TAU;
  const { swirl, flowSteps } = config.fluidInk;
  const vortices = Array.from({ length: Math.min(32, flowSteps) }, () => ({
    x: (rng() - 0.5) * 1.9,
    y: (rng() - 0.5) * 1.2,
    falloff: 1 / (0.12 + rng() * 0.34) ** 2,
    spin: (rng() < 0.5 ? -1 : 1) * swirl * (1.3 + 2.2 * rng())
  }));

  return (x: number, y: number) => {
    // Backtrace through the stirring sequence. Each step rotates a dye
    // parcel by a radius-dependent angle, preserving area and radius.
    for (let i = vortices.length - 1; i >= 0; i--) {
      const v = vortices[i];
      const dx = x - v.x, dy = y - v.y;
      const r2 = (dx * dx + dy * dy) * v.falloff;
      const tangent = v.spin / (1 + r2 * r2);
      const s = 2 * tangent / (1 + tangent * tangent);
      x -= s * (dy + tangent * dx);
      y += s * (dx - tangent * dy);
    }
    const u = x * cos + y * sin, v = y * cos - x * sin;
    return u * 1.35 + 0.29 * Math.sin(6 * v + phase + 2 * u) +
      0.09 * Math.sin(11 * u - 8 * v) + 0.024 * Math.sin(23 * v + 14 * u + phase) +
      0.009 * Math.sin(45 * u - 28 * v + 2 * Math.sin(30 * v + phase));
  };
}

export function fluidInkPixels(config: FluidInk2DConfig, interactive = false) {
  const { width, height } = fluidInkSize(config.width, config.height, interactive);
  const sample = createFlow(config);
  // The dye ramp is affine in the background. Integrate its response once
  // against black and white, then mix at each pixel after filtering.
  const gradient = config.backgroundGradient && backgroundSampler(config.backgroundGradient, width, height);
  const ramp = dyeRamp(gradient ? { ...config, backgroundColor: '#000000' } : config);
  const white = gradient && dyeRamp({ ...config, backgroundColor: '#ffffff' });
  const pixels = new Uint8ClampedArray(width * height * 4);
  const row = new Float64Array(width);
  // Keep the exact recipe aspect even when the sample grid is rounded.
  const unit = 1 / (Math.min(config.width, config.height) * config.fluidInk.scale);
  const stepX = config.width * unit / width;
  const stepY = config.height * unit / height;
  let p = 0;
  for (let j = 0; j < height; j++) {
    const y = (j + 0.5 - height / 2) * stepY;
    let left = 0;
    for (let i = 0; i < width; i++) {
      const t = sample((i + 0.5 - width / 2) * stepX, y) * RAMP;
      const span = Math.max(i ? Math.abs(t - left) : 0, j ? Math.abs(t - row[i]) : 0);
      left = row[i] = t;
      const count = Math.min(RAMP, Math.max(1, Math.round(span)));
      const start = Math.floor(t - count / 2) & (RAMP - 1);
      const end = start + count;
      const bg = gradient?.(i + 0.5, j + 0.5);
      for (let c = 0; c < 3; c++) {
        const sum = end <= RAMP ? ramp[3 * end + c] : ramp[3 * RAMP + c] + ramp[3 * (end - RAMP) + c];
        let ink = (sum - ramp[3 * start + c]) / count;
        if (white && bg) {
          const high = end <= RAMP ? white[3 * end + c] : white[3 * RAMP + c] + white[3 * (end - RAMP) + c];
          ink += ((high - white[3 * start + c]) / count - ink) * bg[c] / 255;
        }
        pixels[p++] = ink;
      }
      pixels[p++] = 255;
    }
  }
  return { width, height, pixels };
}

export function renderFluidInk2DToCanvas(config: FluidInk2DConfig, canvas = document.createElement('canvas')) {
  const { width, height, pixels } = fluidInkPixels(config);
  const source = width === config.width && height === config.height ? canvas : document.createElement('canvas');
  source.width = width;
  source.height = height;
  source.getContext('2d')!.putImageData(new ImageData(pixels, width, height), 0, 0);
  if (source !== canvas) {
    canvas.width = config.width;
    canvas.height = config.height;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  }
  return canvas;
}
