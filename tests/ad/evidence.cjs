// node tests/ad/evidence.cjs — 답, 과, 완료 기준별 더보기와 광고 상태를 가상 자료로 확인한다.
const assert = require("node:assert/strict");
const vm = require("node:vm"), fs = require("node:fs");
const at = "2025-03-01 12:00";
const ad = {name:"예시",time:at,state:"게시 확인",verified:true,file:"증거.md",result:"게시 완료"};
const image = {p:"소재.png",k:"img",url:"https://example.invalid/img",at};
const files = [image, {...image,p:"결제 화면.png"}, {p:"증거.md",k:"md",x:"확인 기록"}];
const task = {id:"A",rows:[],ads:[]};
const ctx = {
  window:{},document:{addEventListener(){}},PLAN:null,AD_TRACE:"과정.md",
  WM:{lists:{},nameOf:f=>f.p,isLog:()=>false},
  esc:v=>String(v||"").replace(/</g,"&lt;").replace(/"/g,"&quot;"),adTrace:t=>t,adTraceRows:t=>t.rows,adRecord:(_,r)=>r,adRecordKey:r=>JSON.stringify([r.time,r.title]),
  adTime:t=>Date.parse((t||"").replace(" ","T")+"+09:00")||0,adMedia:()=>files,
  adTraceFile:(t,p)=>files.find(f=>f.p===p)
};
const src=f=>fs.readFileSync(__dirname+"/../../src/"+f,"utf8");
const log=vm.runInNewContext(src("ad-evidence.js")+"\nadWorkLog",ctx);
assert.match(log.lesson(task),/아직 단계별 작업 기록이 없어요/);
const check=(ads,pattern)=>{ task.ads=ads;assert.match(log.lesson(task),pattern); };
log.sync(at,false);
check([ad],/게시 확인 · 예시/);
check([{...ad,state:"노출 확인",file:"소재.png"}],/노출 확인 · 예시/);
for (const patch of [{file:"없음"},{file:"결제 화면.png"},{verified:false},{result:""},{time:"2222-01-01 10:00"},{time:""}])
  check([{...ad,...patch}],/미확인 · 예시/);
check([{...ad,state:"중지",time:"2025-03-01 12:05"},ad],/중지 · 예시/);
assert.doesNotMatch(log.lesson(task),/게시 확인/);
check([{...ad,name:"<다른 광고>",state:"준비 중",images:["결제 화면.png"]}],/준비 중 · &lt;다른 광고>/);
assert.doesNotMatch(log.lesson(task),/결제 화면/);
task.rows=Array.from({length:5},(_,i)=>({title:"단계"+i,time:at,files:["소재.png"]}));
task.rows.push({title:"앞으로",status:"planned"});
assert.match(log.lesson(task),/단계4[\s\S]*이전 기록 2건/);
assert.doesNotMatch(log.lesson(task),/앞으로/);
log.sync(null,false,true);
assert.match(log.lesson(task),/동기화 실패/);
const step=log.section(task,0,[task.rows[1]]);
assert.match(step,/이 단계에서 한 일 1건[\s\S]*단계1[\s\S]*<img/);
assert.doesNotMatch(step,/ae-item|단계0|data-crit=|data-wt-send/);
const reply={done:[{part:"조회",what:"<확인>",files:["과/증거.md".normalize("NFD")]},{part:"비교",files:["다른과/소재.png"]}]};
const turn=log.turn(reply,files,"A|0",at,[image],"과/");
assert.match(turn,/이번에 한 일 2건[\s\S]*&lt;확인>[\s\S]*증거.md 보기[\s\S]*아직 열 수 없는 자료/);
assert.doesNotMatch(turn,/소재.png|<img|data-wt-send/);
assert.equal(log.turn(null,[],"A|1",at),"");
assert.doesNotMatch(src("ad.html")+src("ad-system.js")+src("ad-talk.js"),/#monitor|adMonitor|광고 모니터/);
assert.match(turn,/class="ae-item"[^>]*><summary>[\s\S]*펼치기[\s\S]*접기/);
assert.equal((turn.match(/class="ae-item"/g)||[]).length,2);
assert.doesNotMatch(log.turn({done:reply.done.slice(0,1)},files,"A|0",at,[],"과/"),/ae-item/);
assert.match(log.lesson(task),/class="ae-item ae-ad"/);
assert.doesNotMatch(log.lesson(task)+turn+step,/<details[^>]* open[ >]/);
task.rows[0].editKey="same";
const key='data-fold-key="lesson|A|row|same"';
assert.ok(log.lesson(task).includes(key));
const stable = log.lesson(task).match(/data-fold-key="lesson\|A\|row\|[^"]*단계1[^"]*"/)[0];
task.rows.push({title:"새 기록",time:at});
assert.ok(log.lesson(task).includes(stable));
assert.ok(log.lesson(task).includes(key));
console.log("실습·단계·답별 더보기, 자료 범위, 광고 상태, 빈 기록·동기화 실패 통과");
