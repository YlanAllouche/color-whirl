import { mount, unmount } from 'svelte';
import type { WallpaperConfig } from '@wallpaper-maker/core';
import ColorwhirlEditor from './ColorwhirlEditor.svelte';

const ATTR_MODE = 'mode';
const ATTR_READONLY = 'readonly';

function createColorwhirlEditorElement() {
  return class ColorwhirlEditorElement extends HTMLElement {
    static get observedAttributes() {
      return [ATTR_MODE, ATTR_READONLY];
    }

    private app: ReturnType<typeof mount> | null = null;
    private root: ShadowRoot;
    private currentRecipe: WallpaperConfig | null = null;
    private currentMeta: Record<string, unknown> = {};

    constructor() {
      super();
      this.root = this.attachShadow({ mode: 'open' });
    }

    connectedCallback() {
      this.render();
    }

    disconnectedCallback() {
      if (this.app) {
        unmount(this.app);
        this.app = null;
      }
    }

    attributeChangedCallback() {
      this.render();
    }

    get recipe() {
      return this.currentRecipe;
    }

    set recipe(value: WallpaperConfig | null) {
      this.currentRecipe = value;
      this.render();
    }

    get initialMeta() {
      return this.currentMeta;
    }

    set initialMeta(value: Record<string, unknown>) {
      this.currentMeta = value;
      this.render();
    }

    private render() {
      if (!this.isConnected) return;

      if (this.app) {
        unmount(this.app);
        this.app = null;
      }

      this.app = mount(ColorwhirlEditor, {
        target: this.root,
        props: {
          recipe: this.recipe ?? null,
          mode: this.getAttribute(ATTR_MODE) === 'embedded' ? 'embedded' : 'standalone',
          readonly: this.hasAttribute(ATTR_READONLY),
          initialMeta: this.initialMeta ?? {}
        }
      });
    }
  };
}

export function registerColorwhirlEditorElement(tagName = 'colorwhirl-editor') {
  if (typeof window === 'undefined' || typeof customElements === 'undefined' || typeof HTMLElement === 'undefined') {
    return;
  }

  if (!customElements.get(tagName)) {
    customElements.define(tagName, createColorwhirlEditorElement());
  }
}
