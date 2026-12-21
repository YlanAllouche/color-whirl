export const fluidInkControls = [
  { key: 'swirl', label: 'Swirl', min: 0, max: 1, step: 0.01 },
  { key: 'mixing', label: 'Mixing', min: 0, max: 1, step: 0.01 },
  { key: 'flowSteps', label: 'Flow steps', min: 1, max: 32, step: 1 },
  { key: 'scale', label: 'Scale', min: 0.4, max: 3, step: 0.01 }
] as const;
