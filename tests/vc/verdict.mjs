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
