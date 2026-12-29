import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  plugins: [
    {
      name: 'preload-campus-data',
      transformIndexHtml: {
        order: 'post',
        handler() {
          return ['cornell_campus.json', 'building_catalog.json'].map((file) => ({
            tag: 'link',
            attrs: {
              rel: 'preload',
              as: 'fetch',
              crossorigin: 'anonymous',
              href: `./data/${file}`,
            },
            injectTo: 'head',
          }));
        },
      },
    },
  ],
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
          if (norm.includes('/src/world/regions/')) {
            if (/\/src\/world\/regions\/centralCampus\.js$/.test(norm)) {
              return 'world-regions-central';
            }
            if (/\/src\/world\/regions\/northCampus\.js$/.test(norm)) {
              return 'world-regions-north';
            }
            if (/\/src\/world\/regions\/agQuadAthletics\.js$/.test(norm)) {
              return 'world-regions-ag';
            }
            if (/\/src\/world\/regions\/westCollegetown\.js$/.test(norm)) {
              return 'world-regions-west';
            }
            if (/\/src\/world\/regions\/engQuad\.js$/.test(norm)) {
              return 'world-regions-eng';
            }
            return 'world-regions-misc';
          }
          if (norm.includes('/src/world/sectors/sector_')) {
            const m = norm.match(/sector_(?:sv_)?(\d+)/);
            const n = m ? Number(m[1]) : 0;
            if (n < 25) return 'world-sectors-a';
            if (n < 47) return 'world-sectors-b';
            if (n < 78) return 'world-sectors-c';
            return 'world-sectors-d';
          }
          if (norm.includes('/src/ui/')) return 'app-ui';
          if (/\/src\/systems\/weather\.js$/.test(norm)) return 'app-weather';
          if (norm.includes('/src/systems/') || norm.includes('/src/data/')) return 'app-systems';
          if (norm.includes('/src/entities/')) return 'app-entities';
          if (/\/src\/world\/streetscape\.js$/.test(norm)) {
            return 'world-streetscape';
          }
          if (/\/src\/world\/campusBuilder\.js$/.test(norm)) return 'world-campus';
          if (/\/src\/world\/(?:terrain|optimizer)\.js$/.test(norm)) return 'world-terrain';
        },
      },
    },
  },
});
