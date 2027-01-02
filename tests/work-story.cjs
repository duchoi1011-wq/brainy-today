// node tests/work-story.cjs — 가상 자료만 사용. 저장 전 체크나 다른 프로젝트 기록을 섞지 않는다.
const assert = require("node:assert/strict"), fs = require("node:fs"), vm = require("node:vm");
const src = f => fs.readFileSync(__dirname+"/../src/"+f,"utf8");
const ctx = vm.createContext({
  window:{addEventListener(){}}, document:{getElementById(){}},
  partOf:()=>"part", practice:c=>c.cells, cellHref:(c,x)=>"#cell/"+c.id+"/"+x.key,
  WM:{steps:a=>a}, crMedia:(_,x)=>x.steps||[], ST:{}, togId:(c,x,k,i)=>i,
  TOG_WAIT:{q:{done:true}}, pending:t=>t.pending, stateOf:t=>t.status, tHref:t=>"#t/"+encodeURIComponent(t.name)
});
const run = s => vm.runInContext(s,ctx);
run(src("work-story.js"));
assert.equal(run('WorkStory.entry("[2026-2-8] 기록").at'),"2026-02-08");
assert.equal(run('WorkStory.entry("시각 없음").at'),"");
assert.equal(run('WorkStory.entry("2026.2.8 9:15 확인").note'),"확인");
assert.equal(run('WorkStory.entry("12/19 9:15 · 작성").at'),"12-19 09:15");
assert.equal(run('WorkStory.entry("2026-12-19 18:30:15 단계").note'),"단계");
const checks=src("course-check.js");
run(checks.slice(checks.indexOf("function itemOn"),checks.indexOf("const crRequired ="))+checks.match(/const crRequired = .*/)[0]);
const task=src("course-task.js");
run(task.slice(task.indexOf("function crCellWait("),task.indexOf("function taskStatus(")));
run('var crBase=t=>t.status, critOn=(t,k)=>!!k.done, isListen=x=>x.key[0]==="l", crWait=t=>t.wait||""');
run(src("course-now.js"));
run('WorkStory.mount=(_,s,r)=>r');
const rows=run(`crStory({id:"a",name:"test",tasks:[{status:"진행",wait:"1/5에 다시",crit:[{cell:"6"}]}],cells:[
 {key:"1",req:[{id:"r",t:"완료",ok:true},{id:"n",t:"해당 없음"},{id:"x",t:"건너뜀",skip:true}],chk:[{id:"q",t:"항목",q:"질문"}]},
 {key:"2",st:"merged"},{key:"3",st:"skip"},
 {key:"4",st:"done",mine:true,req:[{id:"r",t:"기준"}]},
 {key:"5",st:"done",req:[{id:"r",t:"기준"}]},
 {key:"6",st:"todo",req:[{id:"r",t:"기준"}]}
]})`);
assert.equal(rows.length,4);
assert.deepEqual([rows[0].done,rows[0].total,rows[0].wait,rows[0].next,rows[0].href],[1,2,true,"질문","#cell/a/1"]);
assert.deepEqual([rows[1].done,rows[2].done],[0,1]);
assert.deepEqual([rows[3].fact,rows[3].next],["기다림","1/5에 다시"]);
const pw=src("pw.html");
run('var pwReason=t=>t.wait||""');
run(pw.slice(pw.indexOf("function pwStoryRow("),pw.indexOf("/* ---------- 태스크 작업실 —")));
const row=run('pwStoryRow({key:"t",name:"a/b",pending:true,status:"보류",crit:[{t:"열림"},{done:true}],log:["[2026-01-10] 자료"]})');
assert.deepEqual([row.done,row.total,row.wait,row.next,row.href,row.records[0].note],[1,2,true,"","#t/a%2Fb","자료"]);
assert.equal(run('pwStoryRow({name:"a",archived:true,next:"예전"}).next'),"");
console.log("진행 그림 집계·대기·제외·주소·기록 통과");

// 새 프로젝트의 한글 이름은 파일 시스템과 노트에서 서로 다른 유니코드 표현일 수 있다.
run(pw.slice(pw.indexOf("function projectName("),pw.indexOf("\n  }",pw.indexOf("function projectTasks("))+4));
run('var PROJ=[{name:"새 프로젝트".normalize("NFD")}], TASKS=[{project:"새 프로젝트 2"}, {project:""}]');
assert.ok(run('proj("새 프로젝트")'));
assert.equal(run('projectTasks(PROJ[0].name).length'),0);
run('TASKS.push({project:"새 프로젝트",crit:[{done:true},{done:false}]})');
assert.equal(run('projectTasks(PROJ[0].name).length'),1);
assert.equal(run('projectTasks("").length'),0);
assert.equal(run('proj("없는 프로젝트")'),null);
console.log("새 프로젝트와 첫 태스크 연결·이름 구분 통과");
