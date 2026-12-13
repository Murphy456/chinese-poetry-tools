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

const results=[];let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{})});
 for(const text of ['明月松间照','秦时明月汉时关','烟笼寒水月笼沙']){
  const page=await browser.newPage();page.setDefaultTimeout(15000);const requests=[];page.on('request',r=>requests.push(r.url()));
  await page.goto(base+'feihua/play/');await page.click('[data-mode=free][data-method=recite]');await page.click('#start');await page.locator('#answer').waitFor();
  for(const state of ['cold','cached']){
   await page.fill('#game-input',text);const start=Date.now();await page.click('#submit');await page.waitForFunction(()=>document.querySelector('#submit')&&!document.querySelector('#submit').disabled);
   const ms=Date.now()-start;assert.equal(await page.innerText('#points'),'10');assert.ok(ms<(state==='cold'?3000:1000),state+ms);results.push({text,state,ms,requests:requests.length,status:await page.innerText('#game-status')});
  }
  const resources=await page.evaluate(()=>performance.getEntriesByType('resource').map(r=>({url:r.name.split('/').pop(),bytes:r.transferSize,duration:r.duration})));
  results.push({text,resources});await page.close();
 }
 fs.writeFileSync(path.join(output,'game-perf.json'),JSON.stringify(results,null,2));console.log(results.filter(r=>r.state));
}finally{await browser?.close();server.close()}
