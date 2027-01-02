// This file is the public compatibility layer for historical imports.
// It re-exports config types, defaults, normalization and randomization helpers.

export * from './config/types/index.js';
export * from './config/defaults.js';
export * from './config/render-version.js';
export * from './config/normalize.js';
export * from './config/prune.js';
export * from './config/randomize.js';
export * from './config/materials.js';
export { paperRanges } from './config/papercut.js';
export { reliefRanges } from './config/relief.js';
export { filamentsRanges } from './config/filaments.js';
export { sculpturePaths, sculptureProfiles, sculptureRanges } from './config/sculpture.js';
export { liquidRanges } from './config/liquid.js';
