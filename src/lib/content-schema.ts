import { z } from 'zod';

import { workId } from './work-id.js';

const text = z.string().trim().min(1);
const localizedText = z.object({ en: text, zhHans: text, zhHant: text }).strict();
const localizedOptional = z.object({
  en: z.string().trim().default(''),
  zhHans: z.string().trim().default(''),
  zhHant: z.string().trim().default(''),
});
const localizedValue = z.union([localizedText, text]).transform(value =>
  typeof value === 'string' ? { en: value, zhHans: value, zhHant: value } : value
);
const navigationKey = z.enum(['blog', 'robotics', 'software', 'music', 'archives']);
const sectionKey = z.enum(['robotics', 'software', 'music']);
const httpUrl = z.url({ protocol: /^https?$/ });
export const siteOriginSchema = httpUrl.refine(value => {
  const url = new URL(value);
  return url.href === url.origin + '/';
}, 'Use a site origin without a path, credentials, query or fragment');
const rootPath = text.regex(/^\/(?![\/\\])/);
const link = z.union([httpUrl, rootPath]);
const assetPath = z.union([link, text.regex(/^(?![./])(?!.*(?:^|\/)\.\.(?:\/|$))[^:\\]+$/), z.literal('')]);

const commentsJsonSchema = z.object({
  enabled: z.boolean().default(false),
  repo: z.string().trim().default(''),
  repoId: z.string().trim().default(''),
  category: z.string().trim().default('General'),
  categoryId: z.string().trim().default(''),
  mapping: z.enum(['pathname', 'url', 'title', 'og:title', 'specific']).default('pathname'),
  term: z.string().trim().default(''),
  strict: z.enum(['0', '1']).default('0'),
  reactionsEnabled: z.enum(['0', '1']).default('1'),
  emitMetadata: z.enum(['0', '1']).default('0'),
  inputPosition: z.enum(['top', 'bottom']).default('top'),
  themeLight: z.string().trim().default('light'),
  themeDark: z.string().trim().default('dark'),
  title: localizedText.default({ en: 'Comments', zhHans: '评论', zhHant: '評論' }),
}).strict().superRefine((comments, ctx) => {
  if (!comments.enabled) return;
  for (const field of ['repo', 'repoId', 'categoryId', 'term'] as const) {
    if (field === 'term' && comments.mapping !== 'specific') continue;
    if (!comments[field]) ctx.addIssue({ code: 'custom', path: [field], message: 'Required when comments are enabled' });
  }
});

export const pagesSchema = z.object({
  siteUrl: siteOriginSchema,
  seo: z.object({
    defaultDescription: z.string().trim().min(1),
    homeDescription: localizedText,
    blogDescription: z.string().trim().min(1),
    roboticsDescription: z.string().trim().min(1),
    softwareDescription: z.string().trim().min(1),
    musicDescription: z.string().trim().min(1),
    archivesDescription: z.string().trim().min(1),
    wechatDescription: z.string().trim().min(1),
  }).strict(),
  comments: commentsJsonSchema.prefault({}),
  blogIndex: z.object({
    heroTitle: localizedText,
    heroDescription: localizedText,
  }).strict(),
  blogPost: z.object({
    publishedAtLabel: localizedText,
    modifiedAtLabel: localizedText,
    alsoAtLabel: localizedText,
    readTime: localizedText,
  }).strict(),
  roboticsIndex: z.object({
    heroTitle: localizedText,
    heroDescription: localizedText,
    itemsTitle: localizedText,
  }).strict(),
  softwareIndex: z.object({
    heroTitle: localizedText,
    heroDescription: localizedText,
    itemsTitle: localizedText,
  }).strict(),
  musicIndex: z.object({
    heroTitle: localizedText,
    heroDescription: localizedText,
    itemsTitle: localizedText,
  }).strict(),
  archivesIndex: z.object({
    heroTitle: localizedText,
    heroDescription: localizedOptional,
  }).strict(),
  contact: z.object({
    wechatTitle: localizedText,
    wechatAlt: localizedText,
  }).strict(),
}).strict();

const unique = <T extends z.ZodType>(schema: z.ZodArray<T>, key: (entry: z.output<T>) => string) => schema.refine(
  entries => new Set(entries.map(key)).size === entries.length,
  { message: 'Duplicate entry' }
);
const workLinks = unique(z.array(httpUrl), workId);

export const homeSchema = z.object({
  siteTitle: localizedText,
  profile: z.object({
    name: localizedText,
    location: localizedOptional.optional(),
    email: z.email(),
    avatar: assetPath.default(''),
  }),
  interests: z.object({ en: z.array(text), zhHans: z.array(text), zhHant: z.array(text) }),
  interestsTitle: localizedText,
  selectedWorkTitle: localizedText,
  about: localizedText,
  contact: z.object({ wechatQr: assetPath.default('') }),
  footer: z.object({
    signature: localizedValue,
    copyrightYear: z.number().int(),
    ownerUrl: link,
    sourceCodeLabel: localizedValue,
    sourceCodeUrl: link,
  }),
  socialLinks: unique(z.array(z.object({ id: text, label: text, href: link, showOnHome: z.boolean().default(true) })), item => item.id).default([]),
  linkTargets: z.object({ sections: z.partialRecord(sectionKey, workLinks) }).prefault({ sections: {} }),
  navigation: unique(z.array(navigationKey), key => key),
  selectedWork: unique(z.array(z.object({
    tag: localizedValue.optional(),
    title: localizedValue.optional(),
    href: link,
    resources: z.record(text, link).default({}),
  }).strict()), item => workId(item.href)).default([]),
}).strict();

const blogDate = z.union([z.date(), z.iso.date().pipe(z.coerce.date())]);
export const blogSchema = z.object({
  title_en: text,
  title_zh: text,
  language: z.enum(['en', 'zh-Hans', 'zh-Hant']).default('zh-Hans'),
  summary: z.string().optional(),
  url: httpUrl.optional(),
  publish_date: blogDate,
  modify_date: blogDate.optional(),
  tags: z.array(text).default([]),
  cover_image: assetPath.optional(),
  draft: z.boolean().default(false),
});
