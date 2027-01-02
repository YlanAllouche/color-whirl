# Filaments

Filaments sweeps fine tubes along a seeded flow. Each bundle follows a different current. The strands twist around that current, with rounded ends that can taper to fine points.

## Shape a loop

Open [Whorl](https://ylanallouche.github.io/color-whirl/?look=Whorl). Keep the camera, lighting and seed fixed. Follow the gold tips at the opening on the left through these four views.

![Whorl with twelve and sixty-eight strands above, then with stronger curl and lower stiffness below](filaments.webp)

1. **Top left** — Set **Density** to 12. This is the total number of strands across all bundles.
2. **Top right** — Return Density to 68. The first twelve strands stay in place as their neighbors appear.
3. **Bottom left** — Raise **Curl** from 0.04 to 0.78. The strands wind around each other while the large arc remains.
4. **Bottom right** — Lower **Stiffness** from 0.85 to 0.10. The currents take tighter turns and the thin ends sweep outward.

These are 1920 × 1080 Raster exports at seed 12, reduced for display. In All controls, click the Curl label to lock its value before randomizing the Filaments panel.

## Follow the light

- [Sirocco](https://ylanallouche.github.io/color-whirl/?look=Sirocco) uses four Satin bundles. Change **Bundles** to two to separate the warm colors. Each bundle takes the next palette color, cycling through the palette as needed. **Spread** opens the strands out from their current.
- [Slipstream](https://ylanallouche.github.io/color-whirl/?look=Slipstream) uses fewer, thicker Matte strands. Lower **Thickness** to 0.05, then increase **Taper** to narrow both ends. At zero taper the strand keeps its width up to each rounded cap.
- In [Whorl](https://ylanallouche.github.io/color-whirl/?look=Whorl), lower **Bend** toward zero to unwind the entire arc into a wave. **Rotation** turns the composition in the image plane. Orbit the camera to see the gaps between currents.

![A low view of the metallic strands crossing at different depths](filaments-angle.webp)

For this low view, reload Whorl, set Density to 112 and set camera elevation to −72°. The gradient environment and strip softbox reflect along the upper edges.

## Preview and export

Camera and lighting edits reuse the sampled geometry. Dragging keeps the same strands and silhouette as the settled frame. **Geometry quality** controls the sampling along and around each strand. The maximum is 112 strands, six bundles and 223,776 triangles. At small display sizes very thin highlights can shimmer. Check the export at full resolution or increase Thickness.

The curves can pass through each other. They do not simulate collisions or knots. Try Raster while composing, then Hybrid for soft shadows. Both modes export PNG, JPEG and WebP. Save JSON to keep the seed and settings. For a Hybrid render, pass the whole saved editor state to the CLI with `--config @look.json` so it keeps the lighting mode.
