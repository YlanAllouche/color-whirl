<script lang="ts">
  import { createEventDispatcher, onDestroy, onMount } from 'svelte';
  import type { WallpaperConfig } from './config/types/index.js';

  type Options = {
    recipe: WallpaperConfig | null;
    readonly: boolean;
    initialMeta: Record<string, unknown>;
    mode: 'embedded';
  };
  type Events = {
    ready: void;
    change: { recipe: WallpaperConfig; mode: 'embedded' };
    submit: { recipe: WallpaperConfig; meta: Record<string, unknown> };
    error: { message: string };
  };
  type Editor = {
    update(options: Options): void;
    submit(): void;
    getRecipe(): WallpaperConfig;
    dispose(): Promise<void>;
  };

  export let src = '/colorwhirl/index.html';
  export let recipe: Options['recipe'] = null;
  export let readonly = false;
  export let initialMeta: Options['initialMeta'] = {};
  export let accent = '';
  export let mode: 'embedded' = 'embedded';

  const dispatch = createEventDispatcher<Events>();
  let mounted = false;
  onMount(() => { mounted = true; });
  let frame: HTMLIFrameElement;
  let editor: Editor | undefined;

  $: options = { recipe, readonly, initialMeta, mode };
  $: editor?.update(options);
  $: if (editor) frame.contentDocument?.documentElement.style.setProperty('--accent', accent);

  function connect() {
    const client = frame.contentWindow as Window & {
      mountColorwhirl?: (options: Options, events: {
        [K in keyof Events]?: (event: CustomEvent<Events[K]>) => void
      }) => Editor;
    };
    if (!frame.contentDocument || !client?.mountColorwhirl) {
      dispatch('error', { message: 'Unable to load the same-origin ColorWhirl assets.' });
      return;
    }
    editor = client.mountColorwhirl(options, {
      change: event => dispatch('change', event.detail),
      submit: event => dispatch('submit', event.detail),
      error: event => dispatch('error', event.detail)
    });
    dispatch('ready');
  }

  export function submit() { editor?.submit(); }
  export function getRecipe() { return editor?.getRecipe() ?? null; }

  onDestroy(() => { void editor?.dispose(); });
</script>

{#if mounted}
  <iframe title="ColorWhirl editor" bind:this={frame} {src} on:load={connect}
    style="display:block;border:0;width:100%;height:100%"></iframe>
{/if}
