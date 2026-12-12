import { beijingDay } from './game.js';
export const RECORD_KEY='shijian:practice:v1';
export const blank=()=>({version:1,history:[],archive:[],review:[],pending:[],current:null});
export function record(data,g){
 if(g.status!=='ended'||[...(data.archive||[]),...data.history].some(h=>h.id===g.id))return;
 const snapshot=structuredClone(g);for(const key of ['lesson','pool','tiles','pending'])delete snapshot[key];
 data.history=[...data.history,snapshot].sort((a,b)=>a.start-b.start);
 data.archive||=[];
 while(data.history.length>100){const old=data.history.shift();old.events=old.events.filter(e=>e.kind==='independent');data.archive.push(old);}
 data.archive=data.archive.slice(-5000);
 data.current=null;
}
export function statistics(data){
 const daily={},mastered={},records={};let correct=0;
 for(const g of [...(data.archive||[]),...data.history].sort((a,b)=>a.start-b.start)){
  if(g.reason==='主动结束')continue;
  correct+=g.correct;
  const key=[g.config.mode,g.config.method,g.config.seconds,g.config.length,g.config.cycle,g.config.mode==='duel'?g.config.opponent:''].join('/');
  if(!records[key]||records[key].score<g.score)records[key]=g;
  if(g.config.mode==='daily'){const d=daily[g.day]||{first:g,best:g};if(g.score>d.best.score)d.best=g;daily[g.day]=d;}
  for(const e of g.events)if(e.kind==='independent'&&e.row){const c=g.config.char;(mastered[c]||=new Set()).add(e.row.text)}
 }
 let streak=0;let now=Date.now();if(!daily[beijingDay(now)])now-=86400000;
 while(daily[beijingDay(now)]){streak++;now-=86400000}
 const unique=new Set(Object.values(mastered).flatMap(s=>[...s])).size;
 const badges=[[...(data.archive||[]),...data.history].some(g=>g.correct>0)?'初试锋芒':null,unique>=10?'出口成章':null,unique>=50?'腹有诗书':null,streak>=7?'七日相伴':null].filter(Boolean);
 return {daily,mastered,records,correct,streak,unique,badges};
}
const text=(s,n=400)=>typeof s==='string'&&s.length<=n;
export function validRow(row){return row&&text(row.text,100)&&/^\p{Script=Han}{2,100}$/u.test(row.text)&&Array.isArray(row.refs)&&row.refs.length>0&&row.refs.length<=12&&row.refs.every(r=>r&&text(r.uid,180)&&/^[a-z]+-[\w-]+$/.test(r.uid)&&text(r.author,180)&&text(r.title,400)&&text(r.era,30));}
function validGame(g){
 return g&&text(g.id,100)&&Number.isFinite(g.start)&&g.start>=0&&text(g.day,10)&&/^\d{4}-\d{2}-\d{2}$/.test(g.day)&&g.status==='ended'&&text(g.reason,100)&&g.config&&
 ['free','timed','duel','daily'].includes(g.config.mode)&&['recite','tiles','fill'].includes(g.config.method)&&/^\p{Script=Han}$/u.test(g.config.char)&&[0,5,7].includes(Number(g.config.length))&&
 typeof g.config.cycle==='boolean'&&(!g.config.cycle||[5,7].includes(Number(g.config.length)))&&[60,180,300].includes(g.config.seconds)&&Number.isInteger(g.config.opponent)&&g.config.opponent>=0&&g.config.opponent<5&&
 ['score','correct','independent','errors','streak','position','turn','level'].every(k=>Number.isSafeInteger(g[k])&&g[k]>=0&&g[k]<=1000000)&&Array.isArray(g.events)&&g.events.length<=1000&&g.events.every(e=>e&&['independent','hint','reveal','opponent','wrong','unknown'].includes(e.kind)&&Number.isSafeInteger(e.points)&&e.points>=0&&e.points<=20&&(!e.row||validRow(e.row))&&(!e.text||text(e.text,400))&&(!e.message||text(e.message,400)));
}
export function previewImport(raw,current){
 if(new Blob([raw]).size>8*1024*1024)throw Error('备份超过 8 MiB，请分批整理。');
 const pack=JSON.parse(raw);if(pack.version===1&&Array.isArray(pack.items))return {data:structuredClone(current),favorites:{version:1,items:pack.items},added:0,duplicates:0,conflicts:0,invalid:0};
 const src=pack.game;if(pack.version!==2||!src||!Array.isArray(pack.items)||!Array.isArray(src.history)||!Array.isArray(src.review)||!Array.isArray(src.pending))throw Error('无法识别的备份版本或内容');
 const data=structuredClone(current);let added=0,duplicates=0,conflicts=0,invalid=0;
 const add=(list,item,key,validate,max)=>{if(!validate(item)){invalid++;return}const old=list.find(r=>r[key]===item[key]);if(old){if(JSON.stringify(old)===JSON.stringify(item))duplicates++;else conflicts++;return}if(list.length>=max)throw Error('合并后超过记录上限，请先整理本机记录。');list.push(item);added++};
 data.archive||=[];
 const known=new Set([...data.history,...data.archive].map(g=>g.id));
 for(const [list,max,rows] of [[data.history,100,src.history],[data.archive,5000,src.archive||[]]]){if(!Array.isArray(rows))throw Error('摘要格式无效');for(const g of rows){if(!validGame(g)){invalid++;continue}if(known.has(g.id)){const old=[...data.history,...data.archive].find(x=>x.id===g.id);if(JSON.stringify(old)===JSON.stringify(g))duplicates++;else conflicts++;continue}add(list,g,'id',validGame,max);known.add(g.id);}}
 for(const row of src.review)add(data.review,row,'text',validRow,400);
 for(const p of src.pending)add(data.pending,p,'text',p=>p&&text(p.text,400)&&text(p.day,10),200);
 data.history.sort((a,b)=>a.start-b.start);
 return {data,favorites:{version:1,items:pack.items},added,duplicates,conflicts,invalid};
}
export function loadData(){try{const d=JSON.parse(localStorage.getItem(RECORD_KEY));if(d?.version===1&&Array.isArray(d.history)&&Array.isArray(d.review)&&Array.isArray(d.pending)){d.archive||=[];return d}}catch{}return blank()}
export function persist(data){try{localStorage.setItem(RECORD_KEY,JSON.stringify(data));return true}catch{return false}}
export function commitImport(data,favorites){
 // All changes are previewed first. Restore both keys if the second write fails.
 const key='shijian:favorites:v1',oldGame=localStorage.getItem(RECORD_KEY),oldFavorites=localStorage.getItem(key);
 try {localStorage.setItem(RECORD_KEY,JSON.stringify(data));localStorage.setItem(key,JSON.stringify(favorites))}
 catch(error){for(const [k,v] of [[RECORD_KEY,oldGame],[key,oldFavorites]])try{if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch{}throw error}
}
