# Publishing documentation

The web build and dev server run `node book/build.mjs` from the web package. Rerun it after editing the source. The generated `static/book/` directory is disposable. Keep existing page names so shared links continue to work.

Add a Markdown file under `docs/`. Use one title and unique level-two headings. Register general guides in `groups` in `reference.mjs`. Link pages with relative paths such as `effects.md#carve`. Use local images with descriptive alt text. The build checks headings, image files and named gallery looks. It gives [live editor](https://ylanallouche.github.io/color-whirl/?look=Cobalt) links a separate tab.

## Add a wallpaper type

1. Add one entry to `variations` in `examples.mjs`. Choose a gallery look, a visible setting, its recipe path and one new value. The slug matches the Markdown filename. The index and navigation use the recipe type.
2. In `remixes.mjs`, use the same slug to name two contrasting gallery looks and describe a fourth look. Change several shape, color or lighting settings together in `edits`. Nested fields override the original recipe and arrays replace whole arrays. Keep the seed fixed.
3. Explain the change in a sentence. Group the other controls by what people can do with them. Link to shared controls instead of repeating them.
4. Render the comparison and remix at the same size from the repository root. For example, to update Sheets with ImageMagick 7.1.2-29 and Chromium installed, run

```sh
pnpm build:cli
node scripts/gallery.mjs --artwork Cobalt
node packages/web/book/render-examples.mjs sheets
node packages/web/book/render-examples.mjs --remix sheets
```

Inspect and commit the original under `packages/web/src/lib/gallery/artwork/` and both variants under `docs/examples/` and `docs/examples/remixes/`. Leave gallery thumbnails alone. The index uses them for quick loading. Guides use large artwork when available and fall back to thumbnails for related looks in a clean checkout.

## Verify

Build with `BASE_PATH=/color-whirl pnpm -F @wallpaper-maker/web build`. Preview with the same base path. Set `EDITOR_URL` to the preview URL including that path, then run `pnpm -F @wallpaper-maker/web verify:book`. The test opens every page without JavaScript, checks mobile and desktop layouts and decodes the example links.
