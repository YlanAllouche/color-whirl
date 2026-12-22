import { sculpturePaths, sculptureProfiles, sculptureRanges } from '@wallpaper-maker/core';

function options(choices: Record<string, string>) {
  return Object.entries(choices).map(([value, label]) => ({ value, label }));
}

export const sculptureChoices = [
  { key: 'path', label: 'Path', options: options(sculpturePaths) },
  { key: 'profile', label: 'Profile', options: options(sculptureProfiles) }
] as const;

function control(key: keyof typeof sculptureRanges, label: string, step = 0.01) {
  const [min, max] = sculptureRanges[key];
  return { key, label, min, max, step };
}

export const sculptureControls = [
  control('width', 'Width'), control('thickness', 'Thickness'),
  control('twist', 'Twist turns', 1), control('taper', 'Taper'),
  control('bend', 'Bend'), control('repeats', 'Repeats', 1),
  control('bands', 'Color bands', 1), control('rotation', 'Rotation', 1)
];
