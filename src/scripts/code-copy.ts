const labels = {
  en: ['Copy code', 'Copied', 'Copy failed'],
  'zh-Hans': ['复制代码', '已复制', '复制失败'],
  'zh-Hant': ['複製程式碼', '已複製', '複製失敗'],
};

const root = document.documentElement;
const codes = document.querySelectorAll<HTMLElement>('.article-prose pre > code, .about-prose pre > code');
const buttons = [...codes].map(code => {
  const pre = code.parentElement!;
  const wrapper = document.createElement('div');
  wrapper.className = 'code-block-shell';
  pre.before(wrapper);
  pre.classList.add('code-copy-ready');
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'code-copy-button';
  wrapper.append(pre, button);
  let state = 0;
  let timer = 0;
  function render() {
    const locale = labels[root.dataset.lang as keyof typeof labels] || labels.en;
    button.textContent = locale[state];
    button.dataset.copyState = ['idle', 'success', 'error'][state];
  }
  button.addEventListener('click', async () => {
    clearTimeout(timer);
    try {
      await navigator.clipboard.writeText(code.textContent || '');
      state = 1;
    } catch {
      state = 2;
    }
    render();
    timer = window.setTimeout(() => { state = 0; render(); }, 1800);
  });
  render();
  return render;
});
if (buttons.length) {
  new MutationObserver(() => buttons.forEach(render => render()))
    .observe(root, { attributeFilter: ['data-lang'] });
}
