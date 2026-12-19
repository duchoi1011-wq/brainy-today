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
  const measures = R.measures.map(m => m.empty ? m : { ...m, ...VCA.summary(m.notes.map(i => notes[i])) });
  const {pitch,timing,score} = VCA.summary(notes);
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
    ${orig ? '<p class="limit">분리한 원곡 보컬의 음 높이와 시작을 같은 박에 맞춰 비교해요. 구분이 어려운 음과 박은 제외해요.</p>' :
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
function axisSummary(notes,key,title){
  const count = st => notes.filter(n => n[key] === st).length;
  const ok = count("ok"), fair = count("warn"), bad = count("bad"), missing = notes.length-ok-fair-bad;
  return `<div class="judge-row num"><b>${title}</b><span class="st ok">맞음 ${ok}</span><span class="st warn">괜찮음 ${fair}</span><span class="st bad">다시 ${bad}</span><span class="muted">제외 ${missing}</span></div>`;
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
    ${old ? `<p class="limit">이전 판정 ${TAKES[t.id].res.total}점 · 예전에 잡힌 음만 새 기준으로 계산한 참고 점수예요. ${have("rec:"+t.id) ? '<button class="btn" data-act="judge-again">녹음 다시 분석</button>' : "녹음한 기기에서 소리부터 다시 분석할 수 있어요."}</p>` : t.reanalyzed ? '<p class="limit">이 기기에서 다시 분석했어요. 기존 기록은 그대로예요.</p>' : ""}
    <details class="small"><summary>어디까지 괜찮나요?</summary><p>음정은 ±${limits.pitchOk}센트까지 맞음, ±${limits.pitchWarn}센트까지 괜찮음이에요. 반음은 100센트예요. 박자는 ±${limits.timeOk}ms, ±${limits.timeWarn}ms까지예요. 100ms는 0.1초예요.</p><p>각 음의 가운데 높이와 소리가 시작된 때를 따로 재요. 이어 부른 음처럼 시작을 구별하기 어려우면 박자만 제외해요. 잰 음만 평균 내며 음정 55%, 박자 45%로 합쳐요. 한쪽만 측정되면 그 값만 써요.</p></details>
  </div>`;
}
function verdictCell(n,pitch){
  const st = pitch ? n.pSt : n.tSt, v = pitch ? n.cents : n.onsetMs;
  const word = st === "ok" ? "맞음" : st === "warn" ? "괜찮음" : st === "none" ? "제외" : pitch ? (v>0?"높음":"낮음") : (v>0?"늦음":"빠름");
  return `<div><b class="st ${st}">${word}</b><small class="num">${st === "none" ? "—" : sgn(v,pitch?"¢":"ms")}</small></div>`;
}
function verdictTable(s,t,notes){
  return `<div class="verdict"><b>${t.original ? "원곡 보컬" : "악보"}</b><b>음정</b><b>박자</b>${notes.map(n=>{
    const label = VCSONG.midiName(n.midi,s.key);
    const target = t.original ? n.target == null ? "기준 불명확" : label+" "+sgn(n.target,"¢") : label;
    return `<div>${esc(n.lyric || label)}<small>${esc(target)}${n.pickup?" · 앞 음":""}</small></div>${verdictCell(n,true)}${verdictCell(n,false)}`;
  }).join("")}</div>`;
}
/* 예전 녹음을 읽어 현재 판정으로 다시 표시. 녹음·서버 문서·당시 지연 설정은 변경하지 않는다. */
ACT["judge-again"] = async b => {
  const r = route(), s = songOf(r.sid), t = TAKES[r.tid];
  if (!s || t?.song !== s.id || b.disabled) return;
  b.disabled = true; b.textContent = "분석 중…";
  try {
    const [buf,det] = await Promise.all([VA.recBuf(t.id),VA.detector()]);
    const samples = buf.getChannelData(0), T = VCA.track(samples,buf.sampleRate,det.batch);
    const P = VCA.place(tlOf(s),t.from,t.to,t.rec.at,t.rec.fromMs);
    if (t.res.notes.some((n,i) => {const x=P.notes[i];return !x || x.midi!==n.midi || x.pos!==n.pos || Math.abs(x.recMs-n.recMs)>3;})) throw Error();
    const notes = P.notes.slice(0,t.res.notes.length), end = notes[notes.length-1]?.recMs;
    const res = VCA.judge(T,notes,P.occ.filter(o=>o.recMs<=end || notes.some(x=>x.pos===o.pos)),pointsOf(s));
    if (res.silent) { toast("목소리를 충분히 구분하지 못했어요. 이전 결과를 유지해요."); return; }
    reviewCache.set(t.id,{...t,reanalyzed:true,res:slim(res),habits:habitTake(s,res),rec:{...t.rec,level:VA.level(samples,buf.sampleRate)}});
    if (route().tid === t.id) { cmpOff(); render(); }
  } catch { toast("녹음과 악보 위치를 다시 확인하지 못했어요. 이전 결과를 유지해요."); }
  finally { b.disabled=false; b.textContent="녹음 다시 분석"; }
};
