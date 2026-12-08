import { pathToFileURL } from 'node:url';
import { access, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { dirname, extname } from 'node:path';
import sharp from 'sharp';
import { setTimeout as sleep } from 'node:timers/promises';
import { loadSiteContent } from '../src/lib/home-content-source.js';
import { metadataSchema, repoSchema, videoSchema } from '../src/lib/metadata-schema.js';
import { workId } from '../src/lib/work-id.js';
import { validateMetadata } from './validate-link-metadata.mjs';

const cacheFile = 'src/data/link-metadata.json';
const imageTypes = {
  'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif', 'image/avif': 'avif',
};
const maxImageBytes = 8 * 1024 * 1024;
const githubHost = 'api.github.com';

const redirectStatuses = new Set([301, 302, 303, 307, 308]);
const maxRedirects = 3;

function permanentError(message) {
  return Object.assign(new Error(message), { permanent: true });
}

async function request(url, consume, assetHost) {
  const source = new URL(url);
  const allowsHost = assetHost ?? (host => host === source.hostname);
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  const headers = { 'User-Agent': 'Mozilla/5.0 (compatible; PersonalSiteMetadata/1.0)' };
  if (!assetHost && source.hostname === githubHost) {
    headers.Accept = 'application/vnd.github+json';
    headers['X-GitHub-Api-Version'] = '2022-11-28';
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  for (let attempt = 0; ; attempt += 1) {
    try {
      const signal = AbortSignal.timeout(12_000);
      let target = source;
      for (let redirects = 0; ; redirects += 1) {
        if (target.protocol !== 'https:' || target.username || target.password || target.port || !allowsHost(target.hostname)) {
          throw permanentError('Request destination is outside the HTTPS allowlist');
        }
        const response = await fetch(target.href, { headers, redirect: 'manual', signal });
        if (response.ok) return await consume(response);

        await response.body?.cancel();
        if (redirectStatuses.has(response.status)) {
          const location = response.headers.get('location');
          if (!location || !URL.canParse(location, target) || redirects >= maxRedirects) {
            throw permanentError('Invalid or excessive HTTP redirects');
          }
          target = new URL(location, target);
          continue;
        }

        const message = `HTTP ${response.status}`;
        if (response.status < 500 && ![408, 429].includes(response.status)) throw permanentError(message);
        throw new Error(message);
      }
    } catch (error) {
      if (attempt === 2 || error.permanent) throw error;
      await sleep(400 * 2 ** attempt);
    }
  }
}

const json = url => request(url, response => response.json());

function languagesByShare(data) {
  const entries = Object.entries(data).filter(([, bytes]) => Number.isFinite(bytes) && bytes > 0);
  const bytes = entries.reduce((total, [, size]) => total + size, 0);
  return entries.sort(([a, x], [b, y]) => y - x || a.localeCompare(b, 'en')).slice(0, 3)
    .map(([name, size]) => ({ name, ratio: Math.round(size / bytes * 1000) / 10 }));
}

function plainText(text) {
  return text.replace(/!\[[^\]]*\]\([^)]+\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\*\*([^*]+)\*\*|__([^_]+)__/g, '$1$2')
    .replace(/\s+/g, ' ').trim();
}

async function fallback(label, operation, previous) {
  try {
    return await operation();
  } catch (error) {
    console.warn(`${label}: ${error.message}; ${previous == null ? 'no cached value' : 'using cached value'}`);
    return previous;
  }
}

async function fetchRepo(id, previous) {
  const url = `https://${githubHost}/repos/${id}`;
  const repo = await fallback(`GitHub ${id}`, async () => {
    const source = await json(url);
    return repoSchema.parse({
      full_name: source.full_name, url: source.html_url, description: plainText(source.description ?? ''),
      created_at: source.created_at, updated_at: source.updated_at, pushed_at: source.pushed_at,
      stars: source.stargazers_count, forks: source.forks_count,
      languages: [], cover_url: previous?.cover_url ?? null, cover_local: previous?.cover_local ?? null,
    });
  }, previous);
  if (!repo || repo === previous) return repo;

  const [languages, readme] = await Promise.all([
    fallback(`GitHub languages ${id}`, async () => languagesByShare(await json(`${url}/languages`)), previous?.languages ?? []),
    fallback(`GitHub README ${id}`, async () => {
      const data = await json(`${url}/readme`);
      return {
        base: data.download_url || `https://raw.githubusercontent.com/${repo.full_name}/HEAD/README.md`,
        text: data.content && data.encoding === 'base64'
          ? Buffer.from(data.content, 'base64').toString('utf8')
          : data.download_url ? await request(data.download_url, response => response.text(), allowedAssetHost) : '',
      };
    }, null),
  ]);
  repo.languages = languages;
  if (readme) {
    const firstImage = /!\[[^\]]*\]\(\s*<?([^\s)>]+)/.exec(readme.text)?.[1];
    const relative = firstImage?.replace(/^\/(?!\/)/, './');
    const image = relative && URL.canParse(relative, readme.base) ? new URL(relative, readme.base) : null;
    const preview = `https://opengraph.githubassets.com/1/${repo.full_name}`;
    repo.cover_url = image && image.protocol === 'https:' && !image.pathname.endsWith('.svg') ? image.href : preview;
    const excerpt = readme.text.split(/\n\s*\n/).map(plainText).find(line => line.length >= 35);
    repo.description ||= excerpt?.slice(0, 220) || previous?.description || '';
  } else {
    repo.description ||= previous?.description || '';
  }
  return repo;
}

