import type { Weave2DConfig } from '../../types.js';
import { backgroundPaint, svgBackground } from '../background.js';
import { weaveLayout, type Rectangle } from './loom.js';

type Stop = [position: number, color: string, opacity: number];

function hex(color: string) {
  return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(color) ? color : '#000000';
}

function ribbon(ink: string, depth: number, trim: number): Stop[] {
  const n = parseInt(hex(ink).slice(1).replace(/^(.)(.)(.)$/, '$1$1$2$2$3$3'), 16);
  function tone(position: number, light: number, edge = 0): Stop {
    const delta = depth * light + trim * edge;
    const channels = [n >> 16, (n >> 8) & 255, n & 255].map(v =>
      Math.round(v + (delta > 0 ? 255 - v : v) * delta));
    return [position, 'rgb(' + channels.join(',') + ')', 1];
  }
  return [
    tone(0, -0.48), tone(0.018, 0.26), tone(0.04, 0.02),
    tone(0.072, 0.04), tone(0.078, 0.04, -0.42), tone(0.085, 0.04, 0.68),
    tone(0.108, 0.05, 0.68), tone(0.115, 0.05),
    tone(0.33, 0.24), tone(0.5, 0.03), tone(0.78, -0.11),
    tone(0.885, -0.18), tone(0.892, -0.18, 0.68), tone(0.915, -0.18, 0.68),
    tone(0.922, -0.18, -0.42), tone(0.928, -0.18),
    tone(0.97, -0.28), tone(0.985, 0.04), tone(1, -0.56)
  ];
}

function shading(span: number, width: number, depth: number): Stop[] {
  const gap = (1 - width) / 2;
  const edge = gap / (span + 2 * gap);
  const crest = 1 - 2 * edge;
  const stops: Stop[] = [];
  function shade(t: number, amount: number) {
    stops.push([t, '#000', depth * amount]);
  }
  shade(0, 0.86);
  shade(edge * 0.55, 0.58);
  shade(edge, 0.27);
  if (span) {
    shade(edge + crest * 0.16, 0.045);
    shade(edge + crest * 0.3, 0);
    shade(edge + crest * 0.64, 0);
    shade(edge + crest * 0.85, 0.09);
    shade(1 - edge, 0.27);
  }
  shade(1 - edge * 0.65, 0.42);
  shade(1, 0.67);
  return stops;
}

function paints(config: Weave2DConfig, rectangles: Rectangle[]) {
  const { width, depth, trim } = config.weave;
  const palette = config.colors.length ? config.colors : [config.backgroundColor];
  const stops = new Map<string, Stop[]>();
  for (const rect of rectangles) {
    const id = paintId(rect);
    if (stops.has(id)) continue;
    stops.set(id, 'ink' in rect ? ribbon(palette[rect.ink], depth, trim) : shading(rect.span, width, depth));
  }
  return stops;
}

const paintId = (rect: Rectangle) => 'ink' in rect ? 'r' + rect.ink : 's' + rect.span;
const alongX = (rect: Rectangle) => rect.vertical === ('ink' in rect);

export function renderWeave2DToCanvas(
  config: Weave2DConfig, canvas = document.createElement('canvas'),
  size: { width: number; height: number } = config
) {
  const { w, h, angle, dx, dy, rectangles } = weaveLayout(config);
  canvas.width = size.width;
  canvas.height = size.height;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = backgroundPaint(ctx, config);
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.scale(canvas.width / w, canvas.height / h);
  ctx.translate(w / 2, h / 2);
  ctx.rotate(angle);
  ctx.translate(dx, dy);
  const stops = paints(config, rectangles);
  const gradients = new Map<string, CanvasGradient>();
  for (const rect of rectangles) {
    const { x, y, w, h } = rect;
    const horizontal = alongX(rect);
    const index = paintId(rect);
    const key = index + (horizontal ? 'x' + x + '/' + w : 'y' + y + '/' + h);
    let gradient = gradients.get(key);
    if (!gradient) {
      gradient = ctx.createLinearGradient(x, y, horizontal ? x + w : x, horizontal ? y : y + h);
      for (const [at, color, alpha] of stops.get(index)!) {
        gradient.addColorStop(at, alpha === 1 ? color : 'rgba(0,0,0,' + alpha + ')');
      }
      gradients.set(key, gradient);
    }
    ctx.fillStyle = gradient;
    ctx.fillRect(x, y, w, h);
  }
  return canvas;
}

export function generateWeave2DSVG(config: Weave2DConfig) {
  const { w, h, dx, dy, rectangles } = weaveLayout(config);
  const defs = Array.from(paints(config, rectangles), ([index, list]) => {
    const stops = list.map(([at, color, alpha]) =>
      `<stop offset="${at}" stop-color="${color}" stop-opacity="${alpha}"/>`).join('');
    return `<linearGradient id="x${index}">${stops}</linearGradient><linearGradient id="y${index}" x2="0" y2="1">${stops}</linearGradient>`;
  }).join('');
  const body = rectangles.map(rect => {
    const { x, y, w, h } = rect;
    const id = (alongX(rect) ? 'x' : 'y') + paintId(rect);
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${id})"/>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${config.width}" height="${config.height}" viewBox="0 0 ${w} ${h}">
<defs>${defs}</defs>${svgBackground(w, h, hex(config.backgroundColor), config.backgroundGradient)}
<g transform="translate(${w / 2} ${h / 2}) rotate(${Number(config.weave.angleDeg)}) translate(${dx} ${dy})">${body}</g></svg>`;
}
