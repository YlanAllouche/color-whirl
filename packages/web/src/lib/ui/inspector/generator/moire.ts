export const patterns = [
  { value: 'lines', label: 'Lines' },
  { value: 'waves', label: 'Waves' },
  { value: 'rings', label: 'Rings' },
  { value: 'mesh', label: 'Mesh' }
];

export const grids = ['a', 'b'] as const;
export const gridControls = [
  { key: 'pitch', label: 'Pitch', min: 2, max: 120, step: 0.1 },
  { key: 'angleDeg', label: 'Angle (°)', min: -180, max: 180, step: 0.1 },
  { key: 'phase', label: 'Phase', min: 0, max: 1, step: 0.01 }
] as const;
