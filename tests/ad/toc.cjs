// node tests/ad/toc.cjs — 상태 표시와 요약은 체크·원본·대화를 쓰지 않는다.
const assert = require("node:assert/strict"), vm = require("node:vm"), fs = require("node:fs");
const src = f => fs.readFileSync(__dirname+"/../../src/ad"+f,"utf8");
const html = src(".html"), toc = src("-toc.js");
const t = {id:"A",status:"할일",crit:[{box:0,t:"기준"}]}, trace = {steps:[],open:[]};
let live = false;
const ctx = {
  TW:{}, DATA_AT:"", STATES:["할일","진행","보류","완료"],taskBy:()=>t,
  WT:{cur:()=>"A",busy:()=>live},adTalk:()=>null,adSt:()=>({k:"none"}),adLive:()=>({doing:"시험 중"}),
  adTrace:()=>trace,adTraceRows:()=>trace.steps,adRecord:(_,r)=>r,adWorkLog:{excluded:r=>r.status==="취소"},
  adHold:()=>null,adOpenItem:(_,k)=>ctx.adCurrentOpen(k,trace),adWho:()=>"me",adCheckText:(_,k)=>k.t,
  adPlainLabel:x=>x,adClip:x=>x,esc:x=>String(x).replaceAll("<","&lt;"),innerWidth:1280,innerHeight:780
};
vm.runInNewContext(src("-checks.js")+html.slice(html.indexOf("  function tw("),html.indexOf("  function view("))+
  toc.slice(0,toc.indexOf("  const adToc ="))+";function read(){adRecent.clear();return adTocSummary(taskBy('A'))}",ctx);
const state = s => assert.match(ctx.read(),new RegExp("A · "+s));
state("할일");
trace.steps.push({title:"계획",status:"planned"},{title:"취소",status:"취소"});
state("할일");
live=true;state("진행");assert.match(ctx.read(),/시험 중/);live=false;
t.crit[0].done=true;state("진행");t.crit[0].done=false;
trace.steps.push({time:"2026-01-02 12:00",title:"<초안>",status:"done"},{time:"2026-01-01 12:00",title:"과거"});
trace.open.push({box:0,criterion:"기준",lack:"담당 미정",todo:"담당 결정"});
state("진행");assert.match(ctx.read(),/0 \/ 1.*&lt;초안>.*담당 미정.*담당 결정/);
assert.deepEqual(ctx.TW,{});
ctx.TW["ad-A"]={adResetAt:"2026-01-03 10:00"};state("할일");
trace.steps.push({time:"2026-01-04 13:00",title:"재개",status:"done"});state("진행");
t.status="보류";state("보류");t.status="완료";state("진행");
t.crit[0].done=true;state("완료");assert.doesNotMatch(ctx.read(),/담당 미정/);
console.log("목차 진행·대기·보류·완료·수동 초기화·현재 근거 통과");
