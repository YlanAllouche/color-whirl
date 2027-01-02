# Gradient backgrounds

Open [Night Survey](https://ylanallouche.github.io/color-whirl/?look=Night%20Survey) or [Orbits](https://ylanallouche.github.io/color-whirl/?look=Orbits) and choose **Palette → Background → Linear** in Essentials. In All controls, use **Colors → Background**. Set the last swatch to `#231955` to match the comparison. Switch to **Radial** and move the center. Try the same settings on [Candyfloss](https://ylanallouche.github.io/color-whirl/?look=Candyfloss) and [Cobalt](https://ylanallouche.github.io/color-whirl/?look=Cobalt).

![Night Survey, Orbits, Candyfloss and Cobalt with the saved solid background, a linear gradient and an offset radial gradient](gradient-backgrounds.webp)

Each row uses the saved seed, camera and palette at 800 × 450. The gradient columns share the same stops. On Candyfloss, look for the same highlights on the spheres. On Cobalt, the original **Background glow** still brightens the center behind the folds.

## Controls

- **Add stop** splits the widest gap and samples the color between its neighbors. Use the color wells and sliders to edit two to eight stops. Move two stops to the same position for a hard edge.
- **Angle** turns clockwise from right (0°) to down (90°). The full gradient spans the projection of the canvas, including its corners.
- **Center X** and **Center Y** are measured from the top left. **Size** is the radius as a percentage of the shorter side, from 5% to 200%. The end colors extend beyond the first and last stops.
- Click **Background** to lock the gradient and solid fallback during randomization. **Adjust palette → Include background** applies to all stops. **Keep my colors** carries the gradient to another shape. **Colors only** takes the source look’s background.
- Switching between Linear and Radial retains both sets of controls. **Solid** returns to the saved solid color and removes the gradient. Undo restores it.

## Recipe example

Use this block inside a wallpaper recipe, or inside `c` in a saved lighting state. For the radial example change `type` to `"radial"`.

```json
{
  "backgroundColor": "#17163b",
  "backgroundGradient": {
    "type": "linear",
    "angle": 35,
    "centerX": 0.3,
    "centerY": 0.35,
    "size": 0.88,
    "stops": [
      { "position": 0, "color": "#ffce86" },
      { "position": 0.46, "color": "#dc6477" },
      { "position": 1, "color": "#231955" }
    ]
  }
}
```

Coordinates and positions use fractions. The normalizer keeps up to eight valid six-digit hex stops, clamps positions and sorts them stably. An unknown type or fewer than two valid stops falls back to `backgroundColor`. Old recipes keep their exact solid path, including the original Sheets glow. Save JSON and run `pnpm cli --config @look.json --output look.png` to render it again.

## Rendering notes

In [Brine](https://ylanallouche.github.io/color-whirl/?look=Brine), lower **Density** to expose more of the gradient between disks. Packing uses the solid background color as ink inside some ring motifs, so the rings keep their color as the gradient moves.

The backdrop stays fixed in screen space. **Render → Environment** controls lighting and reflections independently. In 3D the background uses an sRGB texture capped at 1536 pixels on the long side. Hard edges can soften at high resolution. Sheets overlays a brighter copy of the stops under its radial halo. Bloom can affect bright backgrounds. Background edits reuse the Hybrid and Sheets lighting solution. GPU path tracing remains preview-only.

Canvas and supported SVG exports use the same gradient coordinates. SVG preserves editable stops and retains the existing limits on materials and lighting. Opaque shapes can cover much of the background. Topography still uses the solid fallback for its contour fill mixes. Fluid Ink and Moiré sample the gradient through their ink, so their foreground colors can change too.
