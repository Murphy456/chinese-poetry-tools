import {comparison,warnings} from './compare.js';
import './compare.css';
import { simplifyChinese } from '../../lib/loading.js';
import { COLLECTIONS, sourceURL } from '../../lib/core.js';
import { escapeHTML as esc } from '../../lib/html.js';
import { queryNames, previewNamingChanges } from './query.js';
import { GENDERS, STYLES, MEANINGS, ELEMENTS } from './catalog.js';

const $ = selector => document.querySelector(selector);
const choices = (items, empty = '不限') => `<option value="">${empty}</option>${Object.entries(items).map(([value, label]) => `<option value="${value}">${label}</option>`).join('')}`;

export function namingView({ intro, icon }) {
  return `<main id="main">${intro('A NAME WITH A STORY', '诗词起名', '选 2 至 4 个名字，对比读音、寓意和原句。', '')}
  <div class="wrap workspace naming-workspace"><aside class="filter-panel">
    <div class="panel-heading">${icon('leaf')} 找一份合心意的诗意</div>
    <form id="naming-form">
      <label>姓氏 <span class="optional">可留空</span><input name="surname" placeholder="例如：陈" autocomplete="off" aria-describedby="surname-help"></label>
      <p id="surname-help" class="field-help">复姓完整填写；笔名、网名可不填。</p>
      <label>性别倾向<select name="gender">${Object.entries(GENDERS).map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>
      <fieldset><legend>名字字数</legend><div class="segmented"><label><input type="radio" name="length" value="2" checked><span>两个字</span></label><label><input type="radio" name="length" value="1"><span>一个字</span></label></div></fieldset>

        <label>喜欢的风格<select name="style">${choices(STYLES, '都看看')}</select></label>
        <label>期待的寓意<select name="meaning">${choices(MEANINGS, '都看看')}</select></label>
        <p class="field-help">性别、风格和寓意用于优先排序，不会挡住其他符合要求的名字。</p>
      <details id="naming-advanced"><summary>高级选项 <span>来源、指定字、五行</span></summary><div class="advanced-fields">
        <label>名字的来处<select name="collection"><option value="">全部诗集</option>${COLLECTIONS.map(c => `<option value="${c.id}">${c.label}</option>`).join('')}</select></label>
        <label>指定字 / 辈分字<input name="include" placeholder="例如：清" autocomplete="off"></label>
        <label>指定字位置<select name="includePosition"><option value="">任意位置</option><option value="1">从第一个字开始</option><option value="2">第二个字</option></select></label>
        <label>名字中避开<input name="exclude" placeholder="例如：雨" autocomplete="off"></label>
        <fieldset class="elements-field"><legend>手动选五行 <span class="optional">可不选</span></legend><div class="element-options">${Object.entries(ELEMENTS).map(([v, label]) => `<label><input type="checkbox" name="elements" value="${v}"><span>${label}</span></label>`).join('')}</div></fieldset>
        <label>五行匹配方式<select name="elementMode"><option value="any">名字至少命中所选任一种</option><option value="all">名字覆盖全部所选元素</option></select></label>
        <p class="field-help">仅计算名字，不含姓氏。按部首和字义作编辑分类；争议、未知不计作命中。这里只表达传统文化偏好。</p>
        <fieldset class="surname-options"><legend>结合姓氏看看</legend><label><input type="checkbox" name="avoidRepeated" checked> 优先减少姓与名重字</label><label><input type="checkbox" name="avoidHomophones" checked> 优先避开已识别谐音提醒</label><p class="field-help">只调整同等偏好的先后，不排除名字。声调只作提示；姓氏留空时这两项不参与。</p></fieldset><label>姓氏读音纠正<input name="surnamePinyin" placeholder="例如：shàn / shan4" autocomplete="off" aria-describedby="surname-pinyin-help"></label>
        <p id="surname-pinyin-help" class="field-help">复姓按字用空格分开，例如 ōu yáng。空着采用词典建议；可按家族读法纠正。</p>
      </div></details>
      <button class="button dark full" type="submit">寻找名字 ${icon('arrow')}</button><p class="form-error" id="naming-error" role="alert"></p><button class="reset" type="reset">重置条件</button>
    </form><div class="panel-note">${icon('book')}<p>出处由原始记录核验，释意与偏好标签为编辑判断。名字是否合适，还请结合姓氏念一念。</p></div>
  </aside><section class="results-area" aria-label="名字候选"><div class="results-heading"><div><h2>候选名字</h2><p id="name-summary" tabindex="-1" role="status">正在翻开诗集…</p></div><button class="text-action" id="edit-names">修改条件 ↑</button></div><p id="name-conditions" class="conditions" aria-live="polite"></p><p class="field-help">普通话词典建议读音，声调按字典标注。姓名及古诗可能有特读，请实际朗读确认。释意与标签由 AI 辅助编辑。</p><div id="naming-output"><section aria-label="推荐"><h3 class="pool-heading">推荐</h3><p id="recommended-summary" class="pool-summary" role="status"></p><div id="naming-results" class="name-grid"></div><div id="naming-pagination" class="pagination"></div></section><details id="naming-inspiration" class="inspiration-section" hidden><summary>其他灵感 <span id="inspiration-count"></span></summary><p class="field-help">这些名字仍满足全部明确条件，部分偏好尚未匹配，请查看卡片上的说明。</p><p id="inspiration-summary" class="pool-summary" role="status"></p><div id="inspiration-results" class="name-grid"></div><div id="inspiration-pagination" class="pagination"></div></details></div><p class="results-note" id="name-scope"></p></section></div></main>`;
}

