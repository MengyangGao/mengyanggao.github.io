export default function remarkArticle() {
  return (tree, file) => {
    const frontmatter = file.data.astro.frontmatter;
    // Astro collects image imports from collection entries before routes are filtered.
    if (frontmatter.draft === true) {
      tree.children = [];
      return;
    }
    const definitions = new Map();
    const images = [];

    function walk(node) {
      if (node.type === 'math' || node.type === 'inlineMath') frontmatter.hasMath = true;
      if (node.type === 'definition' && !definitions.has(node.identifier)) {
        definitions.set(node.identifier, node.url);
      }
      if (node.type === 'image' || node.type === 'imageReference') images.push(node);
      const image = node.type === 'paragraph' && node.children.length === 1 ? node.children[0] : null;
      if ((image?.type === 'image' || image?.type === 'imageReference') && image.alt?.trim()) {
        node.data = { hName: 'figure', hProperties: { className: ['article-figure'] } };
        node.children.push({
          type: 'paragraph',
          children: [{ type: 'text', value: image.alt.trim() }],
          data: { hName: 'figcaption', hProperties: { className: ['article-figcaption'] } },
        });
      }
      node.children?.forEach(walk);
    }
    walk(tree);
    frontmatter.articleImages = images.map(image => image.url ?? definitions.get(image.identifier)).filter(Boolean);
  };
}
