<script lang="ts">
  import '@fontsource/geist-sans/latin.css';
  import '@fontsource/geist-mono/latin.css';
  import '$lib/ui/styles/app.css';

  import { createEventDispatcher, setContext, untrack } from 'svelte';
  import Gallery from '$lib/gallery/Gallery.svelte';
  import { galleryKey, type OpenGallery } from '$lib/gallery/catalog';
  import { createHistory } from '$lib/app/editor/history.svelte';
  import { normalizeWallpaperConfig, type WallpaperConfig } from '@wallpaper-maker/core';

  import Essentials from '$lib/ui/sections/Essentials.svelte';
  import EditorShell from '$lib/ui/layout/EditorShell.svelte';
  import EditorLeftSection from '$lib/ui/sections/EditorLeftSection.svelte';
  import EditorCenterSection from '$lib/ui/sections/EditorCenterSection.svelte';
  import EditorRightSection from '$lib/ui/sections/EditorRightSection.svelte';

  import { createPageState, type EditorCoreMode } from '$lib/app/pageState.svelte';

  type RecipeMeta = Record<string, unknown>;

  type SubmitPayload = {
    recipe: WallpaperConfig;
    meta: RecipeMeta;
  };

  type ChangePayload = {
    recipe: WallpaperConfig;
    mode: EditorCoreMode;
  };

  type ErrorPayload = {
    message: string;
  };

  type Props = {
    recipe?: WallpaperConfig | null;
    mode?: EditorCoreMode;
    readonly?: boolean;
    initialMeta?: RecipeMeta;
  };

  let {
    recipe = null,
    mode = 'standalone',
    readonly = false,
    initialMeta = {}
  }: Props = $props();

  const initial = untrack(() => ({ mode, initialRecipe: recipe }));
  const pageState = createPageState(initial);
  const { state, derived, colorPresetGroups, resolutionPresets, actions } = pageState;

  let gallery: Gallery;
  const openGallery: OpenGallery = type => gallery.open(type);
  setContext(galleryKey, openGallery);
  const history = createHistory(state);

  function handleHistory(event: KeyboardEvent) {
    if (readonly || mode === 'embedded' || event.defaultPrevented || !(event.ctrlKey || event.metaKey)) return;
    if ((event.target as HTMLElement)?.closest?.('dialog,textarea,input:not([type=range]),[contenteditable]')) return;
    const key = event.key.toLowerCase();
    if (key !== 'z' && key !== 'y') return;
    event.preventDefault();
    if (key === 'y' || event.shiftKey) history.redo();
    else history.undo();
  }

  const dispatch = createEventDispatcher<{
    submit: SubmitPayload;
    change: ChangePayload;
    error: ErrorPayload;
  }>();

  let lastAppliedSig = '';
  let lastChangeSig = '';

  function safeRecipeClone(input: WallpaperConfig): WallpaperConfig {
    return normalizeWallpaperConfig(JSON.parse(JSON.stringify(input)) as any) as WallpaperConfig;
  }

  export function submit() {
    dispatch('submit', {
      recipe: safeRecipeClone(state.config),
      meta: { ...initialMeta }
    });
  }

  export function getRecipe() {
    return safeRecipeClone(state.config);
  }

  $effect(() => {
    if (!recipe) return;
    const sig = JSON.stringify(recipe);
    if (sig === lastAppliedSig) return;
    lastAppliedSig = sig;

    // Suppress the incoming value while keeping the change effect subscribed.
    const next = safeRecipeClone(recipe);
    lastChangeSig = JSON.stringify(next);
    state.config = next;
    actions.schedulePreviewRender();
  });

  $effect(() => {
    const sig = JSON.stringify(state.config);
    if (sig === lastChangeSig) return;
    lastChangeSig = sig;
    dispatch('change', {
      recipe: safeRecipeClone(state.config),
      mode
    });
  });

  $effect(() => {
    const message = state.linkError ?? state.renderError;
    if (!message) return;
    dispatch('error', { message });
  });
</script>

