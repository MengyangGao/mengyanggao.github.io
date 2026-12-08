import rawHome from '../../content/home/home.md?raw';
import rawPages from '../../content/pages/pages.json?raw';
import { loadSiteContent, parseSiteContent } from './home-content-source.js';

export type HomeContent = ReturnType<typeof loadSiteContent>['home'];
export type LocalizedText = HomeContent['profile']['name'];

const { home, pages } = process.env.SITE_CONTENT_DIR
  ? loadSiteContent(process.env.SITE_CONTENT_DIR)
  : parseSiteContent(rawHome, rawPages);
const profile = { ...home.profile, avatar: resolveContentAssetPath(home.profile.avatar) || '' };
const siteName = [...new Set([profile.name.en, profile.name.zhHans])].join(' ');

export function resolveContentAssetPath(value?: string | null) {
  if (!value) return null;
  return /^(https?:\/\/|\/)/i.test(value) ? value : `/assets/content/${value}`;
}

export function getSiteContent() {
  return {
    home, pages, profile, siteName,
    contact: { wechatQr: resolveContentAssetPath(home.contact.wechatQr) || '' },
    seo: pages.seo,
  };
}

export function getSameAsLinks() {
  return home.socialLinks.map(({ href }) => href).filter(href => /^https?:/i.test(href));
}
