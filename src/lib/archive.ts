import { getSectionLabel, getSectionWorks, workSections } from './metadata';
import { buildWorkCard, dateLabel, postPath, postTitle, type Post } from './page-helpers';
import { workId } from './work-id.js';

const tag = (value: string) => value.toLowerCase().trim().replace(/\s+/g, '-');

export function buildArchiveItems(posts: Post[]) {
  const local = posts.map(post => ({
    title: postTitle(post), description: post.data.summary || '', url: postPath(post), external: false,
    sectionLabel: getSectionLabel('blog'), tags: ['blog', 'local', ...post.data.tags.map(tag)],
    timestamp: (post.data.modify_date || post.data.publish_date).getTime(),
  }));
  const external = workSections.flatMap(section =>
    getSectionWorks(section).flatMap(work => {
      if (!work.platform || !work.data) return [];
      const card = buildWorkCard(work);
      const tags = work.platform === 'github'
        ? ['github', 'repo', section, ...work.data.languages.slice(0, 1).map(lang => tag(lang.name))]
        : [section, 'video', 'bilibili'];
      return [{ title: card.title, description: card.description, url: card.href, external: true,
        sectionLabel: getSectionLabel(section), timestamp: card.timestamp, tags }];
    })
  );
  const seen = new Set<string>();
  return [...local, ...external].filter(item => {
    const id = workId(item.url);
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  }).sort((a, b) => b.timestamp - a.timestamp)
    .map(item => ({ ...item, dateLabel: dateLabel(item.timestamp), tags: [...new Set(item.tags)] }));
}
