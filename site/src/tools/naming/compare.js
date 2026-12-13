import { escapeHTML as esc } from '../../lib/html.js';
import { link } from '../search/view.js';
import { queryNames } from './query.js';

const storageKey = 'shijian:compare:v1';
const $ = (s) => document.querySelector(s);
// Only stable identity and the location of the source quotation are durable.
function reference(n) {
  const { paragraph, originalPositions, simplePositions } = n.sourceRef;
  let digest = 2166136261;
  for (const c of JSON.stringify([n.original, n.quote, paragraph, originalPositions, simplePositions]))
    digest = Math.imul(digest ^ c.codePointAt(0), 16777619);
  return { id: n.logicalId, candidateId: n.candidateId, uid: n.uid, source: digest.toString(36) };
}
function read() {
  try {
    const entries = JSON.parse(localStorage.getItem(storageKey));
    if (
      Array.isArray(entries) &&
      entries.length <= 4 &&
      entries.every((x) => x && [x.id, x.candidateId, x.uid, x.source].every((v) => typeof v === 'string')) &&
      new Set(entries.map((x) => x.id)).size === entries.length
    )
      return entries;
  } catch {}
  return [];
}
export function warnings(n) {
  return n.pronunciation.warnings.filter((s) => !s.startsWith('普通话词典建议；'));
}
// A single character can have several independently reviewed parents. Resolve
// the selected evidence, even if a different collection now wins deduplication.
function resolve({ id, candidateId, uid, source }, data, found, dictionary) {
  const parent = data.find(
    (n) =>
      n.uid === uid && (n.candidateId === candidateId || candidateId.startsWith(n.candidateId + ':single:')),
  );
  if (!parent) return null;
  const length = id.startsWith('single:') ? '1' : '2';
  const n = queryNames(
    [parent],
    { ...found.query, collection: '', length, elements: [], include: '', exclude: '' },
    dictionary,
  ).results.find((x) => x.logicalId === id && x.candidateId === candidateId);
  if (!n || reference(n).source !== source) return null;
  const matches = found.results.some((x) => x.candidateId === candidateId && x.uid === uid);
  return { ...n, inScope: matches };
}
function renderTable(list, preferences) {
  const dimensions = [
    [
      '读音与声调',
      (n) =>
        esc(n.pronunciation.text) +
        ' · ' +
        esc(n.pronunciation.tones) +
        (n.pronunciation.manual ? '（姓氏已纠音）' : ''),
    ],
    ['寓意', (n) => esc(n.note)],
    [
      '出处',
      (n) =>
        `${esc(n.quote)}<br><a href="${link('poem', { id: n.uid })}">${esc(n.author)}《${esc(n.title)}》↗</a>`,
    ],
    [
      '当前条件',
      (n) => (n.inScope ? '符合明确条件' : '已不符合当前条件或出处有变化') + ' · ' + esc(preferences(n)),
    ],
    [
      '读音提醒',
      (n) =>
        esc(
          [
            ...warnings(n),
            ...n.pronunciation.homophones.map((h) => h.association + ' ' + h.note),
            ...n.surnameReminder.repeated.map((c) => '姓与名重字「' + c + '」'),
            ...(n.surnameReminder.homophone === 'pending' ? ['谐音待确认'] : []),
          ].join(' ') || '按普通话词典建议，取用前请朗读确认。',
        ),
    ],
  ];
  const title = (i) => esc(list[i]?.fullName || '来源待核对 · ' + (i + 1));
  return (
    `<div class="compare-grid">${list.map((n, i) => `<button class="button light" data-drop="${i}">移除 ${title(i)} ×</button>`).join('')}</div>` +
    dimensions
      .map(
        ([label, format]) =>
          `<section><h2>${label}</h2><div class="compare-grid">${list.map((n, i) => `<article><h3>${title(i)}</h3><p>${n ? format(n) : '候选或原出处已变，请移除后重新核对。'}</p></article>`).join('')}</div></section>`,
      )
      .join('')
  );
}
export function comparison(data, dictionary, preferences) {
  let entries = read(),
    found,
    expanded = false,
    origin = null,
    notice = '',
    returnY = 0;
  const main = $('#main'),
    space = $('.naming-workspace');
  main.insertAdjacentHTML(
    'beforeend',
    `<div id="compare-bar"></div><section id="comparison" class="wrap" hidden></section>`,
  );
  const bar = $('#compare-bar'),
    table = $('#comparison');
  function render() {
    if (!found) return;
    if (entries.length < 2) expanded = false;
    table.hidden = !expanded;
    space.hidden = expanded;
    bar.hidden = expanded || !entries.length;
    $('.page-intro').hidden = expanded;
    const list = entries.map((entry) => resolve(entry, data, found, dictionary));
    document.querySelectorAll('[data-compare]').forEach((button) => {
      const selected = entries.some(({ id }) => id === button.dataset.compare);
      button.setAttribute('aria-pressed', selected);
      button.textContent = selected ? '✓ 已选 · 移除' : '＋ 加入对比';
    });
    bar.innerHTML = `<div class="wrap"><div class="chips">${list.map((n, i) => `<button class="text-action" data-drop="${i}">${esc(n?.fullName || '来源待核对')} ×</button>`).join('')}</div><button class="button dark" id="compare-now" ${list.length < 2 ? 'disabled' : ''}>${list.length < 2 ? '再选 1 个' : '对比 ' + list.length + ' 个'}</button></div><p role="status">${esc(notice)}</p>`;
    document.body.classList.toggle('chosen', !bar.hidden);
    if (!expanded) {
      table.replaceChildren();
      return;
    }
    table.style.setProperty('--count', list.length);
    table.innerHTML = `<button class="text-action" id="back-to-names">← 返回选名</button><h1>名字对比</h1><p>按本次提交的条件比较。重新打开时只保留名单和出处。释意及偏好由 AI 辅助编辑。</p>${renderTable(list, preferences)}<button class="button light" id="clear-compare">清空对比名单</button>`;
  }
  function commit() {
    notice = '';
    try {
      localStorage.setItem(storageKey, JSON.stringify(entries));
    } catch {
      notice = '无法写入本机，本次选择仅在此页有效。';
    }
    render();
  }
  function leave() {
    expanded = false;
    render();
    (origin?.isConnected ? origin : $('#name-summary')).focus({ preventScroll: true });
    scrollTo(0, returnY);
  }
  main.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || !found) return;
    if (b.dataset.compare) {
      const id = b.dataset.compare,
        n = found.results.find((n) => n.logicalId === id);
      if (!n) return;
      if (entries.some((row) => row.id === id)) entries = entries.filter((row) => row.id !== id);
      else if (entries.length >= 4) {
        notice = '最多对比 4 个名字，请先移除一个。';
        bar.querySelector('[role=status]').textContent = notice;
        return;
      } else entries.push(reference(n));
      commit();
      return;
    }
    if (b.id === 'compare-now') {
      returnY = scrollY;
      origin = $('#name-summary');
      expanded = true;
      render();
      scrollTo(0, 0);
      $('#back-to-names').focus();
    }
    if (b.id === 'back-to-names') leave();
    if (b.id === 'clear-compare' || b.dataset.drop !== undefined) {
      const wasOpen = expanded;
      if (b.id === 'clear-compare') entries = [];
      else entries.splice(Number(b.dataset.drop), 1);
      commit();
      if (wasOpen && !expanded) leave();
      else (wasOpen ? table : bar).querySelector('[data-drop]')?.focus({ preventScroll: true });
    }
  });
  window.addEventListener('storage', (e) => {
    if (!e.key || e.key === storageKey) {
      entries = read();
      render();
    }
  });
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) {
      entries = read();
      render();
    }
  });
  return {
    update(next) {
      found = next;
      render();
    },
    state() {
      return { expanded, returnY };
    },
    resume(saved) {
      expanded = !!saved?.expanded;
      returnY = saved?.returnY || 0;
      render();
    },
  };
}
