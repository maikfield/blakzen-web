// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import svelte from '@astrojs/svelte';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://blakzen.com',
  integrations: [mdx(), svelte(), sitemap()],
  server: { port: 4321 },
});
