/* 녹음 한 건의 기준 전환, 원곡 누락, 기기 음량 보정. 실제 파일·계정 없이 실행한다. */
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const c = vm.createContext({ACT:{}, addEventListener(){}, console}); c.window=c;
for (const name of ["song","analyze","verdict","audio"]) {
  vm.runInContext(readFileSync(new URL("../../src/vc-"+name+".js",import.meta.url),"utf8"),c);
}
const n = {pos:1,k:0,midi:60,recMs:500,cents:96,onsetMs:165};
const t = {id:"a",song:"s",rec:{at:500,fromMs:0},res:{
  notes:[n,{...n,k:1,recMs:1000,missed:true,cents:null,onsetMs:null}],
  measures:[{notes:[0,1]}]
}};
const timeline = {occ:[{notes:[{...n,startMs:0}]}],edges:[0,2000],original:[0,2000]};
c.tlOf = ()=>timeline;
const song = {id:"s",original:{offsetMs:0}}, before = JSON.stringify(t);
const review = ref => c.compareTake(song,t,ref).res;
const score = review(null), orig = review({"1.0":[60,0,0,92,120]});
assert.equal(score.notes[0].pSt,"bad");
assert.equal(score.notes[0].tSt,"bad");
assert.equal(orig.notes[0].pSt,"ok");
assert.equal(orig.notes[0].tSt,"ok");
assert.equal(orig.total,100);
assert.equal(orig.notes[1].pSt,"none");
assert.equal(review({}).total,null);
assert.equal(review({"1.0":[60,0,0,92,null]}).timing,null);
assert.equal(review({"1.0":[60,0,0,92,null]}).pitch,100);
song.original.offsetMs=250;
assert.equal(review({"1.0":[60,0,0,92,120]}).total,null);
assert.equal(JSON.stringify(t),before);
const {level}=c.window.VA;
const wave = Float32Array.from({length:16000},(_,i)=>.01*Math.sin(2*Math.PI*220*i/16000));
const copy = wave.slice(), quiet = level(wave);
assert(quiet.quiet && quiet.gain > 1 && quiet.gain <= 12);
assert.deepEqual(wave,copy);
assert(level(wave.fill(1)).clipped);
assert.equal(level(wave.fill(0)).gain,1);
console.log("기준 전환·원곡 미측정·시각 변경·원본 보존·입력 크기 확인 통과");

// 위치와 움직임은 다른 값이다. 점수 경계와 기준 전환도 함께 확인한다.
const samples = [51,-60,-63,30,-50,null].map(cents=>({cents,...c.VCA.grade(cents,null)}));
const counts = c.pitchCounts(samples);
assert.equal(counts.live.length,5);
assert.equal(counts.high.length,1);
assert.equal(counts.low.length,2);
assert.equal(counts.ok,2);
assert.equal(c.pitchCounts(orig.notes).ok,1);
assert.equal(c.pitchCounts(score.notes).high.length,1);
assert.equal(c.pitchTail({cents:-58}),"");
assert.equal(c.pitchTail({cents:0,tailCents:-60}),"끝에서 내려가요");
assert.equal(c.pitchTail({cents:-10,tailCents:60}),"끝에서 올라가요");
assert.equal(c.pitchTail({cents:null,tailCents:60}),"");
assert.equal(c.pitchTail({cents:-58,tailCents:300}),"");
c.sgn=(v,unit)=>String(v)+unit;
assert.match(c.verdictCell(samples[0],true),/높음.*낮춰요/);
assert.match(c.verdictCell(samples[1],true),/낮음.*높여요/);
assert.doesNotMatch(c.verdictCell(samples[5],true),/플랫|샵/);
const views=readFileSync(new URL("../../src/vc-views.js",import.meta.url),"utf8");
vm.runInContext(views.slice(views.indexOf("function slim("),views.indexOf("const STF")),c);
assert.equal(c.slim({notes:[{cents:0,tailCents:-70}],measures:[]}).notes[0].tailCents,-70);
assert.equal(c.VA.captureStart(0,5,5.01,.01),5);
assert.equal(c.VA.captureStart(5.003,5,5.02,.01),5.003);
const take={mode:"mr",from:3,to:3,rec:{at:5600,fromMs:8000,endMs:12000}};
c.tlOf=()=>({occ:[0,4000,8000].map((startMs,i)=>({pos:i+1,startMs,lenMs:4000,notes:[]})),notes:[]});
const issue=c.timingIssue({},take);
assert.equal(issue.at,4400);
assert.equal(c.alignedStart(take,issue,8650),4400);
assert.equal(c.alignedStart(take,issue,9850),null);
assert.equal(c.timingIssue({}, {...take,rec:{...take.rec,at:4400}}),null);
console.log("높음·낮음과 음 끝 변화 구분, 녹음 시계 및 파일 길이 대조 통과");
const single=[c.VCA.grade(161,180),...Array(6).fill(c.VCA.grade(null,null))];
assert.equal(c.VCA.referenceSummary(single).score,null);
single[1]=c.VCA.grade(0,null);
assert.equal(c.VCA.referenceSummary(single).score,50);
assert.equal(c.VCA.referenceSummary(single).timing,null);
single[2]=c.VCA.grade(null,0);
assert.ok(c.VCA.referenceSummary(single).timing>0);
assert.equal(c.VCA.referenceSummary([c.VCA.grade(161,null)]).pitch,0);
console.log("원곡 측정 부족과 실제 0점 구분 통과");
