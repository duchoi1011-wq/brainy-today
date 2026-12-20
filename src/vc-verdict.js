/* 판정 화면용 사본. 원래의 점수·피드백과 기기 녹음은 그대로 둔다. */
const reviewCache = new Map(), vocalRefs = new Map();
let reviewBasis = "score", reviewId = "";
const refKey = s => s.id + "|" + s.mediaRev;
async function loadVocalRef(s){
  const key = refKey(s);
  if (!LIVE.song || !s.mediaRev || s.original?.source?.type !== "private" || vocalRefs.has(key)) return;
  vocalRefs.set(key, null);
  try {
    const ref = await BRAINY.fetch("vc.ref/" + s.id);
    vocalRefs.set(key, ref?.rev === s.mediaRev && ref.notes ? ref.notes : false);
  } catch { vocalRefs.set(key,"error"); }
  if (route().v==="sing" && route().sid===s.id && SING.scope) SING.vocalClock=vocalClock(tlOf(s),vocalRefs.get(key));
  if (route().v === "take" && route().sid === s.id && vocalRefs.has(key)) {
    const panel = document.getElementById("judge-basis"), t = TAKES[route().tid];
    if (panel && t && songOf(s.id)?.mediaRev === s.mediaRev) panel.innerHTML = basisTabs(s,reviewTake(s,t));
  }
}
/* 분리한 보컬에서 안정적으로 잰 음만. 악보·마디 시각·원곡이 바뀌면 예전 자료를 섞지 않는다. */
function compareTake(s,t,ref){
  const R = t.res, tl = tlOf(s);
  const notes = R.notes.map(n => {
    const pos = n.pickup ? n.pos - 1 : n.pos;
    const x = tl.occ[pos-1]?.notes.find(x => x.k === n.k);
    const a = ref?.[pos + "." + n.k];
    const valid = a && x && x.midi === a[0] && n.midi === a[0] && Math.abs(x.startMs - a[1]) < 2 &&
      Math.abs(n.recMs - t.rec.at + t.rec.fromMs - a[1]) < 3 &&
      Math.abs(VCSONG.sourceClock(s,tl,"orig",pos).fileMs(x.startMs) - a[2]) < 2;
    const delta = (v, offset) => Number.isFinite(v) && Number.isFinite(offset) ? Math.round(v-offset) : null;
    const cents = delta(n.cents, ref ? (valid ? a[3] : null) : 0);
    const onsetMs = delta(n.onsetMs, ref ? (valid ? a[4] : null) : 0);
    return { ...n, cents, onsetMs, target: valid ? a[3] : null, offset: valid ? a[4] : null,
      actual: n.cents, attack: n.onsetMs, ...VCA.grade(cents,onsetMs) };
  });
  const summarize=ref ? VCA.referenceSummary : VCA.summary;
  const measures = R.measures.map(m => m.empty ? m : { ...m, ...summarize(m.notes.map(i => notes[i])) });
  const {pitch,timing,score} = summarize(notes);
  return {...t, original: !!ref, res: {...R, notes, measures, pitch, timing, total:score}};
}
function reviewTake(s,t){
  if (!s || !t || t.song !== s.id) return null;
  if (reviewId !== t.id) { reviewId = t.id; reviewBasis = "score"; }
  const base = reviewCache.get(t.id) || t;
  if (!base.res || base.res.silent) return base;
  const ref = s.original?.source?.type === "private" && vocalRefs.get(refKey(s));
  if (reviewBasis === "orig" && ref && ref !== "error") return compareTake(s,base,ref);
  return base.res.version === 2 ? base : compareTake(s,base,null);
}
function basisTabs(s,t){
  const has = s.mediaRev && s.original?.source?.type === "private", ref = has && vocalRefs.get(refKey(s));
  const orig = !!t.original;
  return `<div class="judge-tabs"><b>판정 기준</b><div class="seg" role="group" aria-label="판정 기준">
    <button data-act="judge-basis" data-v="score" class="${orig?"":"on"}" aria-pressed="${!orig}">악보</button>
    <button data-act="judge-basis" data-v="orig" class="${orig?"on":""}" aria-pressed="${orig}" ${ref && ref !== "error"?"":"disabled"}>원곡 보컬</button></div></div>
    ${orig ? '<p class="limit">내가 부른 음의 높이와 시작을 같은 구간의 원곡 보컬과 비교해요.</p>' :
      ref && ref !== "error" ? "" : `<p class="limit">${!has || ref === false ? "분리한 보컬 자료가 없어 악보 기준으로만 판정해요." : ref === null ? "원곡 기준을 불러오고 있어요…" : '원곡 기준을 못 받았어요. <button class="btn" data-act="judge-retry">다시 받기</button>'}</p>`}`;
}
ACT["judge-retry"] = () => { const s = songOf(route().sid); vocalRefs.delete(refKey(s)); render(); };
ACT["judge-basis"] = b => {
  const el = document.querySelector(".cmp.dock"), ms = el && cmpCursor(el), k = el?.dataset.k;
  const playing = el && CMP.el === el && CMP.on;
  cmpOff(); reviewBasis = b.dataset.v; render();
  const next = document.querySelector(".cmp.dock");
  if (next && el) {
    next.dataset.ms = ms; next.dataset.k = k; cmpProgress(next,ms);
    if (playing) cmpPlay(next,k,ms);
    else { CMP.el = next; cmpPaint(); }
  }
};
/* 이전 MR 녹음의 출발 시각 검사. 성적이나 노래 소리로 정렬하지 않는다.
   준비 400ms + 선택 가능한 앞 마디 + 당시 기기 지연을 확인한다. */
