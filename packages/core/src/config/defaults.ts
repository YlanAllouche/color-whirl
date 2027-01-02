import { materialPreset } from './materials.js';
import { CURRENT_RENDER_VERSION } from './render-version.js';
import type {
  Bands2DConfig,
  Circles2DConfig,
  DiamondGrid2DConfig,
  Flowlines2DConfig,
  HexGrid2DConfig,
  Polygon2DConfig,
  PopsicleConfig,
  Ridges2DConfig,
  FluidInk2DConfig,
  Moire2DConfig,
  Topography2DConfig,
  Packing2DConfig,
  Weave2DConfig,
  Sheets3DConfig,
  Spheres3DConfig,
  Svg2DConfig,
  Svg3DConfig,
  Triangles2DConfig,
  Liquid3DConfig,
  Sculpture3DConfig,
  Relief3DConfig,
  Filaments3DConfig,
  PaperCut3DConfig,
  Triangles3DConfig,
  WallpaperConfig,
  WallpaperType
} from './types/index.js';

export const DEFAULT_POPSICLE_CONFIG: PopsicleConfig = {
  renderVersion: CURRENT_RENDER_VERSION,
  type: 'popsicle',
  seed: 1,
  width: 1920,
  height: 1080,
  colors: ['#FF6B6B', '#FF8E53', '#FE6B8B', '#FF8E53', '#FFD93D'],
  palette: { overrides: [] },
  texture: 'glossy',
  textureParams: {
    drywall: { grainAmount: 0.65, grainScale: 2.5 },
    glass: { style: 'simple' },
    cel: { bands: 4, halftone: false }
  },
  voronoi: {
    enabled: false,
    space: 'world',
    kind: 'edges',
    scale: 4.8,
    seedOffset: 0,
    amount: 0.82,
    edgeWidth: 0.16,
    softness: 0.42,
    colorStrength: 0.25,
    colorMode: 'darken',
    tintColor: '#ffffff',
    materialMode: 'both',
    materialKind: 'match',
    roughnessStrength: 0.42,
    normalStrength: 0.34,
    normalScale: 0.52,
    crackleAmount: 0,
    crackleScale: 14,
    nucleus: {
      enabled: false,
      size: 0.09,
      softness: 0.28,
      strength: 0.7,
      color: '#ffffff'
    }
  },
  backgroundColor: '#1a1a2e',
  facades: {
    side: {
      enabled: false,
      tintColor: '#ffffff',
      tintAmount: 0.25,
      materialAmount: 1.0,
      roughness: 0.35,
      metalness: 0.0,
      clearcoat: 0.0,
      envIntensityMult: 1.0
    },
    grazing: {
      enabled: false,
      mode: 'add',
      color: '#ffffff',
      strength: 0.6,
      power: 2.5,
      width: 0.5,
      noise: 0
    },
    outline: { enabled: false, color: '#0b0b10', thickness: 0.03, opacity: 1.0 }
  },
  edge: {
    hollow: false,
    seam: {
      enabled: false,
      color: '#0b0b10',
      opacity: 0.65,
      width: 0.02,
      noise: 0,
      emissiveIntensity: 0
    },
    band: {
      enabled: false,
      color: '#ffffff',
      opacity: 0.25,
      width: 0.06,
      noise: 0,
      emissiveIntensity: 0
    }
  },
  bubbles: {
    enabled: false,
    mode: 'through',
    interior: { enabled: true },
    frequency: 1.8,
    frequencyVariance: 0.22,
    count: 8,
    radiusMin: 0.12,
    radiusMax: 0.38,
    softness: 0.06,
    wallThickness: 0.08,
    seedOffset: 0
  },
  emission: {
    enabled: false,
    paletteIndex: 0,
    intensity: 2.5
  },
  bloom: {
    enabled: false,
    strength: 0.9,
    radius: 0.35,
    threshold: 0.85
  },
  collisions: {
    mode: 'none',
    carve: {
      direction: 'oneWay',
      marginPx: 0,
      edge: 'hard',
      featherPx: 0,
      finish: 'none',
      finishAutoDepthMult: 1
    }
  },
  stickCount: 12,
  stickOverhang: 30,
  rotationCenterOffsetX: 0,
  rotationCenterOffsetY: 0,
  stickGap: 0.05,
  stickSize: 1.0,
  stickRatio: 3.0,
  stickThickness: 1.0,
  stickEndProfile: 'rounded',
  stickRoundness: 0.15,
  stickChipAmount: 0.35,
  stickChipJaggedness: 0.55,
  stickBevel: 0.35,
  stickOpacity: 1.0,
  lighting: {
    enabled: true,
    intensity: 1.5,
    position: { x: 5, y: 5, z: 5 },
    ambientIntensity: 0.3
  },
  camera: {
    mode: 'auto',
    padding: 0.92,
    // Roughly matches the previous hard-coded (10, 10, 10) isometric camera.
    distance: 17.3,
    zoom: 1,
    panX: 0,
    panY: 0,
    azimuth: 45,
    elevation: 35.3,
    near: 0.001,
    far: 1000
  },
  environment: {
    enabled: true,
    intensity: 1.2,
    rotation: 0,
    style: 'studio'
  },
  shadows: {
    enabled: true,
    type: 'pcfsoft',
    mapSize: 2048,
    bias: -0.0005,
    normalBias: 0.02
  },
  rendering: {
    toneMapping: 'aces',
    exposure: 1.0
  },
  geometry: {
    quality: 0.6
  }
};

