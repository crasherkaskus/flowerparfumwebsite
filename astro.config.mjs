import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';
import react from '@astrojs/react';
import sanity from '@sanity/astro';
import tailwindcss from '@tailwindcss/vite';

const env = loadEnv(process.env.NODE_ENV || 'development', process.cwd(), '');

const projectId = env.PUBLIC_SANITY_PROJECT_ID || 'placeholder';
const dataset = env.PUBLIC_SANITY_DATASET || 'production';
const apiVersion = env.PUBLIC_SANITY_API_VERSION || '2026-01-01';
const siteUrl = env.SITE_URL || 'https://flowerparfum.pages.dev';

export default defineConfig({
  site: siteUrl,
  // Static output: sangat cepat & optimal untuk Cloudflare Pages
  output: 'static',
  integrations: [
    sanity({
      projectId,
      dataset,
      apiVersion,
      useCdn: true,
      // Embedded Sanity Studio diakses di /studio (hash router cocok untuk static Cloudflare Pages)
      studioBasePath: '/studio',
      studioRouterHistory: 'hash',
    }),
    react(),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
