# ColorWhirl

ColorWhirl generates wallpaper images from structured recipes.

[Explore the gallery and editing guide](docs/gallery.md)
[Development roadmap](ROADMAP.md) · [Contribution and verification guide](AGENTS.md)

You can use it in three ways:

- Web editor (standalone SvelteKit shell)
- Reusable editor component (`@wallpaper-maker/editor-core`)
- CLI (`colorwhirl`) for scripted generation

## Quickstart

### One-time CLI usage (no install)

```bash
npx colorwhirl --config '{"type":"popsicle","width":1920,"height":1080,"colors":["#111827","#2563eb","#22d3ee"]}' --output wallpaper.png
```

### Global CLI install

```bash
npm i -g colorwhirl
colorwhirl --config @config.json --output wallpaper.png
```

### From this repository

```bash
pnpm install
pnpm build:cli
npm i -g .
colorwhirl --help
```

If your npm global prefix is user-writable, the install works without `sudo`.

## CLI Config Input Modes

`--config` supports:

- Base64url app state payload (`?cfg=` compatible)
- Inline JSON object (recipe or full app state)
- JSON file path
- Forced file mode with `@` prefix

Examples:

```bash
colorwhirl --config @wallpaper.json --output out.png
colorwhirl --config '{"v":1,"c":{"type":"svg2d"},"f":"png","m":"raster"}'
colorwhirl generate --config @wallpaper.json
```

## Shareable Web Links (`?cfg=`)

The standalone web shell stores editor state in the `cfg` URL parameter.

- Copy a URL from the web app to share a specific recipe
- Pass the same payload to CLI with `--config`

## Practical Pipeline Example (pywal/matugen style)

```bash
colorwhirl --config @recipe.json --output "$HOME/.cache/current-wallpaper.png"
wal -i "$HOME/.cache/current-wallpaper.png"
```

For Ansible/template automation, render with CLI first, then use your existing template role to propagate palette values.

## Docs

- LLM usage guide: `docs/llm_consumer.md`
- Editor embedding API: `docs/embedding.md`
- Config schema: `packages/core/schema/wallpaper-config.v1.schema.json`


