import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';
import sitemap from '@astrojs/sitemap';
import rehypeKatex from 'rehype-katex';
import remarkMath from 'remark-math';
import { unified } from '@astrojs/markdown-remark';
import remarkArticle from './src/lib/remark-article.mjs';
import { siteOriginSchema } from './src/lib/content-schema.ts';
import { loadPages } from './src/lib/home-content-source.js';

const mode = process.env.NODE_ENV || 'development';
const site = siteOriginSchema.parse(
  process.env.PUBLIC_SITE_URL || loadEnv(mode, process.cwd(), 'PUBLIC_').PUBLIC_SITE_URL ||
  (mode === 'production' ? loadPages(process.env.SITE_CONTENT_DIR || 'content').siteUrl : 'http://localhost:4321'),
);

export default defineConfig({
  site,
  output: 'static',
  compressHTML: true,
  trailingSlash: 'ignore',
  integrations: [sitemap({ filter: url => !new URL(url).pathname.endsWith('/404/') })],
  markdown: {
    shikiConfig: { themes: { light: 'github-light-high-contrast', dark: 'github-dark-high-contrast' } },
    processor: unified({
      remarkPlugins: [remarkMath, remarkArticle],
      rehypePlugins: [rehypeKatex]
    })
  }
});
