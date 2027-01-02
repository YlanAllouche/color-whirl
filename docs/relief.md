# Relief

Relief cuts a seeded Topography height field into a solid panel or disc. Orbit down to see each terrace rise above the last. A continuous wall follows the cut edge all the way around to a flat back.

## Three starting points

- [Atoll](https://ylanallouche.github.io/color-whirl/?look=Atoll) fills the frame with matte sand and lagoon colors. Keep the seed fixed and slide **Elevation** slowly to watch the warm islands grow or disappear. Zoom out to reveal the rectangular panel.
- [Aureus](https://ylanallouche.github.io/color-whirl/?look=Aureus) uses a disc, a strong **Island** bias and a metallic finish. Lower the camera until the rim is visible. Rotate the gradient environment to move reflections across the steps without moving the object.
- [Lacquer](https://ylanallouche.github.io/color-whirl/?look=Lacquer) catches narrow highlights in a glossy red pattern. Change **Repeats** from four to two, then widen **Bevel** to soften the pockets. Lock the bevel before randomizing the Relief panel to keep that edge treatment.

## Reading the silhouette

![One metallic disc seen at a low angle, first shallow, then raised, then raised with a wide bevel](relief.webp)

Start from Aureus and set camera elevation to −63°, zoom to 1.6 and both pan values to zero. Keep the camera and lights fixed.

| View | Relief height | Bevel | What to look for |
| --- | ---: | ---: | --- |
| Left | 0.25 | 0.13 | A shallow impression above the backing |
| Center | 2.60 | 0.13 | Steep risers and a raised outer silhouette |
| Right | 2.60 | 0.94 | Broad highlights rolling over the same contours |

**Relief height** controls the total available rise. Zero keeps the colored bands and solid backing. **Terraces** sets the number of rises across the field. Some can fall outside the visible area. Colors advance from low to high, cycling through the palette. The first color also covers the sides and back. **Bevel** controls how much of each step is slope. Even at zero, a narrow shoulder keeps the surface continuous.

**Repeats** at one uses the original terrain coordinates. Two through four mirror the motif across both axes and ease the turns at each join. **Rotation** turns the whole object in its plane.

## Shaping and lighting the terrain

Raise **Terrain scale** for larger forms. **Roughness** adds fine detail, **Warp** bends the contours and **Island** pushes the perimeter down relative to the center. **Elevation** shifts the field through the terrace thresholds. Camera elevation changes the viewing angle independently.

Try a light from the side to read the slopes. Use Raster for quick adjustments and Hybrid for softer shadows. Dense repeats, rough terrain and narrow metallic bevels can show fine aliasing at grazing angles. Raise geometry quality or reduce roughness and let the preview settle before judging the final render.

Relief shares its material and Studio controls with [Undula](https://ylanallouche.github.io/color-whirl/?look=Undula). This Sculpture comparison keeps the shape, palette, camera and backdrop fixed. From left to right, compare Matte, Vellum and Vellum with the gradient rotated 125°. Follow the light along the crossing curves.

![Undula in Matte, Vellum and Vellum under a rotated gradient](relief-studio.webp)

## Save and export

Save JSON to keep the seed, terrain and camera. Reopen it in a Relief-capable editor or pass the saved file to the matching CLI with `--config @look.json`. Keep the saved editor state wrapper for Hybrid. Raster and Hybrid support PNG, JPEG and WebP. Relief has no SVG or path-traced mode. Existing looks need no conversion.
