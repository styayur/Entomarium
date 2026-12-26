import { defineConfig } from 'vitest/config';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

// GitHub Pages project site path. Override with VITE_BASE=/ for a domain root.
const base = process.env.VITE_BASE || '/Entomarium/';

export default defineConfig({
  base,
  define: { 'import.meta.env.VITE_RELEASE_VERSION': JSON.stringify(JSON.parse(readFileSync('package.json','utf8')).version) },
  plugins: [{
    name: 'version-offline-shell',
    apply: 'build',
    closeBundle() {
      const digest = createHash('sha256').update(readFileSync('dist/index.html'))
        .update(readFileSync('dist/data/manifest.json')).digest('hex').slice(0,16);
      writeFileSync('dist/sw.js', readFileSync('public/sw.js','utf8').replace('__BUNDLE__',digest));
    },
  }],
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
