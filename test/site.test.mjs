import assert from 'node:assert/strict';
import { access, readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { parseFrontmatter } from '@astrojs/markdown-remark';
import { loadSiteContent } from '../src/lib/home-content-source.js';

const content = path.resolve(process.env.SITE_CONTENT_DIR || 'content');
const dist = path.resolve('dist');
const { home, pages } = loadSiteContent(content);
const read = file => readFile(path.join(dist, file), 'utf8');
const exists = async file => access(path.join(dist, file)).then(() => true, () => false);
const htmlText = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll("'", '&#39;');
const entries = await readdir(path.join(content, 'blog'), { withFileTypes: true }).catch(error => {
  if (error.code === 'ENOENT') return [];
  throw error;
});
const posts = await Promise.all(entries.filter(entry => entry.isDirectory()).map(async ({ name }) => ({
    slug: name,
    ...parseFrontmatter(await readFile(path.join(content, 'blog', name, 'index.md'), 'utf8')).frontmatter,
  })));

test('public routes and discovery output contain every published article and exclude drafts', async () => {
  for (const route of ['index.html', 'zh/index.html', 'zh-hant/index.html', 'blog/index.html',
    'robotics/index.html', 'software/index.html', 'music/index.html', 'archives/index.html',
    'contact/wechat/index.html', '404.html', 'robots.txt', 'rss.xml', 'sitemap-index.xml']) {
    assert.ok(await exists(route), route);
  }
  const sitemapFiles = (await readdir(dist)).filter(name => /^sitemap-\d+\.xml$/.test(name));
  const [blog, rss, archives, sitemap, ...homepages] = await Promise.all([
    read('blog/index.html'), read('rss.xml'), read('archives/index.html'),
    Promise.all(sitemapFiles.map(read)).then(xml => xml.join('')),
    ...['index.html', 'zh/index.html', 'zh-hant/index.html'].map(read),
  ]);
  const expected = posts.filter(post => !post.draft).map(post => post.slug).sort();
  const outputs = await readdir(path.join(dist, 'blog'), { withFileTypes: true });
  assert.deepEqual(outputs.filter(entry => entry.isDirectory()).map(entry => entry.name).sort(), expected);
  const origin = new URL(/rel="canonical" href="([^"]+)"/.exec(homepages[0])[1]).origin;
  for (const post of posts) {
    const route = `/blog/${post.slug}/`;
    for (const output of [blog, rss, archives, sitemap]) assert.equal(output.includes(route), !post.draft, route);
    if (post.draft) {
      assert.ok(homepages.every(html => !html.includes(route)));
      assert.ok(!await exists(`${route.slice(1)}assets`));
      continue;
    }
    const html = await read(`blog/${post.slug}/index.html`);
    assert.ok(html.includes(`rel="canonical" href="${origin}${route}"`), route);
    const language = post.language || 'zh-Hans';
    assert.ok(html.includes(`<article class="article-panel" lang="${language}"`), route);
    assert.ok(html.includes(`"inLanguage":"${language}"`), route);
    assert.ok(html.includes(htmlText(language === 'en' ? post.title_en : post.title_zh)), route);
    assert.ok(html.includes(new Date(post.publish_date).toISOString()), route);
  }
});

test('localized homepages render the selected Markdown and expose canonical alternates', async () => {
  const variants = [
    ['index.html', 'en', 'en', '/'], ['zh/index.html', 'zh-Hans', 'zhHans', '/zh/'],
    ['zh-hant/index.html', 'zh-Hant', 'zhHant', '/zh-hant/'],
  ];
  for (const [file, lang, key, route] of variants) {
    const html = await read(file);
    assert.ok(html.includes(`<html lang="${lang}"`));
    assert.ok(html.includes(`<title>${htmlText(home.siteTitle[key])}</title>`));
    assert.equal((html.match(/class="about-prose"/g) || []).length, 1);
    assert.ok(html.includes(htmlText(pages.seo.homeDescription[key])));
    const canonical = new URL(/rel="canonical" href="([^"]+)"/.exec(html)[1]);
    assert.equal(canonical.pathname, route);
    for (const [, alt, , altRoute] of variants) {
      assert.ok(html.includes(`hreflang="${alt}" href="${new URL(altRoute, canonical).href}"`));
    }
    for (const item of home.selectedWork) {
      for (const [name, href] of Object.entries(item.resources)) {
        assert.ok(html.includes(`href="${htmlText(href)}"`) && html.includes(`>${htmlText(name)}</a>]`));
      }
    }
    assert.doesNotMatch(html, /fonts\.googleapis\.com|katex\.min\./);
  }
});

test('localized section copy follows authored content', async () => {
  for (const section of ['blog', 'robotics', 'software', 'music', 'archives']) {
    const html = await read(`${section}/index.html`);
    const { heroTitle, heroDescription } = pages[`${section}Index`];
    for (const copy of [...Object.values(heroTitle), ...Object.values(heroDescription)].filter(Boolean)) {
      assert.ok(html.includes(htmlText(copy)), section);
    }
  }
});

test('generated relative navigation, images and responsive candidates resolve', async () => {
  const files = (await readdir(dist, { recursive: true })).filter(file => file.endsWith('.html'));
  const missing = [];
  for (const file of files) {
    const html = await read(file);
    const urls = [...html.matchAll(/\b(?:href|src|srcset)="([^"]+)"/g)].flatMap(([attribute, value]) =>
      attribute.startsWith('srcset=') ? value.split(',').map(part => part.trim().split(/\s+/)[0]) : [value]);
    for (const url of urls) {
      if (/^(?:#|\/\/|[a-z][a-z\d+.-]*:)/i.test(url)) continue;
      const pathname = decodeURI(new URL(url, `https://local.test/${file}`).pathname).slice(1);
      const candidates = pathname.endsWith('/') || !pathname ? [pathname + 'index.html'] : [pathname, pathname + '/index.html', pathname + '.html'];
      if (!(await Promise.all(candidates.map(exists))).some(Boolean)) missing.push(`${file} -> ${url}`);
    }
  }
  assert.deepEqual(missing, []);
});

test('only articles that render math load its stylesheet', async () => {
  for (const { slug } of posts.filter(post => !post.draft)) {
    const html = await read(`blog/${slug}/index.html`);
    assert.equal(/href="[^"]*\/katex\.min\.[^"]+\.css"/.test(html), /class="katex(?:-display)?"/.test(html), slug);
  }
});
