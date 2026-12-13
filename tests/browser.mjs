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
let browser, activePage;
try{
  browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{})});
  const context=await browser.newContext({viewport:{width:1280,height:900},permissions:['clipboard-read','clipboard-write']});
  const page=await context.newPage();
  const openAdvanced=async()=>{if(!await page.locator('#naming-advanced').evaluate(e=>e.open))await page.locator('#naming-advanced>summary').click();};const submitNaming=async()=>{await page.getByRole('button',{name:'寻找名字'}).click();await page.locator('#naming-form[aria-busy=false]').waitFor();}; activePage=page;const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base);await page.locator('#home-stats strong').first().waitFor();
  await page.locator('.today').waitFor();const requests=await page.evaluate(()=>performance.getEntriesByType('resource').map(r=>r.name));assert.deepEqual(requests.filter(p=>p.includes('/data/')).map(p=>new URL(p).pathname.split('/data/')[1].split('/')[0]),['manifest.json','daily'],'home loads only manifest and daily poem');
  await page.screenshot({path:path.join(output,'home-1280.png'),fullPage:true});
  let namesFailed=false;await context.route('**/data/names.json',route=>{if(!namesFailed){namesFailed=true;return route.fulfill({status:503,body:'unavailable'});}return route.continue();});
  await page.goto(base+'naming/');await page.getByRole('button',{name:'重新加载',exact:true}).click();await page.locator('.name-card').first().waitFor();await context.unroute('**/data/names.json');
  const published = JSON.parse(fs.readFileSync(path.join(root,'data/names.json')));
  const feminineCount = published.filter(n=>n.genders.includes('feminine')).length;
  const clearCount = published.filter(n=>n.name.includes('清')).length;
  const recommended=page.locator('#naming-results');
  const firstNames=await recommended.locator('h3').allTextContents();
  await submitNaming();
  await page.waitForFunction(()=>document.querySelector('#recommended-summary').textContent.includes('第 1 批'));
  assert.deepEqual(await recommended.locator('h3').allTextContents(),firstNames,'same query remains stable');
  await page.locator('#naming-pagination [data-batch=next]').focus();await page.keyboard.press('Enter');
  await page.waitForFunction(()=>document.querySelector('#recommended-summary').textContent.includes('第 2 批'));
  const secondNames=await recommended.locator('h3').allTextContents();assert.ok(secondNames.every(n=>!firstNames.includes(n)));
  assert.equal(await page.locator('#naming-pagination').evaluate(e=>e.contains(document.activeElement)),true,'batch redraw retains keyboard focus');
  await page.locator('#naming-pagination [data-batch=prev]').click();
  assert.deepEqual(await recommended.locator('h3').allTextContents(),firstNames,'returning to an old batch preserves its order');
  await page.getByPlaceholder('例如：陈').fill('陈');await openAdvanced();await page.locator('input[name=include]').fill('清');await submitNaming();
  await page.waitForFunction(()=>document.querySelector('.name-card h3')?.textContent.startsWith('陈')&&document.querySelector('.name-card h3')?.textContent.includes('清'));
  const fullName=await page.locator('.name-card h3').first().textContent();await page.getByRole('button',{name:'复制',exact:true}).first().click();assert.ok((await page.evaluate(()=>navigator.clipboard.readText())).includes(fullName));
  await page.getByRole('button',{name:'收藏',exact:true}).first().click();assert.equal(await page.locator('.favorite-count').innerText(),'1');
  await page.reload();await page.locator('.name-card').first().waitFor();assert.equal(await page.locator('.favorite-count').innerText(),'1');
  await page.locator('#open-favorites').click();await page.getByText('保存时的解释',{exact:true}).click();assert.ok((await page.locator('.saved-explanation').innerText()).includes('明确条件：全部满足'));await page.goBack();await page.locator('.name-card').first().waitFor();
  await page.locator('.evidence>summary').first().click();
  assert.ok((await page.locator('.extraction').first().innerText()).includes('取字'));
  await page.getByRole('button',{name:/查看原作/}).first().click();await page.locator('.poem-text').waitFor();
  await page.getByText('对照仓库原文',{exact:true}).click();assert.ok((await page.locator('.original p').allTextContents()).length>0);await page.keyboard.press('Escape');
  assert.equal(await page.locator('dialog').isVisible(),false);
  await page.locator('#open-favorites').click();await page.getByRole('button',{name:'移除',exact:true}).first().click();await page.goBack();await page.locator('.name-card').first().waitFor();assert.equal(await page.locator('#open-favorites').evaluate(e=>e===document.activeElement),true,'favorite refresh restores focus to its opener');
  await openAdvanced();await page.locator('input[name=include]').fill('清');await page.locator('input[name=exclude]').fill('清');await submitNaming();await page.getByText('指定字也出现在避讳字中，请先调整冲突条件。').waitFor();
  await page.getByRole('button',{name:'重置条件'}).click();await page.locator('.name-card').first().waitFor();
  await openAdvanced();
  await page.locator('[name=gender]').selectOption('feminine');await submitNaming();
  await page.waitForFunction(count=>document.querySelector('#name-summary').textContent.includes(`推荐 ${count} 个`),feminineCount);
  const mainBeforeOther=await recommended.locator('h3').allTextContents();
  await page.locator('#naming-inspiration>summary').click();
  await page.waitForFunction(()=>document.querySelector('#inspiration-summary').textContent.includes('第 1 批'));
  await page.locator('#inspiration-pagination [data-batch=next]').click();
  await page.waitForFunction(()=>document.querySelector('#inspiration-summary').textContent.includes('第 2 批'));
  assert.deepEqual(await recommended.locator('h3').allTextContents(),mainBeforeOther,'other inspirations never consume the recommendation batch');
  assert.ok((await page.locator('#recommended-summary').innerText()).includes(`剩余未看 ${feminineCount-8} 个`));
  await page.locator('[name=gender]').selectOption('feminine');await page.locator('[name=style]').selectOption('elegant');await page.locator('[name=meaning]').selectOption('peace');await page.locator('[name=include]').fill('婉');
  await submitNaming();
  await page.waitForFunction(()=>document.querySelector('#name-conditions').textContent.includes('婉'));
  assert.equal(await recommended.locator('.name-card').count(),published.filter(n=>n.name.includes('婉')&&n.genders.includes('feminine')&&n.styles.includes('elegant')&&n.meanings.includes('peace')).length,'full matches are not padded');
  await page.locator('[name=include]').fill('清泉');await submitNaming();
  await page.getByText('暂无全部偏好匹配',{exact:true}).waitFor();
  assert.equal(await page.locator('#naming-inspiration').evaluate(e=>e.open),true);
  assert.equal(await page.locator('#inspiration-results .name-card').count(),1);
  await page.locator('[name=include]').fill('清');await page.locator('[name=style]').selectOption('bold');await page.locator('[name=meaning]').selectOption('integrity');await submitNaming();
  await page.waitForFunction(count=>document.querySelector('#inspiration-summary').textContent.includes(`共 ${count} 个`),clearCount);
  let advances=0;while(await page.locator('#inspiration-pagination [data-batch=next]').isEnabled()){assert.ok(advances++<4);await page.locator('#inspiration-pagination [data-batch=next]').click();}
  await page.locator('#inspiration-pagination [data-batch=restart]').click();
  await page.waitForFunction(()=>document.querySelector('#inspiration-summary').textContent.includes('第 1 批'));
  assert.ok((await page.locator('#inspiration-summary').innerText()).includes(`剩余未看 ${clearCount-8} 个`),'restart never consumes an invisible first batch');
  await page.getByRole('button',{name:'重置条件'}).click();await page.locator('.name-card').first().waitFor();await openAdvanced();
  await page.getByRole('radio',{name:'一个字',exact:true}).check();await page.locator('[name=style]').selectOption('fresh');await submitNaming();
  await page.waitForFunction(()=>document.querySelector('#name-conditions').textContent.includes('1字名'));
  assert.ok((await recommended.locator('.match-note').allTextContents()).every(t=>t.includes('清新自然：匹配')));
  assert.equal(await page.locator('[name=avoidRepeated]').isChecked(),true);
  assert.equal(await page.locator('[name=avoidHomophones]').isChecked(),true);
  await page.getByRole('button',{name:'重置条件'}).click();await page.locator('.name-card').first().waitFor();await openAdvanced();
  await page.locator('[name=surname]').fill('欧阳');await page.locator('[name=include]').fill('清泉');await submitNaming();
  await page.waitForFunction(()=>document.querySelector('.name-pinyin')?.textContent==='ōu yáng qīng quán');
  await page.locator('[name=surname]').fill('单');await page.locator('[name=surnamePinyin]').fill('shan4');await submitNaming();
  await page.waitForFunction(()=>document.querySelector('.name-pinyin')?.textContent==='shàn qīng quán');
  await page.locator('[name=elements][value=water]').check();await page.locator('[name=elementMode]').selectOption('all');await submitNaming();
  await page.waitForFunction(()=>document.querySelector('#name-conditions').textContent.includes('全部覆盖')&&document.querySelectorAll('.name-card').length===1);
  await page.locator('[name=elements][value=earth]').check();await submitNaming();await page.getByText('暂时没有这样的组合').waitFor();
  assert.equal(await page.locator('[name=elements][value=water]').isChecked(),true,'no silent relaxation');
  await page.getByRole('button',{name:'暂不限制五行'}).click();await page.locator('.name-card').first().waitFor();assert.equal(await page.locator('[name=include]').inputValue(),'清泉');
  await page.locator('[name=includePosition]').selectOption('2');await submitNaming();await page.getByText('指定字和位置超过了名字范围，请调整字数或位置。').waitFor();
  await page.getByRole('button',{name:'重置条件'}).click();await page.locator('.name-card').first().waitFor();
  // Preview never mutates active conditions or browsing history. Failure is transactional.
  await openAdvanced();
  await page.getByRole('radio',{name:'一个字',exact:true}).check();
  await page.locator('[name=gender]').selectOption('masculine');
  await page.locator('[name=style]').selectOption('elegant');
  await page.locator('[name=meaning]').selectOption('peace');
  await submitNaming();
  const advice=page.locator('[data-suggestion]').first();
  await advice.waitFor();
  assert.equal(await page.locator('[name=gender]').inputValue(),'masculine');
  const savedSummary=await page.locator('#inspiration-summary').innerText();
  const savedOther=await page.locator('#inspiration-results h3').allTextContents();
  await page.locator('[name=exclude]').fill('雨');
  assert.equal(await advice.isDisabled(),true,'edited unsubmitted form invalidates advice');
  await page.getByText('条件已修改，请先重新查询。',{exact:true}).waitFor();
  assert.deepEqual(await page.locator('#inspiration-results h3').allTextContents(),savedOther);
  await page.locator('[name=exclude]').fill('');await submitNaming();
  assert.equal(await advice.isEnabled(),true);
  await page.evaluate(()=>{const original=crypto.getRandomValues.bind(crypto);crypto.getRandomValues=(a)=>{crypto.getRandomValues=original;throw new Error('injected query failure');};});
  await advice.click();await page.getByRole('button',{name:'重试筛选',exact:true}).waitFor();
  assert.equal(await page.locator('[name=gender]').inputValue(),'masculine','failed proposal preserves form');
  assert.equal(await page.locator('#inspiration-summary').innerText(),savedSummary);
  await page.getByRole('button',{name:'重试筛选',exact:true}).focus();await page.keyboard.press('Enter');
  await page.waitForFunction(()=>document.querySelector('[name=gender]').value==='');
  assert.equal(await page.locator('[name=style]').inputValue(),'elegant');
  assert.equal(await page.locator('[name=meaning]').inputValue(),'peace');
  assert.equal(await page.locator('#name-summary').evaluate(e=>e===document.activeElement),true);
  assert.equal(await page.locator('[data-relax=include], [data-relax=exclude]').count(),0);
  await page.getByRole('button',{name:'重置条件'}).click();await page.locator('#naming-form[aria-busy=false]').waitFor();
  const builtNames=JSON.parse(fs.readFileSync(path.join(root,'data/names.json'))),oldName=builtNames.find(n=>n.name==='清泉');
  await page.evaluate(old=>localStorage.setItem('shijian:favorites:v1',JSON.stringify([old])),{key:`name:${oldName.uid}:陈清泉`,label:'陈清泉',context:'保存时的原句快照',poemId:oldName.poemId,source:`https://github.com/Murphy456/chinese-poetry-tools/blob/master/${oldName.path}`});
  await page.reload();await page.locator('.name-card').first().waitFor();await page.locator('#open-favorites').click();await page.getByText('历史收藏：保留保存时的内容，未推断姓氏或读音。').waitFor();await page.goBack();await page.locator('.name-card').first().waitFor();
  await openAdvanced();await page.locator('[name=surname]').fill('陈');await page.locator('[name=include]').fill('清泉');await submitNaming();await page.getByRole('button',{name:'取消收藏',exact:true}).waitFor();
  await openAdvanced();
  for(const width of [320,360,600,601,768,1024,1280,1506]){
    await page.setViewportSize({width,height:900});
    const metrics=await page.evaluate(()=>{
      const panel=document.querySelector('.filter-panel');
      const controls=[...panel.querySelectorAll('.surname-options input')];
      return {overflow:panel.scrollWidth-panel.clientWidth, sizes:controls.map(c=>[c.offsetWidth,c.offsetHeight,c.parentElement.offsetHeight])};
    });
    assert.ok(metrics.overflow<=1 && metrics.sizes.length===2 && metrics.sizes.every(([w,h,label])=>w>=14&&w<=22&&h<=22&&label<=56),width+JSON.stringify(metrics));
  }
  await page.setViewportSize({width:1280,height:900});
  await page.locator('[name=avoidRepeated]').uncheck();
  assert.equal(await page.locator('[name=avoidHomophones]').isChecked(),true);
  // No index, converter, worker or poem downloads should delay the popular first pages.
  const blocked=[];
  const block=route=>{blocked.push(route.request().url());return route.abort();};
  const extra=/\/(data\/|assets\/(t2cn|search-worker))/;
  await context.route(extra,block);
  await page.goto(base+'feihua/');
  for(const char of '花月春风山水云雨酒月'){
    await page.locator('[data-char="'+char+'"]').click();
    await page.locator('.line-card').first().waitFor({timeout:2000});
    const lines=await page.locator('.line-content h3').allTextContents();
    assert.equal(lines.length,20);
    assert.ok(lines.every(s=>s.includes(char)));
    const index=fs.readFileSync(path.join(root,'data/chars/'+char.codePointAt(0).toString(16)+'.bin'));
    assert.equal(Number((await page.innerText('#feihua-summary')).split('条')[0].replace(/\D/g,'')),index.readUInt32LE());
  }
  assert.deepEqual(blocked,[]);
  await context.unroute(extra,block);
  await page.getByRole('button',{name:'下一页 →'}).click();
  await page.getByText('第 2 /',{exact:false}).waitFor();
  await page.getByRole('button',{name:/查看原作/}).first().click();
  await page.locator('.poem-text').waitFor();await page.keyboard.press('Escape');
  await page.goto(base+'feihua/');await page.locator('.line-card').first().waitFor();assert.equal(await page.locator('.line-card').count(),20);
  assert.ok((await page.locator('.line-content h3').allTextContents()).every(s=>s.includes('月')));
  await page.locator('select[name=collection]').selectOption('tang');await page.locator('select[name=length]').selectOption('5');await page.locator('select[name=position]').selectOption('1');
  await page.waitForFunction(()=>document.querySelectorAll('.line-card').length>0&&[...document.querySelectorAll('.line-content h3')].every(e=>Array.from(e.textContent).length===5&&e.textContent.startsWith('月')));
  await page.getByRole('button',{name:'下一页 →'}).click();await page.getByText('第 2 /',{exact:false}).waitFor();assert.ok((await page.locator('.line-content h3').allTextContents()).every(s=>s.startsWith('月')&&Array.from(s).length===5));
  await page.locator('#char-input').fill('明月');await page.getByRole('button',{name:'以字寻诗'}).click();await page.getByText('请输入一个汉字，例如「月」。').waitFor();
  await page.goto(base+'feihua/?char=風&collection=tang&length=7');await page.locator('.line-card').first().waitFor();assert.ok((await page.locator('.line-content h3').allTextContents()).every(s=>s.includes('风')&&Array.from(s).length===7));
  // A cold uncached character request fails once, then the visible retry recovers.
  let failed=false;await context.route('**/chars/9152.bin',route=>{if(!failed){failed=true;return route.fulfill({status:503,body:'unavailable'});}return route.continue();});
  await page.getByRole('button',{name:'酒',exact:true}).click();await page.getByRole('button',{name:'重试查询'}).waitFor();await page.getByRole('button',{name:'重试查询'}).click();await page.locator('.line-card').first().waitFor();await context.unroute('**/chars/9152.bin');
  // A stalled index must release the spinner and allow a fresh worker on retry.
  await page.goto(base+'feihua/');
  const stall='**/chars/6708.bin';
  let held;
  await context.route(stall,route=>{held=route;});
  await page.locator('select[name=length]').selectOption('7');
  await page.locator('#retry-search').waitFor({timeout:18000});
  assert.ok(held);
  assert.match(await page.innerText('#line-results'),/超时/);
  await context.unroute(stall);
  await held.abort().catch(()=>{});
  await page.locator('#retry-search').click();
  await page.locator('.line-card').first().waitFor();
  assert.ok((await page.locator('.line-content h3').allTextContents()).every(s=>s.includes('月')&&Array.from(s).length===7));
  // A failed page keeps its filters, and retry fetches the same page.
  await context.route('**/data/lines/**',route=>route.fulfill({status:503,body:'unavailable'}));
  await page.goto(base+'feihua/?char=月&length=5');
  await page.locator('#retry-lines').waitFor();
  await context.unroute('**/data/lines/**');
  await page.locator('#retry-lines').click();
  await page.locator('.line-card').first().waitFor();
  assert.ok((await page.locator('.line-content h3').allTextContents()).every(s=>s.includes('月')&&Array.from(s).length===5));
  for(const width of [360,768,1280]){
    await page.setViewportSize({width,height:900});
    for(const route of ['','naming/','feihua/','about/']){
      await page.goto(base+route);
      if(route==='naming/')await page.locator('.name-card').first().waitFor();if(route==='feihua/')await page.locator('.line-card').first().waitFor();
      const metrics=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth}));assert.ok(metrics.scroll<=metrics.width,`${route} overflows at ${width}: ${metrics.scroll}`);
      await page.screenshot({path:path.join(output,`${route.replace('/','')||'home'}-${width}.png`),fullPage:true});
    }
  }
  const degradedContext=await browser.newContext();
  await degradedContext.addInitScript(()=>{Storage.prototype.setItem=()=>{throw new Error('storage unavailable');};Object.defineProperty(navigator,'clipboard',{value:{writeText:async()=>{throw new Error('clipboard unavailable');}}});});
  const degraded=await degradedContext.newPage();activePage=degraded;
  await degraded.goto(base+'naming/');await degraded.locator('.name-card').first().waitFor();
  await degraded.getByRole('button',{name:'收藏',exact:true}).first().click();await degraded.getByText('浏览器暂时无法保存收藏，查询仍可正常使用。',{exact:true}).waitFor();
  assert.equal(await degraded.locator('.favorite-count').innerText(),'0');
  await degraded.getByRole('button',{name:'复制',exact:true}).first().click();await degraded.getByRole('textbox',{name:'待复制文本'}).waitFor();
  assert.ok((await degraded.getByRole('textbox',{name:'待复制文本'}).inputValue()).includes('明确条件：全部满足'));await degraded.keyboard.press('Escape');
  assert.equal(await degraded.locator('#naming-results .name-card').count(),8);await degradedContext.close();activePage=page;
  assert.deepEqual(errors,[]);console.log('Passed: subpath routes, source detail, naming filters, favorites, full search filters, pagination, traditional query, network retry, and 360/768/1280 layouts.');
}catch(error){if(activePage){await activePage.screenshot({path:path.join(output,'failure.png'),fullPage:true}).catch(()=>{});fs.writeFileSync(path.join(output,'failure.txt'),String(error)+'\n'+await activePage.locator('body').innerText().catch(()=>''));}throw error;}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
