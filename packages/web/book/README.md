# Publishing a chapter

The web build and dev server startup run `node book/build.mjs` from the web package. Restart dev after editing the source, or rerun the script. The generated `static/book/` directory is disposable.

Add a reviewed public Markdown file directly under `docs/` and register its filename stem and navigation label in `chapters`. Use one level-one title and unique plain level-two headings for the contents. Link chapters with relative Markdown paths and fragments, such as `path-export.md#convergence`. Use relative WebP, PNG or JPEG paths with descriptive alt text. Only referenced images are copied. Raw HTML is unsupported.

Link saved looks to the [live editor](https://ylanallouche.github.io/color-whirl/?look=Cobalt). The build checks the recipe filename and gives editor links a separate tab. Include a short experiment with a named look, the controls to change, expected results, export support and limits.

Build with `BASE_PATH=/color-whirl pnpm -F @wallpaper-maker/web build`. Preview with the same base path, then run `pnpm -F @wallpaper-maker/web verify:book` with `EDITOR_URL` set to the preview URL including the base path.
