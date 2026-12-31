// node tests/ad/completion.cjs — 실제 과 화면의 상태 판정과 저장 직전 문서를 가짜 자료로 시험한다.
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const src = fs.readFileSync(__dirname + "/../../src/ad.html", "utf8");
const part = (from, to) => {
  const a = src.indexOf("  function "+from+"("), b = src.indexOf("  function "+to+"(", a);
  assert(a >= 0 && b > a);
  return src.slice(a,b);
};
const lesson = {id:"A",exists:true,status:"진행",crit:[{box:2,done:false},{box:4,done:false}]};
const writes = [], messages = [];
const ui = {
  adWaiting:()=>null, DATA_AT:"",DB:true, adChecklistReady:true, taskBy:()=>lesson, name:()=>"sample",
  STATES:["할일","진행","보류","완료"], TW:{}, queue:{}, unsent:{},
  adToast:m=>messages.push(m), adRepaint:()=>{}, adTime:t=>Date.parse(t)||0,
  crypto:{randomUUID:()=>"test"}, save:id=>writes.push(ui.TW[id])
};
vm.runInNewContext(fs.readFileSync(__dirname+"/../../src/ad-checks.js","utf8")+part("tw","view")+part("twChange","save"),ui);
const finish = () => ui.changeLessonStatus("A","완료");
const check = (box,done) => ui.twChange("A", d=>{d.steps[box]=done;});
finish();
assert.match(messages.pop(),/2개/);
assert.equal(writes.length,0);
ui.TW["ad-A"]={synced:false,status:"완료",steps:{}};
assert.equal(ui.stateOf("A"),"진행");
delete ui.TW["ad-A"];
check(2,true);
finish();
assert.match(messages.pop(),/1개/);
assert.equal(writes.length,1);
check(4,true);
assert.equal(ui.stateOf("A"),"진행");
finish();
assert.equal(writes.at(-1).status,"완료");
assert.equal(ui.stateOf("A"),"완료");
check(2,false);
assert.equal(writes.at(-1).status,"진행");
assert.equal(ui.stateOf("A"),"진행");
ui.changeLessonStatus("A","보류");
finish();
assert.equal(ui.stateOf("A"),"보류");
lesson.crit=[];
finish();
assert.match(messages.pop(),/기준을/);
assert.equal(ui.stateOf("A"),"보류");
console.log("광고 실습 완료 판정 통과");
