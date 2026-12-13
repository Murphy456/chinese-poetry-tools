import { base } from '../../lib/data.js';
import { sourceURL } from '../../lib/core.js';
import { escapeHTML as esc } from '../../lib/html.js';
import { simplifyChinese, withTimeout } from '../../lib/loading.js';
import { search, byUid } from './service.js';
import { han, locate, normalize } from './text.js';
import { $, link, authorKey, collection, highlight } from './view.js';

function picker(p, chars) {
  let first = -1;
  const box = $('#pick-result');
  $('#pick').onclick = () => {
    $('#picker').hidden = !$('#picker').hidden;
    $('#pick').setAttribute('aria-expanded', String(!$('#picker').hidden));
    if ($('#picker').hidden) return;
    $('#letters').innerHTML = chars
      .map((c, i) => (han.test(c) ? '<button data-i="' + i + '">' + esc(c) + '</button>' : esc(c)))
      .join('');
    first = -1;
    box.textContent = '';
  };
  $('#letters').onclick = (e) => {
    const i = Number(e.target.dataset.i);
    if (!Number.isInteger(i)) return;
    if (first === -2) {
      box.textContent = '最多选两个字。请重新选择。';
      first = -1;
      $('#letters')
        .querySelectorAll('button')
        .forEach((b) => b.removeAttribute('aria-pressed'));
      return;
    }
    if (first >= 0 && i !== first + 1) {
      first = -1;
      box.textContent = '请从头选择相邻的字，不能跨标点。';
      $('#letters')
        .querySelectorAll('button')
        .forEach((b) => b.removeAttribute('aria-pressed'));
      return;
    }
    if (first < 0)
      $('#letters')
        .querySelectorAll('button')
        .forEach((b) => b.removeAttribute('aria-pressed'));
    e.target.setAttribute('aria-pressed', 'true');
    const chosen = chars.slice(first < 0 ? i : first, i + 1).join('');
    first = first < 0 ? i : -2;
    const params = { include: chosen, from: p.uid };
    box.innerHTML = `<p>「${esc(chosen)}」仅作选字灵感。是否收录及其出处，请核对起名卡。</p>
    <a href="${link('search', { q: chosen, only: 1 })}">查更多出处</a>
    <a href="${link('naming', { ...params, length: Array.from(chosen).length })}">查同名候选</a>
    <a href="${link('naming', params)}">指定用字起名</a>
    ${Array.from(chosen).length === 1 ? `<a href="${link('feihua', { char: chosen })}">查令字诗句</a><a href="${link('feihua/play', { char: chosen })}">用「${esc(chosen)}」练习</a>` : ''}`;
  };
}
async function related(p, q) {
  const seen = new Set([p.uid]);
  const blocks = [];
  for (const [kind, params, title] of [
    ['works', { author: authorKey(p), q: '' }, '同一作者'],
    ['lines', { q }, '也写到了「' + q + '」'],
  ]) {
    if (kind === 'works' ? p.author === '佚名' : !q) continue;
    try {
      const group = (await search({ ...params, type: 'all', omit: p.id }))[kind];
      if (group.error) throw Error();
      const links = [];
      for (const other of group.items) {
        if (seen.has(other.uid)) continue;
        seen.add(other.uid);
        const text = other.paragraphs.join('\n'),
          match = kind === 'lines' ? locate(text, q)[0] : null;
        if (kind === 'lines' && !match) continue;
        const snippet = match
          ? ' · ' +
            Array.from(text)
              .slice(Math.max(0, match.start - 6), match.end + 6)
              .join('')
          : '';
        links.push(
          `<a class="person-row" href="${link('poem', { id: other.uid, ...(match ? { q, at: match.start } : {}) })}">${esc(other.author)}《${esc(other.title)}》${esc(snippet)}</a>`,
        );
      }
      if (links.length) blocks.push('<h2>' + esc(title) + '</h2>' + links.join(''));
    } catch {
      blocks.push('<p>暂时无法读取' + esc(title) + '的作品。</p>');
    }
    $('#related').innerHTML = blocks.join('');
  }
}
async function show(p, ui) {
  const url = new URL(location.href);
  const simple = p.paragraphs.join('\n'),
    chars = Array.from(simple);
  let q = '';
  try {
    q = normalize(url.searchParams.get('q') || '');
  } catch {}
  const hits = locate(simple, q);
  let current = Math.max(
    0,
    hits.findIndex((h) => h.start === Number(url.searchParams.get('at'))),
  );
  $('#main').innerHTML =
    `<article class="wrap library reader"><a class="credit" id="reader-back" href="${link('search', q ? { q } : {})}">← 返回查诗</a>
    <h1>${esc(p.title)}</h1>
    <p><a class="text-link" href="${link('author', { id: authorKey(p) })}">${esc(p.era)} · ${esc(p.author)}</a>　${esc(collection(p.collection))}</p>
    <div class="type-tabs reading-bar"><button data-reading="simple">简体</button><button data-reading="traditional">繁体</button><button data-reading="original">仓库原文</button>
    <button data-font="large">大字</button><button data-space="wide">宽行距</button><button id="default-reading">恢复默认</button></div>
    <p class="credit" id="edition"></p><div id="where"></div><div id="verse" class="${p.collection !== 'ci' && p.paragraphs.length <= 8 && p.paragraphs.every((x) => Array.from(x).length <= 18) ? 'short' : ''}" tabindex="-1"></div>
    <div class="work-foot">${ui.controls(p, simple, 'poem')}<button id="share">复制分享链接</button><button id="pick" aria-expanded="false">选字起名或练习</button></div>
    <div id="picker" hidden><p>在简体原句中依次选一至两个相邻汉字。</p><div id="letters"></div><div id="pick-result" role="status"></div></div>
    <details class="provenance"><summary>版本与来源</summary><p class="credit"><a href="${esc(sourceURL(p))}" target="_blank" rel="noopener">核对源文件 ↗</a>　${esc(p.path)} · 第 ${p.record + 1} 条 · ${esc(p.revision.slice(0, 8))}</p></details>
    <section id="related"></section></article>`;
  document.title = p.title + ' · ' + p.author + ' · 诗间';
  ui.refresh();
  picker(p, chars);
  if (document.referrer.startsWith(base.href) && history.length > 1) {
    $('#reader-back').textContent = '← 返回上一页';
    $('#reader-back').onclick = (e) => {
      if (!e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        history.back();
      }
    };
  }
  $('#share').onclick = () =>
    ui.copy(
      new URL(
        'poem/?' + new URLSearchParams({ id: p.uid, ...(hits.length ? { q, at: hits[current].start } : {}) }),
        base,
      ).href,
    );
  const key = 'shijian:reading:v1';
  let generation = 0,
    mode = 'simple',
    large = false,
    wide = false;
  try {
    const settings = JSON.parse(localStorage.getItem(key) || '{}');
    if (['simple', 'traditional', 'original'].includes(settings.mode)) mode = settings.mode;
    large = settings.large === true;
    wide = settings.wide === true;
  } catch {}
  function format(persist = true) {
    $('#verse').classList.toggle('large', large);
    $('#verse').classList.toggle('wide', wide);
    $('[data-font]').setAttribute('aria-pressed', large);
    $('[data-space]').setAttribute('aria-pressed', wide);
    $('#verse mark')?.scrollIntoView({ block: 'center' });
    if (persist)
      try {
        localStorage.setItem(key, JSON.stringify({ mode, large, wide }));
      } catch {
        ui.toast('阅读偏好仅在本页生效');
      }
  }
  $('[data-font]').onclick = () => {
    large = !large;
    format();
  };
  $('[data-space]').onclick = () => {
    wide = !wide;
    format();
  };
  $('#default-reading').onclick = async () => {
    large = wide = false;
    await paint('simple');
    format();
  };
  if (Number.isInteger(history.state?.hit) && hits[history.state.hit]) current = history.state.hit;
  const returning = history.state?.readerBack;
  $('#main').addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (a)
      history.replaceState(
        {
          ...history.state,
          readerBack: {
            href: a.href,
            y: scrollY,
            letters: [...document.querySelectorAll('#letters [aria-pressed=true]')].map((b) => +b.dataset.i),
          },
        },
        '',
      );
  });
  async function paint(next) {
    const request = ++generation;
    let text = simple;
    if (next === 'original') text = p.original.join('\n');
    if (next === 'traditional') {
      try {
        const { Converter } = await withTimeout(import('opencc-js/cn2t'));
        text = Converter({ from: 'cn', to: 't' })(simple);
      } catch {
        if (request !== generation) return;
        ui.toast('繁体转换暂不可用，请重试。');
        next = 'simple';
      }
    }
    if (request !== generation) return;
    mode = next;
    document
      .querySelectorAll('[data-reading]')
      .forEach((b) => b.setAttribute('aria-pressed', b.dataset.reading === mode));
    $('#edition').textContent =
      mode === 'original'
        ? '仓库原文 · ' + p.originalAuthor + '《' + p.originalTitle + '》'
        : '由仓库原文转换，字形请对照原文。';
    let target = hits[current];
    if (target && mode !== 'simple') {
      const source = Array.from(text);
      const a = source.slice(0, target.start).join(''),
        b = source.slice(target.start, target.end).join('');
      try {
        if (
          (await simplifyChinese(a)) !== chars.slice(0, target.start).join('') ||
          (await simplifyChinese(b)) !== chars.slice(target.start, target.end).join('')
        ) {
          const normalized = await simplifyChinese(text);
          const hit = locate(normalized, q)[current];
          target = undefined;
          if (hit) {
            async function offset(wanted) {
              let left = 0,
                right = source.length;
              while (left <= right) {
                const middle = (left + right) >> 1;
                const length = Array.from(await simplifyChinese(source.slice(0, middle).join(''))).length;
                if (length === wanted) return middle;
                if (length < wanted) left = middle + 1;
                else right = middle - 1;
              }
              return -1;
            }
            const start = await offset(hit.start),
              end = await offset(hit.end);
            if (start >= 0 && end > start) target = { start, end };
          }
        }
      } catch {
        target = undefined;
      }
    }
    if (request !== generation) return;
    $('#verse').innerHTML = highlight(text, target ? [target] : []);
    $('#where').innerHTML = hits.length
      ? `<button id="next-hit">第 ${current + 1} / ${hits.length} 处 · ${hits.length > 1 ? '下一处' : '定位'}</button>${target ? '' : '此版本无法精确定位，请看简体。'}`
      : '';
    if (hits.length)
      $('#next-hit').onclick = () => {
        current = (current + 1) % hits.length;
        history.replaceState(
          { ...history.state, hit: current },
          String(),
          link('poem', { id: p.uid, q, at: hits[current].start }).replaceAll('&amp;', '&'),
        );
        paint(mode);
      };
    $('#verse mark')?.scrollIntoView({ block: 'center', behavior: 'instant' });
  }
  document.querySelectorAll('[data-reading]').forEach(
    (b) =>
      (b.onclick = async () => {
        await paint(b.dataset.reading);
        format();
      }),
  );
  format(false);
  await paint(mode);
  function restore() {
    const a = [...document.querySelectorAll('#main a')].find((el) => el.href === returning.href);
    if (!a) return false;
    a.focus({ preventScroll: true });
    scrollTo(0, returning.y);
    history.replaceState({ ...history.state, readerBack: null }, '');
    return true;
  }
  if (returning?.letters.length) {
    $('#pick').click();
    returning.letters.forEach((i) => $('#letters [data-i="' + i + '"]')?.click());
  }
  const waitForRelated = returning && !restore();
  setTimeout(async () => {
    await related(p, q);
    if (waitForRelated) restore();
  }, 150);
}
export async function initReader(ui) {
  $('#main').innerHTML = '<p class="loading">正在翻开原作…</p>';
  try {
    const p = await withTimeout(byUid(new URL(location.href).searchParams.get('id') || ''));
    await show(p, ui);
  } catch {
    $('#main').innerHTML =
      `<div class="library wrap">暂时无法打开这首作品。若链接已失效，请重新查找。 <button data-reload>重试</button> <a href="${link('search', {})}">去查诗</a></div>`;
    $('[data-reload]').onclick = () => initReader(ui);
  }
}
