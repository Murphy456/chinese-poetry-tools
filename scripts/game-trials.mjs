import fs from 'node:fs';
import { newGame,answer,allowed,opponents } from '../site/src/tools/feihua/game.js';
import { familiarFirst } from '../site/src/tools/feihua/classics.js';
const data=JSON.parse(fs.readFileSync(new URL('../site/public/data/game/catalog.json',import.meta.url)));const results=[];
for(const char of '花月春风山水云雨酒')for(let opponent=0;opponent<5;opponent++)for(const length of [0,5,7]){
 const rows=familiarFirst(data.rows.filter(r=>r.text.includes(char)&&(!length||Array.from(r.text).length===length)));
 const g=newGame({mode:'duel',char,opponent,length,cycle:Boolean(length)},rows.slice(0,opponents[opponent].size),0);
 while(g.status==='active'){
  const player=rows.find(r=>!g.used.includes(r.text)&&allowed(g,r.text));if(!player)break;
  answer(g,{status:'valid',row:player},0);
 }
 results.push({char,opponent:opponents[opponent].name,length: length||'any',reserve:g.pool.length,playerTurns:g.correct,result:g.reason||'精选玩家用尽'});
}
fs.writeFileSync(new URL('../test-results/game-trials.json',import.meta.url),JSON.stringify(results,null,2));console.log(`${results.length} trials; wins ${results.filter(r=>r.result.includes('你赢')).length}; exhausted ${results.filter(r=>r.result==='精选玩家用尽').length}`);
