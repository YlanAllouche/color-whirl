import { mount, unmount } from 'svelte';
import ColorwhirlEditor from '../src/ColorwhirlEditor.svelte';

// Called by the same-origin parent once the module and styles have loaded.
window.mountColorwhirl = (initial, events) => {
  const options = $state({ ...initial });
  const editor = mount(ColorwhirlEditor, { target: document.body, props: options, events });
  return {
    update(next) { Object.assign(options, next); },
    getRecipe: editor.getRecipe,
    submit: editor.submit,
    dispose() { return unmount(editor); }
  };
};
