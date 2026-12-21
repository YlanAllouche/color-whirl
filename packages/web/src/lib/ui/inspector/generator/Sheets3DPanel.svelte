<script lang="ts">
  import { DEFAULT_SHEETS3D_CONFIG, normalizeWallpaperConfig, type Sheets3DConfig } from '@wallpaper-maker/core';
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

  const looks = [
    { name: 'Blue', recipe: {} },
    { name: 'Ink', recipe: { colors: ['#101015'], backgroundColor: '#000000', sheets: { rimLight: 0.23, halo: 0 } } },
    { name: 'Pearl', recipe: { colors: ['#d2deeb'], backgroundColor: '#500a0e', sheets: { occlusion: 0.42, rimLight: 0.64, halo: 0.3 } } },
    {
      name: 'Mist',
      recipe: {
        seed: 4,
        colors: ['#95d1de'],
        backgroundColor: '#a2c4cb',
        camera: { zoom: 2.3, panY: 2.43, azimuth: 26, elevation: 51 },
        sheets: { folds: 2, curlStrength: 0.43, amplitude: 0.6, asymmetry: 0.44, occlusion: 0.55, rimLight: 0.54, twistDeg: -26, halo: 0.21 }
      }
    }
  ];

  function loadLook(recipe: (typeof looks)[number]['recipe']) {
    const { width, height, geometry } = config;
    Object.assign(config, normalizeWallpaperConfig({ type: 'sheets3d', ...recipe, width, height, geometry }));
  }

  const controls = [
    { key: 'layers', label: 'Layers', min: 1, max: 24, step: 1 },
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
  <div class="sheet-looks">
    {#each looks as look}
      <button type="button" title="Load {look.name} colors, lighting, shape and camera" onclick={() => loadLook(look.recipe)}>
        <span style:background={look.recipe.colors?.[0] ?? DEFAULT_SHEETS3D_CONFIG.colors[0]}></span>
        {look.name}
      </button>
    {/each}
  </div>

  <label class="control-row">
    <button type="button" class="setting-title" class:locked={isLocked('sheets.form')} onclick={() => toggleLock('sheets.form')}>Form</button>
    <Dropdown
      bind:value={config.sheets.form}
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
  .sheet-looks {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 4px;
    margin-bottom: 8px;
  }

  .sheet-looks button {
    display: flex;
    align-items: center;
    gap: 0.35rem;
    padding: 0.38rem;
    cursor: pointer;
    font: inherit;
    font-size: 0.8125rem;
    color: var(--text1);
    background: rgba(255, 255, 255, 0.03);
    border: 1px solid var(--stroke0);
    border-radius: var(--radius-sm);
  }

  .sheet-looks button:hover {
    color: var(--text0);
    border-color: var(--stroke1);
  }

  .sheet-looks span {
    width: 0.75rem;
    height: 0.75rem;
    border-radius: 50%;
    border: 1px solid var(--stroke1);
  }
</style>
