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
  const p=await context.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(6000);
  const run=async q=>{await p.fill('#lookup [name=q]',q);await p.locator('#lookup [name=q]').press('Enter');};
  await p.goto(base+'search/');
  await run('清安');
  await p.getByText('诗句 · 15 篇',{exact:true}).waitFor();
  await p.check('#only');
  await p.getByText('诗句 · 8 篇',{exact:true}).waitFor();
  await p.uncheck('#only');
  await run('明月松間照，清泉石上流');
  await p.getByText('跨句',{exact:true}).first().waitFor();
  await p.locator('[data-group=lines] mark').first().waitFor();
  await run('明□月');
  await p.getByText(/请输入 1 至 50 个汉字/).waitFor();
  assert.equal(await p.locator('[data-group]').count(),0);
  await p.goto(base);await run('松间照');
  await p.locator('[data-group=lines] .work-foot a').first().click();
  await p.locator('#verse mark').first().waitFor();
  assert.match(await p.innerText('#verse'),/明月松间照/);
  await p.reload();await p.locator('#verse mark').first().waitFor();
  await p.click('[data-reading=original]');await p.click('[data-reading=traditional]');
  await p.getByText('明月松間照，清泉石上流。',{exact:false}).first().waitFor();
  await p.click('[data-reading=simple]');
  await p.click('#pick');await p.getByRole('button',{name:'清',exact:true}).first().click();
  await p.getByRole('button',{name:'泉',exact:true}).first().click();
  await p.getByText('指定用字起名',{exact:true}).click();
  await p.locator('.name-card').first().waitFor();
  assert.equal(await p.inputValue('[name=include]'),'清泉');
  await p.click('.name-card .more-source');
  await p.locator('#only:checked').waitFor();
  await p.goto(base+'search/');await run('李白');
  await p.locator('.person-row').first().click();
  await p.locator('[data-group=works] .work-card').first().waitFor();
  await run('静夜思');await p.locator('[data-group=works] .work-card').first().waitFor();
  assert.match(await p.innerText('#hits'),/李白/);
  await p.goto(base+'poem/?id=missing');await p.locator('[data-reload]').waitFor();
  // A damaged posting must not hide author results. Retrying rereads the file.
  await p.goto(base+'search/');
  await context.route('**/search/674e.bin*',r=>r.fulfill({body:'broken'}));
  await run('李白');
  await p.locator('[data-retry]').first().waitFor();
  await p.locator('.person-row').first().waitFor();
  await context.unroute('**/search/674e.bin*');
  await p.locator('[data-retry]').first().click();
  await p.locator('[data-group=lines] article').first().waitFor();
  await p.goto(base+'search/');
  let held;
  await context.route('**/search/6708.bin*',r=>{held=r});
  await run('明月');
  await p.waitForTimeout(500);
  await run('松间照');
  await p.locator('[data-group=lines] article').first().waitFor();
  await p.waitForTimeout(8800);
  assert.ok(held);
  await held.abort().catch(()=>{});
  await context.unroute('**/search/6708.bin*');
  assert.match(await p.innerText('#hits'),/山居秋暝/);
  await p.locator('[data-group=lines] [data-save]').first().click();
  assert.match(await p.innerText('#recent'),/松间照/);
  await p.locator('[data-clear]').click();assert.equal(await p.innerText('#recent'),'');
  await p.locator('[data-group=lines] .work-foot a').first().click();
  await p.locator('.reader [data-save]').first().click();
  await p.locator('#related a').first().waitFor();
  const poemUrl=p.url();
  const authorUrl=await p.locator('.reader a[href*="/author/"]').first().getAttribute('href');
  await p.click('#open-favorites');
  assert.equal(await p.locator('.saved-item').count(),2);
  await p.selectOption('#favorite-kind','poem:');
  assert.equal(await p.locator('.saved-item:visible').count(),1);
  await p.fill('#favorite-text','松间照');
  assert.equal(await p.locator('.saved-item:visible').count(),1);
  const download=p.waitForEvent('download');
  await p.click('#export-local');const backup=await (await download).path();
  const contents=JSON.parse(fs.readFileSync(backup));
  assert.equal(contents.items.find(i=>i.key.startsWith('line:')).label,'明月松间照');
  const fresh=await browser.newPage();await fresh.goto(base);
  await fresh.click('#open-favorites');
  await fresh.setInputFiles('#import-local',backup);
  await fresh.click('#cancel-merge');assert.equal(await fresh.locator('.saved-item').count(),0);
  await fresh.setInputFiles('#import-local',backup);await fresh.click('#merge');
  assert.equal(await fresh.locator('.saved-item').count(),2);
  await fresh.setInputFiles('#import-local',{name:'bad.json',mimeType:'application/json',buffer:Buffer.from('xx')});
  await fresh.getByText(/无法读取/).waitFor();
  assert.equal(await fresh.locator('.saved-item').count(),2);await fresh.close();
  await p.goBack();await p.locator('#verse').waitFor();
  const sibling=await context.newPage();
  await sibling.goto(base+'feihua/');await sibling.locator('[data-save]').first().click();
  await p.locator('.reader [data-save]').first().click();
  assert.equal(await p.innerText('.favorite-count'),'2');
  await sibling.close();
  for(const [label,url,ready] of [['search',base+'search/?q=明月','[data-group=lines] article'],['poem',poemUrl,'#verse'],['author',authorUrl,'[data-group=works] article'],['home',base,'#lookup'],['naming',base+'naming/','.name-card'],['feihua',base+'feihua/','.line-card'],['about',base+'about/','#about-stats table']]){
    await p.goto(url);await p.locator(ready).first().waitFor();
    if(label==='naming')await p.click('#naming-advanced summary');
    for(const width of [320,360,600,601,768,1280,1506]){
      await p.setViewportSize({width,height:900});
      const excess=await p.evaluate(()=>Math.max(...[document.documentElement,...document.querySelectorAll('.filter-panel')].map(el=>el.scrollWidth-el.clientWidth)));
      assert.ok(excess<=1,[label,width,excess].join(' '));
      if([360,1280].includes(width)){
        await p.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
        await p.screenshot({path:path.join(output,'v23-'+label+'-'+width+'.png')});
      }
    }
  }
  console.log('Search, reader, author, naming, import, stale request and seven viewport checks passed.');
  assert.deepEqual(errors,[]);
}finally{await browser?.close();server.close()}
