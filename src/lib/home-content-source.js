import { readFileSync } from 'node:fs';
import { parseFrontmatter } from '@astrojs/markdown-remark';
import { homeSchema, pagesSchema } from './content-schema.ts';

// The three level-two headings are the author's Markdown editing format.
export function parseHomeMarkdown(source, sourceLabel = 'home.md') {
  const { frontmatter, content } = parseFrontmatter(source);
  const headings = [...content.matchAll(/^##[ \t]+(en|zhHans|zhHant)[ \t]*\r?$/gm)];
  const about = Object.fromEntries(headings.map((heading, index) => [
    heading[1], content.slice(heading.index + heading[0].length, headings[index + 1]?.index).trim(),
  ]));
  if (headings.length !== 3 || Object.keys(about).length !== 3) {
    throw new Error(`${sourceLabel} must have exactly one section for en, zhHans and zhHant`);
  }
  return homeSchema.parse({ ...frontmatter, about });
}

export function parseSiteContent(homeSource, pageSource) {
  return { home: parseHomeMarkdown(homeSource), pages: pagesSchema.parse(JSON.parse(pageSource)) };
}

export function loadPages(root) {
  return pagesSchema.parse(JSON.parse(readFileSync(`${root}/pages/pages.json`, 'utf8')));
}

export function loadSiteContent(root) {
  return {
    home: parseHomeMarkdown(readFileSync(`${root}/home/home.md`, 'utf8')),
    pages: loadPages(root),
  };
}
