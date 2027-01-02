<script lang="ts">
  import { DEFAULT_STUDIO_FLOOR, supportsStudioFloor, type StudioFloor, type WallpaperConfig } from '@wallpaper-maker/core';

  let { config, isLocked, toggleLock }: {
    config: WallpaperConfig;
    isLocked: (path: string) => boolean;
    toggleLock: (path: string) => void;
  } = $props();

  const floor = $derived(config.studioFloor ?? DEFAULT_STUDIO_FLOOR);
  const controls = [
    { field: 'height', label: 'Floor height', min: -30, max: 0 },
    { field: 'softness', label: 'Softness', min: 0, max: 100 },
    { field: 'strength', label: 'Shadow strength', min: 0, max: 100 }
  ] as const;

  function edit(patch: Partial<StudioFloor>) {
    config.studioFloor = { ...floor, ...patch };
  }
</script>

{#if supportsStudioFloor(config.type)}
  <div class="studio-floor">
    <div class="heading">
      <input type="checkbox" aria-label="Enable studio floor" checked={floor.enabled}
        onchange={event => edit({ enabled: event.currentTarget.checked })} />
      <button type="button" aria-pressed={isLocked('studioFloor')}
        title="Keep floor settings during randomization" onclick={() => toggleLock('studioFloor')}>
        Studio floor{isLocked('studioFloor') ? ' · Locked' : ''}
      </button>
    </div>
    {#if floor.enabled}
      {#each controls as control}
        <label>{control.label}
          <input type="range" aria-label={'Studio floor ' + control.field}
            min={control.min} max={control.max} value={floor[control.field] * 100}
            oninput={e => edit({ [control.field]: e.currentTarget.valueAsNumber / 100 })} />
          <output>{Math.round(floor[control.field] * 100)}%</output>
        </label>
      {/each}
      <p>{config.camera.elevation <= 0
        ? 'Raise camera elevation above 0° to see the floor. Try 25° and zoom out.'
        : 'At 0% the floor touches the lowest point. Lower it to let the shape float.'}</p>
    {/if}
  </div>
{/if}

<style>
  .studio-floor { margin-top: 10px; font: 12px var(--font-ui); color: var(--text0); }
  .heading { display: flex; align-items: center; gap: 6px; min-height: 30px; }
  button { padding: 0; border: none; background: none; color: inherit; font: inherit; cursor: pointer; }
  button[aria-pressed=true] { color: var(--accent); }
  label { display: grid; grid-template-columns: 98px minmax(0, 1fr) 38px; gap: 6px; align-items: center; min-height: 34px; }
  input { margin: 0; accent-color: var(--accent); cursor: pointer; }
  input[type=range] { width: 100%; min-width: 0; }
  output { font: 11px var(--font-mono); text-align: right; }
  p { color: var(--text1); margin: 5px 0; line-height: 1.5; }
</style>
