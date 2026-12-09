import { pathToFileURL } from 'node:url';
import { cp, mkdir, readdir, readFile, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { createMarkdownProcessor, parseFrontmatter } from '@astrojs/markdown-remark';
import { blogSchema } from '../src/lib/content-schema.ts';
import { loadSiteContent } from '../src/lib/home-content-source.js';
import { workId } from '../src/lib/work-id.js';
import remarkArticle from '../src/lib/remark-article.mjs';
import { validateMetadata } from './validate-link-metadata.mjs';

const isAsset = name => !/(^|[/\\])\.(?:DS_Store|git)(?:$|[/\\])/.test(name);

async function requireFile(file) {
  if (!(await stat(file).catch(() => null))?.isFile()) throw new Error(`Missing content file: ${file}`);
}

export async function inspectContent(root) {
  const { home } = loadSiteContent(root);
  const blog = path.join(root, 'blog');
  const posts = new Map();
  const markdown = await createMarkdownProcessor({ syntaxHighlight: false, remarkPlugins: [remarkArticle] });

  const entries = await readdir(blog, { withFileTypes: true }).catch(error => {
    if (error.code === 'ENOENT') return [];
    throw error;
  });
  for (const entry of entries) {
    if (entry.name === '.DS_Store') continue;
    if (!entry.isDirectory() || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(entry.name)) {
      throw new Error(`Invalid blog directory: ${entry.name}`);
    }
    const dir = path.join(blog, entry.name);
    const file = path.join(dir, 'index.md');
    const { frontmatter, content } = parseFrontmatter(await readFile(file, 'utf8'));
    const data = blogSchema.parse(frontmatter);
    const assets = path.join(dir, 'assets');
    const { metadata } = await markdown.render(content);
    const images = metadata.frontmatter.articleImages;
    for (const target of images) {
      if (/^(?:[a-z][\w+.-]*:|\/)/i.test(target)) continue;
      const source = path.resolve(dir, decodeURIComponent(target.split(/[?#]/, 1)[0]));
      if (!source.startsWith(assets + path.sep)) throw new Error(`Image outside article assets: ${file}: ${target}`);
      await requireFile(source);
    }
    const coverPrefix = `/blog/${entry.name}/assets/`;
    if (data.cover_image?.startsWith(coverPrefix)) {
      const cover = path.resolve(assets, decodeURIComponent(data.cover_image.slice(coverPrefix.length)));
      if (!cover.startsWith(assets + path.sep)) throw new Error(`Cover outside article assets: ${file}`);
      await requireFile(cover);
    }
    const firstImage = images[0] && new URL(images[0], `https://local.invalid/blog/${entry.name}/`);
    posts.set(entry.name, {
      draft: data.draft, assets, cover: data.cover_image,
      firstImage: firstImage?.hostname === 'local.invalid' ? firstImage.pathname : null,
    });
  }

  for (const { href } of home.selectedWork) {
    const slug = /^\/blog\/([^/]+)$/.exec(workId(href))?.[1];
    if (slug && posts.get(slug)?.draft !== false) {
      throw new Error(`Selected Work references a missing or draft post: ${href}`);
    }
  }

  for (const file of [home.profile.avatar, home.contact.wechatQr]) {
    if (file && !/^(https?:|\/)/i.test(file)) await requireFile(path.join(root, 'assets', file));
  }
  return { posts, home };
}

export async function prepareContent(root, publicDir, validateOnly = false, cachedMetadata) {
  const { posts, home } = await inspectContent(root);
  if (validateOnly) return;
  const cache = await validateMetadata(cachedMetadata ?? JSON.parse(await readFile('src/data/link-metadata.json', 'utf8')), publicDir);
  const assetRoot = path.join(root, 'assets');
  const contentAssets = path.join(publicDir, 'assets', 'content');
  const blogAssets = path.join(publicDir, 'blog');
  const previews = path.join(publicDir, 'assets', 'previews');
  const generatedDirs = [contentAssets, blogAssets, previews];
  for (const target of generatedDirs) {
    const relative = path.relative(target, root);
    if (!relative || (!relative.startsWith('..' + path.sep) && relative !== '..' && !path.isAbsolute(relative))) {
      throw new Error(`Content root overlaps generated assets: ${target}`);
    }
  }
  await Promise.all(generatedDirs.map(target => rm(target, { recursive: true, force: true })));
  const copies = [...posts].filter(([, post]) => !post.draft)
    .map(([slug, post]) => [post.assets, path.join(blogAssets, slug, 'assets')]);
  copies.push([assetRoot, contentAssets]);

  await Promise.all(copies.map(async ([source, target]) => {
    if (!(await stat(source).catch(error => {
      if (error.code !== 'ENOENT') throw error;
    }))?.isDirectory()) return;
    await mkdir(path.dirname(target), { recursive: true });
    await cp(source, target, { recursive: true, filter: isAsset });
  }));

  const asPublic = value => value && !/^(https?:|\/)/i.test(value) ? `/assets/content/${value}` : value;
  const avatar = asPublic(home.profile.avatar);
  const covers = [
    ...Object.values(cache).flatMap(Object.values).map(entry => entry.cover_local),
    ...[...posts.values()].filter(post => !post.draft).map(post => asPublic(post.cover) || post.firstImage),
  ];
  const targets = new Map(covers.map(cover => [cover, 360]));
  targets.set(avatar, 280);
  for (const [url, width] of targets) {
    if (!url || !/^\/(?:assets\/(?:content|images)\/|blog\/)[^?#]+\.(?:jpg|jpeg|png|gif|webp|avif)$/i.test(url)) continue;
    const relative = decodeURI(url).slice(1);
    const file = path.resolve(publicDir, relative);
    if (!file.startsWith(path.resolve(publicDir) + path.sep) || !isAsset(file)) {
      throw new Error(`Preview escapes the public directory: ${url}`);
    }
    const target = path.join(previews, path.relative(publicDir, file));
    await requireFile(file);
    await mkdir(path.dirname(target), { recursive: true });
    const transform = size => sharp(file).resize(size, width === 280 ? size : Math.round(size * 9 / 16), { fit: 'cover' }).webp({ quality: 80 });
    await Promise.all([width, width * 2].map(size => transform(size).toFile(`${target}-${size}.webp`)));
    if (width === 360 && /\.gif$/i.test(url)) {
      await sharp(file, { animated: true }).resize(width).webp({ quality: 65 }).toFile(`${target}-motion.webp`);
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = path.resolve(process.env.SITE_CONTENT_DIR || 'content');
  await prepareContent(root, path.resolve('public'), process.argv.includes('--validate-only'));
  console.log(`Content verified: ${root}`);
}
