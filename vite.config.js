import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: {
    host: '0.0.0.0',
    port: 5173,
  },
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks(id) {
          const norm = id.replace(/\\/g, '/');
          if (norm.includes('/node_modules/three/')) return 'three';
          if (norm.includes('/src/world/regions/')) return 'world-regions';
          if (norm.includes('/src/world/sectors/sector_')) {
            const m = norm.match(/sector_(?:sv_)?(\d+)/);
            const n = m ? Number(m[1]) : 0;
            if (n < 35) return 'world-sectors-a';
            if (n < 75) return 'world-sectors-b';
            return 'world-sectors-c';
          }
        },
      },
    },
  },
});
