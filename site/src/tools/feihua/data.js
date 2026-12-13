import { base,manifest,poemById } from '../../lib/data.js';
import { withTimeout } from '../../lib/loading.js';
import { bucket,judgeSubmission } from './lookup.js';
let catalogPromise;const cache=new Map();
async function read(name){
 const controller=new AbortController();
 return withTimeout(fetch(new URL('data/game/'+name,base),{signal:controller.signal}).then(async r=>{if(!r.ok)throw Error('题库没有加载成功，请重试。');return r.json()}),()=>controller.abort());
}
export async function catalog(){
 if(!catalogPromise)catalogPromise=read('catalog.json').catch(e=>{catalogPromise=null;throw e});
 return catalogPromise;
}
export async function lookup(text){
 const m=await manifest(),id=bucket(text),key=m.revision+':'+id;
 if(!cache.has(key))cache.set(key,read(id+'.json?v='+m.revision).catch(e=>{cache.delete(key);throw e}));
 const shard=await cache.get(key);if(shard?.revision!==m.revision||!Array.isArray(shard.rows)||!shard.rows.every(row=>Array.isArray(row)&&typeof row[0]==='string'&&Array.isArray(row[1])&&row[1].length&&row[1].every(id=>Number.isSafeInteger(id)&&id>=0&&id<m.poems))){cache.delete(key);throw Error('分句数据缺失或已更新，请重试。')}
 if(cache.size>12)cache.delete(cache.keys().next().value);
 const found=shard.rows.find(r=>r[0]===text);if(!found)return null;
 const poems=await Promise.all(found[1].slice(0,12).map(poemById));
 return {text,refs:poems.map(p=>({uid:p.uid,author:p.author,title:p.title,era:p.era,path:p.path,id:p.id})),totalRefs:found[1].length};
}
export const judge=(input,g)=>withTimeout(judgeSubmission(input,g,lookup));
