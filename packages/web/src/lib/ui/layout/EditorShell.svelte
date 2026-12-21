<script lang="ts">
  import { onMount } from 'svelte';
  import type { createHistory } from '$lib/app/editor/history.svelte';
  import type { OpenGallery } from '$lib/gallery/catalog';
  import LucideIcon from '$lib/ui/icons/LucideIcon.svelte';
  import { readLocalStorageNumber, writeLocalStorageNumber } from '$lib/ui/prefs/storage';
  import { installSearchShortcuts } from '$lib/ui/search/shortcuts';

  type Props = {
    appTitle?: string;
    history: ReturnType<typeof createHistory>;
    openGallery: OpenGallery;
    saveRecipe: () => void;
    exporting: boolean;
    quickRandomize?: () => void;
    quickExport?: () => void;
    lookColumns?: 1 | 2;
    toggleLookColumns?: () => void;
    searchQuery?: string;
    settingsMaximized?: boolean;
    settingsOverlayVisible?: boolean;
  };

  let {
    appTitle = 'ColorWhirl',
    history, openGallery, saveRecipe, exporting,
    quickRandomize,
    quickExport,
    lookColumns,
    toggleLookColumns,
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
    const shortcuts = installSearchShortcuts({
      getInput: () => searchInput,
      getQuery: () => searchQuery,
      setQuery: (next) => {
        searchQuery = next;
      }
    });
    return () => shortcuts.destroy();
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
          <LucideIcon name={mobileOpen ? 'x' : 'sliders-horizontal'} size={18} />
        </button>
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
      <button class="tool save" type="button" onclick={saveRecipe}>Save JSON</button>
      <button class="tool export" type="button" disabled={exporting} onclick={quickExport}>{exporting ? 'Exporting…' : 'Export'}</button>
    </div>
  </header>

  <div class="desktop-grid">
    <div class="panel-left" data-settings-overlay>
      <slot name="left" />
    </div>

    <div class="panel-handle" data-handle="left" onpointerdown={(e) => startResize('left', e)} aria-hidden="true"></div>

    <main class="panel-center">
      <slot name="center" />
    </main>

    <div class="panel-handle" data-handle="right" onpointerdown={(e) => startResize('right', e)} aria-hidden="true"></div>

    <div class="panel-right" data-settings-overlay>
      <slot name="right" />
    </div>
  </div>

  <div class="mobile-drawer" class:open={mobileOpen} aria-hidden={!mobileOpen}>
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
        <slot name="left" />
      {:else}
        <slot name="right" />
      {/if}
    </div>
  </div>
</div>

<style>
  .tool { height:36px; display:inline-flex; align-items:center; justify-content:center; gap:8px; color:var(--text0); background:transparent; padding:0 12px; border:1px solid transparent; white-space:nowrap; border-radius:7px; cursor:pointer; font:550 13px var(--font-ui); }
  .tool svg { width:17px; height:17px; fill:none; stroke:currentColor; stroke-width:1.6; stroke-linecap:round; stroke-linejoin:round; }
  .tool:disabled { opacity:0.35; cursor:default; }
  .tool:focus-visible { outline:2px solid var(--accent); outline-offset:2px; }
  .tool:not(:disabled):hover { background:#ffffff13; }
  .tool.icon { width:32px; padding:0; }
  .gallery-btn { background:#292a2f; border-color:var(--stroke1); margin-left:10px; }
  .tool.export { color:#251405; background:#ff9249; padding-inline:19px; }
  .tool.export:not(:disabled):hover { background:#ffab75; }
  .topbar-search { width: min(25vw, 360px); min-width:110px; }
  .topbar-actions { gap:3px; }
  @media(max-width:880px){ .topbar-title, .tool.save { display:none; } }
  @media(max-width:620px){ .topbar-brand,.topbar-search { display:none; } .gallery-btn { margin:0; } .tool.export { padding-inline:10px; } .app-topbar { padding:8px; gap:4px; } }
</style>