// Back-compat alias (historical name)
export const DEFAULT_CONFIG: PopsicleConfig = DEFAULT_POPSICLE_CONFIG;
export const DEFAULT_LIQUID3D_CONFIG: Liquid3DConfig = {
  ...DEFAULT_POPSICLE_CONFIG,
  type: 'liquid3d',
  seed: 132,
  colors: ['#7645ed', '#ff609b', '#25dada', '#ffa24a'],
  backgroundColor: '#110a30',
  texture: 'glossy',
  camera: { ...DEFAULT_POPSICLE_CONFIG.camera, azimuth: 0, elevation: 0, mode: 'manual', zoom: 1.22 },
  lighting: {
    enabled: true, position: { x: -4, y: 6, z: 5 }, intensity: 3, ambientIntensity: 0.22
  },
  environment: { ...DEFAULT_POPSICLE_CONFIG.environment, intensity: 0.75 },
  liquid: {
    count: 14, radius: 1.55, attraction: 0.43, blendRadius: 1.3,
    viscosity: 0.35, turbulence: 0.45, rotation: 18
  }
};

export const DEFAULT_SCULPTURE3D_CONFIG: Sculpture3DConfig = {
  ...DEFAULT_POPSICLE_CONFIG,
  type: 'sculpture3d',
  seed: 42,
  colors: ['#ff6d43', '#ffc85e', '#ee306e', '#8126b5'],
  backgroundColor: '#180e34',
  camera: { ...DEFAULT_POPSICLE_CONFIG.camera, mode: 'auto', padding: 0.9, azimuth: 8, elevation: -10 },
  lighting: { enabled: true, position: { x: -4, y: 6, z: 5 }, intensity: 3, ambientIntensity: 0.4 },
  environment: { ...DEFAULT_POPSICLE_CONFIG.environment, intensity: 0.6 },
  sculpture: {
    path: 'trefoil', profile: 'rounded', width: 0.92, thickness: 0.55, twist: 2,
    taper: 0.18, bend: 0.72, repeats: 3, bands: 4, rotation: 26
  }
};

export const DEFAULT_RELIEF3D_CONFIG: Relief3DConfig = {
  ...DEFAULT_POPSICLE_CONFIG,
  type: 'relief3d',
  seed: 58,
  colors: ['#16224d', '#245397', '#1f9aaa', '#81d6b1', '#ffe295', '#ff8a57'],
  backgroundColor: '#091732',
  texture: 'matte',
  camera: { ...DEFAULT_POPSICLE_CONFIG.camera, mode: 'manual', azimuth: 0, elevation: -24, zoom: 1.03 },
  lighting: { enabled: true, position: { x: -7, y: 5, z: 4 }, intensity: 3, ambientIntensity: 0.45 },
  environment: { ...DEFAULT_POPSICLE_CONFIG.environment, intensity: 0.45 },
  relief: {
    shape: 'panel', height: 1.8, bevel: 0.48, repeats: 1, levels: 5,
    scale: 1.15, roughness: 0.18, warp: 0.5, island: 0.4, elevation: 0, rotation: 0
  }
};

