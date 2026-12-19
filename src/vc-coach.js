/* ── 보컬 코치: Claude 피드백 · 같이 하기 칸 ──
   피드백은 맥(본계정) Claude sonnet — shim sample.json, pin 으로 Claude 고정. 훈련 앱의 틀(앱 기본값 §3):
     잰 근거(숫자) · 잘 된 것(근거 있을 때만) · 바꿀 한 가지 · 이렇게 되면 좋겠다 · 판단 한계(AI 는 소리를 듣지 않고 숫자만 봄).
   보낼 것이 있을 때만 보낸다(앱 규칙 29): 모든 마디 ✓ 이고 포인트 · 내 기준도 다 맞으면 맥을 부르지 않고 「바꿀 곳이 없어요」.
   내 피드백 기준(vc-habit-views.js)은 요청 맨 앞에 — 바꿀 한 가지는 안 된 「꼭」 기준을 먼저(change.habit 에 그 이름표).
   되풀이 한도(앱 규칙 31): 반복 한 묶음에 한 번만 저절로 보내고(마지막 회), 실패하면 사람이 「다시 보내기」 — 3번째 실패에서 멈춤.
   요청 번호(rid)를 녹음 문서에 두어 화면을 닫았다 열어도 sample.watch 로 다시 붙는다. */
