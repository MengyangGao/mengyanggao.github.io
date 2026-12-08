export const languages = [
  { id: 'en', key: 'en', path: '/', og: 'en_US', label: 'English', short: 'EN' },
  { id: 'zh-Hans', key: 'zhHans', path: '/zh/', og: 'zh_CN', label: '简体中文', short: '简' },
  { id: 'zh-Hant', key: 'zhHant', path: '/zh-hant/', og: 'zh_TW', label: '繁體中文', short: '繁' },
] as const;
export type Language = (typeof languages)[number]['id'];
