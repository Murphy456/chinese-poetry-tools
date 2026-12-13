import './ui.css';
import { familiarFirst } from './classics.js';
import { base,manifest,searchCharacter } from '../../lib/data.js';
import { sourceURL } from '../../lib/core.js';
import { loadFavorites,saveFavorites } from '../../lib/storage.js';
import { previewBackup } from '../../lib/backup.js';
import { escapeHTML as esc } from '../../lib/html.js';
import { normalize,canCycle } from './lookup.js';
import { catalog,judge,lookup } from './data.js';
import { newGame,answer,hint,allowed,finish,advanceClock,opponents,beijingDay } from './game.js';
import { loadData,persist,record,statistics,ruleKey,previewImport,commitImport,validRow,blank } from './records.js';
import { avatar,landscape,tone,poster } from './visuals.js';
const modeNames={free:'自由练习',timed:'限时挑战',duel:'人机对战',daily:'每日挑战'};
const methods={recite:'完整背诵',tiles:'选字拼句',fill:'填空练习'};
const kinds={independent:'独立答出',hint:'借助提示',reveal:'查看答案',opponent:'对手答出',wrong:'明确失误',unknown:'待核对'};
const popular=Array.from('花月春风山水云雨酒');
const link=(path)=>new URL(path,base).href;
export async function mountGame(){
 const root=document.getElementById('main');let data=loadData(),game=data.current,cat,screen='home',mode='free',target=null,selection=[],busy=false,generation=0,retry=null,composing=false,backupPreview=null;
 let sound=false,motion=true;try{const prefs=JSON.parse(localStorage.getItem('shijian:game-settings')||'{}');sound=prefs.sound===true;motion=prefs.motion!==false}catch{}
 const $=s=>root.querySelector(s);
 const requested=new URLSearchParams(location.search).get('char');
 const initialChar=/^\p{Script=Han}$/u.test(requested||'')?requested:'月';
 root.addEventListener('click',e=>{
  const a=e.target.closest('a');
  if(!a||!a.href.startsWith(base.href))return;
  history.replaceState({...history.state,gameReturn:{screen,y:scrollY,href:a.href,id:game?.id,log:$('.game-log')?.open}},'');
 });

 let unsaved=false;
 function save(){
   unsaved=!persist(data);
   const n=$('#save-note');if(n)n.hidden=!unsaved;
   return !unsaved;
 }
 function remember(){if(game&&(game.status==='active'||game.status==='paused')){data.current=game;save()}}
 function status(s,error=false){const el=$('#game-status');if(el){el.textContent=s;el.classList.toggle('error',error)}}
 function speak(kind){tone(kind,sound)}
 function dialog(title,body,confirm){
  const old=$('#game-dialog');old?.remove();root.insertAdjacentHTML('beforeend',`<dialog id="game-dialog" aria-labelledby="dialog-title"><h2 id="dialog-title">${esc(title)}</h2>${body}<div class="game-actions"><button class="game-btn primary" id="dialog-ok">${confirm?'确认':'关闭'}</button>${confirm?'<button class="game-btn" id="dialog-cancel">取消</button>':''}</div></dialog>`);
  const d=$('#game-dialog'),trigger=document.activeElement;d.onclose=()=>{if(trigger?.isConnected)trigger.focus({preventScroll:true})};d.showModal();$('#dialog-ok').onclick=async()=>{d.close();if(confirm)await confirm()};$('#dialog-cancel')?.addEventListener('click',()=>d.close());return d;
 }
 function chrome(content){
  document.body.classList.toggle('playing',screen==='play');root.dataset.screen=screen;
  root.classList.toggle('game-anim',motion);root.classList.toggle('game-playing',screen==='play');
  root.innerHTML=`<div class="game-top"><a href="${link('feihua/play/')}">诗间 ／ 飞花令雅集</a><div class="game-actions"><button class="game-btn" data-action="home">雅集首页</button><button class="game-btn" data-action="records">我的记录</button><a href="${link('feihua/')}">查诗句 ↗</a></div></div>${content}<p id="save-note" role="status" class="game-notice" ${unsaved?"":"hidden"}>当前浏览器未能保存记录。你仍可作答，请在结束后导出备份。</p><div class="game-options game-settings"><label class="game-check"><input type="checkbox" id="game-sound" ${sound?'checked':''}>轻音效</label><label class="game-check"><input type="checkbox" id="game-motion" ${motion?'checked':''}>交互动画</label><button class="game-btn" data-action="help">玩法与记录说明</button></div>`;
  $('#game-sound').onchange=e=>{sound=e.target.checked;prefs()};$('#game-motion').onchange=e=>{motion=e.target.checked;root.classList.toggle('game-anim',motion);prefs()};
 }
 function prefs(){try{localStorage.setItem('shijian:game-settings',JSON.stringify({sound,motion}))}catch{}speak('right')}
 function hero(title,char='月',sub='从一个字，想起一首诗。'){return `<section class="game-hero">${landscape}<h1>${esc(title)}</h1><p>${esc(sub)}</p><div class="game-moon">${esc(char)}</div></section>`}
 function home(){screen='home';generation++;busy=false;retry=null;
  chrome(hero('飞花令',initialChar,'想起一句就能接。也可以先查诗，再回来试试。')+`<div class="game-cards">
    <section class="game-card"><h2>查诗句</h2><p>按字、句长和位置找原句。</p>
    <a class="game-btn" href="${link('feihua/?char='+encodeURIComponent(initialChar))}">以字寻诗 ↗</a>
    <button data-action="help" class="game-btn">对局规则</button></section>
    <section class="game-card"><h2>去练习</h2>${Object.entries(methods).map(([key,label])=>`<button class="game-btn" data-mode="free" data-method="${key}">${label} →</button>`).join('')}</section>
    <section class="game-card"><h2>来挑战</h2>${['timed','duel','daily'].map(m=>`<button class="game-btn" data-mode="${m}">${modeNames[m]} →</button>`).join('')}</section>
    </div>${data.current?'<div class="game-panel"><h2>上回的诗还没接完</h2><button class="game-btn primary" data-action="resume">恢复上次一局</button><p class="game-note">计时模式离开后继续计时，自由练习可以暂停。</p></div>':''}<p class="game-note">免登录，练习记录保存在当前浏览器。换设备前可以在“我的记录”导出。</p>`);
 }
 function dailyConfig(){const day=beijingDay(),n=Math.floor((Date.now()+8*3600000)/86400000);return {mode:'daily',char:popular[n%popular.length],seconds:180,method:'recite',length:0,cycle:false,opponent:0,dailyVersion:1,day}}
 function setup(m,defaults={}){
  screen='setup';mode=m;target=null;
  const d=m==='daily'?dailyConfig():{char:initialChar,method:'recite',length:0,...defaults};
  chrome(hero(modeNames[m],d.char,m==='daily'?`${beijingDay()} · 北京时间每日零点更新`:'先定规则，再接一句。')+`<section class="game-panel"><form id="setup"><div class="game-options"><label>令字<input name="char" value="${esc(d.char)}" maxlength="2" ${m==='daily'?'readonly':''}></label><label>选字难度<select id="letter-difficulty" ${m==='daily'?'disabled':''}><option value="all">全部</option><option value="easy">入门 · 精选 ≥100 句</option><option value="normal">适中 · 40–99 句</option><option value="hard">进阶 · 1–39 句</option></select></label><button class="game-btn" type="button" data-action="random" ${m==='daily'?'disabled':''}>随机抽字</button></div><div class="game-actions">${popular.map(c=>`<button class="game-letter" type="button" data-letter="${c}" ${m==='daily'?'disabled':''}>${c}</button>`).join('')}</div><div class="game-options"><label>答题方式<select name="method" ${['duel','daily'].includes(m)?'disabled':''}>${Object.entries(methods).map(([k,v])=>`<option value="${k}" ${k===d.method?'selected':''}>${v}</option>`).join('')}</select></label><label>句长<select name="length" ${m==='daily'?'disabled':''}><option value="0">不限字数</option><option value="5" ${d.length===5?'selected':''}>五言</option><option value="7" ${d.length===7?'selected':''}>七言</option></select></label><label class="game-check"><input name="cycle" type="checkbox" ${m==='daily'?'disabled':''}>令字位置逐轮递增</label></div>${m==='timed'?'<div class="game-options"><label>挑战时长<select name="seconds"><option value="60">60 秒</option><option value="180" selected>180 秒</option><option value="300">300 秒</option></select></label></div>':''}${m==='duel'?`<div class="game-options"><label>选择对手<select name="opponent">${opponents.map((o,i)=>`<option value="${i}">${o.name} · ${o.seconds} 秒／回合</option>`).join('')}</select></label><div id="opponent-preview">${avatar(0)}</div></div><p class="game-note">双方不能重复。累计三次失误判负，对手无句可接时你获胜。对战不提供提示。</p>`:''}${m==='daily'?'<p>180 秒 · 完整背诵 · 不限位置。记录首个完成场次及当天最佳，允许重试。</p>':''}<p class="game-note">自背按全库核验。系统出题从精选作品选句，自定义字没有精选题时仍可完整背诵。</p><p id="game-status" class="game-status" role="status"></p><button class="game-btn primary" id="start">${m==='daily'?'开始今日挑战':'开始'+modeNames[m]}</button></form></section>`);
  $('#setup').onsubmit=e=>{e.preventDefault();start()};
  $('[name=opponent]')?.addEventListener('change',e=>{$('#opponent-preview').innerHTML=avatar(Number(e.target.value))});
 }
 async function getCatalog(){cat||=await catalog();return cat}
 async function start(){
  if(busy)return;busy=true;const ticket=++generation;status('正在准备诗句，准备好才开始计时…');$('#start').disabled=true;
  try{
   const form=$('#setup'),fields=new FormData(form),c=mode==='daily'?dailyConfig():{mode,char:normalize(fields.get('char').trim()),method:mode==='duel'?'recite':fields.get('method'),length:Number(fields.get('length')),cycle:fields.get('cycle')==='on',seconds:Number(fields.get('seconds')||180),opponent:Number(fields.get('opponent')||0)};
   if(!/^\p{Script=Han}$/u.test(c.char))throw Error('请输入一个汉字。');if(c.cycle&&!c.length)throw Error('位置循环需要先选五言或七言。');
   const [catalogue,m]=await Promise.all([getCatalog(),manifest()]);if(catalogue.revision!==m.revision)throw Error('题库已更新，请刷新再试。');if(ticket!==generation)return;
   if(c.method==='recite'&&!c.cycle){const ids=await searchCharacter(c.char,{});if(!ids.length)throw Error('当前诗库没有含这个字的分句，请试试其他令字。');}
   const rows=familiarFirst(catalogue.rows.filter(r=>r.text.includes(c.char)&&(!c.length||Array.from(r.text).length===c.length)));
   if((c.method!=='recite'||c.mode==='duel')&&!rows.length)throw Error('这个字暂没有精选题，可改为完整背诵或试试花、月、春。');
   if(c.cycle&&!canCycle(rows,c.char,c.length))throw Error('当前精选句不能覆盖一整轮不同位置。可关闭位置循环，或试试五言「月」。');
   if(ticket!==generation)return;
   const sorted=rows;const pool=c.mode==='duel'?sorted.slice(0,opponents[c.opponent].size):[];
   history.replaceState({...history.state,gameReturn:null},String(),link("feihua/play/"));game=newGame(c,pool);game.revision=catalogue.revision;game.lesson=rows;game.reviewOnly=Boolean(form.dataset.review);target=null;selection=[];retry=null;remember();play();
  }catch(e){if(ticket===generation)status(e.message,true)}finally{if(ticket===generation){busy=false;if($('#start'))$('#start').disabled=false}}
 }
 function nextTarget(){
  target=game.lesson?.find(r=>!game.used.includes(r.text)&&allowed(game,r.text))||(!game.reviewOnly&&cat?.rows.find(r=>!game.used.includes(r.text)&&allowed(game,r.text))); selection=[];
 }
 function hud(){
  if(!game||screen!=='play')return;
  $('#points').textContent=game.score;$('#correct').textContent=game.correct;
  const remaining=game.deadline===null?'不限时':Math.max(0,Math.ceil((game.deadline-Date.now())/1000))+' 秒';$('#clock').textContent=game.status==='paused'?'已暂停':remaining;
  $('#rule').textContent=`「${game.config.char}」${game.config.cycle?' · 第 '+game.position+' 字':' · 不限位置'}${game.config.length?' · '+game.config.length+' 言':''}`;
  const life=$('#lives');if(life)life.textContent='剩余机会 '+(3-game.errors)+' / 3';
  const says=$('#opponent-says');if(says){const last=game.events.at(-1),reply=game.events.filter(e=>e.kind==='opponent').at(-1);says.textContent=last?.kind==='wrong'?'莫急，再想想。':reply?'好句！我接「'+reply.row.text+'」。轮到你了。':opponents[game.config.opponent].intro;}
 }
 function verse(row){return esc(row.text).split(esc(game?.config.char||'月')).join(`<mark>${esc(game?.config.char||'月')}</mark>`)}
 function rowHTML(row,index,prefix='event'){
  const refs=row.refs||[];return `<div class="game-verse">${verse(row)}</div><small>${refs.map(r=>`<a href="${link('poem/?id='+encodeURIComponent(r.uid)+'&amp;q='+encodeURIComponent(row.text))}">${esc(r.era+' · '+r.author+'《'+r.title+'》')}</a>`).join(' ／ ')}${row.totalRefs>12?` · 全库另有 ${row.totalRefs-12} 个出处，可查句核对`:''}</small><div class="game-actions"><button class="game-btn" data-fav="${prefix}:${index}">收藏诗句</button><button class="game-btn" data-review="${prefix}:${index}">加入复习</button>${screen==="recap"?`<button class="game-btn" data-again="${index}">再练此句</button>`:""}</div>`;
 }
 function play(){screen='play';
  if(!target)nextTarget();
  if(game.status==='ended'){settle();return}
  const c=game.config,recite=c.method==='recite';
  chrome(hero(modeNames[c.mode],c.char,methods[c.method])+`<div class="play-layout"><section class="game-panel"><div class="game-score"><div><small>我的得分</small><b id="points">0</b></div><div><small>答对诗句</small><b id="correct">0</b></div><div><small>剩余时间</small><b id="clock"></b></div></div><div id="rule" class="game-kicker"></div>${c.mode==='duel'?`<div class="game-opponent">${avatar(c.opponent)}<div><strong>${opponents[c.opponent].name}</strong>　<small id="lives"></small><p id="opponent-says">${esc(game.events.filter(e=>e.kind==='opponent').slice(-1)[0]?.row.text||opponents[c.opponent].intro)}</p></div></div>`:''}<p id="game-status" class="game-status" role="status">${recite?'写一句含令字的完整分句，按原文核验。':'先回想，再完成这句诗。'}</p><div id="question"></div><form class="game-form" id="answer"><input id="game-input" aria-describedby="game-status rule" aria-label="${recite?'输入完整诗句':'输入答案'}" maxlength="100" autocomplete="off" enterkeyhint="send" placeholder="${recite?'写下你想到的诗句…':'完成题目…'}"><button class="game-btn primary" id="submit">接一句</button></form><div id="hint-box" class="game-hint" ${game.level?'':'hidden'}></div><div class="game-actions" style="margin-top:14px">${c.mode!=='duel'?'<button class="game-btn" data-action="hint">给我一点提示</button>':''}${c.mode==='free'?`<button class="game-btn" data-action="pause">${game.status==='paused'?'继续练习':'暂停'}</button>`:''}<button class="game-btn" data-action="end">结束并复盘 ↗</button></div><div id="retry-box" hidden><p>核验没有完成，已保留原输入。重试期间不接受新答。</p><button class="game-btn" data-action="retry">重试核验</button><button class="game-btn" data-action="cancel-retry">放弃本次核验</button></div></section><details class="game-log" ${innerWidth>680?'open':''}><summary>本局诗句与过程 · ${game.events.length}</summary><div id="game-events">${eventHTML()}</div></details></div>`);
  composing=false;
  $('#answer').onsubmit=e=>{e.preventDefault();if(!composing)submit()};const input=$('#game-input');input.oncompositionstart=()=>composing=true;input.oncompositionend=()=>composing=false;input.onkeydown=e=>{if(e.key==='Enter'&&(e.isComposing||composing||e.keyCode===229))e.preventDefault()};input.onfocus=()=>{if(innerWidth<=680)$('.game-log').open=false};
  question();hud();if(game.status==='paused')disableForm(true);if(game.level)showHint();
 }
 function question(){
  const q=$('#question');if(!q)return;
  if(game.config.method==='recite'){q.replaceChildren();return}
  if(!target){finish(game,'精选题已练完');settle();return}
  const chars=Array.from(target.text);
  if(game.config.method==='fill')q.innerHTML=`<p class="game-verse">${chars.map((c,i)=>i%2===1||c===game.config.char?'□':esc(c)).join('')}</p><p class="game-note">补齐方框，按顺序输入缺字，也可写出整句。</p>`;
  else{
   if(!game.tiles||game.tiles.join('')!==chars.slice().sort().join(''))game.tiles=chars.slice().sort();
   q.innerHTML=`<div class="game-tiles">${game.tiles.map((c,i)=>`<button class="game-letter" data-tile="${i}" ${selection.includes(i)?'disabled':''}>${esc(c)}</button>`).join('')}</div><div class="game-actions"><button class="game-btn" data-action="undo">撤销一字</button><button class="game-btn" data-action="clear">清空</button></div>`;$('#game-input').readOnly=true;
  }
 }
 function eventHTML(){return game.events.slice().map((e,i)=>`<article class="game-line"><div class="game-row"><small>${kinds[e.kind]}</small><strong>${e.points?'+'+e.points+' 分':''}</strong></div>${e.row?rowHTML(e.row,i):`<p>${esc(e.text||'')}</p><small>${esc(e.message||'')}</small>${e.kind==='unknown'?`<button class="game-btn" data-pending="${i}">留到待核对</button>`:''}`}</article>`).reverse().join('')||'<p class="muted">第一句，等你想起。</p>'}
 function updateEvents(){const el=$('#game-events');if(el){el.innerHTML=eventHTML();$('.game-log summary').textContent='本局诗句与过程 · '+game.events.length}}
 function showHint(){
  const box=$('#hint-box');if(!target){status('本轮暂没有可提示的精选句，仍可背诵其他句子。');return}
  const l=game.level,p=target.refs[0];box.hidden=!l;box.textContent=[null,p.era+' · '+p.author,'《'+p.title+'》',Array.from(target.text).slice(0,2).join('')+'□'.repeat(Math.max(0,Array.from(target.text).length-2))][l]||'';
  const btn=$('[data-action=hint]');if(btn)btn.textContent=['给我一点提示','下一条提示 · 答对 8 分','提示前两字 · 答对 5 分','查看答案 · 0 分'][l]||'给我一点提示';
 }
 function disableForm(yes){$('#game-input')?.toggleAttribute('disabled',yes);$('#submit')?.toggleAttribute('disabled',yes);for(const el of root.querySelectorAll('[data-tile],[data-action=hint]'))el.disabled=yes||(el.dataset.tile!==undefined&&selection.includes(Number(el.dataset.tile)))}
 async function submit(resubmit=false){
  if(busy||game?.status!=='active')return;if(retry&&!resubmit)return status('请先重试或放弃上次未完成的核验。',true);
  if(!resubmit&&advanceClock(game,Date.now())){remember();if(game.status==='ended'){settle();return}hud();}
  let input=resubmit?retry.input:$('#game-input').value.trim(),at=resubmit?retry.at:Date.now();if(!input)return status('请先写一句诗。');
  if(!resubmit&&game.config.method==='fill'&&target){const chars=Array.from(target.text),missing=chars.filter((c,i)=>i%2===1||c===game.config.char);if(Array.from(normalize(input)).length===missing.length){const supplied=Array.from(normalize(input));input=chars.map((c,i)=>(i%2===1||c===game.config.char)?supplied.shift():c).join('')}}
  game.pending={input,at};remember();busy=true;disableForm(true);status('正在核对原文…');const ticket=generation;
  try{
   const r=await judge(input,game);if(ticket!==generation)return;
   if(r.status==='unknown'&&cat?.rows.some(row=>row.text.startsWith(normalize(input))&&row.text!==normalize(input))){r.status='invalid';r.message='这句还没有写完整，请补全后再试。'}
   if(r.status==='valid'&&game.config.method==='fill'&&target){const a=Array.from(target.text),b=Array.from(r.row.text);if(a.length!==b.length||a.some((c,i)=>i%2===0&&c!==game.config.char&&c!==b[i])){r.status='invalid';r.message='请根据已展示的字补齐空缺。';r.input=input}}
   if(r.status==='invalid'&&game.config.method!=='recite'&&target){r.row=target;if(!data.review.some(row=>row.text===target.text)&&data.review.length<400)data.review.push(target);}
   if(r.status==='empty'){game.pending=retry=null;remember();$('#retry-box').hidden=true;status(r.message,true);return}const result=answer(game,r,at);retry=null;game.pending=null;$('#retry-box').hidden=true;
   if(result.status==='valid'||result.status==='win'){
    if(game.config.mode==='duel'&&game.status==='active')game.deadline=Date.now()+opponents[game.config.opponent].seconds*1000;
    speak(result.status==='win'?'win':'right');status('答对了，+'+result.points+' 分。');target=null;game.tiles=null;nextTarget();$('#game-input').value='';selection=[];question();if(screen!=='play')return;$('#hint-box').hidden=true;if($('[data-action=hint]'))$('[data-action=hint]').textContent='给我一点提示';
   }else if(result.status==='repeat')status('这句本局已用过，不重复计分。',true);
   else if(result.status==='unknown')status(r.message,true);
   else if(result.status==='invalid'){speak('wrong');status(r.message+(game.config.mode==='duel'?' 失误一次，还可继续。':''),true)}
   else if(result.status==='late')status('提交时本回合已截止。',true);
   remember();hud();updateEvents();if(game.status==='ended')settle();
  }catch(e){if(ticket===generation&&screen==='play'){retry={input,at};game.pending=retry;remember();$('#retry-box').hidden=false;status(e.message+'，本次未作答错处理。',true)}}
  finally{if(ticket===generation){busy=false;if(screen==='play'&&!retry&&game.status==='active')disableForm(false)}}
 }
 function recap(){
  const c=game.config,s=statistics(data),best=s.records[ruleKey(c)],daily=s.daily[game.day];
  const byKind=k=>game.events.filter(e=>e.kind===k);
  let title,detail;
  if(c.mode==='free'){
   title=`独立接出 ${game.independent} 句`;
   detail=`借助提示 ${byKind('hint').length} 句 · 看过答案 ${byKind('reveal').length} 句 · 待核对 ${byKind('unknown').length} 句。可从回顾中选择一句再练。`;
  }else if(c.mode==='timed'){
   title=`${c.seconds} 秒 · ${game.score} 分`;
   detail='同规则纪录 '+(best?best.score+' 分':'暂无')+(game.reason==='主动结束'?' · 提前结束不计纪录':'');
  }else if(c.mode==='daily'){
   title=game.day+' · '+(game.reason==='主动结束'?'主动结束，不计打卡':'今日挑战完成');
   detail=`首局 ${daily?daily.first.score+' 分':'暂无'} · 最佳 ${daily?daily.best.score+' 分':'暂无'} · 连续打卡 ${s.streak} 天`;
  }else{
   const last=game.events.at(-1);
   title=game.reason.includes('你赢了')?'你获胜了':game.reason.includes('对手胜')?'对手获胜':'对局已结束';
   detail=last?'最后一回合 · '+(last.row?.text||last.text||last.message||game.reason):'本局尚未接句';
  }
  return `<section class="recap" data-recap="${c.mode}"><h2>${esc(title)}</h2><p>${esc(detail)}</p></section>`;
 }
 function settle(){if(!data.history.some(h=>h.id===game.id)){record(data,game);save()}screen='recap';generation++;busy=false;retry=null;
  const badge=statistics(data).badges;
  chrome(hero(game.reason,game.config.char,'这一局，遇见了哪些好句？')+recap()+`<section class="game-panel"><div class="game-score"><div><small>本局积分</small><b>${game.score}</b></div><div><small>正确诗句</small><b>${game.correct}</b></div><div><small>独立答出</small><b>${game.independent}</b></div></div><p>${modeNames[game.config.mode]} · ${methods[game.config.method]} · ${esc(game.day)}</p>${game.config.mode==='duel'?`<div class="game-opponent">${avatar(game.config.opponent)}<p>${esc(opponents[game.config.opponent].name)} · ${game.reason.includes('你赢了')?'在下才疏，甘拜下风。':'承让了，期待下回再会。'}</p></div>`:''}<p>借助提示答对 ${game.events.filter(e=>e.kind==="hint").length} 句，对手答出 ${game.events.filter(e=>e.kind==='opponent').length} 句。</p><div class="game-actions">${badge.map(b=>'<span class="game-badge">'+b+'</span>').join('')}</div><div class="game-actions" style="margin-top:18px"><button class="game-btn primary" data-mode="${game.config.mode}">再来一局</button><button class="game-btn" data-action="share">复制文字成绩</button><button class="game-btn" data-action="poster">保存成绩海报</button><button class="game-btn" data-action="records">我的记录</button></div></section><h2>本局回顾</h2>${eventHTML()}`);
 }
 function records(){screen='records';generation++;busy=false;const s=statistics(data);
  chrome(hero('温故，亦有新知。','诗','把喜欢的句子留下，把未熟的句子再练一遍。')+`<section class="game-panel"><h2>练习足迹</h2><p>${data.history.length+(data.archive||[]).length} 局记录 · 答对 ${s.correct} 句 · 独立掌握 ${s.unique} 个不同分句 · 连续每日挑战 ${s.streak} 天</p><p class="game-note">保存最近 100 局详情及最多 5000 局独答摘要、400 条复习、200 条待核对。主动结束的计时挑战不参与个人纪录。数据仅存本机。</p><div class="game-actions">${s.badges.map(b=>'<span class="game-badge">'+b+'</span>').join('')||'完成一局，留下第一个足迹。'}</div><h3>各令字独答</h3><p>${Object.entries(s.mastered).map(([c,rows])=>esc(c)+' '+rows.size+' 句').join(' ／ ')||'尚无记录'}</p><details><summary>个人纪录 · 按规则分开</summary>${Object.values(s.records).map(g=>`<p>${modeNames[g.config.mode]} · ${methods[g.config.method]} · ${g.config.mode==='duel'?opponents[g.config.opponent].name:g.config.mode==='free'?'不限时':g.config.seconds+' 秒'} · ${g.config.length||'不限'}字 · ${g.config.cycle?'位置循环':'不限位置'} — ${g.score} 分</p>`).join('')||'<p>尚无纪录</p>'}</details><details><summary>每日首局与最佳</summary>${Object.entries(s.daily).reverse().map(([day,d])=>`<p>${day} · 首局 ${d.first.score} 分 · 最佳 ${d.best.score} 分</p>`).join('')||'<p>尚无每日挑战</p>'}</details></section><section class="game-panel"><h2>复习与错题</h2>${data.review.map((r,i)=>`<article class="game-line">${rowHTML(r,i,'review')}<button class="game-btn" data-practice="${i}">重新练习</button> <button class="game-btn" data-remove-review="${i}">移除</button></article>`).join('')||'<p class="muted">在复盘中把提示后答出的句子或对手好句加入这里。</p>'}</section><section class="game-panel"><h2>待核对</h2><p class="game-note">原输入尚未确认为诗句，可以到查诗工具自行核对。</p>${data.pending.map((p,i)=>`<p>${esc(p.text)} <a href="${link('search/?q='+encodeURIComponent(p.text))}">查出处</a> <button class="game-btn" data-remove-pending="${i}">删除</button></p>`).join('')||'<p>没有待核对的输入。</p>'}</section><section class="game-panel"><h2>历史场次</h2>${data.history.slice().reverse().map(g=>`<p><button class="game-btn" data-history="${esc(g.id)}">${esc(g.day)} · ${modeNames[g.config.mode]} · ${esc(g.config.char)} · ${g.score} 分</button></p>`).join('')||'<p>还没有已结束的场次。</p>'}</section><section class="game-panel"><h2>备份与恢复</h2><p>练习与三类收藏一起导出。导入前会预览差异，已有冲突项保留本地版本。</p><label class="game-check"><input type="checkbox" id="include-pending">导出中包含待核对的原输入</label><div class="game-actions" style="margin-top:14px"><button class="game-btn" data-action="export">导出备份</button><label class="game-btn">选择备份文件<input id="backup-file" type="file" accept="application/json,.json" hidden></label><button class="game-btn danger" data-action="clear-records">清除练习记录</button></div><p id="game-status" role="status"></p></section>`);
  $('#backup-file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{
   if(f.size>8*1024*1024)throw Error('文件超过 8 MiB');const raw=await f.text(),p=previewImport(raw,data),favorites=loadFavorites(),fp=previewBackup(JSON.stringify(p.favorites),favorites);if(fp.over||p.invalid||fp.invalid||p.over)throw Error(`练习新增 ${p.added}、重复 ${p.duplicates}、冲突 ${p.conflicts}、无效 ${p.invalid}、超限 ${p.over}。收藏新增 ${fp.next.length-favorites.length}、重复 ${fp.same}、冲突 ${fp.conflicts}、无效 ${fp.invalid}、超限 ${fp.over}。请先处理无效或超限项。`);
   backupPreview={data:p.data,favorites:fp.next,originalFavorites:JSON.stringify(favorites),originalData:JSON.stringify(data)};
   dialog('导入前确认',`<p>练习新增 ${p.added} 项，重复 ${p.duplicates} 项，冲突 ${p.conflicts} 项，无效 ${p.invalid} 项，超限 0 项。</p><p>收藏新增 ${fp.next.length-favorites.length} 项，超限 0 项，合并后 ${fp.next.length} 项，重复 ${fp.same} 项，冲突 ${fp.conflicts} 项，无效 ${fp.invalid} 项。冲突保留本机内容。</p>`,()=>{try{if(JSON.stringify(loadFavorites())!==backupPreview.originalFavorites||JSON.stringify(loadData())!==backupPreview.originalData)throw Error('记录已变化，请重新选择文件预览');commitImport(backupPreview.data,backupPreview.favorites);data=backupPreview.data;game=data.current;document.querySelector('.favorite-count').textContent=backupPreview.favorites.length;records();}catch(error){status(error.message||'写入失败，未完成导入。原数据已尝试恢复。',true)}})
  }catch(e){status(e.message,true)}};
 }
 function findRow(value){const [prefix,index]=value.split(':');return prefix==='review'?data.review[Number(index)]:game.events[Number(index)]?.row}
 async function favorite(row){if(!validRow(row))return;const p=row.refs[0],items=loadFavorites(),key='line:'+p.uid+':'+row.text;if(items.some(i=>i.key===key))return dialog('已经收藏','<p>这句诗已经在本机收藏里。</p>');if(items.length>=200)return dialog('收藏已满','<p>请先整理收藏再加入。</p>');const m=await manifest();const item={key,label:row.text,uid:p.uid,context:p.author+'《'+p.title+'》',source:p.path?sourceURL({...p,revision:m.revision}):undefined};if(saveFavorites([...items,item])){const count=document.querySelector('.favorite-count');if(count)count.textContent=items.length+1;dialog('已收藏','<p>可以从网站上方的收藏入口查看。</p>')}else dialog('未能保存','<p>浏览器暂时不能写入收藏。</p>')}
 function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
 root.addEventListener('click',async e=>{
  const btn=e.target.closest('button');if(!btn)return;btn.focus({preventScroll:true});
  try{
   if(btn.dataset.mode){const preset=screen==='recap'?game.config:{method:btn.dataset.method||'recite'};if(data.current)return dialog('开始新一局？','<p>上次进行中的场次将结束。也可以回首页恢复。</p>',()=>{game=data.current;finish(game,'主动结束');record(data,game);save();setup(btn.dataset.mode,preset)});return setup(btn.dataset.mode,preset)}
   if(btn.dataset.letter){$('#setup').char.value=btn.dataset.letter;return}
   if(btn.dataset.tile!==undefined){selection.push(Number(btn.dataset.tile));$('#game-input').value=selection.map(i=>game.tiles[i]).join('');question();return}
   if(btn.dataset.fav)return await favorite(findRow(btn.dataset.fav));
   if(btn.dataset.review){const row=findRow(btn.dataset.review);if(!validRow(row))return;if(!data.review.some(r=>r.text===row.text)){if(data.review.length>=400)return dialog('复习本已满','<p>请先移除已掌握的句子。</p>');data.review.push(row);save()}if(unsaved)return dialog('仅本页可用','<p>浏览器未能保存这条复习记录。</p>');dialog('已加入复习','<p>在“我的记录”中可以再次练习。</p>');return}
   if(btn.dataset.pending!==undefined){const text=game.events[Number(btn.dataset.pending)].text;if(!data.pending.some(p=>p.text===text)){if(data.pending.length>=200)return dialog('待核对已满','<p>请先整理已有记录。</p>');data.pending.push({text,day:game.day});save()}if(unsaved)return dialog('仅本页可用','<p>浏览器未能保存这条待核对记录。</p>');return dialog('已留下原输入','<p>原输入保存在“待核对”，可查出处或删除。</p>')}
   if(btn.dataset.removeReview!==undefined){data.review.splice(Number(btn.dataset.removeReview),1);save();return records()}
   if(btn.dataset.removePending!==undefined){data.pending.splice(Number(btn.dataset.removePending),1);save();return records()}
   if(btn.dataset.practice!==undefined||btn.dataset.again!==undefined){const r=btn.dataset.again!==undefined?game.events[Number(btn.dataset.again)].row:data.review[Number(btn.dataset.practice)];if(!validRow(r))return;
   const begin=()=>{const c=Array.from(r.text)[0];if(data.current){finish(data.current,'主动结束');record(data,data.current)}history.replaceState({...history.state,gameReturn:null},String(),link("feihua/play/"));game=newGame({char:c,method:'fill',mode:'free'});game.lesson=[r];game.reviewOnly=true;target=null;remember();play()};if(data.current)return dialog('开始一题复习？','<p>正在进行的一局将结束并保存回顾。</p>',begin);return begin()}
   if(btn.dataset.history){history.replaceState({...history.state,gameReturn:null},'',link('feihua/play/'));game=structuredClone(data.history.find(g=>g.id===btn.dataset.history));return settle()}
   const action=btn.dataset.action;if(!action)return;
   if(action==='home'){history.replaceState({...history.state,gameReturn:null},'',link('feihua/play/'));return home()}
   if(action==='records'){history.replaceState({...history.state,gameReturn:null},'',link('feihua/play/?view=records'));return records()}
   if(action==='resume')return await resume();
   if(action==='random'){const c=await getCatalog(),counts=new Map();for(const r of c.rows)for(const ch of new Set(r.text))counts.set(ch,(counts.get(ch)||0)+1);const f=new FormData($('#setup')),length=Number(f.get('length')),cycle=f.get('cycle')==='on',level=$('#letter-difficulty').value,chars=[...counts].filter(([ch,n])=>/^\p{Script=Han}$/u.test(ch)&&(level==='all'||level==='easy'&&n>=100||level==='normal'&&n>=40&&n<100||level==='hard'&&n<40)).map(([c])=>c).filter(ch=>{const rows=c.rows.filter(r=>r.text.includes(ch)&&(!length||Array.from(r.text).length===length));return rows.length&&(!cycle||length&&canCycle(rows,ch,length))});if(!chars.length)return status('这个难度暂无满足当前规则的字，请调整字数或位置。',true);$('#setup').char.value=chars[Math.floor(Math.random()*chars.length)];status('已按难度与当前规则抽取令字。');return}
   if(action==='help')return dialog('一局怎么玩',`<p>令字要出现在完整分句中。可提交带标点的一联，每次只给首个新命中计分。同句简繁、多个出处都不能重复换分。</p><p>独答得 10 分，提示按朝代作者、篇名、部分字分为 8、5、2 分。每连续独答 5 句额外加 10 分。揭晓 0 分。</p><p>对手从有限储备接句，双方不能重复。明确答错和超时扣机会，待核对不扣，计时继续。没有证据时不把异文直接判错。</p><p>只在本机保存。累计统计以保留的场次与独答摘要为依据。每日挑战按北京时间更新，本机时钟变更会影响计时。请在换设备前导出。</p>`);
   if(action==='pause'){if(busy||retry)return status('请先完成本次核验。');game.status=game.status==='paused'?'active':'paused';remember();play();return}
   if(action==='end'&&busy)return status('请先完成本次核验。');
   if(action==='end')return dialog('结束这一局？','<p>将保存本局回顾。提前结束的计时挑战不参与每日首局或最佳成绩。</p>',()=>{finish(game,game.config.mode==='free'?'练习完成':'主动结束');settle()});
   if(action==='undo'||action==='clear'){selection=action==='clear'?[]:selection.slice(0,-1);$('#game-input').value=selection.map(i=>game.tiles[i]).join('');question();return}
   if(action==='hint'){
    if(busy||retry||game.status!=='active')return;if(!target)return status('这个位置暂没有可提示的精选句，你仍可背出其他句子。');
    if(advanceClock(game,Date.now())){remember();if(game.status==='ended')return settle()}
    const level=hint(game);if(level===4){answer(game,{status:'valid',row:target},Date.now());status('答案为「'+target.text+'」，本句不计分。');target=null;game.tiles=null;nextTarget();selection=[];$('#game-input').value='';$('#hint-box').hidden=true;question();const button=$('[data-action=hint]');if(button)button.textContent='给我一点提示'}else showHint();remember();hud();updateEvents();return;
   }
   if(action==='retry')return submit(true);if(action==='cancel-retry'){if(busy)return;retry=null;game.pending=null;advanceClock(game,Date.now());remember();if(game.status==='ended')return settle();$('#retry-box').hidden=true;disableForm(false);status('本次核验已放弃，可以继续。');return}
   if(action==='share'){const text=`诗间飞花令 · ${game.config.char}\n${modeNames[game.config.mode]} · ${methods[game.config.method]}\n${game.correct} 句，${game.score} 分\n${link('feihua/play/')}`;try{await navigator.clipboard.writeText(text);dialog('已复制','<p>可以粘贴到你想分享的地方。</p>')}catch{dialog('复制成绩',`<textarea readonly>${esc(text)}</textarea><p>可以选中文字后复制。</p>`)}return}
   if(action==='poster'){const canvas=await poster(game),d=dialog('成绩海报','<p>长按图片或点击保存。二维码只含公开的雅集入口。</p><div id="poster-preview"></div><button class="game-btn primary" id="poster-download">保存 PNG</button>');d.querySelector('#poster-preview').append(canvas);d.querySelector('#poster-download').onclick=()=>canvas.toBlob(blob=>download(blob,'诗间飞花令-'+game.day+'.png'));return}
   if(action==='export'){const gameData=structuredClone(data);gameData.current=null;if(!$('#include-pending').checked){gameData.pending=[];for(const g of gameData.history)g.events=g.events.filter(e=>e.kind!=='unknown');}download(new Blob([JSON.stringify({version:2,game:gameData,items:loadFavorites()})],{type:'application/json'}),'诗间备份-'+beijingDay()+'.json');status('已生成备份，待核对原输入按你的选择处理。');return}
   if(action==='clear-records')return dialog('清除练习记录？','<p>将清除本机练习、未完成的对局、复习与待核对。收藏和名字对比仍保留。可先导出备份。</p>',()=>{data=blank();game=null;save();records()});
  }catch(error){if($('#game-status'))status(error.message,true);else dialog('操作没有完成',`<p>${esc(error.message)}</p>`)}
 });
 async function resume(){
   if(!data.current||busy)return;
   const ticket=generation,current=data.current;
   busy=true;
   try{
     const catalogue=await getCatalog();
     if(ticket!==generation||data.current!==current)return;
     game=current;target=null;retry=game.pending||null;
     if(game.revision&&catalogue.revision!==game.revision){
       return dialog('题库已更新','<p>上局仍保留记录，可以结束复盘后开新局。</p>',()=>{finish(game,'题库更新');settle()});
     }
     if(!retry)advanceClock(game,Date.now());
     play();
     if(retry&&$('#retry-box')){$('#retry-box').hidden=false;$('#game-input').value=retry.input;disableForm(true)}
   }finally{busy=false}
 }
 function tick(){if(screen!=='play'||busy||retry||game?.status!=='active')return;const changed=advanceClock(game,Date.now());if(changed){remember();if(game.status==='ended')return settle();status('本回合超时，请再试一句。',true)}hud();if(sound&&game.deadline&&Math.ceil((game.deadline-Date.now())/1000)===5)speak('tick')}
 setInterval(tick,1000);window.addEventListener('storage',e=>{if(e.key==='shijian:practice:v1'){data=loadData();game=data.current;home()}});window.addEventListener('pagehide',remember);window.addEventListener('visibilitychange',()=>{tick();remember()});window.visualViewport?.addEventListener('resize',()=>root.classList.toggle('keyboard-open',innerWidth<680&&window.visualViewport.height<530));
 const back=history.state?.gameReturn;
 const prior=back?.screen==='recap'&&data.history.find(g=>g.id===back.id);
 if(back)history.replaceState({...history.state,gameReturn:null},'');
 if(prior){game=structuredClone(prior);settle()}
 else if(back?.screen==='records'||!back&&new URLSearchParams(location.search).get('view')==='records')records();
 else {
   home();
   if(back?.screen==='play'&&data.current?.id===back.id){
     try{await resume();if($('.game-log'))$('.game-log').open=back.log;
     }catch{/* Keep the visible resume control for offline retries. */}
   }
 }
 if(back){[...root.querySelectorAll('a')].find(a=>a.href===back.href)?.focus({preventScroll:true});scrollTo(0,back.y)}
 window.addEventListener('pageshow',e=>{if(e.persisted)tick()});
}
