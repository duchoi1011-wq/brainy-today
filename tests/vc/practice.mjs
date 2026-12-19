/* 합성 악보에서 두 소절, 쉼, 원곡 생략 구간, 기기 녹음의 재생용 사본 확인 */
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const c=vm.createContext({ACT:{},document:{addEventListener(){}},addEventListener(){},console,Blob});
c.window=c;
const load=name=>readFileSync(new URL("../../src/vc-"+name+".js",import.meta.url),"utf8");
for (const name of ["song","analyze","practice","audio"]) vm.runInContext(load(name),c);
const views=load("views"), core=load("core");
vm.runInContext(views.slice(views.indexOf("function previewClock"),views.indexOf("function cmpNow")),c);
vm.runInContext(core.slice(core.indexOf("function scopeOf"),core.indexOf("const posLabel")),c);
const s={phrases:[{from:2,to:3},{from:4,to:5},{from:8,to:9}]};
const tl={occ:Array.from({length:10},(_,i)=>({pos:i+1,sing:i!==0})),
  notes:[{pos:2,sing:true,startMs:4300,durMs:550},{pos:4,sing:true,startMs:5050,durMs:2000},{pos:8,sing:true,startMs:14900,durMs:900}]};
c.tlOf=()=>tl;
assert.equal(c.practiceKey(s,1),"p1-2");
assert.equal(c.practiceKey(s,2),"p2");
assert.equal(c.practiceKey(s,3),"p3");
assert.equal(c.practiceKey(s,4),"");
assert.equal(c.scopeOf(s,"p1-2").to,5);
assert.equal(c.scopeOf(s,"p1").to,3);
assert.equal(c.scopeOf(s,"p2-3").to,9);
assert.equal(c.scopeOf(s,"p1-3").lastIdx,3);
assert.equal(c.scopeOf(s,"p3-1"),null);
assert.equal(c.scopeOf(s,"p1-4"),null);
assert.equal(c.rangeKey(2,2),"p2");
assert.equal(c.rangeKey(1,3),"p1-3");
const rests=c.practiceRests(tl,c.scopeOf(s,"all"),{pickup:[],startMs:0,endMs:19000});
assert.equal(rests.map(r=>r.label).join(","),"전주,간주,후주");
assert.equal(rests[1].to,14900);
const clock=c.previewClock({fileMs:t=>Math.max(12000,t-4000),songMs:t=>t+4000},11550,16000);
for (const ms of [11550,11600,13999,16000,19000]) assert.equal(clock.songMs(clock.fileMs(ms)),ms);
assert.equal(clock.fileMs(11550),7550);
const source=c.VA.wav(new Float32Array(16000).fill(.01),16000);
c.VDB={get:async()=>source};
const f=await c.VA.warm("rec:example");
assert(f.gain>1 && f.samples.length===16000 && f.sr===16000);
assert.equal(f.blob,source);
console.log("두 소절·간주·마지막 소절·미리듣기 시각·작은 녹음 확인 통과");

vm.runInContext(load("study"),c);
c.lyJoin=xs=>xs.join(" ").replace(/- /g,"");
const lyricTl={notes:["New","mor-","ning","We","sing"].map((lyric,i)=>
  ({lyric,k:i,pos:i<2?1:2,sing:true,startMs:1000+i*400,durMs:400,midi:60}))};
const lessons=[[1,0],[2,1]], scope={from:1,to:2};
const lines=c.studyLines(lyricTl,lessons,{},scope,40);
assert.equal(lines[0].study.en,"New morning");
assert.equal(lines[1].study.en,"We sing");
assert.equal(lines[0].endMs,2200);
assert.equal(c.studyLines(lyricTl,[[9,2]],{},scope,40),null);
const adjust=c.vocalClock(lyricTl,{"2.2":[60,1800,500,-8,-120]});
assert.equal(adjust(1680),1800);
assert.equal(adjust(2200),2200);
assert.equal(c.vocalClock(lyricTl,{})(1400),1400);
let prev=0;
for(let ms=1;ms<4000;ms++){assert.ok(adjust(ms)>=prev);prev=adjust(ms);}
console.log("마디를 넘는 영어 단어·문장, 원곡 음절 시작 및 진행 방향 확인 통과");
