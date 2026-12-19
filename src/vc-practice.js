/* 두 소절을 한 번에 부르기. 예전 한 소절 주소와 채점 범위는 그대로 둔다. */
function practiceKey(s,first){
  const a=s.phrases?.[first-1], b=s.phrases?.[first];
  if (!a) return "";
  return b && b.from===a.to+1 ? "p"+first+"-"+(first+1) : "p"+first;
}
/* 직접 고른 시작~끝은 사이의 간주도 포함한다. 기본 두 소절은 긴 간주 앞에서 나눈다. */
function rangeKey(first,last){return "p"+first+(last>first?"-"+last:"");}
function rangePicker(s,sc){
  if (!s.phrases?.length) return "";
  const start=sc?.idx||1, end=sc?.lastIdx||sc?.idx||Math.min(2,s.phrases.length);
  const options=sel=>s.phrases.map((p,j)=>`<option value="${j+1}" ${j+1===sel?"selected":""}>${j+1}소절 · ${esc(p.name || posLabel(s,p.from)+"마디")}</option>`).join("");
  return `<details class="range-pick"><summary>여러 소절 선택</summary><div>
    <label>시작<select data-side="start">${options(start)}</select></label>
    <label>끝<select data-side="end">${options(end)}</select></label>
    <button class="btn pri" data-act="range-apply" data-sid="${esc(s.id)}">${start}–${end}소절 연습</button></div></details>`;
}
function chosenRange(el,side){
  const start=el.querySelector('[data-side=start]'), end=el.querySelector('[data-side=end]');
  if (+start.value>+end.value) {
    if (side==="end") start.value=end.value; else end.value=start.value;
  }
  const a=+start.value,b=+end.value;
  el.querySelector("button").textContent=(a===b?a:a+"–"+b)+"소절 연습";
  return rangeKey(a,b);
}
document.addEventListener("change",e=>{
  if (e.target.matches?.(".range-pick select")) chosenRange(e.target.closest(".range-pick"),e.target.dataset.side);
});
ACT["range-apply"]=b=>{
  if (SING.starting) return;
  const el=b.closest(".range-pick"), key=chosenRange(el);
  el.open=false;
  cmpOff();
  go("#song/"+b.dataset.sid+"/sing/"+key);
};
function phraseChoices(s,sc){
  if (!s.phrases?.length) return "";
  const i=sc.idx||1, pair=practiceKey(s,i);
  const choices=[["p"+i,"한 소절"]];
  if (pair.includes("-")) choices.push([pair,"두 소절"]);
  return `<div class="practice-choice"><div class="seg" role="group" aria-label="한 번에 부를 범위">${choices.map(([key,text])=>
    `<a class="btn ${key===sc.key?"pri":""}" aria-current="${key===sc.key}" href="#song/${esc(s.id)}/sing/${key}">${text}</a>`).join("")}</div>${rangePicker(s,sc)}</div>`;
}
function takeActions(s,t,sc){
  const nextIdx=(sc.lastIdx||sc.idx||0)+1;
  const count=sc.lastIdx ? sc.lastIdx-sc.idx+1 : 1;
  const next=sc.idx && nextIdx<=s.phrases.length && (count===2 ? practiceKey(s,nextIdx) : rangeKey(nextIdx,Math.min(s.phrases.length,nextIdx+count-1)));
  const nextText=next && next.includes("-") ? "다음 "+next.slice(1).replace("-","–")+"소절" : "다음 소절";
  const sid=esc(s.id);
  return `<div class="practice-actions"><button class="btn big pri" data-act="try-again" data-tid="${esc(t.id)}">${IC.again} 다시 녹음</button>${next ?
    `<a class="btn big" href="#song/${sid}/sing/${next}">${nextText} ${IC.chev}</a>` :
    `<a class="btn big" href="#song/${sid}">구간 고르기</a>`}</div>`;
}
ACT["try-again"] = b=>{
  const t=TAKES[b.dataset.tid], s=t && songOf(t.song);
  const pos=Number(b.dataset.pos), key=pos?"m"+pos+"-"+pos:t?.scope;
  if (!s || SING.starting || !scopeOf(s,key)) return;
  if (pos && !t.res.measures.some(m=>m.pos===pos && !m.empty)) return;
  const original=reviewId===t.id && reviewBasis==="orig";
  cmpOff(); VA.stopAll();
  history.pushState(null,"","#song/"+s.id+"/sing/"+key);
  window.scrollTo(0,0); render();
  const start=document.querySelector("#sg-btns [data-act=sg-start]");
  if (!start || (t.mode==="mr" && !have("mr:"+s.id))) { toast("반주를 준비한 뒤 녹음 시작을 눌러 주세요."); return; }
  SING.reps=1;
  if (["mr","guide","none"].includes(t.mode)) { SING.mode=t.mode; SING.manual=true; }
  render();
  const button=document.querySelector("#sg-btns [data-act=sg-start]");
  if (pos || (t.retryOf && t.from===t.to)) button.dataset.retryOf=t.id;
  if (original) button.dataset.original="1";
  return ACT["sg-start"](button);
};
function partScores(s,t,sc){
  if (!sc.lastIdx || !t.res.notes) return "";
  return `<div class="part-scores">${Array.from({length:sc.lastIdx-sc.idx+1},(_,j)=>sc.idx+j).map(i=>{
    const p=s.phrases[i-1];
    const notes=t.res.notes.filter(n=>n.pos>=p.from && n.pos<=p.to);
    const result=(t.original?VCA.referenceSummary:VCA.summary)(notes.map(n=>VCA.grade(n.cents,n.onsetMs)));
    return `<div><span>${i}소절</span><b class="st ${result.st}">${result.score==null?"판정 제외":result.score+" / 100"}</b></div>`;
  }).join("")}</div>`;
}
/* 악보에서 실제로 노래하는 음 사이의 긴 쉼. 한 소절 앞의 여유는 채점 구간과 구분한다. */
function practiceRests(tl,sc,sp){
  const notes=sp.pickup.concat(VCSONG.sungNotes(tl,sc.from,sc.to)), out=[];
  if (!notes.length) return out;
  const first=notes[0].startMs;
  if (first>sp.startMs) out.push({from:sp.startMs,to:first,label:sc.kind==="all"||!tl.notes.some(n=>n.sing&&n.startMs<first)?"전주":"준비"});
  let end=first;
  for (const n of notes) {
    if (n.startMs-end>=3000) out.push({from:end,to:n.startMs,label:"간주"});
    end=Math.max(end,n.startMs+n.durMs);
  }
  if (end<sp.endMs) out.push({from:end,to:sp.endMs,label:sc.kind==="all"?"후주":"마무리"});
  return out;
}
function paintRest(now){
  const rest=SING.rests?.find(r=>now>=r.from && now<r.to);
  const box=document.getElementById("sg-rest");
  if (!box) return;
  box.hidden=!rest;
  if (!rest) return;
  const remaining=CMP.on && CMP.el?.id==="sg-foot" && CMP.k==="orig" && CMP.player && CMP.clock ? CMP.clock.fileMs(rest.to)-CMP.player.currentTime*1000 : rest.to-now;
  const left=Math.max(1,Math.ceil(remaining/1000));
  const closing=rest.label==="마무리" || rest.label==="후주";
  const label=rest.label+" · "+(closing?"종료까지 ": "노래까지 ")+left+"초";
  if (box.textContent!==label) box.textContent=label;
  return rest;
}

