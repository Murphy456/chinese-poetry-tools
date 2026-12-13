import { escapeHTML as esc } from '../../lib/html.js';
import { COLLECTIONS } from '../../lib/core.js';
import { base } from '../../lib/data.js';
import { locate } from './text.js';
export const $ = (s) => document.querySelector(s);
export const link = (path, params) => esc(new URL(path + '/?' + new URLSearchParams(params), base).href);
export const collection = (id) => COLLECTIONS.find((c) => c.id === id)?.label || id;
export const authorKey = (p) => JSON.stringify([p.author, p.author === '佚名' ? p.collection : p.era]);
export function authorLabel(key) {
  try {
    const [name, era] = JSON.parse(key);
    return [collection(era), name].join(' · ');
  } catch {
    return '';
  }
}
export function highlight(text, hits) {
  const marked = new Set();
  for (const { start, end } of hits) for (let i = start; i < end; i++) marked.add(i);
  return Array.from(text, (c, i) =>
    marked.has(i)
      ? (!marked.has(i - 1) ? '<mark>' : '') + esc(c) + (!marked.has(i + 1) ? '</mark>' : '')
      : esc(c),
  ).join('');
}
function segment(chars, hit) {
  let start = hit.start,
    end = hit.end;
  while (start && chars[start - 1] !== '\n') start--;
  while (end < chars.length && chars[end] !== '\n') end++;
  const line = chars.slice(start, end).join('');
  const before = chars.slice(0, start).join('').trimEnd().split('\n').at(-1);
  const after = chars.slice(end).join('').trimStart().split('\n')[0];
  const center = highlight(line, [{ start: hit.start - start, end: hit.end - start }]);
  const cropStart = Math.max(0, hit.start - start - 20),
    cropEnd = Math.min(end - start, hit.end - start + 20);
  const preview =
    (cropStart ? '…' : '') +
    highlight(chars.slice(start + cropStart, start + cropEnd).join(''), [
      { start: hit.start - start - cropStart, end: hit.end - start - cropStart },
    ]) +
    (cropEnd < end - start ? '…' : '');
  const full =
    (before ? '<p>' + esc(before) + '</p>' : '') +
    '<strong>' +
    center +
    '</strong>' +
    (after ? '<p>' + esc(after) + '</p>' : '');
  const long =
    cropStart || cropEnd < end - start || [before, after].some((x) => x && Array.from(x).length > 36);
  const html =
    '<div class="excerpt">' +
    (long
      ? '<strong>' + preview + '</strong><details><summary>展开上下文</summary>' + full + '</details>'
      : full) +
    '</div>';
  // Save the matching clause so Feihua and Search use the same favorite identity.
  const delim = /[，。！？；：,.!?;:\n]/u;
  let left = hit.start,
    right = hit.end;
  while (left && !delim.test(chars[left - 1])) left--;
  while (right < chars.length && !delim.test(chars[right])) right++;
  return {
    html,
    line: chars
      .slice(left, right)
      .join('')
      .trim()
      .replace(/^[「『“”」』\s]+|[「『“”」』\s]+$/gu, ''),
  };
}
export function card(p, word, kind, only, ui) {
  const text = p.paragraphs.join('\n'),
    chars = Array.from(text);
  const hits = kind === 'titles' || !word ? [] : locate(text, word).filter((h) => !only || !h.cross);
  const main = hits.find((h) => !h.cross) || hits[0];
  const snippet = main
    ? segment(chars, main)
    : { line: p.paragraphs[0], html: '<p class="verse">' + esc(p.paragraphs[0]) + '</p>' };
  const go = (h) => link('poem', { id: p.uid, ...(h ? { q: word, at: h.start } : {}) });
  const label = (h) => (h.cross ? '跨句' : '同句');
  const title = highlight(p.title, word ? locate(p.title, word) : []);
  const more =
    hits.length > 1
      ? '<details><summary>查看全部 ' +
        hits.length +
        ' 处命中</summary>' +
        hits
          .map(
            (h, i) =>
              '<a href="' +
              go(h) +
              '">第 ' +
              (i + 1) +
              ' 处 · ' +
              label(h) +
              '</a>' +
              segment(chars, h).html +
              (h === main ? '' : ui.controls(p, segment(chars, h).line, 'line')),
          )
          .join('') +
        '</details>'
      : '';
  return `<article class="work-card"><div class="work-top"><h3><a href="${go(main)}">${title}</a></h3>
    ${main ? '<span class="pill">' + label(main) + '</span>' : ''}</div>
    <p class="credit"><a href="${link('author', { id: authorKey(p) })}">${esc(p.era)} · ${esc(p.author)}</a>　${esc(collection(p.collection))}</p>
    ${snippet.html}${more}
    <div class="work-foot"><a class="text-link" href="${go(main)}">阅读全文 →</a>${ui.controls(p, snippet.line, main ? 'line' : 'poem')}</div></article>`;
}
export function lookup(placeholder = '输入诗句、诗人或作品名') {
  return `<form id="lookup" action="${new URL('search/', base).href}"><label for="query">${placeholder.startsWith('在这位') ? '在这位作者的作品中搜索' : '查诗句、作者或作品'}</label>
    <div class="lookup-box"><input id="query" aria-describedby="lookup-error" name="q" type="search" autocomplete="off" placeholder="${placeholder}">
    <button class="button dark" type="submit">查诗 →</button></div>
    <div id="lookup-error" role="alert"></div></form>`;
}
export const examples =
  '<div class="suggestions">试试 ' +
  ['松间照', '李白', '山居秋暝', '月']
    .map((q) => '<button data-word="' + q + '">' + q + '</button>')
    .join('') +
  '</div>';