function conditionSummary(q) {
  return [q.surname ? `姓氏 ${q.surname}` : '姓氏留空', `${q.length}字名`, q.gender && `偏好 ${GENDERS[q.gender]}`, q.style && `风格 ${STYLES[q.style]}`, q.meaning && `寓意 ${MEANINGS[q.meaning]}`, q.collection && COLLECTIONS.find(c => c.id === q.collection)?.label, q.include && `指定 ${q.include}${q.includePosition ? `（第${q.includePosition}字起）` : ''}`, q.exclude && `避开 ${q.exclude}`, q.elements?.length && `五行 ${q.elements.map(e => ELEMENTS[e]).join('、')}（${q.elementMode === 'all' ? '全部覆盖' : '任一命中'}）`].filter(Boolean).join(' · ');
}

function pronunciationView(n) {
  const p = n.pronunciation;
  const alternatives = p.characters.filter(c => c.alternatives.length > 1);
  return `<p class="name-pinyin">${esc(p.text)}</p><p class="field-help">字典声调 ${esc(p.tones)}${p.manual ? ' · 姓氏读音已手动纠正' : ''}</p>
    ${warnings(n).map(w=>`<p class="name-warning">读音提醒 · ${esc(w)}</p>`).join('')}
    ${p.homophones.map(h => `<p class="name-warning">近音联想「${esc(h.association)}」：${esc(h.note)}</p>`).join('')}
    <details class="pronunciation-detail"><summary>读音依据与多音字</summary><p>${esc(p.source)}</p>${alternatives.map(c => `<p>「${esc(c.char)}」采用 ${esc(c.selected || '待确认')}；备选 ${c.alternatives.map(esc).join(' / ')}</p>`).join('')}<p class="field-help">选读依据 · ${p.poemSyllables ? `本句选读 ${p.poemSyllables.map(esc).join(' ')}。` : '诗中选读请结合以上语境提醒。'}字典声调中的5表示轻声，不等于实际连读。谐音只检查少量常见普通话词，未提示不等于没有其他联想。</p></details>`;
}

function quoteView(n) {
  const positions = new Set(n.sourceRef.simplePositions);
  return Array.from(n.quote).map((c, i) => positions.has(i) ? `<mark>${esc(c)}</mark>` : esc(c)).join('');
}

