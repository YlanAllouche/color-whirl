<script lang="ts">
  import { onMount, type Snippet } from 'svelte';
  import type { createHistory } from '$lib/app/editor/history.svelte';
  import type { OpenGallery } from '$lib/gallery/catalog';
  import DocumentationIcon from '$lib/ui/icons/DocumentationIcon.svelte';
  import LucideIcon from '$lib/ui/icons/LucideIcon.svelte';
  import { readLocalStorageBool, writeLocalStorageBool, readLocalStorageNumber, writeLocalStorageNumber } from '$lib/ui/prefs/storage';
  import { installSearchShortcuts } from '$lib/ui/search/shortcuts';

  type Props = {
    essentials: Snippet;
    left: Snippet;
    center: Snippet;
    right: Snippet;
    appTitle?: string;
    bookHref?: string;
    history: ReturnType<typeof createHistory>;
    openGallery: OpenGallery;
    saveRecipe: () => void;
    exporting: boolean;
    quickExport?: () => void;
    searchQuery?: string;
    settingsMaximized?: boolean;
    settingsOverlayVisible?: boolean;
  };

  let {
    left, center, right, essentials,
    appTitle = 'ColorWhirl',
    bookHref,
    history, openGallery, saveRecipe, exporting,
    quickExport,
    searchQuery = $bindable(''),
    settingsMaximized = false,
    settingsOverlayVisible = false
  }: Props = $props();

  const leftKey = 'ui.layout.leftWidth';
  const rightKey = 'ui.layout.rightWidth';

  const LEFT_MIN = 260;
  const LEFT_MAX = 760;
  const RIGHT_MIN = 300;
  const RIGHT_MAX = 860;
  const CENTER_MIN = 320;
  const HANDLE_GUTTER = 20;

  let leftW = $state(380);
  let rightW = $state(430);

  let searchInput: HTMLInputElement | null = null;

  let simple = $state(true);
  function changeView(essentials: boolean) {
    simple = essentials;
    if (simple) searchQuery = '';
    mobileOpen = !simple;
    writeLocalStorageBool('ui.layout.essentials', simple);
  }

  let mobileOpen = $state(false);
  let mobileTab = $state<'global' | 'look'>('global');

  let resizing = $state<null | 'left' | 'right'>(null);

  function clamp(n: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, n));
  }

  function getLeftMax(viewportW: number, right: number): number {
    return Math.max(LEFT_MIN, Math.min(LEFT_MAX, viewportW - right - CENTER_MIN - HANDLE_GUTTER));
  }

  function getRightMax(viewportW: number, left: number): number {
    return Math.max(RIGHT_MIN, Math.min(RIGHT_MAX, viewportW - left - CENTER_MIN - HANDLE_GUTTER));
  }

  function fitWidthsToViewport(viewportW: number) {
    leftW = clamp(leftW, LEFT_MIN, getLeftMax(viewportW, rightW));
    rightW = clamp(rightW, RIGHT_MIN, getRightMax(viewportW, leftW));
    leftW = clamp(leftW, LEFT_MIN, getLeftMax(viewportW, rightW));
  }

  onMount(() => {
    simple = readLocalStorageBool('ui.layout.essentials') ?? true;
    mobileOpen = !simple;
    const l = readLocalStorageNumber(leftKey);
    const r = readLocalStorageNumber(rightKey);
    if (l !== null) leftW = clamp(l, LEFT_MIN, LEFT_MAX);
    if (r !== null) rightW = clamp(r, RIGHT_MIN, RIGHT_MAX);
    fitWidthsToViewport(window.innerWidth);

    const onWindowResize = () => {
      fitWidthsToViewport(window.innerWidth);
    };
    window.addEventListener('resize', onWindowResize);
    return () => window.removeEventListener('resize', onWindowResize);
  });

  onMount(() => {
    if (!searchInput) return;
    function revealSearch(e: KeyboardEvent) {
      if (!simple || document.querySelector('dialog[open]') || (e.target as HTMLElement)?.closest?.('textarea,input,select,[contenteditable]')) return;
      if (e.key === '/' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) {
        changeView(false);
        requestAnimationFrame(() => searchInput?.focus());
      }
    }
    window.addEventListener('keydown', revealSearch);
    const shortcuts = installSearchShortcuts({
      getInput: () => searchInput,
      getQuery: () => searchQuery,
      setQuery: (next) => {
        searchQuery = next;
      }
    });
    return () => { window.removeEventListener('keydown', revealSearch); shortcuts.destroy(); };
  });

  $effect(() => {
    writeLocalStorageNumber(leftKey, leftW);
  });
  $effect(() => {
    writeLocalStorageNumber(rightKey, rightW);
  });

  function startResize(which: 'left' | 'right', e: PointerEvent) {
    resizing = which;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    e.preventDefault();
  }

  function onResizeMove(e: PointerEvent) {
    if (!resizing) return;
    const viewportW = window.innerWidth;
    if (resizing === 'left') {
      const next = clamp(e.clientX, LEFT_MIN, getLeftMax(viewportW, rightW));
      leftW = next;
      return;
    }

    const next = clamp(viewportW - e.clientX, RIGHT_MIN, getRightMax(viewportW, leftW));
    rightW = next;
  }

  function stopResize() {
    resizing = null;
  }
