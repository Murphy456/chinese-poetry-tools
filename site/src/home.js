import { sprig, landscape } from './lib/art.js';
import { base, manifest, dailyWork } from './lib/data.js';
import { edition } from './lib/calendar.js';
import { tools } from './data/tools.js';
import { escapeHTML as esc } from './lib/html.js';
import { lookup, examples, authorKey, link, collection } from './tools/search/view.js';
const href = (path) => new URL(path, base).href;
export function home() {
  const cards = tools
    .filter((t) => t.id !== 'search')
    .map((t) => {
      const kind = t.art || 'leaf';
      return `<a class="tool tool-card ${kind}" href="${href(t.path || t.id + '/')}"><strong>${t.title}<svg class="icon" aria-hidden="true"><use href="#i-arrow"></use></svg></strong><small>${t.brief || t.description}</small>${sprig(kind)}</a>`;
    })
    .join('');
  return `<main id="main"><section class="heroA"><canvas class="ink" aria-hidden="true"></canvas>
 <div class="wrap"><div class="vtext" aria-hidden="true"><span>明月松间照</span><span>清泉石上流</span><span class="seal">诗<br>间</span></div>
 <div class="heroCopy"><h1>记得半句，<br>也能找到<span>整首诗。</span></h1>${lookup()}${examples}<div id="recent"></div></div></div></section>
 <div class="wrap homeBelow"><div class="tools">${cards}</div><div id="daily"></div>
 <section class="colophon"><div id="home-stats" class="data-stats"></div><span>简体由原文转换，可对照原作。</span><a href="${href('about/')}">数据来源与 MIT 许可 →</a></section></div></main>`;
}
export function mountHome(ui) {
  const draw = () => landscape(document.querySelector('.heroA canvas'));
  document.addEventListener('appearance', draw);
  requestAnimationFrame(draw);
  const box = document.querySelector('#daily');
  let current = '';
  async function today() {
    try {
      const m = await manifest();
      if (!Number.isInteger(m.daily) || m.daily < 1) return;
      const { date, index } = edition(Date.now(), m.daily);
      if (current === date) return;
      current = date;
      const p = await dailyWork(index, m.revision);
      if (current !== date) return;
      if (!p?.uid || p.revision !== m.revision || !p.quote || !p.paragraphs.some((s) => s.includes(p.quote)))
        throw Error();
      box.innerHTML = `<section class="today"><div><h2><b class="dash"></b>今日一诗</h2><time datetime="${date}">${date.slice(5).replace('-', ' / ')}</time></div>
    <div class="line"><span>${esc(p.quote)}</span><small><a href="${link('author', { id: authorKey(p) })}">${esc(p.era)} · ${esc(p.author)}</a>《${esc(p.title)}》 · ${esc(collection(p.collection))}</small></div>
    <div class="actions">${ui.controls(p, '', 'poem')}<a class="text-link" href="${link('poem', { id: p.uid })}">读全诗 →</a></div></section>`;
      ui.refresh();
    } catch {
      box.replaceChildren();
      current = '';
    }
  }
  today();
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) today();
  });
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) today();
  });
  setInterval(() => {
    if (!document.hidden) today();
  }, 60000);
}
