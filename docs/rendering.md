# Glass, mirror and diffuse reference scenes

See the [GPU path export feasibility study](path-export.md) for measured convergence, transmission depth, cancellation, memory and the release recommendation.

Run from the repository root with Node 20, pnpm 8.15.4 and system Chromium. The benchmark starts a private Vite server at 127.0.0.1:5178 with strict port selection and shuts it down afterward. Run it separately from the editor preview on that port.

```sh
export PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium
PUPPETEER_SKIP_DOWNLOAD=true pnpm install --frozen-lockfile
pnpm build:cli
RENDER_GL=x11 pnpm bench:rendering
```

Use `RENDER_GL=x11` on a Linux desktop with X11 or XWayland for ANGLE OpenGL. Omit it to let Chromium choose. Check the reported WebGL renderer. SwiftShader executes the path shaders on CPU and can take minutes per frame. For a shorter run, prefix the benchmark with `SAMPLES=8` (4–48 inclusive). This overrides both progressive budgets. Keep the backend and budgets fixed across runs.

Open `index.html` in the printed temporary directory. It sits beside a WebP contact sheet, lossless PNGs and `report.json`. The report records CPU, browser, launch flags, fixture inputs, WebGL renderer, achieved sample counts and elapsed milliseconds. Missing capabilities leave a labeled gap. Shader errors, including transmission failures, or a run with no captures exit nonzero. Rebuild core after editing it with `pnpm build:cli`. The benchmark refreshes its Vite dependency cache on startup. Inspect diagnostics before comparing images. Keep run directories outside git.

![Two overlapping spheres against colored stripes. The mirror path preview shows the red side card. Hybrid glass shows the colored stripes.](rendering.webp)

The reviewed thumbnail comes from Chromium 151.0.7922.173 with ANGLE OpenGL ES 3.2 on a GeForce GTX 1050 Ti and a Ryzen 7 3700X. The PNGs retain more detail, especially the noise in the last column. To check a repeat, use the printed directories with ImageMagick, for example `compare -metric MAE "$first/glass-raster.png" "$second/glass-raster.png" null:`. Compare matching cells across runs, as there is no ground truth here.

## Reading the comparison

The [fixture](../packages/web/benchmark/fixture.mjs) builds the same explicit meshes in each fresh page, with no instancing, gallery recipe, procedural environment or bloom. Only the two spheres change finish between rows. The camera sees eight world units across at 384 × 240. Seed 5178 controls the stripe widths and initializes random sampling in the page. The spheres rest on the floor and overlap in projection without intersecting. The red reflector starts at x = 4.45, beyond the right edge at x = 4. Both directional lights, the orthographic projection and ACES tone mapping are shared.

| Probe | Raster | Hybrid | GPU path preview |
| --- | --- | --- | --- |
| Diffuse control | Hard shadow from the front sphere crosses the rear sphere. | Broader contact shadows and a warm tint near the card. | Similar outlines, pronounced speckling even at 48 samples. |
| Glass | Stripes shift across each sphere. The overlapping region lacks a second resolved transmission. | Stripes remain visible through the spheres, with a pale wash near the floor and softer shadows. | The stripe pattern bends and reverses. Noise and dark regions limit interpretation through both solids. |
| Mirror | Black apart from direct highlights with the environment disabled. | Red bounce spreads over the right sides. No resolved image of the card. | A distinct red rectangle and the floor appear inside the spheres. |

These are diagnostic probes. The matte preset retains a small specular response. Raster uses a shadow map and screen-space transmission. Hybrid draws the same materials with the editor's worker and a 240 × 150 light field at 24 paths per probe. Its visibility estimate uses the key, while the fill contributes to raster shading. The worker approximates transmission with straight-through skips and traces diffuse bounce. It cannot resolve refraction through two solids.

The last column uses the Basic 3D preview's WebGLPathTracer, BVH worker and [settings](../packages/web/src/lib/basic3d/path-settings.ts) at 48 samples per pixel, four bounces and two extra transmissive bounces. The benchmark enables stable noise and disables the delay, fade, low-resolution pass and raster fallback. It checks the sample counter and full target size before readback. This is a preview capture. It does not enable path export or exercise the separate Sheets diffuse tracer.

## Timing and follow-up

Each cell runs once in a new page, in row order. Timing starts after common scene and renderer construction and ends after synchronous RGBA readback. It includes shader compilation, lazy path imports, worker startup, acceleration structure construction, frame scheduling and final drawing where applicable. It excludes page load, PNG encoding and disk writes. Hybrid draws only the final worker result. Raster records one draw. Sample units differ. Browser caches, display cadence and other workloads can dominate these times. Repeat on an idle machine before making performance claims.

Previously the glass cell failed during shader compilation because both Hybrid and Three.js declared `projectionMatrix`. Hybrid now relies on Three’s declaration under `USE_TRANSMISSION` and retains its own for opaque materials. The editor verification suite also exercises a Hybrid glass CLI export in Chromium. This fix changes no recipe fields or lighting settings.