```bash

cwurl() { node --input-type=module -e 'import { readFileSync } from "node:fs"; const payload = JSON.parse(readFileSync(process.argv[1], "utf8")); const state = payload?.v === 1 && payload?.c ? payload : { v: 1, c: payload, f: "png", m: "raster" }; const cfg = Buffer.from(JSON.stringify(state), "utf8").toString("base64url"); console.log(`https://ylanallouche.github.io/color-whirl/?cfg=${encodeURIComponent(cfg)}`);' "$1"
}
```
https://ylanallouche.github.io/color-whirl/?cfg=eyJ2IjoxLCJjIjp7InR5cGUiOiJwb3BzaWNsZSIsInNlZWQiOjMzMjM1MzQ4OTMsIndpZHRoIjoxOTIwLCJoZWlnaHQiOjEwODAsImNvbG9ycyI6WyIjZTQxYzIzIl0sImJhY2tncm91bmRDb2xvciI6IiMwMDMyNGQiLCJwYWxldHRlIjp7Im92ZXJyaWRlcyI6W119LCJ0ZXh0dXJlIjoiZHJ5d2FsbCIsInRleHR1cmVQYXJhbXMiOnsiZHJ5d2FsbCI6eyJncmFpbkFtb3VudCI6MC43MTgxMzE0NDU5ODcxMjA5LCJncmFpblNjYWxlIjoyLjkwMTg0ODUzMjU5NzU3ODd9LCJnbGFzcyI6eyJzdHlsZSI6InNpbXBsZSJ9LCJjZWwiOnsiYmFuZHMiOjUsImhhbGZ0b25lIjpmYWxzZX19LCJlbWlzc2lvbiI6eyJlbmFibGVkIjpmYWxzZSwicGFsZXR0ZUluZGV4IjowLCJpbnRlbnNpdHkiOjcuNTgxODEyNzAxMzU1NTY4fSwiYmxvb20iOnsiZW5hYmxlZCI6ZmFsc2UsInN0cmVuZ3RoIjoxLjMyNzY4OTc0ODc2OTQyMzUsInJhZGl1cyI6MC43ODgyMTUyNTI4NTUyNjE0LCJ0aHJlc2hvbGQiOjAuODQxNDU2ODM2MTE4NjAyMX0sImNhbWVyYSI6eyJtb2RlIjoibWFudWFsIiwicGFkZGluZyI6MC44OTc2NzMwNjc3OTk4NjcsImRpc3RhbmNlIjoyNi4zMjQ1NTY3MzE2OTI4OCwiem9vbSI6MC44MzY2OTQ4NzY2NTYyMzYzLCJwYW5YIjoxLjkxNDc2ODA1MDc4NjQyNDksInBhblkiOjEuMzcyMzI3NDc3NjM4ODQ3LCJhemltdXRoIjoyMjIuNjY5NTMxNjY1NjU5MDQsImVsZXZhdGlvbiI6NTkuNjM5MzQzMDUxNjE5MDg2LCJuZWFyIjowLjY5NTQ5NzE5Mjk0NzM2NjIsImZhciI6NDQ0OC4zNjExMjk1MTk1NjN9LCJsaWdodGluZyI6eyJlbmFibGVkIjp0cnVlLCJpbnRlbnNpdHkiOjEuODE2MzM4NzM5MTIyMzc0NCwicG9zaXRpb24iOnsieCI6OS40MDkxODE5OTI4NzQyMywieSI6LTAuNDcyMzM3MTQ1MTI1ODI3MzYsInoiOjMuODk2MTY3OTY0NTY1MDM0N30sImFtYmllbnRJbnRlbnNpdHkiOjAuOTY3NzUyNzc2NDgzNDI1MX0sImVudmlyb25tZW50Ijp7ImVuYWJsZWQiOnRydWUsImludGVuc2l0eSI6MS4wNDgxNTA2Njg3Nzg4OTIyLCJyb3RhdGlvbiI6MjU0Ljk2ODE5NDYwMDQ1ODMzLCJzdHlsZSI6InN0dWRpbyJ9LCJzaGFkb3dzIjp7ImVuYWJsZWQiOnRydWUsInR5cGUiOiJwY2Zzb2Z0IiwibWFwU2l6ZSI6NDA5NiwiYmlhcyI6LTAuMDAwODE3NzEyNDIwNzE5NTE1Niwibm9ybWFsQmlhcyI6MC4wMzEzNTYxNzQ2NTg4MzE1OTR9LCJyZW5kZXJpbmciOnsidG9uZU1hcHBpbmciOiJhY2VzIiwiZXhwb3N1cmUiOjEuMDE0MTc0Mjc4OTEwNDgxfSwiZ2VvbWV0cnkiOnsicXVhbGl0eSI6MX0sImZhY2FkZXMiOnsic2lkZSI6eyJlbmFibGVkIjpmYWxzZSwidGludENvbG9yIjoiI2ZmZmZmZiIsInRpbnRBbW91bnQiOjAsIm1hdGVyaWFsQW1vdW50IjowLCJyb3VnaG5lc3MiOjAuMjMzMzAwNzE5MzY5OTQxNTcsIm1ldGFsbmVzcyI6MC40NTgyMjAxNjExMTc2MDI2NiwiY2xlYXJjb2F0IjowLjA5NDEzMjU3NTU3NjI3NzE5LCJlbnZJbnRlbnNpdHlNdWx0IjowLjg5ODUyODc2ODg2Mzc0Mjd9LCJncmF6aW5nIjp7ImVuYWJsZWQiOmZhbHNlLCJtb2RlIjoiYWRkIiwiY29sb3IiOiIjZmZmZmZmIiwic3RyZW5ndGgiOjAuNjIxNDQ1OTg2NTM3Mzk1NCwicG93ZXIiOjQuNTU4MDMxMDAwODc4ODUxLCJ3aWR0aCI6MC43MTg0NzUyMjM3Mzc3MDUyLCJub2lzZSI6MH0sIm91dGxpbmUiOnsiZW5hYmxlZCI6ZmFsc2UsImNvbG9yIjoiIzBiMGIxMCIsInRoaWNrbmVzcyI6MC4wMzEzNzM5MzI2OTI4NzA2Niwib3BhY2l0eSI6MC41ODY0Mjg0NjM1NzkyNDh9fSwiZWRnZSI6eyJob2xsb3ciOmZhbHNlLCJzZWFtIjp7ImVuYWJsZWQiOmZhbHNlLCJjb2xvciI6IiMwYjBiMTAiLCJvcGFjaXR5IjowLjY1LCJ3aWR0aCI6MC4wMiwibm9pc2UiOjAsImVtaXNzaXZlSW50ZW5zaXR5IjowfSwiYmFuZCI6eyJlbmFibGVkIjpmYWxzZSwiY29sb3IiOiIjZmZmZmZmIiwib3BhY2l0eSI6MC4yNSwid2lkdGgiOjAuMDYsIm5vaXNlIjowLCJlbWlzc2l2ZUludGVuc2l0eSI6MH19LCJidWJibGVzIjp7ImVuYWJsZWQiOmZhbHNlLCJtb2RlIjoidGhyb3VnaCIsImludGVyaW9yIjp7ImVuYWJsZWQiOnRydWV9LCJmcmVxdWVuY3kiOjEuOCwiZnJlcXVlbmN5VmFyaWFuY2UiOjAuMjIsImNvdW50Ijo4LCJyYWRpdXNNaW4iOjAuMTIsInJhZGl1c01heCI6MC4zOCwic29mdG5lc3MiOjAuMDYsIndhbGxUaGlja25lc3MiOjAuMDgsInNlZWRPZmZzZXQiOjB9LCJ2b3Jvbm9pIjp7ImVuYWJsZWQiOmZhbHNlLCJzcGFjZSI6IndvcmxkIiwia2luZCI6ImVkZ2VzIiwic2NhbGUiOjkuNTAxOTY3MjA1ODUxNzE3LCJzZWVkT2Zmc2V0IjotMzEsImFtb3VudCI6MC44MiwiZWRnZVdpZHRoIjowLjA3NTUxMjUwMDM3OTkyMTYsInNvZnRuZXNzIjowLjY2MTI0NTYzODgzNTY3NDQsImNvbG9yU3RyZW5ndGgiOjAuMjUsImNvbG9yTW9kZSI6ImxpZ2h0ZW4iLCJ0aW50Q29sb3IiOiIjZmZmZmZmIiwibWF0ZXJpYWxNb2RlIjoiYm90aCIsIm1hdGVyaWFsS2luZCI6Im1hdGNoIiwicm91Z2huZXNzU3RyZW5ndGgiOjAuNDIsIm5vcm1hbFN0cmVuZ3RoIjowLjM0LCJub3JtYWxTY2FsZSI6MC43MTk2NjQ0Njg0MzI4NzE5LCJjcmFja2xlQW1vdW50IjowLCJjcmFja2xlU2NhbGUiOjE0LCJudWNsZXVzIjp7ImVuYWJsZWQiOmZhbHNlLCJzaXplIjowLjA5LCJzb2Z0bmVzcyI6MC4yOCwic3RyZW5ndGgiOjAuNywiY29sb3IiOiIjZmZmZmZmIn19LCJjb2xsaXNpb25zIjp7Im1vZGUiOiJub25lIiwiY2FydmUiOnsiZGlyZWN0aW9uIjoib25lV2F5IiwibWFyZ2luUHgiOjAsImVkZ2UiOiJoYXJkIiwiZmVhdGhlclB4IjowLCJmaW5pc2giOiJub25lIiwiZmluaXNoQXV0b0RlcHRoTXVsdCI6MX19LCJzdGlja0NvdW50IjoxNDIsInN0aWNrT3ZlcmhhbmciOjEyMS40ODM1NzcyMDEyNDcyLCJyb3RhdGlvbkNlbnRlck9mZnNldFgiOjE4LjQyNzI5Mjc3MDA3MDM4LCJyb3RhdGlvbkNlbnRlck9mZnNldFkiOi0xMi4yNzQ1MjE4NzkwMzAyMDMsInN0aWNrR2FwIjowLjg0LCJzdGlja1NpemUiOjEuMzIwOTUwMDAyMzY3Nzc2Nywic3RpY2tSYXRpbyI6NS41MzIzMDcxNDYwNDczMzcsInN0aWNrVGhpY2tuZXNzIjoxLjE5ODUwMDU1MTk4OTk2MSwic3RpY2tFbmRQcm9maWxlIjoicm91bmRlZCIsInN0aWNrUm91bmRuZXNzIjowLjI4Njg4NjMxODQ2MDYwMDcsInN0aWNrQ2hpcEFtb3VudCI6MCwic3RpY2tDaGlwSmFnZ2VkbmVzcyI6MCwic3RpY2tCZXZlbCI6MC4yNjU5NDY3NTcyNDYzODA0NSwic3RpY2tPcGFjaXR5IjoxfSwiZiI6InBuZyIsIm0iOiJyYXN0ZXIifQ
