import { untrack } from 'svelte';
import { HISTORY_MERGE_MS } from './history-timing.js';
import type { WallpaperConfig } from '@wallpaper-maker/core';

// Snapshot only the recipe. A continuous drag is a single step, while loading
// another recipe always starts a new step even if the clicks are rapid.
export function createHistory(state: { config: WallpaperConfig; urlSyncEnabled: boolean }) {
  const entries: string[] = [];
  let index = $state(-1);
  let length = $state(0);
  let lastConfig: WallpaperConfig | null = null;
  let lastAt = -Infinity;

  $effect(() => {
    if (!state.urlSyncEnabled) return;
    const config = state.config;
    const next = JSON.stringify(config);
    untrack(() => {
      if (entries[index] === next) return;
      const now = performance.now();
      const merge = config === lastConfig && now - lastAt < HISTORY_MERGE_MS && index === length - 1;
      if (!merge) {
        entries.splice(index + 1);
        if (entries.length === 40) entries.shift();
        index = entries.length;
      }
      entries[index] = next;
      length = entries.length;
      lastAt = config === lastConfig ? now : -Infinity;
      lastConfig = config;
    });
  });

  function move(delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= length) return;
    index = target;
    lastConfig = null;
    state.config = JSON.parse(entries[target]);
  }

  return {
    get canUndo() { return index > 0; },
    get canRedo() { return index + 1 < length; },
    undo: () => move(-1),
    redo: () => move(1)
  };
}