</script>

<div
  class="editor-shell"
  class:simple
  class:settings-maximized={settingsMaximized}
  class:settings-overlay-visible={settingsOverlayVisible}
  style={`--left-w:${leftW}px;--right-w:${rightW}px`}
  onpointermove={onResizeMove}
  onpointerup={stopResize}
  onpointercancel={stopResize}
  role="application"
  aria-label="Wallpaper editor"
>
  <header class="app-topbar">
    <div class="topbar-left">
      <div class="topbar-brand" title={appTitle}>
        <img class="brand-mark" src="favicon.svg" alt="" aria-hidden="true" />
        <span class="topbar-title">{appTitle}</span>
      </div>

      <div class="topbar-actions">
        {#if bookHref}
          <a class="tool book" href={bookHref} target="_blank" rel="noopener noreferrer" aria-label="Documentation (opens in a new tab)" title="Documentation">
            <DocumentationIcon />
            <span>Documentation</span>
          </a>
        {/if}
        <button class="tool gallery-btn" type="button" onclick={() => openGallery()}>
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2 2h6v6H2zm10 0h6v6h-6zM2 12h6v6H2zm10 0h6v6h-6z"/></svg>
          Gallery
        </button>
        <button class="tool icon" type="button" title="Undo (Ctrl/⌘ Z)" aria-label="Undo" disabled={!history.canUndo} onclick={history.undo}>
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m8 4-5 5 5 5M3 9h9q5 0 5 6"/></svg>
        </button>
        <button class="tool icon" type="button" title="Redo (Ctrl/⌘ Shift Z)" aria-label="Redo" disabled={!history.canRedo} onclick={history.redo}>
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m12 4 5 5-5 5m5-5H8q-5 0-5 6"/></svg>
        </button>
        {#if !simple}
        <button
          type="button"
          class="topbar-btn topbar-btn-primary"
          onclick={() => {
            mobileOpen = !mobileOpen;
          }}
          aria-expanded={mobileOpen}
          title="Settings"
          data-mobile-only
        >
          <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d={mobileOpen ? 'M4 4 16 16M4 16 16 4' : 'M3 6h14M3 14h14M7 3v6m6 2v6'} /></svg>
        </button>
        {/if}
      </div>
    </div>

    <div class="topbar-right">
      <label class="topbar-search">
        <LucideIcon name="search" size={16} class="inspector-search-icon" />
        <input
          type="search"
          bind:value={searchQuery}
          bind:this={searchInput}
          placeholder="Filter settings…"
          autocapitalize="off"
          autocomplete="off"
          spellcheck="false"
        />
      </label>
      <button type="button" class="tool switch" onclick={() => changeView(!simple)}>{simple ? 'All controls' : 'Essentials'}</button>
      <button class="tool save" type="button" onclick={saveRecipe}>Save JSON</button>
      <button class="tool export" type="button" disabled={exporting} onclick={quickExport}>{exporting ? 'Exporting…' : 'Export'}</button>
    </div>
  </header>

  <div class="desktop-grid">
    {#if !simple}
      <div class="panel-left" data-settings-overlay>
        {@render left()}
      </div>

      <div class="panel-handle" data-handle="left" onpointerdown={(e) => startResize('left', e)} aria-hidden="true"></div>

    {/if}
    <main class="panel-center">
      {@render center()}
    </main>

    {#if simple}
      <div class="quick-side" data-settings-overlay>{@render essentials()}</div>
    {:else}
      <div class="panel-handle" data-handle="right" onpointerdown={(e) => startResize('right', e)} aria-hidden="true"></div>

      <div class="panel-right" data-settings-overlay>
        {@render right()}
      </div>
    {/if}
  </div>

  {#if !simple}
  <div class="mobile-drawer" inert={!mobileOpen} class:open={mobileOpen} aria-hidden={!mobileOpen}>
    <div class="mobile-drawer-tabs">
      <button
        type="button"
        class="mobile-tab"
        class:active={mobileTab === 'global'}
        onclick={() => (mobileTab = 'global')}
      >
        <LucideIcon name="wand" size={16} />
        Global
      </button>
      <button type="button" class="mobile-tab" class:active={mobileTab === 'look'} onclick={() => (mobileTab = 'look')}>
        <LucideIcon name="palette" size={16} />
        Look
      </button>
    </div>

    <div class="mobile-drawer-body">
      {#if mobileTab === 'global'}
        {@render left()}
      {:else}
        {@render right()}
      {/if}
    </div>
  </div>
  {/if}
</div>

<style>
  .tool { height:36px; display:inline-flex; align-items:center; justify-content:center; gap:8px; color:var(--text0); background:transparent; padding:0 12px; border:1px solid transparent; white-space:nowrap; border-radius:7px; cursor:pointer; font:550 13px var(--font-ui); }
  .tool svg { width:17px; height:17px; fill:none; stroke:currentColor; stroke-width:1.6; stroke-linecap:round; stroke-linejoin:round; }
  .tool:disabled { opacity:0.35; cursor:default; }
  .tool:focus-visible { outline:2px solid var(--accent); outline-offset:2px; }
  .tool:not(:disabled):hover { background:#ffffff13; }
  .tool.icon { width:32px; padding:0; }
  .book { text-decoration:none; padding-inline:5px; }
  @media(max-width:1120px){ .book span { display:none; } .topbar-search { min-width:0; } }
  .gallery-btn { background:#292a2f; border-color:var(--stroke1); margin-left:10px; }
  .tool.export { color:#251405; background:#ff9249; padding-inline:19px; }
  .tool.export:not(:disabled):hover { background:#ffab75; }
  .topbar-search { width: min(25vw, 360px); min-width:110px; }
  .topbar-actions { gap:3px; }
  @media(max-width:880px){ .topbar-title, .tool.save { display:none; } }
  @media(max-width:620px){ .topbar-brand,.topbar-search { display:none; } .gallery-btn { margin:0; } .tool.export { padding-inline:10px; } .app-topbar { padding:8px; gap:4px; } }
  .simple .desktop-grid { grid-template-columns:minmax(0,1fr) 345px; }
  .quick-side { min-width:0; }
  .simple .topbar-search,.simple.settings-maximized .quick-side { display:none; }
  .simple.settings-maximized .desktop-grid { grid-template-columns:1fr; }
  .switch { border-color:var(--stroke1); }
  .mobile-drawer { z-index:8; background:#16171a; }
  .editor-shell { height:100dvh; }
  @media(max-width:750px) {
    .simple .desktop-grid { grid-template-columns:1fr; grid-template-rows:minmax(150px,39%) minmax(0,1fr); }
    .simple.settings-maximized .desktop-grid { grid-template-rows:1fr; }
    .topbar-search { display:none; }
    .topbar-btn { width:28px; }
    .tool { font-size:12px; padding-inline:7px; }
    .tool.icon { width:27px; }
    .topbar-right,.topbar-actions { gap:2px; }
    .gallery-btn svg { display:none; }
    .mobile-drawer { height:min(68dvh,600px); }
  }
  @media(max-width:360px) {
    .tool.book { padding-inline:1px; }
    .tool,.tool.export { padding-inline:5px; }
    .tool.icon { width:24px; }
    .app-topbar { padding-inline:4px; }
  }
  @media(max-height:500px) and (orientation:landscape) {
    .simple .desktop-grid { grid-template-columns:minmax(0,1fr) 310px; grid-template-rows:1fr; }
  }
</style>
