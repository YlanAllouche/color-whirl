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
</script>

<CollapsiblePanel id="sheets3d" title="Sheets (3D)" icon="layers-3" defaultOpen={true} searchKeys="fold ribbon petal">
  <label class="control-row slider">
    <button type="button" class="setting-title" class:locked={isLocked('sheets.count')} onclick={() => toggleLock('sheets.count')} title="Click to lock/unlock for randomize">Count: {config.sheets.count}</button>
    <input type="range" bind:value={config.sheets.count} min="1" max="900" step="1" />
  </label>

  <label class="control-row slider">
    <button type="button" class="setting-title" class:locked={isLocked('sheets.spread')} onclick={() => toggleLock('sheets.spread')} title="Click to lock/unlock for randomize">Spread: {config.sheets.spread.toFixed(2)}</button>
    <input type="range" bind:value={config.sheets.spread} min="0.2" max="20" step="0.05" />
  </label>

  <label class="control-row slider">
    <button type="button" class="setting-title" class:locked={isLocked('sheets.depth')} onclick={() => toggleLock('sheets.depth')} title="Click to lock/unlock for randomize">Depth: {config.sheets.depth.toFixed(2)}</button>
    <input type="range" bind:value={config.sheets.depth} min="0" max="20" step="0.05" />
  </label>

  <label class="control-row slider">
    <button type="button" class="setting-title" class:locked={isLocked('sheets.layers')} onclick={() => toggleLock('sheets.layers')} title="Click to lock/unlock for randomize">Layers: {config.sheets.layers}</button>
    <input type="range" bind:value={config.sheets.layers} min="1" max="12" step="1" />
  </label>

  <details class="control-details">
    <summary class="control-details-summary">Composition</summary>
    <label class="control-row slider">
      <button type="button" class="setting-title" class:locked={isLocked('sheets.centerBias')} onclick={() => toggleLock('sheets.centerBias')} title="Click to lock/unlock for randomize">Center bias: {config.sheets.centerBias.toFixed(2)}</button>
      <input type="range" bind:value={config.sheets.centerBias} min="0" max="1" step="0.01" />
    </label>

    <label class="control-row slider">
      <button type="button" class="setting-title" class:locked={isLocked('sheets.radialFlow')} onclick={() => toggleLock('sheets.radialFlow')} title="Click to lock/unlock for randomize">Radial flow: {config.sheets.radialFlow.toFixed(2)}</button>
      <input type="range" bind:value={config.sheets.radialFlow} min="0" max="1" step="0.01" />
    </label>

    <label class="control-row slider">
      <button type="button" class="setting-title" class:locked={isLocked('sheets.stagger')} onclick={() => toggleLock('sheets.stagger')} title="Click to lock/unlock for randomize">Stagger: {config.sheets.stagger.toFixed(2)}</button>
      <input type="range" bind:value={config.sheets.stagger} min="0" max="1" step="0.01" />
    </label>

    <label class="control-row slider">
      <button type="button" class="setting-title" class:locked={isLocked('sheets.tiltDeg')} onclick={() => toggleLock('sheets.tiltDeg')} title="Click to lock/unlock for randomize">Tilt: {Math.round(config.sheets.tiltDeg)}deg</button>
      <input type="range" bind:value={config.sheets.tiltDeg} min="-90" max="90" step="1" />
    </label>

    <label class="control-row slider">
      <button type="button" class="setting-title" class:locked={isLocked('sheets.jitter')} onclick={() => toggleLock('sheets.jitter')} title="Click to lock/unlock for randomize">Jitter: {config.sheets.jitter.toFixed(2)}</button>
      <input type="range" bind:value={config.sheets.jitter} min="0" max="1" step="0.01" />
    </label>
  </details>

  <details class="control-details">
    <summary class="control-details-summary">Sheet Shape</summary>
    <label class="control-row slider">
      <button type="button" class="setting-title" class:locked={isLocked('sheets.widthMin')} onclick={() => toggleLock('sheets.widthMin')} title="Click to lock/unlock for randomize">Width min: {config.sheets.widthMin.toFixed(2)}</button>
      <input type="range" bind:value={config.sheets.widthMin} min="0.05" max="3.0" step="0.01" />
    </label>

    <label class="control-row slider">
      <button type="button" class="setting-title" class:locked={isLocked('sheets.widthMax')} onclick={() => toggleLock('sheets.widthMax')} title="Click to lock/unlock for randomize">Width max: {config.sheets.widthMax.toFixed(2)}</button>
      <input type="range" bind:value={config.sheets.widthMax} min="0.05" max="4.0" step="0.01" />
    </label>

    <label class="control-row slider">
      <button type="button" class="setting-title" class:locked={isLocked('sheets.lengthMin')} onclick={() => toggleLock('sheets.lengthMin')} title="Click to lock/unlock for randomize">Length min: {config.sheets.lengthMin.toFixed(2)}</button>
      <input type="range" bind:value={config.sheets.lengthMin} min="0.05" max="5.0" step="0.01" />
    </label>

    <label class="control-row slider">
      <button type="button" class="setting-title" class:locked={isLocked('sheets.lengthMax')} onclick={() => toggleLock('sheets.lengthMax')} title="Click to lock/unlock for randomize">Length max: {config.sheets.lengthMax.toFixed(2)}</button>
      <input type="range" bind:value={config.sheets.lengthMax} min="0.05" max="7.0" step="0.01" />
    </label>

    <label class="control-row slider">
      <button type="button" class="setting-title" class:locked={isLocked('sheets.bendStrength')} onclick={() => toggleLock('sheets.bendStrength')} title="Click to lock/unlock for randomize">Bend: {config.sheets.bendStrength.toFixed(2)}</button>
      <input type="range" bind:value={config.sheets.bendStrength} min="0" max="1" step="0.01" />
    </label>

    <label class="control-row slider">
      <button type="button" class="setting-title" class:locked={isLocked('sheets.curlStrength')} onclick={() => toggleLock('sheets.curlStrength')} title="Click to lock/unlock for randomize">Curl: {config.sheets.curlStrength.toFixed(2)}</button>
      <input type="range" bind:value={config.sheets.curlStrength} min="0" max="1" step="0.01" />
    </label>

    <label class="control-row slider">
      <button type="button" class="setting-title" class:locked={isLocked('sheets.twistDeg')} onclick={() => toggleLock('sheets.twistDeg')} title="Click to lock/unlock for randomize">Twist: {Math.round(config.sheets.twistDeg)}deg</button>
      <input type="range" bind:value={config.sheets.twistDeg} min="-180" max="180" step="1" />
    </label>
  </details>

  <label class="control-row slider">
    <button type="button" class="setting-title" class:locked={isLocked('sheets.opacity')} onclick={() => toggleLock('sheets.opacity')} title="Click to lock/unlock for randomize">Opacity: {config.sheets.opacity.toFixed(2)}</button>
    <input type="range" bind:value={config.sheets.opacity} min="0" max="1" step="0.01" />
  </label>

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
