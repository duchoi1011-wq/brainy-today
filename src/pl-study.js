/* 입력 중 도착하는 동기화와 장소 탭 왕복에도 초안을 유지한다. */
const studyDrafts = new Map();
function studyDraft(pr){
  const key = pr ? pr.id : null;
  if (!studyDrafts.has(key)) studyDrafts.set(key, {name:"", goal:100, raw:"", base:pr?.base || "", start:"", plan:[], source:"", open:false});
  return studyDrafts.get(key);
}
const studyPr = () => pjList().find(x => x.id === pjSub());
const studyName = s => s.replace(/[\\/:*?"<>|#^\[\]]/g," ").replace(/\s+/g," ").trim().replace(/^\.+|\.+$/g,"");
const studyOpt = (v,label,current) => `<option value="${esc(v)}"${v===current?" selected":""}>${esc(label)}</option>`;
const studyLabel = (p,s) => [ppFace(s),ppChName(p,s.ch),s.name].filter(Boolean).join(" · ");
function studyFree(p,d){
  if (!p) return [];
  const data = palData(p);
  return data.slots.filter(s => !data.has(s) && (!d.start || String(s.ch) === d.start));
}
function studySources(pr){
  const groups=new Map();
  function add(key,label,text,def=""){
    if(!text) return;
    if(!groups.has(key))groups.set(key,{label,rows:[]});
    const clean=x=>String(x||"").replace(/\s+/g," ").replace(/\|/g,"/").trim();
    groups.get(key).rows.push(clean(text)+(def?" | "+clean(def):""));
  }
  FOREIGN.forEach(t=>add("f:"+t.cat,t.cat,t.term,t.def));
  LEARN_WORDS.forEach(t=>add("v:"+t.cat,"단어장 · "+t.cat,t.term,t.def));
  lnPages().forEach(p=>p.flow.forEach(line=>add("l:"+p.id,"체화 · "+p.title,line)));
  pjList().filter(p=>p!==pr).forEach(p=>p.items.forEach(it=>add("p:"+p.id,"프로젝트 · "+p.name,it.text,it.def)));
  const options=new Map();
  for(const [key,{label,rows}] of groups){
    for(let i=0;i<rows.length;i+=100){
      const chunk=rows.slice(i,i+100);
      options.set(key+":"+i,{label:label+" · "+(rows.length>100?(i+1)+"–"+(i+chunk.length):chunk.length+"개"),rows:chunk});
    }
  }
  return options;
}
function studyForm(pr){
  const d = studyDraft(pr), p = pals().find(x => x.name === d.base);
  const free = studyFree(p,d), pending = pjPend(pr?"mem-batch":"mem-new",x=>pr?x.project===pr.name:x.name===d.name);
  const sources = studySources(pr);
  const selected = d.plan.length && d.plan.every(r=>free.some(s=>s.no===r.face));
  const projectFields = pr ? "" : `
    <a class="small" href="#proj">‹ 프로젝트</a>
    <h3>새 암기 프로젝트</h3>
    <div class="study-fields"><label>프로젝트 이름<input class="pl-in" data-study="name" maxlength="40" placeholder="예: 중국어 100 · 발표 순서" value="${esc(d.name)}"></label>
    <label>목표 수<input class="pl-in" type="number" min="1" max="1000" data-study="goal" value="${esc(d.goal)}"></label></div>`;
  return `<section class="card stack study-form">${projectFields}
    <h2>${pr?"항목 더하기":"1. 외울 내용"}</h2>
    <div class="study-fields"><label>가져올 목록<select class="pl-in" data-study="source">${studyOpt("","직접 입력",d.source)}${[...sources].map(([key,group])=>studyOpt(key,group.label,d.source)).join("")}</select></label>
    <button class="btn ghost" data-study-action="import">목록 불러오기</button></div>
    <label>한 줄에 하나 · 뜻은 생략 가능<textarea class="pl-in" rows="5" data-study="raw" placeholder="How was your day? | 오늘 어땠어?&#10;明天见 | 내일 봐&#10;발표 첫 순서">${esc(d.raw)}</textarea></label>
    <p class="small muted">한 번에 100개까지 · 불러온 줄은 자유롭게 고쳐도 원본은 그대로예요.${pr?.src?" 저장하면 연결된 회화장에 추가돼요.":""}</p>
    ${pr?"":`<h2>2. 기반 선택</h2><label>만들어 둔 기반<select class="pl-in" data-study="base">${studyOpt("","장소를 선택하세요",d.base)}${pals().map(x=>studyOpt(x.name,x.name.slice(3)+(x.kind==="즉석"?" (즉석)":"")+" · 빈 면 "+studyFree(x,{}).length+"/"+slotsOf(x).length,d.base)).join("")}</select></label>
    <a class="btn ghost" href="#place/new" data-back="#proj/new">＋ 고정·즉석 기반 만들고 돌아오기</a>`}
    ${p?`<label>${esc(p.name.slice(3))} · 배치 범위<select class="pl-in" data-study="start">${studyOpt("","전체 장",d.start)}${p.chapters.map(c=>studyOpt(String(c.n),c.n+"장 "+c.name+" · 빈 면 "+studyFree(p,{start:String(c.n)}).length,d.start)).join("")}</select></label>
    <p class="small muted">남은 자리 ${free.length}개 · 이미 쓰는 면은 건너뛰어요.</p>
    ${p.chapters.length<10 && p.chapters.every(c=>c.slots.length===10)?`<button class="btn ghost" data-study-action="extend" ${pjPend("base-extend",x=>x.base===p.name).length?"disabled":""}>이 기반을 10장으로 늘리기 · 총 100면</button>`:""}
    ${pjErr(x=>x.kind==="base-extend"&&x.base===p.name)?`<p class="note">${esc(pjErr(x=>x.kind==="base-extend"&&x.base===p.name))}</p>`:""}`:""}
    <button class="btn ${selected?"ghost":"primary"}" data-study-action="plan">장·면 추천받기</button>
    ${d.plan.length ? selected ? `<div class="stack"><b>배치 미리보기 · ${d.plan.length}개</b><p class="small muted">내용과 겹치는 장소 이름을 우선하고 나머지는 걷는 순서로 놓았어요. 사용 중인 추천 자리를 고르면 두 항목이 서로 바뀌어요.</p>
    <div class="study-plan">${d.plan.map((r,i)=>`<div class="study-pair"><span>${i+1}. ${esc(r.text)}<small>${esc(r.def)}</small></span><select class="pl-in" aria-label="${i+1}번 자리" data-swap="${i}">${free.map(s=>studyOpt(s.no,studyLabel(p,s),r.face)).join("")}</select></div>`).join("")}</div></div>`:`<p class="note">빈 자리가 달라졌어요. 다시 추천받아 주세요.</p>`:""}
    ${d.message?`<p class="note" role="status">${esc(d.message)}</p>`:""}
    ${pending.length?`<p role="status">볼트에 저장하는 중…</p>`:`<button class="btn ${selected?"primary":"ghost"}" data-study-action="save" ${canWrite()?"":"disabled"}>${selected?d.plan.length+"개 배치하고 저장":pr?"배치 확인하기":"프로젝트 만들기"}</button>`}
    ${!pr?`<details><summary>회화장 원본과 계속 연결하려면</summary><p class="small">기존 면과 복습 기록을 그대로 공유해요. 다른 기반으로 연습하려면 위에서 목록을 불러오세요.</p><div class="btns">${["영어","중국어"].map(lang=>`<button class="btn ghost sm" data-link-talk="${lang} 회화장">${lang} 회화장 연결</button>`).join("")}</div></details>`:""}
    ${!pr && pjErr(x=>x.kind==="mem-new"&&x.name===d.name)?`<p class="note">${esc(pjErr(x=>x.kind==="mem-new"&&x.name===d.name))}</p>`:""}
  </section>`;
}
function studyPlan(d,pr){
  const p = pals().find(x=>x.name===d.base);
  if (!p) return "기반을 선택해 주세요.";
  const free = studyFree(p,d), seen = new Set((pr?.items||[]).map(it=>it.text));
  const rows = [];
  let skipped = 0;
  for (const line of d.raw.split("\n")){
    if (!line.trim()) continue;
    const [text,def="",extra] = line.split(/[|\t]/).map(s=>s.trim().replace(/\s+/g," "));
    if (!text || extra!==undefined || Math.max(text.length,def.length)>300) return "한 줄에 내용과 뜻을 300자씩, 구분자는 하나만 써 주세요.";
    if (seen.has(text)){ skipped++; continue; }
    seen.add(text); rows.push({text,def});
  }
  if (!rows.length) return skipped?"모두 이미 들어 있어요.":"외울 내용을 먼저 입력해 주세요.";
  if (rows.length>100) return "100개씩 나눠 주세요.";
  if (rows.length>free.length) return `빈 면이 ${rows.length-free.length}개 부족해요. 범위를 넓히거나 장소에서 장을 추가해 주세요.`;
  // 먼저 일치하는 물건을 예약해 앞선 무관한 항목이 차지하지 않게 한다.
  for (const row of rows){
    const phrase = (row.text+" "+row.def).toLowerCase();
    const i = free.findIndex(s=>s.name?.length>=2 && phrase.includes(s.name.toLowerCase()));
    if (i>=0) row.face = free.splice(i,1)[0].no;
  }
  for (const row of rows) if (!row.face) row.face = free.shift().no;
  d.plan=rows;
  return skipped?`중복 ${skipped}개를 제외했어요.`:"";
}
document.addEventListener("input",e=>{
  const k=e.target.dataset.study;
  if (!k) return;
  const d=studyDraft(studyPr());
  d[k]=e.target.value; d.message="";
  if (k==="base") d.start="";
  if (["base","raw","start"].includes(k)){
    d.plan=[];
    e.target.closest("section").querySelector(".study-plan")?.parentElement.remove();
    const save=e.target.closest("section").querySelector('[data-study-action="save"]');
    if(save) save.textContent="배치 확인하기";
  }
});
document.addEventListener("change",e=>{
  const i=e.target.dataset.swap;
  if (i!==undefined){
    const rows=studyDraft(studyPr()).plan, other=rows.find(x=>x.face===e.target.value);
    if (other) other.face=rows[i].face;
    rows[i].face=e.target.value;
    for(const el of document.querySelectorAll("[data-swap]")) el.value=rows[el.dataset.swap].face;
  } else if (["base","start"].includes(e.target.dataset.study)){ e.target.blur(); render(); }
});
document.addEventListener("click",e=>{
  const el=e.target.closest("[data-study-action],[data-link-talk]");
  if (!el) return;
  const pr=studyPr(), d=studyDraft(pr), a=el.dataset.studyAction, src=el.dataset.linkTalk || "";
  const warn=msg=>{d.message=msg;toast(msg);render();};
  if (a==="extend"){
    if(confirm("기존 장소와 기록을 유지하고 10장까지 빈 장을 추가할까요?")) sendEdit({kind:"base-extend",base:d.base},"10장까지 늘려요");
    return;
  }
  if (a==="import"){
    const lines=studySources(pr).get(d.source)?.rows || [];
    if (!lines.length) return warn("먼저 가져올 목록을 선택해 주세요.");
    d.raw=[d.raw,...lines].filter(Boolean).join("\n");d.plan=[];d.message="";render();return;
  }
  if (a==="plan" || (!src && !d.plan.length && (pr || d.raw.trim()))){
    d.plan=[];d.message=studyPlan(d,pr);render();
    document.querySelector(".study-plan,.study-form .note")?.scrollIntoView({block:"center"});return;
  }
  if (!d.base) return warn("기반을 선택해 주세요.");
  if(src && (d.raw.trim() || !pals().some(p=>p.name===d.base && p.for===src))) return warn("원본 연결은 입력 칸을 비우고 해당 회화장의 기존 기반을 골라 주세요.");
  const available=new Set(studyFree(pals().find(p=>p.name===d.base),d).map(s=>s.no));
  if(d.plan.some(r=>!available.has(r.face))) return warn("자리가 바뀌었어요. 다시 추천받아 주세요.");
  const name=studyName(d.name);
  if(!pr && (!name || name==="new" || pjList().some(p=>p.name===name))) return warn("새 프로젝트 이름을 적어 주세요.");
  if(!pr && !(Number.isInteger(+d.goal)&&+d.goal>=1&&+d.goal<=1000)) return warn("목표는 1~1000 사이 정수로 적어 주세요.");
  d.name=name;
  const req=pr?{kind:"mem-batch",project:pr.name}:{kind:"mem-new",name,goal:+d.goal,src};
  if(sendEdit({...req,base:d.base,items:d.plan.map(r=>({...r}))},"볼트로 보냈어요")){
    if(!pr){PJ_MADE[name]=Date.now();}
    else d.submitted=d.plan;
  }
});

/* back = 기반을 만든 뒤 돌아갈 주소 — 「＋ 기반 만들기」 링크의 data-back(#proj/new · #learn/<주제>/3). 없으면 만든 기반의 장소 화면으로.
   돌아가면 그 화면에서 새 기반이 골라져 있다(프로젝트 초안의 기반 · 체화 ③ 기반에 놓기의 기반 칩) */
const baseDraft={name:"",count:10,chapters:[],faces:[],back:"",permanent:false};
const baseBackName=b=>b.back==="#proj/new"?"프로젝트 초안":b.back?"체화 페이지":"장소";
const studyRoutes={
  "책상":"의자 팔걸이 서랍 노트북 키보드 마우스 모니터 스피커 조명 컵",
  "몸":"발가락 발목 무릎 허리 배 가슴 어깨 목 코 정수리",
  "집":"현관 복도 거실 주방 식탁 욕실 침실 옷방 서재 베란다",
  "회사":"입구 로비 엘리베이터 복도 사무실 내자리 회의실 휴게실 탕비실 출구"
};
function baseNewHtml(){
  const b=baseDraft, busy=pjPend("base-new").length, err=pjErr(x=>x.kind==="base-new"&&x.name===b.name);
  return `<section class="card stack study-form">
    <a href="${esc(b.back||"#place")}">‹ ${baseBackName(b)}</a><h3>기반 만들기</h3>
    <p class="small muted">익숙한 길을 고르면 추천 순서가 채워져요. 실제로 걷는 순서에 맞춰 고쳐 보세요.</p>
    <div class="chips">${Object.keys(studyRoutes).map(k=>`<button class="chip" data-route-name="${k}">${k} · ${["집","회사"].includes(k)?"10장":"10면"}</button>`).join("")}</div>
    <label>기반 이름<input class="pl-in" data-base-field="name" maxlength="37" value="${esc(b.name)}" placeholder="예: 내 방"></label>
    <div class="study-fields"><label>용도<select class="pl-in" data-base-field="permanent">${studyOpt("0","즉석 · 바로 쓰기",+b.permanent+"")}${studyOpt("1","고정 · 여러 번 쓰기",+b.permanent+"")}</select></label>
    <label>면 수 · 1~100<input type="number" class="pl-in" min="1" max="100" data-base-field="count" value="${esc(b.count)}"></label></div>
    ${Array.from({length:Math.ceil(b.count/10)},(_,i)=>`<details data-keep="chapter-${i}" ${i===0?"open":""}><summary>${i+1}장 · ${esc(b.chapters[i]||"이름 정하기")}</summary>
    <input class="pl-in" data-chapter="${i}" maxlength="40" aria-label="${i+1}장 이름" placeholder="장 이름" value="${esc(b.chapters[i]||"")}">
    <div class="study-grid">${Array.from({length:Math.min(10,b.count-10*i)},(_,j)=>`<label>${j+1}면<input class="pl-in" maxlength="40" data-seat="${10*i+j}" value="${esc(b.faces[10*i+j]||"")}"></label>`).join("")}</div></details>`).join("")}
    ${err?`<p class="note">${esc(err)}</p>`:""}
    <button class="btn primary" data-base-save ${!canWrite()||busy?"disabled":""}>${busy?"저장 중…":b.back==="#proj/new"?"이 기반으로 프로젝트 계속하기":b.back?"이 기반에 놓으러 돌아가기":"기반 저장"}</button></section>`;
}
document.addEventListener("input",e=>{
  const {baseField,chapter,seat}=e.target.dataset, b=baseDraft,v=e.target.value;
  if(baseField || chapter!==undefined || seat!==undefined)b.dirty=true;
  if(baseField==="name") b.name=v;
  if(baseField==="permanent") b.permanent=v==="1";
  if(chapter!==undefined) b.chapters[chapter]=v;
  if(seat!==undefined) b.faces[seat]=v;
});
document.addEventListener("change",e=>{
  if(e.target.dataset.baseField!=="count")return;
  baseDraft.count=Math.max(1,Math.min(100,Math.floor(+e.target.value)||1));
  e.target.blur();render();
});
document.addEventListener("click",e=>{
  const k=e.target.closest("[data-route-name]")?.dataset.routeName,b=baseDraft;
  const nb=e.target.closest('a[href="#place/new"]'); if(nb) b.back=nb.dataset.back||"";
  if(k){
    const permanent=["집","회사"].includes(k), route=studyRoutes[k].split(" ");
    const anchors="문턱 손잡이 스위치 왼쪽벽 왼쪽모서리 정면 중앙 오른쪽모서리 오른쪽벽 천장등".split(" ");
    if(b.dirty && !confirm("직접 적은 이름과 순서를 추천안으로 바꿀까요?"))return;
    let name=k, n=2;
    while(pals().some(p=>p.name==="궁전-"+name)) name=k+" "+n++;
    Object.assign(b,{name,dirty:false,count:permanent?100:10,permanent,chapters:permanent?route:[k],faces:permanent?route.flatMap(()=>anchors):route});
    render();return;
  }
  if(!e.target.closest("[data-base-save]")) return;
  const name=studyName(b.name);
  if(!name || pals().some(p=>p.name==="궁전-"+name)) return toast("겹치지 않는 기반 이름을 적어 주세요.");
  b.name=name;
  if(sendEdit({kind:"base-new",name,count:b.count,permanent:b.permanent,chapters:b.chapters.slice(0,Math.ceil(b.count/10)),faces:b.faces.slice(0,b.count)},"기반을 볼트로 보냈어요")) b.waiting=name;
});
function studySync(){
  const b=baseDraft;
  if(b.waiting && pals().some(p=>p.name==="궁전-"+b.waiting)){
    const base="궁전-"+b.waiting,back=b.back;
    if(back==="#proj/new") Object.assign(studyDraft(),{base,start:"",plan:[]});
    else if(back.startsWith("#learn/")){   /* 체화 ③ — 돌아가면 새 기반 칩이 골라져 있고 「이 기반에 n줄 놓기」만 누르면 된다 */
      const file=decodeURIComponent(back.split("/")[1]||""), pg=lnPages().find(x=>x.id===file);
      if(pg) LE.base={file,name:base,from:lnFreeFrom(base,lnView(pg).flow.length,file)};
    }
    Object.assign(b,{waiting:"",dirty:false,back:"",name:"",count:10,permanent:false,chapters:[],faces:[]});
    if(location.hash==="#place/new") location.hash=back?back.slice(1):"place/"+encodeURIComponent(base);
  }
  for(const pr of pjList()){
    if(studyDrafts.get(null)?.name===pr.name && PJ_MADE[pr.name]){
      studyDrafts.delete(null);delete PJ_MADE[pr.name];
      if(location.hash==="#proj/new") location.hash="proj/"+encodeURIComponent(pr.id);
    }
    const d=studyDrafts.get(pr.id);
    if(d?.submitted && d.submitted===d.plan && d.plan.every(r=>pr.items.some(it=>it.text===r.text))) Object.assign(d,{raw:"",plan:[],submitted:null,message:""});
  }
}
function studyProgress(pr){
  const p=pals().find(p=>p.name===pr.base),its=pr.items||[];
  if(!p||!its.length)return "";
  return `<section class="card stack"><h2>장별 진도</h2>${p.chapters.map(c=>{
    const rows=its.filter(it=>pjFace(it).startsWith(c.n+"-"));
    if(!rows.length)return "";
    const bound=rows.filter(it=>it.bind).length, due=rows.filter(pjDue).length;
    const t=pjToday({items:rows})?.it||rows[0];
    return `<a class="study-unit" href="${pjPlaceHref(pr.base,pjFace(t))}/${encodeURIComponent(pr.id+"-"+t.n)}"><b>${c.n}장 ${esc(c.name)} · ${rows.length}개</b><span>결합 ${bound}/${rows.length} · 복습 성공 ${rows.filter(it=>+it.stage>0).length} · 장기 기억 ${rows.filter(it=>+it.stage>=5).length} · 오늘 ${due}</span>${pjBar({items:rows,goal:rows.length})}</a>`;
  }).join("")}<p class="small muted">복습 성공은 현재 1단계 이상, 장기 기억은 5단계예요. 장을 누르면 복습할 면부터 열려요.</p></section>`;
}
function studyWords(all){
  return `<details data-keep="words"><summary>10개씩 진도 보기 · ${Math.ceil(all.length/10)}단위</summary>${Array.from({length:Math.ceil(all.length/10)},(_,i)=>{
    const a=all.slice(i*10,i*10+10);
    return `<div class="study-unit"><b>${i*10+1}–${i*10+a.length} · ${esc(a[0].term)}</b><span>매개 ${a.filter(t=>t.hook).length}/${a.length} · 복습 성공 ${a.filter(t=>+t.stage>0).length} · 오늘 ${a.filter(isDue).length}</span><div class="chips">${a.map(t=>`<button class="chip" data-wopen="${esc(t.id)}">${esc(t.term)}</button>`).join("")}</div></div>`;
  }).join("")}</details>`;
}
let studyRevealed="";
window.addEventListener("hashchange",()=>{studyRevealed="";});
document.addEventListener("toggle",e=>{
  const el=e.target;
  if (!el.isConnected) return;
  if(el.matches("[data-study-add]")) studyDraft(studyPr()).open=el.open;
  if(el.matches("[data-recall]")) studyRevealed=el.open?el.dataset.recall:"";
},true);