async function fetchVideo(id, previous) {
  return fallback(`Bilibili ${id}`, async () => {
    const { code, data } = await json(`https://api.bilibili.com/x/web-interface/view?bvid=${id}`);
    if (code !== 0 || data?.bvid !== id) throw new Error(`Unexpected API response (${code})`);
    return videoSchema.parse({
      title: data.title, url: `https://www.bilibili.com/video/${id}/`, description: data.desc ?? '',
      pubdate: data.pubdate, view: data.stat?.view, like: data.stat?.like,
      cover_url: data.pic?.replace(/^http:/, 'https:') || null, cover_local: previous?.cover_local ?? null,
    });
  }, previous);
}

function allowedAssetHost(host) {
  return ['github.com', 'githubusercontent.com', 'githubassets.com', 'hdslb.com', 'creativecommons.org']
    .some(domain => host === domain || host.endsWith(`.${domain}`));
}

export async function downloadCover(url) {
  const source = new URL(url);
  if (source.protocol === 'http:') source.protocol = 'https:';
  return request(source.href, async response => {
    const extension = imageTypes[response.headers.get('content-type')?.split(';')[0]];
    if (!extension || Number(response.headers.get('content-length')) > maxImageBytes) {
      await response.body?.cancel();
      throw new Error('Unsupported or oversized cover');
    }
    const chunks = [];
    let size = 0;
    for await (const chunk of response.body) {
      size += chunk.length;
      if (size > maxImageBytes) throw new Error('Oversized cover');
      chunks.push(chunk);
    }
    const bytes = Buffer.concat(chunks);
    const signatures = {
      png: () => bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')),
      jpg: () => bytes.subarray(0, 3).equals(Buffer.from('ffd8ff', 'hex')),
      gif: () => /^GIF8[79]a$/.test(bytes.toString('ascii', 0, 6)),
      webp: () => bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP',
      avif: () => bytes.toString('ascii', 4, 12) === 'ftypavif',
    };
    if (!signatures[extension]()) throw new Error('Invalid cover signature');
    await sharp(bytes, { animated: extension === 'gif' || extension === 'webp', limitInputPixels: 100_000_000 })
      .resize(1, 1).webp().toBuffer();
    return { bytes, extension };
  }, allowedAssetHost);
}

async function atomicWrite(file, data) {
  const bytes = Buffer.from(data);
  const previous = await readFile(file).catch(error => {
    if (error.code !== 'ENOENT') throw error;
  });
  if (previous?.equals(bytes)) return;
  const temporary = `${file}.${randomUUID()}.tmp`;
  await mkdir(dirname(file), { recursive: true });
  try {
    await writeFile(temporary, bytes);
    await rename(temporary, file);
  } finally {
    await rm(temporary, { force: true });
  }
}

async function mirrorCover(platform, id, entry) {
  const previousPath = entry.cover_local;
  if (previousPath) {
    entry.cover_local = await access(`public${previousPath}`).then(() => previousPath, () => null);
  }
  if (!entry.cover_url) return;
  const image = await fallback(`Cover ${id}`, () => downloadCover(entry.cover_url), null);
  if (!image) return;
  const folder = platform === 'github' ? 'repos' : 'portfolio';
  const legacyPath = entry.cover_local && extname(entry.cover_local) === `.${image.extension}` ? entry.cover_local : null;
  const path = legacyPath || `/assets/images/${folder}/${id.replace('/', '__')}.${image.extension}`;
  await atomicWrite(`public${path}`, image.bytes);
  entry.cover_local = path;
}

export async function refreshMetadata(home, previous, mirror = mirrorCover) {
  const urls = [...Object.values(home.linkTargets.sections).flat(), ...home.selectedWork.map(item => item.href)];
  const targets = [...new Set(urls.map(workId))].filter(id => /^(github|bilibili):/.test(id)).sort();
  const output = { github: {}, bilibili: {} };
  // Insert in a stable order before running bounded batches.
  const tasks = targets.map(key => {
    const [platform, id] = key.split(':');
    output[platform][id] = null;
    return { platform, id };
  });
  for (let offset = 0; offset < tasks.length; offset += 4) {
    await Promise.all(tasks.slice(offset, offset + 4).map(async ({ platform, id }) => {
      const fetchEntry = platform === 'github' ? fetchRepo : fetchVideo;
      const cached = previous[platform][id];
      const entry = await fetchEntry(id, cached);
      if (!entry) {
        delete output[platform][id];
        return;
      }
      const next = { ...entry };
      if (entry !== cached) await mirror(platform, id, next);
      output[platform][id] = next;
    }));
  }
  return metadataSchema.parse(output);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { home } = loadSiteContent(process.env.SITE_CONTENT_DIR || 'content');
  const previous = metadataSchema.parse(JSON.parse(await readFile(cacheFile, 'utf8')));
  const updated = await validateMetadata(await refreshMetadata(home, previous));
  await atomicWrite(cacheFile, JSON.stringify(updated, null, 2) + '\n');
  console.log(`Metadata ready: ${Object.keys(updated.github).length} repositories, ${Object.keys(updated.bilibili).length} videos`);
}
