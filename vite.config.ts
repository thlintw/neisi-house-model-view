import solid from '@solidjs/vite-plugin';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, type Plugin } from 'vite';

/** GitHub Pages sends /dimensions to /dimensions/ by itself; the development server would show the model instead. */
const dimensionsPath: Plugin = {
  name: 'dimensions-path',
  configureServer({ middlewares }) {
    middlewares.use((request, response, next) => {
      if (!('url' in request) || request.url !== '/dimensions') return next();
      response.writeHead(302, { Location: '/dimensions/' }).end();
    });
  },
};

export default defineConfig({
  // Relative base so the build works under the GitHub Pages project path.
  base: './',
  plugins: [solid(), tailwindcss(), dimensionsPath],
  build: { rolldownOptions: { input: ['index.html', 'dimensions/index.html'] } },
});
