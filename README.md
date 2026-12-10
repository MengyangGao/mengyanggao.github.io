# Mengyang Gao's Personal Website

A static Astro and TypeScript site with Markdown articles and GitHub Pages hosting.

## Develop

Use the Node version in `.nvmrc`.

```bash
npm ci
npm run dev
```

The local site opens at `http://localhost:4321`. Restart the dev server after adding original attachments or changing thumbnails so the asset staging step runs again.

## Edit content

- `content/home/home.md` contains the profile, the three Markdown introduction sections, the navigation, external work lists and selected work. Navigation uses the route keys. Put a GitHub or Bilibili URL in a section to mark its category. Use `selectedWork` to choose cards and add optional titles or research links.
- `content/pages/pages.json` contains translated page labels, SEO descriptions and the Giscus configuration.
- Add articles as `content/blog/<slug>/index.md` and keep attachments in its adjacent `assets/` folder. The directory name becomes the permanent article URL. Use `language: en` or `language: zh-Hant` when the article body uses that language. Simplified Chinese is the default. Use `draft: true` to keep a post and its attachments out of the build.
- The home pages are `/`, `/zh/`, and `/zh-hant/`. Their URLs determine the language. The language selector on other routes changes the interface language, while the article body keeps its own language and URL.
- Original published attachments keep their paths under `/blog/<slug>/assets/`. The asset step generates responsive WebP previews for profile and project images for faster browsing.

To use a different content checkout, export `SITE_CONTENT_DIR` in the shell before running npm commands.

## Reuse this site

1. Replace the site title, profile, biography, links and work lists in `content/home/home.md`.
2. Set `siteUrl` in `content/pages/pages.json` to your site's root origin. Update the SEO descriptions and either configure the comments for your own Giscus repository or set `comments.enabled` to `false`.
3. Replace the articles and attachments under `content/blog/` and the profile and contact images under `content/assets/`. On a fresh fork, start `src/data/link-metadata.json` with `{"github":{},"bilibili":{}}`, then refresh it as shown below.
4. Deploy `dist/` at a domain root. For GitHub Pages, use a user site or a custom domain. Configure your domain in GitHub's Pages settings and update or remove the original `public/CNAME` to match your host.

The site builds with the saved cache and does not contact the metadata providers during a build. Existing article directory names and the Giscus pathname mapping preserve the links and comments for those articles.

## Refresh external projects

```bash
npm run fetch:metadata
```

Review the diff for `src/data/link-metadata.json` and `public/assets/images/{repos,portfolio}`. The cache is indexed by lowercase GitHub owner/repo and by case-sensitive Bilibili video ID. A regular build uses the committed snapshot. The weekly GitHub Actions workflow refreshes stats and cover images, keeps cached values on partial failures, and dispatches a deployment when the snapshot or images change. Set `GITHUB_TOKEN` in the shell for authenticated local API requests.

## Verify and deploy

```bash
npm run verify
npm run test:browser
```

`verify` validates content and metadata, type-checks, builds, and tests the static output. Browser checks use installed Google Chrome. Set `CHROME_PATH` for a different Chrome executable. CI also runs Lighthouse against the home pages and a published article when one is available.

GitHub Pages uses **GitHub Actions** as its source. Pull requests run verification. The same workflow builds and deploys on `main`. Production builds use the configured `siteUrl`. Set `PUBLIC_SITE_URL` in the shell, a local `.env`, or the GitHub repository variables to override it.

See `.env.example` for optional analytics settings. Manrope is self-hosted with its [license](public/assets/fonts/manrope-OFL.txt).
