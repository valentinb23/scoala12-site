import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';
import vercel from '@astrojs/vercel';

export default defineConfig({
  site: 'https://scoala-herastrau.vercel.app',
  output: 'static',
  adapter: vercel(),
  trailingSlash: 'always',
  i18n: {
    defaultLocale: 'ro',
    locales: ['ro', 'en'],
    routing: { prefixDefaultLocale: false },
  },
  integrations: [
    sitemap({
      i18n: { defaultLocale: 'ro', locales: { ro: 'ro-RO', en: 'en-GB' } },
      filter: (page) => !page.includes('/confirmare-newsletter'),
    }),
  ],
  vite: { plugins: [tailwindcss()] },
});
