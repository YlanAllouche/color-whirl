# Maintaining the gallery

For the editor, see [Editor basics](editor.md), [Materials](materials.md) and [Rendering and export](export.md).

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
- Use raster export for Sheets, Paper Cut, Liquid, Sculpture, Relief, Filaments, Fluid Ink and Moiré. SVG output for the other 3D types is a simplified vector representation. JSON import accepts a recipe or a v1 editor state with a recipe, up to 5 MiB, 16,384 pixels per side and 67,108,864 pixels total. Use files from a trusted source.

## Add a look

Recipes live in [the recipe directory](../packages/web/src/lib/gallery/recipes). Each filename is a display name and has a matching WebP under [thumbnails](../packages/web/src/lib/gallery/thumbnails). Add a saved JSON file, then generate only its thumbnail. Use a unique filename.

```sh
pnpm build:cli
pnpm gallery:update "My look"
pnpm gallery:check Cobalt Mist "My look"
pnpm gallery:check
```

The check uses Chromium via Puppeteer. Use ImageMagick 7.1.2-29 (`magick`) to match the gallery baselines and CI. ImageMagick 6 (`convert` and `compare`) can produce different WebP thumbnails from identical PNGs. Set `PUPPETEER_EXECUTABLE_PATH` if you use a system Chromium. Set `GALLERY_OUTPUT` to an output directory to retain full PNGs and candidate thumbnails. The checker flags average channel error over 1% and reports normalization changes separately. Review candidates visually before deliberately updating baselines. Running the update command without names refreshes every baseline.

For development, run `pnpm dev` after the core build. With the editor running, `pnpm verify:editor` exercises every generator, the gallery, palette transfer, undo, redo and mobile JSON import. Set `EDITOR_URL` to use another port.
