/** @param {string} href */
export function workId(href) {
  const url = new URL(href, 'https://local.invalid');
  const path = url.pathname.replace(/\/+$/, '');
  if (url.hostname === 'github.com' && /^\/[\w.-]+\/[\w.-]+$/.test(path)) {
    return `github:${path.slice(1).replace(/\.git$/i, '').toLowerCase()}`;
  }
  if (url.hostname === 'bilibili.com' || url.hostname.endsWith('.bilibili.com')) {
    const match = /^\/video\/(BV[\da-zA-Z]+)$/.exec(path);
    if (match) return `bilibili:${match[1]}`;
  }
  return href.startsWith('/') && !href.startsWith('//') ? path || '/' : url.href;
}
