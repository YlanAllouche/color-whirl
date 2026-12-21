# Working on ColorWhirl

Read [ROADMAP.md](ROADMAP.md) for the current workstreams and [docs/gallery.md](docs/gallery.md) for recipe compatibility and visual checks.

## Parallel work

- Use one thread and worktree per active track. Keep the shared checkout available for coordination. Start each focused branch from updated `origin/main`, target `main`, and use conventional commits. After a squash merge, start the next PR from the new base so earlier commits stay out of the diff.
- Integrate small, independently usable changes. Each release in the roadmap can span several PRs. Pull in upstream changes before handoff when shared files have moved, then rerun affected checks. Preserve other worktrees, running servers and unrelated user changes.
- Keep generator math and controls in feature-specific modules. Keep edits to shared registration, normalization, editor layout, preview and export code narrow. Describe shared interfaces and dependencies in the PR so another track can build on them.
- Use the track ports below for local previews with `--strictPort`. Set `EDITOR_URL` for the editor test so it exercises your own checkout. Port 5173 is the integrated preview.

| Track | Port | First integration |
| --- | ---: | --- |
| 3D | 5174 | Paper Cut, then Liquid |
| 2D | 5175 | Fluid Ink, then Moiré |
| Materials | 5176 | Reusable finishes and satin |
| Studio | 5177 | Colored lighting and studio presets |
| Rendering research | 5178 | Reproducible glass and mirror comparisons |

## Implementation

- Keep existing JSON working. Give new settings neutral defaults for old recipes. Document deliberate differences with before and after examples. Keep effects opt-in and independent of unrelated settings.
- For new types, follow the path through core config types, defaults, normalization, pruning, schema, seeded randomization, renderer and public exports. Check editor registration, Essentials, detailed controls, locks, preview dependencies, history, saved JSON and CLI output. Expose only supported render and export modes.
- Keep random choices deterministic. Compare the same seed, dimensions and camera after preview settles. Check mobile layout, interaction cost and export at the intended size. Avoid rebuilding expensive geometry or lighting for unrelated edits.
- Add at least three distinct saved looks for each new generator. Use unique names, one JSON and one matching WebP per look. Update only specific, reviewed thumbnails. Never regenerate baselines just to pass a check.

## Verification

Use the lockfile with the pnpm and Node versions in the PR workflow. Install dependencies separately in each worktree. Set `PUPPETEER_EXECUTABLE_PATH` if using system Chrome or Chromium.

```sh
pnpm install --frozen-lockfile
pnpm build:cli
pnpm verify:core
pnpm -F @wallpaper-maker/web check
pnpm -F @wallpaper-maker/web build
pnpm gallery:check Cobalt Candyfloss
```

Run `pnpm -F @wallpaper-maker/web preview --host 127.0.0.1 --port 5174 --strictPort` and, in another terminal, `EDITOR_URL=http://127.0.0.1:5174 pnpm verify:editor`. Substitute the track port. Use `dev` instead of `preview` while editing.

Add deterministic core tests as `packages/core/src/*.verify.ts`. The core check runs their compiled files. Use `pnpm gallery:update "New look"` to generate a specific thumbnail and `pnpm gallery:check` for the full comparison. Use ImageMagick 7.1.2-29 for gallery checks and thumbnail updates to match CI.

Include verification results, visual examples for visible changes, compatibility notes and remaining limitations in the PR. Default to squash merging after review. Leave the merge decision to the coordinator or user unless the task explicitly includes it.