export const DEFAULT_FILAMENTS3D_CONFIG: Filaments3DConfig = {
  ...DEFAULT_POPSICLE_CONFIG,
  type: 'filaments3d',
  seed: 316,
  colors: ['#ff855c', '#ffc287', '#db3867', '#683ca9'],
  backgroundColor: '#170d29',
  ...materialPreset('satin', DEFAULT_POPSICLE_CONFIG.textureParams),
  shadows: { ...DEFAULT_POPSICLE_CONFIG.shadows, enabled: false },
  camera: { ...DEFAULT_POPSICLE_CONFIG.camera, mode: 'manual', azimuth: 0, elevation: 0, zoom: 1.16 },
  lighting: { enabled: true, position: { x: -4, y: 6, z: 5 }, intensity: 3, ambientIntensity: 0.48 },
  environment: { ...DEFAULT_POPSICLE_CONFIG.environment, intensity: 0.6 },
  filaments: {
    density: 60, bundles: 4, curl: 0.44, taper: 0.73, stiffness: 0.4,
    spread: 1, thickness: 0.065, bend: 0, rotation: 12
  }
};

export const DEFAULT_PAPERCUT3D_CONFIG: PaperCut3DConfig = {
  ...DEFAULT_POPSICLE_CONFIG,
  type: 'papercut3d',
  colors: ['#ffe5bd', '#ffb052', '#fc6849', '#da3363', '#852d77', '#422067', '#241440'],
  backgroundColor: '#120c2d',
  texture: 'matte',
  camera: { ...DEFAULT_POPSICLE_CONFIG.camera, azimuth: 5, elevation: -9 },
  lighting: { enabled: true, position: { x: -6, y: 8, z: 8 }, intensity: 3, ambientIntensity: 0.55 },
  environment: { ...DEFAULT_POPSICLE_CONFIG.environment, intensity: 0.35 },
  paper: {
    layers: 7, spacing: 0.26, aperture: 0.85, radius: 6.1, lobes: 4,
    variation: 0.74, evolution: 0.7, curl: 0.48, stretch: 1.25, rotation: 15
  }
};


export const DEFAULT_SPHERES3D_CONFIG: Spheres3DConfig = {
  ...DEFAULT_POPSICLE_CONFIG,
  type: 'spheres3d',
  spheres: {
    count: 160,
    distribution: 'jitteredGrid',
    radiusMin: 0.08,
    radiusMax: 0.26,
    spread: 4.2,
    depth: 4.0,
    layers: 3,
    paletteMode: 'weighted',
    colorWeights: [0.34, 0.28, 0.18, 0.12, 0.08],
    opacity: 1.0,
    shape: {
      kind: 'uvSphere',
      roundness: 1,
      faceting: 0
    }
  }
};

// Swept profiles face the camera. Their free edges sit above the stack's midpoint.
export const SHEET_SWEEP_CAMERAS = {
  cascade: { azimuth: 0, elevation: 0, zoom: 1.18, panY: 5.04 },
  wave: { azimuth: 0, elevation: 0, panX: -0.05, zoom: 1.14, panY: 6.05 }
} as const;

export const DEFAULT_SHEETS3D_CONFIG: Sheets3DConfig = {
  ...DEFAULT_POPSICLE_CONFIG,
  type: 'sheets3d',
  seed: 15,
  texture: 'matte',
  colors: ['#1760ef'],
  backgroundColor: '#b8c9e4',
  camera: { ...DEFAULT_POPSICLE_CONFIG.camera, mode: 'manual', azimuth: 24, elevation: 56, zoom: 1.58, panY: 2.29 },
  lighting: { enabled: true, intensity: 3, ambientIntensity: 0.35, position: { x: -4, y: 7, z: 2 } },
  environment: { ...DEFAULT_POPSICLE_CONFIG.environment, intensity: 0.35 },
  shadows: { ...DEFAULT_POPSICLE_CONFIG.shadows, enabled: false },
  sheets: {
    form: 'radial',
    keepLayerOrder: true,
    thickness: 0.012,
    roughness: 0.55,
    translucency: 0.18,
    traceSamples: 24,
    fluting: 0,
    fluteCount: 12,
    layerRise: 0,
    sheen: 0,
    sheenColor: '#a9dfff',
    layers: 8,
    spacing: 0.26,
    folds: 4,
    amplitude: 0.67,
    pinch: 0.48,
    curlStrength: 0.86,
    twistDeg: -63,
    tiltDeg: -2,
    asymmetry: 0.82,
    wrap: 1,
    occlusion: 0.86,
    rimLight: 0.72,
    halo: 0.6,
    paletteMode: 'cycle',
    colorWeights: [1],
    opacity: 1
  }
};

