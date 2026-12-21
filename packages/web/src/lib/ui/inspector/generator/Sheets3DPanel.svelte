<script lang="ts">
  import { DEFAULT_SHEETS3D_CONFIG, SHEET_SWEEP_CAMERAS, normalizeWallpaperConfig, type Sheets3DConfig } from '@wallpaper-maker/core';
  import { sheetLooks, type SheetLook } from '$lib/sheet-looks';
  import CollapsiblePanel from '$lib/ui/inspector/CollapsiblePanel.svelte';
  import Dropdown from '$lib/ui/components/Dropdown.svelte';

  type Props = {
    config: Sheets3DConfig;
    isLocked: (path: string) => boolean;
    toggleLock: (path: string) => void;
    setEqualWeights: (target: any) => void;
    setRandomWeights: (target: any) => void;
    updateWeight: (target: any, index: number, value: number) => void;
  };

  let { config, isLocked, toggleLock, setEqualWeights, setRandomWeights, updateWeight }: Props = $props();

  const thumbnails = import.meta.glob<string>('../../../sheet-thumbnails/*.webp', {
    eager: true, query: '?url', import: 'default'
  });
  let gallery: HTMLDialogElement;

  function loadLook(recipe: SheetLook['recipe']) {
    const { width, height, geometry } = config;
    Object.assign(config, normalizeWallpaperConfig({ type: 'sheets3d', ...recipe, width, height, geometry }));
    gallery.close();
  }

  function setForm(form: string | number) {
    if (form !== 'radial' && form !== 'cascade' && form !== 'wave') return;
    config.sheets.form = form;
    const camera = form === 'radial' ? {} : SHEET_SWEEP_CAMERAS[form];
    config.camera = { ...DEFAULT_SHEETS3D_CONFIG.camera, ...camera };
  }

  const controls = [
    { key: 'layers', label: 'Layers', min: 1, max: 24, step: 1 },
    { key: 'layerRise', label: 'Layer rise', min: -3, max: 3, step: 0.05 },
    { key: 'fluting', label: 'Rim ripples', min: 0, max: 1, step: 0.01 },
    { key: 'fluteCount', label: 'Ripple count', min: 2, max: 28, step: 1 },
    { key: 'spacing', label: 'Spacing', min: 0.05, max: 1, step: 0.01 },
    { key: 'folds', label: 'Folds', min: 1, max: 10, step: 1 },
    { key: 'amplitude', label: 'Fold depth', min: 0, max: 1, step: 0.01 },
    { key: 'pinch', label: 'Pinch', min: 0, max: 1, step: 0.01 },
    { key: 'curlStrength', label: 'Curl', min: 0, max: 1, step: 0.01 },
    { key: 'twistDeg', label: 'Twist', min: -180, max: 180, step: 1 },
    { key: 'tiltDeg', label: 'Tilt', min: -90, max: 90, step: 1 },
    { key: 'asymmetry', label: 'Asymmetry', min: 0, max: 1, step: 0.01 },
    { key: 'wrap', label: 'Wrap', min: 0.1, max: 1, step: 0.01 },
    { key: 'occlusion', label: 'Fold shadows', min: 0, max: 1, step: 0.01 },
    { key: 'rimLight', label: 'Rim light', min: 0, max: 1, step: 0.01 },
    { key: 'sheen', label: 'Sheen', min: 0, max: 1, step: 0.01 },
    { key: 'halo', label: 'Background glow', min: 0, max: 1, step: 0.01 },
    { key: 'opacity', label: 'Opacity', min: 0, max: 1, step: 0.01 }
  ] as const;
</script>

