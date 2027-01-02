# Basic 3D path preview environments

Open [Candyfloss](https://ylanallouche.github.io/color-whirl/?look=Candyfloss) and select the path preview. In **All controls → Global → Render**, toggle **Environment (Reflections)**, then switch **Env Style** between Studio and Gradient. Keep the camera and seed fixed.

Previously, the saved Studio setting failed in `updateEnvironment` before either sampler drew a path frame. The editor could fall back to Raster. Both builds now continue tracing with Studio enabled.

![Candyfloss center crops with environment off, Studio and Gradient for default and experimental PCG. A two-sphere mirror control shows the upper reflection changing from black to gray to blue.](path-environment.webp)

**Geometry limitation.** The top rows are 2× center crops of the actual editor canvas. Only one overlapping sphere appears in all three cases. The path tracer misses the individual transforms of Candyfloss’s 78 instances. Use Raster or Hybrid to see the saved arrangement. The environment fix does not change how geometry is submitted.

The bottom row isolates lighting with the [mirror fixture](rendering.md) and two explicit meshes. The upper reflection changes with the environment and the red card stays sharp. This additional control used the fixture camera and lights, seed 5178, 384 × 240, experimental PCG at 48 samples per pixel, intensity 1.2 and rotation 0°. The gradient uses Aurora. The editor rows use Candyfloss seed 1147 and the saved manual camera. Captures used Chromium 151 with ANGLE OpenGL on a GeForce GTX 980. Noise varies between editor runs.

## Texture ownership

Raster filters the legacy Studio, Sunset and Overcast panoramas into a GPU texture. The path tracer needs pixels on the CPU to choose lighting directions. [The path view](../packages/core/src/generators/path-environment.ts) regenerates the same rotated pixels, converts sRGB to linear light and supplies a 256 × 128 half-float panorama. It shares geometry and lights, caches the panorama for that scene and releases it on rebuild or disposal. The original scene owns its filtered texture. Disabled environments and existing gradient panoramas pass through unchanged.

## Verify

Run `pnpm build:cli` and `pnpm verify:core` for rotation, color and disposal tests. Follow the [two-build instructions](preview-sampling.md#try-the-experimental-build) on port 5178. To save editor captures, create an empty directory and set `PATH_CAPTURE` to that path when running `preview.verify.mjs`. Use a separate directory for each build. The test checks the active shader and lighting intensity, so a successful Raster fallback cannot satisfy the Studio check.

No JSON migration is needed. PCG remains opt-in. This change is confined to Basic 3D preview lighting. Popsicle, Sheets and export behavior are unchanged. Full GPU path export remains deferred.