export const DEFAULT_CIRCLES2D_CONFIG: Circles2DConfig = {
  ...DEFAULT_POPSICLE_CONFIG,
  type: 'circles2d',
  circles: {
    mode: 'scatter',
    count: 220,
    rMinPx: 18,
    rMaxPx: 150,
    jitter: 1.0,
    fillOpacity: 0.95,
    stroke: { enabled: false, widthPx: 2, color: '#0b0b10', opacity: 0.7 },
    paletteMode: 'weighted',
    colorWeights: [0.34, 0.28, 0.18, 0.12, 0.08],
    croissant: { enabled: false, innerScale: 0.72, offset: 0.35, angleJitterDeg: 180 }
  }
};

export const DEFAULT_POLYGON2D_CONFIG: Polygon2DConfig = {
  ...DEFAULT_POPSICLE_CONFIG,
  type: 'polygon2d',
  polygons: {
    mode: 'scatter',
    shape: 'polygon',
    count: 200,
    edges: 6,
    rMinPx: 18,
    rMaxPx: 130,
    jitter: 1.0,
    rotateJitterDeg: 180,
    grid: {
      kind: 'square',
      cellPx: 80,
      jitter: 1.0
    },
    star: {
      innerScale: 0.5
    },
    fillOpacity: 0.95,
    stroke: { enabled: false, widthPx: 2, color: '#0b0b10', opacity: 0.7 },
    paletteMode: 'weighted',
    colorWeights: [0.34, 0.28, 0.18, 0.12, 0.08]
  }
};

export const DEFAULT_TRIANGLES2D_CONFIG: Triangles2DConfig = {
  ...DEFAULT_POPSICLE_CONFIG,
  type: 'triangles2d',
  triangles: {
    mode: 'tessellation',
    density: 1.0,
    scalePx: 90,
    jitter: 0.15,
    rotateJitterDeg: 25,
    insetPx: 0,
    fillOpacity: 0.95,
    stroke: { enabled: false, widthPx: 2, color: '#0b0b10', opacity: 0.6 },
    paletteMode: 'cycle',
    colorWeights: [1, 1, 1, 1, 1],
    shading: { enabled: true, lightDeg: 35, strength: 0.25 }
  }
};

export const DEFAULT_TRIANGLES3D_CONFIG: Triangles3DConfig = {
  ...DEFAULT_POPSICLE_CONFIG,
  type: 'triangles3d',
  prisms: {
    mode: 'stackedPrisms',
    count: 160,
    base: 'prism',
    radius: 0.22,
    height: 0.5,
    taper: 1,
    wallBulgeX: 0,
    wallBulgeY: 0,
    spread: 4.4,
    jitter: 0.65,
    paletteMode: 'weighted',
    colorWeights: [0.34, 0.28, 0.18, 0.12, 0.08],
    opacity: 1.0
  }
};

export const DEFAULT_HEXGRID2D_CONFIG: HexGrid2DConfig = {
  ...DEFAULT_POPSICLE_CONFIG,
  type: 'hexgrid2d',
  hexgrid: {
    radiusPx: 56,
    marginPx: 2,
    originPx: { x: 0, y: 0 },
    overscanPx: 32,
    stroke: { enabled: false, widthPx: 2, color: '#0b0b10', opacity: 0.6, join: 'round' },
    coloring: { weightsMode: 'preset', preset: 'accents', weights: [1, 1, 1, 1, 1], paletteMode: 'weighted' },
    effect: { kind: 'bevel', amount: 0.45, frequency: 1.0 },
    grouping: { mode: 'noise', strength: 0.6, targetGroupCount: 24 },
    fillOpacity: 0.96
  }
};

