/* 홈 업무와 이월을 같은 가상 자료로 검증. 서버 쓰기 없음. */
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const src = n => fs.readFileSync(__dirname+'/../../src/'+n+'.js','utf8');
const task = {key:'점검',proj:'가',title:'점검',st:'doing'};
const p = {name:'점검',project:'가',followUp:{start:'2026-12-31',on:'2027-01-04',action:'수치 확인'}};
const day = {date:'2026-12-31',items:[{task:'점검',state:'todo',src:'제안',id:'1'}]};
const c = { window:{},TODAY:day.date,S:{main:{},pw:{},day}, WTAB:require('../../src/work-tabs.js'),
  taskByKey:()=>task,taskByName:()=>task,tasksAll:()=>[task],pwByName:()=>p,pwOf:()=>p,
  nfKey:x=>x, tkey:x=>x,stBase:t=>t.st,stLive:t=>t.st, noT:x=>x,prioOf:()=>'',FR:{made:()=>null}, dayHeldMap:()=>({}),
  T3R:require('../../src/t3-resume.js'),TALKHUB:{handKey:()=>'wk-12345678'} };
c.Date = class extends Date { static now(){ return Date.parse(c.TODAY+"T00:00:00+09:00"); } };
vm.createContext(c);
vm.runInContext(src('task-wait') + src('home-worktabs'), c);
const daySrc=src('home-day');
for(const n of ['dayOf','dayItems','dayStageRows','dayTask','dayHeldTask','dayPend','dayWaitOf']){
 const i=daySrc.indexOf('  function '+n+'('); assert(i>=0);
 vm.runInContext(daySrc.slice(i,daySrc.indexOf('\n  function ',i+1)),c);
}
assert.equal(c.dayItems()[0].state,'done');
assert.equal(day.items[0].state,'todo');
assert.equal(c.wtNow().length,0);
assert.equal(c.wtSug().list.length,0);
assert.match(c.dayWaitOf(task), /2027-01-04/);
c.TODAY='2027-01-03';
assert.equal(c.wtNow().length+c.wtSug().list.length,0);
c.TODAY='2027-01-04';
assert.equal(c.wtSug().list[0].need,'수치 확인');
assert.equal(c.wtSug().list.length,1);
assert.equal(c.wtNow().length,0);
c.S.day={date:c.TODAY,items:day.items};
assert.equal(c.wtNow().length,1);
assert.equal(c.wtSug().list.length,0);
c.S.day=null;
p.followUp={start:'2026-12-31',action:'자료 읽기',after:['자료 준비'],ready:false};
assert.equal(c.wtSug().list.length,0);
p.followUp.ready=true;
assert.equal(c.wtSug().list.length,1);
for (task.st of ['hold','done']) assert.equal(c.wtSug().list.length,0);
task.st='doing'; p.project='다른 곳';
assert.equal(c.wtStage(task),null);
p.project='가';
p.t3={env:'test-env-0',th:'test-thread',pick:c.TODAY,st:'end',at:new Date().toISOString(),wk:'wk-12345678',runVerified:true,run:'rn-'+'0'.repeat(20),decide:[{q:'정할까요?'}]};
assert.equal(c.wtStage(task).decision,true);
assert.equal(c.wtSug().list.length,0);
p.t3.st='run';assert.equal(c.wtStage(task),null);
assert.equal(c.wtNow().length,1);
console.log('✓ 날짜·선행 결과·다시 담기·결정·보류·이월');
p.t3.st='end';
c.S.day={date:c.TODAY,items:[{...day.items[0],part:'일부'}]};
assert.equal(c.dayItems()[0].decisionPending,true);
assert.equal(c.dayItems()[0].state,'todo');
assert.equal(c.wtNowCount(),1);
p.t3.decide=[];
p.followUp.start=c.TODAY;
assert.equal(c.dayItems()[0].state,'done');
assert.equal(c.wtSug().list[0].reopen,true);
c.S.day.items[0].src='어제';
c.TODAY=c.S.day.date='2027-01-05';
p.followUp.ready=false;
assert.equal(c.dayItems()[0].state,'done');
assert.equal(c.wtNowCount(),0);
p.followUp.ready=true;
assert.equal(c.dayItems()[0].state,'todo');
assert.equal(c.wtNowCount(),1);
p.t3.decide=[{q:'이전 질문'}];
c.S.day.items[0].src='제안';
c.S.day.items[0].pickDay=c.TODAY;
assert.equal(c.wtOutstanding().length,0);
assert.equal(c.wtNow().length,1);
assert.equal(c.wtNowCount(),1);
assert(!c.dayItems()[0].decisionPending);
console.log('✓ 조건 도달 뒤 이월과 재요청 대기');

// 보류는 기록을 지우지 않고 집계에서만 빠진다.
const flowSrc=src('home-map');
for(const n of ['flowOf','olStOk']){
 const i=flowSrc.indexOf('  function '+n+'('); assert(i>=0);
 vm.runInContext(flowSrc.slice(i,flowSrc.indexOf('\n  function ',i+1)),c);
}
Object.assign(c,{doneSort:()=>0,tSort:()=>0,upFront:()=>true});
task.st='hold';
assert.equal(c.dayPend(day.items[0]),false);
assert.equal(c.olStOk(task,'open'),false);
assert.equal(c.olStOk(task,'hold'),true);
assert.equal(c.flowOf([task]).open,0);
assert.equal(c.flowOf([task]).hold.length,1);
task.st='doing';
assert.equal(c.dayPend(day.items[0]),true);
assert.equal(c.olStOk(task,'open'),true);
assert.equal(c.flowOf([task]).open,1);
