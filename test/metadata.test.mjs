import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { refreshMetadata } from '../tools/fetch-link-metadata.mjs';

const cache = JSON.parse(await readFile('src/data/link-metadata.json', 'utf8'));
const repo = Object.values(cache.github)[0];
const video = Object.values(cache.bilibili)[0];
const githubId = repo.full_name.toLowerCase();
const videoId = /\/video\/([^/]+)/.exec(video.url)[1];
const changes = {
  ...cache,
  github: { [githubId]: repo },
  bilibili: { [videoId]: video },
};
const home = {
  linkTargets: { sections: { robotics: [repo.url, video.url] } },
  selectedWork: [{ href: repo.url.toUpperCase() + '/?ref=home' }, { href: 'https://github.com/example/uncached' }],
};

test('network failures retain last-known-good entries and missing metadata stays empty', async t => {
  const mock = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 404 }));
  const mirror = t.mock.fn();
  const result = await refreshMetadata(home, changes, mirror);
  assert.deepEqual(result, changes);
  assert.equal(mock.mock.callCount(), 3);
  assert.equal(mirror.mock.callCount(), 0);
  assert.deepEqual(await refreshMetadata({ linkTargets: { sections: {} }, selectedWork: [] }, changes), { github: {}, bilibili: {} });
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
  const result = await refreshMetadata({ ...home, selectedWork: [] }, changes, async () => {});
  assert.deepEqual(result.github[githubId], { ...repo, stars: repo.stars + 1 });
  assert.deepEqual(result.bilibili[videoId], video);
});
