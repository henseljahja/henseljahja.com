import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://henseljahja.com',
  integrations: [sitemap({ filter: (page) => !/\/(thanks|welcome)\/$/.test(page) })],
});
