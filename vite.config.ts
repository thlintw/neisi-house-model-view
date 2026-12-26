import solid from '@solidjs/vite-plugin';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  // Relative base so the build works under the GitHub Pages project path.
  base: './',
  plugins: [solid(), tailwindcss()],
});
