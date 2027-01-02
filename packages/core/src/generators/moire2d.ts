import { backgroundSampler } from './background.js';
import type { Moire2DConfig, MoireGrid } from '../types.js';
import { createRng } from '../config/randomize/rng.js';

const TAU = 2 * Math.PI;

// A phase in cycles and its local spatial frequency in cycles per pixel.
type Wave = { phase: number; dx: number; dy: number };

function grating(grid: MoireGrid, bend: number, stepX: number, stepY: number, perpendicular = false) {
  const radians = grid.angleDeg * TAU / 360 + (perpendicular ? Math.PI / 2 : 0);
  const c = Math.cos(radians), s = Math.sin(radians);
  const frequency = 1 / grid.pitch;
  return (x: number, y: number, wave: Wave) => {
    let u = x * c + y * s;
    const v = y * c - x * s;
    let du = 1, dv = 0;
    if (grid.pattern === 'waves') {
      const t = v * TAU / 820 + bend;
      u += 126 * Math.sin(t) + 22 * Math.sin(2 * t + bend);
      dv = (126 * Math.cos(t) + 44 * Math.cos(2 * t + bend)) * TAU / 820;
    } else if (grid.pattern === 'rings') {
      // Rotate an off-center origin so angle also places the center of a ring grid.
      u -= 300;
      const radius = Math.sqrt(u * u + v * v);
      du = radius ? u / radius : 1;
      dv = radius ? v / radius : 0;
      u = radius;
    }
    wave.phase = u * frequency + grid.phase;
    wave.dx = (du * c - dv * s) * frequency * stepX;
    wave.dy = (du * s + dv * c) * frequency * stepY;
  };
}

// Fade steep frequencies smoothly before Nyquist. Filter the difference
// independently: two invisible fine grids can still make a visible slow beat.
function harmonic(phase: number, dx: number, dy: number) {
  const power = dx * dx + dy * dy;
  if (power >= 0.25) return 0;
  const t = Math.max(0, (power - 0.04) / 0.21);
  return Math.cos(TAU * phase) * (1 - t * t * (3 - 2 * t));
}

function interference(a: Wave, b: Wave, detail: number) {
  const phase = a.phase - b.phase, dx = a.dx - b.dx, dy = a.dy - b.dy;
  const beat = harmonic(phase, dx, dy);
  const edge = harmonic(2 * phase, 2 * dx, 2 * dy);
  const threads = harmonic(a.phase, a.dx, a.dy) + harmonic(b.phase, b.dx, b.dy);
  const sum = harmonic(a.phase + b.phase, a.dx + b.dx, a.dy + b.dy);
  // Squared cosine envelope blended with the two original gratings.
  // Keep this sum linear after filtering to avoid generating new high frequencies.
  const envelope = 0.375 + 0.5 * beat + 0.125 * edge;
  const weave = 0.375 + 0.25 * threads + 0.125 * sum;
  return envelope + (weave - envelope) * detail * 0.68;
}

function rgb(hex: string) {
  const n = parseInt(hex.replace(/^#/, '').replace(/^(.)(.)(.)$/, '$1$1$2$2$3$3'), 16);
  return [n >> 16 & 255, n >> 8 & 255, n & 255];
}

function sampler(config: Moire2DConfig, width: number, height: number) {
  const { a, b, detail } = config.moire;
  const rng = createRng(config.seed ^ 0xb1683d79);
  const bend = rng() * TAU;
  const originX = (rng() - 0.5) * 240, originY = (rng() - 0.5) * 180;
  const unit = 1080 / Math.min(config.width, config.height);
  const stepX = config.width * unit / width, stepY = config.height * unit / height;
  const first = grating(a, bend, stepX, stepY), second = grating(b, bend, stepX, stepY);
  const crossA = a.pattern === 'mesh' ? grating(a, bend, stepX, stepY, true) : null;
  const crossB = b.pattern === 'mesh' ? grating(b, bend, stepX, stepY, true) : null;
  const left = { phase: 0, dx: 0, dy: 0 }, right = { ...left };
  const solid = rgb(config.backgroundColor);
  const gradient = config.backgroundGradient && backgroundSampler(config.backgroundGradient, width, height);
  const colors = config.colors.length ? config.colors.map(rgb) : [solid];

  function sample(x: number, y: number) {
    first(x, y, left);
    second(x, y, right);
    const main = interference(left, right, detail);
    if (!crossA && !crossB) return main;
    crossA?.(x, y, left);
    crossB?.(x, y, right);
    return (main + interference(left, right, detail)) / 2;
  }

  return (pixels: Uint8ClampedArray, start: number, rows: number) => {
    let p = 0;
    for (let j = start; j < start + rows; j++) {
      const y = (j + 0.5 - height / 2) * stepY + originY;
      for (let i = 0; i < width; i++) {
        const x = (i + 0.5 - width / 2) * stepX + originX;
        const value = sample(x, y);
        const bg = gradient ? gradient(i + 0.5, j + 0.5) : solid;
        const t = Math.min(1, Math.max(0, 0.5 + x / 2300 + y / 2000)) * (colors.length - 1);
        const stop = Math.floor(t);
        const from = colors[stop], to = colors[stop + 1] ?? from;
        for (let c = 0; c < 3; c++) {
          const ink = from[c] + (to[c] - from[c]) * (t - stop);
          pixels[p++] = bg[c] + (ink - bg[c]) * value;
        }
        pixels[p++] = 255;
      }
    }
  };
}

export function moirePixels(config: Moire2DConfig, width = config.width, height = config.height) {
  const pixels = new Uint8ClampedArray(width * height * 4);
  sampler(config, width, height)(pixels, 0, height);
  return { width, height, pixels };
}

export function renderMoire2DToCanvas(config: Moire2DConfig, canvas = document.createElement('canvas')) {
  const { width, height } = config;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const fill = sampler(config, width, height);
  // Reuse a strip so a large native-resolution export needs no second full-size buffer.
  const strip = ctx.createImageData(width, Math.min(128, height));
  for (let y = 0; y < height; y += strip.height) {
    const rows = Math.min(strip.height, height - y);
    fill(strip.data, y, rows);
    ctx.putImageData(strip, 0, y, 0, 0, width, rows);
  }
  return canvas;
}
