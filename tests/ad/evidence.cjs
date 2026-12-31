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
assert.match(log.lesson(task,true),/아직 단계별 작업 기록이 없어요/);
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
assert.match(log.lesson(task,true),/단계4[\s\S]*단계0/);
assert.doesNotMatch(log.lesson(task,true),/앞으로/);
log.sync(null,false,true);
assert.match(log.lesson(task),/동기화 실패/);
const step=log.section(task,0,[task.rows[1]]);
assert.match(step,/이 단계에서 한 일 1건[\s\S]*단계1[\s\S]*<img/);
assert.doesNotMatch(step,/ae-item|단계0|data-crit=|data-wt-send/);
const removed={status:"cancelled",title:"이전 방식",result:"제외한 이유",files:["증거.md"]};
const mixed=log.section(task,0,[removed,task.rows[1]]);
assert.match(mixed,/이 단계에서 한 일 1건[\s\S]*단계1[\s\S]*제외한 기록 1건[\s\S]*이전 방식[\s\S]*증거.md/);
assert.doesNotMatch(mixed,/cancelled/);
assert.doesNotMatch(log.section(task,0,[removed]),/이 단계에서 한 일/);
assert.match(log.lesson({...task,rows:[removed]},true),/제외한 기록 1건/);
assert.equal(log.excluded({status:"보류"}),false);
const reply={done:[{part:"조회",what:"<확인>",files:["과/증거.md".normalize("NFD")]},{part:"비교",what:"연결 결과 대조",files:["다른과/소재.png"]}]};
const turn=log.turn(reply,files,"A|0",at,[image],"과/");
assert.match(turn,/조회[\s\S]*&lt;확인>[\s\S]*증거.md 보기[\s\S]*아직 열 수 없는 자료/);
assert.doesNotMatch(turn,/소재.png|<img|data-wt-send/);
assert.equal(log.turn(null,[],"A|1",at),"");
assert.doesNotMatch(src("ad.html")+src("ad-system.js")+src("ad-talk.js"),/#monitor|adMonitor|광고 모니터/);
assert.match(turn,/<b>조회<\/b><details class="ae-proof"[^>]*><summary>[\s\S]*자료 1개[\s\S]*펼치기[\s\S]*접기/);
assert.equal((turn.match(/<details/g)||[]).length,2);
assert.match(turn,/짧은 설명/);
assert.match(log.lesson({...task,ads:[]}),/동기화 실패/);
assert.doesNotMatch(log.lesson(task,true)+turn+step,/<details[^>]* open[ >]|<details[^>]*><summary>[^<]*단계/);
assert.doesNotMatch(log.turn({done:["작업 기록"]},[],"A|1",at),/<details/);
const past = [{replyAt:at,replyPart:"조회",files:["소재.png"]}];
assert.match(log.turn(reply,files,"A|0",at,[],"과/",past),/캡처·사진 1장[\s\S]*<img/);
assert.doesNotMatch(log.turn(reply,files,"A|0","다른 시각",[],"과/",past),/<img/);
assert.doesNotMatch(src("ad.html")+src("ad-talk.js")+src("ad-visual.js"),/기준 수정/);
task.rows[0].editKey="same";
const key='data-fold-key="proof|unit|A|row|same"';
assert.ok(log.lesson(task,true).includes(key));
const stable = log.lesson(task,true).match(/data-fold-key="proof\|unit\|A\|row\|[^"]*단계1[^"]*"/)[0];
task.rows.push({title:"새 기록",time:at});
assert.ok(log.lesson(task,true).includes(stable));
assert.ok(log.lesson(task,true).includes(key));
console.log("실습·단계·답별 더보기, 자료 범위, 광고 상태, 빈 기록·동기화 실패 통과");

// 글이 더 새로워도 이전 캡처를 찾고, 자료는 선택한 기준에서만 직접 연다.
ctx.URL=URL;
const old = {...image,p:"실제 화면.png"}, next={...image,p:"작업 화면 2.png"};
files.push(old,next);
ctx.adReferences=()=>({0:[
  {time:at,title:"조정",files:[old.p,next.p,"결제 화면.png"],screens:[next.p,old.p,"결제 화면.png"],page:"https://example.org/detail"},
  {time:"2025-03-02 12:00",title:"대조",files:["증거.md"],result:"수치 일치",page:"javascript:alert(1)"}
],1:[{title:"초안",files:[image.p],screens:[]}],2:[{title:"글",files:["증거.md"],page:"https://a:b@example.org/"}]});
const popup=log.lesson({...task,ads:[]},true,0);
assert.match(popup,/작업 화면 2.png · 크게 보기[\s\S]*증거.md 읽기[\s\S]*수치 일치/);
assert.match(popup,/href="https:\/\/example.org\/detail" target="_blank" rel="noopener noreferrer"/);
assert.doesNotMatch(popup,/결제 화면|소재.png|<details|href="javascript:|data-crit=|data-wt-send/);
assert.match(popup,/<h3>조정<\/h3><button[^>]+ae-screen[\s\S]*<h3>대조<\/h3><button[^>]+ae-doc/);
assert.deepEqual(Array.from(ctx.WM.lists["focus|unit|A|0"],f=>f.p),[next.p,old.p]);
assert.equal(ctx.WM.lists["focus|unit|A|0|doc"][0].x,"확인 기록");
assert.doesNotMatch(log.lesson(task,true,1),/ae-screen|ae-doc|실제 화면/);
assert.doesNotMatch(log.lesson(task,true,2),/ae-screen|ae-origin|<details/);
assert.match(log.rule,/screens.*소재 사진 제외/);
console.log("작업 화면 순서·서면 자료·원본 링크와 민감 화면 분리 통과");

ctx.adReferences=()=>({0:[
  {time:at,by:"동욱",title:"선택",action:"두 문구 중 하나를 골랐어요",files:[old.p,"증거.md"]},
  {time:"2025-03-02 12:00",by:"Brainy",title:"비교",action:"<설정>을 비교했어요",files:[next.p,"증거.md"]}
]});
const pair=log.lesson(task,true,0).split("</section>")[0];
assert.match(pair,/Brainy[\s\S]*<h3>&lt;설정>을 비교했어요<\/h3><button[^>]+ae-screen[\s\S]*ae-doc/);
assert.equal((pair.match(/ae-doc/g)||[]).length,1);
assert.doesNotMatch(pair,/내가 한 일|ae-also/);
assert.match(ctx.WM.lists["focus|unit|A|0"][1].n,/내가 한 일 · 두 문구 중 하나를 골랐어요/);
assert.match(pair,/이 기준 전체 2장/);
assert.doesNotMatch(pair,/Brainy · .* · 화면 2장/);
assert.equal(old.n,undefined);
ctx.adReferences=()=>({0:[{by:"동욱",title:"확정",action:"조건을 골랐어요",files:["증거.md"]}]});
assert.match(log.lesson(task,true,0),/내가 한 일[\s\S]*<h3>조건을 골랐어요<\/h3>[\s\S]*ae-doc/);
ctx.adReferences=()=>({0:[{title:"화면 확인",time:at,files:[old.p,"증거.md"]},{title:"다시 작성",time:"2025-03-02 12:00",files:["증거.md"]}]});
const shared=log.lesson(task,true,0).split("</section>")[0];
assert.equal((shared.match(/ae-doc/g)||[]).length,1);
assert.match(shared,/화면 확인[\s\S]*ae-screen[\s\S]*다시 작성[\s\S]*ae-doc/);
