# Embed ColorWhirl in SvelteKit

Build the local Svelte 5 dependency from a ColorWhirl checkout with Node 20 and pnpm 8.15.4.

```sh
pnpm install --frozen-lockfile
pnpm -F @wallpaper-maker/core build
pnpm -F @wallpaper-maker/editor-core build
```

In a separate SvelteKit repository next to that checkout, install the **dist directory**. Adjust the relative path for your checkout.

```sh
pnpm add file:../color-whirl/packages/editor-core/dist
pnpm exec colorwhirl-assets
```

Run `pnpm exec colorwhirl-assets` before dev and production builds. It stages the compiled editor, workers, fonts and gallery in `static/colorwhirl`. Reserve that directory for generated files and ignore it in Git. The command overwrites matching files and leaves old hashed files in place. After changing ColorWhirl, rebuild, reinstall the file dependency and stage again.

## Host page

```svelte
<script lang="ts">
  import { base } from '$app/paths';
  import { ColorwhirlEditor, type WallpaperConfig } from '@wallpaper-maker/editor-core';

  let editor: InstanceType<typeof ColorwhirlEditor>;
  let ready = false;
  let saved: WallpaperConfig | null = null;
</script>

<button disabled={!ready} on:click={() => editor.submit()}>Save to project</button>
{#if saved}Saved {saved.type} at {saved.width} × {saved.height}{/if}

<div style="height: 85dvh">
  <ColorwhirlEditor
    bind:this={editor}
    src={base + '/colorwhirl/index.html'}
    accent="#078364"
    initialMeta={{ project: 'demo' }}
    on:ready={() => ready = true}
    on:change={event => console.log(event.detail.recipe.type)}
    on:submit={event => saved = event.detail.recipe}
    on:error={event => console.error(event.detail.message)}
  />
</div>
```

The host renders on the server. After hydration one same-origin frame fills its container. Give the container a height. For a different static directory, run e.g. `pnpm exec colorwhirl-assets static/tools/editor` and set `src` to `base + '/tools/editor/index.html'`. Serve the directory intact with permission to load same-origin frames, scripts and workers. Use trusted assets only. The frame isolates layout, global CSS and shortcuts, but shares the host origin and is not a security boundary.

## State and actions

- Pass a saved `WallpaperConfig` as `recipe` or omit it for the default. Replace the prop to load a new recipe. Keep drafts from `change` separate from that input. The event includes `{ recipe, mode }` and can also fire at initialization.
- After `ready`, `getRecipe()` returns a normalized snapshot and `submit()` emits `{ recipe, meta }` with the supplied `initialMeta`. Before readiness they return null and do nothing, respectively. Save in the host's submit handler. The editor makes no persistence requests.
- Set `accent` to override the primary CSS accent. Host styles and actions stay outside the frame. The editor retains its own gallery, JSON, export and history controls. `readonly` disables pointer input on form controls only.
- The local build uses embedded mode. It ignores host query parameters and does not persist layout or favorites. Removing the component tears down the editor. Save a snapshot before removal to restore it later.

## Smoke check

Load a saved [Cabana](https://ylanallouche.github.io/color-whirl/?look=Cabana) recipe. Change the first swatch, save, and check that the submitted color and project match. Switch to **All controls**, open Gallery, and try [Cobalt](https://ylanallouche.github.io/color-whirl/?look=Cobalt). Verify the host URL, styles and storage stay unchanged. Remove and restore the component and check for one editor and one submit per click.

## Workspace entry

The public site continues to import the source entry in standalone mode. Only the package build resolves the shared UI through its own `$lib` alias. The consuming site keeps its own `$lib` and needs no ColorWhirl routes or workspace dependencies. The source entry also retains `registerColorwhirlEditorElement()` for existing workspace users. The built dependency exposes the Svelte component and recipe type only.