function timingIssue(s,t){
  if (t.mode!=="mr" || !Number.isFinite(t.rec?.at) || t.reanalyzed) return null;
  const tl=tlOf(s);
  if (Math.abs(tl.occ[t.from-1]?.startMs-t.rec.fromMs)>3 || !tl.occ[t.to-1]) return null;
  const choices=(t.scope==="all"?["all"]:[0,1,2]).map(b=>VCSONG.span(tl,t.from,t.to,b));
  const anchors=choices.map(sp=>sp.fromMs-sp.startMs+400+(t.latencyMs||0));
  const at=anchors.reduce((a,b)=>Math.abs(a-t.rec.at)<Math.abs(b-t.rec.at)?a:b);
  const delta=t.rec.at-at;
  return Math.abs(delta)>350 ? {at,delta} : null;
}
function alignedStart(t,issue,durationMs){
  if (!issue) return t.rec.at;
  // 자동 종료는 곡 끝 뒤 250ms, 수동 정지는 그 자리에서 끝난다.
  const duration=issue.at-(t.latencyMs||0)+t.rec.endMs-t.rec.fromMs+(t.stopped?0:250);
  return Number.isFinite(durationMs) && Math.abs(durationMs-duration)<180 ? issue.at : null;
}
function pitchDistance(c){
  const d=Math.abs(c);
  return d>=100 ? (d===100?"반음":(d/100).toFixed(1)+"반음") : d+"센트";
}
function pitchTail(n){
  // 한 음 안의 움직임은 기준 대비 높이와 별개다. 큰 도약은 옆 음일 수 있다.
  const d=n.tailCents;
  if (!Number.isFinite(n.cents) || !Number.isFinite(d) || Math.abs(d)<=VCA.LIM.pitchWarn || Math.abs(d)>200) return "";
  return d<0?"끝에서 내려가요":"끝에서 올라가요";
}
function pitchCounts(notes){
  const live=notes.filter(n=>Number.isFinite(n.cents));
  const high=live.filter(n=>n.cents>VCA.LIM.pitchWarn), low=live.filter(n=>n.cents< -VCA.LIM.pitchWarn);
  const ok=live.length-high.length-low.length;
  const title=!live.length?"비교할 음이 없어요":ok===live.length?"측정한 음이 모두 허용 범위 안이에요":
    ok>=live.length*.8?"대부분 잘 맞았어요":
    high.length && low.length && Math.max(high.length,low.length)<(high.length+low.length)*.7?"높게 뜬 음과 낮게 처진 음이 섞여 있어요":
    high.length>low.length?"높게 뜬 음을 확인해 보세요":"낮게 처진 음을 확인해 보세요";
  return {live,high,low,ok,title};
}
function pitchGuide(s,t,issue,part){
  const notes=part||t.res.notes, {live,high,low,ok,title}=pitchCounts(notes);
  const label=n=>n.lyric || VCSONG.midiName(n.midi,s.key);
  const loc=n=>{
    const m=t.res.measures.find(m=>m.pos===n.pos), text=esc((m?.label||n.pos)+"마디 ‘"+label(n)+"’");
    return part?text:`<a href="#song/${esc(s.id)}/take/${esc(t.id)}/m/${n.pos}">${text}</a>`;
  };
  const tips=[];
  if (issue) {
    tips.push(`채점 시작이 예상보다 약 ${(Math.abs(issue.delta)/1000).toFixed(1)}초 ${issue.delta>0?"늦게":"일찍"} 기록됐어요. 서로 다른 음을 비교했을 수 있어요.`);
    if (!part) tips.push(have("rec:"+t.id)?'<button class="btn" data-act="judge-again">시작점 확인 후 다시 채점</button>':"녹음한 기기에서 이 기록을 열어 시작점을 확인해 주세요.");
  } else if (live.length) {
    const tail=live.find(pitchTail);
    if (tail) tips.push(`${loc(tail)}에서 음이 ${pitchTail(tail)}. 같은 높이로 끝까지 이어 보세요.`);
    for (const list of [high,low]) {
      const n=list.find(n=>Math.abs(n.cents)<=200);
      if (!n || tips.length>=2) continue;
      tips.push(`${loc(n)}에서 ${t.original?"원곡":"악보"}보다 ${pitchDistance(n.cents)} ${n.cents>0?"높아요. 조금 낮춰":"낮아요. 조금 높여"} 불러 보세요.`);
    }
    if (!tips.length && high.length+low.length) tips.push("음 차이가 커요. 같은 가사가 같은 박에 들리는지 먼저 비교해 보세요.");
  }
  return `<section class="pitch-guide">
    <b>${issue?"채점 시작점을 먼저 확인해 주세요":title}</b>
    ${live.length?`<div class="pitch-counts num"><span>↑ 높음(샵) <b>${high.length}</b></span><span>↓ 낮음(플랫) <b>${low.length}</b></span><span>범위 안 <b>${ok}</b></span></div>`:""}
    ${tips.map(x=>`<p>${x}</p>`).join("")}
    ${part?"":`<small>음정 ${live.length}/${notes.length}음 · 박자 ${notes.filter(n=>Number.isFinite(n.onsetMs)).length}/${notes.length}음 비교</small>`}
  </section>`;
}
function axisSummary(notes,key,title){
  const count = st => notes.filter(n => n[key] === st).length;
  const ok = count("ok"), fair = count("warn"), bad = count("bad"), missing = notes.length-ok-fair-bad;
  return `<div class="judge-row num"><b>${title}</b><span class="st ok">맞음 ${ok}</span><span class="st warn">괜찮음 ${fair}</span><span class="st bad">다시 ${bad}</span><span class="muted">제외 ${missing}</span></div>`;
}
function referenceInfo(notes){
  const n=notes.length, count=k=>notes.filter(x=>Number.isFinite(x[k])).length;
  const pitch=count("cents"), beat=count("onsetMs"), min=n>=3?2:1;
  const why=pitch<min && beat<min?"비교할 음이 부족해 점수를 보류했어요.":pitch<min?"음정 비교가 부족해 박자만 반영했어요.":beat<min?"시작을 구분할 수 있는 음이 부족해 음정만 반영했어요.":"";
  return `<div class="ref-info"><b>음정 비교 ${pitch}/${n}음</b><span>내 녹음 ${count("actual")}음 · 원곡 ${count("target")}음</span>
    <span>박자 비교 ${beat}/${n}음</span>${why?`<small>${why}</small>`:""}</div>`;
}
function judgeInfo(s,t){
  const R = t.res, old = R.version !== 2, L = t.rec?.level, n = R.notes.length;
  const measured = R.notes.filter(x => x.pSt !== "none").length, low = measured < n/2;
  const limits = VCA.LIM;
  return `<div class="judge-card">
    ${axisSummary(R.notes,"pSt","음정")}${axisSummary(R.notes,"tSt","박자")}
    ${!measured && t.original ? '<p class="small">이 구간은 비교할 원곡 보컬이나 녹음 측정값이 부족해요. 악보 기준으로 확인해 보세요.</p>' : low ? '<p class="small"><b>비교할 수 있는 음이 절반 미만이에요.</b> 점수는 확인된 부분만 참고하세요.</p>' : ""}
    ${t.latencyMs == null ? '<p class="limit">기기 지연을 보정하지 않아 박자가 늦게 보일 수 있어요. <a href="#settings">다음 녹음 전 맞추기</a></p>' : ""}
    ${L ? `<p class="small">${L.clipped ? "입력이 너무 커요. 마이크를 조금 멀리 두세요." : L.quiet ? "녹음이 작아요. 마이크를 조금 가까이 두세요." : "녹음 크기 적당해요."} ${L.gain>1 ? "다시 들을 때만 "+Number(L.gain).toFixed(1)+"배 보정해요." : ""}</p>` : ""}
    ${old ? `<p class="limit">이전 판정 ${TAKES[t.id].res.total}점 · 예전에 잡힌 음만 새 기준으로 계산한 참고 점수예요. ${have("rec:"+t.id) ? '<button class="btn" data-act="judge-again">녹음 다시 분석</button>' : "녹음한 기기에서 소리부터 다시 분석할 수 있어요."}</p>` : t.reanalyzed ? `<p class="limit">${t.aligned?"시작점을 조정해 ":""}이 기기에서 다시 분석했어요. 기존 기록은 그대로예요. <button class="btn" data-act="judge-reset">기존 점수 보기</button></p>` : ""}
    ${!old && !t.reanalyzed && !timingIssue(s,t) && have("rec:"+t.id) && !R.notes.some(n=>Number.isFinite(n.tailCents)) ? '<button class="btn" data-act="judge-again">녹음 다시 분석 · 음 끝 확인</button>' : ""}
    <details class="small"><summary>어디까지 괜찮나요?</summary><p>음정은 ±${limits.pitchOk}센트까지 맞음, ±${limits.pitchWarn}센트까지 괜찮음이에요. 반음은 100센트예요. 박자는 ±${limits.timeOk}ms, ±${limits.timeWarn}ms까지예요. 100ms는 0.1초예요.</p><p>각 음의 가운데 높이와 소리가 시작된 때를 따로 재요. 이어 부른 음처럼 시작을 구별하기 어려우면 박자만 제외해요. 잰 음만 평균 내며 음정 55%, 박자 45%로 합쳐요. 한쪽만 측정되면 그 값만 써요. 원곡과 비교할 때 3음 이상인 구간은 음정과 박자 각각 2음 이상 잡혀야 점수에 반영해요.</p></details>
  </div>`;
}
function verdictCell(n,pitch,uncertain=false){
  const st = pitch ? n.pSt : n.tSt, v = pitch ? n.cents : n.onsetMs;
  const word = st === "ok" ? "맞음" : st === "warn" ? "괜찮음" : st === "none" ? "제외" : pitch ? (v>0?"↑ 높음(샵)":"↓ 낮음(플랫)") : (v>0?"늦음":"빠름");
  const tip=pitch && !uncertain && st==="bad" ? Math.abs(v)>200?"같은 박인지 확인":v>0?"조금 낮춰요":"조금 높여요" : "";
  const tail=pitch && !uncertain && pitchTail(n);
  const reason=st==="none" && pitch && "actual" in n ? !Number.isFinite(n.actual)?"내 음 미검출":n.target==null?"원곡 불명확":"—" : "—";
  return `<div><b class="st ${st}">${word}</b><small class="num">${st === "none" ? reason : sgn(v,pitch?"¢":"ms")}</small>${tip?`<small>${tip}</small>`:""}${tail?`<small>${tail}</small>`:""}</div>`;
}
function verdictTable(s,t,notes){
  const uncertain=!!timingIssue(s,t);
  return `<div class="verdict"><b>${t.original ? "원곡 보컬" : "악보"}</b><b>음정</b><b>박자</b>${notes.map(n=>{
    const label = VCSONG.midiName(n.midi,s.key);
    const target = t.original ? n.target == null ? "기준 불명확" : label+" "+sgn(n.target,"¢") : label;
    return `<div>${esc(n.lyric || label)}<small>${esc(target)}${n.pickup?" · 앞 음":""}</small></div>${verdictCell(n,true,uncertain)}${verdictCell(n,false)}`;
  }).join("")}</div>`;
}
/* 예전 녹음을 읽어 현재 판정으로 다시 표시. 녹음·서버 문서·당시 지연 설정은 변경하지 않는다. */
ACT["judge-reset"] = () => { reviewCache.delete(route().tid); cmpOff(); render(); };
ACT["judge-again"] = async b => {
  const r = route(), s = songOf(r.sid), t = TAKES[r.tid];
  if (!s || t?.song !== s.id || b.disabled) return;
  const caption=b.textContent;
  b.disabled = true; b.textContent = "분석 중…";
  try {
    const [buf,det] = await Promise.all([VA.recBuf(t.id),VA.detector()]);
    const tl = tlOf(s);
    const issue=timingIssue(s,t), at=alignedStart(t,issue,buf.duration*1000);
    if (at==null) { toast("파일 길이로 시작점을 확인하지 못했어요. 같은 구간을 다시 녹음해 주세요."); return; }
    let mrOpt = null;
    if (t.mode === "mr" && s.mr && have("mr:" + s.id)) {
      try {
        const mrBuf = await VA.buffer("mr:" + s.id);
        if (mrBuf) {
          const recOfFrom = at - (t.latencyMs || 0);
          const mrFrom = VCSONG.sourceClock(s, tl, "mr", t.from).fileMs(t.rec.fromMs);
          mrOpt = { samples: mrBuf.getChannelData(0), sr: mrBuf.sampleRate, offsetMs: mrFrom - recOfFrom };
        }
      } catch {}
    }
    const samples = buf.getChannelData(0), T = VCA.track(samples,buf.sampleRate,det.batch,mrOpt ? { mr: mrOpt } : undefined);
    const P = VCA.place(tl,t.from,t.to,at,t.rec.fromMs);
    let res;
    if (t.res?.silent) {
      if (!tl.occ[t.from - 1] || Math.abs(tl.occ[t.from - 1].startMs - t.rec.fromMs) > 3) throw Error();
      const upto = Number.isFinite(t.rec?.endMs) ? at + (t.rec.endMs - t.rec.fromMs) : Infinity;
      res = VCA.judge(T,P.notes,P.occ,pointsOf(s),{ upto });
    } else {
      const P0 = VCA.place(tl,t.from,t.to,t.rec.at,t.rec.fromMs);
      if (t.res.notes.some((n,i) => {const x=P0.notes[i];return !x || x.midi!==n.midi || x.pos!==n.pos || Math.abs(x.recMs-n.recMs)>3;})) throw Error();
      const notes = P.notes.slice(0,t.res.notes.length), end = notes[notes.length-1]?.recMs;
      res = VCA.judge(T,notes,P.occ.filter(o=>o.recMs<=end || notes.some(x=>x.pos===o.pos)),pointsOf(s));
    }
    if (res.silent) { toast("목소리를 충분히 구분하지 못했어요. 이전 결과를 유지해요."); return; }
    reviewCache.set(t.id,{...t,reanalyzed:true,aligned:!!issue,res:slim(res),habits:habitTake(s,res),rec:{...t.rec,at,durMs:Math.round(T.durMs),level:VA.level(samples,buf.sampleRate),...(T.mrCancel?.applied?{mrCancel:T.mrCancel}:{})}});
    if (route().tid === t.id) { cmpOff(); render(); }
  } catch { toast("녹음과 악보 위치를 다시 확인하지 못했어요. 이전 결과를 유지해요."); }
  finally { b.disabled=false; b.textContent=caption; }
};
