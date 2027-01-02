# GPU preview sampling

**Keep PCG experimental.** At 48 samples it cleared much of the grain on the matte spheres, in the glass and around the reflected card. The first sample was noisier. The image also became much brighter, and selecting PCG requires a private library interface. Leave the current sampler as the default until there is a supported selector and a separate reference for brightness.

![Default and PCG at 1, 8 and 48 samples, then overlapping glass and a mirror at 48 samples. The red card remains sharp in the PCG reflection.](preview-sampling.webp)

## Reproduce

Use Node 20, pnpm 8.15.4 and system Chromium. From the repository root on Linux with X11 or XWayland run

```sh
export PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium
PUPPETEER_SKIP_DOWNLOAD=true pnpm install --frozen-lockfile
pnpm build:cli
node --test packages/web/benchmark/*.test.mjs
RENDER_GL=x11 pnpm bench:rendering --preview-study
```

The study owns strict port 5178. Open the printed temporary directory for `index.html`, 46 PNGs and `report.json`. The script stops on software WebGL, missing float capabilities, a changing renderer or a failed sampler selection. Leave `SAMPLES` unset. This study runs no full-size export.

The [probe](../packages/web/benchmark/probe.mjs) uses the [original stage](rendering.md) and the [export study’s regions](path-export.md#convergence). It freezes camera, geometry, lights and stage seed 5178 at 384 × 240. Each sampler starts on fresh pages with noise seeds 5178, 8093 and 12011, rotating order. The public `stableNoise` control resets the stratified sequence while initialization still varies. The default arm leaves stable noise off. PCG starts at the specified frame seed. In the editor PCG starts at zero and advances with sampling, without a recipe seed override.

The preview study presents one of nine tiles per animation frame. Capture happens at exact whole samples after a synchronous pixel read. Delay, fade, dynamic low resolution and raster fallback are disabled to isolate settled quality. The editor retains those transitions. The 256-sample comparison uses whole frames and a separate seed (24371).

## Findings

Chromium 151.0.7922.173, ANGLE OpenGL ES 3.2, GeForce GTX 1050 Ti and Ryzen 7 3700X. Each value is the mean across pixels of the sample variance in linear luminance across three seeds, before tone mapping. Lower is more consistent.

| Sampler and patch | 1 sample | 8 samples | 48 samples |
| --- | ---: | ---: | ---: |
| Default stripe | 0.2205 | 0.1291 | 0.1185 |
| Stable stripe | 0.0828 | 0.1051 | 0.1267 |
| PCG stripe | 0.4308 | 0.0629 | 0.0098 |
| Default sphere | 0.8221 | 0.3749 | 0.3219 |
| Stable sphere | 0.5594 | 0.2950 | 0.3428 |
| PCG sphere | 0.8668 | 0.1078 | 0.0178 |

**Stability.** Replaying seed 5178 for default and PCG produced six byte-identical checkpoint pairs. The tiled results also reproduced the [whole-frame variance measurements](path-export.md#convergence) to four decimals. This tests fresh-page replay on one GPU. It does not establish consistency while dragging or resetting an existing scene.

**Brightness.** At 48 samples the mean stripe and sphere luminance differed from the 256-sample PCG image (0.7053 and 0.9268) by −0.3581 and −0.2973 for default, −0.3421 and −0.2638 for stable noise, and −0.0036 and +0.0004 for PCG. PCG is visibly brighter. A same-sampler comparison can hide shared bias. It cannot tell us which estimator is physically accurate.

**Glass and mirror.** With seed 5178 and four bounces plus two for transmission, overlap luminance rose from 0.106 to 0.214. Some regions remain dark. The off-screen card stays distinct, with mean red excess inside the reflection increasing from 0.234 to 0.311 and near zero beside it. These are single-seed checks.

**Cost.** Median loop seconds at 1 / 8 / 48 samples were 0.35 / 1.40 / 7.45 for default, 0.33 / 1.38 / 7.56 for stable and 0.32 / 1.38 / 7.39 for PCG. The first PCG run took 7.81 seconds to one sample and 14.91 to 48. The replay took 0.36 and 7.41 seconds. Compilation, shared host load and frame scheduling can dominate. At 60 Hz the 432 scheduled tiles alone take about 7.2 seconds. These wall times include earlier checkpoint captures and exclude scene setup and final encoding. They cannot establish a GPU speedup.

## Try the experimental build

```sh
VITE_EXPERIMENTAL_PATH_SAMPLER=pcg pnpm -F @wallpaper-maker/web build
pnpm -F @wallpaper-maker/web preview --host 127.0.0.1 --port 5178 --strictPort
# In a second terminal with hardware WebGL available
EDITOR_URL=http://127.0.0.1:5178 PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium \
  node packages/web/benchmark/preview.verify.mjs pcg
```

Stop the server, build again without the flag and repeat with `default` in place of `pcg`. The smoke test observes the WebGL programs and environment intensity used by Candyfloss with Studio, Off and Gradient, plus Sorbet with its environment disabled. On this host Chromium needed GPU access via `--enable-gpu --use-angle=gl --ozone-platform=x11` for the editor checks. The original study hit an `updateEnvironment` exception with Candyfloss’s studio environment on both builds. See the [environment fix](path-environment.md) and [instance comparison](path-environment.md#instanced-geometry).

The [adapter](../packages/web/src/lib/path-sampler.js) only selects PCG on three-gpu-pathtracer 0.0.24 with the expected fresh material. Missing or changed internals leave the default in place. A failed mutation discards the tracer and creates a clean default. This guard covers setup, not later driver or compilation errors. No JSON fields, UI controls, gallery files, Sheets tracing, Hybrid shading or export routes change.

Next, compare against a separate reference integrator on the same stage, test environment input and measure cold starts on a second GPU before considering a default change. [Full path export](path-export.md) remains deferred.
