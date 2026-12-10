import { languages, type Language } from '../lib/languages';

const root = document.documentElement;
const languageLinks = document.querySelectorAll<HTMLAnchorElement>('[data-lang-value]');
const brand = document.querySelector<HTMLAnchorElement>('[data-home-link]');
const themeToggle = document.querySelector<HTMLButtonElement>('[data-toggle-theme]');

function remember(key: string, value: string) {
  try { localStorage.setItem(key, value); } catch {}
}

function showLanguage(language: Language) {
  root.dataset.lang = language;
  if (!root.dataset.contentLanguage) root.lang = language;
  if (brand) brand.href = languages.find(lang => lang.id === language)!.path;
  for (const link of languageLinks) {
    if (link.dataset.langValue === language) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }
}

for (const link of languageLinks) {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const language = link.dataset.langValue as Language;
    remember('site-lang', language);
    if (root.dataset.fixedLanguage) return;
    event.preventDefault();
    showLanguage(language);
  });
}
showLanguage(root.dataset.lang as Language);

if (themeToggle) {
  const updateTheme = () => {
    themeToggle.setAttribute('aria-pressed', String(root.dataset.theme === 'dark'));
  };
  themeToggle.hidden = false;
  updateTheme();
  themeToggle.addEventListener('click', () => {
    const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = theme;
    root.dataset.themeOverride = '';
    remember('site-theme', theme);
    updateTheme();
  });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', event => {
    if (root.hasAttribute('data-theme-override')) return;
    root.dataset.theme = event.matches ? 'dark' : 'light';
    updateTheme();
  });
}

const drawer = document.querySelector<HTMLElement>('#mobile-drawer');
const desktop = matchMedia('(width > 850px)');
desktop.addEventListener('change', event => {
  if (event.matches && drawer?.matches(':popover-open')) drawer.hidePopover();
});
