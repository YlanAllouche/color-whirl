<script lang="ts">
  import { tick } from 'svelte';
  import type { PreviewMode, WallpaperConfig, WallpaperType } from '@wallpaper-maker/core';
  import { readLocalStorageJson, writeLocalStorageJson } from '$lib/ui/prefs/storage';
  import { dimension, looks, typeNames, wallpaperTypes, readRecipe, type ApplyMode } from './catalog';

  let { apply, loadFile }: {
    apply: (recipe: WallpaperConfig, mode: ApplyMode) => void;
    loadFile: (recipe: WallpaperConfig, mode?: PreviewMode) => void;
  } = $props();

  let dialog: HTMLDialogElement;
  let file: HTMLInputElement;
  let scroll: HTMLDivElement;
  let query = $state('');
  let error = $state('');
  let type = $state<WallpaperType | ''>('');
  let filter = $state('All');
  let mode = $state<ApplyMode>('look');
  const favoritesKey = 'ui.gallery.favorites';
  let favorites = $state<string[]>([]);
  let results = $derived(looks.filter(({recipe:r, name}) =>
    (!type || r.type === type) &&
    (filter === 'All' || filter === dimension(r.type) || (filter === 'Favorites' && favorites.includes(name))) &&
    [name, typeNames[r.type], r.type, dimension(r.type), r.type === 'sheets3d' ? r.sheets.form : '',
      dimension(r.type) === '3D' ? r.texture : ''].join(' ').toLowerCase().includes(query.trim().toLowerCase())
  ));

  export async function open(current?: WallpaperType) {
    const stored = readLocalStorageJson<string[]>(favoritesKey);
    favorites = Array.isArray(stored) ? stored : [];
    type = current ?? '';
    mode = 'look';
    filter = 'All';
    query = error = '';
    dialog.showModal();
    await tick();
    scroll.scrollTop = 0;
  }

  function star(name: string) {
    favorites = favorites.includes(name) ? favorites.filter(n => n !== name) : [...favorites, name];
    writeLocalStorageJson(favoritesKey, favorites);
  }

  async function importFile() {
    const chosen = file.files?.[0];
    if (!chosen) return;
    file.value = '';
    try {
      if (chosen.size > 5 * 1024 * 1024) throw Error('Choose a JSON recipe smaller than 5 MB.');
      const raw = JSON.parse(await chosen.text());
      const recipe = readRecipe(raw);
      if (!dialog.open) return;
      loadFile(recipe, raw.v === 1 ? raw.m : 'raster');
      dialog.close();
    } catch (e) {
      error = e instanceof SyntaxError ? 'Invalid JSON. Choose a saved recipe.' : String((e as Error).message);
    }
  }
</script>

