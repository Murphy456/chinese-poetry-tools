import { test } from 'node:test';import assert from 'node:assert/strict';
import { judgeSubmission, bucket } from '../site/src/tools/feihua/lookup.js';
const rows=[{text:'明月松间照',refs:[{uid:'a'}]},{text:'清泉石上流',refs:[{uid:'a'}]},{text:'海上生明月',refs:[{uid:'b'}]}];
test('整联识别完整分句，片段未核实，位置不符明确提示',async()=>{
 const find=async s=>rows.find(r=>r.text===s);
 const g={config:{char:'月',length:0,cycle:false},position:1,used:[]};
 assert.equal((await judgeSubmission('明月松間照，清泉石上流',g,find)).row.text,'明月松间照');
 assert.equal((await judgeSubmission('明月松间',g,find)).status,'unknown');
 assert.equal((await judgeSubmission('清泉石上流',g,find)).status,'invalid');
 g.config.length=5;g.config.cycle=true;g.position=1;
 assert.equal((await judgeSubmission('明月松间照',g,find)).status,'invalid');
 assert.equal(typeof bucket('明月松间照'),'number');
});
test('换行不能拼出一句，标点隔开的第二句仍能命中',async()=>{
 const g={config:{char:'月',length:0,cycle:false},position:1,used:[]},find=async s=>rows.find(r=>r.text===s);
 assert.notEqual((await judgeSubmission('明月\n松间照',g,find)).status,'valid');
 assert.equal((await judgeSubmission('清泉石上流。海上生明月',g,find)).row.text,'海上生明月');
});
