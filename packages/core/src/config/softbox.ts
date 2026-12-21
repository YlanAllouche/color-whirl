export const SOFTBOX_SHAPES = { square: 1, wide: 2, strip: 5 } as const;
export const SOFTBOX_RANGES = {
  size: [2, 20], power: [0, 5], softness: [0, 1],
  azimuth: [-180, 180], elevation: [-85, 85], rotation: [-90, 90]
} as const;

// Replace this block as a unit so editor snapshots can share previous settings.
export type SoftboxSettings = Readonly<{
  enabled: boolean;
  shape: keyof typeof SOFTBOX_SHAPES;
} & Record<keyof typeof SOFTBOX_RANGES, number>>;

export const SOFTBOX_PRESETS = {
  Window: { enabled: true, shape: 'wide', size: 12, power: 2, softness: 0.4, azimuth: -48, elevation: 24, rotation: 90 },
  Strip: { enabled: true, shape: 'strip', size: 16, power: 2.5, softness: 0.1, azimuth: 65, elevation: 12, rotation: -65 },
  Canopy: { enabled: true, shape: 'square', size: 14, power: 3, softness: 0.85, azimuth: 0, elevation: 75, rotation: 0 }
} as const satisfies Record<string, SoftboxSettings>;

export function normalizeSoftbox(input: unknown): SoftboxSettings | undefined {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return;
  const raw = input as Partial<SoftboxSettings>;
  const defaults = SOFTBOX_PRESETS.Window;
  function value(field: keyof typeof SOFTBOX_RANGES) {
    const n = raw[field];
    const [min, max] = SOFTBOX_RANGES[field];
    return typeof n === 'number' && Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : defaults[field];
  }
  return {
    enabled: raw.enabled === true,
    shape: raw.shape === 'strip' || raw.shape === 'square' ? raw.shape : defaults.shape,
    size: value('size'), power: value('power'), softness: value('softness'),
    azimuth: value('azimuth'), elevation: value('elevation'), rotation: value('rotation')
  };
}