<dialog bind:this={dialog} aria-label="Wallpaper gallery">
  <div class="header">
    <h2>Gallery <small aria-live="polite">{results.length}</small></h2>
    <input type="file" accept=".json,application/json" hidden bind:this={file} onchange={importFile} />
    <button type="button" class="import" onclick={() => file.click()}>Open JSON</button>
    <button type="button" class="close" aria-label="Close gallery" onclick={() => dialog.close()}>×</button>
  </div>
  <div class="filters">
    <div class="tabs">
      {#each ['All', '2D', '3D', 'Favorites'] as tab}
        <button type="button" aria-pressed={filter === tab} onclick={() => { filter = tab; type = ''; scroll.scrollTop = 0; }}>{tab}</button>
      {/each}
    </div>
    <select aria-label="Filter by generator" bind:value={type} onchange={() => scroll.scrollTop = 0}>
      <option value="">All generators</option>
      {#each wallpaperTypes.filter(t => filter === 'All' || filter === 'Favorites' || dimension(t) === filter) as t}
        <option value={t}>{typeNames[t]}</option>
      {/each}
    </select>
    <input type="search" aria-label="Search gallery" placeholder="Find a look…" bind:value={query} oninput={() => scroll.scrollTop = 0} />
  </div>
  {#if error}<p role="alert">{error}</p>{/if}
  <div class="results" bind:this={scroll}>
    {#each results as look (look.name)}
      <div class="item">
        <button type="button" class="pick" onclick={() => { apply(look.recipe, mode); dialog.close(); }}>
          <img src={look.thumbnail} width="320" height="180" loading="lazy" alt="" />
          <strong>{look.name}</strong>
          <small>{typeNames[look.recipe.type]} · {dimension(look.recipe.type)}</small>
        </button>
        <button type="button" class="star" aria-label={'Favorite ' + look.name} title="Favorite" aria-pressed={favorites.includes(look.name)} onclick={() => star(look.name)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.8 5.8 6.3.9-4.5 4.5 1 6.3-5.6-3-5.6 3 1-6.3-4.5-4.5 6.3-.9Z"/></svg>
        </button>
      </div>
    {:else}
      <div class="empty">
        {filter === 'Favorites' && !favorites.length ? 'Star a look to keep it here on this device.' : 'No looks match these filters.'}
        <button type="button" onclick={() => { filter = 'All'; query = type = ''; }}>Show all looks</button>
      </div>
    {/each}
  </div>
  <footer>
    <label>Apply
      <select bind:value={mode} aria-label="Apply recipe">
        <option value="look">Full look</option>
        <option value="colors">Colors only</option>
        <option value="shape">Keep my colors</option>
      </select>
    </label>
    <small>{mode === 'colors' ? 'Keep your composition and use the selected palette and background.' :
      mode === 'shape' ? 'Keep your palette and background on the selected design.' : 'Your canvas size stays the same.'}</small>
  </footer>
</dialog>

<style>
  dialog { color-scheme: dark; color: var(--text0); background: #151619; width: min(1130px,95vw); height: min(880px,91dvh); max-height: 95dvh; max-width: 98vw; padding: 0; border: 1px solid var(--stroke1); border-radius: 14px; box-shadow: 0 30px 80px #0008; }
  dialog[open] { display: flex; flex-direction: column; }
  dialog::backdrop { background: #030406bc; }
  .header,.filters,.tabs,footer,label { display:flex; gap: 10px; align-items: center; }
  .header { padding: 18px 22px 14px; }
  h2 { margin: 0 auto 0 0; font-size: 21px; letter-spacing: -.03em; }
  small { color: #b0b2ba; font-size: 12px; font-weight: 450; letter-spacing: 0; }
  h2 small { margin-left: 5px; font-variant-numeric: tabular-nums; }
  .filters { padding: 0 22px 15px; flex-wrap: wrap; border-bottom: 1px solid var(--stroke0); }
  button,input,select { font: 500 13px var(--font-ui); color: var(--text0); background: transparent; border: none; padding: 0; min-width: 0; }
  button,select { cursor:pointer; }
  button:focus-visible,input:focus-visible,select:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  .tabs { margin-right:auto; gap: 3px; }
  .tabs button,select,input[type=search],.import,.close { padding: 0 12px; height: 36px; border-radius: 7px; }
  .tabs button { color: #c4c5cd; }
  .tabs button[aria-pressed=true],.tabs button:hover,.import:hover,.close:hover { background:#303237; color:white; }
  input[type=search],select,.import { border: 1px solid #44464e; background: #1b1c20; }
  input[type=search] { max-width: 210px; }
  .close { font-size:24px; line-height:1; }
  .results { flex:1; min-height:0; display:grid; grid-template-columns:repeat(auto-fill,minmax(min(220px,100%),1fr)); gap: 23px 16px; padding: 18px 22px; overflow:auto; align-content:start; }
  .item { position:relative; min-width:0; }
  .pick { width:100%; display:block; text-align:left; border-radius: 7px; }
  .pick img { width:100%; height:auto; display:block; border-radius:7px; margin-bottom:9px; }
  .pick strong,.pick small { display:block; padding-right:36px; }
  .pick strong { font-size:14px; font-weight:550; margin-bottom:2px; }
  .pick:hover img { outline: 2px solid var(--accent); outline-offset: 2px; }
  .star { position:absolute; bottom:0; right:0; width:36px; height:36px; color:#b0b2ba; border-radius:6px; }
  .star svg { width:19px; fill:none; stroke:currentColor; stroke-width:1.7; stroke-linejoin:round; }
  .star[aria-pressed=true] svg { fill:var(--accent); color:var(--accent); }
  .star:hover { color:white; background:#ffffff10; }
  .empty { grid-column:1/-1; padding:40px 0; display:grid; justify-items:center; gap:12px; font-size:14px; }
  .empty button { text-decoration: underline; }
  p { margin:10px 22px 0; color:#ffab92; font-size:13px; }
  footer { border-top:1px solid var(--stroke0); padding:12px 22px; font-size:13px; gap:16px; }
  @media(max-width:730px) {
    .results { grid-template-columns:repeat(2,minmax(0,1fr)); gap:18px 12px; }
    .filters,.header,.results,footer { padding:12px; }
    .header { padding-bottom:0; }
    .tabs { width:100%; }
    .tabs button { flex:1; padding:0 6px; }
    .filters select,.filters input { flex:1; }
    footer { flex-wrap:wrap; gap:6px; }
    footer small { font-size:11px; }
    .pick small { font-size:11px; }
    .star { bottom:auto; top:0; background:#151619a6; border-radius:0 7px 0 7px; color:white; }
    .pick strong,.pick small { padding-right:0; }
  }
</style>
