import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://soun4sy.online',
  // Keep the existing URLs: /about.html, /articles/<slug>.html
  build: { format: 'file' },
  trailingSlash: 'never',
});