// 앞 마디는 반주만 들려준다. 못갖춘 음과 고른 범위의 음표만 가사와 같이 움직인다.
function visibleNotes(tl,sp,sc,from,to){
  return tl.notes.filter(x=>x.sing && !x.tiedInto && x.startMs+x.durMs>from && x.startMs<to &&
    ((x.pos>=sc.from && x.pos<=sc.to) || sp.pickup?.some(p=>p.pos===x.pos && p.k===x.k)));
}
function retryFlags(notes){
  return notes.filter(n=>!n.missed && (n.pSt==="bad" || n.tSt==="bad" || n.sSt==="bad"));
}
function retryBar(s,t,m,notes){
  const flags=retryFlags(notes);
  const detail=flags.slice(0,3).map(n=>{
    const why=[n.pSt==="bad"?(n.cents>0?"높음":"낮음"):"",n.tSt==="bad"?(n.onsetMs>0?"늦음":"빠름"):"",n.sSt==="bad"?"길이":""].filter(Boolean);
    return esc(n.lyric||VCSONG.midiName(n.midi,s.key))+" "+why.join("·");
  });
  const hint=timingIssue(s,t) ? "이전 녹음의 시작점 확인 필요" : detail.join(" / ")+(flags.length>3?" 외 "+(flags.length-3)+"개":"");
  return `<div class="retry-bar">${hint?`<p>다시 확인 · ${hint}</p>`:""}
    <button class="btn big pri full" data-act="try-again" data-tid="${esc(t.id)}" data-pos="${m.pos}">${IC.again} 이 마디 다시 녹음</button>
    <small>${prefOf().preBars!==0 && m.pos>1 ? "앞 구간부터 시작해 " : ""}${esc(m.label)}마디만 채점해요</small></div>`;
}
// 전곡과 한 마디의 서로 다른 범위를 섞지 않고, 양쪽에서 측정된 음과 박만 비교한다.
function matchedRetry(before,after,original=false){
  const prev=[],now=[];
  for (const n of after) {
    const a=before.find(x=>x.k===n.k && x.pos===n.pos && !!x.pickup===!!n.pickup && x.midi===n.midi);
    if (!a || a.missed || n.missed) continue;
    const pitch=Number.isFinite(a.cents)&&Number.isFinite(n.cents);
    const beat=Number.isFinite(a.onsetMs)&&Number.isFinite(n.onsetMs);
    if (!pitch && !beat) continue;
    const grade=x=>VCA.grade(pitch?x.cents:null,beat?x.onsetMs:null);
    prev.push(grade(a)); now.push(grade(n));
  }
  const summarize=original?ns=>VCA.referenceSummary(ns,Math.max(before.length,after.length)):VCA.summary;
  const prior=summarize(prev), current=summarize(now);
  const effective=now.filter(n=>(prior.pitch!=null && n.pScore!=null)||(prior.timing!=null && n.tScore!=null));
  return {before:prior.score,after:current.score,count:effective.length,
    fixed:prev.filter((x,i)=>((prior.pitch!=null && x.pSt==="bad") || (prior.timing!=null && x.tSt==="bad")) && !(prior.pitch!=null && now[i].pSt==="bad") && !(prior.timing!=null && now[i].tSt==="bad")).length};
}
function retryResult(s,t){
  const source=TAKES[t.retryOf];
  if (!source || source.song!==s.id || source.res?.silent) return "";
  const base=reviewCache.get(source.id)||source;
  const ref=t.original?vocalRefs.get(refKey(s)):null;
  const old=ref || base.res.version!==2 ? compareTake(s,base,ref) : base;
  const pos=t.from, m=old.res.measures.find(x=>x.pos===pos);
  if (!m) return "";
  const r=matchedRetry(m.notes.map(i=>old.res.notes[i]),t.res.notes.filter(n=>n.pos===pos),t.original);
  const ok=r.count && !timingIssue(s,old) && !timingIssue(s,t);
  return `<div class="judge-card"><b>${esc(m.label)}마디 · 다시 부른 결과</b>
    ${ok?`<p>이전 ${r.before}점 → 이번 ${r.after}점 · ${r.count}음 비교</p><small>두 번 모두 측정된 음정·박자 기준 · ${r.fixed}음이 허용 범위로 들어왔어요.</small>`:"<p>같은 위치에서 비교할 수 있는 측정값이 부족해요.</p>"}
    <a href="#song/${esc(s.id)}/take/${esc(source.id)}/m/${pos}">이전 녹음의 이 마디 보기</a></div>`;
}
