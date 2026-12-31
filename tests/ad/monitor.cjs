// node tests/ad/monitor.cjs — 광고 상태와 과 완료는 독립이다. 가상 자료만 사용.
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const at = "2025-03-01 12:00";
const ad = {name:"예시",time:at,state:"게시 확인",verified:true,file:"증거.md",result:"게시 완료"};
const image = {p:"소재.png",k:"img",url:"https://example.invalid/img",at};
const files = [image, {...image,p:"결제 화면.png"}, {p:"증거.md",k:"md",x:"확인 기록"}];
const items = [{id:"A",track:"one",ads:[ad]}];
const nodes = {}, events = {};
const ctx = {
  $: id => nodes[id] ||= {addEventListener:(key,f)=>events[key]=f,contains:()=>false},
  window:{},document:{},location:{hash:"#monitor"},view:()=>"monitor",
  PLAN:{channels:{one:{short:"예시"}}},TASKS:items,taskBy:id=>items.find(t=>t.id===id),
  WM:{lists:{},nameOf:f=>f.p,isLog:()=>false},ADRV:{ROOMS:[]},adRoomsOf:()=>[],
  esc:v=>String(v||"").replace(/</g,"&lt;"),adTrace:t=>t,adTraceRows:()=>[],firstOpenCrit:()=>null,
  adTime:t=>Date.parse((t||"").replace(" ","T")+"+09:00")||0,adMedia:()=>files,
  adTraceFile:(t,p)=>files.find(f=>f.p===p),adSt:()=>({k:"done"}),adLive:()=>null,
  stateOf:()=>"완료",name:t=>t.id
};
const monitor = vm.runInNewContext(fs.readFileSync(__dirname+"/../../src/ad-monitor.js","utf8")+"\nadMonitor",ctx);
const html = () => nodes["am-content"].innerHTML;
function check(ads,n){
  items[0].ads=ads;
  monitor.paint();
  assert.ok(html().includes("게시·노출 확인 "+n),JSON.stringify(ads));
}
monitor.sync(at,false);
monitor.route();
check([ad],1);
check([{...ad,state:"노출 확인",file:"소재.png"}],1);
for(const patch of [{file:"없음"}, {file:"결제 화면.png"}, {verified:false}, {result:""}, {state:"준비 중"}, {state:"심사 중"}, {time:"2222-01-01 10:00"}, {time:""}]) check([{...ad,...patch}],0);
check([{...ad,state:"중지",time:"2025-03-01 12:05"},ad],0);
check([ad,{...ad,name:"<두 번째>"}],2);
assert.ok(html().includes("&lt;두 번째>"));
assert.ok(!html().includes("결제 화면"));
events.click({target:{closest:()=>({dataset:{am:"posted"}})}});
check([],0);
assert.ok(html().includes("전체 보기"));
ctx.location.hash="#monitor/%41";monitor.route();
assert.ok(html().includes("과별 진행 · 1"));
ctx.location.hash="#monitor/%";monitor.route();
assert.ok(html().includes("과를 다시 골라"));
assert.ok(!html().includes("아래에서 과별"));
console.log("광고 상태·근거·갱신·과 이동 통과");
