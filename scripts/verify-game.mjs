// Independent full scan of original paragraphs. Does not call the game lookup or clause splitter.
import fs from 'node:fs';import path from 'node:path';import * as OpenCC from 'opencc-js';import assert from 'node:assert/strict';
const root=path.resolve(import.meta.dirname,'../site/public/data'),convert=OpenCC.Converter({from:'t',to:'cn'}),expected=Array.from({length:2048},()=>new Map());let references=0;
// Math.imul keeps low bits exact, unlike floating point multiplication for large products.
function hash(text){let n=0x811c9dc5;for(const code of Array.from(text,c=>c.codePointAt(0)))n=Math.imul(n^code,0x1000193)>>>0;return n%2048}
let count=0;
for(const file of fs.readdirSync(path.join(root,'poems'))){for(const p of JSON.parse(fs.readFileSync(path.join(root,'poems',file)))){
 const clauses=new Set();
 for(const paragraph of p.original){
  for(let raw of convert(paragraph).normalize('NFC').split(/[。！？；：，.!?;:\n]/u)){
   raw=raw.trim().replace(/^[「『“”」』\s]+|[「『“”」』\s]+$/gu,'');if(!/^\p{Script=Han}{2,}$/u.test(raw))continue;clauses.add(raw);
  }
 }
 for(const text of clauses){const map=expected[hash(text)];if(!map.has(text))map.set(text,[]);map.get(text).push(p.id);references++;}
 count++;
}}
let distinct=0;for(let i=0;i<2048;i++){
 const actual=JSON.parse(fs.readFileSync(path.join(root,'game',i+'.json'))).rows;
 assert.equal(actual.length,expected[i].size,'shard '+i);for(const [text,ids] of actual){assert.deepEqual(ids.slice().sort((a,b)=>a-b),expected[i].get(text)?.sort((a,b)=>a-b),text);distinct++;}
 expected[i]=null;
}
const catalog=JSON.parse(fs.readFileSync(path.join(root,'game/catalog.json')));let invalid=0;
for(const row of catalog.rows)for(const ref of row.refs){const p=JSON.parse(fs.readFileSync(path.join(root,'poems',Math.floor(ref.id/256)+'.json')))[ref.id%256];if(!p.paragraphs.some(s=>s.includes(row.text))||p.uid!==ref.uid)invalid++}
assert.equal(invalid,0);console.log(JSON.stringify({works:count,references,distinct,selected:catalog.rows.length,coverage:catalog.coverage,invalid},null,2));
