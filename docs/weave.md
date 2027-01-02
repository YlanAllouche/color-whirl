# Weave

Follow one ribbon across the frame. In a plain weave it goes over one ribbon, under the next, then back up. The **Crossing pattern** menu changes that route without changing the palette or spacing.

## See the depth

Open [Loom](https://ylanallouche.github.io/color-whirl/?look=Loom). Lower **Depth** to zero. The thin edge stripes still show which ribbon crosses on top. Raise Depth to 1 and watch the highlights curve across the ribbon and the shadows gather at each underpass.

![Matching center crops of Loom, flat on the left and shaded on the right](weave-depth.webp)

Both crops use seed 789 at 1920 × 1080. Only Depth changes. Try turning **Edge stripe** down to zero for a softer finish.

## Follow the pattern

- [Loom](https://ylanallouche.github.io/color-whirl/?look=Loom) uses **Plain**. Turn **Angle** to zero and follow a single row to see the alternating crossings.
- [Osier](https://ylanallouche.github.io/color-whirl/?look=Osier) uses **Basket**. Pairs of ribbons travel together. Raise **Ribbon width** to 0.9 to close most of the gaps.
- [Braid](https://ylanallouche.github.io/color-whirl/?look=Braid) uses **Twill**. Each row shifts the over-two, under-two sequence by one crossing, forming diagonals.
- [Selvedge](https://ylanallouche.github.io/color-whirl/?look=Selvedge) uses **Chevron**. The diagonal reverses every four columns. Increase **Spacing** to 140 to see the turns.

## Size and color

**Spacing** measures center-to-center distance on a short side of 1,000 units. At 100, ten intervals fit across that side before rotation. **Ribbon width** is a fraction of the spacing. Set it to 0.5 for equal bands and gaps.

Set **Color scatter** to zero to give the first half of the palette to horizontal ribbons and the remaining colors to vertical ones before rotation. At 1, each ribbon picks a seeded color from the entire palette. The seed also shifts the crossing pattern and its position. A single color works well with strong depth.

Try a [gradient background](gradient-backgrounds.md) with narrow ribbons. The gradient stays fixed to the frame while you rotate the weave.

## Export

The editor and CLI support PNG, JPG, WebP and SVG. SVG uses vector rectangles and gradients. Viewers can differ slightly at antialiased edges. The preview keeps the original layout even when its canvas rounds to whole pixels. Extreme panoramas use at most 96 spacing intervals along the long side to bound the number of crossings.
