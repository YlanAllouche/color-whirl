<script lang="ts">
  import type { Sheets3DConfig } from '@wallpaper-maker/core';
  let { sheets }: { sheets: Sheets3DConfig['sheets'] } = $props();
  const controls = [
    { key: 'roughness', label: 'Roughness', max: 1, step: 0.01 },
    { key: 'thickness', label: 'Thickness', max: 0.06, step: 0.001 },
    { key: 'translucency', label: 'Translucency', max: 1, step: 0.01 }
  ] as const;
</script>

<div class="lighting">
  <label class="quality">Light samples
    <select bind:value={sheets.traceSamples} aria-label="Light samples">
      {#each [8, 24, 64, 128] as count}
        <option value={count}>{count}</option>
      {/each}
      {#if ![8, 24, 64, 128].includes(sheets.traceSamples)}
        <option value={sheets.traceSamples}>{sheets.traceSamples}</option>
      {/if}
    </select>
  </label>
  {#each controls as control}
    <label class="parameter">
      {control.label}
      <input type="range" min="0" max={control.max} step={control.step} aria-label={control.label}
        bind:value={sheets[control.key]} />
      <output>{sheets[control.key].toFixed(control.step === 0.001 ? 3 : 2)}</output>
    </label>
  {/each}
  <p>Light refines after you stop editing. Export waits for all samples.</p>
</div>

<style>
  .lighting { margin-top:10px; font: 12px var(--font-ui); color:var(--text0); }
  .quality { display:flex; justify-content:space-between; align-items:center; margin-bottom:5px; }
  .parameter { display:grid; grid-template-columns:90px minmax(0,1fr) 44px; align-items:center; gap:6px; min-height:33px; }
  input { width:100%; margin:0; accent-color:var(--accent); cursor:pointer; }
  select { height:30px; width:78px; border:1px solid var(--stroke1); background:#25262b; color:inherit; border-radius:6px; padding:0 8px; }
  output { font:12px var(--font-mono); text-align:right; }
  p { font-size:12px; color:#afb1ba; line-height:1.5; margin:5px 0 0; }
</style>
