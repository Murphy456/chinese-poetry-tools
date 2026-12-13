import {chromium,firefox,webkit} from 'playwright';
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
const base=process.env.SITE_URL||`http://127.0.0.1:${server.address().port}/chinese-poetry-tools/`;

const engine=process.env.ENGINE||'chromium';
const browser=await ({chromium,firefox,webkit}[engine]).launch({
  ...(engine==='chromium'&&process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{})
});
const errors=[];
const p=await browser.newPage({viewport:{width:360,height:800},colorScheme:'dark',reducedMotion:'reduce',hasTouch:true});
p.setDefaultTimeout(process.env.SITE_URL?30000:8000);
p.on('pageerror',e=>errors.push(String(e)));
const $=s=>p.locator(s).first();
const go=async path=>{await p.goto(base+path);await $('#main').waitFor()};
const step=message=>{assert.deepEqual(errors,[]);console.log(engine,browser.version(),message)};
try{
  await go('');
  assert.equal(await $('html').getAttribute('data-t'),'dark');
  await $('#appearance').focus();
  await p.keyboard.press('Enter');
  await $('[data-theme=light]').click();
  await p.waitForFunction(()=>document.activeElement.id==='appearance');
  await go('style-guide/');
  assert.equal(await $('html').getAttribute('data-t'),'light');
  await $('#appearance').click();
  await p.keyboard.press('Escape');
  await p.waitForFunction(()=>document.activeElement.id==='appearance');
  step('主题与焦点');

 const requests=[];
 p.on('request',r=>requests.push(r.url()));
 await go('');
 for(const a of await p.locator('.tool-card').all())assert.ok((await a.boundingBox()).y<800);
 assert.equal(await p.locator('.tool-card').count(),2);
 await $('.today [data-save]').waitFor();
 assert(!requests.some(u=>/data\/(search|poems|game|names|chars)/.test(u)));
 assert.equal(requests.filter(u=>u.includes('/daily/')).length,1);
 await $('.today [data-save]').click();
 await $('#open-favorites').click();
 await $('.saved-item').waitFor();
 step('首页与当天作品收藏');

 await $('#favorite-kind').selectOption('poem:');
 await $('#favorite-text').fill('不存在的检索内容');
 await $('#no-match').waitFor();
 await $('#favorite-text').fill('');
 const pack=await p.evaluate(()=>({version:2,items:JSON.parse(localStorage.getItem('shijian:favorites:v1')),game:{history:[],pending:[],review:[]}}));
 await $('[data-remove]').click();
 const file={name:'combined.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(pack))};
 await $('#import-local').setInputFiles(file);
 await $('#cancel-merge').click();
 assert.equal(await p.locator('.saved-item').count(),0);
 await $('#import-local').setInputFiles(file);
 await $('#merge').click();
 await $('.saved-item').waitFor();
 assert.equal(await p.evaluate(()=>localStorage.getItem('shijian:practice:v1')),null);
 step('综合备份仅恢复收藏');
 for(const [q,first] of [['李白','people'],['山居秋暝','titles'],['月','lines'],['松间照','lines']]){
  await go('search/?q='+q);
  await $('[data-group]').waitFor();
  assert.equal(await $('[data-group]').getAttribute('data-group'),first,q);
  if(q==='李白')assert((await $('.person-row').boundingBox()).y<800);
 }
 await $('.work-foot a').click();
 await $('#verse mark').waitFor();
 await $('[data-font="large"]').click();
 await $('[data-reading="traditional"]').click();
 await p.waitForFunction(()=>document.querySelector('[data-reading=traditional]').ariaPressed==='true');
 await $('#verse mark').waitFor();
 await $('#pick').click();
 await p.locator('#letters button').filter({hasText:'月'}).first().click();
 assert((await $('#pick-result a[href*="play"]').getAttribute('href')).includes(encodeURIComponent('月')));
 await p.goBack();
 await $('.work-foot a').waitFor();
 step('按意图查诗、原作切换与返回');
}finally{await browser.close();server.close()}

