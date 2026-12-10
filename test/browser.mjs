import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFile, readdir } from 'node:fs/promises';
import { loadSiteContent } from '../src/lib/home-content-source.js';
import { createServer } from 'node:net';
import { chromium } from 'playwright-core';

const socket = createServer().listen(0, '127.0.0.1');
await once(socket, 'listening');
const { port } = socket.address();
await new Promise(resolve => socket.close(resolve));
const site = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, ['node_modules/astro/bin/astro.mjs', 'preview', '--host', '127.0.0.1', '--port', String(port)], {
  stdio: ['ignore', 'pipe', 'pipe'],
  env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' },
});
let output = '';
server.stdout.on('data', chunk => { output += chunk; });
server.stderr.on('data', chunk => { output += chunk; });
let browser;
const errors = [];
const track = page => page.on('pageerror', error => errors.push(error.message));
const { home, pages } = loadSiteContent(process.env.SITE_CONTENT_DIR || 'content');
const posts = await Promise.all((await readdir('dist/blog', { withFileTypes: true }))
  .filter(entry => entry.isDirectory()).map(async ({ name }) => ({
    path: `/blog/${name}/`,
    html: await readFile(`dist/blog/${name}/index.html`, 'utf8'),
  })));
const mathPost = posts.find(post => /class="katex"/.test(post.html));
const article = mathPost ?? posts[0];
const codePost = posts.find(post => /<pre[ >]/.test(post.html));
const outlined = posts.find(post => post.html.includes('class="article-outline"'));
const hasComments = Boolean(article && pages.comments.enabled);