const FB_RUN = {};
const FB_MAX = 3;
function needsFeedback(t){ const R = t.res; if (!R || R.silent) return false; return habitFails(t).length > 0 || (R.measures || []).some(m => !m.empty && m.score != null && (m.st !== "ok" || (m.points || []).some(p => p.ok === false))); }
function fbPrompt(s, t, group){
  const R = t.res, sc = takeScope(s, t), lines = [];
  lines.push(`[보컬 코치 피드백 — 훈련 앱] 곡 「${s.title}」 · ${sc.label} · ${md(t.at)} ${hm(t.at)} · ♩=${s.bpm}${t.mode === "mr" ? " · MR 반주" : " · 악보 음 반주"}`);
  lines.push("악보 기준. 미측정은 오답이 아니다. 맞음과 괜찮음은 연습 허용 범위이고 다시 연습할 때는 범위 밖인 음을 우선한다. " + (t.latencyMs == null ? "기기 지연을 보정하지 않아 박자에 오차가 있을 수 있다." : ""));
  lines.push(`전체 ${R.total}점 · 음정 ${R.pitch} · 박자 ${R.timing == null ? "—" : R.timing} · 포인트(연습 포인트 + 「꼭」 기준) ${ptsOfTake(t).n ? ptsTxt(t) : "없음"}${R.octave ? ` · 한 옥타브 ${R.octave < 0 ? "아래" : "위"}로 부름(옥타브는 맞춰 견줌)` : ""}`);
  if (group.length > 1) lines.push(`이번 반복 ${group.length}번 점수: ${group.map(x => x.res && !x.res.silent ? x.res.total : "소리 없음").join(" → ")} (아래 숫자는 마지막 회)`);
  const prev = takeList(s.id).find(x => x.scope === t.scope && x.at < t.at && x.group !== t.group && x.res && x.res.version === t.res.version && !x.res.silent);
  if (prev) { lines.push(`지난번(${md(prev.at)}) ${prev.res.total}점.${prev.fb && prev.fb.data && prev.fb.data.change ? ` 지난번 바꿀 한 가지: 「${prev.fb.data.change.text}」` : ""}`); }
  habitPromptLines(t).forEach(x => lines.push(x));
  lines.push("## 마디 (자리 · 마디 번호(′ = 도돌이 두 번째) · 점수 · 판정)");
  (R.measures || []).filter(m => !m.empty).forEach(m => {
    const N = (m.notes || []).map(i => R.notes[i]).filter(Boolean);
    const bad = N.filter(n => n.missed || n.pSt === "bad" || n.tSt === "bad" || (n.sSt && n.sSt !== "ok"));
    let L = `- 자리 ${m.pos} (${m.label}마디) ${m.score ?? "—"}점 ${m.st}`;
    if (bad.length) L += " · " + bad.map(n => `‘${n.lyric || VCSONG.midiName(n.midi, s.key)}’ ${n.missed ? "측정 제외" : `음정 ${sgn(Math.round(n.cents), "¢")}${n.onsetMs != null ? ` 시작 ${sgn(Math.round(n.onsetMs), "ms")}` : ""}${n.sSt ? ` 길이 ${Math.round(n.ratio * 100)}%` : ""}${n.scoop > 40 ? ` 끌어올림 ${n.scoop}¢` : ""}`}`).join(" / ");
    if ((m.points || []).length) L += " · 포인트: " + m.points.map(p => `${KIND[p.k] || p.k} ${p.ok === true ? "✓" : p.ok === false ? "✕" : "못 잼"} ${p.val || ""}${p.goal ? " (목표 " + p.goal + ")" : ""}`).join(" / ");
    if ((m.strain || []).length) L += " · 힘 들어감 단서(추정 — 소리 크기 · 높이 변화로 짐작, 점수 밖): " + m.strain.join(" / ");
    lines.push(L);
  });
  lines.push(`## 쓸 말
- 동욱이 바로 따라 할 수 있는 쉬운 말. 짧게. 마크다운 기호 없이.
- 점수는 내 녹음의 악보 기준 100점 만점. 양의 음정 차이는 높게(샵), 음의 차이는 낮게(플랫) 부른 것. 음을 낮추거나 높여 볼 가사를 함께 말한다. 음의 높이 차이만 보고 음 끝이 처졌다고 말하지 않는다.
- 숫자에 있는 것만 말한다. 소리를 들은 척하지 않는다(음색 · 발성 · 감정은 모른다). 「힘 들어감」 단서는 짐작이라고 말한다.
- 「내 기준」이 있으면 headline · evidence 를 그것부터 쓴다(동욱이 정한 순서). 「보통」 기준은 짚기만 해도 된다.
- 바꿀 것은 딱 하나 — 안 된 「꼭」 기준이 있으면 그중 가장 많이 걸린 것에서 고르고 change.habit 에 그 [이름표]를 적는다. 없으면 가장 점수를 많이 깎은 마디의 한 가지(change.habit 은 빈 글). 몸으로 할 수 있는 동작으로(예: 「‘톡’마다 음 길이를 반으로」). 지난번 바꿀 한 가지가 있으면 됐는지 먼저 숫자로 본다.
- 잘 된 것은 숫자 근거가 있을 때만(지난번보다 오른 마디 등). 없으면 빈 글.
## 답 — JSON 하나만
{"headline":"한 줄 결론","evidence":[{"m":자리 번호,"what":"무엇(예: ‘높’ 음정)","val":"잰 값(예: −44¢)","goal":"목표(예: ±15¢ 안)"}] (3개까지),"works":"잘 된 것 또는 빈 글","change":{"m":자리 번호,"text":"바꿀 한 가지 — 한 문장","habit":"내 기준 이름표 또는 빈 글"},"hope":"이렇게 되면 좋겠다 — 다음 녹음에서 볼 숫자","limit":"판단 한계 한 줄"}`);
  return lines.join("\n");
}
const cleanFb = j => {
  if (!j || typeof j !== "object" || !j.change || !j.change.text) throw new Error("피드백 모양이 달라요");
  const str = (v, n) => String(v == null ? "" : v).replace(/[*#`]/g, "").slice(0, n);
  return { headline: str(j.headline, 140), evidence: (Array.isArray(j.evidence) ? j.evidence : []).slice(0, 3).map(e => ({ m: +e.m || 0, what: str(e.what, 60), val: str(e.val, 40), goal: str(e.goal, 60) })),
    works: str(j.works, 200), change: { m: +j.change.m || 0, text: str(j.change.text, 200), habit: VCH.PRE[j.change.habit] ? j.change.habit : "" }, hope: str(j.hope, 200), limit: str(j.limit, 200) };
};
function askFeedback(t, group, manual){
  const s = songOf(t.song); if (!s) return;
  group = group || takeList(s.id).filter(x => x.group === t.group).sort((a, b) => a.rep - b.rep);
  if (!needsFeedback(t)) { if (!t.res || t.res.silent) return; t.fb = { state: "skip", at: nowIso() }; saveTake(t); return; }
  const tries = (t.fb && t.fb.tries) || 0;
  if (FB_RUN[t.id]) return;
  if (tries >= FB_MAX) { toast("세 번 실패해서 멈췄어요 — 맥이 켜져 있는지 본 뒤 나중에 다시"); return; }
  if (!sampleApi) { t.fb = { state: "err", err: "맥 연결을 아직 못 했어요", tries, at: nowIso() }; saveTake(t); safeRender(); return; }
  const ctl = new AbortController(); FB_RUN[t.id] = ctl;
  t.fb = { state: "wait", at: nowIso(), tries }; saveTake(t);
  sampleApi.json(fbPrompt(s, t, group) + `\n(요청 ${nowIso().slice(0, 19)} · ${tries + 1}회째)`, { model: "sonnet", pin: { engine: "claude", model: "sonnet" }, signal: ctl.signal,
      onId: id => { const x = TAKES[t.id]; if (x && x.fb) { x.fb.rid = id; saveTake(x); } } })
    .then(j => { const x = TAKES[t.id]; x.fb = { state: "done", data: cleanFb(j), at: nowIso(), rid: x.fb && x.fb.rid, tries: tries + 1 }; saveTake(x); },
      e => { const x = TAKES[t.id]; if (!x) return; x.fb = { state: e && e.code === "cancelled" ? "stop" : "err", err: String(e && e.message || e).slice(0, 200), at: nowIso(), tries: tries + 1 }; saveTake(x); })
    .finally(() => { delete FB_RUN[t.id]; safeRender(); });
  safeRender();
}
/* 화면을 닫았다 열면 — 이 기기에서 보낸 「기다림」에 다시 붙는다 */
const WATCHING = {};
window.VC_RESUME = () => {
  if (!sampleApi) return;
  Object.values(TAKES).forEach(t => {
    if (!t || !t.fb || t.fb.state !== "wait" || FB_RUN[t.id] || WATCHING[t.id] || t.dev !== DEV) return;
    if (!t.fb.rid) { if (Date.now() - Date.parse(t.fb.at || 0) > 120000) { t.fb = { state: "err", err: "맥에 안 닿았어요", tries: t.fb.tries || 0, at: nowIso() }; saveTake(t); } return; }
    WATCHING[t.id] = true;
    sampleApi.watch(t.fb.rid, {}).then(r => { const x = TAKES[t.id]; const s0 = String(r && r.text || "").trim(), m = s0.match(/[\[{][\s\S]*[\]}]/);
        x.fb = { state: "done", data: cleanFb(JSON.parse(m ? m[0] : s0)), at: nowIso(), rid: t.fb.rid, tries: (t.fb.tries || 0) + 1 }; saveTake(x); },
      e => { const x = TAKES[t.id]; if (x) { x.fb = { state: "err", err: e && e.code === "gone" ? "답을 찾을 수 없어요" : String(e && e.message || e).slice(0, 200), tries: (t.fb.tries || 0) + 1, at: nowIso() }; saveTake(x); } })
      .finally(() => { delete WATCHING[t.id]; safeRender(); });
  });
};
ACT["fb-retry"] = b => { const t = TAKES[b.dataset.tid]; if (t) askFeedback(t, null, true); };
ACT["fb-stop"] = b => { const c = FB_RUN[b.dataset.tid]; if (c) c.abort(); };
setInterval(() => { const e = document.querySelector("[data-fbclock]"); if (e) { const t = Date.parse(e.dataset.fbclock); e.textContent = Math.max(0, Math.round((Date.now() - t) / 1000)) + "초째"; } }, 1000);
/* AI 응답 없이도 실제 측정값 하나에서 바로 다시 연습한다. AI 답변이나 기록으로 저장하지 않는다. */
function measuredTip(s, t){
  const h = !t.original && habitFails(t).filter(x => x.pos?.length && VCH.PRE[x.id]).sort((a,b) =>
    Number(b.w === "must") - Number(a.w === "must") || b.n - a.n)[0];
  let pos, why, tip;
  if (h) {
    pos = h.pos[0];
    why = hbName(h.id) + " · 구간에서 " + VCH.countSay(h);
    tip = VCH.PRE[h.id].tip;
  } else {
    const m = (t.res?.measures || []).filter(x => !x.empty && x.score != null && x.st !== "ok").sort((a,b) => a.score - b.score)[0];
    if (!m) return "";
    pos = m.pos;
    const ns = (m.notes || []).map(i => t.res.notes[i]).filter(Boolean);
    const pitch = ns.filter(n => !n.missed && Number.isFinite(n.cents) && n.pSt === "bad").sort((a,b) => Math.abs(b.cents)-Math.abs(a.cents))[0];
    const beat = ns.find(n => !n.missed && Number.isFinite(n.onsetMs) && n.tSt === "bad");
    const label = n => n.lyric ? "‘" + n.lyric + "’" : VCSONG.midiName(n.midi, s.key);
    if (pitch) {
      const high = pitch.cents > 0;
      why = label(pitch) + " 음이 " + (t.original ? "원곡보다 " : "악보보다 ") + (high ? "높게(샵)" : "낮게(플랫)") + " 잡혔어요. " + pitchDistance(pitch.cents) + " 차이예요.";
      tip = Math.abs(pitch.cents)>200 ? "음 차이가 커요. 먼저 같은 가사가 같은 박에 들리는지 번갈아 들어 보세요." : (t.original ? "원곡을" : "악보 음을") + " 먼저 듣고 같은 모음으로 조금 " + (high ? "낮춰" : "높여") + " 불러 보세요.";
    } else if (beat) {
      const late = beat.onsetMs > 0;
      why = label(beat) + " 시작이 " + (Math.abs(beat.onsetMs)/1000).toFixed(2) + "초 " + (late ? "늦어요." : "빨라요.");
      tip = "앞마디 반주에 박을 세고 첫소리를 조금 " + (late ? "앞당겨" : "늦춰") + " 보세요.";
    } else {
      why = "이 마디에서 잰 점수는 " + m.score + "점이에요.";
      tip = (t.original ? "원곡과" : "악보 음과") + " 내 녹음을 번갈아 듣고 소리가 시작하고 끝나는 곳을 맞춰 보세요.";
    }
  }
  if (!Number.isInteger(pos) || pos < 1) return "";
  return `<section class="card stack" data-local-tip><div class="sec-t">앱 측정값으로 연습하기</div>
    <p class="small">${esc(why)}</p><div class="mark"><b>바꿀 한 가지</b><p>${esc(tip)}</p></div>
    <a class="btn" href="#song/${esc(s.id)}/sing/m${pos}-${pos}">${IC.again} ${esc(posLabel(s,pos))}마디만 다시</a></section>`;
}
function fbCard(s, t){
  const f = t.fb || {}, tid = esc(t.id), gpt = `<button class="btn ghost" data-act="why" data-why="GPT 두 번째 의견은 다음 판(2단계)에 넣어요 — 지금은 Claude 한 명이 숫자를 봐요">GPT 의견 · 다음 판</button>`;
  const lim = `<p class="limit">AI는 소리를 직접 듣지 않았어요. 앱이 잰 숫자(음정 ¢ · 박자 ms · 음 길이 · 크기)로 판단해요.</p>`;
  if (f.state === "skip" && t.res.missed) return measuredTip(s,t) || '<p class="limit">판정한 음은 허용 범위 안이에요. 제외된 음은 다시 녹음해 확인하세요.</p>';
  if (f.state === "skip") return `<section class="card stack"><p class="lead">바꿀 곳이 없어요</p><p class="small">모든 마디가 ✓ 이고 포인트 · 내 기준도 맞았어요 — 맥을 부르지 않았어요. 다음 소절로 가거나 빠르기를 올려 봐요.</p></section>`;
  if (f.state === "wait") return `${measuredTip(s,t)}<section class="card stack"><div class="row"><b>Claude 가 숫자를 보고 있어요</b><span class="sp"></span><span class="tiny muted num" data-fbclock="${esc(f.at)}"></span></div><div class="plan"><span>✓ 마디 판정 보냄</span><span class="on">● 바꿀 한 가지 고르는 중</span></div>${FB_RUN[t.id] ? `<button class="btn" data-act="fb-stop" data-tid="${tid}">그만</button>` : ""}${lim}</section>`;
  if (f.state === "err" || f.state === "stop") return `${measuredTip(s,t)}<div class="errbox"><b>${f.state === "stop" ? "피드백을 멈췄어요" : "Claude 피드백을 못 받았어요"}</b><span>${esc(f.err || "")}</span>${(f.tries || 0) < FB_MAX ? `<button class="btn" data-act="fb-retry" data-tid="${tid}">다시 보내기 (${f.tries || 0}/${FB_MAX})</button>` : `<span class="small">세 번 실패해서 멈췄어요 — 맥이 켜져 있는지 봐 주세요.</span>`}</div>`;
  if (f.state !== "done" || !f.data) return needsFeedback(t) ? `<section class="card stack"><p class="small">아직 피드백을 안 받았어요.</p><button class="btn" data-act="fb-retry" data-tid="${tid}">Claude 피드백 받기</button></section>` : "";
  const d = f.data;
  return `<section class="card stack" data-learnpick data-learntitle="보컬 코치 · ${esc(s.title)}" data-learnsrc="보컬 코치 피드백">
    <div class="row"><b>코치 · Claude</b><span class="sp"></span>${gpt}</div>
    ${d.headline ? `<p class="lead" style="font-size:16px">${esc(d.headline)}</p>` : ""}
    ${d.evidence.length ? `<div class="ev">${d.evidence.map(e => `<span class="k">${e.m ? esc(posLabel(s, e.m)) + "마디 · " : ""}${esc(e.what)}</span><span class="v">${esc(e.val)}</span><span class="st none">잰 값</span>${e.goal ? `<span class="goal">목표 ${esc(e.goal)}</span>` : ""}`).join("")}</div>` : ""}
    ${d.works ? `<p class="small"><span class="st ok">✓ 잘 된 것</span> ${esc(d.works)}</p>` : ""}
    <div class="mark"><b>바꿀 한 가지${d.change.m ? " · " + esc(posLabel(s, d.change.m)) + "마디" : ""}${d.change.habit && hbName(d.change.habit) ? ` · 내 기준 「${esc(hbName(d.change.habit))}」` : ""}</b><p>${esc(d.change.text)}</p></div>
    ${d.hope ? `<div class="hope"><b>이렇게 되면 좋겠어요</b> — ${esc(d.hope)}</div>` : ""}
    ${d.change.m ? `<a class="btn" href="#song/${esc(s.id)}/sing/m${Math.max(1, d.change.m)}-${d.change.m}">${IC.again} ${esc(posLabel(s, d.change.m))}마디만 다시</a>` : ""}
    <p class="limit">${d.limit ? esc(d.limit) + " · " : ""}AI는 소리를 직접 듣지 않았어요. 앱이 잰 숫자로 판단해요.</p></section>`;
}

/* ── 같이 하기 칸 — 곡 화면 본문 (앱 규칙 10) ── */
function songCtx(s){
  const tl = hasNotes(s) ? tlOf(s) : null, T = takeList(s.id).filter(t => t.res && !t.res.silent).slice(0, 6), L = [];
  L.push(`[지금 곡 — 보컬 코치] 「${s.title}」${s.artist ? " · " + s.artist : ""} · ♩=${s.bpm} · ${(s.ts || [4, 4]).join("/")} · 마디 ${(s.measures || []).length}개${tl ? ` · 펼친 자리 ${tl.occ.length}개 · ${mmss(tl.totalMs)}` : ""}`);
  (s.phrases || []).forEach((p, k) => L.push(`- 소절 ${k + 1} 「${p.name}」 자리 ${p.from}~${p.to}`));
  const HR = habitRules(s); if (HR.length || habitsOf().free.length) L.push(`- 내 피드백 기준: ${HR.map(r => `${hbName(r.id)}(${VCH.WN[r.w]} · ${VCH.LV[r.lv]} 기준)`).concat(habitsOf().free.map(f => f.text + "(말로만)")).join(", ")}`);
  const P = pointsOf(s); Object.keys(P).forEach(pos => L.push(`- 자리 ${pos} 포인트: ${P[pos].map(p => (KIND[p.k] || p.k) + (p.text ? " " + p.text : "")).join(", ")}`));
  if (T.length) { L.push("## 최근 녹음"); T.forEach(t => L.push(`- ${md(t.at)} ${hm(t.at)} ${t.scopeLabel} ${t.res.total}점(음정 ${t.res.pitch} 박자 ${t.res.timing}) · 약한 마디: ${(t.res.measures || []).filter(m => !m.empty && m.st !== "ok").map(m => m.label + "(" + m.score + ")").join(", ") || "없음"}${t.fb && t.fb.data ? ` · 바꿀 한 가지: ${t.fb.data.change.text}` : ""}`)); }
  return L.join("\n");
}
function talkCfg(s){
  return { cls: "card", title: "같이 하기 · 이 곡", who: () => "Brainy",
    rules: () => ["[보컬 코치 · 같이 하기] 동욱과 이 곡 연습을 같이 정한다. 쉬운 말 · 짧게. 앱이 잰 숫자만 근거로 쓰고 소리를 들은 척하지 않는다.",
      "- 연습 순서 · 소절 나누기 · 포인트 고르기를 제안할 수 있다. 앱 데이터는 앱이 고친다(이 칸은 말로만).", songCtx(s)].join("\n"),
    chips: () => [["이번 주 연습 계획", "이 곡을 이번 주에 어떻게 연습할지 하루 10분짜리로 짜 줘", "", true], ["제일 약한 소절", "최근 녹음 숫자로 제일 약한 소절과 이유를 알려 줘", "", true]],
    made: () => [], hello: `<div class="bp-hello"><b>이 곡을 같이 연습해요</b><p>최근 녹음 숫자를 보고 연습 계획 · 약한 소절을 같이 정해요. Claude 는 소리를 듣지 않고 숫자만 봐요.</p></div>` };
}
VIEWS.talk = r => { const s = songOf(r.sid); if (!s) return notFound(); head({ title: "같이 하기", sub: s.title, back: ["#song/" + s.id, s.title] }); return WT.slot("song-" + s.id, talkCfg(s)); };

/* 옆 Brainy 창(vocal-brainy.js)이 읽는 앱 상태 */
window.VC_APP = { route, song: id => songOf(id), songs: songList, takes: sid => takeList(sid), pref: prefOf, ctx: songCtx, live: () => LIVE };
init();
