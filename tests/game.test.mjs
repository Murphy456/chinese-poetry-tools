import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, answer, hint, advanceClock, beijingDay } from '../site/src/tools/feihua/game.js';
const row = text => ({ text, refs: [{uid:'tang-example',author:'王维',title:'样例',era:'唐'}] });
test('五次独答得六十分，重复不计分，二级提示换句后得五分',()=>{
 const g=newGame({char:'月',mode:'free'},[],0);
 for(const text of ['月出惊山鸟','明月松间照','江清月近人','山衔好月来','海上生明月']) answer(g,{status:'valid',row:row(text)},0);
 assert.equal(g.score,60);
 answer(g,{status:'valid',row:row('明月松间照')},0);assert.equal(g.score,60);
 hint(g);hint(g);answer(g,{status:'valid',row:row('月是故乡明')},0);assert.equal(g.score,65);
});
test('五言循环双方共用已用句，对手储备耗尽判胜',()=>{
 const g=newGame({mode:'duel',char:'月'},[row('海上生明月')],0);
 answer(g,{status:'valid',row:row('明月松间照')},10);assert.equal(g.events[1].kind,'opponent');
 assert.equal(answer(g,{status:'valid',row:row('海上生明月')},20).status,'repeat');
 answer(g,{status:'valid',row:row('江清月近人')},30);assert.equal(g.reason,'对手无句可接，你赢了');
});
test('后台九十秒仍计时，未知句不扣机会，第三次超时结束',()=>{
 const g=newGame({mode:'duel',char:'月'},[],0);
 answer(g,{status:'unknown',input:'明月测试句'},100);assert.equal(g.errors,0);
 advanceClock(g,270001);assert.equal(g.errors,3);assert.equal(g.status,'ended');
});
test('截止前可记分，恰在截止不受理',()=>{
 assert.equal(beijingDay(Date.parse('2026-12-12T15:59:59Z')),'2026-12-12');assert.equal(beijingDay(Date.parse('2026-12-12T16:00:00Z')),'2026-12-13');
 const g=newGame({mode:'timed',char:'月',seconds:60},[],0);
 answer(g,{status:'valid',row:row('明月松间照')},59999);
 answer(g,{status:'valid',row:row('海上生明月')},60000);assert.equal(g.score,10);assert.equal(g.status,'ended');
});
