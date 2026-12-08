import { z } from 'zod';

const count = z.number().int().nonnegative();
const httpUrl = z.url({ protocol: /^https?$/ });
const date = z.iso.datetime({ offset: true });
const cover = {
  cover_url: httpUrl.nullable(),
  cover_local: z.string().regex(/^\/assets\/images\/(repos|portfolio)\/[\w.-]+\.(png|jpg|gif|webp|avif)$/i).nullable(),
};

export const repoSchema = z.object({
  full_name: z.string().regex(/^[\w.-]+\/[\w.-]+$/),
  url: httpUrl,
  description: z.string(),
  created_at: date,
  updated_at: date,
  pushed_at: date.nullable(),
  stars: count,
  forks: count,
  languages: z.array(z.object({ name: z.string().min(1), ratio: z.number().min(0).max(100) })),
  ...cover,
});

export const videoSchema = z.object({
  title: z.string().min(1),
  url: httpUrl,
  description: z.string(),
  pubdate: count.max(253402300799),
  view: count,
  like: count,
  ...cover,
});

export const metadataSchema = z.object({
  github: z.record(z.string().regex(/^[a-z0-9_.-]+\/[a-z0-9_.-]+$/), repoSchema),
  bilibili: z.record(z.string().regex(/^BV[\da-zA-Z]+$/), videoSchema),
});
