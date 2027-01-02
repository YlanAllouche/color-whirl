import { normalizeBackgroundGradient, type BackgroundGradient } from '../config/background.js';
import type { BaseWallpaperConfig } from '../types.js';

type Background = Pick<BaseWallpaperConfig, 'backgroundColor' | 'backgroundGradient'>;

// Project the whole rectangle onto the gradient axis. Zero points right,
// positive angles turn clockwise. Radial distances use the shorter side.
export function backgroundGeometry(g: BackgroundGradient, w: number, h: number) {
  if (g.type === 'radial') {
    return { type: g.type, x: w * g.centerX, y: h * g.centerY, radius: Math.min(w, h) * g.size };
  }
  const angle = g.angle * Math.PI / 180;
  const dx = Math.cos(angle), dy = Math.sin(angle);
  const length = w * Math.abs(dx) + h * Math.abs(dy);
  return { type: g.type, x: (w - length * dx) / 2, y: (h - length * dy) / 2, dx, dy, length };
}

export function backgroundPaint(ctx: CanvasRenderingContext2D, config: Background) {
  const g = config.backgroundGradient;
  if (!g) return config.backgroundColor;
  const p = backgroundGeometry(g, ctx.canvas.width, ctx.canvas.height);
  const paint = p.type === 'linear'
    ? ctx.createLinearGradient(p.x, p.y, p.x + p.dx * p.length, p.y + p.dy * p.length)
    : ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.radius);
  for (const stop of g.stops) paint.addColorStop(stop.position, stop.color);
  return paint;
}

export function svgBackground(w: number, h: number, color: string, gradient?: BackgroundGradient) {
  // Direct SVG exports can bypass recipe import. Only interpolate validated stops.
  const g = normalizeBackgroundGradient(gradient);
  if (!g) return `<rect width="100%" height="100%" fill="${color}"/>`;
  const p = backgroundGeometry(g, w, h);
  const tag = p.type + 'Gradient';
  const coordinates = p.type === 'linear'
    ? `x1="${p.x}" y1="${p.y}" x2="${p.x + p.dx * p.length}" y2="${p.y + p.dy * p.length}"`
    : `cx="${p.x}" cy="${p.y}" r="${p.radius}"`;
  const stops = g.stops.map(s => `<stop offset="${s.position}" stop-color="${s.color}"/>`).join('');
  return `<defs><${tag} id="cw-background" gradientUnits="userSpaceOnUse" ${coordinates}>${stops}</${tag}></defs>
  <rect width="100%" height="100%" fill="url(#cw-background)"/>`;
}

// Allocation-free per pixel for the procedural ink generators and workers.
export function backgroundSampler(g: BackgroundGradient, w: number, h: number) {
  const p = backgroundGeometry(g, w, h);
  const stops = g.stops.map(({ position, color }) => {
    const n = parseInt(color.slice(1), 16);
    return { position, rgb: [n >> 16, (n >> 8) & 255, n & 255] };
  });
  const rgb = [0, 0, 0];
  return (x: number, y: number) => {
    const u = x - p.x, v = y - p.y;
    const t = p.type === 'linear' ? (u * p.dx + v * p.dy) / p.length : Math.sqrt(u * u + v * v) / p.radius;
    let i = 0;
    while (i < stops.length && t >= stops[i].position) i++;
    if (!i) return stops[0].rgb;
    if (i === stops.length) return stops[i - 1].rgb;
    const a = stops[i - 1], b = stops[i];
    const f = (t - a.position) / (b.position - a.position);
    for (let c = 0; c < 3; c++) rgb[c] = a.rgb[c] + (b.rgb[c] - a.rgb[c]) * f;
    return rgb;
  };
}
