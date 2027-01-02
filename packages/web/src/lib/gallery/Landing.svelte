<script lang="ts">
  import '@fontsource/geist-sans/latin-400.css';
  import '@fontsource/geist-sans/latin-600.css';
  import type { WallpaperType } from '@wallpaper-maker/core';
  import { base } from '$app/paths';
  import { dimension, typeNames, wallpaperTypes } from './catalog';
  import { filterLooks, readFavorites, tabs, toggleFavorite } from './browse';

  let { active }: { active: boolean } = $props();
  const artwork = import.meta.glob<string>('./artwork/*.webp', {
    eager: true, query: '?url', import: 'default'
  });
  const hasBook = import.meta.env.HAS_BOOK;
  let query = $state('');
  let filter = $state('All');
  let type = $state<WallpaperType | ''>('');
  let favorites = $state<string[]>([]);
  let results = $derived(filterLooks(type, filter, query, favorites));
  let viewport: HTMLElement;

  // The editor dialog can change stars while this scroll container is hidden.
  $effect(() => {
    if (active) favorites = readFavorites();
  });

  function choose(tab: string) {
    filter = tab;
    type = '';
    viewport.scrollTop = 0;
  }
</script>

<main hidden={!active} bind:this={viewport} aria-label="Wallpaper gallery">
  <div class="wrap">
    <header>
      <h1><img src={base + '/favicon.svg'} alt="" width="34" height="34" />ColorWhirl</h1>
      {#if hasBook}<a href={base + '/book/'} data-sveltekit-reload>Book</a>{/if}
      <a class="editor" href="?editor">Open editor <span aria-hidden="true">↗</span></a>
    </header>
    <div class="filters">
      <div class="tabs">
        {#each tabs as tab}
          <button aria-pressed={filter === tab} onclick={() => choose(tab)}>{tab}</button>
        {/each}
      </div>
      <select aria-label="Generator" bind:value={type} onchange={() => viewport.scrollTop = 0}>
        <option value="">All generators</option>
        {#each wallpaperTypes.filter(t => filter === 'All' || filter === 'Favorites' || dimension(t) === filter) as t}
          <option value={t}>{typeNames[t]}</option>
        {/each}
      </select>
      <input type="search" aria-label="Find wallpapers" placeholder="Search wallpapers" bind:value={query} oninput={() => viewport.scrollTop = 0} />
    </div>
    <div class="grid">
      {#each results as look, i (look.name)}
        {@const large = artwork['./artwork/' + look.name + '.webp']}
        <article>
          <a href={'?look=' + encodeURIComponent(look.name)} aria-label={'Edit ' + look.name}>
            <img src={large || look.thumbnail} width="960" height="540" alt=""
              loading={i === 0 ? 'eager' : 'lazy'} decoding="async"
              style:background-color={look.recipe.backgroundColor} />
            <div class="caption">
              <strong>{look.name}</strong>
              <span>{typeNames[look.recipe.type]} · {dimension(look.recipe.type)}</span>
            </div>
          </a>
          <button class="star" aria-label={'Star ' + look.name} aria-pressed={favorites.includes(look.name)}
            onclick={() => favorites = toggleFavorite(favorites, look.name)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.8 5.8 6.3.9-4.5 4.5 1 6.3-5.6-3-5.6 3 1-6.3-4.5-4.5 6.3-.9Z"/></svg>
          </button>
        </article>
      {:else}
        <p>{filter === 'Favorites' && !favorites.length ? 'Star a wallpaper to save it on this device.' : 'No wallpapers match these filters.'}
          <button onclick={() => { query = ''; choose('All'); }}>Show all</button>
        </p>
      {/each}
    </div>
  </div>
</main>

<style>
  main {
    height: 100vh; height: 100dvh; overflow: auto; background: #101012; color: #fafafa;
    font: 400 14px/1.4 'Geist Sans', system-ui, sans-serif;
  }
  main * { box-sizing: border-box; }
  .wrap { max-width: 1920px; margin: auto; padding: 0 clamp(16px, 3vw, 56px) 48px; }
  header, h1, .filters, .tabs, .caption { display: flex; align-items: center; }
  header { padding: 24px 0; gap: 22px; border-bottom: 1px solid #303034; }
  h1 { gap: 10px; font-size: 23px; letter-spacing: -.05em; margin: 0 auto 0 0; font-weight: 600; }
  a { color: inherit; text-decoration: none; }
  button, input, select, .editor {
    background: #1d1d21; border: 1px solid #36363a; border-radius: 9px;
    color: inherit; padding: 0 14px; height: 40px; font: inherit; cursor: pointer;
  }
  .editor { display: flex; gap: 10px; align-items: center; color: #171719; background: #fafafa; font-weight: 600; }
  .filters { gap: 10px; padding: 22px 0; }
  .tabs { gap: 4px; margin-right: auto; }
  .tabs button, .star { background: transparent; border: 0; color: #bcbcc4; }
  .tabs button[aria-pressed=true] { background: #303035; color: white; }
  input { cursor: text; width: 220px; }
  input::placeholder { color: #aaaab4; }
  .grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px 22px; }
  article { position: relative; }
  article a, article img { display: block; border-radius: 12px; }
  article img { width: 100%; height: auto; aspect-ratio: 16 / 9; object-fit: contain; }
  .caption { min-height: 52px; padding-right: 44px; gap: 10px; flex-wrap: wrap; }
  strong { font-size: 16px; font-weight: 600; }
  .caption span { color: #aaaab4; font-size: 13px; }
  .star { position: absolute; right: 0; bottom: 4px; height: 44px; width: 44px; padding: 11px; }
  svg { fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linejoin: round; }
  .star[aria-pressed=true] svg { fill: #ffba60; stroke: #ffba60; }
  :focus-visible { outline: 2px solid #ffba60; outline-offset: 2px; }
  article a:hover img { outline: 2px solid #fff9; }
  button:hover { background: #303035; color: white; }
  p { grid-column: 1 / -1; }
  @media (max-width: 1150px) {
    .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
  @media (max-width: 790px) {
    .filters { flex-wrap: wrap; padding: 14px 0; }
    .tabs { width: 100%; }
    .tabs button { flex: auto; padding: 0 8px; }
    input, select { flex: 1; min-width: 0; padding: 0 8px; }
    header { padding: 16px 0; gap: 12px; }
    h1 { font-size: 19px; gap: 6px; }
    h1 img { width: 26px; height: 26px; }
    .editor { padding: 0 10px; }
    .editor span { display: none; }
  }
  @media (max-width: 660px) {
    .grid { grid-template-columns: minmax(0, 1fr); gap: 10px; }
  }
  @media (max-width: 360px) { h1 img { display: none; } }
</style>
