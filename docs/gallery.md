# Exploring ColorWhirl

[Open Cobalt](https://ylanallouche.github.io/color-whirl/?look=Cobalt) in the editor. Click **Gallery** to browse looks across all generators. Star anything you want to revisit on this device.

## A five-minute tour

1. **Make a new fold.** Start with [Cobalt](https://ylanallouche.github.io/color-whirl/?look=Cobalt). Raise **Rim ripples** to 0.35, choose a **Ripple count** of 9, and lower **Layer rise** to −1.5. Return to the gallery and try [Reef](https://ylanallouche.github.io/color-whirl/?look=Reef) for a more pronounced effect. [Silk](https://ylanallouche.github.io/color-whirl/?look=Silk) shows the same controls on an open wave.
2. **Borrow a color scheme.** Start with [Carnation](https://ylanallouche.github.io/color-whirl/?look=Carnation). In Gallery, set **Apply** to **Colors only** before choosing [Dunes](https://ylanallouche.github.io/color-whirl/?look=Dunes). For the inverse, select **Keep my colors** and pick a different shape. Both options include the background. Material, rim and stroke accents can still have their own colors.
3. **Turn currents into rings.** Open [Nautilus](https://ylanallouche.github.io/color-whirl/?look=Nautilus). Move **Vortex** between 0 and 1 to blend irregular flow with circular motion. Set **Spiral angle** near 0° for rings, then move toward ±90° for spokes. Try [Corona](https://ylanallouche.github.io/color-whirl/?look=Corona) for short streaks.
4. **Change the finish.** Open [Candyfloss](https://ylanallouche.github.io/color-whirl/?look=Candyfloss) and switch the material between Glossy, Metallic and Cel. Compare with [Obsidian](https://ylanallouche.github.io/color-whirl/?look=Obsidian). Drag to orbit. The buttons below the canvas work without dragging.
5. **Keep a version.** Use **Save JSON** for the editable settings or **Export** for the wallpaper. Load a file through **Gallery → Open JSON**. Gallery picks keep your current canvas size. File import restores the saved dimensions. Stars remember built-in looks, so save the JSON of any edits you want to keep.

## Satin on 3D shapes

Choose **Material → Satin** in Essentials or All controls. **Stretch** changes the highlight from round at 0 to elongated at 1. **Direction** turns it through 180° relative to the surface. Try 0° and 90° on the right crest of [Cobalt](https://ylanallouche.github.io/color-whirl/?look=Cobalt) or the rounded edges of [Sorbet](https://ylanallouche.github.io/color-whirl/?look=Sorbet). Flat faces catch a more even sheen. Each face follows its own texture coordinates, so the direction can change at a seam.

Both comparisons show the original Matte on the left and Satin at 0.8 stretch and 0° on the right. Each pair uses the same camera, palette, lights and seed at 1920 × 1080 in Raster.

![Cobalt, seed 15. Satin spreads a soft highlight across the upper folds.](materials/Cobalt.webp)

![Sorbet, seed 1036. Satin catches light along the bevels of the sticks.](materials/Sorbet.webp)

The picker keeps per-color material overrides and remembers your adjustments when you switch finishes. Old recipes keep their existing material. To try Satin in a recipe, change only `"texture": "matte"` to `"texture": "satin"`. Optional `textureParams.satin` settings are `{ "strength": 0.8, "direction": 0 }` by default. Randomize keeps its previous choices. Lock Material in All controls to keep Satin during randomization.

Use Raster, Sheets path lighting or Hybrid for matching raster exports. The separate GPU path preview on other 3D shapes can approximate the finish. Simplified SVG export omits it.

## Vellum

Open [Petals](https://ylanallouche.github.io/color-whirl/?look=Petals) and choose **Material → Vellum**. In **All controls → Lighting**, enable **Softbox**, choose **Window** and move **Azimuth** to −135° to light the flowers from behind. Orbit around the overlapping petals. The broad faces pick up the light and the thicker-looking edges stay darker.

- **Diffusion** controls how much light reaches the front from behind and wraps around the edges. Compare 0 and 0.9 under the same rear panel.
- **Fibers** adjusts the contrast of the fine paper strands. Set it to 0 for smooth paper. Inspect the exported PNG at full size for the finest detail.

Both pairs compare Matte on the left with Vellum at its defaults on the right. They use the same rear Window setting and fixed cameras at 1920 × 1080, reduced for display. In Petals (seed 1406), follow the coral flowers where they overlap the cream ones.

![Petals under a rear softbox. Vellum gives the overlapping flowers softer colors and fine fibers.](materials/Petals-vellum.webp)

In [Papaya](https://ylanallouche.github.io/color-whirl/?look=Papaya) (seed 245), compare the purple outer layers and the yellow wall around the opening.

![Papaya under the same rear softbox. The paper layers brighten while the edges retain their depth.](materials/Papaya-vellum.webp)

Set `"texture": "vellum"` in a 3D recipe. The optional `textureParams.vellum` block defaults to `{ "diffusion": 0.7, "fibers": 0.5 }`. Both controls range from 0 to 1. Existing recipes keep their finishes. For SVG 3D recipes with a softbox enabled, the panel now faces the artwork correctly for every finish. Previously the vertical flip reversed the panel too.

Vellum approximates transmission by shading the paper with light from both sides. It keeps the original opacity and depth order, so a hidden layer cannot be seen through solid paper. It does not trace thickness, refraction or colored shadows through a stack. Fibers follow the surface across texture seams and fade below pixel size. Raster, Hybrid and Sheets path lighting use this shading. The separate GPU path preview and simplified SVG exports omit it.

## Pearlescent finish

Open [Candyfloss](https://ylanallouche.github.io/color-whirl/?look=Candyfloss), choose **Material → Pearlescent** and orbit under fixed lights. The fronts of the spheres keep more of their base color. As the surface turns away, a violet tint shifts toward aqua. Try these controls in Essentials or All controls.

- **Color shift** sets how far the hue travels from face to edge. Try −210° for warm gold or 0° for a neutral sheen.
- **Strength** blends in the pearl color and reflection. At 0 the surface keeps a plain, soft highlight.
- **Softness** broadens the highlight and softens the color transition. Try 0.2 and 0.8 on the same fold.

Both pairs are 1920 × 1080 Raster exports reduced for display. Only the material changes within each pair. Candyfloss uses its saved lights and seed 1147, with Glossy on the left and Pearlescent on the right.

![Candyfloss with sharp white highlights on the left and soft violet and aqua edges on the right.](materials/Candyfloss-pearl.webp)

For a single-color comparison, open [Cobalt](https://ylanallouche.github.io/color-whirl/?look=Cobalt) and select **Moonrise** under **Lighting → Studio presets**. Both views below use Moonrise and seed 15. Compare Matte on the left with Pearlescent on the right.

![Cobalt under Moonrise, with pink and violet highlights following the blue folds on the right.](materials/Cobalt-pearl.webp)

Set `"texture": "pearlescent"` in a 3D recipe. The optional `textureParams.pearlescent` block defaults to `{ "shift": 180, "strength": 0.75, "softness": 0.5 }`. Older recipes keep their original finish. Per-color overrides still take priority. Switching finishes retains your adjustments.

This is an artistic approximation of pearl luster. Flat faces show less variation than curves. Raster, Hybrid and Sheets path lighting shade the finish at full surface resolution. Diffuse bounces use the base palette. The separate GPU path preview and simplified SVG exports omit the angle-dependent tint.

## Moiré

Open [Tidal Light](https://ylanallouche.github.io/color-whirl/?look=Tidal%20Light). The two grids have almost the same spacing and orientation. Where their lines drift into alignment, a much wider band appears. Lower **Grid detail** to 0 to isolate these bands, then raise it to reveal the fine lines again.

- **Pitch** measures the spacing in a frame with a 1080-unit short side. Try 14 on both grids, then move B from 14 to 15 in tenths. Closer pitches generally make wider bands. The pattern keeps its proportions at the same aspect ratio.
- **Phase** shifts one grid by a fraction of its spacing. Move B from 0 to 1 for a complete cycle. On [Gingham](https://ylanallouche.github.io/color-whirl/?look=Gingham), the mesh shifts along both axes.
- **Angle** rotates each grid independently. In [Sundial](https://ylanallouche.github.io/color-whirl/?look=Sundial), the ring centers orbit the common origin. Move B from 40° toward A at 25° and watch the fan close.
- Mix patterns with [Crossfade](https://ylanallouche.github.io/color-whirl/?look=Crossfade). Switch B from Waves to Lines to straighten the interference bands. The seed controls placement and the bends in Waves.

![Tidal Light at three sampling resolutions](moire.webp)

These 320 × 180 center crops show seed 1 at 320 × 180, 960 × 540 and 1920 × 1080 from left to right. Fine lines fade as they approach the pixel limit. The broad bands stay visible because the renderer filters their frequencies separately. Equal grids can produce a uniform color when their lines are too fine to resolve.

While dragging, Moiré uses a small preview. After you pause, it samples at display density up to the recipe dimensions and a 4K pixel budget. Export draws at the requested resolution in strips. View the PNG at 100% to judge fine lines, since resizing or lossy compression can introduce additional patterns. The new `moire2d` recipes support PNG, JPEG and WebP and require a version that recognizes this type.

## Topography

Start with [Highwater](https://ylanallouche.github.io/color-whirl/?look=Highwater). The swatches run from low ground to summits. Change **Elevation** to move the landscape through those colors without moving its peaks. **Terrain scale** zooms the terrain around the center. Increase **Ruggedness** to break up the edges or try **Warp** in All controls for broader bends.

- [Skerries](https://ylanallouche.github.io/color-whirl/?look=Skerries) shows separate islands and a lake. Lower **Island falloff** to lift the coastline near the edges of the frame. Raise Elevation from −0.31 to −0.15 to narrow the lake and join the small islands on the right.
- [Salt Flats](https://ylanallouche.github.io/color-whirl/?look=Salt%20Flats) uses eight broad terraces. Raise **Levels** to 24 to subdivide the same elevation range. **Spacing** sets the total range around the midpoint. At 24 levels and 0.72 spacing, each step is 0.03 elevation units. Some heights may fall outside the frame.
- [Night Survey](https://ylanallouche.github.io/color-whirl/?look=Night%20Survey) uses only lines. Under **All controls**, **Major every** thickens each sixth contour here. Set it to 0 for uniform widths. Turn off **Palette lines** to choose one line color. Raise **Band color** to bring back the fills.

![Skerries at −0.31 and −0.15 elevation](topography.webp)

Skerries at −0.31 on the left and −0.15 on the right. Both use seed 130 and the same 1920 × 1080 frame.

Topography uses a seeded height field. A change of seed redraws the terrain. With the same seed and aspect ratio, the contour paths and relative line widths stay fixed across resolutions. Dragging uses a coarser grid. Let the preview settle before comparing fine islands. The grid can miss features smaller than a sample cell, especially on extreme panoramas. Use SVG for scalable paths or PNG for a lossless raster. JPEG and WebP are also available. Older builds do not recognize `topography2d`.

## Fluid Ink

Start with [Malachite](https://ylanallouche.github.io/color-whirl/?look=Malachite). Set **Swirl** to 0 to see the original ribbons of dye. Raise it to 0.73 and advance **Flow steps** one at a time to fold the ribbons around successive vortices. **Scale** zooms in around the center. Change the seed to move the vortices.

- For fine marble veins, keep **Mixing** below 0.2. Move a pale swatch between dark colors to pick out the folds.
- For a translucent wash, try [Petal Mist](https://ylanallouche.github.io/color-whirl/?look=Petal%20Mist). Mixing near 0.9 softens the borders and brings the background through the dye.
- For colorful currents, open [Riptide](https://ylanallouche.github.io/color-whirl/?look=Riptide). Reduce Flow steps from 24 to 8 to see how the larger shapes formed.

The same seed and settings place the dye in the same coordinates at any resolution with the same aspect ratio. Dragging uses up to 57,600 samples. The settled preview and raster export use up to 8,294,400 samples and 8,192 per side. Larger exports scale this image to the requested dimensions. Very tight folds blend together below pixel size. The renderer backtracks through a sequence of vortices and blends the initial pigments procedurally. It does not simulate physical diffusion.

Save the plain JSON and run `pnpm cli --config @Malachite.json --output Malachite.png` to render it again. Fluid Ink supports PNG, JPEG and WebP. Older builds do not recognize the new `fluidink2d` recipe type.

## Studio lighting

In **All controls → Lighting**, try **Afterglow** on [Candyfloss](https://ylanallouche.github.io/color-whirl/?look=Candyfloss) and [Citadel](https://ylanallouche.github.io/color-whirl/?look=Citadel). Look for cool edges on the spheres and warm faces on the prisms. **Moonrise** pairs a cool key with a gold rim. **Lagoon** adds a mint key and pink rim. **Neutral** restores the original light colors and turns off the studio rim. All four presets leave the palette, materials, geometry, seed, camera, output size, environment, light position, main intensity and sample count alone.

![Neutral on the left and Afterglow on the right. Candyfloss in Raster and Hybrid, followed by Citadel in Raster and Hybrid.](studio.webp)

The comparisons use **Neutral** on the left and **Afterglow** on the right. Each pair of rows shows Raster first and Hybrid second. The CLI rendered the saved 1920 × 1080 recipes with their original cameras and seeds (1147 and 1258). The image above is reduced for display.

- Pick **Key**, **Fill** or **Rim** to edit one light. Changing the rim color switches it on if needed. Rim strength is a multiple of the main intensity. Click a label to lock that setting during randomization. Save JSON to keep custom combinations.
- Plain recipes and the recipe under `c` in v1 states accept three optional sRGB hex colors under `lighting`. For Afterglow, add `"keyColor": "#ff9161", "fillColor": "#a787ff", "rimColor": "#52dcff", "rimStrength": 1.3` alongside the existing lighting fields. Older recipes use a white key and fill. Rim strength ranges from 0 to 2 and defaults to 1 with a rim color or 0 without one. Paper Cut uses a single key by default, so white turns its fill off. Popsicle's web renderer retains its historical white accent when the studio rim is off.
- These directional lights move with the key position. The fill comes from the opposite side and the rim comes from behind. Only the key casts raster shadows. Hybrid and Sheets diffuse tracing tint the broad key source and keep ambient light neutral. Fill and rim contribute through direct shading only. Hybrid uses one visibility estimate across all three lights. Materials, environment reflections and tone mapping affect the visible color. SVG export omits studio lighting.

## Softboxes

In **All controls → Lighting**, enable **Softbox** on [Candyfloss](https://ylanallouche.github.io/color-whirl/?look=Candyfloss). **Window** puts a vertical reflection on the left. **Strip** gives a narrow diagonal reflection from the right. **Canopy** spreads light from above. Presets change only the panel. Switch it off to compare, then back on to recall your adjustments. Click the Softbox label to lock the panel during randomization.

![Softbox off, Window size 5, and Window size 12 at fixed power. Candyfloss in Glossy and Satin, then Citadel in Matte and Satin.](softbox.webp)

From left to right, each row shows **Off**, **Window at size 5** and **Window at size 12**. The two lit columns keep power at 2 and softness at 40%. Candyfloss (seed 1147) shows Glossy in Raster and Satin in Hybrid. Citadel (seed 1258) shows Matte in Hybrid and Satin in Raster. Each row uses the saved camera and palette at 1920 × 1080. Hybrid uses 24 samples. Look for the broader reflection on the upper left sphere. Citadel’s flat faces show a subtler shift in brightness.

- **Shape** sets the long-to-short side ratio. **Size** sets the long side in scene units. **Rotation** turns the panel in its plane. **Azimuth** moves it around the scene from +Z toward +X and **Elevation** moves it above or below the horizon. It faces the origin from 16 units away.
- **Power** is independent of main intensity. The panel borrows the key color. **Softness** redistributes up to 90% of the power to a concentric rectangle twice as wide and tall. Total emitted power stays fixed as you resize. Two overlapping reflections can be visible on polished surfaces.
- **Raster, Hybrid and Sheets** use Three.js rectangular area lights for direct shading. The panel casts no shadow in these modes and does not enter the diffuse trace. Existing key shadows keep their edges and Hybrid still applies shared visibility. The area-light approximation uses roughness without Satin’s directional stretch, which still affects other lighting. Cel surfaces ignore the panel. The separate GPU path preview samples emitters differently and may show different shadows. It remains preview-only. SVG omits lighting.
- **Cost** includes two rectangular light evaluations per shaded fragment on supported surfaces. Three.js lookup tables ship with the renderer and initialize on first use. Switching the panel on or off can compile a shader variant. Adjusting an active panel reuses the Raster and Hybrid scene and the existing diffuse solution.

Old JSON omits `lighting.softbox`. Add `"softbox": { "enabled": true }` inside `lighting` for Window. Save JSON stores the settings directly in plain recipes or under `c.lighting.softbox` in a v1 state. Reopen the file or run `pnpm cli --config @studio.json --output studio.png`. Older builds ignore the panel.

## Gradient environments

In **All controls → Global → Render**, enable **Environment (Reflections)** and set **Env Style** to **Gradient**. Try **Aurora** on [Candyfloss](https://ylanallouche.github.io/color-whirl/?look=Candyfloss), then move **Env Rotation** from 0° to 150°. Watch the brightest part of each sphere move while the dark gaps stay the same color. Use **Tilt** to raise or lower the horizon and **Env Intensity** to adjust the whole light. The backdrop still comes from `backgroundColor`.

![Studio, Aurora at 0° and 150°, and Ember on Candyfloss and Citadel. Each pair shows the original finish and Pearl with a Window softbox.](gradient-environments.webp)

Each row holds the saved seed, manual camera, palette and 1920 × 1080 resolution fixed. The first row for each look uses its original finish in Raster. The second uses Pearl with the Window softbox in 24-sample Hybrid. Both middle columns use the same Aurora colors, tilt and intensity (1.2). Compare the broad highlight on Candyfloss (seed 1147) and the changing face colors on Citadel (seed 1258).

- **Aurora**, **Ember** and **Linen** change sky, horizon, ground and tilt together. Edit any stop independently. Presets leave rotation, intensity, softboxes, direct lights and materials alone. Switching styles retains your gradient. Lock **Env Style** to keep it selected during randomization.
- **Lighting model.** Three linear-light color bands blend across a 256 × 128 half-float panorama. A broad, brighter region near the horizon gives rotation a visible direction. This approximates distant light without local parallax or cast shadows. Cel surfaces ignore reflections. Bloom can spill across silhouette edges.
- **Raster, Hybrid and Sheets** use prefiltered environment lighting on the visible surfaces. Hybrid and Sheets approximate bounced environment light with a neutral ambient term. Changing a stop rebuilds the panorama and its reflection filter. Tilt and rotation reuse both. All three edits redraw the surface without retracing. Changing intensity or toggling the environment changes traced ambient and can restart the worker. The separate GPU path preview samples the panorama directly and restarts accumulation. It remains preview-only. SVG omits lighting.
- **Recipes.** Existing styles and defaults are unchanged. Set `environment.style` to `"gradient"` on an enabled environment for Aurora. Optional `environment.gradient` holds `sky`, `horizon`, `ground` as six-digit hex colors and `tilt` in degrees from −90 to 90. Rotation and intensity stay on `environment`. Save JSON and run `pnpm cli --config @studio.json --output studio.png` to reproduce the export.

## Path traced lighting for Sheets

Open [Pearl](https://ylanallouche.github.io/color-whirl/?look=Pearl&mode=path), [Cobalt](https://ylanallouche.github.io/color-whirl/?look=Cobalt&mode=path) or [Prism](https://ylanallouche.github.io/color-whirl/?look=Prism&mode=path). Switch **Lighting** in Essentials or **Render → Mode** in All controls. Try moving the light across the stack, then look inside the lower bend. Prism makes it easier to see light picking up color from nearby sheets.

- **Light samples** sets the number of paths per lighting point on each side. Use 8 to explore, 24 for a first render and 64 or 128 to reduce variation in soft shadows. The preview draws immediately and refines after you pause. More samples take longer. The counter disappears when the preview finishes.
- **Roughness** spreads out highlights on physical materials. Try 0.25 for a glossy surface or 0.8 for a softer one. Cel uses its own shading.
- **Thickness** controls the rim width, spacing reserved for the material and light absorption. **Translucency** lets diffuse light through from the opposite side. Try 0.005 thickness with 0.6 translucency on Pearl. Opacity separately controls how much of the next sheet is visible.
- **Export** uses the chosen sample count and requested resolution. It can share an in-progress calculation with the preview. Cancel the export from the progress indicator. The camera, crop, finish and output dimensions can reuse completed lighting.
- **Save JSON** in this mode writes the v1 editor state with the recipe under `c` and `m` set to `path`. Open it through the gallery or render it with `pnpm cli --config @Pearl.json --output Pearl.png`. Existing plain recipes open in Raster. The gallery's original JSON files stay unchanged.

The renderer traces diffuse light paths with up to two additional surface bounces on a smaller mesh in a background worker. **Keep layer order** separates the swept layers on this lighting mesh. The full-resolution surface, specular highlights, rim and bloom still use the raster renderer. Thickness models a thin material without extruding a solid shell. Tight twists can still produce self-intersections. Preview and export share the same lighting model.

## Hybrid lighting for the other 3D generators

Open [Candyfloss](https://ylanallouche.github.io/color-whirl/?look=Candyfloss&mode=hybrid) and switch **Lighting** between Raster and Hybrid. Watch the shadows where the spheres overlap. Try [Citadel](https://ylanallouche.github.io/color-whirl/?look=Citadel&mode=hybrid) for reflected color on flat walls, [Sorbet](https://ylanallouche.github.io/color-whirl/?look=Sorbet&mode=hybrid) for the gaps between sticks and [Petals](https://ylanallouche.github.io/color-whirl/?look=Petals&mode=hybrid) for overlapping extrusions.

**Hybrid** traces soft shadows and up to two diffuse bounces on a grid of visible points. The camera determines which points are visible, so orbiting starts a new calculation when you pause. The full-resolution renderer draws silhouettes, highlights and surface textures. **Shadows** toggles the darkening while keeping reflected color. Details smaller than the sampling grid can miss some shading. Glass, reflective surfaces and shader-only carving use approximations in the light calculation.

Try **8** light samples for quick edits, **24** for the default render or **64** and **128** for smoother shading. The preview and PNG, JPEG or WebP export can share the same calculation. The separate GPU path tracer on Spheres, Prisms, Popsicle and Extruded SVG is preview-only. Their SVG export remains a simplified vector image.

**Save JSON** keeps Hybrid in the v1 editor state with `m` set to `hybrid`. Open the file through Gallery or run `pnpm cli --config @Candyfloss.json --output Candyfloss.png`. Plain recipes still open in Raster. Older versions need the recipe under `c` to reproduce the raster look.

## Liquid

Start with [Gumball](https://ylanallouche.github.io/color-whirl/?look=Gumball). Increase **Attraction** to pull the droplets toward the center. Increase **Blend radius** to form wider bridges between nearby drops without moving their centers. A lone drop keeps its radius.

![Two Satin droplets separated, joined by a narrow neck and merged into one broad shape](liquid.webp)

From left to right, **Attraction** is 0.57, 0.65 and 0.74. Each render uses seed 22, two droplets, size 1.5, blend radius 1.5, viscosity 0, turbulence 0.08 and rotation 8°. The manual camera stays at zoom 1.75, horizontal pan 2 and zero azimuth and elevation. Orbit at 0.65 to inspect the join.

- [Ion Bloom](https://ylanallouche.github.io/color-whirl/?look=Ion%20Bloom&mode=hybrid) pairs Satin with colored Studio lights. Try rotating the Satin direction, then switching to Matte with the same camera.
- [Quicksilver](https://ylanallouche.github.io/color-whirl/?look=Quicksilver) uses Metallic. Lower **Viscosity** for rounder drops. Raise it to stretch the liquid along its flow. **Turbulence** bends the flow, and **All controls → Liquid → Rotation** turns the whole composition.
- Each connected surface takes one swatch, starting with the most triangles and cycling through the palette. When two drops merge they share a finish. Merging, separating or changing geometry quality can reassign swatches.

Liquid builds a static surface from seeded volumes. It does not simulate motion over time. Shape edits use a coarse mesh until the preview settles. Tiny droplets or very thin bridges can disappear between grid samples. Raise geometry quality to resolve finer features. Raster and Hybrid support PNG, JPEG and WebP. Save JSON in Hybrid to preserve the lighting mode for the CLI. Older versions do not recognize `liquid3d`.

## Sculpture

Start with [Undula](https://ylanallouche.github.io/color-whirl/?look=Undula). Set **Twist turns** and **Taper** to zero. Follow the blue edge around the opening, then set **Twist turns** to −2 and raise **Taper** to 0.74. Orbit the loop to see where the ribbon passes behind itself.

![The same pearlescent loop with no twist, two reverse turns, then two reverse turns and a deep taper](sculpture.webp)

The comparison keeps Undula’s seed 104, palette, Strip softbox and camera angles fixed. Set zoom to 1.15 and both pan offsets to zero to match the framing.

- [Parade](https://ylanallouche.github.io/color-whirl/?look=Parade) wraps twelve matte color bands around a trefoil. Lower **Thickness** to flatten the oval. **Color bands** cycles through the palette around the profile. Set it to 1 for a single finish in the first color.
- [Orrery](https://ylanallouche.github.io/color-whirl/?look=Orrery&mode=hybrid) sweeps a fluted gold profile around a five-crossing knot. Compare **Fluted** with **Rounded rectangle** under the same light. Change **Bend** to vary the depth of the crossings.
- **Width** is relative to the clearance at the tightest curve or crossing. **Repeats** sets the number of narrow sections and, on a loop, the number of bends. The seed sets the starting profile angle and taper position. Whole turns keep every band continuous at the join. Use **All controls → Sculpture → Rotation** to turn the entire shape.

Sculpture supports Raster and Hybrid with PNG, JPEG and WebP output. Save JSON in Hybrid to keep that mode for the CLI. Very thin profiles soften the fluting. At extreme taper, fine edges can fall below a pixel in a thumbnail. Older builds do not recognize `sculpture3d`.

## Paper Cut

Start with [Abyssal](https://ylanallouche.github.io/color-whirl/?look=Abyssal&mode=hybrid) for nine blue-green layers. Switch between Raster and Hybrid to compare the shadows inside the folds. Try [Papaya](https://ylanallouche.github.io/color-whirl/?look=Papaya&mode=hybrid) for warm reflected light or [Porcelain Moon](https://ylanallouche.github.io/color-whirl/?look=Porcelain%20Moon) for a minimal off-center cut.

- **Opening** sets the innermost hole. The background shows through it. Colors run from the front sheet to the back and repeat when there are more layers than swatches.
- Set **Contour evolution** to zero for scaled copies of the same cut. Raise it to redistribute the widths between cuts. In All controls, try **Lobes**, **Outer cut**, **Stretch** and **Rotation** with a fixed seed.
- **Layer spacing** moves the sheets in depth. **Edge curl** lifts the lip and automatically eases at tight spacing. Orbit to see the edges. A shallow view can hide parts of lower cuts or expose the outer edge of the stock. Reset the camera to return to the opening.
- Each layer has one continuous through-hole. Very thin rims can be smaller than the Hybrid sampling grid. Use Raster or Hybrid and export PNG, JPEG or WebP. Plain gallery JSON opens in Raster. Save JSON in Hybrid to keep that lighting mode for the editor and CLI.

## What else to try

| Generator | Starting point | Experiment |
| --- | --- | --- |
| Sheets | [Cobalt](https://ylanallouche.github.io/color-whirl/?look=Cobalt), [Ink](https://ylanallouche.github.io/color-whirl/?look=Ink), [Glacier](https://ylanallouche.github.io/color-whirl/?look=Glacier), [Pearl](https://ylanallouche.github.io/color-whirl/?look=Pearl), [Mist](https://ylanallouche.github.io/color-whirl/?look=Mist) | These are the five reference studies. Try Fold shadows and Sheen. Switch from Cascade to Radial for rosettes. |
| Flow Lines | [Vinyl](https://ylanallouche.github.io/color-whirl/?look=Vinyl) | Widen the line spacing, then reduce the length. |
| Ridges | [Atlas](https://ylanallouche.github.io/color-whirl/?look=Atlas) | Vary Contours and Warp. In All controls, enable filled bands. |
| Bands | [Undertow](https://ylanallouche.github.io/color-whirl/?look=Undertow) | Change Waves to Chevron and increase wavelength. |
| Circles | [Eclipse](https://ylanallouche.github.io/color-whirl/?look=Eclipse) | Turn Crescents off and back on, then vary the offset. |
| Diamonds | [Kite](https://ylanallouche.github.io/color-whirl/?look=Kite) | Lower Size variation for a regular weave. |
| Hexagons | [Moss](https://ylanallouche.github.io/color-whirl/?look=Moss) | Increase Radius to turn fine texture into distinct tiles. |
| Polygons | [Marigold](https://ylanallouche.github.io/color-whirl/?look=Marigold) | Try 5 or 18 points and vary Cell size. |
| Triangles | [Glacier Lake](https://ylanallouche.github.io/color-whirl/?look=Glacier%20Lake) | Move Variation and compare with the regular tessellation in Pennants. |
| SVG Patterns | [Portico](https://ylanallouche.github.io/color-whirl/?look=Portico) | Add rotation variation or swap the SVG in All controls. |
| Popsicle | [Domino](https://ylanallouche.github.io/color-whirl/?look=Domino) | Sweep Turn per stick from 6° to 30°. |
| Spheres | [Tiles](https://ylanallouche.github.io/color-whirl/?look=Tiles) | Try the Rounded box and Faceted shapes at different roundness values. |
| Prisms | [Citadel](https://ylanallouche.github.io/color-whirl/?look=Citadel) | Change Height and orbit to see the skyline. |
| Extruded SVG | [Arcade](https://ylanallouche.github.io/color-whirl/?look=Arcade) | Change Thickness and Tilt, then choose a different icon in All controls. |

## Editing and recovery

**Essentials** is a short inspector for each generator. **All controls** brings back the detailed panels. Both edit the same recipe. The browser remembers your choice. On desktop, press `/` to search the detailed controls. Use the expand icon to isolate the wallpaper.

**Adjust palette** changes hue, saturation and lightness from the original swatches. Turn off **Include background** to hold it steady. Reset applies to this adjustment session. After changing swatches or switching views, the displayed colors are the new starting point. Colors are saved as ordinary hex values.

Undo and Redo keep up to 40 recipe snapshots in the current session. Use the toolbar or Ctrl/Command+Z and Ctrl/Command+Shift+Z. Text fields retain their native undo behavior. Canvas size belongs to the recipe. Favorites, panel layout and export format are separate preferences.

## Compatibility notes

- **Keep layer order** is on by default for Cascade and Wave, including when opening older JSON. Try it on [Ink](https://ylanallouche.github.io/color-whirl/?look=Ink) or [Prism](https://ylanallouche.github.io/color-whirl/?look=Prism) under **Shape**. The back layers stay behind the front folds. Cascade also guides the walls through the center bend. Switch it off for the older interwoven look and save the result as JSON. Radial sheets already nest around an axis and use normal depth.
- The renderer enforces visibility without simulating cloth. Order reverses when you orbit behind the stack and fades to ordinary depth near a side view. A sheet can still fold through itself. Cast shadows use the actual geometry. If a hard shadow looks distracting, turn off **Shadows** under **All controls → Render** and adjust **Fold shadows** instead.
- Ordered Cascade smooths the joins along the rim and tucks the rear sheet under the central turn. Steep ripples ease the tuck so the upper fan can still open. Look at the right crest on Cobalt and the innermost bend on Ink. Wave and Radial are unchanged by this refinement.
- The six Cascade thumbnails were refreshed after visual review. Compared with the first ordered version at `21b0897`, Prism and Reef changed most, by 1.05% and 1.59% mean absolute channel difference at 320 × 180. The earlier thumbnails from before layer ordering are available at `b1a7268`. The gallery recipes are unchanged.
- The 18 original Sheets JSON files remain frozen. Gallery checks use the current thumbnails as their visual baseline. Old recipes default to zero rim ripples, layer rise and vortex. Improved antialiasing can change individual pixels along highlights and fine texture. The gallery check compares 320 × 180 WebP thumbnails, so inspect full-size exports for fine details. GPU, browser and codec changes can affect comparisons.
- **Sheets detail.** Let the preview settle after dragging. It renders at display density within a 4K pixel budget. Cascade and Wave without bloom also target at least 2× the displayed width and height on standard screens. Their raster exports sample at twice the requested width and height when the output fits within 2,073,600 pixels and 2,048 pixels per side and the GPU supports it. The file keeps the requested dimensions. Larger exports, radial stacks and bloom use native output resolution to limit rendering cost and preserve the glow radius.
- The much earlier experimental Sheets generator on the original branch used scattered pieces. Its count, spread, depth, center bias, radial flow, stagger, width and length ranges, bend and jitter parameters have no direct equivalent in the folded surfaces. Those files can load but will look different. Extreme angles or tight folds may expose intersections. Shading approximates reflected light.
- Randomization can now choose new effects. Save the complete recipe for repeatability. A seed alone does not freeze the randomizer. Older builds will ignore the new effects. The new fields are present in normalized TypeScript configs.
- The settled 2D preview now uses the output dimensions up to 16,777,216 pixels. Above that, the editor uses a scaled preview. Pixel-based patterns can change when the output dimensions change. Interactive previews can temporarily simplify expensive scenes. Existing PNG generation for old 2D recipes is unchanged.
- Use raster export for Sheets, Paper Cut, Liquid and Sculpture. SVG output for the other 3D types is a simplified vector representation. JSON import accepts a recipe or a v1 editor state with a recipe, up to 5 MiB, 16,384 pixels per side and 67,108,864 pixels total. Use files from a trusted source.

## Maintaining the gallery

Recipes live in [the recipe directory](../packages/web/src/lib/gallery/recipes). Each filename is a display name and has a matching WebP under [thumbnails](../packages/web/src/lib/gallery/thumbnails). Add a saved JSON file, then generate only its thumbnail. Use a unique filename.

```sh
pnpm build:cli
pnpm gallery:update "My look"
pnpm gallery:check Cobalt Mist "My look"
pnpm gallery:check
```

The check uses Chromium via Puppeteer. Use ImageMagick 7.1.2-29 (`magick`) to match the gallery baselines and CI. ImageMagick 6 (`convert` and `compare`) can produce different WebP thumbnails from identical PNGs. Set `PUPPETEER_EXECUTABLE_PATH` if you use a system Chromium. Set `GALLERY_OUTPUT` to an output directory to retain full PNGs and candidate thumbnails. The checker flags average channel error over 1% and reports normalization changes separately. Review candidates visually before deliberately updating baselines. Running the update command without names refreshes every baseline.

For development, run `pnpm dev` after the core build. With the editor running, `pnpm verify:editor` exercises every generator, the gallery, palette transfer, undo, redo and mobile JSON import. Set `EDITOR_URL` to use another port.
