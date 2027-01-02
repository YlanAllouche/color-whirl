// The editor replaces the whole block on edits, including the stops array.
export type BackgroundStop = Readonly<{ position: number; color: string }>;
export type BackgroundGradient = Readonly<{
  type: 'linear' | 'radial';
  stops: readonly BackgroundStop[];
  angle: number;
  centerX: number;
  centerY: number;
  size: number;
}>;

export const MAX_BACKGROUND_STOPS = 8;

function bounded(value: unknown, fallback: number, min = 0, max = 1) {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback;
}

export function normalizeBackgroundGradient(input: unknown): BackgroundGradient | undefined {
  const raw = input as Partial<BackgroundGradient> | null;
  if (!raw || (raw.type !== 'linear' && raw.type !== 'radial') || !Array.isArray(raw.stops)) return;
  const stops: BackgroundStop[] = [];
  for (const stop of raw.stops) {
    if (typeof stop?.color !== 'string' || !/^#[a-f\d]{6}$/i.test(stop.color) || !Number.isFinite(stop.position)) continue;
    stops.push({ position: bounded(stop.position, 0), color: stop.color.toLowerCase() });
    if (stops.length === MAX_BACKGROUND_STOPS) break;
  }
  if (stops.length < 2) return;
  // Stable ordering keeps intentional hard edges at coincident positions.
  stops.sort((a, b) => a.position - b.position);
  return {
    type: raw.type, stops, angle: bounded(raw.angle, 90, 0, 360),
    centerX: bounded(raw.centerX, 0.5), centerY: bounded(raw.centerY, 0.5),
    size: bounded(raw.size, 0.75, 0.05, 2)
  };
}
