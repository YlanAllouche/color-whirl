# ColorWhirl roadmap

The starting point is [PR #1](https://github.com/YlanAllouche/color-whirl/pull/1) with 14 generators, 63 saved looks, progressive Sheets lighting and Hybrid lighting on four other 3D types. Twenty additional generators with three looks each would bring the gallery to at least 123 looks across 34 generators.

## How work fits together

Four product tracks can build in parallel. Rendering research tests the expensive ideas separately. Merge small, usable changes into `main` as they pass review. The five milestones below are integration checkpoints, so a delay in one track need not hold up another.

| Milestone | 3D | 2D | Materials and surfaces | Studio and optics |
| --- | --- | --- | --- | --- |
| 1 · Reusable looks | Paper Cut, Liquid | Fluid Ink, Moiré | Satin, pearlescent, vellum, brushed titanium, fluted glass preview | Colored lights, softboxes, gradient environments |
| 2 · Contours and relief | Sculpture, Relief | Topography, Packing | Anodized aluminum, porcelain, marble, terrazzo | Studio floors, patterned light, 2D relief |
| 3 · Curves and depth | Filaments, Terrain | Weave, Halftone | Silk, velvet, carbon fiber, Riso ink | Directional highlights, depth of field, haze |
| 4 · Growth and glass | Crystals, Architecture | Growth, Diffusion | Iridescent film, holographic foil, acrylic | Scene reflections, refraction, dispersion, colored shadows |
| 5 · Fabric and light | Silk, Inflatables | Aurora, Caustics | Wax, opal, thickness and seams | Subsurface scattering and projected caustics |

## Round 3

The first two rounds shipped 76 gallery looks across 18 generators. The [gallery guide](docs/gallery.md) covers the controls. See [AGENTS.md](AGENTS.md) for track ports and verification.

| Track | Round 1 · merged | Round 2 · merged | Round 3 |
| --- | --- | --- | --- |
| 3D | [Paper Cut #4](https://github.com/YlanAllouche/color-whirl/pull/4) | [Liquid #12](https://github.com/YlanAllouche/color-whirl/pull/12) | Sweep profiles around loops and knots in Sculpture. Check the closing seam under twist and taper. |
| 2D | [Fluid Ink #3](https://github.com/YlanAllouche/color-whirl/pull/3) | [Moiré #9](https://github.com/YlanAllouche/color-whirl/pull/9) | Trace Topography contours through saddles and around islands. Check legibility at thumbnail and export sizes. |
| Materials | [Satin #5](https://github.com/YlanAllouche/color-whirl/pull/5) | [Pearlescent #10](https://github.com/YlanAllouche/color-whirl/pull/10) | Test Vellum on overlapping surfaces in Petals. Look for missing layers and hard edges at intersections. |
| Studio | [Colored lights #6](https://github.com/YlanAllouche/color-whirl/pull/6) | [Softboxes #13](https://github.com/YlanAllouche/color-whirl/pull/13) | Rotate a gradient environment on Candyfloss and Citadel while keeping the visible background fixed. |
| Rendering | [Reference scenes #7](https://github.com/YlanAllouche/color-whirl/pull/7) | [Export study #11](https://github.com/YlanAllouche/color-whirl/pull/11) | Fix Hybrid glass compilation and rerun the [reference scenes](docs/rendering.md). Separately test GPU preview noise at 1, 8 and 48 samples. |

**Round 2 findings.** On Ion Bloom, widening the softbox from 2 to 20 broadened the central highlight while keeping the pearlescent color shift visible. The editor and CLI produced identical 1920 × 1080 pixels after reopening the saved recipe. The [GPU study](docs/path-export.md) found that better sampling can reduce noise. Full path-traced export remains deferred pending reliable output, cancellation and acceptable render times.

**Round 3 integration check.** Hold the Sculpture seed, camera, palette and resolution fixed. Render a matte loop, switch to Vellum and then rotate the gradient environment. Inspect the seam and overlapping curves. Reopen the final JSON and compare editor and CLI output. Check that changing the environment leaves the backdrop unchanged.

## Shared editor and recipe work

- [ ] Save, browse and apply independent **Shape**, **Material**, **Surface**, **Studio** and **Lens** presets. Start with material and studio settings on existing generators. A partial preset changes only the fields it owns. Keep the seed, canvas size and palette stable unless explicitly included.
- [ ] Provide a small gallery, locks, scoped randomization, reset, undo and redo for each section. Keep frequent controls in Essentials, with advanced controls available on demand. Show applicable controls for the selected generator and render mode.
- [ ] Keep JSON, share URLs, embedded editor and CLI behavior aligned. Preserve plain recipe defaults and the v1 editor state. Document migrations and compare old and new renders for intentional changes.
- [ ] Maintain responsive editing, cancellable background work and shared preview/export caches. Measure settled quality, memory and time at thumbnail and full export sizes.

## 1 · Reusable looks

- [x] **Paper Cut** stacks contoured layers with adjustable spacing, opening and edge curl. Each layer has one continuous hole.
- [x] **Liquid** blends seeded volumes into a smooth mesh. Control attraction, blend radius, viscosity and turbulence. Test merging and separating droplets for holes and shading seams.
- [x] **Fluid Ink** folds dye through seeded vortices with adjustable swirl, mixing and flow steps.
- [x] **Moiré** overlays grids with independent pitch, phase and angle. Check fine lines at multiple resolutions.
- [x] **Satin** adds adjustable highlight stretch and direction to 3D shapes.
- [x] **Studio lighting** adds independent key, fill and rim colors and reusable presets.
- [ ] Add micrograin, paper fibers, fine scratches and imperfections. Keep image-space film grain independent of surface textures. Compare satin on Cobalt, pearl on Candyfloss, vellum on Petals, directional brushed metal on Domino and ribbed distortion on Citadel.
- [x] **Pearlescent** varies the tint with the viewing angle and provides controls for color shift, strength and softness.
- [x] **Softboxes** control the size, shape, placement and spread of direct highlights.
- [ ] Separate environment lighting from the visible backdrop. Check colored key, fill and rim contributions in both preview and export.

## 2 · Contours and relief

- [ ] **Sculpture** sweeps profiles along loops and knots. Close the seam before sharing twist, bend, taper, symmetry and repetition with existing types. **Relief** displaces a real 3D surface using height, bevel and repetition.
- [ ] **Topography** shares contours with Paper Cut and height maps with Relief. Handle closed islands and saddles. **Packing** controls density, gaps and size range and produces contacts for later soft bodies.
- [ ] Build a separate optional **2D relief effect** on masks from Bands, Hexagons, Polygons and Ridges. Try stacked paper with soft shadows, laser-cut acrylic, embossed stationery, ceramic tile and grout, topographic cardboard, raised metal and letterpress ink.
- [ ] Add orange-peel paint, embossing, wood grain, mineral veins, chips and contour lines. Test material continuity across faces. Add studio ground planes with contact shadows and optional reflections, plus light cookies for blinds and window frames.

## 3 · Curves and depth

- [ ] **Filaments** combines curve sampling and flow fields for bundles with density, curl, taper and stiffness. **Terrain** uses height maps, erosion, strata and terraces. Check high-density geometry and low-angle silhouettes.
- [ ] **Weave** alternates crossings with adjustable ribbon width and spacing. **Halftone** samples tonal forms with adjustable dot shape, pitch and contrast. Inspect at export size and thumbnail scale.
- [ ] Share attractors, repulsors and vortex fields. Add fabric weave, perforation, mesh, edge wear and color driven by curvature, height or orientation. Use true displacement for crumpled paper, corrugated metal and rippling silk. Feed the same geometry to lighting.
- [ ] Test silk and velvet under directional lights, alternating highlights on carbon fiber, and ink registration on paper. Add lens focus, aperture and volumetric haze alongside exposure, tone mapping and bloom.

## 4 · Growth and glass

- [ ] **Crystals** uses placement and branching rules for clusters, inclusions and varied facets. **Architecture** combines openings and repeated transforms for arches, stairs and portals with bounded recursion.
- [ ] **Growth** branches toward attractors with pruning and crowding controls. **Diffusion** evolves a repeatable grid with feed, removal and iteration controls. Share simulation scheduling with Fluid Ink.
- [ ] Add crystalline fractures, water droplets, directional grooves and varying film thickness. Compare interference colors with directional foil reflections under a rotating camera.
- [ ] Evaluate thickness-aware transmission for fluted glass and acrylic, scene reflections, refraction, colored shadows and spectral dispersion on fixed prism scenes. Prototype contact constraints, pressure and self-collision for milestone 5.

## 5 · Fabric and light

- [ ] **Silk** drapes a pinned mesh using gravity, tension and wind. Test self-intersections and dense folds. The silk material should work independently on existing Sheets.
- [ ] **Inflatables** uses Packing contacts, pressure, collision constraints, inflation and smoothing. Check seams, overlap and volume under compression.
- [ ] **Aurora** layers luminous curtains along flow fields. **Caustics** draws a 2D refracted light pattern. Both can progress independently of the physics work.
- [ ] Add thickness maps and thin-edge transmission. Explore subsurface scattering in wax, opal, vellum and porcelain. Test physically projected caustics with a transparent object over a matte receiver.

## Rendering research across all five milestones

- [ ] Record identical geometry, camera, light, seed, resolution, hardware, sample count and timing for each comparison. Include off-screen reflectors, overlapping glass and a diffuse control scene.
- [ ] Keep Raster for immediate feedback and Hybrid for progressive diffuse lighting. Distinguish the Sheets diffuse tracer from full GPU path tracing. Label approximations and unsupported effects accurately.
- [ ] Evaluate multi-bounce reflections, transmission, sampled area lights and aperture, dispersion, scattering and focused light. Publish limitations and cost alongside images. Promote proven features independently.
- [ ] Add full path-traced exports only when the editor and CLI can reproduce the selected mode with predictable resource use, cancellation and an explicit fallback on unsupported hardware.

## Integration checks

1. For every new generator, save three visually distinct recipes, matching thumbnails and a short exploration guide. Keep existing gallery names and recipes stable.
2. Verify deterministic output, JSON round trips, responsive controls, editor and CLI parity, and old gallery renders. Inspect sharp edges, clipping, shadows and texture scale at full size.
3. Run the PR checks described in [AGENTS.md](AGENTS.md). Review visual drift rather than automatically refreshing thumbnails. Document known limits in [the gallery guide](docs/gallery.md).
