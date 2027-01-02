# Fluted glass study

**Keep fluted glass experimental.** On [Citadel](https://ylanallouche.github.io/color-whirl/?look=Citadel), the ribs bend the outlines of nearby prisms convincingly at first glance. Look closer where several prisms overlap. A single straight edge turns into a row of sharp teeth, and a highlight can continue across separate pieces of glass.

## Read the comparison

Left to right, the columns show clear glass, vertical ribs and ribs turned 35° clockwise. Raster is on top and [Hybrid](https://ylanallouche.github.io/color-whirl/?look=Citadel&mode=hybrid) is below. The live links open the saved Matte look. The two ribbed finishes exist only inside the study.

![Citadel in Raster and Hybrid. Vertical ribs break the gold reflections into columns. Rotated ribs stretch them diagonally.](materials/Citadel-flutes.webp)

Follow the pale prism on the right of each crop. Its opaque face stays sharp. Through the adjacent glass, a dark diagonal becomes a zigzag. Hybrid changes the brightness at the overlap but leaves the distorted outline.

![Matching full-resolution crops of the central overlap in the same column and row order](materials/Citadel-flutes-overlap.webp)

## What changed

All six exports use the same 150 prisms, seed 1258, palette, manual camera, lights, Studio environment and 960 × 540 resolution. The first two palette entries use Simple glass. The last two stay Matte to give the glass opaque edges to refract. Hybrid uses four samples per probe.

The [study script](../packages/web/benchmark/fluted-glass.mjs) changes only the glass shader in disposable browser tabs. It adds a sinusoidal slope to the surface normal before lighting and transmission. One period spans 0.24 view units and the peak slope is 0.42. Turning the ribs rotates the slope and the pattern together. The surface geometry and the thickness used for refraction stay fixed.

## Can preview match export?

At **960 × 540** each settled preview matched its own downloaded PNG exactly. That includes both angles in both modes. The table compares **640 × 360** previews with the same exports reduced once in ImageMagick. Values are mean absolute RGB channel differences as a percentage of full scale. Smaller is closer.

| Mode | Clear | Vertical | 35° |
| --- | ---: | ---: | ---: |
| Raster | 0.376% | 0.508% | 0.507% |
| Hybrid | 0.337% | 0.436% | 0.435% |

The ribs add fine edges that change as the preview gets smaller. These frame averages can hide much larger local errors. Matching pixels also says nothing about the accuracy of the refraction.

On a Ryzen 7 3700X running Chromium 151 with SwiftShader, the first run took 1.26 seconds for the clear Raster export and 1.39–1.45 seconds for the ribbed versions. Hybrid took 1.32 seconds for clear and 1.30–1.40 seconds for ribs. These single measurements include PNG encoding and reading the download, with Hybrid lighting already computed. They do not establish an interactive frame rate or a reliable cost difference.

## Where the illusion breaks

- **Screen edges.** Three.js projects a refracted exit point into a texture of the visible scene. An off-screen object has no pixels there. Sampling beyond the border can stretch the last visible color into a stripe.
- **Overlapping glass.** The transmission buffer supplies opaque targets. It cannot follow a ray through several glass prisms in depth order. Hybrid adds lighting to the same approximation.
- **Incorrect refraction.** A tilted normal and a fixed thickness stand in for a curved entrance, a real exit surface and a second bend. The view-aligned ribs also slide over the objects when the camera moves.

A material control should wait for object-anchored ribs, better handling of screen borders and a comparison against actual grooved geometry with multiple glass layers. Until then, use Simple glass for saved work. Recipes, controls, modes and the CLI are unchanged.

## Reproduce

These Linux commands use Node 20, pnpm 8.15.4, ImageMagick 7.1.2-29 and Chromium. From the repository root, build the production editor and keep its preview running.

```sh
pnpm install --frozen-lockfile
pnpm build:cli
pnpm -F @wallpaper-maker/web build
pnpm -F @wallpaper-maker/web preview --host 127.0.0.1 --port 5176 --strictPort
```

In another terminal, run the study from the same checkout.

```sh
PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium TMPDIR=/dev/shm \
  node packages/web/benchmark/fluted-glass.mjs
```

The first line gives the temporary directory. Copy the files out of shared memory before restarting the machine. Open `comparison.webp` and `overlap.webp` there. The directory also contains the control recipe, full PNGs, both preview sizes and `report.json`. Reopening the control JSON gives clear glass. The experimental angles are never serialized.
