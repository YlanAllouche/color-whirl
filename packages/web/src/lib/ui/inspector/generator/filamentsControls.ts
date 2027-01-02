import { filamentsRanges } from '@wallpaper-maker/core';

function control(key: keyof typeof filamentsRanges, label: string, step = 0.01, quick = true) {
  const [min, max] = filamentsRanges[key];
  return { key, label, min, max, step, quick };
}

export const filamentsControls = [
  control('density', 'Density', 1), control('bundles', 'Bundles', 1), control('curl', 'Curl'),
  control('taper', 'Taper'), control('stiffness', 'Stiffness'), control('bend', 'Bend'),
  control('spread', 'Spread', 0.01, false), control('thickness', 'Thickness', 0.005, false),
  control('rotation', 'Rotation', 1, false)
];
