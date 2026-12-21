<script lang="ts">
  import CollapsiblePanel from '$lib/ui/inspector/CollapsiblePanel.svelte';
  import Dropdown from '$lib/ui/components/Dropdown.svelte';

  type Props = {
    config: any;
    isLocked: (path: string) => boolean;
    toggleLock: (path: string) => void;
    setEqualWeights: (target: any) => void;
    setRandomWeights: (target: any) => void;
    updateWeight: (target: any, index: number, value: number) => void;
  };

  let { config, isLocked, toggleLock, setEqualWeights, setRandomWeights, updateWeight }: Props = $props();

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
    { key: 'halo', label: 'Background glow', min: 0, max: 1, step: 0.01 },
    { key: 'opacity', label: 'Opacity', min: 0, max: 1, step: 0.01 }
  ] as const;
</script>

<CollapsiblePanel id="sheets3d" title="Sheets (3D)" icon="layers-3" defaultOpen={true} searchKeys="fold ribbon petal pinch curl twist tilt layers wrap spacing asymmetry opacity shadow rim light glow">
  {#each controls as { key, label, min, max, step }}
    {@const path = 'sheets.' + key}
    <label class="control-row slider">
      <button type="button" class="setting-title" class:locked={isLocked(path)} onclick={() => toggleLock(path)} title="Click to lock/unlock for randomize">
        {label}: {config.sheets[key].toFixed(step === 1 ? 0 : 2)}{key.endsWith('Deg') ? '°' : ''}
      </button>
      <input type="range" aria-label={label} bind:value={config.sheets[key]} {min} {max} {step} />
    </label>
  {/each}

  <details class="control-details">
    <summary class="control-details-summary">Palette</summary>
    <label class="control-row">
      <button type="button" class="setting-title" class:locked={isLocked('sheets.paletteMode')} onclick={() => toggleLock('sheets.paletteMode')} title="Click to lock/unlock for randomize">Mode</button>
      <Dropdown
        bind:value={config.sheets.paletteMode}
        ariaLabel="Sheets palette mode"
        options={[
          { value: 'cycle', label: 'Cycle' },
          { value: 'weighted', label: 'Weighted' }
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
