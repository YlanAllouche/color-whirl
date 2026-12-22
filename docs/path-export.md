# Should ColorWhirl ship GPU path export?

**No-go for a user-facing export mode.** The preview sampler left strong noise after 48 samples per pixel. A different sampler produced a much clearer image, but it relies on a private library setting. Even that candidate took about 98 seconds for a 1920 × 1200 glass image, blocked cancellation for two seconds and has no shared editor/CLI export path.

![Top row shows persistent noise in the preview sampler. The middle row shows PCG clearing up at 8 and 48 samples. Below are two transmission depths and the off-screen red card reflected in both mirrors.](path-export.webp)

## Reproduce the study

Use Node 20 and pnpm 8.15.4, from the repository root. On a Linux desktop with X11 or XWayland run

```sh
export PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium
PUPPETEER_SKIP_DOWNLOAD=true pnpm install --frozen-lockfile
pnpm build:cli
node --test packages/web/benchmark/metrics.test.mjs
RENDER_GL=x11 pnpm bench:path-export
```

The benchmark owns 127.0.0.1 port 5178 with strict port selection. Run it separately from the editor preview. Omit `RENDER_GL=x11` to let Chromium select the backend. Leave `SAMPLES` unset. Allow several minutes and roughly 25 MiB of temporary storage. Open `index.html` in the printed directory for full PNG links. `report.json` records the stage, renderer, limits, regions, sampling settings, checkpoints, costs and cancellation result. The [original benchmark](rendering.md) remains available as `pnpm bench:rendering`.

The measurements below used Chromium 151.0.7922.173, ANGLE OpenGL ES 3.2, a GeForce GTX 1050 Ti with 4 GiB and a Ryzen 7 3700X. Two complete runs produced byte-identical sets of 61 PNGs here. Shared machine load, driver caches and different GPUs can affect repeatability. This is a small explicit-mesh scene with two lights. It does not establish performance or material parity on complex generated scenes.

## Convergence

The [fixture](../packages/web/benchmark/fixture.mjs) holds stage seed 5178, camera, lighting and sphere positions fixed. Only noise seeds change (5178, 8093, 12011). Each row uses three independent page loads. Within a page, 1, 8 and 48 are checkpoints of the same accumulation. The [probe](../packages/web/benchmark/probe.mjs) reads the RGBA32F target before tone mapping. For each pixel it computes sample variance across seeds in linear luminance (0.2126 R + 0.7152 G + 0.0722 B), then averages across the patch. The flat stripe is 16 × 24 pixels at (52, 10) and the lit sphere is 24 × 24 at (102, 79), measured from the top left at 384 × 240.

| Sampler and region | 1 sample | 8 samples | 48 samples |
| --- | ---: | ---: | ---: |
| Reference stable noise, stripe | 0.0828 | 0.1051 | 0.1267 |
| Reference stable noise, sphere | 0.5594 | 0.2950 | 0.3428 |
| Preview, stripe | 0.2205 | 0.1291 | 0.1185 |
| Preview, sphere | 0.8221 | 0.3749 | 0.3219 |
| PCG, stripe | 0.4308 | 0.0629 | 0.0098 |
| PCG, sphere | 0.8668 | 0.1078 | 0.0178 |

The first two configurations use the installed stratified sampler. Stable noise resets its internal sequence, so only the randomized initialization including blue noise varies in that control. Preview uses the editor's default sampling behavior with seeded randomness. PCG selects the alternate generator in three-gpu-pathtracer 0.0.24 and offsets its frame seed. The benchmark guards the private material access. No dependency or production code changes.

With six times as many samples from 8 to 48, preview variance fell only 8% on the stripe and 14% on the sphere. PCG approached the expected sixfold reduction for independent samples on both patches. This implicates sampling behavior and motivates an upstream investigation. Three seeds and two patches cannot establish the root cause, unbiasedness or physical accuracy.

## Transmission and reflection

With four ordinary bounces fixed, the PCG sweep rotates the order of extra transmission budgets across the three seeds. Median times cover the 48-sample loop at 384 × 240, including previous checkpoint readbacks and PNG encoding, excluding scene setup and final encoding.

| Extra transmission bounces | Median seconds | Mean linear luminance in overlap |
| ---: | ---: | ---: |
| 2 | 4.50 | 0.2127 |
| 4 | 4.84 | 0.2152 |
| 6 | 4.94 | 0.2154 |

The stripe order reverses in the front sphere. The overlap remains noisy at all three depths. From four to six the 24 × 24 overlap patch at (181, 108) changes by about 0.1% in mean brightness, with little visible improvement in stripe continuity. Four is a reasonable starting point for further tests. A patch mean can hide local differences.

