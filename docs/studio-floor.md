# Studio floor

Open [Parade](https://ylanallouche.github.io/color-whirl/?look=Parade) and turn on **Studio floor** under Lighting in Essentials or **Render** in All controls. Look just under the lowest loop. The floor catches a soft shadow while the original background shows through.

![Parade with the floor off and on, followed by Gumball over a linear background and Lacquer over a radial one.](studio-floor.webp)

Both Parade renders use the same saved camera, shape, lights and seed at 800 × 500. Only the floor changes. The bottom row shows the same floor settings on two different gradients.

## Place the camera

The floor stays horizontal as you orbit. Start with **Camera → Tilt** at 25° and leave some space below the shape. If the shadow is out of frame, zoom out. From below the floor it disappears, and the last few degrees above the horizon fade smoothly to avoid a dark line.

Try [Gumball](https://ylanallouche.github.io/color-whirl/?look=Gumball) at 24° elevation and 0.76 zoom, or [Lacquer](https://ylanallouche.github.io/color-whirl/?look=Lacquer) at 24° elevation and 0.8 zoom. Both saved cameras start at or below the horizon. Enabling the floor leaves the camera, automatic framing, lighting and palette alone.

## Shape the shadow

- **Floor height** starts at 0%, touching the lowest point of the rotated mesh. Lower it to −8% to make the shape float. Distance is measured as a fraction of the longest side of the mesh’s bounding box. The floor can drop as far as −30%.
- **Softness** spreads the edges of the tight contact shadow and the wider shadow around it. Try 15% for crisp contact or 85% for a broad falloff.
- **Shadow strength** controls opacity. Use a lighter touch on dark backgrounds. At 0% the receiver is removed.
- Click the **Studio floor** label to lock the settings during randomization. The checkbox turns the floor off without losing the sliders.

Open [Whorl](https://ylanallouche.github.io/color-whirl/?look=Whorl), set **Tilt** to 30° and **Zoom** to 0.68, then enable the floor. Choose **Palette → Background → Radial** with stops at `#fff0d6` and `#7893a8`. Watch the shadow under the gold strands as you lower the floor. Change the environment separately to move highlights on the strands.

## Rendering and recipes

Liquid, Sculpture, Relief and [Filaments](filaments.md) use the same floor in Raster and Hybrid, including PNG exports and the CLI. Add this field to a recipe, or inside `c` for a saved state.

```json
{
  "studioFloor": {
    "enabled": true,
    "height": 0,
    "softness": 0.4,
    "strength": 0.7
  }
}
```

Old recipes omit the block and render without a floor. Save JSON and run `pnpm cli --config @look.json --output look.png` to reproduce the image.

The transparent plane approximates ambient contact by projecting triangles from below and softening a height-weighted footprint. It treats the mesh as opaque, even for glass. The shadow stays under the object when the key light moves. It works independently of the regular Shadows switch and adds no reflection, horizon, bounced light or traced geometry. Hybrid still traces the object.

The floor uses a 384 × 384 two-channel texture. Fine gaps can merge at this resolution. Changing the shape recomputes the footprint. Softness filters the saved depths again. Height and nonzero strength use the same texture. Orbiting a Raster preview reuses the footprint. Hybrid rebuilds its camera-dependent view when the camera changes.
