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
const out={currentTime:10,outputLatency:.15,getOutputTimestamp:()=>({contextTime:9.82,performanceTime:1000})};
assert.equal(c.VA.outputTime(out,1030),9.85);
assert.equal(c.VA.outputTime(out,1100),9.92);
assert.equal(c.VA.outputTime(out,1500),9.85);
assert.equal(c.VA.outputTime({currentTime:5,baseLatency:.03},100),4.97);
assert.equal(c.VA.outputTime({currentTime:5,getOutputTimestamp(){throw Error();}},100),5);
const guide={notes:[1,2,3,4].map(pos=>({pos,k:0,sing:true,startMs:pos*100,durMs:100}))};
const range={from:2,to:3};
assert.equal(c.visibleNotes(guide,{},range,0,500).map(n=>n.pos).join(),"2,3");
assert.equal(c.visibleNotes(guide,{pickup:[guide.notes[0]]},range,0,500).map(n=>n.pos).join(),"1,2,3");
console.log("기기 출력 시각, 오래된 시각·미지원 대체, 준비 구간 음표 확인 통과");
const oldBar=[{pos:4,k:1,midi:65,cents:80,onsetMs:40},{pos:4,k:2,midi:60,cents:-90,onsetMs:null}];
const newBar=[{...oldBar[0],cents:20},{...oldBar[1],missed:true}];
c.levelOf=()=>"pro";   /* 앱에선 vc-verdict.js — 이 시험은 녹음 때와 같은 전공 경계로 */
const cmp=c.matchedRetry(oldBar,newBar);
assert.equal(cmp.count,1);
assert.equal(cmp.fixed,1);
assert.equal(cmp.after,100);
assert.ok(cmp.before<cmp.after);
assert.equal(c.matchedRetry(oldBar,[{...newBar[0],pos:5}]).count,0);
assert.equal(c.matchedRetry(oldBar,[{...newBar[0],cents:null}]).fixed,0);
assert.equal(c.retryFlags([{pSt:"bad",tSt:"bad"},{pSt:"warn"},{missed:true,pSt:"bad"}]).length,1);
/* 같은 재시도도 단계가 넉넉할수록 점수가 내려가지 않는다 — 녹음 문서는 그대로 */
const lv=k=>c.matchedRetry(oldBar,newBar,false,k);
assert.ok(lv("easy").before>=lv("mid").before && lv("mid").before>=lv("pro").before);
assert.equal(lv("easy").after,100);
console.log("마디 재시도 · 같은 위치의 공통 측정값만 비교 통과");
// 악보만 미리 듣기. 녹음 및 파일 재생 없이 선택한 범위의 음만 예약한다.
const play=c.vmPlay=vm.runInContext("("+views.slice(views.indexOf("async function cmpPlay("),views.indexOf("function previewClock(")).trim()+")",c);
const foot={id:"sg-foot",dataset:{sid:"sample",a:2,from:0,to:1000}};
const state={gen:1,rate:1};
let scheduled;
Object.assign(c,{CMP:state,location:{hash:"sing"},songOf:()=>({}),tlOf:()=>guide,
 SING:{span:{pickup:[]},scope:range},cmpOff:()=>state.gen++,cmpMatch:x=>x,
 cmpPaint(){},cmpTick(){},metroSync(){},requestAnimationFrame(){},VA:{ctx:()=>({state:"running"}),
 playNotes:async(ns,start,rate)=>{scheduled={ns,start,rate};return 2.5;}}});
await play(foot,"score",0);
assert.equal(scheduled.ns.map(n=>n.pos).join(),"2,3");
assert.equal(scheduled.start,50);
assert.equal(state.t0,2.5);
assert.equal(scheduled.rate,1);
state.rate=0.5;
await play(foot,"score",275);
assert.equal(scheduled.rate,0.5);
c.VA.outputTime=()=>3;
const nowAtRate=vm.runInContext("("+views.slice(views.indexOf("function cmpNow("),views.indexOf("\n}",views.indexOf("function cmpNow("))+2)+")",c);
assert.equal(nowAtRate(),525);
state.player={currentTime:0.25};
state.pos=0;
assert.equal(nowAtRate(),525);
assert.equal(scheduled.start,275);
assert.equal(scheduled.ns[0].durMs,25);
console.log("녹음 전 악보 미리 듣기와 중간 탐색 통과");
c.SING.clip={on:true,a:215,b:385};
await play(foot,"score",500);
assert.equal(scheduled.start,215);
assert.equal(state.to,385);
assert.equal(scheduled.ns.at(-1).durMs,85);
assert.equal(scheduled.rate,.5);
c.SING.clip.on=false;
await play(foot,"score",250);
assert.equal(scheduled.start,250);
assert.equal(scheduled.ns.at(-1).durMs,100);
console.log("클립 시작 복귀·끝 음 자르기·배속·반복 해제 통과");
const combined=[{lyric:"I try",startMs:1100,durMs:100,pos:1,k:0,sing:true}];
const cues=[["I",1000,1300],["try",1300,2800]];
const split=c.timedLyrics(combined,cues);
assert.equal(split.length,2);
assert.equal(split[1].durMs,1500);
assert.equal(combined[0].startMs,1100);
assert.equal(c.timedLyrics(combined,[["I",1000,1400],cues[1]]),combined);
assert.equal(c.timedLyrics(combined,[["We",1000,1300],cues[1]]),combined);
console.log("가사 단어 분리·긴 음·채점 시각 보존·변경 가사 대체 통과");
// 소절 경계에서 앞 마디에 속한 끝음을 다시 가져오지 않는다.
const splitBar=c.VCSONG.timeline({bpm:100,measures:[
 {n:1,notes:[{beat:3,dur:1,midi:62}]},{n:1,phraseStart:true,notes:[{beat:0,dur:1,midi:64}]}]});
assert.equal(c.VCSONG.pickupNotes(splitBar,2).length,0);
splitBar.occ[1].phraseStart=false;
assert.equal(c.VCSONG.pickupNotes(splitBar,2).length,1);
