# Surface effects

Open **All controls** and search for the effect. The available panels depend on the shape. Keep the seed fixed while comparing changes.

## Carve

On Circles, Polygons, Triangles, Popsicle, Spheres and Prisms, carve away overlaps between colors. In **One-way**, higher weights cut lower ones. **Two-way** cuts both. Start with two colors. Carving supports up to eight.

**Margin** widens the gap. Choose a soft edge and increase **Feather** for a gradual transition. On supported 3D shapes, try **Walls + Cap** and adjust the depth multiplier to close the cut.

## Outlines

On [Domino](https://ylanallouche.github.io/color-whirl/?look=Domino), Spheres, Prisms or Extruded SVG, pick an outline color. Raise **Thickness** until the silhouette reads clearly, then ease back **Opacity**.

## Popsicle edges

- Tint the sides independently. **Tint amount** blends the color. **Material amount** blends the side finish. Adjust roughness, metalness, clearcoat and environment intensity to change its reflection.
- **Grazing** adds or mixes a color at shallow angles. Strength sets brightness, width and power shape the transition, and noise breaks up the edge.
- Try **Hollow** to open the center. **Seam** and **Band** each have color, opacity, width, noise and an emissive intensity for a luminous edge.

## Bubbles

Try [Spheres](spheres.md) or [Popsicle](popsicle.md). Choose through holes or caps and toggle the interior to inspect the inside wall. **Frequency** sets repetition, **Variance** disrupts it and **Samples** changes the number of candidates.

Set minimum and maximum radius, then adjust softness and wall thickness. Change **Seed offset** to rearrange holes without moving the shapes.

## Voronoi

Choose cells or edges. **Object** space follows each shape. **World** space carries the pattern across shapes. Scale sets cell size and seed offset moves the pattern.

- Set amount, edge width and softness. Use the color mode, tint and strength to color the cells.
- Adjust roughness for broken reflections. Normal strength and scale give the impression of relief.
- **Crackle** adds finer fractures. **Nucleus** adds a center spot with its own size, softness, strength and color.

## Emission and bloom

Choose a palette color for **Emission** and raise its intensity. Enable **Bloom** for a halo. Lower **Threshold** to catch more highlights. **Radius** spreads the glow and **Strength** makes it brighter.
