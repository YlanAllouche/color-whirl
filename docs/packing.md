# Packing

Packing places whole disks in the frame. Pick a look, keep its seed, and try moving **Density** from 0.3 to 1. Large disks keep their positions while smaller ones fill the spaces between them. A density of zero clears the frame.

| Try a look | Explore |
| --- | --- |
| [Brine](https://ylanallouche.github.io/color-whirl/?look=Brine) | Solid disks. Raise **Smallest radius** from 5 to 25 to clear out the fine speckles. Increase **Gap** to let more dark blue show through. |
| [Mod Club](https://ylanallouche.github.io/color-whirl/?look=Mod%20Club) | Split disks. Set **Angle variation** to zero and turn **Angle** to line up the cuts. Raise variation toward 1 for independently rotated halves. |
| [Moonlet](https://ylanallouche.github.io/color-whirl/?look=Moonlet) | Orbit disks. Set **Ring offset** to zero for targets or near 1 for crescents. Reduce **Rings** to 3 for heavier bands. Tiny disks use fewer rings so they stay legible. |

The short side is 1,000 units. A radius of 50 gives a diameter of 10% of that side. Set both radii equal for uniform sizes. **Gap** is the minimum distance between disks, with half that clearance at the frame. Changing either radius, the gap, the seed or the aspect ratio generates a new arrangement. Changing colors or motifs keeps it in place.

The editor and CLI support PNG, JPG, WebP and vector SVG. For example, after building the CLI, run

```sh
pnpm cli --config @packages/web/src/lib/gallery/recipes/Moonlet.json --format svg --output moonlet.svg
```

## Layout data

Call `buildPackingLayout(seed, width / height, packing)` from `@wallpaper-maker/core` with normalized settings. It returns frame dimensions, disks and a list of nearby pairs. Each pair indexes two disks with `a < b`. The unit normal `(nx, ny)` points from a to b. The surface distance is `separation`, and `touching` means the pair is at the requested gap within numerical tolerance. Pairs up to one quarter of the smaller radius beyond the gap are included.

Density controls the fraction of a placement sequence, weighted equally by disk count and covered area. The layout stops after 4,096 disks, 24,000 attempts or 900 consecutive misses. Tiny disks and very wide or tall frames can therefore leave open space even at full density.