export const DEFAULT_WEAVE2D_CONFIG: Weave2DConfig = {
  ...DEFAULT_POPSICLE_CONFIG,
  type: 'weave2d',
  backgroundColor: '#141831',
  colors: ['#ec7356', '#ffbe62', '#de3451', '#36b3ae', '#4180bf', '#eee3c6'],
  weave: {
    pattern: 'plain', width: 0.76, spacing: 150, angleDeg: 32, depth: 0.82, trim: 0.35, scatter: 0.35
  }
};

export const DEFAULT_PACKING2D_CONFIG: Packing2DConfig = {
  ...DEFAULT_POPSICLE_CONFIG,
  type: 'packing2d',
  backgroundColor: '#161930',
  colors: ['#fe674a', '#ffcb68', '#fcf1dc', '#32b6ac', '#4654ad'],
  packing: {
    density: 0.84, minRadius: 12, maxRadius: 132, gap: 6,
    motif: 'orbit', rings: 3, eccentricity: 0.55, angleDeg: -35, variation: 0.6
  }
};

export const DEFAULT_TOPOGRAPHY2D_CONFIG: Topography2DConfig = {
  ...DEFAULT_POPSICLE_CONFIG,
  type: 'topography2d',
  colors: ['#144b61', '#368b96', '#96cabb', '#eee4ad', '#eda166', '#a94738'],
  backgroundColor: '#0a293e',
  topography: {
    scale: 1, roughness: 0.45, warp: 0.42, island: 0.56, elevation: 0,
    levels: 22, spacing: 0.92, lineWidth: 1.1, lineOpacity: 0.55, majorEvery: 5,
    lineColor: '#102839', paletteLines: false, fill: 1
  }
};

export const DEFAULT_MOIRE2D_CONFIG: Moire2DConfig = {
  ...DEFAULT_POPSICLE_CONFIG,
  type: 'moire2d',
  colors: ['#5434ee', '#259efc', '#6effda', '#efff9a'],
  backgroundColor: '#060c2e',
  moire: {
    a: { pattern: 'waves', pitch: 14, phase: 0, angleDeg: -24 },
    b: { pattern: 'waves', pitch: 14.5, phase: 0.25, angleDeg: -20 },
    detail: 0.65
  }
};

export const DEFAULT_FLUIDINK2D_CONFIG: FluidInk2DConfig = {
  ...DEFAULT_POPSICLE_CONFIG,
  type: 'fluidink2d',
  colors: ['#072543', '#006474', '#57c3bc', '#fff1cf', '#c58a49'],
  backgroundColor: '#031732',
  fluidInk: { swirl: 0.68, mixing: 0.26, flowSteps: 16, scale: 1 }
};

export const DEFAULT_RIDGES2D_CONFIG: Ridges2DConfig = {
  ...DEFAULT_POPSICLE_CONFIG,
  type: 'ridges2d',
  // A more "paper"-like default background for topo lines.
  backgroundColor: '#f2eee4',
  // Earthy inks; weighted palette tends to pick the darkest for contour lines.
  colors: ['#263a2f', '#3f6b55', '#7ea66a', '#d0c29c', '#8b5a3c'],
  ridges: {
    gridStepPx: 6,
    frequency: 2.4,
    detailFrequency: 7.5,
    detailAmplitude: 0.18,
    octaves: 5,
    warpAmount: 0.85,
    warpDepth: 0.25,
    warpFrequency: 1.6,
    contrast: 1.1,
    bias: -0.03,
    levels: 14,
    levelJitter: 0.08,
    lineWidthPx: 1.25,
    lineOpacity: 0.6,
    smoothing: 0.35,
    fillBands: { enabled: true, opacity: 0.18 },
    paletteMode: 'weighted',
    colorWeights: [0.58, 0.18, 0.12, 0.08, 0.04]
  }
};

