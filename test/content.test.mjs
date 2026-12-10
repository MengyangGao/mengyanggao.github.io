import assert from 'node:assert/strict';
import { access, mkdir, mkdtemp, readFile, rm, writeFile, copyFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { createMarkdownProcessor } from '@astrojs/markdown-remark';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { parseHomeMarkdown } from '../src/lib/home-content-source.js';
import { workId } from '../src/lib/work-id.js';
import figureCaptions from '../src/lib/remark-article.mjs';
import { prepareContent } from '../tools/prepare-content.mjs';

const homeSource = `---
siteTitle: { en: Example Page, zhHans: 示例主页, zhHant: 範例主頁 }
profile:
  name: { en: Example, zhHans: 示例, zhHant: 範例 }
  email: owner@example.com
interests: { en: [], zhHans: [], zhHant: [] }
interestsTitle: { en: Interests, zhHans: 兴趣, zhHant: 興趣 }
selectedWorkTitle: { en: Work, zhHans: 作品, zhHant: 作品 }
contact: {}
footer:
  signature: Example signature
  copyrightYear: 2026
  ownerUrl: https://example.com/
  sourceCodeLabel: Source
  sourceCodeUrl: https://example.com/source
navigation: [blog]
selectedWork:
  - href: /blog/sample/
---
## en
A sample introduction.

## zhHans
示例介绍。

## zhHant
範例介紹。
`;
const config = () => parseHomeMarkdown(homeSource);

test('homepage copy is author-editable and language headings are unique', () => {
  const original = config();
  const source = homeSource.replace(original.about.en, 'Updated profile in **Markdown**.');
  assert.equal(parseHomeMarkdown(source).about.en, 'Updated profile in **Markdown**.');
  assert.throws(() => parseHomeMarkdown(`${source}\n## en\nDuplicate`), /exactly one section/);
});

test('work IDs normalize URL variants and reject logical duplicates', () => {
  assert.equal(workId('https://GITHUB.com/Example/Abc.git/?source=home#readme'), 'github:example/abc');
  assert.equal(workId('https://m.bilibili.com/video/BV1Abc/?x=y'), 'bilibili:BV1Abc');
  assert.notEqual(workId('https://example.com/video/BV1Abc/'), 'bilibili:BV1Abc');
  assert.equal(workId('/blog/sample/?ref=work'), '/blog/sample');
  const duplicate = homeSource.replace(/(selectedWork:\n)/, '$1  - href: https://github.com/example/repo/.\n  - href: https://github.com/EXAMPLE/Repo.git/?x=1\n');
  assert.throws(() => parseHomeMarkdown(duplicate), /Duplicate entry/);
});

test('asset staging handles drafts, content changes and selected-post constraints', async t => {
  const temp = await mkdtemp(join(tmpdir(), 'site-content-fixture-'));
  t.after(() => rm(temp, { recursive: true, force: true }));
  const root = join(temp, 'content');
  const publicDir = join(temp, 'public');
  const homePath = join(root, 'home/home.md');
  const source = homeSource.replace('selectedWork:\n  - href: /blog/sample/', 'selectedWork: []');
  await Promise.all(['home', 'pages', 'blog/sample/assets'].map(dir => mkdir(join(root, dir), { recursive: true })));
  await copyFile('content/pages/pages.json', join(root, 'pages/pages.json'));
  await writeFile(homePath, source);
  const post = join(root, 'blog/sample/index.md');
  const frontmatter = '---\ntitle_en: An article\ntitle_zh: 一篇文章\npublish_date: 2025-01-02\n';
  await writeFile(join(root, 'blog/sample/assets/reference.pdf'), 'reference');
  await writeFile(post, frontmatter + '---\n[Reference](assets/reference.pdf)');
  await prepareContent(root, publicDir, false, { github: {}, bilibili: {} });
  assert.equal(await readFile(join(publicDir, 'blog/sample/assets/reference.pdf'), 'utf8'), 'reference');
  await writeFile(post, frontmatter + 'draft: true\n---\n[Reference](assets/reference.pdf)');
  await prepareContent(root, publicDir, false, { github: {}, bilibili: {} });
  await assert.rejects(access(join(publicDir, 'blog/sample/assets/reference.pdf')), { code: 'ENOENT' });
  await writeFile(homePath, source.replace('selectedWork: []', 'selectedWork:\n  - href: /blog/sample/'));
  await assert.rejects(prepareContent(root, publicDir, true), /missing or draft post/);
  await writeFile(homePath, source);
  await writeFile(post, frontmatter + '---\n![Missing][photo]\n\n[photo]: <assets/missing image.png>');
  await assert.rejects(prepareContent(root, publicDir, true), /Missing content file/);
});

test('Markdown keeps captions, inline and block math, and literal currency', async () => {
  const processor = await createMarkdownProcessor({
    remarkPlugins: [remarkMath, figureCaptions], rehypePlugins: [rehypeKatex],
  });
  const { code, metadata } = await processor.render('![Example caption](https://example.com/image.png)\n\nInline $x^2$, price \\$12.\n\n$$\nx^2 = 4\n$$');
  assert.match(code, /<figure class="article-figure">[\s\S]*<figcaption[^>]*>Example caption<\/figcaption>/);
  assert.match(code, /class="katex"/);
  assert.match(code, /class="katex-display"/);
  assert.match(code, /price \$12/);
  assert.equal(metadata.frontmatter.hasMath, true);
});


test('Astro does not collect image imports from a draft', async () => {
  const processor = await createMarkdownProcessor({ remarkPlugins: [figureCaptions] });
  const { code, metadata } = await processor.render('![Draft attachment](assets/private.png)', {
    fileURL: new URL('file:///draft/index.md'),
    frontmatter: { draft: true },
  });
  assert.equal(code, '');
  assert.deepEqual(metadata.localImagePaths, []);
});
