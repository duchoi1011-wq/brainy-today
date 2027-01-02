/* 한 일 이야기. 현재 체크와 기록 시점을 분리한다. 사용자 데이터는 화면에서만 읽는다. */
const WorkStory = (() => {
  const instances = new Map();
  const colors = ["#087b70","#435eae","#b75232","#74529d","#946113"];
  function picture(book, i, done, total) {
    const color = colors[i % colors.length], f = total ? done/total : 0;
    const top = 88 - Math.round(72*f);
    const ink = book
      ? '<path d="M11 23Q38 12 60 27Q82 12 109 23V83Q83 73 60 88Q37 73 11 83Z"/><path d="M60 27V87M20 36Q34 29 50 37M20 46Q34 39 50 47M20 56Q34 49 50 57M20 66Q34 59 50 67M70 55L78 47L87 52L100 34M70 65Q87 56 100 64"/><path d="M83 19V41L90 35L97 41V19"/>'
      : '<path d="M16 88V40L41 22L64 40V88ZM64 88V31H100V88ZM78 31V17H93V31M31 88V67H47V88M25 48H34V57H25ZM45 48H54V57H45ZM73 43H80V51H73ZM86 43H93V51H86ZM73 60H80V68H73ZM86 60H93V68H86Z"/>';
    const fill = book ? '<path d="M11 23Q38 12 60 27Q82 12 109 23V83Q83 73 60 88Q37 73 11 83Z"/>' : '<path d="M16 88V40L41 22L64 40V31H78V17H93V31H100V88Z"/>';
    return `<svg viewBox="0 0 120 98" aria-hidden="true" fill="none" stroke-linejoin="round" stroke-linecap="round">
      <circle cx="60" cy="49" r="45" fill="${color}" opacity=".08"/>
      <g stroke="${color}" stroke-width="3" opacity=".6" stroke-dasharray="3 5">${ink}</g>
      <g style="clip-path:inset(${top/98*100}% 0 0)" fill="${color}">${fill}<g stroke="white" fill="none" stroke-width="2.4">${ink}</g></g>
      ${f===1?'<circle cx="98" cy="22" r="15" fill="#057359"/><path d="M91 22L96 27L105 17" stroke="white" stroke-width="4"/>':""}
      </svg>`;
  }
  function mount(root, scope, rows, book) {
    if (!root) return;
    const kind = book ? "course" : "pw";
    let prev = instances.get(kind);
    const signature = JSON.stringify([scope,rows]);
    if (prev?.root===root && prev.signature===signature) return;
    const resume = prev?.scope===scope && prev.playing() && !document.hidden;
    if (prev) prev.stop();
    if (!rows.length) { root.replaceChildren(); instances.delete(kind); return; }
    const shots = [];
    rows.forEach((r,i) => {
      const entries = r.records.length ? r.records : [{at:"",note:""}];
      for (const e of entries) shots.push({i,at:e.at,sort:e.sort||e.at,note:e.note,order:shots.length});
    });
    // 날짜 없는 칸도 찾아볼 수 있게 먼저 둔다. 날짜까지 있는 기록은 같은 날 원문 순서 유지.
    shots.sort((a,b)=>a.sort.localeCompare(b.sort)||a.order-b.order);
    const key = s => JSON.stringify([rows[s.i].id,s.at,s.note]);
    const last = shots.length-1;
    let at = prev?.scope===scope && !prev.latest ? shots.findIndex(s=>key(s)===prev.key) : -1;
    prev = null;   /* 아래 단추 처리들이 이 칸을 같이 기억한다 — 놓지 않으면 이전 그림이 그 이전 그림까지 줄줄이 붙잡아 램이 는다 (2027-01-02) */
    if (at<0) at=last;
    const sum = k=>rows.reduce((n,r)=>n+r[k],0);
    const label = book ? "실습 칸" : "태스크";
    const unit = book ? "요구·질문" : "완료 기준";
    let timer, expanded = true;
    try { expanded = localStorage.getItem("work.story.fold."+kind)!=="1"; } catch {}
    const state={scope,stop,root,signature,playing:()=>!!timer}; instances.set(kind,state);
    root.className="wstory";
    root.innerHTML=`<details ${expanded?"open":""}><summary><strong>한 일 이야기</strong><span>현재 ${unit} ${sum("done")} / ${sum("total")}</span></summary>
      <div class="ws-line">${esc(scope)} · ${label} ${rows.length}개${rows.some(r=>r.wait)?" · 저장 확인 중인 항목 있음":""}</div>
      ${rows.length>5?`<select aria-label="${label} 고르기">${rows.map((r,i)=>`<option value="${i}">${i+1}. ${esc(r.title)}</option>`).join("")}</select>`:""}
      <div class="ws-art"></div>
      <div class="ws-line">그림은 지금 확인한 비율이에요. ${book?"건너뜀·병합·해당 없음은 뺐어요.":"작업실에 있는 태스크와 각 태스크의 최근 기록을 보여 줘요."} 기준이 없으면 색을 채우지 않아요.</div>
      <div class="ws-nav"><button type="button" data-ws="prev">이전</button><button type="button" data-ws="play">재생</button><button type="button" data-ws="next">다음</button><output></output></div>
      <input aria-label="기록 순서" type="range" min="0" max="${last}" step="1">
      <div class="ws-copy"></div></details>`;
    const q=s=>root.querySelector(s), btn=k=>q('[data-ws="'+k+'"]');
    const range=q("input"), panel=q("details"), pick=q("select");
    q(".ws-nav").hidden=range.hidden=!last;
    function stop(){ clearTimeout(timer); timer=0; if(btn("play")) btn("play").textContent=at===last?"처음부터":"재생"; }
    function draw(){
      const s=shots[at], r=rows[s.i], start=Math.floor(s.i/5)*5;
      state.latest=at===last; state.key=key(s);
      const art=q(".ws-art");
      if(art.dataset.start!==String(start)){
        art.dataset.start=String(start);
        art.innerHTML=rows.slice(start,start+5).map((v,j)=>`<button type="button" data-pick="${start+j}" title="${esc(v.title)}" aria-label="${esc(v.title)} ${v.done}/${v.total}">${picture(book,start+j,v.done,v.total)}<b>${esc(v.title)}</b><span>${v.total?v.done+" / "+v.total:"기준 없음"}</span></button>`).join("");
      }
      for(const b of art.children)b.setAttribute("aria-pressed",String(+b.dataset.pick===s.i));
      if (pick) pick.value=s.i;
      range.value=at;range.setAttribute("aria-valuetext",(s.at||"날짜 미기록")+" "+r.title);
      q("output").textContent=(at+1)+" / "+shots.length;
      btn("prev").disabled=at===0;btn("next").disabled=at===last;
      btn("play").textContent=timer?"멈춤":at===last?"처음부터":"재생";
      const pending=r.wait?" · 저장 확인 중":"";
      q(".ws-copy").innerHTML=`<div class="ws-line">${esc(s.at|| (s.note?"날짜 미기록":"현재 상태"))} · ${esc(r.category)}${pending}</div>
        <h3>${esc(r.title)}</h3>${s.note?`<p>${esc(s.note)}</p>`:`<p>${esc(r.fact||"이 칸에는 진행 기록이 아직 없어요.")}</p>`}
        ${r.next?`<p><b>지금 남은 일</b> ${esc(r.next)}</p>`:""}
        <a href="${esc(r.href)}">${book?"실습 칸":"태스크"} 열기 →</a>`;
    }
    function advance(){
      if (!root.isConnected || !root.getClientRects().length || !panel.open || document.hidden || at===last) return stop();
      at++; timer=at===last?0:setTimeout(advance,5500);draw();
    }
    root.onclick=e=>{
      const b=e.target.closest("button");
      if(!b){if(e.target.closest("a"))stop();return;}
      const playing=!!timer;stop();
      if(b.dataset.pick!=null) at=shots.map(s=>s.i).lastIndexOf(+b.dataset.pick);
      else if(b.dataset.ws==="play"){if(!playing){if(at===last)at=0;timer=setTimeout(advance,5500);}}
      else at=Math.max(0,Math.min(last,at+(b.dataset.ws==="prev"?-1:1)));
      draw();
      if(b.disabled)btn("play").focus({preventScroll:true});
    };
    panel.ontoggle=()=>{if(!panel.open)stop();try{localStorage.setItem("work.story.fold."+kind,panel.open?"0":"1");}catch{}};
    if (pick) pick.onchange=()=>{stop();at=shots.map(s=>s.i).lastIndexOf(+pick.value);draw();};
    range.oninput=()=>{stop();at=+range.value;draw();};
    if(resume && expanded && at<last) timer=setTimeout(advance,5500);
    draw();
  }
  window.addEventListener("hashchange",()=>{for(const s of instances.values())s.stop();});
  function entry(value){
    const text=String(value||"").trim();
    const m=/^\[?(?:(\d{4})[-./])?(\d{1,2})[-./](\d{1,2})(?:[ T](\d\d?:\d\d(?::\d\d)?))?(?:\]|\s|$)/.exec(text);
    if(!m)return {at:"",note:text};
    const md=m[2].padStart(2,"0")+"-"+m[3].padStart(2,"0");
    const time=m[4]?" "+m[4].replace(/^(\d):/,"0$1:"):"";
    const at=(m[1]?m[1]+"-":"")+md+time;
    // 연도가 빠진 기록은 한국 시각의 최근 월일로 정렬만 하고, 연도를 지어내 표시하지 않는다.
    const today=new Date(Date.now()+9*3600000).toISOString().slice(0,10);
    const year=m[1] || Number(today.slice(0,4)) - Number(md>today.slice(5));
    return {at,sort:year+"-"+md+time,note:text.slice(m[0].length).trim().replace(/^·\s*/,"")};
  }
  return {mount,entry};
})();
