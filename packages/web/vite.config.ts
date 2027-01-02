import { existsSync } from 'node:fs';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [sveltekit()],
	define: { 'import.meta.env.HAS_BOOK': existsSync('static/book/index.html') },
	build: {
		// Small WebPs must also remain lazy network resources.
		assetsInlineLimit: file => file.includes('/lib/gallery/') ? false : undefined
	},
	optimizeDeps: {
		include: ['three']
	}
});
