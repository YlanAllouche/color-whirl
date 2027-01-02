# Brushed titanium

Open [Domino](https://ylanallouche.github.io/color-whirl/?look=Domino) and choose **Material → Brushed titanium**. In **All controls → Lighting**, turn on **Softbox** and choose **Window**. The wide light makes it easy to see the reflection move as you turn the brushing.

## Direction

Move **Angle** from 0° (left) to 90° (right). Follow the copper stick near the center. The marks run along each stick at 0° and across it at 90°. The reflection spreads across the grooves. At 180° the finish matches 0° again.

![Domino with lengthwise and crosswise brushing under the same Window light](materials/Domino-titanium.webp)

## Grain and detail

**Grain** controls the contrast of the scratches and how far the highlight stretches. At zero the metal looks smooth and the angle has no effect. **Detail** controls how closely the scratches are spaced. Compare 0.12 (left) with 0.88 (right). Both crops use 90° and Grain 0.75, with Domino’s seed 1073 and the same camera at 1920 × 1080.

![Full-resolution crops of broad and fine lines across the same sticks](materials/Domino-titanium-detail.webp)

## Curves and flat faces

Try 25° on [Candyfloss](https://ylanallouche.github.io/color-whirl/?look=Candyfloss) and 0° on [Citadel](https://ylanallouche.github.io/color-whirl/?look=Citadel). Both examples use Window, Grain 0.75 and Detail 0.55. Orbit the camera to see the reflection move while the grain stays on the surface.

![Angled brushing on Candyfloss spheres and straight brushing on Citadel faces](materials/Titanium-surfaces.webp)

The shader blends projections from three local planes so it also works on meshes without texture coordinates. The direction can change at hard edges and softens near poles. The grain scales with the object. Fine scratches fade when they become smaller than a pixel, so inspect a full-size export for the closest comparison.

## Recipes and output

Set `"texture": "titanium"` in a 3D recipe. The optional `textureParams.titanium` object defaults to `{ "angle": 0, "grain": 0.75, "detail": 0.55 }`. Angle runs from 0 to 180 degrees. Grain and Detail run from 0 to 1. The picker remembers adjustments when switching finishes and preserves palette overrides, geometry, camera, seed and lighting. Window is a separate lighting choice. Existing recipes keep their original finish.

Use Raster, Hybrid or Sheets path lighting for the surface shader. The separate GPU path preview can approximate the metal and omit the scratches. Simplified SVG omits the finish.