function elementView(n, active) {
  return `${active ? `<div class="element-summary">${n.characterInfo.map(c => `<span>${esc(c.char)} · ${c.element.status === 'reviewed' ? ELEMENTS[c.element.value] : c.element.status === 'disputed' ? '有争议' : '未知'}</span>`).join('')}</div>` : ''}<details class="element-detail"><summary>看看汉字五行的分类依据</summary>${n.characterInfo.map(c => `<p><strong>${esc(c.char)}</strong>：${esc(c.element.reason)}${c.radical ? `（部首 ${esc(c.radical)}）` : ''}</p>`).join('')}<p class="field-help">本项目按部首和字义作编辑分类，不是统一权威归属；争议与未知不计作命中。</p></details>`;
}

const preferenceStatus = { matched: '匹配', compatible: '中性兼容参考', unmatched: '未匹配', unknown: '标签待确认' };
function preferenceText(n) {
  return n.preferences.length ? n.preferences.map(p => `${p.label}：${preferenceStatus[p.status]}`).join('；') : '未设置性别、风格或寓意偏好。';
}

function cardView(n, query, { registerResult, actions }) {
  const context = `${n.author}《${n.title}》`, note = n.note;
  const repeat = n.surnameReminder.repeated.length ? `姓与名重字：${n.surnameReminder.repeated.join('、')}（${query.avoidRepeated ? '已参与同档排序' : '当前只提示'}）` : '';
  const pending = n.surnameReminder.homophone === 'pending' ? '读音待确认，暂不能完成有限谐音检查。' : '';
  const editorial = `${n.review.kind === 'human-editorial' ? '人工编辑复核' : 'AI辅助编辑'}，出处及字位经构建核验。${n.review.kind === 'human-editorial' ? '' : '尚无实际人工审定。'}`;
  const text = `${n.fullName}\n${n.pronunciation.text}（字典声调 ${n.pronunciation.tones}${n.pronunciation.manual ? '；姓氏手动纠音' : ''}）\n${n.pronunciation.warnings.join(' ')}\n${n.pronunciation.homophones.map(h => '近音联想：' + h.association).join(' ')}\n${repeat} ${pending}\n「${n.quote}」\n${context}\n取字：${n.name}（${n.single ? '单字取用' : n.extraction}）\n审核说明：${editorial}\n编辑释意：${note}\n语境提醒：${n.contextNote}\n明确条件：全部满足\n偏好：${preferenceText(n)}\n五行编辑分类：${n.characterInfo.map(c => c.char + '：' + (c.element.status === 'reviewed' ? ELEMENTS[c.element.value] : c.element.status === 'disputed' ? '有争议' : '未知')).join('、')}`;
  const key = registerResult(n, text);
  return `<article class="name-card" data-candidate="${esc(n.logicalId)}"><div class="name-card-top"><button class="text-action" data-compare="${esc(n.logicalId)}">＋ 加入对比</button><span class="collection-label">${COLLECTIONS.find(c => c.id === n.collection).label}</span></div><h3>${query.surname ? `<span class="surname">${esc(query.surname)}</span>` : ''}${esc(n.name)}</h3>${pronunciationView(n)}<p class="match-note">明确条件已满足 · ${esc(preferenceText(n))}</p>${repeat ? `<p class="surname-note">${esc(repeat)}</p>` : ''}${pending ? `<p class="surname-note">${esc(pending)}</p>` : ''}<p class="name-quote">${quoteView(n)}</p><p class="poem-credit">${esc(context)}</p><p class="name-note"><span>编辑释意</span>${esc(note)}</p><details class="evidence"><summary>取字、上下文与编辑依据</summary><p class="extraction">取字：${Array.from(n.name).map(esc).join(' · ')} <span>${n.single ? '单字取用' : n.extraction}</span></p>${elementView(n, query.elements.length)}<details class="label-detail"><summary>偏好标签的编辑依据</summary>${Object.entries(n.labelEvidence || {}).map(([field, entry]) => `<p>${{ genders: '性别倾向', styles: '风格', meanings: '寓意' }[field]}：${esc(entry.reason)}</p>`).join('')}<p class="field-help">${esc(editorial)}偏好属于编辑判断。</p></details><details class="name-detail"><summary>看看取字与上下文</summary><p>${esc(n.contextNote)}</p><p class="field-help">原文：${esc(n.original)}</p><a href="${esc(sourceURL(n))}" target="_blank" rel="noopener">核对源文件</a></details></details><a class="text-link more-source" href="../search/?only=1&amp;q=${encodeURIComponent(n.name)}">查「${esc(n.name)}」的其他出处 →</a>${actions(key, n.poemId)}</article>`;
}

