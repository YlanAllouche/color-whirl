# <img src="packages/web/static/favicon.svg" width="44" height="44" align="middle" alt=""> ColorWhirl

**Wallpaper-as-code** · [Open the editor](https://ylanallouche.github.io/color-whirl/) · [Editing guide](docs/gallery.md)

Design a wallpaper in your browser and save it as a JSON recipe. The recipe keeps the seed, palette, and settings together so you can edit it later or render variations from the command line.

The gallery spans 20 generators. Pick an image to open it in the editor.

| [![Folded blue sheets](packages/web/src/lib/gallery/thumbnails/Cobalt.webp)<br>Cobalt](https://ylanallouche.github.io/color-whirl/?look=Cobalt) | [![Rows of colorful starbursts](packages/web/src/lib/gallery/thumbnails/Marigold.webp)<br>Marigold](https://ylanallouche.github.io/color-whirl/?look=Marigold) | [![Swirls of teal, gold and cream ink](packages/web/src/lib/gallery/thumbnails/Malachite.webp)<br>Malachite](https://ylanallouche.github.io/color-whirl/?look=Malachite) |
| :---: | :---: | :---: |
| [![Glossy spheres in pink, peach and violet](packages/web/src/lib/gallery/thumbnails/Candyfloss.webp)<br>Candyfloss](https://ylanallouche.github.io/color-whirl/?look=Candyfloss) | [![Green islands drawn with contour lines](packages/web/src/lib/gallery/thumbnails/Skerries.webp)<br>Skerries](https://ylanallouche.github.io/color-whirl/?look=Skerries) | [![Layers of cut paper in warm colors](packages/web/src/lib/gallery/thumbnails/Papaya.webp)<br>Papaya](https://ylanallouche.github.io/color-whirl/?look=Papaya) |

## Try a different palette

Open [Papaya](https://ylanallouche.github.io/color-whirl/?look=Papaya), then go to **Gallery** and set **Apply** to **Colors only**. Choose **Skerries** to keep the paper cutouts and trade the sunset colors for shades of green.

You can borrow a palette from any of the 140 gallery designs. To try a new composition, lock the colors and randomize the rest.

Use **Export** for the image or **Save JSON** for the recipe. To share an editable copy, send the URL from your browser.

## Render a recipe from the command line

To render [Skerries](packages/web/src/lib/gallery/recipes/Skerries.json) at 1920 × 1080, run these commands from the repository root with Node.js 20 and pnpm 8.

```sh
pnpm install --frozen-lockfile
pnpm build:cli
cp packages/web/src/lib/gallery/recipes/Skerries.json islands.json
pnpm cli --config @islands.json --output islands.png
```

Change the `seed` in `islands.json` from `130` to `131` and rerun the last command. You'll get a different coastline with the same palette and contour styling.

The `@` tells the CLI to read a file. You can also pass inline JSON or the `cfg` value from an editor link. PNG is the default. Use `--format jpg`, `--format webp`, or `--format svg` for generators that support it.

## Working with ColorWhirl

Run `pnpm dev` after the build above to start the [local editor](http://localhost:5173/).

[Gallery recipes](packages/web/src/lib/gallery/recipes) · [JSON schema](packages/core/schema/wallpaper-config.v1.schema.json) · [Embed the editor](docs/embedding.md) · [Recipe guide for LLMs](docs/llm_consumer.md)

[Roadmap](ROADMAP.md) · [Contributing](AGENTS.md) · [Apache 2.0 license](LICENSE)
