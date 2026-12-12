// Rules of a round. Data lookup and wall-clock scheduling stay with the caller.
export const opponents = [
 {name:'初学书童',seconds:90,size:3,intro:'我只备了几句诗，请赐教。'},
 {name:'青衫学子',seconds:60,size:6,intro:'且以熟悉的好句，与你相会。'},
 {name:'游方诗客',seconds:45,size:12,intro:'山水有相逢，诗里见真章。'},
 {name:'翰林学士',seconds:30,size:24,intro:'细读万卷，今日愿闻佳句。'},
 {name:'诗坛宗师',seconds:20,size:48,intro:'诗无止境，尽兴便好。'}
];
export function beijingDay(now=Date.now()){return new Date(now+8*3600000).toISOString().slice(0,10)}
export function newGame(config,pool=[],now=Date.now()){
 const c={mode:'free',method:'recite',length:0,cycle:false,seconds:180,opponent:0,...config};
 if(['duel','daily'].includes(c.mode))c.method='recite';
 return {id:globalThis.crypto.randomUUID(),config:c,start:now,day:beijingDay(now),deadline:c.mode==='free'?null:now+(c.mode==='duel'?opponents[c.opponent].seconds:c.seconds)*1000,
  score:0,streak:0,correct:0,independent:0,errors:0,position:1,turn:0,level:0,used:[],events:[],pool,status:'active',reason:''};
}
export function allowed(g,text){const a=Array.from(text),c=g.config;return text.includes(c.char)&&(!c.length||a.length===Number(c.length))&&(!c.cycle||a[g.position-1]===c.char)}
export function finish(g,reason){if(g.status==='active'||g.status==='paused'){g.status='ended';g.reason=reason;}return g}
export function hint(g){if(g.status!=='active')return;g.level=Math.min(4,g.level+1);g.streak=0;return g.level}
function step(g){g.turn++;if(g.config.cycle)g.position=g.position%Number(g.config.length)+1;g.level=0}
export function advanceClock(g,now){
 if(g.status!=='active'||g.deadline===null||now<g.deadline)return false;
 if(g.config.mode!=='duel'){finish(g,'时间到');return true}
 // Each missed turn runs through its own interval, including time spent in the background.
 while(g.status==='active'&&now>=g.deadline){g.errors++;g.streak=0;g.events.push({kind:'wrong',text:'本回合超时',points:0});if(g.errors>=3)finish(g,'三次失误，对手胜');else g.deadline+=opponents[g.config.opponent].seconds*1000;}
 return true;
}
export function answer(g,result,now=Date.now()){
 if(g.status!=='active')return {status:'ended'};
 if(g.deadline!==null&&now>=g.deadline){advanceClock(g,now);return {status:'late'}}
 const c=g.config;
 if(result.status==='unknown'){g.events.push({kind:'unknown',text:result.input||'',points:0});return result}
 if(result.status==='invalid'){
  g.streak=0;g.events.push({kind:'wrong',text:result.input||'',message:result.message,...(result.row?{row:result.row}:{}),points:0});
  if(c.mode==='duel'){g.errors++;if(g.errors>=3)finish(g,'三次失误，对手胜');else g.deadline=now+opponents[c.opponent].seconds*1000;}
  return result;
 }
 const row=result.row;
 if(g.used.includes(row.text))return {status:'repeat'};
 if(!allowed(g,row.text))return {status:'invalid',message:'字数或令字位置不符'};
 if(g.level===4){g.used.push(row.text);g.events.push({kind:'reveal',row,points:0});step(g);return {status:'revealed'}}
 if(g.level===0){g.streak++;g.independent++;}else g.streak=0;
 const points=[10,8,5,2][g.level]+(g.streak&&g.streak%5===0?10:0);
 g.score+=points;g.correct++;g.events.push({kind:g.level?'hint':'independent',row,points});g.used.push(row.text);step(g);
 if(c.mode==='duel'){
  const reply=g.pool.find(r=>!g.used.includes(r.text)&&allowed(g,r.text));
  if(!reply){finish(g,'对手无句可接，你赢了');return {status:'win',points}}
  g.used.push(reply.text);g.events.push({kind:'opponent',row:reply,points:0});step(g);
  g.deadline=now+opponents[c.opponent].seconds*1000;
 }
 return {status:'valid',points};
}
