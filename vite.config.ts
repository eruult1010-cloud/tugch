import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { fileURLToPath, URL } from 'node:url';

// `npm run build`         → dist/        (multi-file, relative paths; any static host)
// `npm run build:single`  → dist-single/ (one self-contained index.html for offline preview / email)
export default defineConfig(({ mode }) => {
  const single = mode === 'single';
  return {
    base: './',
    plugins: [react(), ...(single ? [viteSingleFile({ removeViteModuleLoader: true })] : [])],
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    build: {
      target: 'es2020',
      cssCodeSplit: false,
      chunkSizeWarningLimit: 1200,
      outDir: single ? 'dist-single' : 'dist',
      assetsInlineLimit: single ? 100_000_000 : 4096,
    },
    // Only scan the app entry (not built HTML in dist-single/) when pre-bundling deps.
    optimizeDeps: { entries: ['index.html'] },
    server: { host: true, port: 5173 },
  };
});
