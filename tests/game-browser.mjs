import { chromium } from 'playwright';
import { createServer } from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const root=path.resolve(import.meta.dirname,'../dist');
const output=path.resolve(import.meta.dirname,'../test-results');fs.mkdirSync(output,{recursive:true});
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.bin':'application/octet-stream','.txt':'text/plain'};
const server=createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');
  if(!url.pathname.startsWith('/chinese-poetry-tools/')){res.writeHead(404).end();return;}
  let file=path.resolve(root,'.'+decodeURIComponent(url.pathname.slice('/chinese-poetry-tools'.length)));
  if(!file.startsWith(root+path.sep)&&file!==root){res.writeHead(403).end();return;}
  if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');
  if(!fs.existsSync(file)){res.writeHead(404).end();return;}
  res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res);
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base=`http://127.0.0.1:${server.address().port}/chinese-poetry-tools/`;
let browser;
try {
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{})});
 const p=await browser.newPage({viewport:{width:1280,height:900}});p.setDefaultTimeout(15000);const errors=[];p.on('pageerror',e=>errors.push(e.message));
 const open=async mode=>{await p.goto(base+'feihua/play/');if(mode==='free')await p.click('[data-mode=free][data-method=recite]');else {await p.click('[data-mode='+mode+']')}await p.click('#start');await p.locator('#answer').waitFor()};
 const clear=async()=>{await p.goto(base+'feihua/play/?view=records');await p.click('[data-action=clear-records]');await p.click('#dialog-ok')};
 const say=async text=>{await p.fill('#game-input',text);await p.click('#submit');await p.waitForFunction(()=>!document.querySelector('#submit')?.disabled)};
 await open('free');await say('明月松間照，清泉石上流');assert.equal(await p.innerText('#points'),'10');await say('明月松间照');assert.match(await p.innerText('#game-status'),/已用过/);assert.equal(await p.innerText('#points'),'10');
 await p.click('[data-action=hint]');await p.click('[data-action=hint]');await say('海上生明月');assert.equal(await p.innerText('#points'),'15');
 await p.screenshot({path:path.join(output,'game-desktop.png'),fullPage:true});
 await p.click('[data-action=end]');await p.click('#dialog-ok');await p.getByText('本局回顾',{exact:true}).waitFor();await p.locator('[data-fav]').first().click();await p.click('#dialog-ok');
 await p.locator('[data-review]').first().click();await p.click('#dialog-ok');await p.locator('[data-action=records]').first().click();await p.getByRole('heading',{name:'复习与错题',exact:true}).waitFor();
 // A page reload must keep completed history and allow a review question.
 await p.goto(base+'feihua/play/?view=records');const reviewText=await p.evaluate(()=>JSON.parse(localStorage.getItem('shijian:practice:v1')).review[0].text);await p.locator('[data-practice]').first().click();await p.locator('#question').waitFor();await say(reviewText);await p.getByText('精选题已练完',{exact:true}).waitFor();
 // A clean context starts the tile path without discarding a current session.
 await clear();await p.goto(base+'feihua/play/');await p.click('[data-mode=free][data-method=recite]');await p.selectOption('[name=method]','tiles');await p.click('#start');await p.locator('[data-tile]').first().waitFor();await p.click('[data-tile="0"]');assert.equal(Array.from(await p.inputValue('#game-input')).length,1);await p.click('#submit');await p.waitForFunction(()=>!document.querySelector('#submit')?.disabled);assert.ok(await p.locator('[data-tile=\"0\"]').isDisabled());await p.click('[data-action=undo]');assert.equal(await p.inputValue('#game-input'),'');
 // Normal timed and daily rounds restore their original deadline.
 await clear();await open('timed');const deadline=await p.evaluate(()=>JSON.parse(localStorage.getItem('shijian:practice:v1')).current.deadline);await p.reload();await p.click('[data-action=resume]');await p.locator('#clock').waitFor();assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('shijian:practice:v1')).current.deadline),deadline);
 await clear();await open('duel');await say('明月松间照');await p.locator('#game-events').getByText('对手答出',{exact:true}).waitFor();assert.match(await p.innerText('#opponent-says'),/我接/);
 for(const text of ['没有这个令字','测试错误','春风又绿江南岸']){if(await p.locator('#submit').count())await say(text)}await p.getByText('三次失误，对手胜',{exact:true}).waitFor();
 await p.click('[data-action=poster]');await p.locator('#poster-preview canvas').waitFor();assert.equal(await p.locator('#poster-preview canvas').getAttribute('width'),'900');fs.writeFileSync(path.join(output,'game-poster-canvas.png'),Buffer.from((await p.locator('#poster-preview canvas').evaluate(c=>c.toDataURL())).split(',')[1],'base64'));await p.screenshot({path:path.join(output,'game-poster.png'),fullPage:true});await p.click('#dialog-ok');
 for(const width of [320,360,768,1280]){await p.setViewportSize({width,height:850});await p.goto(base+'feihua/play/');assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'home '+width);await p.click('[data-mode=free][data-method=recite]');await p.click('#start');await p.locator('#answer').waitFor();assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'play '+width);if(width===360)await p.screenshot({path:path.join(output,'game-mobile.png'),fullPage:true});await clear()}

 await clear();await p.goto(base+'feihua/play/');await p.click('[data-mode=free][data-method=recite]');await p.selectOption('[name=length]','5');await p.check('[name=cycle]');await p.click('#start');await p.locator('#answer').waitFor();
 for(const text of ['月出惊山鸟','明月松间照','江清月近人','山衔好月来','海上生明月'])await say(text);
 assert.match(await p.innerText('#rule'),/第 1 字/);assert.equal(await p.innerText('#points'),'60');
 // Daily records retain first and best after retry, including deadline expiry in another tab.
 await clear();await p.clock.install({time:new Date('2026-12-12T12:00:00Z')});await open('daily');await p.clock.fastForward(181000);await p.getByText('本局回顾',{exact:true}).waitFor();await p.click('[data-action=records]');await p.getByText('每日首局与最佳',{exact:true}).click();await p.getByText(/首局 0 分 · 最佳 0 分/).waitFor();
 await clear();await open('free');await p.route((/\/data\/game\/\d+\.json/),r=>r.abort());await p.fill('#game-input','明月松间照');await p.click('#submit');await p.locator('#retry-box:not([hidden])').waitFor();assert.equal(await p.innerText('#points'),'0');await p.unroute((/\/data\/game\/\d+\.json/));await p.click('[data-action=retry]');await p.waitForFunction(()=>document.querySelector('#points')?.textContent==='10');
 // A failed write must not change the records or favorites that the user had before import.
 await p.click('[data-action=end]');await p.click('#dialog-ok');await p.click('[data-action=records]');
 const before=await p.evaluate(()=>localStorage.getItem('shijian:practice:v1'));
 await p.setInputFiles('#backup-file',{name:'broken.json',mimeType:'application/json',buffer:Buffer.from('{broken')});await p.waitForFunction(()=>document.querySelector('#game-status').textContent.length>0);assert.equal(await p.evaluate(()=>localStorage.getItem('shijian:practice:v1')),before);

 await p.goto(base+'feihua/play/');await p.click('[data-mode=free][data-method=recite]');await p.click('#start');await p.locator('#answer').waitFor();await say('明月松间照');
 const currentId=await p.evaluate(()=>JSON.parse(localStorage.getItem('shijian:practice:v1')).current.id);
 await p.click('[data-action=records]');await p.locator('[data-history]').first().click();await p.reload();await p.click('[data-action=resume]');await p.locator('#answer').waitFor();assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('shijian:practice:v1')).current.id),currentId);

 await p.fill('#game-input','海上生明月');await p.dispatchEvent('#game-input','compositionstart');await p.press('#game-input','Enter');assert.equal(await p.innerText('#points'),'10');await p.dispatchEvent('#game-input','compositionend');await p.click('#submit');await p.waitForFunction(()=>document.querySelector('#points')?.textContent==='20');
 // Refresh while a verdict is outstanding. The original submission is the
 // only attempt that may complete, even after the deadline.
 await clear();await open('timed');
 const shard=/\/data\/game\/\d+\.json/;
 let release;const hold=new Promise(r=>{release=r});
 await p.route(shard,async route=>{await hold;await route.abort().catch(()=>{})});
 const sent=p.waitForRequest(shard);
 await p.fill('#game-input','明月松间照');await p.click('#submit');await sent;
 const pending=await p.evaluate(()=>JSON.parse(localStorage.getItem('shijian:practice:v1')).current.pending);
 release();await p.unroute(shard);
 assert.equal(pending?.input,'明月松间照');
 await p.reload();await p.click('[data-action=resume]');await p.locator('[data-action=retry]').waitFor();
 await p.evaluate(()=>{const real=Date.now();Date.now=()=>real+360000});
 await p.click('[data-action=retry]');await p.locator('[data-recap=timed]').waitFor();
 const finished=await p.evaluate(()=>JSON.parse(localStorage.getItem('shijian:practice:v1')).history);
 assert.equal(finished.length,1);assert.equal(finished[0].score,10);
 assert.deepEqual(errors,[]);console.log('Game browser paths passed');
} finally {await browser?.close();server.close()}
