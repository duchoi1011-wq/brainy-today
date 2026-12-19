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
function studyLines(tl,rows,sp,sc,limit){
  const words=tl.notes.filter(n=>n.sing && n.lyric && !n.tiedInto);
  const starts=rows.map(([pos,index])=>words.indexOf(words.filter(n=>n.pos===pos)[index]));
  if (starts.some((n,i)=>n<0 || i && n<=starts[i-1])) return null;
  const out=[];
  rows.forEach((row,i)=>{
    const group=words.slice(starts[i],starts[i+1]);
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
  for (let i=1;i<out.length;i++) out[i-1].endMs=out[i].startMs;
  return out.length ? out : null;
}
function paintStudy(line){
  const el=document.getElementById("sg-study"), study=line?.study;
  if (!el) return;
  el.hidden=!study;
  if (!study || el._study===study) return;
  el._study=study;
  const [,,ko,words,en,kr]=study.row;
  el.open=false;
  el.innerHTML=`<summary><span>${esc(ko)}</span><b>해석 더보기</b></summary>
    <div><strong lang="en">${esc(study.en)}</strong>
    <h4>단어와 표현</h4>${words.split(" · ").map(w=>`<p>${esc(w)}</p>`).join("")}
    <h4>영어 문법</h4><p>${esc(en)}</p><h4>국어 문법 · 우리말 어순</h4><p>${esc(kr)}</p></div>`;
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
let screenOffset=0;
try { screenOffset=Math.max(-2000,Math.min(2000,Number(localStorage.getItem("vc.screenMs"))||0)); } catch {}
const offsetLabel=()=>screenOffset ? (Math.abs(screenOffset)/1000).toFixed(1)+"초 "+(screenOffset>0?"앞으로":"뒤로") : "기본";
ACT["screen-shift"]=b=>{
  screenOffset=b.dataset.step==="0"?0:Math.max(-2000,Math.min(2000,screenOffset+Number(b.dataset.step)));
  try { localStorage.setItem("vc.screenMs",screenOffset); } catch {}
  document.getElementById("sg-offset").textContent=offsetLabel();
  const el=document.getElementById("sg-foot");
  if (el && SING.st==="ready") cmpProgress(el,cmpCursor(el));
};
function syncControls(){
  return `<details class="fold" id="sg-sync"><summary>화면과 소리 맞추기<span class="sum" id="sg-offset">${offsetLabel()}</span></summary>
    <div class="in"><p class="small">소리가 먼저 들리면 화면을 앞당기고, 가사가 먼저 지나가면 늦춰 보세요. 이 기기의 화면만 바뀌고 채점은 그대로예요.</p>
    <div class="btns"><button class="btn" data-act="screen-shift" data-step="100">0.1초 앞당기기</button><button class="btn" data-act="screen-shift" data-step="-100">0.1초 늦추기</button><button class="btn" data-act="screen-shift" data-step="0">초기화</button></div></div></details>`;
}
