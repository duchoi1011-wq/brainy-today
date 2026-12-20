/* 개인 곡 학습 자료. 펼친 마디와 가사가 있는 음절 순번으로 문장을 잇는다. */
const lessons = new Map();
async function loadStudy(s){
  if (!s.mediaRev || lessons.has(refKey(s))) return;
  const key=refKey(s);
  lessons.set(key,null);
  try {
    const data=await BRAINY.fetch("vc.study/"+s.id);
    lessons.set(key, data?.rev===s.mediaRev && Array.isArray(data.lines) ? data.lines : []);
    const r=route();
    if (r.v==="sing" && r.sid===s.id && lessons.get(key).length) safeRender();
  } catch { lessons.delete(key); }
}
// 보컬에서 맞춘 단어 시각은 가사 표시에만 쓴다. 악보를 고친 줄은 기존 음표로 돌아간다.
function timedLyrics(group,cues){
  if (!Array.isArray(cues) || !group.length) return group;
  const tokens=group.flatMap(n=>n.lyric.trim().split(/\s+/).map(lyric=>({...n,lyric})));
  if (tokens.length!==cues.length || !tokens.every((n,i)=>{
    const c=cues[i];
    return Array.isArray(c) && c[0]===n.lyric && Number.isFinite(c[1]) && Number.isFinite(c[2]) &&
      c[1]>=0 && c[2]>c[1] && Math.abs(c[1]-n.startMs)<1500 && (!i || c[1]>=cues[i-1][2]);
  })) return group;
  return tokens.map((n,i)=>({...n,startMs:cues[i][1],durMs:cues[i][2]-cues[i][1],timed:true}));
}
function studyLines(tl,rows,sp,sc,limit){
  const words=tl.notes.filter(n=>n.sing && n.lyric && !n.tiedInto);
  const starts=rows.map(([pos,index])=>words.indexOf(words.filter(n=>n.pos===pos)[index]));
  if (starts.some((n,i)=>n<0 || i && n<=starts[i-1])) return null;
  const out=[];
  rows.forEach((row,i)=>{
    const group=timedLyrics(words.slice(starts[i],starts[i+1]),row[6]);
    const study={en:lyJoin(group.map(n=>n.lyric)),row};
    const selected=group.filter(n=>n.pos>=sc.from && n.pos<=sc.to ||
      sp.pickup?.some(x=>x.pos===n.pos && x.k===n.k));
    let line=[];
    const flush=()=>{
      if (!line.length) return;
      const last=line[line.length-1];
      out.push({words:[line],startMs:line[0].startMs,endMs:last.startMs+last.durMs,study});
      line=[];
    };
    for (const n of selected){
      const last=line[line.length-1];
      if (last && !last.lyric.endsWith("-") && (n.startMs-last.startMs-last.durMs>2500 ||
          lyJoin([...line,n].map(x=>x.lyric)).length>limit)) flush();
      line.push(n);
    }
    flush();
  });
  for (let i=1;i<out.length;i++) {
    const prev=out[i-1],next=out[i];
    // 숨을 쉬는 사이에는 다음 줄을 미리 보여 주고, 긴 끝음은 끝까지 표시한다.
    prev.endMs=next.words[0][0].timed ? Math.min(next.startMs,Math.max(prev.endMs,next.startMs-650)) : next.startMs;
  }
  return out.length ? out : null;
}
function paintStudy(line){
  const el=document.getElementById("sg-study"), study=line?.study;
  if (!el) return;
  el.hidden=!study;
  if (!study || el._study===study) return;
  el._study=study;
  const [,,ko,words,en,analysis]=study.row;
  const parts=Array.isArray(analysis?.parts) ? analysis.parts : [];
  el.open=false;
  el.innerHTML=`<summary><span>${esc(ko)}</span><b>영어 분석</b></summary>
    <div><strong lang="en">${esc(study.en)}</strong>
    ${parts.length ? `<h4>문장 구조</h4><div class="grammar-parts">${parts.map(([role,text])=>`<div><small>${esc(role)}</small><b>${esc(text)}</b></div>`).join("")}</div>` : ""}
    <h4>영문법 포인트</h4><p>${esc(en)}</p>
    <h4>단어와 표현</h4>${words.split(" · ").map(w=>`<p>${esc(w)}</p>`).join("")}</div>`;
  el.ontoggle=()=>{ if (el.open && CMP.on && CMP.el?.id==="sg-foot") cmpOff(); };
}
/* 원곡을 들을 때만 측정한 보컬 시작과 악보 사이를 보간한다.
   누락된 음은 악보 시각 유지. 실제 반주·채점 시각은 바꾸지 않는다. */
function vocalClock(tl,ref){
  const pairs=[];
  for (const x of tl.notes) {
    if (!x.sing || x.tiedInto) continue;
    const a=ref?.[x.pos+"."+x.k];
    const offset=a && x.midi===a[0] && Math.abs(x.startMs-a[1])<2 && Number.isFinite(a[4]) ? a[4] : 0;
    const t=x.startMs, prev=pairs[pairs.length-1];
    if (prev && t<=prev.t) continue;
    const next=prev ? Math.max(prev.ms+1,t+offset) : t+offset;
    pairs.push({ms:next,t});
  }
  return now=>{
    let i=pairs.findIndex(p=>p.ms>now);
    if (i<0) i=pairs.length;
    const a=pairs[i-1],b=pairs[i];
    if (a && b && b.ms-a.ms<=2000) return a.t+(now-a.ms)*(b.t-a.t)/(b.ms-a.ms);
    const p=a && now-a.ms<700?a:b;
    return p && Math.abs(now-p.ms)<700 ? now+(p.t-p.ms)*(1-Math.abs(now-p.ms)/700) : now;
  };
}
