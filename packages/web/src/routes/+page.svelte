<script lang="ts">
  import { setContext, onMount } from 'svelte';
  import { page } from '$app/stores';
  import { pushState, replaceState } from '$app/navigation';
  import Landing from '$lib/gallery/Landing.svelte';
  import { urlWriterKey, type UrlWriter } from '$lib/app/url/writer';

  // Keep the router's history indices intact when the editor serializes a recipe.
  setContext<UrlWriter>(urlWriterKey, (url, mode) => {
    if (mode === 'push') pushState(url, {});
    else replaceState(url, {});
  });

  let ready = $state(false);
  onMount(() => { ready = true; });
  let editing = $derived(ready && ['look', 'cfg', 'editor'].some(key => $page.url.searchParams.has(key)));
</script>

<svelte:head>
  <title>{editing ? 'Editor' : 'Wallpapers'} · ColorWhirl</title>
</svelte:head>

<Landing active={!editing} />

{#if editing}
  {#await import('@wallpaper-maker/editor-core')}
    <p role="status">Opening editor…</p>
  {:then { ColorwhirlEditor }}
    <ColorwhirlEditor mode="standalone" />
  {:catch}
    <p role="alert">The editor couldn’t load. <a href="?" data-sveltekit-reload>Return to wallpapers</a></p>
  {/await}
{/if}

<style>
  :global(body) { margin: 0; background-color: #101012; color: #f7f7f8; }
  p { padding: 2rem; font: 1rem system-ui; }
  a { color: inherit; }
</style>
