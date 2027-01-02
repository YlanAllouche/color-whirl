// One remix of the guide's opening recipe plus two contrasting gallery looks.
// Keep the seed fixed so these differences come from the controls.
export const remixes = {
  bands: {
    originalCaption: 'Rolling waves',
    also: [['Cabana', 'Diagonal stripes'], ['Sawtooth', 'Tight chevrons']],
    name: 'Tremolo', caption: 'Fine, sweeping stripes',
    tip: 'Narrow the stripes to 10 px, turn them to −42° and stretch the wavelength to 1430 px.',
    edits: {
      backgroundColor: '#6a001a', colors: ['#ffcf90', '#ff7956', '#ff3928', '#fe3029'],
      bands: { angleDeg: -42, bandWidthPx: 10, gapPx: 6, waves: { amplitudePx: 209, wavelengthPx: 1430, noiseAmount: 0.52 } }
    }
  },
  circles: {
    originalCaption: 'Repeating crescents',
    also: [['Orbits', 'Translucent disks'], ['Bubbles', 'Layered speckles']],
    name: 'Sextant', caption: 'Oversized outlines',
    tip: 'Turn off Crescents, hide the fill and enlarge the radii until the outlines intersect.',
    edits: {
      backgroundColor: '#edab31', circles: {
        count: 32, rMinPx: 195, rMaxPx: 208, fillOpacity: 0, croissant: { enabled: false },
        stroke: { enabled: true, color: '#2b1408', opacity: 1, widthPx: 9 }
      }
    }
  },
  diamonds: {
    originalCaption: 'Uneven tiles',
    also: [['Parquet', 'Warm bevels'], ['Slate', 'Fine facets']],
    name: 'Lattice', caption: 'Wide outlined tiles',
    tip: 'Use 231 × 145 px tiles with no size variance, then add a 12 px margin and a pale stroke.',
    edits: {
      backgroundColor: '#081e29', colors: ['#134c56', '#137887', '#102532', '#207092', '#407f71'],
      diamondgrid: { tileWidthPx: 231, tileHeightPx: 145, sizeVariance: 0, marginPx: 12,
        stroke: { enabled: true, widthPx: 4, color: '#9cebd4', opacity: 1 } }
    }
  },
  'flow-lines': {
    originalCaption: 'Spiral currents',
    also: [['Graphite', 'Pale eddies'], ['Corona', 'Short streaks']],
    name: 'Streamer', caption: 'Broad, loose curls',
    tip: 'Lower Vortex to 0.18, spread the lines 14 px apart and give them an 8 px stroke.',
    edits: {
      backgroundColor: '#fff1df', colors: ['#e43838', '#fc8b4b', '#5630b9', '#ff4980', '#161237'],
      flowlines: { frequency: 2.8, vortex: 0.18, spacingPx: 14, stepPx: 3, maxSteps: 150,
        stroke: { widthPx: 8, taper: 0.24 }, spawn: 'random' }
    }
  },
  'fluid-ink': {
    originalCaption: 'Folded ribbons',
    also: [['Petal Mist', 'Soft blends'], ['Malachite', 'Marbled swirls']],
    name: 'Sumi', caption: 'Ink and ivory',
    tip: 'Increase Scale to 2.6, run 30 flow steps and keep Mixing close to zero.',
    edits: {
      backgroundColor: '#060609', colors: ['#08080c', '#0f1015', '#f8edce', '#fff6ea', '#191a1e'],
      fluidInk: { flowSteps: 30, scale: 2.6, mixing: 0.06, swirl: 0.76 }
    }
  },
  hexagons: {
    originalCaption: 'Grainy clusters',
    also: [['Pollen', 'Gold bevels'], ['Crackle', 'Outlined cells']],
    name: 'Ultramarine', caption: 'Spaced violet clusters',
    tip: 'Group the tiles with Voronoi, widen the gaps and switch from grain to a gradient.',
    edits: {
      backgroundColor: '#0f0630', colors: ['#3627d3', '#8a5beb', '#edbbff', '#f6428b', '#2b59f3'],
      hexgrid: { radiusPx: 47, marginPx: 6, grouping: { mode: 'voronoi', targetGroupCount: 12, strength: 0.8 },
        effect: { kind: 'gradient', amount: 0.94, frequency: 1.7 } }
    }
  },
  moire: {
    originalCaption: 'Crossing waves',
    also: [['Sundial', 'Two sets of rings'], ['Gingham', 'Overlaid grids']],
    name: 'Vinyl Press', caption: 'Lines over rings',
    tip: 'Pair lines and rings at nearly equal pitches. Raise Grid detail to reveal the dots between them.',
    edits: {
      backgroundColor: '#310d19', colors: ['#370b24', '#b81249', '#ff4164', '#ffb587'],
      moire: { a: { pattern: 'lines', pitch: 26, angleDeg: 33 }, b: { pattern: 'rings', pitch: 25, angleDeg: 36 }, detail: 0.98 }
    }
  },
  packing: {
    originalCaption: 'Concentric bands',
    also: [['Brine', 'Solid disks'], ['Mod Club', 'Split disks']],
    name: 'Transit', caption: 'Offset centers',
    tip: 'Use two rings and push Ring offset almost to its limit. Raise the minimum radius to clear away smaller disks.',
    edits: {
      backgroundColor: '#e6eaff', colors: ['#130fa4', '#2158e3', '#f95334', '#fff7db'],
      packing: { minRadius: 61, density: 0.75, eccentricity: 0.96, rings: 2, variation: 0.02 }
    }
  },
  polygons: {
    originalCaption: 'Stars in a grid',
    also: [['Origami', 'Layered polygons'], ['Stellate', 'Scattered stars']],
    name: 'Pinstripe', caption: 'Diamond grid',
    tip: 'Switch to a diamond grid, draw eight-pointed stars and keep only their outlines.',
    edits: {
      backgroundColor: '#14382f', polygons: { count: 1000, edges: 8, grid: { kind: 'diamond', cellPx: 143 },
        rMinPx: 124, rMaxPx: 124, fillOpacity: 0, star: { innerScale: 0.43 },
        stroke: { enabled: true, widthPx: 3, color: '#ffd883', opacity: 1 } }
    }
  },
  ridges: {
    originalCaption: 'Warm color bands',
    also: [['Soundings', 'Blue terraces'], ['Atlas', 'Fine contour lines']],
    name: 'Thermal', caption: 'Warped contours',
    tip: 'Use 25 levels and two octaves. Raise Warp and fade the fill behind the contour lines.',
    edits: {
      backgroundColor: '#170332', colors: ['#2d1359', '#942a97', '#fa3358', '#ff7036', '#fff5a1'],
      ridges: { frequency: 2.7, smoothing: 0.92, octaves: 2, warpAmount: 1.24, levels: 25,
        lineWidthPx: 4, lineOpacity: 0.93, fillBands: { opacity: 0.15 } }
    }
  },
  'svg-patterns': {
    originalCaption: 'Scattered stars',
    also: [['Clover', 'Clover grid'], ['Portico', 'Repeating arches']],
    name: 'Frond', caption: 'Rotated leaves',
    tip: 'Replace the star with the leaf below, switch to Grid and vary the rotation by 180°.',
    edits: {
      backgroundColor: '#ffd6cd', colors: ['#c01d33', '#e64629', '#fb7144', '#842042', '#e04975'],
      svg: { renderMode: 'fill', source: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path fill="#000" d="M5 95 Q3 8 95 5 Q96 91 12 95 L69 31Z"/></svg>',
        count: 84, mode: 'grid', rMinPx: 92, rMaxPx: 126, rotateJitterDeg: 180, jitter: 0.22 }
    }
  },
  topography: {
    originalCaption: 'Island contours',
    also: [['Night Survey', 'Lines without fill'], ['Salt Flats', 'Flat color bands']],
    name: 'Karst', caption: 'Bold index lines',
    tip: 'Remove the island falloff. Add 26 levels and emphasize every fifth contour.',
    edits: {
      backgroundColor: '#271238', colors: ['#18092a', '#4939bd', '#db5cab', '#fc766a', '#fffbb9'],
      topography: { scale: 1.72, island: 0, warp: 0.82, roughness: 0.26, elevation: 0.01, spacing: 0.91,
        levels: 26, lineWidth: 3, lineOpacity: 1, lineColor: '#260637', majorEvery: 5 }
    }
  },
  triangles: {
    originalCaption: 'Low poly',
    also: [['Pennants', 'Tiled triangles'], ['Shards', 'Loose fragments']],
    name: 'Carbon', caption: 'White outlines',
    tip: 'Increase Scale to 250 px, reduce Jitter and add a white stroke against a dark palette.',
    edits: {
      backgroundColor: '#131419', colors: ['#1a1b20', '#292b31', '#262732', '#121519'],
      triangles: { scalePx: 250, jitter: 0.54, insetPx: 9, stroke: { enabled: true, color: '#fffdf8', widthPx: 4, opacity: 1 } }
    }
  },
  weave: {
    originalCaption: 'Plain weave',
    also: [['Osier', 'Paired ribbons'], ['Braid', 'Diagonal twill']],
    name: 'Reedwork', caption: 'Open chevrons',
    tip: 'Switch to Chevron, narrow the ribbons and rotate the pattern to −28°.',
    edits: {
      backgroundColor: '#18382a', colors: ['#eff7c1', '#fff8cb', '#eee5a8', '#ea8229', '#d1d958', '#dae867'],
      weave: { pattern: 'chevron', width: 0.47, spacing: 99, angleDeg: -28, depth: 0.86, trim: 0.22, scatter: 0.17 }
    }
  },
  'extruded-svg': {
    originalCaption: 'Scattered flowers',
    also: [['Red Heart', 'One metallic form'], ['Arcade', 'Glossy glyphs']],
    name: 'Slalom', caption: 'Deep metallic arcs',
    tip: 'Replace the flower with an arc and choose Metallic. Increase the extrusion depth and tilt the pieces to 44°.',
    edits: {
      backgroundColor: '#141620', colors: ['#fab24a', '#ffa04b', '#ffc483'], texture: 'metallic',
      svg: { renderMode: 'fill', source: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path fill="#000" d="M2 75 A48 48 0 0 1 98 75 H71 A21 21 0 0 0 29 75 Z"/></svg>',
        count: 29, spread: 4.2, tiltDeg: 44, extrudeDepth: 0.75, sizeMin: 1.3, sizeMax: 3.6, bevel: { size: 0.09, segments: 5 } }
    }
  },
  filaments: {
    originalCaption: 'Metallic loop',
    also: [['Slipstream', 'Thick matte strands'], ['Sirocco', 'Satin bundles']],
    name: 'Anemone', caption: 'Three loose coils',
    tip: 'Split the strands into three bundles, raise Curl and lower Stiffness. Tilt the camera to −48°.',
    edits: {
      backgroundColor: '#11072a', colors: ['#51e0ef', '#dd47f4', '#352dff'], texture: 'pearlescent',
      filaments: { density: 78, bundles: 3, spread: 1.97, bend: 0.53, curl: 0.81, thickness: 0.086,
        stiffness: 0.14, taper: 0.84, rotation: -33 }, camera: { zoom: 1.24, elevation: -48 }
    }
  },
  liquid: {
    originalCaption: 'Satin droplets',
    also: [['Quicksilver', 'Metallic ripples'], ['Gumball', 'Glossy beads']],
    name: 'Yolk', caption: 'Stretched lobes',
    tip: 'Use eleven drops, increase Attraction and lower Blend radius to keep the joins narrow.',
    edits: {
      backgroundColor: '#a62316', colors: ['#ffae00', '#ff5823', '#ff8832'], texture: 'glossy',
      liquid: { count: 11, radius: 1.62, attraction: 0.49, blendRadius: 0.43, viscosity: 0.42,
        turbulence: 0.76, rotation: -34 }, camera: { zoom: 1.21, elevation: 25 }
    }
  },
  'paper-cut': {
    originalCaption: 'Irregular cuts',
    also: [['Porcelain Moon', 'Circular opening'], ['Abyssal', 'Deep layers']],
    name: 'Rosette', caption: 'Scalloped vellum',
    tip: 'Choose Vellum, raise Layers to 12 and use eight lobes. Turn the camera straight toward the opening.',
    edits: {
      backgroundColor: '#001737', colors: ['#123476', '#165fbc', '#67c7fa', '#9cdeff', '#edf9ff'], texture: 'vellum',
      paper: { layers: 12, spacing: 0.2, aperture: 1.18, radius: 5.4, lobes: 8, variation: 0.42,
        evolution: 0.26, curl: 0.78, stretch: 1, rotation: -8 }, camera: { azimuth: 0, elevation: 0 }
    }
  },
  popsicle: {
    originalCaption: 'Glossy fan',
    also: [['Neon Script', 'Glass zigzag'], ['Color Block', 'Mirrored slabs']],
    name: 'Pomelo', caption: 'Satin helix',
    tip: 'Stack 73 shorter sticks, move the pivot close to the center and set Overhang to 12°.',
    edits: {
      backgroundColor: '#dadad1', colors: ['#ff5018', '#fdc325', '#293931', '#0f9672', '#fbf3d7'], texture: 'satin',
      stickCount: 73, stickRatio: 2.65, stickGap: 0.15, stickThickness: 0.33, stickOverhang: 12,
      rotationCenterOffsetX: 2, stickRoundness: 0.96, camera: { azimuth: 24, elevation: 32, zoom: 1.05 }
    }
  },
  prisms: {
    originalCaption: 'Stacked prisms',
    also: [['Spires', 'Metallic peaks'], ['Fruit Chews', 'Cel shading']],
    name: 'Ice Field', caption: 'Satin pyramids',
    tip: 'Tessellate square pyramids, reduce Height to 0.68 and rotate the camera almost head-on.',
    edits: {
      backgroundColor: '#254485', colors: ['#8ebfe7', '#a6ddff', '#dde6ff', '#578dbf'], texture: 'satin',
      prisms: { mode: 'tessellation', base: 'pyramidSquare', count: 56, height: 0.68,
        radius: 1.38, jitter: 0, taper: 0.06 }, camera: { elevation: 49, zoom: 1.78, azimuth: 5 }
    }
  },
  relief: {
    originalCaption: 'Metallic disc',
    also: [['Atoll', 'Matte islands'], ['Lacquer', 'Glossy repeats']],
    name: 'Celadon', caption: 'Mirrored terraces',
    tip: 'Swap the disc for a panel. Set Repeats to 3, increase the terrace count and narrow the bevel.',
    edits: {
      backgroundColor: '#09242e', colors: ['#286256', '#68a693', '#acd3b9', '#ffeddf'], texture: 'glossy',
      relief: { shape: 'panel', height: 2.35, bevel: 0.22, repeats: 3, levels: 8, scale: 1.65,
        roughness: 0.19, island: 0.38, rotation: -23 }, camera: { zoom: 1.45, elevation: -56 }
    }
  },
  sculpture: {
    originalCaption: 'Striped trefoil',
    also: [['Orrery', 'Fluted knot'], ['Undula', 'Pearl loop']],
    name: 'Rouge', caption: 'Three ribbon twists',
    tip: 'Choose Loop and Rounded rectangle, lower Thickness to 0.16 and twist three times.',
    edits: {
      backgroundColor: '#3b0720', colors: ['#ef175a'], texture: 'satin',
      sculpture: { path: 'loop', profile: 'rounded', thickness: 0.16, twist: 3, taper: 0.38, bend: 0.85,
        repeats: 2, bands: 1, rotation: 46 }, camera: { elevation: -28, zoom: 1 }
    }
  },
  sheets: {
    originalCaption: 'Cascade folds',
    also: [['Chromatic', 'Cel shading'], ['Rose', 'Radial pleats']],
    name: 'After Dark', caption: 'Rippled satin waves',
    tip: 'Switch to Wave and Satin. Stack 16 layers, add nine rim ripples and turn off the background glow.',
    edits: {
      backgroundColor: '#0a081c', colors: ['#221456', '#321e92', '#4264df', '#8eeef9'], texture: 'satin',
      sheets: { form: 'wave', layers: 16, spacing: 0.29, folds: 2, amplitude: 0.52, fluting: 0.32,
        fluteCount: 9, layerRise: 0.7, twistDeg: 25, rimLight: 0.7, sheen: 0.28, halo: 0, paletteMode: 'layers' },
      camera: { zoom: 1.27, panY: 5.85 }
    }
  },
  spheres: {
    originalCaption: 'Glossy spheres',
    also: [['Tiles', 'Rounded tiles'], ['Obsidian', 'Metallic facets']],
    name: 'Pompon', caption: 'Flat cel shading',
    tip: 'Choose Geodesic poly, set Faceting to 1 and try Cel on a smaller group of shapes.',
    edits: {
      backgroundColor: '#dfdaff', colors: ['#6d64ff', '#d284f8', '#ff4c70', '#ff9c27', '#5878ed'], texture: 'cel',
      spheres: { count: 31, shape: { kind: 'geodesicPoly', roundness: 0.1, faceting: 1 },
        radiusMin: 0.45, radiusMax: 1.74, spread: 7.5, depth: 5 }, camera: { zoom: 1.23 }
    }
  }
};
