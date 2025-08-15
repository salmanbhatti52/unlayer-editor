import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

export default defineConfig({
  plugins: [svelte({ hot: !process.env.VITEST })],
  build: {
    lib: {
      entry: 'src/lib/UnlayerEditor.svelte',
      name: 'UnlayerSvelte',
      formats: ['es'],
      fileName: () => 'UnlayerEditor.svelte.js'
    },
    rollupOptions: {
      external: ['svelte', 'unlayer']
    },
    sourcemap: true
  }
});
