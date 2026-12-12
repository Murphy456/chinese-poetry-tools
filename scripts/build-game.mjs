import fs from 'node:fs';import path from 'node:path';
import { bucket } from '../site/src/tools/feihua/lookup.js';
import { splitClauses } from '../site/src/lib/core.js';
const root=path.resolve(import.meta.dirname,'..'),out=path.join(root,'site/public/data'),m=JSON.parse(fs.readFileSync(path.join(out,'manifest.json')));
const dir=path.join(out,'game');fs.mkdirSync(dir,{recursive:true});
const definitions=JSON.parse(fs.readFileSync(path.join(root,'site/src/data/feihua-works.json'))).map(([a,t])=>[a,new RegExp(t)]);
const shards=Array.from({length:2048},()=>new Map()),selected=new Map();let checked=0;
for(const name of fs.readdirSync(path.join(out,'lines')).sort((a,b)=>parseInt(a)-parseInt(b))){
 for(const [text,id] of JSON.parse(fs.readFileSync(path.join(out,'lines',name)))){
  const map=shards[bucket(text)];if(!map.has(text))map.set(text,[]);map.get(text).push(id);checked++;
 }
}
let distinct=0;
for(let i=0;i<shards.length;i++){const rows=[...shards[i]].map(([t,ids])=>[t,ids]);distinct+=rows.length;fs.writeFileSync(path.join(dir,i+'.json'),JSON.stringify({revision:m.revision,rows}));}
for(const name of fs.readdirSync(path.join(out,'poems'))){
 for(const p of JSON.parse(fs.readFileSync(path.join(out,'poems',name)))){
  if(!definitions.some(([author,rule])=>author===p.author&&rule.test(p.title)))continue;
  for(const text of new Set(p.paragraphs.flatMap(splitClauses))){
   if(Array.from(text).length<4||Array.from(text).length>14)continue;
   const ref={uid:p.uid,author:p.author,title:p.title,era:p.era,path:p.path,id:p.id};
   if(!selected.has(text))selected.set(text,{text,refs:[]});selected.get(text).refs.push(ref);
  }
 }
}
const rows=[...selected.values()],letters='花月春风山水云雨酒';const coverage=Object.fromEntries(Array.from(letters,c=>[c,rows.filter(r=>r.text.includes(c)).length]));
fs.writeFileSync(path.join(dir,'catalog.json'),JSON.stringify({version:1,revision:m.revision,sourceDigest:m.sourceDigest,rows,coverage,checked,distinct}));
let bytes=0,files=0;function count(d){for(const f of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,f.name);if(f.isDirectory())count(p);else {bytes+=fs.statSync(p).size;files++}}}count(out);
if(bytes>850*1024*1024)throw Error('游戏索引超过整体容量预算');
m.bytes=bytes;m.files=files;m.game={distinct,selected:rows.length,coverage,shards:2048};fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(m));
console.log(JSON.stringify({checked,distinct,selected:rows.length,coverage,bytes}));

fs.copyFileSync(path.join(root,'node_modules/qrcode-generator/dist/qrcode.mjs'),path.join(out,'../licenses/qrcode-generator.txt'));
