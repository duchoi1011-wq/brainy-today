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
  if (!s || SING.starting || !scopeOf(s,t.scope)) return;
  cmpOff(); VA.stopAll();
  history.pushState(null,"","#song/"+s.id+"/sing/"+t.scope);
  window.scrollTo(0,0); render();
  const start=document.querySelector("#sg-btns [data-act=sg-start]");
  if (!start || (t.mode==="mr" && !have("mr:"+s.id))) { toast("반주를 준비한 뒤 녹음 시작을 눌러 주세요."); return; }
  SING.reps=1;
  if (["mr","guide","none"].includes(t.mode)) { SING.mode=t.mode; SING.manual=true; }
  render();
  return ACT["sg-start"](document.querySelector("#sg-btns [data-act=sg-start]"));
};
function partScores(s,t,sc){
  if (!sc.lastIdx || !t.res.notes) return "";
  return `<div class="part-scores">${Array.from({length:sc.lastIdx-sc.idx+1},(_,j)=>sc.idx+j).map(i=>{
    const p=s.phrases[i-1];
    const notes=t.res.notes.filter(n=>n.pos>=p.from && n.pos<=p.to);
    const result=VCA.summary(notes.map(n=>VCA.grade(n.cents,n.onsetMs)));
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
