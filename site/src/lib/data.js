import { withTimeout } from './loading.js';
export const base = new URL(document.querySelector('meta[name="app-base"]').content, location.href);
const cache = new Map();
async function download(path) {
  const controller = new AbortController();
  const task = fetch(new URL(`data/${path}`, base), {signal:controller.signal}).then(response => {
    if (!response.ok) throw new Error('诗词数据暂时没有加载成功，请检查网络后重试。');
    return response.json();
  });
  return withTimeout(task, () => controller.abort());
}
async function get(path) {
  if (!cache.has(path)) {
    const task = download(path).catch(error => {
      if (cache.get(path) === task) cache.delete(path);
      throw error;
    });
    cache.set(path, task);
  }
  const result = cache.get(path);
  if (cache.size > 60) { const oldest = cache.keys().next().value; if (oldest !== path && oldest !== 'manifest.json' && oldest !== 'names.json') cache.delete(oldest); else { const next = [...cache.keys()].find(k => k !== path && k !== 'manifest.json' && k !== 'names.json'); if (next) cache.delete(next); } }
  return result;
}
export const manifest = () => get('manifest.json');
export const dailyWork=(index,revision)=>get(`daily/${index}.json?v=${revision}`);
export const names = () => get('names.json');
export const namingDictionary = () => get('naming-dictionary.json');
export async function poemById(id) {
  const m = await manifest();
  const key=`poems/${Math.floor(id/m.poemSize)}.json?v=${m.revision}`;
  const rows=await get(key);
  const p=rows[id%m.poemSize];
  if(p?.revision!==m.revision||p.id!==id){cache.delete(key);throw Error('作品数据已更新，请刷新后重试。')}
  return p;
}
export async function linesByIds(ids) {
  const m = await manifest();
  const chunks = [...new Set(ids.map(id => Math.floor(id/m.lineSize)))];
  const byChunk = new Map();
  // Limit parallel requests so a page of dispersed matches does not swamp a mobile connection.
  for (let i = 0; i < chunks.length; i += 6) await Promise.all(chunks.slice(i,i+6).map(async n => byChunk.set(n, await get(`lines/${n}.json`))));
  return ids.map(id => { const [text, poemId] = byChunk.get(Math.floor(id/m.lineSize))[id % m.lineSize]; return { id, text, poemId }; });
}
let worker;
let sequence = 0;
const pending = new Map();
function resetWorker(target) {
  if (target !== worker) return;
  worker.terminate();
  worker = null;
  for (const request of pending.values()) request.reject(new Error('检索未能完成，请重试。'));
  pending.clear();
}
export async function searchCharacter(char, filters) {
  if (!worker) {
    const target = new Worker(new URL('./search-worker.js', import.meta.url), { type: 'module' });
    worker = target;
    target.onmessage = ({ data }) => {
      const request = pending.get(data.id);
      if (request) data.error ? request.reject(new Error(data.error)) : request.resolve(data.ids);
    };
    target.onerror = target.onmessageerror = () => resetWorker(target);
  }
  const id = ++sequence, target = worker;
  const task = new Promise((resolve,reject) => {
    pending.set(id, { resolve,reject });
    target.postMessage({ id, char, filters, base: String(base) });
  });
  try { return await withTimeout(task, () => { if (id === sequence) resetWorker(target); }); }
  finally { pending.delete(id); }
}
