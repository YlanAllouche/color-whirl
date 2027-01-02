import { backgroundPaint, svgBackground } from '../background.js';
import type { Topography2DConfig } from '../../types.js';
import { contourRings, type Point } from './contours.js';
import { createTopographyField } from './field.js';

export { createTopographyField } from './field.js';

const round = (n: number) => Math.round(n * 100) / 100;

function smoothRing(points: Point[], step: number, margin: number) {
  // Join edge midpoints with each crossing as the quadratic control point.
  const midpoint = (a: Point, b: Point) =>
    round((a.x + b.x) * step / 2 - margin) + ' ' + round((a.y + b.y) * step / 2 - margin);
  let path = 'M' + midpoint(points[points.length - 1], points[0]);
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    path += 'Q' + round(p.x * step - margin) + ' ' + round(p.y * step - margin) + ' ' +
      midpoint(p, points[(i + 1) % points.length]);
  }
  return path + 'Z';
}

function geometry(config: Topography2DConfig, draft: boolean) {
  const { seed, topography: t } = config;
  const unit = 1080 / Math.min(config.width, config.height);
  const w = config.width * unit, h = config.height * unit;
  const heightAt = createTopographyField(seed, t);
  // Fixed world-space sampling at every output resolution. Limit the long
  // axis as well so very wide panoramas cannot inflate the grid indefinitely.
  const step = Math.max(1080 / (draft ? 84 : 240), Math.max(w, h) / (draft ? 200 : 640));
  const margin = 4 * step;
  const width = Math.ceil(w / step) + 9, height = Math.ceil(h / step) + 9;
  const values = new Float64Array(width * height).fill(-2);
  // Sample beyond the frame. The low outer ring closes boundary crossings
  // off-canvas, including a level covering the entire visible rectangle.
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      values[y * width + x] = heightAt((x * step - margin - w / 2) / 1080, (y * step - margin - h / 2) / 1080);
    }
  }
  return Array.from({ length: t.levels }, (_, i) => {
    const level = 0.5 + ((i + 0.5) / t.levels - 0.5) * t.spacing;
    const rings = contourRings(values, width, height, level);
    return rings.map(ring => smoothRing(ring, step, margin)).join('');
  });
}

// Retain only the current terrain. Recoloring, restyling and same-aspect
// resolution changes reuse contour geometry.
type Contours = { key: string; paths: string[]; shapes?: Path2D[] };
let cached: Contours | undefined;
function contours(config: Topography2DConfig, draft: boolean) {
  const { scale, roughness, island, warp, elevation, levels, spacing } = config.topography;
  const key = JSON.stringify([config.seed, config.width / config.height, scale, roughness, island, warp, elevation, levels, spacing]);
  if (cached?.key === key) return cached;
  const result: Contours = { key, paths: geometry(config, draft) };
  if (!draft) cached = result;
  return result;
}

function rgb(hex: string) {
  const n = parseInt(hex.replace(/^#/, '').replace(/^(.)(.)(.)$/, '$1$1$2$2$3$3'), 16);
  return [n >> 16 & 255, n >> 8 & 255, n & 255];
}

function mix(a: number[], b: number[], t: number) {
  return a.map((v, i) => v + (b[i] - v) * t);
}

function color(channels: number[]) {
  return '#' + channels.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
}

function styles({ topography: t, colors, backgroundColor }: Topography2DConfig) {
  const bg = rgb(backgroundColor);
  const palette = colors.length ? colors.map(rgb) : [bg];
  return Array.from({ length: t.levels }, (_, i) => {
    const u = i / (t.levels - 1) * (palette.length - 1);
    const j = Math.floor(u);
    const ink = mix(palette[j], palette[j + 1] ?? palette[j], u - j);
    const major = t.majorEvery > 0 && (i + 1) % t.majorEvery === 0;
    return {
      fill: color(mix(bg, ink, t.fill)),
      stroke: t.paletteLines ? color(ink) : color(rgb(t.lineColor)),
      width: t.lineWidth * (major ? 2.25 : 1)
    };
  });
}

export function renderTopography2DToCanvas(config: Topography2DConfig, canvas = document.createElement('canvas'), draft = false) {
  const { width, height, topography: t } = config;
  const scale = Math.min(width, height) / 1080;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = backgroundPaint(ctx, config);
  ctx.fillRect(0, 0, width, height);
  ctx.scale(scale, scale);
  const map = contours(config, draft);
  const shapes = map.shapes ??= map.paths.map(d => new Path2D(d));
  const bands = styles(config);
  if (t.fill) bands.forEach(({ fill }, i) => {
    ctx.fillStyle = fill;
    ctx.fill(shapes[i], 'evenodd');
  });
  ctx.globalAlpha = t.lineOpacity;
  ctx.lineJoin = 'round';
  if (t.lineWidth && t.lineOpacity) bands.forEach(({ stroke, width }, i) => {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke(shapes[i]);
  });
  return canvas;
}

export function generateTopography2DSVG(config: Topography2DConfig) {
  const { width, height, topography: t } = config;
  const scale = Math.min(width, height) / 1080;
  const { paths } = contours(config, false);
  const bands = styles(config);
  const defs = paths.map((d, i) => `<path id="level${i}" d="${d}"/>`).join('');
  const fills = t.fill ? bands.map(({ fill }, i) => `<use href="#level${i}" fill="${fill}"/>`).join('') : '';
  const lines = t.lineWidth && t.lineOpacity ? bands.map(({ stroke, width }, i) =>
    `<use href="#level${i}" stroke="${stroke}" stroke-width="${width}"/>`).join('') : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width / scale} ${height / scale}">
${svgBackground(width / scale, height / scale, color(rgb(config.backgroundColor)), config.backgroundGradient)}
<defs>${defs}</defs><g fill-rule="evenodd">${fills}</g>
<g fill="none" stroke-linejoin="round" stroke-opacity="${t.lineOpacity}">${lines}</g></svg>`;
}