export const DEFAULT_BANDS2D_CONFIG: Bands2DConfig = {
  ...DEFAULT_POPSICLE_CONFIG,
  type: 'bands2d',
  // Keep this generator crisp by default.
  emission: { ...DEFAULT_POPSICLE_CONFIG.emission, enabled: false, intensity: 0 },
  bloom: { ...DEFAULT_POPSICLE_CONFIG.bloom, enabled: false },
  collisions: {
    ...DEFAULT_POPSICLE_CONFIG.collisions,
    mode: 'none',
    carve: { ...DEFAULT_POPSICLE_CONFIG.collisions.carve }
  },
  bands: {
    mode: 'waves',
    seedOffset: 0,
    angleDeg: 22,
    bandWidthPx: 120,
    gapPx: 28,
    offsetPx: 0,
    jitterPx: 0,
    panel: {
      enabled: false,
      rectFrac: { x: 0.33, y: 0.33, w: 0.34, h: 0.34 },
      radiusPx: 0,
      fill: { enabled: false, color: '#0b0b10', opacity: 1.0 }
    },
    fill: { enabled: true, opacity: 1.0 },
    stroke: { enabled: false, widthPx: 2, color: '#0b0b10', opacity: 0.65 },
    waves: {
      amplitudePx: 36,
      wavelengthPx: 520,
      noiseAmount: 0.25,
      noiseScale: 0.9
    },
    chevron: {
      amplitudePx: 68,
      wavelengthPx: 260,
      sharpness: 1.4,
      sharedPhase: true
    },
    paletteMode: 'cycle',
    colorWeights: [0.34, 0.28, 0.18, 0.12, 0.08]
  }
};

export const DEFAULT_FLOWLINES2D_CONFIG: Flowlines2DConfig = {
  ...DEFAULT_POPSICLE_CONFIG,
  type: 'flowlines2d',
  emission: { ...DEFAULT_POPSICLE_CONFIG.emission, enabled: false, intensity: 0 },
  bloom: { ...DEFAULT_POPSICLE_CONFIG.bloom, enabled: false },
  collisions: {
    ...DEFAULT_POPSICLE_CONFIG.collisions,
    mode: 'none',
    carve: { ...DEFAULT_POPSICLE_CONFIG.collisions.carve }
  },
  flowlines: {
    seedOffset: 0,
    frequency: 2.4,
    octaves: 3,
    warpAmount: 0.55,
    warpFrequency: 1.8,
    strength: 1.0,
    epsilonPx: 1.0,
    vortex: 0,
    spiralDeg: 0,

    spawn: 'grid',
    density: 0.9,
    spacingPx: 6,
    marginPx: 18,
    stepPx: 1.15,
    maxSteps: 240,
    maxLines: 2600,
    minLengthPx: 26,
    jitter: 1.0,

    stroke: {
      widthPx: 1.2,
      opacity: 0.22,
      taper: 0.25
    },

    paletteMode: 'weighted',
    colorWeights: [0.34, 0.28, 0.18, 0.12, 0.08],
    colorJitter: 0.12
  }
};

export const DEFAULT_DIAMONDGRID2D_CONFIG: DiamondGrid2DConfig = {
  ...DEFAULT_POPSICLE_CONFIG,
  type: 'diamondgrid2d',
  emission: { ...DEFAULT_POPSICLE_CONFIG.emission, enabled: false, intensity: 0 },
  bloom: { ...DEFAULT_POPSICLE_CONFIG.bloom, enabled: false },
  collisions: {
    ...DEFAULT_POPSICLE_CONFIG.collisions,
    mode: 'none',
    carve: { ...DEFAULT_POPSICLE_CONFIG.collisions.carve }
  },
  diamondgrid: {
    tileWidthPx: 120,
    tileHeightPx: 60,
    marginPx: 2,
    sizeVariance: 0,
    originPx: { x: 0, y: 0 },
    overscanPx: 64,
    panel: {
      enabled: false,
      rectFrac: { x: 0, y: 0, w: 1, h: 1 }
    },
    fillOpacity: 0.96,
    stroke: { enabled: false, widthPx: 2, color: '#0b0b10', opacity: 0.6, join: 'round' },
    coloring: { paletteMode: 'weighted', colorWeights: [0.34, 0.28, 0.18, 0.12, 0.08] },
    bevel: { enabled: true, amount: 0.48, mode: 'convex', lightDeg: 315, variation: 0.15 }
  }
};

