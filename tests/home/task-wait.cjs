// 홈·작업실·강의 실습 화면 판정을 같은 시험 태스크와 한국 시각으로 비교한다.
const assert = require("node:assert/strict"), vm = require("node:vm"), fs = require("node:fs");
const source = n => fs.readFileSync(__dirname + "/../../src/" + n, "utf8");
function part(n, a, b) {
  const s = source(n), i = s.indexOf(a), j = s.indexOf(b,i);
  assert(i >= 0 && j > i);
  return s.slice(i,j);
}
let now = Date.parse("2027-01-03T14:59:59Z"), chat = {k:"none"};
const t = {key:"k",name:"실습",project:"강의",status:"진행",crit:[{cell:"c"}],
  stageAt:"2026-12-31T12:00:00+09:00",followUp:{start:"2026-12-31",on:"2027-01-04",action:"확인"}};
const c = {tasks:[t]}, updatedAt = "2027-01-03T11:00:00+09:00";
const ctx = vm.createContext({Date:class extends Date {static now(){return now;}},
  S:{pw:{at:updatedAt},pr:{}},D:{updatedAt},DATA:{courses:[c],updatedAt},TALKS:{id:{}},TTR:{},WT:{cur:()=>"",state:()=>chat},
  pwOf:()=>t,stBase:()=>({진행:"doing",보류:"hold",완료:"done"})[t.status],nfKey:x=>x,
  pwLive:()=>false,pwSt:()=>chat,STATES:["진행","보류","완료"],pending:()=>null,
  hprTalk:()=>({}),twOf:()=>null,critOn:()=>false,placeCell:()=>"id",crWaitMe:()=>[],cellOn:()=>false,isListen:()=>false});
vm.runInContext([source("task-wait.js"),part("home-worktabs.js","function wtStage(","function wtFinished("),
  part("home-map.js","function stLive(","function stBase("),part("pw.html","function pwReason(","function statePending("),
  part("course-task.js","function crWait(","function twListen(")].join("\n"),ctx);
function check(st) {
  assert.equal(ctx.stLive({key:"실습",raw:"줄임말",proj:"강의"}),{기다림:"wait",진행:"doing",보류:"hold",완료:"done"}[st]);
  assert.equal(ctx.stateOf(t),st);
  assert.equal(ctx.taskStatus(t),st);
  assert.equal(!!ctx.crCellWait(c,{key:"c"}),st==="기다림");
}
check("기다림");
now += 1000;
check("진행");
t.followUp = {start:"2026-12-31",after:["준비","시작"],ready:false,action:"확인"};
chat = {k:"mine",at:"2026-12-31T11:00:00+09:00"};
check("기다림");
chat.ap = true; check("진행");
chat = {k:"mine",at:"2026-12-31T12:01:00+09:00"}; check("진행");
chat = {k:"run"}; check("진행");
chat = {k:"none"}; check("기다림");
c.tasks.push({...t,followUp:null});
assert.equal(ctx.crCellWait(c,{key:"c"}),"");
c.tasks.pop();
t.status="보류"; check("보류");
t.status="완료"; check("완료");
t.status="진행"; t.followUp.ready=true; check("진행");
console.log("✓ 세 화면 재개 시점·승인·대화·공유 칸·원본 상태 일치");
