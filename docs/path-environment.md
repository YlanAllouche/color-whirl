# Basic 3D path preview environments

Open [Candyfloss](https://ylanallouche.github.io/color-whirl/?look=Candyfloss) and select the path preview. In **All controls → Global → Render**, toggle **Environment (Reflections)**, then switch **Env Style** between Studio and Gradient. Keep the camera and seed fixed.

Previously, the saved Studio setting failed in `updateEnvironment` before either sampler drew a path frame. The editor could fall back to Raster. Both builds now continue tracing with Studio enabled.

![Candyfloss center crops with environment off, Studio and Gradient for default and experimental PCG. A two-sphere mirror control shows the upper reflection changing from black to gray to blue.](path-environment.webp)

**Historical captures.** The top rows are 2× center crops from the environment fix. The tracer still missed the individual transforms of Candyfloss’s 78 instances at that point. See the [restored geometry and full-frame comparison](#instanced-geometry).

The bottom row isolates lighting with the [mirror fixture](rendering.md) and two explicit meshes. The upper reflection changes with the environment and the red card stays sharp. This additional control used the fixture camera and lights, seed 5178, 384 × 240, experimental PCG at 48 samples per pixel, intensity 1.2 and rotation 0°. The gradient uses Aurora. The editor rows use Candyfloss seed 1147 and the saved manual camera. Captures used Chromium 151 with ANGLE OpenGL on a GeForce GTX 980. Noise varies between editor runs.

## Texture ownership

Raster filters the legacy Studio, Sunset and Overcast panoramas into a GPU texture. The path tracer needs pixels on the CPU to choose lighting directions. [The path view](../packages/core/src/generators/path-environment.ts) regenerates the same rotated pixels, converts sRGB to linear light and supplies a 256 × 128 half-float panorama. It shares geometry and lights, caches the panorama for that scene and releases it on rebuild or disposal. The original scene owns its filtered texture. Disabled environments and existing gradient panoramas pass through unchanged.

## Verify

Run `pnpm build:cli` and `pnpm verify:core` for rotation, color and disposal tests. Follow the [two-build instructions](preview-sampling.md#try-the-experimental-build) on port 5178. To save editor captures, create an empty directory and set `PATH_CAPTURE` to that path when running `preview.verify.mjs`. Use a separate directory for each build. The test checks the active shader and lighting intensity, so a successful Raster fallback cannot satisfy the Studio check.

No JSON migration is needed. PCG remains opt-in. The environment adapter affects Basic 3D preview lighting. Popsicle, Sheets and export behavior are unchanged. Full GPU path export remains deferred.

## Instanced geometry

Open [Candyfloss](https://ylanallouche.github.io/color-whirl/?look=Candyfloss) and switch between Raster, Hybrid and **Path traced · preview**. Keep the saved manual camera and seed 1147. Look for the purple sphere touching the bottom edge and the red pair at the right. In the old preview the tracer placed each palette batch at the origin, leaving a single apparent sphere.

![Candyfloss before the fix, Raster and Hybrid above the restored default and experimental PCG path previews with Studio, disabled and gradient lighting.](path-instances.webp)

These are full editor canvases at 471 × 265 in Chromium 151. The path captures use ANGLE OpenGL on a GeForce GTX 980. Raster and Hybrid use SwiftShader. The first row uses Studio. The path rows use 48 samples per pixel. Compare positions and overlaps. The background, highlights, shadows and noise differ between renderers. PCG remains experimental and full GPU path export remains deferred.

### What the adapter does

The [two-sphere test](../packages/core/src/path-instances.verify.ts) uses the installed three-gpu-pathtracer 0.0.24 geometry generator. Two unit spheres with 16 × 8 segments at x = −3 and +3 produced 224 triangles spanning [−1, 1] when passed as one instanced mesh. The [path view](../packages/core/src/generators/path-instances.ts) supplies individual meshes, yielding 448 triangles spanning [−4, 4].

The view keeps the source hierarchy and local transforms. It shares geometry, textures and unmodified materials. Where an instance supplies a color, the view multiplies the material’s base color by that tint in linear space and owns the resulting material copy. In-place refreshes reuse the meshes and read current transforms, colors and [environment](#texture-ownership). Rebuilds and disposal release the copies. Scene builds run one at a time per worker. Switching to Raster stops sampling and ignores stale completions. An in-flight build can still finish.

### Cost and fallback

Candyfloss shares a 37 × 37 sphere grid across 78 instances. The tracer bakes 112,632 vertices and 207,792 triangles. A matching five-batch geometry probe used 10.2 MiB for the merged attributes and index alone, up from 0.66 MiB for five collapsed spheres. Worker copies, acceleration structures, textures and render targets cost extra.

Before expanding any visible batch, the adapter counts the entire visible mesh input, including ordinary meshes. Its ceilings are 512 mesh occurrences, 300,000 vertices, 300,000 triangles and 1,024 material slots. They limit expansion work and cannot guarantee available GPU memory. At geometry quality 1, Candyfloss would require 480,480 triangles. The editor reports the limit and draws the full Raster scene. Reduce object count or geometry quality to try tracing again. No instances are silently dropped.

This targets static geometry and materials with a base color. Custom shader effects and per-instance morph animation are outside the check. The saved recipe, Raster and Hybrid renderers, samplers and export formats are unchanged.

**Hardware caveat.** With Chromium forced to ANGLE OpenGL on this host, even an ordinary Raster load sometimes showed partial batches or just the background. A fresh dense Raster load and its path fallback matched, including the missing geometry. Checking WebGL errors after each instanced draw made both complete, with no reported errors. The cause remains unresolved. Use standard Chromium for the controls below.

### Reproduce

Run `pnpm build:cli` and `pnpm verify:core`. Follow the [two-build instructions](preview-sampling.md#try-the-experimental-build) and give each build its own empty capture directory. For the default build, run the following against the preview server.

```sh
mkdir -p /tmp/cw-default-5178 /tmp/cw-controls-5178
PATH_CAPTURE=/tmp/cw-controls-5178 EDITOR_URL=http://127.0.0.1:5178 \
  PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium node packages/web/benchmark/preview.verify.mjs controls
PATH_CAPTURE=/tmp/cw-default-5178 EDITOR_URL=http://127.0.0.1:5178 \
  PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium node packages/web/benchmark/preview.verify.mjs default
```

Repeat the default path command with `pcg` and a different directory for the experimental build. The path checks verify the active shader and environment intensity for Studio, Off and Gradient. A separate Studio capture uses a visible blue-to-teal background to exercise backdrop compositing. Capture mode also checks both edges of the Studio image and interrupts a restarted path preview. The separate `controls` run verifies the Raster and Hybrid compositions and checks that the dense scene displays the Raster warning without binding a path shader.
