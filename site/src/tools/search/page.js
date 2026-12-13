import { search } from './service.js';
import { escapeHTML as esc } from '../../lib/html.js';
import { COLLECTIONS } from '../../lib/core.js';
import { normalize, positions } from './text.js';
import { $, lookup, examples, authorLabel, card, link } from './view.js';
import { remember, setupLookup } from './history.js';
const names = { all: '综合', lines: '诗句', people: '作者', titles: '作品', works: '收录作品' };
function displayOrder(result) {
  // A single character is also a Feihua prompt, even when there is a poem named 月.
  if (Array.from(result.word).length === 1) return ['lines', 'people', 'titles'];
  const exact = (s) => positions(s).chars.join('') === result.word;
  const author = !result.people.error && result.people.items.some((p) => exact(JSON.parse(p.key)[0]));
  const title = !result.titles.error && result.titles.items.some((p) => exact(p.title));
  if (author) return title ? ['people', 'titles', 'lines'] : ['people', 'lines', 'titles'];
  return title ? ['titles', 'lines', 'people'] : ['lines', 'people', 'titles'];
}
function options(list) {
  return (
    '<option value="">全部</option>' +
    list.map(([v, t]) => '<option value="' + esc(v) + '">' + esc(t) + '</option>').join('')
  );
}
function filters() {
  return `<div class="lookup-filters"><label>朝代<select id="era">${options([...new Set(COLLECTIONS.map((c) => c.era))].map((e) => [e, e]))}</select></label>
  <label>诗集<select id="collection">${options(COLLECTIONS.map((c) => [c.id, c.label]))}</select></label>
  <label>作者<select id="author"></select></label>
  <label><input type="checkbox" id="only"> 只看同句</label><button id="reset-search">重置筛选</button></div>`;
}
function groupView(kind, result, state, ui) {
  const { items, total, current, error } = result[kind];
  if (error)
    return (
      '<section><h2>' +
      names[kind] +
      '</h2><p role="alert">该类加载失败，请重试。</p><button data-retry>重试</button></section>'
    );
  const title = names[kind] + ' · ' + total + (kind === 'people' ? ' 位' : ' 篇');
  const rows = items
    .map((p) =>
      kind === 'people'
        ? `<a class="person-row" href="${link('author', { id: p.key })}">${esc(authorLabel(p.key))} <span>收录 ${p.count} 篇 →</span></a>`
        : card(p, result.word, kind, state.only, ui),
    )
    .join('');
  const pages = Math.ceil(total / 20);
  const nav =
    state.type === 'all'
      ? total > 3
        ? '<button data-type="' + kind + '">查看全部' + names[kind] + ' →</button>'
        : ''
      : pages > 1
        ? `<div class="pagination"><button data-n="${current - 1}" ${current <= 1 ? 'disabled' : ''}>← 上一页</button>第 ${current} / ${pages} 页<button data-n="${current + 1}" ${current >= pages ? 'disabled' : ''}>下一页 →</button></div>`
        : '';
  return `<section class="group" data-group="${kind}"><h2>${title}</h2>${rows || '<p class="credit">没有匹配的' + names[kind] + '，请试试其他字词或调整筛选。</p>'}${nav}</section>`;
}
export function initSearch(ui, authorPage = false) {
  const params = new URLSearchParams(location.search);
  const identity = authorPage ? params.get('id') : '';
  if (authorPage && !authorLabel(identity)) {
    $('#main').innerHTML = '<p class="wrap">作者链接已失效，请重新查找。</p>';
    return;
  }
  const title = authorPage ? authorLabel(identity) : '诗词检索';
  $('#main').innerHTML = `<div class="wrap library"><h1>${esc(title)}</h1>
  ${authorPage ? '<p id="identity">按署名和朝代归集，同名作品可能来自不同作者。</p>' : ''}
  ${lookup(authorPage ? '在这位作者的作品中搜索' : '输入诗句、诗人或作品名')}
  ${authorPage ? '<button id="all-works">查看全部作品</button>' : examples + '<div id="recent"></div><div class="type-tabs">' + ['all', 'lines', 'people', 'titles'].map((k) => '<button data-type="' + k + '">' + names[k] + '</button>').join('') + '</div>' + filters()}
  
  <div role="status" id="status"></div><div id="hits" tabindex="-1"></div></div>`;
  if (!authorPage) setupLookup();
  let type = 'all',
    page = 1,
    seq = 0;
  const read = () => {
    const url = new URL(location.href).searchParams;
    type = authorPage
      ? 'works'
      : ['lines', 'titles', 'people'].includes(url.get('type'))
        ? url.get('type')
        : 'all';
    page = Math.max(1, parseInt(url.get('page')) || 1);
    $('#query').value = url.get('q') || '';
    if (!authorPage) {
      $('#only').checked = url.get('only') === '1';
      for (const k of ['era', 'collection']) $('#' + k).value = url.get(k) || '';
      const key = url.get('author');
      $('#author').innerHTML = options(key ? [[key, authorLabel(key)]] : []);
      $('#author').value = key || '';
    }
  };
  async function show({ push = false, save = false, restore = false } = {}) {
    const ticket = ++seq,
      q = $('#query').value;
    const state = {
      q,
      type,
      page,
      only: !!$('#only')?.checked,
      author: identity || $('#author')?.value,
      era: $('#era')?.value,
      collection: $('#collection')?.value,
    };
    const out = $('#hits'),
      status = $('#status');
    out.replaceChildren();
    status.textContent = '';
    $('#lookup-error').textContent = '';
    document
      .querySelectorAll('.type-tabs button')
      .forEach((b) => b.setAttribute('aria-pressed', b.dataset.type === type));
    if (restore && !authorPage && !q) return;
    try {
      if (!authorPage || q) normalize(q);
    } catch (e) {
      $('#lookup-error').textContent = e.message;
      return;
    }
    if (push) {
      const url = new URL(location.pathname, location.origin);
      for (const [k, v] of Object.entries(state))
        if (v) url.searchParams.set(k === 'author' && authorPage ? 'id' : k, v === true ? 1 : v);
      history.pushState(null, '', url);
    }
    status.textContent = '正在查找…';
    try {
      const result = await search(state);
      if (ticket !== seq) return;
      if (!authorPage) {
        const select = $('#author');
        const choices = new Set(result.options);
        if (state.author) choices.add(state.author);
        select.innerHTML = options(Array.from(choices, (key) => [key, authorLabel(key)]));
        select.value = state.author;
      }
      const kinds = type === 'all' ? displayOrder(result) : [type];
      const single = Array.from(result.word).length === 1;
      status.innerHTML = single
        ? '<a class="text-link" href="' +
          link('feihua', { char: result.word }) +
          '">去飞花令按字位查「' +
          esc(result.word) +
          '」 →</a>'
        : '';
      ui.clear();
      out.innerHTML = kinds.map((k) => groupView(k, result, state, ui)).join('');
      if (save && !authorPage && !kinds.some((k) => result[k].error)) remember(q, result.word);
      ui.refresh();
      if (restore && history.state?.back) {
        const { index, y, opened = [] } = history.state.back;
        out.querySelectorAll('details').forEach((d, i) => (d.open = opened.includes(i)));
        out.querySelectorAll('a')[index]?.focus({ preventScroll: true });
        window.scrollTo({ top: y, behavior: 'instant' });
      } else if (push && page > 1) out.focus();
      else if (push && out.getBoundingClientRect().top < 0) out.scrollIntoView({ block: 'start' });
    } catch {
      if (ticket !== seq) return;
      status.innerHTML = '暂时没能加载结果，请检查网络。 <button data-retry>重试查询</button>';
    }
  }
  const submit = () => {
    page = 1;
    show({ push: true, save: true });
  };
  $('#lookup').onsubmit = (e) => {
    e.preventDefault();
    submit();
  };
  $('#query').oninput = () => {
    seq++;
    $('#status').textContent = '';
    $('#hits').replaceChildren();
    $('#lookup-error').textContent = '';
  };
  $('#main').onclick = (e) => {
    const a = e.target.closest('#hits a');
    if (a)
      history.replaceState(
        {
          ...history.state,
          back: {
            opened: [...$('#hits').querySelectorAll('details')].flatMap((d, i) => (d.open ? [i] : [])),
            index: [...$('#hits').querySelectorAll('a')].indexOf(a),
            y: scrollY,
          },
        },
        '',
      );
    const b = e.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-retry')) show();
    if (b.dataset.n) {
      page = Number(b.dataset.n);
      show({ push: true });
    }
    if (b.dataset.type) {
      type = b.dataset.type;
      page = 1;
      if ($('#query').value) show({ push: true });
      else
        document
          .querySelectorAll('.type-tabs button')
          .forEach((t) => t.setAttribute('aria-pressed', t === b));
    }
    if (b.id === 'all-works') {
      $('#query').value = '';
      submit();
    }
    if (b.id === 'reset-search') {
      for (const k of ['era', 'collection', 'author']) $('#' + k).value = '';
      $('#only').checked = false;
      page = 1;
      show({ push: true });
    }
  };
  $('.lookup-filters')?.addEventListener('change', () => {
    page = 1;
    show({ push: true });
  });
  window.onpopstate = () => {
    read();
    show({ restore: true });
  };
  read();
  let save = false;
  try {
    save = sessionStorage.getItem('search-submit') === $('#query').value;
    sessionStorage.removeItem('search-submit');
  } catch {}
  if (authorPage || $('#query').value) show({ restore: true, save });
  else $('.type-tabs button').setAttribute('aria-pressed', 'true');
}
