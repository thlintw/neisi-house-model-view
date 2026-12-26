import solid from '@solidjs/vite-plugin';
import { defineConfig } from 'vite';

// Relative base so the build works under the GitHub Pages project path.
export default defineConfig({ base: './', plugins: [solid()] });
