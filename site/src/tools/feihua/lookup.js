import * as OpenCC from 'opencc-js/t2cn';
import { allowed } from './game.js';
const convert=OpenCC.Converter({from:'t',to:'cn'});
export const normalize = text => convert(text).normalize('NFC').replace(/[\s「」『』“”‘’"']/gu,'');
export function bucket(text){let hash=2166136261;for(const c of text){hash^=c.codePointAt(0);hash=Math.imul(hash,16777619)}return (hash>>>0)%2048}
export async function judgeSubmission(input,g,find){
 const parts=input.split(/[，。！？；：、,.!?;:\n]/u).map(normalize).filter(Boolean);
 if(!parts.length)return {status:'empty',message:'请先写一句诗。'};
 const candidates=parts.filter(text=>/^\p{Script=Han}{2,100}$/u.test(text)&&allowed(g,text));
 if(!candidates.length)return {status:'invalid',input,message:'请检查令字、完整分句字数和本轮要求的位置。'};
 let duplicate,found;
 for(const text of candidates){const row=await find(text);if(row){if(g.used.includes(text))duplicate=row;else {found=row;break}}}
 if(found)return {status:'valid',row:found};
 if(duplicate)return {status:'valid',row:duplicate};
 return {status:'unknown',input,message:'暂未找到对应原文。可能有异文或尚未收录，不扣机会。'};
}
export function canCycle(rows,char,length,used=[]){
 const matches=new Map();
 function match(pos,seen){
  for(const row of rows){if(used.includes(row.text)||Array.from(row.text).length!==length||Array.from(row.text)[pos]!==char||seen.has(row.text))continue;
   seen.add(row.text);if(!matches.has(row.text)||match(matches.get(row.text),seen)){matches.set(row.text,pos);return true}}
  return false;
 }
 return Array.from({length},(_,i)=>i).every(i=>match(i,new Set()));
}
