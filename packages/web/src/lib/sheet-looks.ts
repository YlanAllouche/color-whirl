import type { Sheets3DConfig } from '@wallpaper-maker/core';

type Patch<T> = T extends unknown[] ? T : T extends object ? { [K in keyof T]?: Patch<T[K]> } : T;
export type SheetLook = { name: string; recipe: Patch<Sheets3DConfig> };

const fan = {
  form: 'cascade', layers: 11, pinch: 0.6, tiltDeg: 0, twistDeg: 0, asymmetry: 0,
  sheen: 0.7, sheenColor: '#9ccfff', rimLight: 0.51, occlusion: 0.9
} as const;
export const cascadeCamera = { azimuth: 0, elevation: 0, zoom: 1.18, panY: 5.04 };
const wave = {
  form: 'wave', layers: 9, tiltDeg: 0, twistDeg: 0, asymmetry: 0, pinch: 0.5,
  curlStrength: 0.25, spacing: 0.4, occlusion: 0.79, rimLight: 0.5, halo: 0.16
} as const;
export const waveCamera = { azimuth: 0, elevation: 0, panX: -0.05, zoom: 1.14, panY: 6.05 };

export const sheetLooks: SheetLook[] = [
  { name: 'Cobalt', recipe: {
    colors: ['#003cdb'], backgroundColor: '#94b9d5', camera: { ...cascadeCamera, zoom: 1.44, panY: 4.68 },
    sheets: { ...fan, sheen: 0.85, sheenColor: '#00afff', rimLight: 0.12, halo: 0.44, occlusion: 0.96 }
  } },
  { name: 'Ink', recipe: {
    colors: ['#0d0d0f'], backgroundColor: '#000000', camera: { ...cascadeCamera, zoom: 1.42, panY: 4.60 },
    sheets: { ...fan, rimLight: 0.49, sheenColor: '#b4b5ba', sheen: 0.08, halo: 0, occlusion: 0.97 }
  } },
  { name: 'Glacier', recipe: {
    colors: ['#124cc8'], backgroundColor: '#abb9d9', camera: cascadeCamera,
    lighting: { intensity: 2.5, ambientIntensity: 0.34 }, sheets: { ...fan, halo: 0.95 }
  } },
  { name: 'Pearl', recipe: {
    colors: ['#d2dfed'], backgroundColor: '#500a0e', camera: { ...cascadeCamera, zoom: 1.4, panY: 4.72 },
    sheets: { ...fan, occlusion: 0.36, sheen: 0.3, rimLight: 0.68, halo: 0.23 }
  } },
  { name: 'Mist', recipe: {
    colors: ['#90d4e3'], backgroundColor: '#a7c1ca', camera: waveCamera,
    lighting: { ambientIntensity: 0.65, intensity: 2.1 }, sheets: wave
  } },
  { name: 'Iris', recipe: {
    colors: ['#ffb479', '#ff5089', '#8422bb', '#261878'], backgroundColor: '#200e38',
    camera: { elevation: 79, azimuth: 49, zoom: 1.22, panY: 0.62 },
    sheets: { layers: 12, folds: 6, asymmetry: 0.18, spacing: 0.17, twistDeg: 74, tiltDeg: 0,
      curlStrength: 0.99, paletteMode: 'layers', rimLight: 0.45 }
  } },
  { name: 'Aurora', recipe: {
    colors: ['#061961', '#5d28ff', '#00ffe0', '#004781', '#bf2bdf'], backgroundColor: '#030a23',
    camera: { ...waveCamera, zoom: 1.57, panY: 5.3 }, texture: 'metallic',
    sheets: { ...wave, paletteMode: 'along', twistDeg: 29, tiltDeg: 14, asymmetry: 0.31, rimLight: 0.18, occlusion: 0.76 },
    environment: { intensity: 1.6, rotation: 42 }, bloom: { enabled: true, strength: 0.45, radius: 0.2, threshold: 0.83 }
  } },
  { name: 'Brass', recipe: {
    colors: ['#ffcf70', '#c78332', '#733812'], texture: 'metallic', backgroundColor: '#100b09',
    camera: { elevation: 76, azimuth: 95, zoom: 1.24, panY: 0.69 },
    environment: { intensity: 2.6, rotation: 270, style: 'sunset' },
    sheets: { folds: 8, pinch: 0.89, layers: 13, amplitude: 0.47, twistDeg: -134, tiltDeg: 0, spacing: 0.17, asymmetry: 0.18,
      paletteMode: 'depth', sheen: 0.48, sheenColor: '#ffbb64', rimLight: 0.13 }
  } },
  { name: 'Porcelain', recipe: {
    seed: 22, colors: ['#f7edd9', '#789f94', '#094747'], backgroundColor: '#cec7b1', texture: 'drywall',
    camera: { elevation: 38, azimuth: 115, zoom: 1.94, panY: 2.63 },
    sheets: { layers: 15, folds: 3, amplitude: 0.64, spacing: 0.22, tiltDeg: 11, twistDeg: 108, paletteMode: 'layers',
      halo: 0.21, rimLight: 0.27, occlusion: 0.65 }
  } },
  { name: 'Jelly', recipe: {
    colors: ['#e23318', '#ff7225', '#ffc25f'], backgroundColor: '#e6c4be', texture: 'glass',
    textureParams: { glass: { style: 'thick' } }, environment: { intensity: 1.8, style: 'studio' },
    camera: { elevation: 39, azimuth: 49, zoom: 1.2, panY: 1.6 },
    sheets: { layers: 5, folds: 3, spacing: 0.49, tiltDeg: -13, twistDeg: -79, wrap: 0.82, occlusion: 0.27, rimLight: 0.56 }
  } },
  { name: 'Signal', recipe: {
    colors: ['#15121b', '#ff4313', '#ffe4bd', '#181620'], backgroundColor: '#f3dfbc', texture: 'cel',
    textureParams: { cel: { bands: 3, halftone: false } }, camera: { ...waveCamera, zoom: 1.32, panY: 5.28 },
    sheets: { ...wave, layers: 14, occlusion: 0.12, rimLight: 0, halo: 0, tiltDeg: -19, asymmetry: 0.64, folds: 2, twistDeg: 32 }
  } },
  { name: 'Lagoon', recipe: {
    seed: 9, colors: ['#012251', '#5fd5c1', '#a5f8d7', '#002a3a'], backgroundColor: '#002532',
    camera: { elevation: 70, azimuth: 119, zoom: 2.28, panY: 1.41 },
    sheets: { layers: 16, folds: 2, amplitude: 0.51, spacing: 0.17, tiltDeg: 9, twistDeg: -177, paletteMode: 'along', rimLight: 0.11 },
    voronoi: { enabled: true, scale: 19, amount: 0.65, colorMode: 'lighten', colorStrength: 0.52, edgeWidth: 0.085 }
  } },
  { name: 'Rose', recipe: {
    seed: 7, colors: ['#ff9272', '#f14355', '#960f48', '#42071b'], backgroundColor: '#290817',
    camera: { elevation: 78, azimuth: 169, zoom: 1.36, panY: 0.55 },
    sheets: { layers: 14, folds: 5, amplitude: 0.41, pinch: 0.85, spacing: 0.14, tiltDeg: 1, twistDeg: 144, asymmetry: 0.71,
      paletteMode: 'layers', rimLight: 0.21, occlusion: 0.89 }
  } },
  { name: 'Prism', recipe: {
    colors: ['#6734e3', '#ef3863', '#ff9025', '#faf884', '#31d5b8', '#384af7'], backgroundColor: '#0b0b18',
    camera: { ...cascadeCamera, zoom: 1.49, panY: 4.83 }, texture: 'glossy',
    sheets: { ...fan, paletteMode: 'layers', tiltDeg: 6, twistDeg: -19, sheen: 0.09, rimLight: 0.23, asymmetry: 0.20 }
  } },
  { name: 'Reed', recipe: {
    colors: ['#c1edb6', '#30653a', '#062114'], backgroundColor: '#081b14',
    camera: { elevation: 22, azimuth: 16, zoom: 1.8, panY: 2.06 },
    sheets: { layers: 19, folds: 2, spacing: 0.19, amplitude: 0.63, asymmetry: 0.21, tiltDeg: 37, wrap: 0.49,
      twistDeg: -170, paletteMode: 'depth', rimLight: 0.21, occlusion: 0.68 }
  } },
  { name: 'Laser', recipe: {
    seed: 42, colors: ['#00eaff', '#3036e8', '#a109b3', '#ff085f'], backgroundColor: '#040217',
    camera: { elevation: 21, azimuth: 311, zoom: 1.65, panY: 0.7 }, texture: 'metallic',
    sheets: { layers: 18, folds: 5, twistDeg: 143, spacing: 0.22, tiltDeg: 84, asymmetry: 0.6,
      paletteMode: 'layers', rimLight: 0.13, pinch: 0.59, wrap: 0.63, occlusion: 1 },
    bloom: { enabled: true, strength: 0.43, radius: 0.35, threshold: 0.47 }
  } },
  { name: 'Folio', recipe: {
    seed: 31, colors: ['#101317', '#fbf6ed'], backgroundColor: '#c7bfb1', texture: 'matte',
    camera: { elevation: 65, azimuth: 148, zoom: 1.84, panY: 1.4 },
    sheets: { layers: 22, folds: 2, twistDeg: 67, spacing: 0.18, tiltDeg: -46, asymmetry: 0.26,
      amplitude: 0.17, pinch: 0.18, wrap: 0.36, rimLight: 0.18, occlusion: 0.49 }
  } },
  { name: 'Opal', recipe: {
    seed: 91, colors: ['#cff7ff', '#7fb9ef', '#fff2de'], backgroundColor: '#343358', texture: 'metallic',
    lighting: { intensity: 1.2 }, environment: { intensity: 1.4, style: 'overcast' },
    camera: { elevation: 64, azimuth: 64, zoom: 1.59, panY: 1.71 },
    sheets: { layers: 6, folds: 3, pinch: 0.47, amplitude: 0.52, spacing: 0.45, tiltDeg: 19, twistDeg: -165,
      paletteMode: 'along', sheen: 0.43, sheenColor: '#da70fc', rimLight: 0.7, occlusion: 0.5, opacity: 0.77 }
  } }
];
