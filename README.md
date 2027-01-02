# <img src="packages/web/static/favicon.svg" align="left" width="88" alt=""> ColorWhirl

**Wallpaper-as-code** &ensp; [Gallery](https://ylanallouche.github.io/color-whirl/) · [Open&nbsp;the&nbsp;editor](https://ylanallouche.github.io/color-whirl/?editor) · [Documentation](https://ylanallouche.github.io/color-whirl/book/)

Design a wallpaper in your browser and save it as a JSON recipe. The recipe keeps the seed, palette, and settings together so you can edit it later or render variations from the command line.

Pick an image to open its recipe in the editor.

| [![Folded blue sheets](packages/web/src/lib/gallery/thumbnails/Cobalt.webp)<br>Cobalt](https://ylanallouche.github.io/color-whirl/?look=Cobalt) | [![Layers of cut paper in warm colors](packages/web/src/lib/gallery/thumbnails/Papaya.webp)<br>Papaya](https://ylanallouche.github.io/color-whirl/?look=Papaya) | [![Violet and pink liquid forms against deep blue](packages/web/src/lib/gallery/thumbnails/Ion%20Bloom.webp)<br>Ion Bloom](https://ylanallouche.github.io/color-whirl/?look=Ion%20Bloom) |
| :---: | :---: | :---: |
| [![A striped ribbon knotted against golden yellow](packages/web/src/lib/gallery/thumbnails/Parade.webp)<br>Parade](https://ylanallouche.github.io/color-whirl/?look=Parade) | [![Currents of red, cyan and royal blue ink](packages/web/src/lib/gallery/thumbnails/Riptide.webp)<br>Riptide](https://ylanallouche.github.io/color-whirl/?look=Riptide) | [![Rows of colorful starbursts](packages/web/src/lib/gallery/thumbnails/Marigold.webp)<br>Marigold](https://ylanallouche.github.io/color-whirl/?look=Marigold) |
| [![Waves of blue and green moiré](packages/web/src/lib/gallery/thumbnails/Tidal%20Light.webp)<br>Tidal Light](https://ylanallouche.github.io/color-whirl/?look=Tidal%20Light) | [![Glossy spheres in pink, peach, and violet](packages/web/src/lib/gallery/thumbnails/Candyfloss.webp)<br>Candyfloss](https://ylanallouche.github.io/color-whirl/?look=Candyfloss) | [![Interwoven bands of teal, orange, and cream](packages/web/src/lib/gallery/thumbnails/Undertow.webp)<br>Undertow](https://ylanallouche.github.io/color-whirl/?look=Undertow) |

## Try a different palette

Open [Papaya](https://ylanallouche.github.io/color-whirl/?look=Papaya), then go to **Gallery** and set **Apply** to **Colors only**. Choose **Ion Bloom** to see the same paper cutouts in violet, pink, and blue.

The gallery has 140 designs across 20 generators. You can borrow a palette from any of them, lock the colors, and randomize the rest.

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

[Automate your wallpaper](https://ylanallouche.github.io/color-whirl/book/wallpaper-automation.html). Recolor Skerries with pywal or Matugen, then use Ansible to render a different seed and size for a second screen.

## Working with ColorWhirl

Run `pnpm dev` after the build above to start the editor locally. Open the address printed by Vite, or use the [live editor](https://ylanallouche.github.io/color-whirl/).

[Gallery recipes](packages/web/src/lib/gallery/recipes) · [JSON schema](packages/core/schema/wallpaper-config.v1.schema.json) · [Embed the editor](docs/embedding.md) · [Recipe guide for LLMs](docs/llm_consumer.md)

[Roadmap](ROADMAP.md) · [Contributing](AGENTS.md) · [Apache 2.0 license](LICENSE)