export const DEFAULT_SVG_SOURCE =
  `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 32 32"><path fill="currentColor" d="M4.14 15.39a8.06 8.06 0 0 1-2.2-4.043A6.79 6.79 0 0 1 4.198 5.47a6.73 6.73 0 0 1 8.727-.213l1.26-1.464a8.65 8.65 0 0 0-11.277.232A8.73 8.73 0 0 0 .068 11.6a10.17 10.17 0 0 0 2.793 5.275z" class="ouiIcon__fillSecondary"/><path fill="currentColor" d="M15.515 31.274L4.548 18.454L15.855 4.763a8.67 8.67 0 0 1 12.266-.746a8.73 8.73 0 0 1 2.91 7.205c-.243 2.695-2.037 4.732-3.482 6.37zm-8.427-12.82l8.427 9.862l10.55-11.995c1.32-1.503 2.822-3.21 3.007-5.265a6.79 6.79 0 0 0-2.24-5.586a6.73 6.73 0 0 0-9.504.563z"/></svg>`;

export const DEFAULT_SVG2D_CONFIG: Svg2DConfig = {
  ...DEFAULT_POPSICLE_CONFIG,
  type: 'svg2d',
  svg: {
    source: DEFAULT_SVG_SOURCE,
    renderMode: 'auto',
    colorMode: 'palette',
    maxTones: 8,
    mode: 'scatter',
    count: 220,
    rMinPx: 18,
    rMaxPx: 150,
    jitter: 1.0,
    rotateJitterDeg: 180,
    fillOpacity: 0.95,
    // Default stroke-on helps outlined icons read correctly under auto mode.
    stroke: { enabled: true, widthPx: 2, color: '#0b0b10', opacity: 0.7 },
    paletteMode: 'weighted',
    colorWeights: [0.34, 0.28, 0.18, 0.12, 0.08]
  }
};

export const DEFAULT_SVG3D_CONFIG: Svg3DConfig = {
  ...DEFAULT_POPSICLE_CONFIG,
  type: 'svg3d',
  svg: {
    source: DEFAULT_SVG_SOURCE,
    renderMode: 'auto',
    colorMode: 'palette',
    maxTones: 8,
    count: 160,
    spread: 4.4,
    depth: 4.0,
    tiltDeg: 0,
    rotateDeg: 0,
    rotateJitterDeg: 360,
    sizeMin: 0.14,
    sizeMax: 0.5,
    extrudeDepth: 0.22,
    stroke: { enabled: true, radius: 0.03, segments: 6, opacity: 1.0 },
    bevel: { enabled: true, size: 0.06, segments: 2 },
    paletteMode: 'weighted',
    colorWeights: [0.34, 0.28, 0.18, 0.12, 0.08],
    opacity: 1.0
  }
};

export const DEFAULT_CONFIG_BY_TYPE: Record<WallpaperType, WallpaperConfig> = {
  popsicle: DEFAULT_POPSICLE_CONFIG,
  spheres3d: DEFAULT_SPHERES3D_CONFIG,
  sheets3d: DEFAULT_SHEETS3D_CONFIG,
  bands2d: DEFAULT_BANDS2D_CONFIG,
  flowlines2d: DEFAULT_FLOWLINES2D_CONFIG,
  diamondgrid2d: DEFAULT_DIAMONDGRID2D_CONFIG,
  circles2d: DEFAULT_CIRCLES2D_CONFIG,
  polygon2d: DEFAULT_POLYGON2D_CONFIG,
  triangles2d: DEFAULT_TRIANGLES2D_CONFIG,
  liquid3d: DEFAULT_LIQUID3D_CONFIG,
  sculpture3d: DEFAULT_SCULPTURE3D_CONFIG,
  relief3d: DEFAULT_RELIEF3D_CONFIG,
  filaments3d: DEFAULT_FILAMENTS3D_CONFIG,
  papercut3d: DEFAULT_PAPERCUT3D_CONFIG,
  triangles3d: DEFAULT_TRIANGLES3D_CONFIG,
  hexgrid2d: DEFAULT_HEXGRID2D_CONFIG,
  ridges2d: DEFAULT_RIDGES2D_CONFIG,
  fluidink2d: DEFAULT_FLUIDINK2D_CONFIG,
  moire2d: DEFAULT_MOIRE2D_CONFIG,
  topography2d: DEFAULT_TOPOGRAPHY2D_CONFIG,
  packing2d: DEFAULT_PACKING2D_CONFIG,
  weave2d: DEFAULT_WEAVE2D_CONFIG,
  svg2d: DEFAULT_SVG2D_CONFIG,
  svg3d: DEFAULT_SVG3D_CONFIG
};
