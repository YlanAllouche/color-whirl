<script lang="ts">
  import { SOFTBOX_PRESETS, SOFTBOX_RANGES, SOFTBOX_SHAPES, type SoftboxSettings, type WallpaperConfig } from '@wallpaper-maker/core';

  let { config, isLocked, toggleLock }: {
    config: WallpaperConfig;
    isLocked: (path: string) => boolean;
    toggleLock: (path: string) => void;
  } = $props();

  const box = $derived(config.lighting.softbox);
  const controls = [
    { field: 'power', label: 'Power', step: 0.1 },
    { field: 'size', label: 'Size', step: 0.5 },
    { field: 'softness', label: 'Softness', step: 0.01 },
    { field: 'azimuth', label: 'Azimuth', step: 1 },
    { field: 'elevation', label: 'Elevation', step: 1 },
    { field: 'rotation', label: 'Rotation', step: 1 }
  ] as const;

  function edit(patch: Partial<SoftboxSettings>) {
    config.lighting.softbox = { ...(box ?? SOFTBOX_PRESETS.Window), ...patch };
  }

  function matches(preset: SoftboxSettings) {
    return box?.shape === preset.shape && controls.every(({ field }) => box?.[field] === preset[field]);
  }
</script>

<div class="softbox">
  <div class="control-row checkbox">
    <input type="checkbox" aria-label="Enable softbox" checked={box?.enabled ?? false}
      onchange={event => edit({ enabled: event.currentTarget.checked })} />
    <button type="button" class="setting-title" class:locked={isLocked('lighting.softbox')}
      title="Lock softbox settings during randomization" onclick={() => toggleLock('lighting.softbox')}>
      Softbox
    </button>
  </div>
  {#if box?.enabled}
    <div class="choices">
      {#each Object.entries(SOFTBOX_PRESETS) as [name, preset]}
        {@const h = 18 / SOFTBOX_SHAPES[preset.shape]}
        <button type="button" aria-pressed={matches(preset)} onclick={() => edit(preset)}>
          <svg width="28" height="24" viewBox="-14 -12 28 24" aria-hidden="true">
            <rect x="-9" y={-h / 2} width="18" height={h} rx="1.5" fill={config.lighting.keyColor ?? '#fff'}
              transform={'rotate(' + -preset.rotation + ')'} />
          </svg>
          {name}
        </button>
      {/each}
    </div>
    <label class="shape">Shape
      <select aria-label="Softbox shape" value={box.shape}
        onchange={e => edit({ shape: e.currentTarget.value as SoftboxSettings['shape'] })}>
        <option value="square">Square 1:1</option>
        <option value="wide">Wide 2:1</option>
        <option value="strip">Strip 5:1</option>
      </select>
    </label>
    {#each controls as control}
      {@const field = control.field}
      {@const value = box[field]}
      {@const [min, max] = SOFTBOX_RANGES[field]}
      <label class="parameter">
        {control.label}
        <output>{field === 'softness' ? Math.round(value * 100) + '%' : control.step === 1 ? value + '°' : value.toFixed(1)}</output>
        <input type="range" aria-label={'Softbox ' + field} {min} {max} step={control.step} {value}
          oninput={e => edit({ [field]: e.currentTarget.valueAsNumber })} />
      </label>
    {/each}
    <p>{config.texture === 'cel' ? 'Cel surfaces ignore the softbox. Try Satin or Glossy.' :
      'Uses the key color. Softness spreads highlights without softening cast shadows.'}</p>
  {/if}
</div>

<style>
  .softbox { margin: 12px 0; padding: 12px 0; border-block: 1px solid var(--stroke0); color: var(--text1); font-size: 13px; }
  .choices { display: grid; gap: 4px; grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .choices button, select {
    color: var(--text1); background: #25262b; border: 1px solid var(--stroke1);
    border-radius: var(--radius-md); cursor: pointer; font: inherit; font-size: 12px;
  }
  .choices button { padding: 7px 0; display: grid; justify-items: center; gap: 4px; font-size: 11px; }
  .choices button:hover, .choices button[aria-pressed=true] { color: var(--text0); border-color: var(--accent-stroke); }
  .choices button[aria-pressed=true] { background: var(--accent-soft); }
  .shape { display: flex; align-items: center; justify-content: space-between; margin: 10px 0; gap: 6px; }
  select { padding: 6px 3px; min-width: 0; }
  .parameter { display: grid; grid-template-columns: 1fr auto; align-items: center; }
  output { font: 12px var(--font-mono); color: var(--text0); }
  input[type=range] { grid-column: 1 / -1; width: 100%; height: 24px; margin: 0; accent-color: var(--accent); cursor: pointer; }
  p { color: var(--text2); margin: 4px 0 0; font-size: 12px; line-height: 1.5; }
</style>