<svelte:window onkeydown={handleHistory} />
<div class="editor-core-root" class:readonly>
  <Gallery bind:this={gallery} apply={actions.applyLook} loadFile={actions.loadRecipe} />
  {#if state.linkError}
    <p role="alert">{state.linkError} <a href={window.location.pathname}>Open ColorWhirl</a></p>
  {:else}
  <EditorShell
    appTitle="ColorWhirl"
    bookHref={mode === 'standalone' ? './book/index.html' : undefined}
    {history}
    {openGallery}
    saveRecipe={actions.saveRecipe}
    exporting={state.isExporting}
    quickExport={actions.handleExport}
    bind:searchQuery={state.inspectorSearch}
    settingsMaximized={state.settingsMaximized}
    settingsOverlayVisible={state.settingsOverlayVisible}
  >
    {#snippet essentials()}
      <Essentials editor={pageState} {openGallery} />
    {/snippet}

    {#snippet left()}
      <EditorLeftSection
        config={state.config}
        is3DType={derived.is3DType}
        supportsBloom={derived.supportsBloom}
        bind:searchQuery={state.inspectorSearch}
        schedulePreviewRender={actions.schedulePreviewRender}
        generateRandomColorsOnly={actions.generateRandomColorsOnly}
        generateRandomGeneratedColors={actions.generateRandomGeneratedColors}
        generateRandomIncludingType={actions.generateRandomIncludingType}
        bind:randomizationProfile={state.randomizationProfile}
        bind:paletteRandomizeScheme={state.paletteRandomizeScheme}
        bind:paletteRandomizeHueBetweenSteps={state.paletteRandomizeHueBetweenSteps}
        switchType={actions.switchType}
        isLocked={actions.isLocked}
        toggleLock={actions.toggleLock}
        RESOLUTION_PRESETS={resolutionPresets}
        applyResolutionPreset={actions.applyResolutionPreset}
        isExporting={state.isExporting}
        handleExport={actions.handleExport}
        cliCommand={state.cliCommand}
        copyCliCommand={actions.copyCliCommand}
        bind:cliViewMode={state.cliViewMode}
        bind:exportFormat={state.exportFormat}
        bind:renderMode={state.renderMode}
        performance={state.performance}
        togglePerformanceHud={actions.togglePerformanceHud}
        runBenchmarkIterations={actions.runBenchmarkIterations}
      />
    {/snippet}

    {#snippet center()}
      {#if state.exportProgress}
        <div class="light-progress" role="status">
          {state.exportProgress}
          <button type="button" onclick={actions.cancelExport}>Cancel export</button>
        </div>
      {:else if state.lightSamples < derived.targetSamples && !state.renderError}
        <div class="light-progress" role="status">
          <progress value={state.lightSamples} max={derived.targetSamples} aria-label="Light samples"></progress>
          Tracing light {state.lightSamples} / {derived.targetSamples}
        </div>
      {/if}
      <EditorCenterSection
        config={state.config}
        is3DType={derived.is3DType}
        schedulePreviewRender={actions.schedulePreviewRender}
        clearPreviewSettleTimer={actions.clearPreviewSettleTimer}
        bind:canvasContainer={state.canvasContainer}
        bind:canvasHost={state.canvasHost}
        cameraDragActive={state.cameraDragActive}
        settingsMaximized={state.settingsMaximized}
        settingsOverlayVisible={state.settingsOverlayVisible}
        onCameraDragActiveChange={(next) => {
          state.cameraDragActive = next;
        }}
        onSettingsMaximizedChange={(next) => {
          state.settingsMaximized = next;
        }}
        onSettingsOverlayVisibleChange={(next) => {
          state.settingsOverlayVisible = next;
        }}
        performance={state.performance}
      />
    {/snippet}

    {#snippet right()}
      <EditorRightSection
        config={state.config}
        is3DType={derived.is3DType}
        supportsEmission={derived.supportsEmission}
        showEmissionSection={derived.showEmissionSection}
        supportsCollisions={derived.supportsCollisions}
        bind:columns={state.lookColumns}
        bind:searchQuery={state.inspectorSearch}
        schedulePreviewRender={actions.schedulePreviewRender}
        clearPreviewSettleTimer={actions.clearPreviewSettleTimer}
        isLocked={actions.isLocked}
        toggleLock={actions.toggleLock}
        colorPresetGroups={colorPresetGroups}
        selectedColorPreset={pageState.selectedColorPreset}
        cycleColorPreset={actions.cycleColorPreset}
        applySelectedColorPreset={actions.applySelectedColorPreset}
        updateColor={actions.updateColor}
        replaceColors={actions.replaceColors}
        moveColor={actions.moveColor}
        removeColor={actions.removeColor}
        addColor={actions.addColor}
        togglePaletteOverride={actions.togglePaletteOverride}
        updatePaletteOverride={actions.updatePaletteOverride}
        togglePaletteBlock={actions.togglePaletteBlock}
        renderError={state.renderError}
        setEqualWeights={actions.setEqualWeights}
        setRandomWeights={actions.setRandomWeights}
        updateWeight={actions.updateWeight}
        canRandomizeWidget={actions.canRandomizeWidget}
        randomizeWidget={actions.randomizeWidget}
        onFitCamera={actions.fitManualCamera}
        bind:selectedColorPresetId={state.selectedColorPresetId}
        bind:collisionDragActive={state.collisionDragActive}
      />
    {/snippet}
  </EditorShell>
  {/if}
</div>

<style>
  .light-progress {
    position:absolute; z-index:5; top:22px; left:28px; display:flex; align-items:center;
    gap:10px; background:#18191eee; border:1px solid var(--stroke1); border-radius:7px;
    padding:9px 12px; color:var(--text0); font:12px var(--font-ui); font-variant-numeric:tabular-nums;
  }
  .light-progress progress { width:55px; height:5px; accent-color:var(--accent); }
  .light-progress button { color:inherit; cursor:pointer; background:none; border:0; text-decoration:underline; }
  @media(max-width:750px) { .light-progress { top:10px; left:12px; } }

  .editor-core-root {
    width: 100%;
    height: 100%;
  }

  .readonly {
    user-select: none;
  }

  .readonly :global(input),
  .readonly :global(select),
  .readonly :global(textarea),
  .readonly :global(button) {
    pointer-events: none;
  }
</style>
