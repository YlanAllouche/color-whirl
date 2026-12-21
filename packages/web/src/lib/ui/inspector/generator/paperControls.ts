import { paperRanges } from '@wallpaper-maker/core';

function control(key: keyof typeof paperRanges, label: string, step = 0.01, quick = true) {
  const [min, max] = paperRanges[key];
  return { key, label, min, max, step, quick };
}

export const paperControls = [
  control('layers', 'Layers', 1), control('spacing', 'Layer spacing'),
  control('aperture', 'Opening'), control('radius', 'Outer cut', 0.05, false),
  control('lobes', 'Lobes', 1, false), control('variation', 'Irregularity'),
  control('evolution', 'Contour evolution'), control('curl', 'Edge curl'),
  control('stretch', 'Stretch', 0.01, false), control('rotation', 'Rotation', 1, false)
];
