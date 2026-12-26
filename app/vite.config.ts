import { defineConfig } from 'vitest/config';

// GitHub Pages project site path. Override with VITE_BASE=/ for a domain root.
const base = process.env.VITE_BASE || '/Entomarium/';

export default defineConfig({
  base,
  publicDir: 'public',
  build: {
    outDir: 'dist',
    assetsInlineLimit: 2048,
    chunkSizeWarningLimit: 900,
    target: 'es2022',
  },
  server: { port: 5173, host: '127.0.0.1' },
  preview: { port: 4173, host: '127.0.0.1' },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['tests/setup.ts'],
    include: ['tests/unit/**/*.test.ts', 'src/**/*.test.ts'],
  },
});
