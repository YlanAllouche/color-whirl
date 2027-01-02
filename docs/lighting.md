# Lighting and camera

In **All controls**, open **Lighting**. Switch [Candyfloss](https://ylanallouche.github.io/color-whirl/?look=Candyfloss) from Neutral to Afterglow. Watch the rim of each sphere turn blue.

![Neutral and Afterglow on Candyfloss and Citadel, each in Raster and Hybrid](studio.webp)

## Studio lights

**Key** sets the main light color. **Fill** lights the opposite side. **Rim** catches edges from behind. Move the key position to turn the group. **Intensity** changes the main light, **Rim strength** scales the rim relative to it and **Ambient** lifts dark areas.

For a soft contact shadow below an object, try [Studio floor](studio-floor.md).

## Softboxes

Enable **Softbox** on [Citadel](https://ylanallouche.github.io/color-whirl/?look=Citadel). Choose Window for a broad reflection or Strip for a thin one. Each row below shows the panel off, at size 5 and at size 12.

![A widening reflection on Candyfloss and Citadel in two different finishes](softbox.webp)

**Shape** sets the proportions. **Size** sets the long side. **Rotation** turns the panel in place. **Azimuth** moves it around the object and **Elevation** raises it. The panel borrows the key color and has its own **Power**. **Softness** spreads the highlight without blurring cast shadows.

## Reflections

Under **Render**, enable **Environment**. Compare Studio, Overcast and Sunset. Choose Gradient to set sky, horizon and ground colors. Try Aurora at 0° and 150°. **Tilt** tips the horizon, **Rotation** turns the panorama and **Intensity** changes its brightness.

![Studio, Aurora at two rotations and Ember reflected in Candyfloss and Citadel](gradient-environments.webp)

To change the visible backdrop, use [Background](gradient-backgrounds.md).

## Shadows and exposure

Only the key casts raster shadows. Compare **PCF Soft** and **VSM**. Increase map size for detail. Small amounts of bias and normal bias can remove surface speckles. Too much separates the shadow from its object.

**Exposure** adjusts brightness. **ACES** rolls bright highlights into white more gradually. Raise **Geometry quality** to smooth coarse silhouettes at the cost of a slower preview.

## Framing

**Auto** fits the shape with the chosen padding. Switch to **Manual** for repeatable comparisons. Use distance and zoom to frame the subject, pan to move it, then rotate and tilt the camera. If a surface vanishes abruptly, check whether the near or far clipping plane cuts through it.
