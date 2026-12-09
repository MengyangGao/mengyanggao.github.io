const { existsSync, readdirSync } = require('node:fs');

const blog = 'dist/blog';
const firstArticle = existsSync(blog) && readdirSync(blog, { withFileTypes: true })
  .filter(entry => entry.isDirectory() && existsSync(`${blog}/${entry.name}/index.html`))
  .map(entry => entry.name).sort()[0];

module.exports = {
  ci: {
    collect: {
      staticDistDir: './dist',
      url: ['/', '/robotics/', '/software/', '/music/', '/zh/',
        ...(firstArticle ? [`/blog/${firstArticle}/`] : [])],
      numberOfRuns: 1,
    },
    assert: {
      assertions: {
        'categories:performance': ['warn', { minScore: 0.75 }],
        'categories:accessibility': ['error', { minScore: 0.95 }],
        'categories:best-practices': ['error', { minScore: 0.95 }],
        'categories:seo': ['warn', { minScore: 0.9 }],
      },
    },
  },
};
