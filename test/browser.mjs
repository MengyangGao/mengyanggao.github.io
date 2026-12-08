import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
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
const article = '/blog/post-training-and-intelligence/';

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

  await page.evaluate(() => localStorage.setItem('site-lang', 'en'));
  await page.goto(`${site}/zh/`);
  assert.equal(await root.getAttribute('lang'), 'zh-Hans');
  await page.getByRole('link', { name: '繁體中文' }).click();
  await page.waitForURL('**/zh-hant/');
  assert.equal(await root.getAttribute('lang'), 'zh-Hant');
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.getByRole('button', { name: 'Dark mode' }).click();
  await page.goto(site + article);
  assert.equal(await root.getAttribute('data-theme'), 'dark');
  assert.equal(await root.getAttribute('lang'), 'zh-Hans');
  assert.equal(await root.getAttribute('data-lang'), 'zh-Hant');
  assert.ok(await page.locator('.katex').count() > 0);

  await page.locator('[data-comments]').scrollIntoViewIfNeeded();
  await page.waitForFunction(() => window.commentConfig !== undefined);
  const embed = await page.evaluate(() => window.commentConfig);
  assert.equal(embed.mapping, 'pathname');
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

  const options = await browser.newContext({ viewport: { width: 390, height: 850 }, javaScriptEnabled: false });
  const noScript = await options.newPage();
  await noScript.goto(site);
  await noScript.locator('.menu-toggle').click();
  await noScript.locator('#mobile-drawer').getByRole('link', { name: 'Blog' }).click();
  await noScript.waitForURL('**/blog/');
  await noScript.getByRole('link', { name: '简体中文' }).click();
  await noScript.waitForURL('**/zh/');
  await options.close();

  const blocked = await browser.newPage({ viewport: { width: 390, height: 850 } });
  track(blocked);
  await blocked.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async text => { window.copiedCode = text; } },
    });
    Object.defineProperty(window, 'localStorage', {
      get() { throw new DOMException('Blocked storage', 'SecurityError'); },
    });
  });
  await blocked.goto(site + '/blog/ubuntu-dev-setup/');
  await blocked.getByRole('button', { name: 'Dark mode' }).click();
  assert.equal(await blocked.locator('html').getAttribute('data-theme'), 'dark');
  await blocked.getByRole('link', { name: '简体中文' }).click();
  const copy = blocked.getByRole('button', { name: '复制代码' }).first();
  await copy.focus();
  await copy.click();
  await blocked.getByRole('button', { name: '已复制' }).waitFor({ state: 'attached' });
  assert.ok(await blocked.evaluate(() => window.copiedCode?.trim()));
  await blocked.locator('[data-comments]').scrollIntoViewIfNeeded();
  await blocked.locator('[data-comments-fallback]').waitFor();
  assert.equal(await blocked.locator('script[src*="giscus.app"]').count(), 0);
  assert.deepEqual(errors, []);
  console.log('Browser smoke checks passed: locales, theme, mobile navigation, no JavaScript, blocked storage, math and Giscus.');
} finally {
  await browser?.close();
  if (server.exitCode === null) {
    server.kill();
    await once(server, 'exit');
  }
}
