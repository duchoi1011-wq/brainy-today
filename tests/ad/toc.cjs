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
  adHold:()=>null,adOpenItem:(_,k)=>ctx.adCurrentOpen(k,trace),adCheckText:(_,k)=>k.t,
  adPlainLabel:x=>x,adClip:(x,n)=>x.length>n?x.slice(0,n-1)+"…":x,esc:x=>String(x).replaceAll("<","&lt;"),innerWidth:1280,innerHeight:780
};
const visual=src("-visual.js");
vm.runInNewContext(src("-checks.js")+visual.slice(visual.indexOf("  function adWho("),visual.indexOf("  function adLack("))+html.slice(html.indexOf("  function tw("),html.indexOf("  function view("))+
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
const render = ctx.adTocText;
assert.match(render("준비했지만 기간이 아직 정해지지 않았어요. 게시도 남았어요.","toc-warn",85),/<mark>기간이 아직 정해지지 않았어요<\/mark>/);
assert.match(render("설정에서 담당 창구와 보관 기간을 정해 주세요.","toc-next",85),/<mark>담당 창구와 보관 기간을 정해 주세요<\/mark>/);
assert.equal(render("내일 ==3건 확인== 후 보고","toc-next",85),"내일 <mark>3건 확인</mark> 후 보고");
assert.equal(render("==<img>==","toc-next",85),"<mark>&lt;img></mark>");
assert.equal(render("수정 전 문구","",85),"수정 전 문구");

const long = "준비 내용 ".repeat(20)+"후 검증하지 못했어요.";
const short = render(long,"toc-warn",38);
assert.match(short,/<mark>검증하지 못했어요<\/mark>/);
assert(short.replace(/<\/?mark>/g,"").length<=38);
assert.equal(render("기간은 미정. 내일 확인해요.","toc-warn",85).replace(/<\/?mark>/g,""),"기간은 미정. 내일 확인해요.");
assert.equal(render("a == b == c","",85),"a == b == c");
assert.equal(render("설정에서 확인했어요.","toc-warn",85),"설정에서 확인했어요.");
assert.match(render("아직 다음 단계에 필요한 신청서와 승인 여부를 확인하지 못했어요.","toc-warn",85),/<mark>아직/);

// 최근 기록의 문구와 무관하게 명시한 날짜·선행 과·기준의 대기를 구분한다.
t.status="진행";t.crit[0].done=false;ctx.TW={};
let now=Date.parse("2026-12-31T23:59:59+09:00");
ctx.Date={now:()=>now,parse:Date.parse};
t.followUp={start:"2026-12-31",on:"2027-01-01",action:"사흘간 실적 대조"};
state("기다림");assert.match(ctx.read(),/재개 조건.*1월 1일.*사흘간 실적 대조/);
assert.doesNotMatch(ctx.read(),/막힌 부분|확인 필요/);
live=true;state("진행");live=false;
ctx.adSt=()=>({k:"mine"});state("진행");
ctx.DATA_AT="2026-12-31 17:00";t.log=["[2026-12-31] 단계완료 | 2027-01-01 | 결과 대조"];
ctx.adSt=()=>({k:"mine",at:"2026-12-31 16:00"});state("기다림");
ctx.adSt=()=>({k:"mine",at:"2026-12-31 16:00",ap:true});state("진행");
ctx.adSt=()=>({k:"mine",at:"2026-12-31 17:10"});state("진행");
t.stageAt="2026-12-31T17:00:00+09:00";ctx.DATA_AT="2026-12-31 17:20";state("진행");delete t.stageAt;
t.log.push("[2026-12-31] 대화 | 이후 질문");ctx.DATA_AT="2026-12-31 17:20";state("진행");
ctx.adSt=()=>({k:"done"});
t.status="보류";state("보류");t.status="할일";state("기다림");
ctx.TW["ad-A"]={adResetAt:"2026-12-31 10:00"};state("할일");ctx.TW={};
t.status="진행";now+=1000;state("진행");
const b={id:"B",exists:true,status:"완료",crit:[{box:0,done:true}]},c={...b,id:"C",crit:[{box:0,done:false}]};
ctx.taskBy=id=>({A:t,B:b,C:c})[id];
t.followUp={start:"2026-12-31",after:["B","C"],action:"비교"};
state("기다림");assert.match(ctx.read(),/C 완료 후/);
c.crit[0].done=true;state("진행");t.followUp.after=["A"];state("진행");
t.followUp.after=["누락"];state("진행");
t.followUp={start:"2026-12-31",waitFor:"첫 클릭 집계",action:"유입 대조"};
state("기다림");assert.match(ctx.read(),/첫 클릭 집계 후/);delete t.followUp;
trace.open[0].who="기다림";state("기다림");
t.crit.push({box:1,t:"지금 할 일"});state("진행");
ctx.adHold=(_,k)=>k.box===1;state("기다림");
trace.open[0].until="2027-01-01 00:01";state("기다림");now+=60000;state("진행");
assert.deepEqual(ctx.TW,{});
console.log("한국 날짜 경계·앞 과 완료·기준별 대기·해제·승인·저장 없음 통과");
