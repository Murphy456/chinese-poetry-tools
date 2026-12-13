const limit = 4 * 1024 * 1024;
function valid(item) {
  return (
    item &&
    typeof item.key === 'string' &&
    /^(name|line|poem):[^:]+:.+$/s.test(item.key) &&
    typeof item.label === 'string' &&
    !!item.label.trim() &&
    typeof item.context === 'string' &&
    (!item.source ||
      (typeof item.source === 'string' &&
        /^https:\/\/github\.com\/Murphy456\/chinese-poetry(?:-tools)?\/blob\//.test(item.source))) &&
    (item.excerpt === undefined || typeof item.excerpt === 'string') &&
    (!item.explanation || typeof item.explanation === 'string') &&
    (!item.pronunciation || typeof item.pronunciation.text === 'string') &&
    (!item.uid ||
      (typeof item.uid === 'string' && item.key.startsWith(item.key.split(':')[0] + ':' + item.uid + ':')))
  );
}
export function parseBackup(text) {
  const bytes = new Blob([text]).size;
  if (bytes > 2 * limit) throw Error('文件超过 8 MiB。');
  const backup = JSON.parse(text);
  if (![1, 2].includes(backup?.version) || !Array.isArray(backup.items)) throw Error('无法识别的备份版本');
  if (backup.version === 2) {
    const game = backup.game;
    if (!game || ![game.history, game.review, game.pending].every(Array.isArray))
      throw Error('综合备份结构错误');
  } else if (bytes > limit) throw Error('收藏超过 4 MiB。');
  return backup;
}
export function previewBackup(text, current) {
  const backup = parseBackup(text);
  if (backup.version === 2 && new Blob([JSON.stringify({ version: 1, items: backup.items })]).size > limit)
    throw Error('收藏超过 4 MiB。');
  const next = current.slice(),
    map = new Map(next.map((i) => [i.key, i]));
  let same = 0,
    invalid = 0,
    conflicts = 0;
  for (const item of backup.items) {
    if (!valid(item)) {
      invalid++;
      continue;
    }
    if (!map.has(item.key)) {
      map.set(item.key, item);
      next.push(item);
    } else if (JSON.stringify(map.get(item.key)) === JSON.stringify(item)) same++;
    else conflicts++;
  }
  return { next, same, invalid, conflicts, over: Math.max(0, next.length - 200) };
}
export function backupControls(items, commit) {
  const get = (id) => document.getElementById(id);
  const apply = () => {
    const term = get('favorite-text').value.trim();
    const kind = get('favorite-kind').value;
    let count = 0;
    get('saved-list')
      .querySelectorAll('article')
      .forEach((row, i) => {
        const item = items[i];
        row.hidden =
          !item.key.startsWith(kind) ||
          ![item.label, item.context, item.excerpt, item.explanation].some((s) =>
            String(s || '').includes(term),
          );
        if (!row.hidden) count++;
      });
    get('favorite-count').textContent = count + ' 项';
    get('no-match').hidden = !items.length || count !== 0;
    history.replaceState({ ...history.state, filters: { kind, term } }, '');
  };
  get('favorite-kind').onchange = apply;
  get('favorite-text').oninput = apply;
  const filter = history.state?.filters;
  if (filter) {
    get('favorite-kind').value = filter.kind;
    get('favorite-text').value = filter.term;
  }
  apply();
  const list = get('saved-list');
  list.onclick = (e) => {
    const a = e.target.closest('a');
    if (a)
      history.replaceState(
        {
          ...history.state,
          savedBack: { href: a.href, index: [...list.querySelectorAll('a')].indexOf(a), y: scrollY },
        },
        '',
      );
  };
  const back = history.state?.savedBack;
  if (back) {
    const a = list.querySelectorAll('a')[back.index];
    if (a?.href === back.href) {
      a.focus({ preventScroll: true });
      scrollTo(0, back.y);
    }
    history.replaceState({ ...history.state, savedBack: null }, '');
  }
  get('export-local').onclick = () => {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify({ version: 1, items })], { type: 'application/json' }),
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = '诗间收藏.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };
  const box = get('import-summary');
  let latest = 0;
  get('import-local').onchange = async (e) => {
    const ticket = ++latest;
    const file = e.target.files[0];
    e.target.value = '';
    box.replaceChildren();
    if (!file) return;
    try {
      if (file.size > 2 * limit) throw Error();
      const { next, same, invalid, conflicts, over } = previewBackup(await file.text(), items);
      if (ticket !== latest) return;
      const add = next.length - items.length;
      box.innerHTML = `<p>仅合并收藏，不更改练习。新增 ${add} · 重复 ${same} · 冲突 ${conflicts} · 无效 ${invalid} · 超限 ${over}</p>
        ${over ? '请先整理收藏，最多 200 项。' : invalid ? '存在无效项，请先修正文件。' : '冲突保留本机记录。'}
        <button id="merge" ${over || invalid || !add ? 'disabled' : ''}>确认合并</button><button id="cancel-merge">取消</button>`;
      get('cancel-merge').onclick = () => box.replaceChildren();
      get('merge').onclick = () => {
        if (!commit(next)) box.textContent = '写入失败或收藏有变化，请重新打开。原记录已保留。';
      };
    } catch {
      if (ticket === latest)
        box.textContent = '无法读取，请选择有效备份。收藏上限 4 MiB，综合文件上限 8 MiB。';
    }
  };
}
export const toolbar = `<div class="backup"><label>分类 <select id="favorite-kind" aria-label="收藏分类"><option value="">全部</option><option value="name:">名字</option><option value="line:">诗句</option><option value="poem:">作品</option></select></label>
<label>搜索 <input id="favorite-text" aria-label="搜索收藏" placeholder="搜索已保存的名字、诗句、作者或作品"></label><span id="favorite-count" role="status"></span>
<button id="export-local">导出备份</button><label>导入备份<input id="import-local" type="file" accept=".json"></label></div><div id="import-summary" role="status"></div>`;
