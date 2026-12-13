import { base } from './data.js';
import { lookup } from '../tools/search/view.js';
const href = (path) => new URL(path, base).href;
const svg = {
  search: '<circle cx="10.5" cy="10.5" r="7.2"/><path d="m16 16 5.5 5.5"/>',
  home: '<path d="m3 10 9-7 9 7v11H3Zm6 11v-8h6v8"/>',
  flower:
    '<path d="M11 7C4-1 22 0 14 8 23 1 25 16 16 13 25 18 10 26 12 16 10 26-1 16 8 13-3 16 2 1 11 7Z"/><circle cx="12" cy="11.5" r="2"/>',
  name: '<path d="M3 20l3-6L17 3q1-1 2 0l2 2q1 1 0 2L10 18l-7 2Zm3-6 4 4m5-13 5 5m-7 11h9"/>',
  save: '<path d="M5 4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17l-7-5-7 5Z"/>',
  on: '<path fill="currentColor" d="M5 4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17l-7-5-7 5Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.6 1.6m12.8 12.8L20 20M4 20l1.6-1.6M18.4 5.6 20 4"/>',
  moon: '<path d="M20.9 14A9.1 9.1 0 0 1 10 3.1 9.1 9.1 0 1 0 20.9 14Z"/>',
  system: '<rect x="2" y="4" width="20" height="14" rx="2"/><path d="M8 21h8m-4-3v3"/>',
  arrow: '<path d="M3 12h18m-7-7 7 7-7 7"/>',
  right: '<path d="m9 5 7 7-7 7"/>',
  left: '<path d="m15 5-7 7 7 7"/>',
  down: '<path d="m5 9 7 7 7-7"/>',
};
const i = (k, z = 18) =>
  `<svg width="${z}" height="${z}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${svg[k] || ''}</svg>`;
const badge = `<svg class="sigil" viewBox="0 0 40 40" aria-hidden="true"><path fill="currentColor" d="M6 1Q19 0 35 2L39 5 38 35 35 38 4 39 1 36 2 6Z"/><g fill="none" stroke="white" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M8 9h23v20M8 14v17M12 24l7-10 4 6 2-3 3 6M11 28h15M8 9v1"/><circle cx="26" cy="13" r="1" fill="white"/></g></svg>`;

const destinations = [
  ['home', '首页', 'home', ''],
  ['search', '查诗', 'search', 'search/'],
  ['naming', '起名', 'name', 'naming/'],
  ['game', '飞花令', 'flower', 'feihua/play/'],
  ['favorites', '收藏', 'save', 'favorites/'],
];
export function navigation(page, count) {
  const here = { feihua: 'game', author: 'search', poem: 'search' }[page] || page;
  return `<header class="mast"><div class="wrap mast-inner">
 <a class="wordmark" href="${href('')}">${badge}诗间</a>
 <nav aria-label="主导航">${destinations.map(([key, title, glyph, path]) => `<a href="${href(path)}" ${key === here ? 'aria-current="page"' : ''} ${key === 'favorites' ? 'id="open-favorites"' : ''}>${i(glyph, 21)}<span>${key === 'naming' ? '<span class="desktop">诗词</span>' : ''}${title}${key === 'favorites' ? `<span class="favorite-count">${count}</span>` : ''}</span></a>`).join('')}</nav>
 <button id="appearance" aria-haspopup="dialog" class="icon-button" aria-label="外观">${i('system')}</button></div></header>`;
}
export function footer() {
  return `<footer class="wrap site-foot"><span>诗间　·　古典诗词工具集</span><a href="${href('about/')}">数据与来处</a><a href="${href('style-guide/')}">界面规范</a><a href="https://github.com/Murphy456/chinese-poetry-tools">GitHub ↗</a></footer>`;
}
const themes = { auto: ['跟随系统', 'system'], light: ['浅色', 'sun'], dark: ['深色', 'moon'] };
export function themePicker(open, toast) {
  const key = 'shijian:theme:v1',
    media = matchMedia('(prefers-color-scheme: dark)');
  let mode = 'auto';
  const picker = document.querySelector('#appearance');
  function apply() {
    const dark = mode === 'dark' || (mode === 'auto' && media.matches);
    document.documentElement.dataset.t = dark ? 'dark' : 'light';
    document.querySelector('meta[name="theme-color"]').content = dark ? '#101f1b' : '#faf8f1';
    picker.innerHTML = i(dark ? 'moon' : 'sun', 22);
    picker.ariaLabel = '外观 · ' + themes[mode][0];
    document.dispatchEvent(new Event('appearance'));
  }
  function read() {
    try {
      const saved = localStorage.getItem(key);
      mode = Object.hasOwn(themes, saved) ? saved : 'auto';
    } catch {}
    apply();
  }
  read();
  window.addEventListener('storage', (e) => {
    if (e.key === key || e.key === null) read();
  });
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) read();
  });
  media.addEventListener('change', apply);
  picker.onclick = () => {
    picker.focus({ preventScroll: true });
    open(
      `<h2>外观</h2><div class="theme-options">${Object.entries(themes)
        .map(
          ([k, [title, glyph]]) =>
            `<button class="button ${mode === k ? 'dark' : 'light'}" data-theme="${k}" aria-pressed="${mode === k}">${i(glyph)}${title}${mode === k ? ' ✓' : ''}</button>`,
        )
        .join('')}</div>`,
    );
    document.querySelectorAll('[data-theme]').forEach(
      (b) =>
        (b.onclick = () => {
          mode = b.dataset.theme;
          apply();
          b.closest('dialog').close();
          try {
            localStorage.setItem(key, mode);
          } catch {
            toast('外观仅在本页生效');
          }
        }),
    );
  };
}
export function guide() {
  return `<main id="main" class="wrap library"><h1>界面规范</h1><p>切换右上角的外观，检查日间与夜间的阅读效果。试试用 Tab 键移动焦点。</p>
 <div class="samples"><section><h2>搜索与筛选</h2>${lookup()}
 <div class="type-tabs"><button id="sample-kind" aria-pressed="true">同句 ✓</button><button disabled>作者 · 暂不可选</button></div>
 <button id="try-dialog" class="button light">试开弹窗</button></section>
 <section><h2>诗文与姓名</h2><article class="work-card"><p class="sample-line">明月松间照，<mark>清泉</mark>石上流。</p><p>唐 · 王维《山居秋暝》</p></article>
 <article class="name-card"><h3>清泉</h3><p>qīng quán　·　一声、二声</p><p>山间流过的清澈泉水。</p></article></section>
 <section><h2>状态与反馈</h2><p class="loading">正在查找诗句…</p><p class="empty-state">未找到作品，请换一个词。</p><p class="form-error">数据暂时无法读取。</p><button class="button dark" id="retry-sample">重试示例</button><p role="status" id="sample-status">✓ 已加载示例</p></section>
 <section><h2>文字与交互</h2><p>正文 · 15 像素　<small>说明 · 13 像素</small></p><p class="sample-line">𠮷、龜、鹤，诗间。</p><div class="theme-options"><button class="button dark">主要操作</button><button class="button light">次要操作</button><button class="button light" disabled>禁用</button></div><p>指针悬停或键盘聚焦时，检查按钮边界。</p></section></div></main>`;
}