<CollapsiblePanel id="sheets3d" title="Sheets (3D)" icon="layers-3" defaultOpen={true} searchKeys="fold ribbon petal pinch curl twist tilt layers wrap spacing asymmetry opacity shadow rim light glow wave radial cascade sheen gradient palette">
  <button type="button" class="open-gallery" onclick={() => gallery.showModal()}>
    Gallery <span>{sheetLooks.length} looks</span>
  </button>
  <dialog bind:this={gallery} aria-label="Sheets gallery">
    <header>
      <strong>Sheets gallery</strong>
      <button type="button" onclick={() => gallery.close()}>Close</button>
    </header>
    <div class="sheet-looks">
      {#each sheetLooks as look}
        <button type="button" onclick={() => loadLook(look.recipe)}>
          <img src={thumbnails[`../../../sheet-thumbnails/${look.name}.webp`]} alt="" width="320" height="180" />
          <span>{look.name}</span>
        </button>
      {/each}
    </div>
  </dialog>

  <label class="control-row">
    <button type="button" class="setting-title" class:locked={isLocked('sheets.form')} onclick={() => toggleLock('sheets.form')}>Form</button>
    <Dropdown
      value={config.sheets.form}
      onChange={setForm}
      ariaLabel="Sheet form"
      options={[
        { value: 'radial', label: 'Radial' },
        { value: 'cascade', label: 'Cascade' },
        { value: 'wave', label: 'Wave' }
      ]}
    />
  </label>

  {#each controls as { key, label, min, max, step }}
    {@const path = 'sheets.' + key}
    <label class="control-row slider">
      <button type="button" class="setting-title" class:locked={isLocked(path)} onclick={() => toggleLock(path)} title="Click to lock/unlock for randomize">
        {label}: {config.sheets[key].toFixed(step === 1 ? 0 : 2)}{key.endsWith('Deg') ? '°' : ''}
      </button>
      <input type="range" aria-label={label} bind:value={config.sheets[key]} {min} {max} {step} />
    </label>
  {/each}

  {#if config.sheets.sheen > 0}
    <label class="control-row">
      <button type="button" class="setting-title" class:locked={isLocked('sheets.sheenColor')} onclick={() => toggleLock('sheets.sheenColor')}>Sheen color</button>
      <input type="color" aria-label="Sheen color" bind:value={config.sheets.sheenColor} />
    </label>
  {/if}

  <details class="control-details">
    <summary class="control-details-summary">Palette</summary>
    <label class="control-row">
      <button type="button" class="setting-title" class:locked={isLocked('sheets.paletteMode')} onclick={() => toggleLock('sheets.paletteMode')} title="Click to lock/unlock for randomize">Mode</button>
      <Dropdown
        bind:value={config.sheets.paletteMode}
        ariaLabel="Sheets palette mode"
        options={[
          { value: 'cycle', label: 'Cycle' },
          { value: 'weighted', label: 'Weighted' },
          { value: 'layers', label: 'Across layers' },
          { value: 'along', label: 'Along rim' },
          { value: 'depth', label: 'Rim to base' }
        ]}
      />
    </label>

    {#if config.sheets.paletteMode === 'weighted'}
      <div class="row-actions">
        <button type="button" onclick={() => setEqualWeights('sheets')}>Equal weights</button>
        <button type="button" onclick={() => setRandomWeights('sheets')}>Random weights</button>
      </div>
      {#each config.colors as c, i}
        <label class="control-row slider">
          <button type="button" class="setting-title" class:locked={isLocked('sheets.colorWeights')} onclick={() => toggleLock('sheets.colorWeights')} title="Click to lock/unlock for randomize">w{i + 1}: {(config.sheets.colorWeights[i] ?? 1).toFixed(2)} {c}</button>
          <input
            type="range"
            min="0"
            max="5"
            step="0.05"
            value={config.sheets.colorWeights[i] ?? 1}
            oninput={(e) => {
              updateWeight('sheets', i, Number((e.currentTarget as HTMLInputElement).value));
            }}
          />
        </label>
      {/each}
    {/if}
  </details>
</CollapsiblePanel>

<style>
  dialog {
    color: var(--text0);
    background: var(--bg1);
    border: 1px solid var(--stroke1);
    padding: 0 1rem 1rem;
    border-radius: var(--radius-md);
    width: min(920px, 92vw);
    max-height: 85dvh;
  }

  dialog::backdrop { background: rgba(0, 0, 0, 0.72); }

  header, .open-gallery {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 0.5rem;
  }

  header {
    position: sticky;
    top: 0;
    background: var(--bg1);
    padding: 1rem 0;
  }

  .open-gallery, dialog button {
    cursor: pointer;
    font: inherit;
    color: var(--text0);
    padding: 0.45rem 0.6rem;
    border: 1px solid var(--stroke1);
    border-radius: var(--radius-sm);
    background: rgba(255, 255, 255, 0.04);
  }

  .open-gallery { width: 100%; margin-bottom: 0.65rem; font-size: 0.875rem; }
  .open-gallery span { font-size: 0.75rem; color: var(--text2); }

  .sheet-looks {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(230px, 100%), 1fr));
    gap: 0.75rem;
  }

  .sheet-looks button {
    padding: 0;
    text-align: left;
    overflow: hidden;
  }

  .sheet-looks img { display: block; width: 100%; height: auto; }
  .sheet-looks span { display: block; padding: 0.5rem 0.65rem; }
  .open-gallery:hover, dialog button:hover { border-color: var(--accent); }
</style>