try {
  for (let attempt = 0; ; attempt += 1) {
    if (await fetch(site).then(response => response.ok, () => false)) break;
    if (attempt >= 59 || server.exitCode !== null) throw new Error(`Preview did not start\n${output}`);
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 390, height: 850 } });
  track(page);
  await page.route('https://giscus.app/client.js', route => route.fulfill({
    contentType: 'text/javascript',
    body: `
      const frame = document.createElement('iframe');
      frame.className = 'giscus-frame';
      frame.src = 'https://giscus.app/test-frame';
      document.querySelector('.giscus').append(frame);
      window.commentConfig = { ...document.currentScript.dataset };
    `,
  }));
  await page.route('https://giscus.app/test-frame', route => route.fulfill({
    contentType: 'text/html',
    body: '<script>addEventListener("message", event => { window.commentUpdate = event.data.giscus.setConfig; });</script>',
  }));
  await page.goto(site);
  const root = page.locator('html');
  assert.equal(await root.getAttribute('lang'), 'en');
  await page.locator('.menu-toggle').click();
  await page.locator('#mobile-drawer:popover-open').waitFor();
  await page.keyboard.press('Escape');
  await page.locator('#mobile-drawer').waitFor({ state: 'hidden' });
  assert.equal(await page.locator('.menu-toggle').evaluate(node => document.activeElement === node), true);

  await page.evaluate(() => localStorage.removeItem('site-lang'));
  await page.goto(`${site}/zh/`);
  assert.equal(await root.getAttribute('lang'), 'zh-Hans');
  if (home.navigation.includes('blog')) {
    await page.locator('.menu-toggle').click();
    await page.locator('#mobile-drawer a[href="/blog/"]').click();
  } else {
    await page.goto(site + '/blog/');
  }
  await page.waitForURL('**/blog/');
  assert.equal(await root.getAttribute('data-lang'), 'zh-Hans');

  await page.goto(`${site}/zh-hant/`);
  assert.equal(await root.getAttribute('lang'), 'zh-Hant');
  await page.setViewportSize({ width: 1200, height: 900 });
  if (home.navigation.includes('robotics')) {
    await page.locator('.nav-desktop a[href="/robotics/"]').click();
  } else {
    await page.goto(site + '/robotics/');
  }
  await page.waitForURL('**/robotics/');
  assert.equal(await root.getAttribute('data-lang'), 'zh-Hant');
  await page.getByRole('button', { name: 'Dark mode' }).click();
  if (article) {
    await page.goto(site + article.path);
    assert.equal(await root.getAttribute('data-theme'), 'dark');
    assert.equal(await root.getAttribute('lang'), await root.getAttribute('data-content-language'));
    assert.equal(await root.getAttribute('data-lang'), 'zh-Hant');
    if (mathPost) assert.ok(await page.locator('.katex').count() > 0);
  }

  if (hasComments) {
    await page.locator('[data-comments]').scrollIntoViewIfNeeded();
    await page.waitForFunction(() => window.commentConfig !== undefined);
    const embed = await page.evaluate(() => window.commentConfig);
    assert.equal(embed.mapping, pages.comments.mapping);
    assert.equal(embed.repo, pages.comments.repo);
    assert.equal(embed.categoryId, pages.comments.categoryId);
    assert.equal(embed.theme, 'dark');
    assert.equal(embed.lang, 'zh-TW');
    assert.equal(embed.loading, 'lazy');
    await page.locator('.giscus-frame').waitFor({ state: 'attached' });
    await page.evaluate(() => scrollTo(0, 0));
    await page.getByRole('link', { name: 'English' }).click();
    const frame = page.frames().find(frame => frame.url().endsWith('/test-frame'));
    assert.ok(frame);
    await frame.waitForFunction(() => window.commentUpdate?.lang === 'en');
    await page.getByRole('button', { name: 'Dark mode' }).click();
    await frame.waitForFunction(() => window.commentUpdate?.theme === 'light');

    await page.unroute('https://giscus.app/test-frame');
    await page.route('https://giscus.app/test-frame', route => route.abort('blockedbyclient'));
    const failedFrame = page.waitForEvent('requestfailed', request => request.url() === 'https://giscus.app/test-frame');
    await page.goto(site + article.path);
    await page.locator('[data-comments]').scrollIntoViewIfNeeded();
    await failedFrame;
    const discussion = page.getByRole('link', { name: 'GitHub Discussions' });
    await discussion.waitFor();
    assert.equal(await discussion.getAttribute('href'), `https://github.com/${pages.comments.repo}/discussions`);
  }

  const system = await browser.newPage({ colorScheme: 'dark' });
  track(system);
  await system.addInitScript(() => {
    requestAnimationFrame(function record() {
      if (!document.body) return requestAnimationFrame(record);
      window.firstTheme = document.documentElement.dataset.theme;
    });
  });
  await system.goto(site);
  await system.waitForFunction(() => window.firstTheme !== undefined);
  assert.equal(await system.evaluate(() => window.firstTheme), 'dark');
  assert.equal(await system.locator('body').evaluate(body => getComputedStyle(body).colorScheme), 'dark');
  await system.emulateMedia({ colorScheme: 'light' });
  await system.waitForFunction(() => document.documentElement.dataset.theme === 'light');
  await system.emulateMedia({ colorScheme: 'dark' });
  await system.waitForFunction(() => document.documentElement.dataset.theme === 'dark');
  await system.getByRole('button', { name: 'Dark mode' }).click();
  await system.goto(site + '/blog/');
  assert.equal(await system.locator('html').getAttribute('data-theme'), 'light');

  const options = await browser.newContext({ viewport: { width: 390, height: 850 }, javaScriptEnabled: false });
  const noScript = await options.newPage();
  await noScript.goto(site);
  if (home.navigation.includes('blog')) {
    await noScript.locator('.menu-toggle').click();
    await noScript.locator('#mobile-drawer a[href="/blog/"]').click();
  } else {
    await noScript.goto(site + '/blog/');
  }
  await noScript.waitForURL('**/blog/');
  await noScript.getByRole('link', { name: '简体中文' }).click();
  await noScript.waitForURL('**/zh/');
  if (outlined) {
    await noScript.goto(site + outlined.path);
    await noScript.locator('.article-outline summary').click();
    const first = noScript.locator('.article-outline a').first();
    const hash = await first.getAttribute('href');
    assert.ok(await first.evaluate((link, id) => Boolean(document.getElementById(id)), decodeURIComponent(hash.slice(1))));
    await first.click();
    assert.equal(decodeURIComponent(new URL(noScript.url()).hash), decodeURIComponent(hash));
  }
  if (hasComments) {
    await noScript.goto(site + article.path);
    await noScript.getByRole('link', { name: 'GitHub Discussions' }).waitFor();
  }
  await options.close();

  const blocked = await browser.newPage({ viewport: { width: 390, height: 850 }, colorScheme: 'dark' });
  track(blocked);
  await blocked.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async text => { window.copiedCode = text; } },
    });
    Object.defineProperty(window, 'localStorage', {
      get() { throw new DOMException('Blocked storage', 'SecurityError'); },
    });
  });
  await blocked.goto(site + '/zh/');
  assert.equal(await blocked.locator('html').getAttribute('lang'), 'zh-Hans');
  assert.equal(await blocked.locator('html').getAttribute('data-theme'), 'dark');
  await blocked.goto(site + (codePost?.path ?? article?.path ?? '/blog/'));
  await blocked.getByRole('button', { name: 'Dark mode' }).click();
  assert.equal(await blocked.locator('html').getAttribute('data-theme'), 'light');
  await blocked.getByRole('link', { name: '简体中文' }).click();
  if (codePost) {
    const copy = blocked.getByRole('button', { name: '复制代码' }).first();
    await copy.focus();
    await copy.click();
    await blocked.getByRole('button', { name: '已复制' }).waitFor({ state: 'attached' });
    assert.ok(await blocked.evaluate(() => window.copiedCode?.trim()));
  }
  if (hasComments) {
    await blocked.locator('[data-comments]').scrollIntoViewIfNeeded();
    await blocked.getByRole('link', { name: 'GitHub Discussions' }).waitFor();
    assert.equal(await blocked.locator('script[src*="giscus.app"]').count(), 0);
  }
  await blocked.setViewportSize({ width: 320, height: 900 });
  for (const route of ['/', '/zh/', '/zh-hant/', '/blog/', article?.path].filter(Boolean)) {
    await blocked.goto(site + route);
    assert.ok(await blocked.evaluate(() => document.documentElement.scrollWidth <= innerWidth), route);
  }
  assert.deepEqual(errors, []);
  console.log('Browser smoke checks passed: locales, theme, mobile navigation, no JavaScript, blocked storage, math and Giscus.');
} finally {
  await browser?.close();
  if (server.exitCode === null) {
    server.kill();
    await once(server, 'exit');
  }
}
