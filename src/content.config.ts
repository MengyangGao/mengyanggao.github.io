import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { blogSchema } from './lib/content-schema.ts';

export const collections = {
  blog: defineCollection({
    loader: glob({
      pattern: '*/index.md',
      base: `${process.env.SITE_CONTENT_DIR || 'content'}/blog`,
      generateId: ({ entry }) => entry.split('/')[0],
    }),
    schema: blogSchema,
  }),
};
