import { copyFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const appDirectory = fileURLToPath(new URL('.', import.meta.url));

function copyLandingToSiteRoot() {
  return {
    name: 'chill-zone-landing-root-entry',
    apply: 'build',
    async closeBundle() {
      const outputDirectory = resolve(appDirectory, 'dist');
      await copyFile(
        resolve(outputDirectory, 'landing-page.html'),
        resolve(outputDirectory, 'index.html'),
      );
    },
  };
}

export default defineConfig({
  root: appDirectory,
  base: './',
  plugins: [copyLandingToSiteRoot()],
  server: {
    host: '0.0.0.0',
    port: 5175,
    strictPort: true,
  },
  preview: {
    port: 4175,
    strictPort: true,
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        landingPage: resolve(appDirectory, 'landing-page.html'),
      },
    },
  },
});
