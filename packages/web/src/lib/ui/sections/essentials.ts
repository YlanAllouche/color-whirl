import { gridControls, grids } from '../inspector/generator/moire';
import { packingControls } from '../inspector/generator/packingControls';
import { weaveControls } from '../inspector/generator/weaveControls';
import { topographyControls } from '../inspector/generator/topographyControls';
import { liquidControls } from '../inspector/generator/liquidControls';
import { sculptureControls } from '../inspector/generator/sculptureControls';
import { reliefControls } from '../inspector/generator/reliefControls';
import { filamentsControls } from '../inspector/generator/filamentsControls';
import { paperControls } from '../inspector/generator/paperControls';
import { fluidInkControls } from '../inspector/generator/fluidInk';
import type { WallpaperConfig } from '@wallpaper-maker/core';

// Bind to the live fields used by the full inspector. Nothing is rescaled or
// written until the user moves that particular control.
function range<T extends object, K extends keyof T>(object: T, key: K, label: string, min: number, max: number, step = 1) {
  return { label, min, max, step,
    get value() { return Number(object[key]); },
    set value(value: number) { object[key] = value as T[K]; }
  };
}

export function controls(c: WallpaperConfig) {
  switch (c.type) {
    case 'liquid3d': return liquidControls.filter(control => control.key !== 'rotation').map(({ key, label, min, max, step }) =>
      range(c.liquid, key, label, min, max, step));
    case 'relief3d': return reliefControls.filter(control => control.quick).map(({ key, label, min, max, step }) =>
      range(c.relief, key, label, min, max, step));
    case 'filaments3d': return filamentsControls.filter(control => control.quick).map(({ key, label, min, max, step }) =>
      range(c.filaments, key, label, min, max, step));
    case 'sculpture3d': return sculptureControls.filter(control => control.key !== 'rotation').map(({ key, label, min, max, step }) =>
      range(c.sculpture, key, label, min, max, step));
    case 'papercut3d': return paperControls.filter(control => control.quick).map(({ key, label, min, max, step }) =>
      range(c.paper, key, label, min, max, step));
    case 'sheets3d': {
      const s = c.sheets;
      return [
        range(s, 'layers', 'Layers', 1, 24), range(s, 'amplitude', 'Fold depth', 0, 1, .01),
        range(s, 'twistDeg', 'Twist', -180, 180), range(s, 'layerRise', 'Layer rise', -3, 3, .05),
        range(s, 'fluting', 'Rim ripples', 0, 1, .01),
        ...(s.fluting ? [range(s, 'fluteCount', 'Ripple count', 2, 28)] : []),
        range(s, 'occlusion', 'Fold shadows', 0, 1, .01), range(s, 'sheen', 'Sheen', 0, 1, .01)
      ];
    }
    case 'popsicle': return [
      range(c,'stickCount','Sticks',1,80), range(c,'stickOverhang','Turn per stick',-180,180),
      range(c,'stickRatio','Length',1,12,.1), range(c,'stickThickness','Thickness',.05,2,.05),
      range(c,'stickRoundness','Roundness',0,1,.01), range(c,'stickGap','Gap',0,1,.01)
    ];
    case 'spheres3d': return [
      range(c.spheres,'count','Objects',1,400), range(c.spheres,'radiusMax','Largest radius',c.spheres.radiusMin,3,.01),
      range(c.spheres,'spread','Spread',1,15,.1), range(c.spheres,'depth','Depth',0,12,.1),
      ...(c.spheres.shape.kind === 'uvSphere' ? [] : [range(c.spheres.shape,'roundness','Roundness',0,1,.01)])
    ];
    case 'triangles3d': return [
      range(c.prisms,'count','Objects',1,500), range(c.prisms,'radius','Radius',.05,2,.01),
      range(c.prisms,'height','Height',.05,5,.05), range(c.prisms,'spread','Spread',1,14,.1), range(c.prisms,'jitter','Scatter',0,1,.01)
    ];
    case 'svg3d': return [
      range(c.svg,'count','Copies',1,300), range(c.svg,'sizeMax','Largest copy',c.svg.sizeMin,5,.05),
      range(c.svg,'extrudeDepth','Thickness',.01,2,.01), range(c.svg,'tiltDeg','Tilt',0,80),
      range(c.svg,'rotateJitterDeg','Rotation variation',0,360)
    ];
    case 'bands2d': return [
      range(c.bands,'angleDeg','Angle',-180,180), range(c.bands,'bandWidthPx','Width',1,320),
      range(c.bands,'gapPx','Gap',0,180), range(c.bands,'jitterPx','Variation',0,160),
      ...(c.bands.mode === 'straight' ? [] : [
        range(c.bands[c.bands.mode],'amplitudePx','Amplitude',0,300),
        range(c.bands[c.bands.mode],'wavelengthPx','Wavelength',40,1600)
      ])
    ];
    case 'flowlines2d': return [
      range(c.flowlines,'vortex','Vortex',0,1,.01),
      ...(c.flowlines.vortex ? [range(c.flowlines,'spiralDeg','Spiral angle',-90,90)] : []),
      range(c.flowlines,'frequency','Frequency',.05,12,.05), range(c.flowlines,'spacingPx','Spacing',2,40),
      range(c.flowlines.stroke,'widthPx','Line width',.05,12,.05), range(c.flowlines,'maxSteps','Line length',20,1200,10)
    ];
    case 'diamondgrid2d': return [
      range(c.diamondgrid,'tileWidthPx','Width',8,340), range(c.diamondgrid,'tileHeightPx','Height',8,340),
      range(c.diamondgrid,'marginPx','Gap',0,32), range(c.diamondgrid,'sizeVariance','Size variation',0,1,.01),
      ...(c.diamondgrid.bevel.enabled ? [range(c.diamondgrid.bevel,'amount','Bevel',0,1,.01)] : [])
    ];
    case 'circles2d': return [
      range(c.circles,'count','Circles',1,600), range(c.circles,'rMaxPx','Largest radius',c.circles.rMinPx,500),
      range(c.circles,'fillOpacity','Opacity',0,1,.01),
      ...(c.circles.croissant.enabled ? [range(c.circles.croissant,'offset','Crescent offset',0,1,.01)] : [])
    ];
    case 'svg2d': return [
      range(c.svg,'count','Copies',1,500), range(c.svg,'rMaxPx','Largest radius',c.svg.rMinPx,410),
      range(c.svg,'rotateJitterDeg','Rotation variation',0,360), range(c.svg,'fillOpacity','Opacity',0,1,.01)
    ];
    case 'polygon2d': return [
      range(c.polygons,'edges',c.polygons.shape === 'star' ? 'Points' : 'Sides',3,24),
      c.polygons.mode === 'grid' ? range(c.polygons.grid,'cellPx','Cell size',24,450) : range(c.polygons,'count','Shapes',1,450),
      range(c.polygons,'rMaxPx','Largest radius',c.polygons.rMinPx,500), range(c.polygons,'rotateJitterDeg','Rotation variation',0,180),
      range(c.polygons,'fillOpacity','Opacity',0,1,.01)
    ];
    case 'triangles2d': return [
      range(c.triangles,'scalePx','Size',12,500), range(c.triangles,'jitter','Variation',0,1,.01),
      range(c.triangles,'insetPx','Inset',0,50), range(c.triangles,'fillOpacity','Opacity',0,1,.01)
    ];
    case 'hexgrid2d': return [
      range(c.hexgrid,'radiusPx','Radius',5,240), range(c.hexgrid,'marginPx','Gap',0,40),
      ...(c.hexgrid.grouping.mode === 'none' ? [] : [range(c.hexgrid.grouping,'strength','Grouping',0,1,.01)]),
      ...(c.hexgrid.effect.kind === 'none' ? [] : [range(c.hexgrid.effect,'amount','Surface effect',0,1,.01)]),
      range(c.hexgrid,'fillOpacity','Opacity',0,1,.01)
    ];
    case 'packing2d': return packingControls(c.packing).map(({ key, label, min, max, step }) =>
      range(c.packing, key, label, min, max, step));
    case 'weave2d': return weaveControls.map(({ key, label, min, max, step }) =>
      range(c.weave, key, label, min, max, step));
    case 'topography2d': return topographyControls.filter(control => control.quick).map(({ key, label, min, max, step }) =>
      range(c.topography, key, label, min, max, step));
    case 'moire2d': return [
      ...grids.flatMap(id => gridControls.map(({ key, label, min, max, step }) =>
        range(c.moire[id], key, label + ' ' + id.toUpperCase(), min, max, step))),
      range(c.moire, 'detail', 'Grid detail', 0, 1, 0.01)
    ];
    case 'fluidink2d': return fluidInkControls.map(({ key, label, min, max, step }) =>
      range(c.fluidInk, key, label, min, max, step));
    case 'ridges2d': return [
      range(c.ridges,'levels','Contours',2,60), range(c.ridges,'frequency','Frequency',.1,9,.05),
      range(c.ridges,'warpAmount','Warp',0,3,.01), range(c.ridges,'lineWidthPx','Line width',.1,8,.1),
      range(c.ridges,'lineOpacity','Line opacity',0,1,.01)
    ];
  }
}