const poolElements = {
  recommended: { label: '推荐', cards: '#naming-results', nav: '#naming-pagination', summary: '#recommended-summary' },
  inspiration: { label: '其他灵感', cards: '#inspiration-results', nav: '#inspiration-pagination', summary: '#inspiration-summary' },
};
const newSeed = () => crypto.getRandomValues(new Uint32Array(2)).join('-');

export async function mountNaming({ loadNames, loadDictionary = async () => ({}), actions, registerResult, resetResults, onResultsRendered }) {
  const form = $('#naming-form'), other = $('#naming-inspiration');
  let compare,data, dictionary, round, ticket = 0, dirty = false, failedProposal;
  const seenFor = () => Object.fromEntries(Object.entries(round.pools).map(([key, pool]) => [key, [...pool.seen]]));
  const resultSummary = () => `符合明确条件 ${round.found.results.length} 个 · 推荐 ${round.found.groups.recommended.length} 个 · 其他灵感 ${round.found.groups.inspiration.length} 个`;
  function showNext(key) {
    const pool = round.pools[key];
    if (pool.index + 1 < pool.history.length) { pool.index++; return; }
    const found = queryNames(data, round.query, dictionary, { seed: round.seed, seen: seenFor() });
    const batch = found.batches[key];
    if (!batch.length) return;
    pool.history.push(batch); pool.index++;
    batch.forEach(n => pool.seen.add(n.logicalId));
  }
  function start(found, seed) {
    round = { key: found.queryKey, seed, query: found.query, found, pools: Object.fromEntries(Object.keys(poolElements).map(key => [key, { seen: new Set(), history: [], index: -1 }])) };
    other.open = !found.groups.recommended.length && Boolean(found.groups.inspiration.length);
    showNext('recommended');
    if (other.open) showNext('inspiration');
  }
  function controls(key, total) {
    const pool = round.pools[key], label = poolElements[key].label;
    const remaining = total - pool.seen.size, nextSaved = pool.index + 1 < pool.history.length;
    if (!total) return '';
    return `<button type="button" class="button light small-button" data-pool="${key}" data-batch="prev" aria-label="${label}上一批" ${pool.index <= 0 ? 'disabled' : ''}>← 上一批</button><span>第 ${pool.index + 1} 批</span><button type="button" class="button light small-button" data-pool="${key}" data-batch="next" aria-label="${label}${nextSaved ? '下一批' : '换一批'}" ${!remaining && !nextSaved ? 'disabled' : ''}>${nextSaved ? '下一批' : '换一批'} →</button>${!remaining ? `<p class="batch-exhausted">已看完${label}的 ${total} 个候选。<button type="button" class="reset" data-pool="${key}" data-batch="restart">重新浏览</button></p>` : ''}`;
  }
  function render() {
    if (!round) return;
    const { found, query } = round;
    resetResults();
    $('#name-summary').textContent = resultSummary();
    $('#name-conditions').textContent = conditionSummary(query) + (query.surname ? ` · 姓名重字优先${query.avoidRepeated ? '开启' : '关闭'} · 有限谐音优先${query.avoidHomophones ? '开启' : '关闭'}` : ' · 姓氏留空，姓名关联排序不参与');
    other.hidden = !found.groups.inspiration.length;
    $('#inspiration-count').textContent = `（${found.groups.inspiration.length} 个）`;
    for (const [key, elements] of Object.entries(poolElements)) {
      const pool = round.pools[key], batch = pool.history[pool.index] || [], total = found.groups[key].length;
      $(elements.summary).textContent = total ? `${elements.label}共 ${total} 个 · 第 ${pool.index + 1} 批 · 本批 ${batch.length} 个 · 剩余未看 ${total - pool.seen.size} 个` : '';
      $(elements.cards).innerHTML = batch.map(n => cardView(n, query, { registerResult, actions })).join('');
      $(elements.nav).innerHTML = controls(key, total);
    }
    if (!found.results.length) {
      $('#naming-results').innerHTML = '<div class="empty-state"><h3>暂时没有这样的组合</h3><p>当前目录没有同时符合这些条件的名字。生效条件已列在上方。</p></div>';
    } else if (!found.groups.recommended.length) {
      $('#naming-results').innerHTML = '<div class="empty-state"><h3>暂无全部偏好匹配</h3><p>符合明确条件的名字仍在下方“其他灵感”，每个名字都标明未匹配项。</p></div>';
    }
    if (!found.groups.recommended.length) {
      const suggestions = previewNamingChanges(data, query, dictionary);
      round.suggestions = suggestions;
      $('#naming-results').insertAdjacentHTML('beforeend', `<div class="empty-state" id="naming-advice"><p role="status" id="advice-status">${dirty ? '条件已修改，请先重新查询。' : suggestions.length ? '试着只调整一项，看看能多选几个。' : '只调整一项暂时找不到完全匹配的名字。'}</p><div class="relax-actions">${suggestions.map((s, i) => `<button type="button" class="button light small-button" data-suggestion="${i}" ${dirty ? 'disabled' : ''}>${esc(s.label)}，可推荐 ${s.total} 个，增加 ${s.increase} 个</button>`).join('')}<button type="button" class="reset" data-edit-conditions>返回筛选</button></div></div>`);
    }
    const entries = query.length === '1' ? [...new Map(data.flatMap(n => n.singles).map(n => [n.name, n])).values()] : data;
    const unknown = Object.fromEntries(['genders', 'styles', 'meanings'].map(k => [k, entries.filter(n => n.labelEvidence?.[k]?.status !== 'reviewed').length]));
    const chars = [...new Set(data.flatMap(n => Array.from(n.name)))], classified = chars.filter(c => dictionary.characters[c].element.status === 'reviewed').length, disputed = chars.filter(c => dictionary.characters[c].element.status === 'disputed').length;
    $('#name-scope').textContent = `当前目录 ${data.length} 组双字、${new Set(data.flatMap(n => n.singles.map(s => s.name))).size} 个单字。${query.length}字候选标签待确认：性别倾向 ${unknown.genders}、风格 ${unknown.styles}、寓意 ${unknown.meanings}。用字 ${chars.length} 个：五行已分类 ${classified}，争议 ${disputed}，未知 ${chars.length - classified - disputed}。未设置偏好时只按明确条件推荐。释意与标签为AI辅助编辑，尚非实际人工审定。`;
    onResultsRendered();compare?.update(found);
  }
  async function search({ force = false, proposal } = {}) {
    const request = ++ticket;
    form.setAttribute('aria-busy', 'true');
    const values = new FormData(form), input = Object.fromEntries(values);
    input.elements = values.getAll('elements');
    for (const key of ['avoidRepeated', 'avoidHomophones']) input[key] = form.querySelector(`[name="${key}"]`).checked;
    if (proposal) Object.assign(input, proposal.query);
    try {
      for (const key of ['surname', 'include', 'exclude']) {
        if (input[key].trim()) input[key] = await simplifyChinese(input[key].trim());
        else input[key] = '';
      }
      if (request !== ticket || !data) return;
      const seed = newSeed(), found = queryNames(data, input, dictionary, { seed });
      $('#naming-error').textContent = found.errors.join(' ');
      $('#naming-search-retry').hidden = true;
      failedProposal = undefined;
      if (found.errors.length) {
        if (round) $('#name-summary').textContent = resultSummary() + ' · 本次条件未生效，仍显示上次结果';
        return;
      }
      if (!force && round?.key === found.queryKey) { dirty = false; render(); return; }
      dirty = false;
      start(found, seed);
      render();
      if (proposal) {
        if (proposal.key === 'elements') form.querySelectorAll('[name=elements]').forEach(el => { el.checked = false; });
        else form.querySelector(`[name="${proposal.key}"]`).value = '';
        $('#name-summary').setAttribute('tabindex', '-1');
        $('#name-summary').focus();
      }
    } catch {
      if (request !== ticket) return;
      failedProposal = proposal;
      $('#naming-error').textContent = '这次筛选还未完成，条件和上次结果已保留。请重试。';
      $('#naming-search-retry').hidden = false;
    } finally {
      if (request === ticket) form.setAttribute('aria-busy', 'false');
    }
  }
  const retry = document.createElement('button');
  retry.id = 'naming-search-retry'; retry.type = 'button'; retry.className = 'button light full'; retry.textContent = '重试筛选'; retry.hidden = true;
  form.append(retry); retry.onclick = () => search({ proposal: dirty ? undefined : failedProposal });
  form.onsubmit = async event => {
    event.preventDefault();
    await search();
    if($('#naming-error').textContent){
      $('#naming-error').tabIndex=-1;$('#naming-error').focus();
    }else if(round){
      const first=$('#naming-results .name-card')||$('#name-summary');
      first.tabIndex=-1;first.focus({preventScroll:true});first.scrollIntoView({block:'start'});
    }
  };
  $('#edit-names').onclick=()=>form.querySelector('[name=surname]').focus();
  form.setAttribute('aria-describedby','naming-error');
  const invalidate = () => {
    if(round)$('#name-summary').textContent=resultSummary()+' · 条件已修改，仍显示上次的结果';
    dirty = true; ticket++; failedProposal = undefined;
    form.setAttribute('aria-busy', 'false');
    document.querySelectorAll('[data-suggestion]').forEach(button => { button.disabled = true; });
    if ($('#advice-status')) $('#advice-status').textContent = '条件已修改，请先重新查询。';
  };
  form.oninput = invalidate;
  form.onchange = invalidate;
  form.onreset = () => { invalidate(); setTimeout(() => search({ force: true })); };
  $('#naming-output').onclick = event => {
    const button = event.target.closest('[data-batch], [data-suggestion], [data-edit-conditions]');
    if (!button || !round) return;
    if (button.hasAttribute('data-edit-conditions')) {
      $('#naming-advanced').open = true;
      form.querySelector('[name=include]').focus();
      return;
    }
    if (button.hasAttribute('data-suggestion')) {
      if (!dirty && form.getAttribute('aria-busy') !== 'true') {
        const proposal = round.suggestions?.[Number(button.dataset.suggestion)];
        if (proposal) search({ proposal });
      }
      return;
    }
    const key = button.dataset.pool, action = button.dataset.batch;
    if (action === 'restart') {
      start(queryNames(data, round.query, dictionary), newSeed());
      if (key === 'inspiration') { other.open = true; if (round.pools.inspiration.index < 0) showNext('inspiration'); }
    }
    else if (action === 'prev') round.pools[key].index = Math.max(0, round.pools[key].index - 1);
    else showNext(key);
    render();
    const nav = $(poolElements[key].nav);
    (nav.querySelector(`[data-batch="${action}"]:not(:disabled)`) || nav.querySelector('button:not(:disabled)') || $(poolElements[key].summary)).focus();
  };
  other.ontoggle = () => {
    if (other.open && round && round.pools.inspiration.index < 0) { showNext('inspiration'); render(); }
  };
  try {
    form.querySelector('[type=submit]').disabled = true;
    [data, dictionary] = await Promise.all([loadNames(), loadDictionary()]);
    form.querySelector('[type=submit]').disabled = false;
    compare=comparison(data,dictionary,preferenceText);
    const incoming=new URLSearchParams(location.search);
    const include=incoming.get('include');
    if(include&&!/^\p{Script=Han}{1,2}$/u.test(include))form.insertAdjacentHTML('beforebegin','<p class="form-error" role="alert">请从原文连续选取一至两个汉字，不能跨标点。此选字未应用。</p>');
    if(include && /^\p{Script=Han}{1,2}$/u.test(include)){
      form.querySelector('[name=include]').value=include;
      $('#naming-advanced').open=true;
      if(incoming.get('length')==='1' && Array.from(include).length===1)form.querySelector('[name=length][value="1"]').checked=true;
      const from=incoming.get('from');
      if(from)form.insertAdjacentHTML('beforebegin',`<p class="field-help">选字「${esc(include)}」仅作灵感。候选的审核出处以各卡片为准。<a id="return-poem" class="text-link" href="../poem/?id=${encodeURIComponent(from)}">返回原作</a></p>`);
    }
    if($('#return-poem')&&document.referrer){
      const prior=new URL(document.referrer);
      if(prior.origin===location.origin&&prior.pathname===new URL('../poem/',location.href).pathname&&prior.searchParams.get('id')===incoming.get('from')&&history.length>1){
        $('#return-poem').href=prior.href;
        $('#return-poem').onclick=e=>{if(!e.ctrlKey&&!e.metaKey){e.preventDefault();history.back()}};
      }
    }
    // Only use a per-entry return snapshot. Never put private conditions in the
    // link, the durable comparison list or a cross-tab form preference.
    const snapshot=history.state?.naming;
    const forget=()=>history.replaceState({...history.state,naming:null},'');
    const restoreForm=fields=>{
      for(const el of form.elements){
        if(!el.name)continue;
        if(['checkbox','radio'].includes(el.type))el.checked=fields.some(([k,v])=>k===el.name&&v===el.value);
        else el.value=fields.find(([k])=>k===el.name)?.[1]||'';
      }
    };
    const rememberLink=e=>{
      const a=e.target.closest('a');
      if(!a||!round||!a.href.startsWith(location.origin+'/'))return;
      const pools=Object.fromEntries(Object.entries(round.pools).map(([key,pool])=>[key,{index:pool.index,batches:pool.history.map(batch=>batch.map(n=>[n.candidateId,n.uid]))}]));
      history.replaceState({...history.state,naming:{fields:[...new FormData(form)],query:round.query,pools,seed:round.seed,inspirations:other.open,advanced:$('#naming-advanced').open,compare:compare.state(),dirty,y:scrollY,href:a.href,link:[...document.links].indexOf(a)}},'');
    };
    document.addEventListener('click',rememberLink);
    window.addEventListener('pageshow',e=>{if(e.persisted)forget()});
    if(snapshot)forget();
    if(snapshot&&performance.getEntriesByType('navigation')[0]?.type==='back_forward'){
      const restored=queryNames(data,snapshot.query,dictionary);
      const pools={};
      let valid=!restored.errors.length;
      for(const [key,{index,batches}] of Object.entries(snapshot.pools)){
        const pages=batches.map(batch=>batch.map(([id,uid])=>restored.groups[key].find(n=>n.candidateId===id&&n.uid===uid)));
        if(pages.flat().some(n=>!n)){valid=false;break}
        pools[key]={history:pages,index,seen:new Set(pages.flat().map(n=>n.logicalId))};
      }
      if(valid){
        round={key:restored.queryKey,seed:snapshot.seed,query:restored.query,found:restored,pools};
        restoreForm(snapshot.fields);dirty=snapshot.dirty;
        $('#naming-advanced').open=snapshot.advanced;other.open=snapshot.inspirations;
        render();if(dirty)invalidate();compare.resume(snapshot.compare);
        const a=document.links[snapshot.link];
        if(a?.href===snapshot.href)a.focus({preventScroll:true});
        scrollTo(0,snapshot.y);return;
      }
    }
    await search();
  } catch (error) {
    $('#name-summary').textContent = '诗集暂时没有打开';
    $('#naming-results').innerHTML = `<div class="empty-state"><p>${esc(error.message)}</p><button class="button light" id="retry-names">重新加载</button></div>`;
    $('#retry-names').onclick = () => { retry.remove(); mountNaming({ loadNames, loadDictionary, actions, registerResult, resetResults, onResultsRendered }); };
  }
}
