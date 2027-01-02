# Rendering and export

Set the final width and height before adjusting fine patterns. **Export** saves an image. **Save JSON** keeps a recipe you can edit or [render from a script](wallpaper-automation.md).

## Choose a format

- **PNG** keeps sharp edges and fine texture. **JPEG** and **WebP** are useful when file size matters.
- **SVG** preserves paths for 2D designs except Fluid Ink and Moiré. At high densities the file can be large.
- Popsicle, Spheres, Prisms and Extruded SVG offer a simplified SVG. Use PNG, JPEG or WebP for 3D materials, reflections and shadows.

A settled 2D preview uses the output dimensions up to 16,777,216 pixels. Larger designs use a smaller preview. Inspect the export at full size for hairlines and grain.

## Choose the light

Start with **Raster** for quick edits. For 3D work, switch **Lighting** in Essentials or **Mode** under Render.

- **Hybrid** adds soft shadows and bounced color to 3D shapes other than Sheets. Orbit [Ion Bloom](https://ylanallouche.github.io/color-whirl/?look=Ion%20Bloom&mode=hybrid) and pause to let the view refine. Small details can fall between lighting samples.
- **Path** on [Sheets](https://ylanallouche.github.io/color-whirl/?look=Pearl&mode=path) traces diffuse light on both sides of the folds. Changing the crop can reuse that lighting.
- The separate [GPU path preview](path-environment.md) on Spheres, Prisms, Popsicle and Extruded SVG is experimental. Those Path exports use Raster.

Try **8 light samples** while editing, **24** for a first export and **64** or **128** for smoother shadows. Hybrid and Sheets Path exports use your sample count. You can cancel from the progress indicator.

## Reopen a recipe

Use **Gallery** and **Open JSON**. Plain recipes start in Raster. A saved lighting state wraps the recipe under `c` and stores the mode in `m`. Both work in the CLI.

```sh
pnpm cli --config @Pearl.json --output Pearl.png
```

Use trusted files up to 5 MiB, 16,384 pixels per side and 67,108,864 pixels total. See [recipe compatibility](render-version.md) for render versions.