Both mirrors show a bounded red shape from the card outside the camera frustum. At 48 samples, mean linear R − (G + B)/2 was 0.311 inside the reflection and nearly zero immediately to its left. This verifies visible reflected color and edge contrast on this stage. It cannot validate general multi-bounce transport.

## Cost and failure behavior

- **Time.** A single PCG glass PNG at 1920 × 1200, 48 samples and four extra transmission bounces took 98.3 s through synchronized rendering plus 0.15 s for PNG encoding (5.82 MiB). A prior run took 97.9 s before encoding. Timing starts after capability checks, includes scene setup, BVH and shader work, and excludes browser launch, the final diagnostic patch, transfer to Node and disk I/O. Linear pixel scaling suggests roughly six minutes for 3840 × 2160 at the same budget. That is an extrapolation. No 4K run was attempted.
- **Memory.** Across 186 samples, Chromium GPU process memory rose from 26 to 335 MiB and summed process RSS from 963 to 1054 MiB. Linux measurements use DevTools process IDs, /proc and optional NVIDIA pmon. Sampling every half second plus query time can miss peaks. RSS can count shared pages twice. These figures include browser overhead and must not be added together. A single full RGBA32F target alone needs 35.2 MiB here and 126.6 MiB at UHD, before depth, blending, BVH, textures or encoding.
- **Cancellation.** The study yields between full samples and synchronizes one pixel each time to bound queued GPU work. It presents only at checkpoints. A timer queued just before sample two waited 2.03 s for dispatch. Cleanup then took about 2 ms and no PNG was written. The next job succeeded in a fresh page. This does not test interrupting BVH construction, encoding, already submitted GPU work or recovery in the same context. The editor currently tiles its preview.
- **Unsupported hardware.** `RENDER_GL=disabled pnpm bench:path-export` was verified to record unavailable WebGL 2, exit nonzero and write no PNG. The probe also requires float color targets, native float blending and sufficient size limits. Recognized software backends are skipped to bound cost. A product should explain the missing capability and offer an explicit Raster or supported Hybrid retry. Never label a fallback as path traced.

## Editor and CLI

After the study exits, build and start the editor with `pnpm -F @wallpaper-maker/web build` and `pnpm -F @wallpaper-maker/web preview --host 127.0.0.1 --port 5178 --strictPort`. In another terminal with the same Chromium path and ImageMagick 7.1.2-29 run `node packages/web/benchmark/parity.mjs`. This separate probe downloads the editor PNG and invokes the CLI with the same Candyfloss v1 state at 384 × 240, first Raster and then path. It verifies the selected mode, rejects flat captures and reports normalized RGB mean absolute differences.

The parity script uses the system Chromium executable for both processes. To repeat a forced backend, set `PUPPETEER_EXECUTABLE_PATH` to an executable shell wrapper that passes its arguments through, for example `exec /usr/bin/chromium --enable-gpu --use-angle=vulkan --enable-features=Vulkan "$@"` after a shell shebang. For software use `--enable-unsafe-swiftshader --use-angle=swiftshader` instead. Check the editor renderer printed by the script. The CLI runs in its own browser and does not report a renderer.

SwiftShader and NVIDIA Vulkan each gave identical decoded RGB across the four files within that backend. This confirms the current Raster routing for both requests. The [editor](../packages/web/src/lib/app/pageState.svelte.ts) only exports path mode for Sheets, whose tracer computes diffuse lighting. The [CLI](../packages/cli/src/generate.ts) makes the same distinction. Forcing ANGLE OpenGL on this host also produced a partial CLI Raster capture and a blank CLI path-requested capture in one run. Those files were discarded. Investigate screenshot readiness independently before relying on cross-backend parity.

**Separate Hybrid issue.** The reference harness reproduced a duplicate `projectionMatrix` declaration in the glass transmission fragment shader. Hybrid does not run in the convergence study. The [updated reference scenes](rendering.md) show the corrected Hybrid shader. The fix does not add multi-layer refraction or GPU path export.

## Next decision

Prototype a shared, cancellable tile renderer on the same stage with a supported sampler interface. Compare 128² and 256² tiles against the whole-frame PCG result, including borders and seeded pixel coordinates. Measure cancellation during BVH build, tracing and PNG encoding, plus peak memory and a real 4K run. Reconsider shipping only after the editor and CLI produce matching path pixels, can cancel without partial output and handle unavailable hardware explicitly.
