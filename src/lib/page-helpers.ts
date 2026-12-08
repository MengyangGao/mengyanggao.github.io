import type { CollectionEntry } from 'astro:content';
import type { HomeContent, LocalizedText } from './site-content';
import { resolveContentAssetPath } from './site-content';
import { estimateReadingMinutes } from './reading-time';
import { getSectionLabel, getWork, getWorkSection } from './metadata';
import { workId } from './work-id.js';

export type Post = CollectionEntry<'blog'>;
export type LanguageStat = { name: string; ratio?: number; color?: string };
export type CardStat = {
  platform: 'github' | 'bilibili' | 'text';
  icon?: 'star' | 'fork' | 'view' | 'like' | 'calendar';
  value: string | LocalizedText;
};

const languageColors: Record<string, string> = {
  TypeScript: '#3178c6', JavaScript: '#f1e05a', Python: '#3572A5', 'C++': '#f34b7d',
  C: '#555555', Astro: '#ff5d01', HTML: '#e34c26', CSS: '#563d7c', Shell: '#89e051',
  Vue: '#41b883', Rust: '#dea584', Go: '#00add8', Java: '#b07219', Markdown: '#083fa1',
};

export type MediaCard = {
  title: string;
  description: string;
  href: string;
  image?: string | null;
  languages?: LanguageStat[];
  stats?: CardStat[];
  timestamp: number;
  external: boolean;
};

export const postPath = (post: Post) => `/blog/${post.id}/`;
export const postTitle = (post: Post) => post.data.language === 'en' ? post.data.title_en : post.data.title_zh;
export const dateLabel = (timestamp: number) => timestamp ? new Date(timestamp).toISOString().slice(0, 10) : '-';
const number = new Intl.NumberFormat('en-US');
const external = (href: string) => /^https?:/i.test(href);

function dateStats(release: number, latest = 0): CardStat[] {
  const published = dateLabel(release);
  const updated = dateLabel(latest);
  const stats: CardStat[] = [];
  if (release) stats.push({
    platform: 'text', icon: 'calendar',
    value: { en: `Released: ${published}`, zhHans: `发布: ${published}`, zhHant: `發布: ${published}` },
  });
  if (latest && updated !== published) stats.push({
    platform: 'text', icon: 'calendar',
    value: { en: `Latest: ${updated}`, zhHans: `最新: ${updated}`, zhHant: `最新: ${updated}` },
  });
  return stats;
}

function excerpt(text: string) {
  const plain = text.replace(/!\[[^\]]*\]\([^)]+\)/g, '')
    .replace(/\[([^\]]+)]\([^)]+\)/g, '$1')
    .replace(/[#>*_`~-]/g, ' ').replace(/\s+/g, ' ').trim();
  return plain.length > 180 ? `${plain.slice(0, 179).trim()}…` : plain;
}

export function createCollectionPageJsonLd(name: string, url: string, items: ReturnType<typeof createListItem>[] = []) {
  return {
    '@context': 'https://schema.org', '@type': 'CollectionPage', name, url,
    inLanguage: ['en', 'zh-Hans', 'zh-Hant'],
    mainEntity: { '@type': 'ItemList', itemListElement: items },
  };
}

export function createListItem(name: string, url: string, position: number) {
  return { '@type': 'ListItem', position, name, url };
}

export function buildBlogIndexCards(posts: Post[], readTimeTemplate: string) {
  return posts.map(post => ({
    title: postTitle(post),
    description: post.data.summary || '',
    href: postPath(post),
    sourceUrl: post.data.url,
    image: resolveContentAssetPath(post.data.cover_image),
    publishDate: dateLabel(post.data.publish_date.getTime()),
    readTime: readTimeTemplate.replace('{count}', String(estimateReadingMinutes(post.body || ''))),
  }));
}

export function buildWorkCard(work: ReturnType<typeof getWork>): MediaCard {
  const { href, platform, data } = work;
  const fallback = { title: platform === 'bilibili' ? `Bilibili video ${work.id}` : platform ? work.id : href,
    href, description: '', timestamp: 0, external: external(href) };
  if (platform === 'github' && data) {
    const timestamp = Date.parse(data.pushed_at || data.updated_at);
    return {
      title: data.full_name, description: data.description, href: data.url, timestamp, external: true,
      image: data.cover_local || data.cover_url,
      languages: data.languages.map(lang => ({ ...lang, color: languageColors[lang.name] || '#6e7781' })),
      stats: [
        { platform, icon: 'star', value: number.format(data.stars) },
        { platform, icon: 'fork', value: number.format(data.forks) },
        ...dateStats(Date.parse(data.created_at), timestamp),
      ],
    };
  }
  if (platform === 'bilibili' && data) {
    const timestamp = data.pubdate * 1000;
    return {
      title: data.title, description: data.description, href: data.url, timestamp, external: true,
      image: data.cover_local || data.cover_url,
      stats: [
        { platform, icon: 'view', value: number.format(data.view) },
        { platform, icon: 'like', value: number.format(data.like) },
        ...dateStats(timestamp),
      ],
    };
  }
  return fallback;
}

function selectedPostCard(post: Post): MediaCard {
  const href = postPath(post);
  const body = post.body || '';
  const article = post.rendered?.metadata?.frontmatter as { articleImages?: string[] } | undefined;
  const firstImage = article?.articleImages?.[0];
  const timestamp = post.data.publish_date.getTime();
  return {
    title: postTitle(post), description: post.data.summary || excerpt(body), href, timestamp, external: false,
    image: resolveContentAssetPath(post.data.cover_image) ||
      (firstImage ? new URL(firstImage, `https://local.invalid${href}`).href.replace('https://local.invalid', '') : null),
    stats: [...dateStats(timestamp, post.data.modify_date?.getTime()), { platform: 'text', value: `${estimateReadingMinutes(body)}m` }],
  };
}

export function buildSelectedWorkCards(selected: HomeContent['selectedWork'], posts: Post[]) {
  const blog = new Map(posts.map(post => [workId(postPath(post)), post]));
  return selected.map(item => {
    const id = workId(item.href);
    const post = blog.get(id);
    const work = getWork(item.href);
    const card = post ? selectedPostCard(post) : buildWorkCard(work);
    const tag = item.tag ?? getSectionLabel(post ? 'blog' : getWorkSection(item.href) || 'work');
    const title = item.title ?? (post
      ? { en: post.data.title_en, zhHans: post.data.title_zh, zhHant: post.data.title_zh }
      : { en: card.title, zhHans: card.title, zhHant: card.title });
    return {
      ...card,
      localizedTitle: {
        en: `[${tag.en}]${title.en}`, zhHans: `[${tag.zhHans}]${title.zhHans}`, zhHant: `[${tag.zhHant}]${title.zhHant}`,
      },
      description: work.platform === 'bilibili' ? excerpt(card.description) : card.description,
      resources: Object.entries(item.resources).map(([label, href]) => ({ label, href })),
    };
  }).sort((a, b) => b.timestamp - a.timestamp);
}
