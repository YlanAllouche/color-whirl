import type { Packing2DConfig } from '../../types.js';
import { createRng } from '../../config/randomize/rng.js';
import { backgroundPaint, svgBackground } from '../background.js';
import { buildPackingLayout } from './layout.js';

export * from './layout.js';

let cached: { key: string; layout: ReturnType<typeof buildPackingLayout> } | undefined;

function layoutFor({ width, height, seed, packing }: Packing2DConfig) {
  const { minRadius, maxRadius, density, gap } = packing;
  const aspect = width / height;
  const key = JSON.stringify([seed, aspect, minRadius, maxRadius, density, gap]);
  if (cached?.key !== key) cached = { key, layout: buildPackingLayout(seed, aspect, packing) };
  return cached.layout;
}

type Paint = (x: number, y: number, radius: number, fill: string, halfAngle?: number) => void;

function paintDisks(config: Packing2DConfig, paint: Paint) {
  const { packing: p, seed, colors, backgroundColor } = config;
  const { disks } = layoutFor(config);
  const random = createRng(seed ^ 0x69d78);
  const palette = colors.length ? colors : [backgroundColor];
  disks.forEach(({ x, y, radius }) => {
    // Draw from a fixed stream per disk so switching motifs keeps the base ink.
    const index = Math.floor(random() * palette.length);
    const accent = (index + 1 + Math.floor(random() * (palette.length - 1))) % palette.length;
    const angle = Math.PI * (p.angleDeg / 180 + (2 * random() - 1) * p.variation);
    const base = palette[index];
    const second = palette.length > 1 ? palette[accent] : backgroundColor;
    paint(x, y, radius, base);
    if (p.motif === 'split') paint(x, y, radius, second, angle);
    if (p.motif === 'orbit') {
      // Let the small infill read as dots. Offset each inner circle by
      // a fraction of the lost radius, keeping even the last ring inside.
      const rings = Math.min(p.rings, Math.floor(radius / 10));
      for (let i = 1; i < rings; i++) {
        const inset = radius * i / rings;
        const offset = inset * p.eccentricity;
        const fill = i % 2 === 0 ? base : (i === rings - 1 ? second : backgroundColor);
        paint(x + Math.cos(angle) * offset, y + Math.sin(angle) * offset, radius - inset, fill);
      }
    }
  });
}

export function renderPacking2DToCanvas(
  config: Packing2DConfig, canvas = document.createElement('canvas'),
  size: { width: number; height: number } = config
) {
  canvas.width = size.width;
  canvas.height = size.height;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = backgroundPaint(ctx, config);
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  // Rounded preview pixels must never change which disks fit.
  const { width, height } = layoutFor(config);
  ctx.scale(canvas.width / width, canvas.height / height);
  paintDisks(config, (x, y, radius, fill, angle) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(x, y, radius, angle ?? 0, angle === undefined ? Math.PI * 2 : angle + Math.PI);
    ctx.fill();
  });
  return canvas;
}

export function generatePacking2DSVG(config: Packing2DConfig) {
  const { width, height } = layoutFor(config);
  // Accept editor colors and common CSS paint values without allowing SVG references.
  const color = (ink: string) => /^(#[0-9a-f]{3,8}|[a-z]+|(rgba?|hsla?)\([0-9.,% /+-]+\))$/i.test(ink) ? ink : '#000';
  const elements = [svgBackground(width, height, color(config.backgroundColor), config.backgroundGradient)];
  paintDisks(config, (x, y, radius, fill, angle) => {
    if (angle === undefined) {
      elements.push(`<circle cx="${x}" cy="${y}" r="${radius}" fill="${color(fill)}"/>`);
    } else {
      const dx = radius * Math.cos(angle), dy = radius * Math.sin(angle);
      elements.push(`<path d="M${x + dx} ${y + dy} A${radius} ${radius} 0 0 1 ${x - dx} ${y - dy}Z" fill="${color(fill)}"/>`);
    }
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${Number(config.width)}" height="${Number(config.height)}" viewBox="0 0 ${width} ${height}">${elements.join('')}</svg>`;
}
