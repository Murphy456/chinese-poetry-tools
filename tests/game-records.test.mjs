import {test} from 'node:test';import assert from 'node:assert/strict';
import { record, blank, previewImport, statistics } from '../site/src/tools/feihua/records.js';
import {newGame,answer,finish} from '../site/src/tools/feihua/game.js';
test('首局保留，重试取最佳，重复结算不增加次数，备份恢复不重复',()=>{
 let data=blank();const run=n=>{let g=newGame({mode:'daily',char:'月'},[],0);g.score=n;g.correct=n/10;finish(g,'时间到');return g};
 let g=run(20);record(data,g);record(data,g);record(data,run(10));record(data,run(30));
 assert.equal(data.history.length,3);assert.equal(statistics(data).daily['1970-01-01'].first.score,20);assert.equal(statistics(data).daily['1970-01-01'].best.score,30);
 assert.equal(previewImport(JSON.stringify({version:2,game:data,items:[]}),data).data.history.length,3);
});
test('损坏导入不变更原数据，超限与不安全出处被拒绝',()=>{
 const data=blank(),before=JSON.stringify(data);
 assert.throws(()=>previewImport('{broken',data));assert.equal(JSON.stringify(data),before);
 const r=previewImport(JSON.stringify({version:2,items:[],game:{history:[{score:99}],review:[{text:'明月松间照',refs:[{uid:'javascript:alert(1)',title:'测试',author:'测试',era:'唐'}]}],pending:[]}}),data);
 assert.equal(r.invalid,2);assert.equal(r.data.history.length,0);assert.equal(r.data.review.length,0);
});
test('超出一百局详情后仍保留累计成绩摘要',()=>{
 const data=blank();for(let i=0;i<101;i++){const g=newGame({char:'月'},[],i);g.correct=1;g.score=10;finish(g,'练习完成');record(data,g)}
 assert.equal(data.history.length,100);assert.equal(data.archive.length,1);assert.equal(statistics(data).correct,101);
});
test('备份第二项写入失败时，两份原记录均保留',async()=>{
 const {commitImport,RECORD_KEY}=await import('../site/src/tools/feihua/records.js');const store=new Map([[RECORD_KEY,'old-game'],['shijian:favorites:v1','old-fav']]);let failed=false;
 globalThis.localStorage={getItem:k=>store.get(k)??null,setItem(k,v){if(k==='shijian:favorites:v1'&&!failed){failed=true;throw Error('quota')}store.set(k,v)},removeItem:k=>store.delete(k)};
 assert.throws(()=>commitImport(blank(),[]));assert.equal(store.get(RECORD_KEY),'old-game');assert.equal(store.get('shijian:favorites:v1'),'old-fav');delete globalThis.localStorage;
});

test('练习备份预览报告全部超限数，同时计入重复和无效记录',()=>{
 const data=blank();data.pending=Array.from({length:200},(_,i)=>({text:'输入'+i,day:'2026-12-13'}));
 const game={...blank(),pending:[data.pending[0],{},...['甲','乙'].map(text=>({day:'2026-12-13',text}))]};
 const plan=previewImport(JSON.stringify({version:2,game,items:[]}),data);
 assert.equal(plan.over,2);assert.equal(plan.duplicates,1);assert.equal(plan.invalid,1);assert.equal(data.pending.length,200);
});
