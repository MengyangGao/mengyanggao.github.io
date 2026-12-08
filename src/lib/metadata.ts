import rawCache from '../data/link-metadata.json';
import { metadataSchema } from './metadata-schema.js';
import { getSiteContent } from './site-content';
import { workId } from './work-id.js';

const cache = metadataSchema.parse(rawCache);
const { home, pages } = getSiteContent();
export type WorkSection = keyof typeof home.linkTargets.sections;
export const workSections = ['robotics', 'software', 'music'] as const;

export function getWork(href: string) {
  const key = workId(href);
  if (key.startsWith('github:')) {
    const id = key.slice('github:'.length);
    return { platform: 'github' as const, id, href, data: cache.github[id] };
  }
  if (key.startsWith('bilibili:')) {
    const id = key.slice('bilibili:'.length);
    return { platform: 'bilibili' as const, id, href, data: cache.bilibili[id] };
  }
  return { platform: null, id: key, href, data: undefined };
}

export function getSectionWorks(section: WorkSection) {
  return (home.linkTargets.sections[section] ?? []).map(getWork);
}

export function getWorkSection(href: string) {
  const id = workId(href);
  return workSections.find(section => getSectionWorks(section).some(work => workId(work.href) === id));
}

export function getSectionLabel(section: WorkSection | 'blog' | 'work') {
  return section === 'work' ? { en: 'Work', zhHans: '作品', zhHant: '作品' } : pages[`${section}Index`].heroTitle;
}
