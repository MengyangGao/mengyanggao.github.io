import assert from 'node:assert/strict';
import test from 'node:test';
import sharp from 'sharp';
import { downloadCover, refreshMetadata } from '../tools/fetch-link-metadata.mjs';

const githubId = 'example/project';
const videoId = 'BV1Fixture123';
const repo = {
  full_name: 'Example/Project',
  url: 'https://github.com/Example/Project',
  description: 'Fixture repository',
  created_at: '2025-01-01T00:00:00Z',
  updated_at: '2025-01-02T00:00:00Z',
  pushed_at: '2025-01-02T00:00:00Z',
  stars: 10,
  forks: 2,
  languages: [{ name: 'TypeScript', ratio: 100 }],
  cover_url: 'https://raw.githubusercontent.com/example/project/main/cover.png',
  cover_local: '/assets/images/repos/example__project.png',
};
const video = {
  title: 'Fixture video',
  url: `https://www.bilibili.com/video/${videoId}/`,
  description: '',
  pubdate: 1735689600,
  view: 200,
  like: 4,
  cover_url: null,
  cover_local: null,
};
const empty = { github: {}, bilibili: {} };
const cache = { github: { [githubId]: repo }, bilibili: { [videoId]: video } };
const home = {
  linkTargets: { sections: { robotics: [repo.url, video.url] } },
  selectedWork: [{ href: repo.url.toUpperCase() + '/?ref=home' }, { href: 'https://github.com/example/uncached' }],
};

test('network failures retain last-known-good entries and missing metadata stays empty', async t => {
  const mock = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 404 }));
  const mirror = t.mock.fn();
  const result = await refreshMetadata(home, cache, mirror);
  assert.deepEqual(result, cache);
  assert.equal(mock.mock.callCount(), 3);
  assert.equal(mirror.mock.callCount(), 0);
  assert.deepEqual(await refreshMetadata(home, empty, mirror), empty);
  assert.deepEqual(await refreshMetadata({ linkTargets: { sections: {} }, selectedWork: [] }, cache), empty);
});

test('a partial API failure keeps languages and covers while refreshing available stats', async t => {
  t.mock.method(globalThis, 'fetch', async raw => {
    const url = new URL(raw);
    if (url.hostname === 'api.bilibili.com') return Response.json({ code: -412 });
    if (url.pathname.endsWith('/languages') || url.pathname.endsWith('/readme')) return new Response(null, { status: 404 });
    return Response.json({
      full_name: repo.full_name, html_url: repo.url, description: repo.description,
      created_at: repo.created_at, updated_at: repo.updated_at, pushed_at: repo.pushed_at,
      stargazers_count: repo.stars + 1, forks_count: repo.forks,
    });
  });
  const result = await refreshMetadata({ ...home, selectedWork: [] }, cache, async () => {});
  assert.deepEqual(result.github[githubId], { ...repo, stars: repo.stars + 1 });
  assert.deepEqual(result.bilibili[videoId], video);
});


const redirect = location => new Response(null, { status: 302, headers: { Location: location } });

function useTestToken(t) {
  const previous = process.env.GITHUB_TOKEN;
  process.env.GITHUB_TOKEN = 'fixture-token';
  t.after(() => {
    if (previous === undefined) delete process.env.GITHUB_TOKEN;
    else process.env.GITHUB_TOKEN = previous;
  });
}

test('covers follow approved HTTPS redirects without attaching an API token', async t => {
  useTestToken(t);
  const png = await sharp({ create: { width: 1, height: 1, channels: 3, background: 'white' } }).png().toBuffer();
  const fetch = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(options.redirect, 'manual');
    assert.equal(options.headers.Authorization, undefined);
    if (url === 'https://opengraph.githubassets.com/cover') {
      return redirect('https://api.github.com/fixture/cover');
    }
    if (url === 'https://api.github.com/fixture/cover') return redirect('./image.png');
    assert.equal(url, 'https://api.github.com/fixture/image.png');
    return new Response(png, { headers: { 'Content-Type': 'image/png' } });
  });
  assert.deepEqual(await downloadCover('https://opengraph.githubassets.com/cover'), { bytes: png, extension: 'png' });
  assert.equal(fetch.mock.callCount(), 3);
});

test('covers reject unapproved hosts, HTTPS downgrades, and redirect loops before following them', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async url => {
    const key = new URL(url).pathname.slice(1);
    return redirect({
      external: 'https://githubassets.com.example.invalid/cover',
      downgrade: 'http://raw.githubusercontent.com/cover',
      loop: '/loop',
    }[key]);
  });
  const base = 'https://opengraph.githubassets.com/';
  await assert.rejects(downloadCover(base + 'external'), /outside the HTTPS allowlist/);
  await assert.rejects(downloadCover(base + 'downgrade'), /outside the HTTPS allowlist/);
  assert.equal(fetch.mock.callCount(), 2);
  await assert.rejects(downloadCover(base + 'loop'), /excessive HTTP redirects/);
  assert.equal(fetch.mock.callCount(), 6);
});

test('a failed download surfaces the final HTTP status', async t => {
  t.mock.method(globalThis, 'fetch', async url => url.endsWith('/missing')
    ? new Response(null, { status: 404 })
    : redirect('/missing'));
  await assert.rejects(downloadCover('https://opengraph.githubassets.com/cover'), /HTTP 404/);
});

test('authenticated API redirects cannot forward credentials to an asset host', async t => {
  useTestToken(t);
  const fetch = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(new URL(url).hostname, 'api.github.com');
    assert.equal(options.headers.Authorization, 'Bearer fixture-token');
    return redirect('https://raw.githubusercontent.com/cover');
  });
  const repoOnly = { linkTargets: { sections: { robotics: [repo.url] } }, selectedWork: [] };
  assert.deepEqual(await refreshMetadata(repoOnly, cache), { github: cache.github, bilibili: {} });
  assert.equal(fetch.mock.callCount(), 1);
});
