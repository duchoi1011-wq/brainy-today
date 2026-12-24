/* 큰바위 훈련기 — 마음 읽기 · 상황별 행동 연습 (2026-12-24 동욱 「바디랭귀지는 어떤 제스처에 어떤 마음이었는지 내가 맞추는 방식」 · 「상황별 행동은 4단계 훈련에」)
   마음 읽기(#<v>/mind · #<v>/mind/<문제> · #<v>/mind/<문제>/<기록>) — 바디랭귀지 영역의 주 훈련.
     흐름: 평소 → 사건 → 단서(평소 → 지금, 안 바뀐 단서도 섞음) → 말(있으면) → 가능한 감정 고르기(여럿 · 「아직 판단 보류」) → 근거 단서 고르기 → 확인 행동 고르기 → (선택) 내 한마디.
     제출 전엔 설정상 마음 · 근거 · 대안을 그리지 않는다. 채점은 앱이 한다(감정 2 · 단서 2 · 확인 행동 2 = 6) — 맥을 안 부른다.
     내 한마디를 쓰면 같은 제출에서 맥에 「한마디 첨삭」 하나만 보낸다(점수 0~2 · 이유 · 첨삭본) — 원래 한마디와 앱 점수는 그대로 둔다.
     원칙: 몸짓 하나에 정해진 뜻은 없다 — 그 사람의 평소와 비교한 변화, 한 사건 직후 여러 통로가 같이 바뀐 것을 본다. 분명한 말이 몸짓보다 먼저(자료 principles · 위키 「비언어 단서의 모호함」).
     자료: 볼트 「마음 읽기.json」 → 맥 → br.data/mind (읽기만 · 코드에 내용을 넣지 않는다). 기록: br.mind/<id>.
   상황별 행동 연습(#<v>/act/<영역>) — 네 영역 안에서 그 영역 기술이 붙은 대면 상황을 모아 「④ 4단계(관찰 → 여러 해석 → 작은 행동 → 반응 확인)」 · 「↻ 한 상황 반복 ×3」으로 바로 간다(기록 · 채점은 br.play 그대로). */
let MINDD = null, MINDS = {};
const MIND_HOLD = () => (MINDD && MINDD.hold) || "아직 판단 보류";
const MIND_NONE = "__none";
const mindItems = () => (MINDD && Array.isArray(MINDD.items) ? MINDD.items : []).filter(q => q && q.id && Array.isArray(q.cues) && Array.isArray(q.options) && Array.isArray(q.acts));
const mindOf = id => mindItems().find(q => q.id === id);
const mindRecs = id => Object.values(MINDS).filter(r => r && r.id && (!id || r.q === id)).sort((a, b) => String(b.at || "").localeCompare(String(a.at || "")));
const mindArea = () => { const w = MINDD && wikiOf(MINDD.wiki); return (w && w.area) || ""; };
const mindSave = r => { r.updatedAt = nowIso(); MINDS[r.id] = r; return put("br.mind/" + r.id, r); };
const MTYPE = { shift: ["평소 대비 변화", "한 사건 뒤 여러 단서가 같이 달라졌는지"], pair: ["같은 몸짓 · 다른 맥락", "짝 문제와 견줘 봐요"], hold: ["판단 보류", "평소를 모르면 정하지 않기"], words: ["말이 먼저", "분명한 말이 몸짓보다 앞"] };
const mHash = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const mShuf = (L, seed) => L.map((x, i) => ({ x, k: mHash(seed + "|" + (typeof x === "string" ? x : x.ch || x.t || i)) })).sort((a, b) => a.k - b.k).map(o => o.x);   /* 섞되 다시 그려도 같은 순서 — 자료의 「핵심 단서 먼저」가 답을 흘리지 않게 */
const mBook = () => { const id = MINDD && MINDD.book; let o = null; units().forEach(u => (u.chapters || []).forEach(c => { if (!o && c.id === id) o = { u, c }; })); return o; };

/* ── 채점 — 앱이 직접(0 · 1 · 2 정수) ── */
function mindScore(q, pick){
  const F = (pick.feel || []).filter(Boolean), C = (pick.cues || []).filter(Boolean), A = q.acts[pick.act], hold = F.includes(MIND_HOLD()), feels = F.filter(f => f !== MIND_HOLD());
  const ans = q.answer || [], also = q.also || [], wrong = q.wrong || [], isHold = q.type === "hold" || !ans.length;
  let feel, cue;
  if (isHold) feel = hold ? 2 : feels.length >= 2 && !feels.some(f => wrong.includes(f)) ? 1 : 0;
  else if (hold && !feels.length) feel = q.type === "words" ? 0 : 1;
  else { const hit = feels.some(f => ans.includes(f)), bad = feels.some(f => wrong.includes(f));
    feel = hit && !bad && feels.length <= 3 ? 2 : (hit || feels.some(f => also.includes(f))) && !bad ? 1 : 0; }
  const K = q.cues.filter(c => c.key).map(c => c.ch), got = C.filter(c => c !== MIND_NONE);
  if (!K.length) cue = C.includes(MIND_NONE) && !got.length ? 2 : got.length <= 1 ? 1 : 0;
  else { const all = K.every(k => got.includes(k)), extra = got.filter(c => !K.includes(c)).length, half = got.filter(c => K.includes(c)).length * 2 >= K.length;
    cue = all && !extra && !C.includes(MIND_NONE) ? 2 : half && extra <= 1 ? 1 : 0; }
  const act = A && [0, 1, 2].includes(A.ok) ? A.ok : 0;
  return { feel, cue, act, total: feel + cue + act, max: 6 };
}
const mindPct = r => r && r.sc && r.sc.max ? Math.round(r.sc.total / r.sc.max * 100) : null;
const mindDraftKey = id => "br.mindd." + id;
const mindDraft = id => Object.assign({ feel: [], cues: [], act: -1 }, lsGet(mindDraftKey(id), {}) || {});

/* ── 목록 (#<v>/mind) ── */
function mindNo(v){
  return `<div class="center stack"><section class="card stack tight"><p class="lead">마음 읽기 문제를 아직 못 받았어요</p><p class="sub">맥이 켜지면 볼트 「마음 읽기」 자료가 몇 초 안에 와요. 그동안 기존 바디랭귀지 연습은 그대로 할 수 있어요.</p><div class="btns"><a class="btn" href="#${v}">훈련으로</a></div></section></div>`;
}
function mindOrder(){   /* 약한 것 먼저 — 안 푼 것 · 지난 점수 낮은 것 · 오래된 것 */
  return mindItems().map((q, i) => { const R = mindRecs(q.id), p = mindPct(R[0]); return { q, i, R, p, k: R.length ? (p >= 84 ? 3 : p >= 50 ? 1 : 0) : 2 }; }).sort((a, b) => a.k - b.k || (a.p == null ? 0 : a.p) - (b.p == null ? 0 : b.p) || a.i - b.i);
}
function mindList(v){
  if (!mindItems().length) return mindNo(v);
  const O = mindOrder(), done = O.filter(o => o.R.length), weak = O.filter(o => o.R.length && o.p < 84), nx = O[0], B = mBook();
  const row = o => { const t = MTYPE[o.q.type] || ["", ""];
    return `<a class="sitc" href="#${v}/mind/${encodeURIComponent(o.q.id)}"><span class="sic" aria-hidden="true">🧠</span><span class="tx"><b>${esc(o.q.title || o.q.id)}</b><span class="small">${esc(o.q.place || "")}${o.q.who ? " · " + esc(o.q.who) : ""}</span><span class="tiny ${o.R.length ? "" : "muted"}"><span class="pill dash">${esc(t[0])}</span> ${o.R.length ? `${o.R.length}번 · 지난번 ${o.p}%` : "처음"}</span></span><span class="go" aria-hidden="true">›</span></a>`; };
  return `<div class="stack"><section class="card stack tight"><h2 class="lead">🧠 마음 읽기 <span class="tiny muted">바디랭귀지 주 훈련</span></h2>
    <p class="sub">평소 모습 → 무슨 일 → 단서가 어떻게 달라졌나를 보고, 그때 상대 마음을 골라요. 근거 단서와 확인 행동까지 고르면 바로 채점돼요(6점).</p>
    <details class="more" data-keep="mind:pr"${keepOpen("mind:pr", false)}><summary>원칙 — 왜 「평소와 비교한 변화」로 읽나</summary><ul class="small">${(MINDD.principles || []).map(t => `<li>${esc(t)}</li>`).join("")}</ul>${MINDD.note ? `<p class="tiny muted">${esc(MINDD.note)}</p>` : ""}
      <div class="btns">${MINDD.wiki && wikiOf(MINDD.wiki) ? `<a class="btn sm" href="#${v}/wiki/${esc(MINDD.wiki)}">▤ 위키 · ${esc(wikiOf(MINDD.wiki).name.split(" — ")[0])}</a>` : ""}${B ? `<a class="btn sm" href="#${v}/book/${esc(B.u.id)}/${esc(B.c.id)}">📘 교과서 · ${esc(B.c.title)}</a>` : ""}</div></details>
    <div class="btns">${nx ? `<a class="btn pri big" href="#${v}/mind/${encodeURIComponent(nx.q.id)}">${nx.R.length ? "↺ 약한 것부터 다시" : "▶ 안 푼 문제부터"}</a>` : ""}<span class="tiny muted">${done.length}/${O.length} 풀었어요${weak.length ? ` · 복습할 것 ${weak.length}` : ""}</span></div></section>
    ${weak.length ? `<section class="card stack tight"><h3 class="sec-t">↺ 복습 — 지난 점수 낮은 것</h3><div class="sitlist">${weak.slice(0, 5).map(row).join("")}</div></section>` : ""}
    ${Object.keys(MTYPE).map(k => { const L = O.filter(o => o.q.type === k).sort((a, b) => a.i - b.i); return L.length ? `<section class="stack tight"><h3 class="sec-t">${esc(MTYPE[k][0])} <span class="tiny muted">${esc(MTYPE[k][1])} · ${L.length}</span></h3><div class="sitlist">${L.map(row).join("")}</div></section>` : ""; }).join("")}
    ${(() => { const L = O.filter(o => !MTYPE[o.q.type]); return L.length ? `<section class="stack tight"><h3 class="sec-t">그 밖</h3><div class="sitlist">${L.map(row).join("")}</div></section>` : ""; })()}</div>`;
}

/* ── 한 문제 (#<v>/mind/<문제>) · 결과 (#<v>/mind/<문제>/<기록>) ── */
function mindTop(q){
  const t = MTYPE[q.type] || ["", ""];
  return `<section class="card stack tight"><div class="row"><span class="pill">🧠 ${esc(t[0])}</span><span class="tiny muted">${esc(q.place || "")}</span></div><h2 class="lead">${esc(q.title || "")}</h2>
    <section class="ctx" aria-label="장면"><div class="ctx-r"><span class="ctx-k">누구</span><p>${esc(q.who || "")}</p></div><div class="ctx-r"><span class="ctx-k">평소</span><p>${esc(q.baseline || "")}</p></div><div class="ctx-r"><span class="ctx-k">무슨 일</span><p>${esc(q.event || "")}</p></div>${q.say ? `<div class="ctx-r"><span class="ctx-k">상대 말</span><p class="say4">“${esc(q.say)}”</p></div>` : ""}</section>
    <div class="mcues" role="table" aria-label="단서 — 평소와 지금"><div class="mcue mh" role="row"><span role="columnheader">단서</span><span role="columnheader">평소</span><span role="columnheader">지금</span></div>${mShuf(q.cues, q.id).map(c => `<div class="mcue" role="row"><b role="cell">${esc(c.ch)}</b><span role="cell" class="muted">${esc(c.was)}</span><span role="cell">${esc(c.now)}</span></div>`).join("")}</div></section>`;
}
function mindForm(v, q){
  const d = mindDraft(q.id), H = MIND_HOLD(), last = mindRecs(q.id)[0];
  const chip = (k, val, on, label) => `<button type="button" class="chip${on ? " on" : ""}" aria-pressed="${on}" data-mtog="${k}" data-mval="${esc(val)}">${esc(label || val)}</button>`;
  const acts = mShuf(q.acts.map((a, i) => Object.assign({ i }, a)), q.id + "a");
  return `<section class="card stack tight"><h3 class="sec-t" id="md-f">① 그때 상대 마음은? <span class="tiny muted">가능한 것 여럿 · 3개까지 · 모르면 판단 보류</span></h3>
      <div class="chips" role="group" aria-labelledby="md-f">${q.options.map(o => chip("feel", o, d.feel.includes(o))).join("")}${chip("feel", H, d.feel.includes(H), "🤔 " + H)}</div>
    <h3 class="sec-t" id="md-c">② 근거 단서 <span class="tiny muted">평소와 달라진 것만</span></h3>
      <div class="chips" role="group" aria-labelledby="md-c">${mShuf(q.cues.map(c => c.ch), q.id + "c").map(c => chip("cues", c, d.cues.includes(c))).join("")}${chip("cues", MIND_NONE, d.cues.includes(MIND_NONE), "비교할 평소가 없음")}</div>
    <h3 class="sec-t" id="md-a">③ 어느 해석이어도 괜찮은 다음 행동 <span class="tiny muted">하나</span></h3>
      <div class="opts" role="radiogroup" aria-labelledby="md-a">${acts.map((a, j) => `<button type="button" class="opt" role="radio" aria-checked="${d.act === a.i}" data-mact="${a.i}"><span class="ol">${"ABC"[j] || j + 1}</span><span>${esc(a.t)}</span></button>`).join("")}</div>
    <label class="lb" for="md-say">④ 내 한마디 <span class="tiny muted">선택 · 쓰면 맥이 첨삭해 줘요</span></label>
    <textarea class="in" id="md-say" data-draft="${esc(mindDraftKey(q.id))}.say" style="min-height:60px" placeholder="이 장면에서 내가 실제로 할 말"></textarea>
    <button type="button" class="btn pri big" data-mgo="${esc(q.id)}">제출 · 채점</button>
    <p class="tiny muted">제출 전엔 답 · 해설을 보이지 않아요.${last ? ` 지난번 ${mindPct(last)}% — <a href="#${v}/mind/${encodeURIComponent(q.id)}/${encodeURIComponent(last.id)}">그 결과 보기</a>` : ""}</p></section>`;
}
function mindEditBox(r){
  const pd = r.pend, run = V3RUN["mind/" + r.id];
  if (!r.say) return "";
  const head = `<p class="small"><b>내 한마디</b> “${esc(r.say)}”</p>`;
  if (pd && pd.err) return `<section class="card stack tight edit7"><h3 class="sec-t">✍️ 한마디 첨삭</h3>${head}<p class="err small">${esc(pd.err)} <button type="button" class="btn sm" data-maskagain="${esc(r.id)}">다시 보내기</button></p></section>`;
  if (pd || run) return `<section class="card stack tight edit7"><h3 class="sec-t">✍️ 한마디 첨삭</h3>${head}<p class="small muted">맥이 첨삭하는 중이에요…</p></section>`;
  const s = r.sc && r.sc.say, e = r.edit;
  if (!s && !e) return `<section class="card stack tight edit7"><h3 class="sec-t">✍️ 한마디 첨삭</h3>${head}</section>`;
  return `<section class="card stack tight edit7"><h3 class="sec-t">✍️ 한마디 첨삭${s && s.pts != null ? ` <span class="pill">${s.pts}/2</span>` : ""}</h3>${head}${(s && s.why || []).length ? `<ul class="small edit7-why">${s.why.map(t => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}
    ${e && e.say ? `<div class="prev"><small>고친 한마디</small><span class="quote">${diffWords(r.say, e.say)}</span></div>${(e.why || []).length ? `<ul class="small edit7-why">${e.why.map(t => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}` : ""}<p class="tiny muted">점수는 위 6점에 더하지 않아요 — 원래 한마디도 그대로 남아요.</p></section>`;
}
function mindResult(v, q, r){
  const s = r.sc || {}, P = r.pick || {}, H = MIND_HOLD(), pair = q.pair && mindOf(q.pair), B = mBook();
  const mark = n => `<span class="pill ${n === 2 ? "ok" : "dash"}">${n}/2</span>`;
  const feelT = (P.feel || []).join(" · ") || "고르지 않음", cueT = (P.cues || []).map(c => c === MIND_NONE ? "비교할 평소가 없음" : c).join(" · ") || "고르지 않음";
  const ansT = q.answer && q.answer.length ? q.answer.join(" · ") : H;
  return `<section class="card stack tight"><div class="row"><h3 class="sec-t">결과</h3><span class="sp"></span><b class="num">${s.total}/${s.max}</b></div>
      <p class="small">① 마음 ${mark(s.feel)} 내 답 · ${esc(feelT)}<br><span class="tiny muted">설정상 · ${esc(ansT)}${(q.also || []).length ? ` · 가능한 다른 해석 ${esc(q.also.join(" · "))}` : ""}</span></p>
      <p class="small">② 근거 단서 ${mark(s.cue)} 내 답 · ${esc(cueT)}<br><span class="tiny muted">핵심 · ${esc(q.cues.filter(c => c.key).map(c => c.ch).join(" · ") || "없음 — 평소를 몰라 비교할 수 없어요")}</span></p>
      <p class="small">③ 다음 행동 ${mark(s.act)}</p></section>
    <section class="card stack tight"><h3 class="sec-t">설정상 마음 · 근거</h3><p>${esc(q.mind || "")}</p>${q.why ? `<div class="prev"><small>근거</small>${esc(q.why)}</div>` : ""}${q.alts ? `<p class="small"><b>다른 해석</b> · ${esc(q.alts)}</p>` : ""}
      <ul class="mact">${q.acts.map((a, i) => `<li class="${i === P.act ? "me" : ""}"><span class="pill ${a.ok === 2 ? "ok" : "dash"}">${a.ok}/2</span> ${esc(a.t)}${i === P.act ? ` <span class="pill">내가 고름</span>` : ""}<br><span class="tiny muted">${esc(a.why || "")}</span></li>`).join("")}</ul>
      <p class="tiny muted">「설정상 마음」은 연습용으로 정해 둔 답이에요 — 실제 사람에겐 확인 행동으로 물어봐요.</p>
      <div class="btns">${pair ? `<a class="btn sm" href="#${v}/mind/${encodeURIComponent(pair.id)}">↔ 짝 문제 · ${esc(pair.title)}</a>` : ""}${MINDD.wiki && wikiOf(MINDD.wiki) ? `<a class="btn sm" href="#${v}/wiki/${esc(MINDD.wiki)}">▤ 위키</a>` : ""}${B ? `<a class="btn sm" href="#${v}/book/${esc(B.u.id)}/${esc(B.c.id)}">📘 ${esc(B.c.title)}</a>` : ""}</div></section>
    ${mindEditBox(r)}
    <div class="btns"><a class="btn" href="#${v}/mind/${encodeURIComponent(q.id)}">↺ 다시 풀기</a><button type="button" class="btn pri" data-mnext="${esc(q.id)}">다음 문제 →</button><a class="btn" href="#${v}/mind">목록</a></div>`;
}
function mindView(v, id, rid){
  if (!id) return mindList(v);
  if (!mindItems().length) return mindNo(v);
  const q = mindOf(id); if (!q) return `<div class="center card stack tight"><p class="lead">이 문제를 못 찾았어요</p><p class="sub">자료가 바뀌었을 수 있어요.</p><a class="btn" href="#${v}/mind">목록</a></div>`;
  const r = rid && MINDS[rid] && MINDS[rid].q === q.id ? MINDS[rid] : null;
  const H = mindRecs(q.id);
  const hist = H.length ? `<details class="more"><summary>내 기록 ${H.length}</summary><div class="list">${H.slice(0, 10).map(x => `<a class="li" href="#${v}/mind/${encodeURIComponent(q.id)}/${encodeURIComponent(x.id)}"><div class="tx"><b>${esc(md(x.at))}</b><span>${(x.pick && x.pick.feel || []).map(esc).join(" · ")}</span></div><span class="mini num">${x.sc ? x.sc.total + "/" + x.sc.max : "—"}</span></a>`).join("")}</div></details>` : "";
  return `<div class="stack mind7">${mindTop(q)}${r ? mindResult(v, q, r) : rid ? `<p class="small muted">이 기록을 불러오는 중이에요…</p>` : mindForm(v, q)}${hist}</div>`;
}

/* ── 한마디 첨삭 — 맥 한 길(v3Ask 「mind」) ── */
V3P.medit = (r) => {
  const q = mindOf(r.q) || {}, best = (q.acts || []).filter(a => a.ok === 2).map(a => a.t);
  const text = [q.title, q.place, q.who, q.baseline, q.event, q.say, ...(q.cues || []).map(c => c.ch + " " + c.now)].join(" ");
  return [`[큰바위 3판 — 한마디 첨삭 · 마음 읽기]`,
    "동욱이 몸짓 단서 문제를 풀고, 그 장면에서 실제로 할 한마디를 썼다. 한마디를 0~2점으로 보고 첨삭한다. 감정 · 단서 · 행동 점수는 앱이 이미 냈다 — 다시 매기지 않는다.",
    ...JUDGE7, ...riskLines(text),
    "- 이 훈련의 원칙: 몸짓 하나로 마음을 단정하지 않는다. 보이는 것만 말하거나, 어느 해석이어도 괜찮은 작은 행동 · 질문으로 확인한다. 분명한 말(거절 · 귀가 · 그만)은 몸짓 해석보다 먼저 존중한다.",
    "- pts 2 = 단정 없이 장면에 맞고 상대가 편하게 답할 수 있는 말 · 1 = 방향은 맞지만 상투적이거나 부담이 남음 · 0 = 마음을 단정하거나 해명을 요구하거나 분명한 말을 뒤집음. why 는 1~3줄(내 말 인용 + 이유).",
    "- edit = 첨삭본(점수 아님): 동욱 말투(존댓말/반말 · 길이)와 하려던 뜻은 살리고 위 원칙만 반영. 이미 좋으면 거의 그대로 두고 why 에 까닭. say 는 한두 문장, body 는 빈 칸, why 는 바꾼 곳마다 한 줄 1~3개.",
    `장면: ${q.place || ""} · ${q.who || ""}`, `평소: ${q.baseline || ""}`, `무슨 일: ${q.event || ""}`, ...(q.say ? [`상대 말: ${q.say}`] : []),
    `단서(평소 → 지금): ${(q.cues || []).map(c => `${c.ch} ${c.was} → ${c.now}`).join(" / ")}`,
    `설정상 마음(연습용): ${q.mind || ""}`, ...(best.length ? [`좋은 확인 행동 예: ${best.join(" / ")}`] : []),
    `동욱 한마디: ${r.say}`,
    `JSON 하나만: {"pts":0|1|2,"why":["…"],"edit":{"say":"…","body":"","why":["…"]}}`].join("\n");
};
V3CLEAN.medit = v => { v = parseJson(v); if (!v || typeof v !== "object") fail(v); const p = pts(v.pts), e = cleanEdit(v.edit); if (Number.isNaN(p) || (p == null && !e)) fail(v); return { pts: p, why: arr(v.why, 3).filter(x => typeof x === "string").map(x => x.slice(0, 240)), edit: e ? Object.assign(e, { body: "" }) : null }; };
V3APPLY.medit = (r, v) => { r.sc = Object.assign({}, r.sc, { say: { pts: v.pts, why: v.why } }); if (v.edit) r.edit = v.edit; };

function mindSubmit(v, id){
  const q = mindOf(id); if (!q) return;
  const d = mindDraft(id), ta = document.getElementById("md-say"), say = (ta ? ta.value : lsGet(mindDraftKey(id) + ".say", "") || "").trim();
  if (!d.feel.length) { toast("① 마음을 하나 이상 골라요 — 모르면 「" + MIND_HOLD() + "」"); return; }
  if (!d.cues.length) { toast("② 근거 단서를 골라요 — 평소를 모르면 「비교할 평소가 없음」"); return; }
  if (!(d.act >= 0 && q.acts[d.act])) { toast("③ 다음 행동을 하나 골라요"); return; }
  const pick = { feel: d.feel.slice(0, 7), cues: d.cues.slice(0, 8), act: d.act };
  const r = { id: uid(), q: q.id, type: q.type || "", at: nowIso(), pick, sc: mindScore(q, pick), ver: (MINDD && MINDD.version) || "", ...(say ? { say: say.slice(0, 600) } : {}) };
  try { localStorage.removeItem(mindDraftKey(id)); localStorage.removeItem(mindDraftKey(id) + ".say"); } catch (e) {}
  MINDS[r.id] = r; location.hash = "#" + v + "/mind/" + encodeURIComponent(q.id) + "/" + encodeURIComponent(r.id);
  if (say) v3Ask("mind", r, "medit"); else mindSave(r);
  safeRender();
}
function mindClick(e, t, r){
  const q = s => t.closest(s); let b;
  if (r.sub !== "mind") return false;
  if ((b = q("[data-mtog]"))) { const id = r.id7, d = mindDraft(id), k = b.dataset.mtog, val = b.dataset.mval, L = d[k], i = L.indexOf(val), H = MIND_HOLD();
    if (i >= 0) L.splice(i, 1);
    else { if (k === "feel" && val === H) L.length = 0; else if (k === "feel") { const j = L.indexOf(H); if (j >= 0) L.splice(j, 1); if (L.length >= 3) { toast("마음은 3개까지 — 하나를 빼고 골라요"); return true; } }
      if (k === "cues" && val === MIND_NONE) L.length = 0; else if (k === "cues") { const j = L.indexOf(MIND_NONE); if (j >= 0) L.splice(j, 1); }
      L.push(val); }
    lsPut(mindDraftKey(id), d); render(); return true; }
  if ((b = q("[data-mact]"))) { const id = r.id7, d = mindDraft(id); d.act = +b.dataset.mact; lsPut(mindDraftKey(id), d); render(); return true; }
  if ((b = q("[data-mgo]"))) { mindSubmit(r.v, b.dataset.mgo); return true; }
  if ((b = q("[data-maskagain]"))) { const x = MINDS[b.dataset.maskagain]; if (x) v3Ask("mind", x, "medit"); return true; }
  if ((b = q("[data-mnext]"))) { const O = mindOrder().filter(o => o.q.id !== b.dataset.mnext); location.hash = O.length ? "#" + r.v + "/mind/" + encodeURIComponent(O[0].q.id) : "#" + r.v + "/mind"; return true; }
  return false;
}

/* ── 상황별 행동 연습 (#<v>/act/<영역>) — 네 영역 안 · 교과서 4단계 · 한 상황 반복 ── */
const actWid = (x, aid) => (x.skills || []).find(k => (wikiOf(k) || {}).area === aid) || "";
const actSits = aid => sitAll().filter(x => !x.der && x.opening && chanOf(x.category) === "face" && sitAreas(x).includes(aid) && sitFits(x, actWid(x, aid)));
function actView(v, aid){
  const A = areaOf(aid); if (!A) return `<div class="center card stack tight"><p class="lead">이 영역을 못 찾았어요</p><a class="btn" href="#${v}">훈련으로</a></div>`;
  const L = actSits(aid).map((x, i) => { const s = sitStats(x.id); return { x, i, s, k: [s.n ? 1 : 0, s.solo == null ? 0 : s.solo, x.level || 1] }; })
    .sort((a, b) => a.k[0] - b.k[0] || a.k[1] - b.k[1] || a.k[2] - b.k[2] || a.i - b.i);
  const B = bookFor("bl-cue-read")[0], mind = mindArea() === aid && mindItems().length;
  const card = o => { const w = actWid(o.x, aid), wa = w ? ` data-v4w="${esc(w)}"` : "";
    return `<div class="sitc act7 ${tone(aid)}"><span class="sic" aria-hidden="true">${catIcon(o.x.category)}</span><span class="tx"><a href="#${v}/sit/${encodeURIComponent(o.x.id)}${w ? "/" + encodeURIComponent(w) : ""}"><b>${esc(o.x.title)}</b></a><span class="small">${esc(o.x.context || "")}</span>
      <span class="tiny muted">${esc(o.x.category)} · ${dots(o.x.level)}${w ? " · " + esc(((wikiOf(w) || {}).name || "").split(" — ")[0]) : ""} · ${o.s.n ? `기록 ${o.s.n}번${o.s.solo != null ? ` · 혼자 ${o.s.solo}%` : ""}` : "처음"}</span>
      <span class="btns"><button type="button" class="btn sm pri" data-v4go="${esc(o.x.id)}" data-v4mode="step4"${wa}>④ 4단계</button><button type="button" class="btn sm" data-v4go="${esc(o.x.id)}" data-v4mode="rep"${wa}>↻ 반복 ×3</button></span></span></div>`; };
  return `<div class="stack"><section class="card stack tight whead ${tone(aid)}"><div class="row"><span class="pill">${areaIcon(A)} ${esc(A.name)}</span></div><h2 class="lead">🧍 상황별 행동 연습</h2>
    <p class="sub">이 영역 기술이 붙은 대면 상황이에요. <b>④ 4단계</b>는 보이는 것 → 여러 해석 → 어느 해석이어도 괜찮은 작은 행동 → 반응 보고 다음을 한 번에 쓰고 채점받아요. <b>↻ 반복</b>은 한 상황을 세 번 다시 써서 점수 변화를 봐요.</p>
    <div class="btns">${B ? `<a class="btn sm" href="#${v}/book/${esc(B.u.id)}/${esc(B.c.id)}">📘 교과서 · ${esc(B.c.title)}</a>` : ""}${mind ? `<a class="btn sm" href="#${v}/mind">🧠 마음 읽기 — 주 훈련</a>` : ""}<a class="btn sm" href="#${v}/lib">☰ 상황 전체</a></div></section>
    ${L.length ? `<p class="tiny muted">${L.length}개 · 안 푼 것 · 약한 것 먼저</p><div class="sitlist">${L.slice(0, 40).map(card).join("")}</div>${L.length > 40 ? `<p class="tiny muted">40개까지 보여요 — 나머지는 「상황 전체」에서 영역으로 걸러요</p>` : ""}`
      : `<p class="small muted">이 영역엔 첫 말이 정해진 대면 상황이 아직 없어요 — 「상황 전체」에서 다른 영역 상황을 골라요.</p>`}</div>`;
}

/* ── 이어 붙이기 — 7판 영역 목차 · 기술 화면 · 누르기 ── */
const _areaToc0 = areaToc;
areaToc = function (v, a, open){
  const h = _areaToc0(v, a, open), n = actSits(a.id).length, mind = mindArea() === a.id && mindItems().length;
  const rows = (mind ? `<a class="trow mind7r" href="#${v}/mind"><span class="tx"><b>🧠 마음 읽기 <span class="pill me">주 훈련</span></b><span class="tiny muted">어떤 몸짓에 어떤 마음이었나 — 평소와 비교한 변화로 · ${mindItems().length}문제</span></span><span class="go" aria-hidden="true">›</span></a>` : "")
    + (n ? `<a class="trow act7r" href="#${v}/act/${esc(a.id)}"><span class="tx"><b>🧍 상황별 행동 연습</b><span class="tiny muted">④ 4단계 · 한 상황 반복 · 대면 ${n}개</span></span><span class="go" aria-hidden="true">›</span></a>` : "");
  const mr = mind ? rows.split(`<a class="trow act7r"`)[0] : "", ar = rows.slice(mr.length);   /* 마음 읽기는 맨 앞(주 훈련) · 행동 연습은 방향 목록 끝 */
  return rows ? h.replace(`<div class="trows">`, `<div class="trows">${mr}`).replace(/<\/div>(\s*<a class="small" href="#[^"]*\/plan\/)/, ar + "</div>$1") : h;
};
const _dirView0 = dirView;
dirView = function (v, id){
  const h = _dirView0(v, id), d = dirOf(id);
  if (!d || mindArea() !== d.area || !mindItems().length) return h;
  const R = mindRecs(), box = `<a class="pickcard mind7b" href="#${v}/mind"><span class="n" aria-hidden="true">🧠</span><span class="tx"><b>마음 읽기 — 이 영역 주 훈련</b><span>어떤 몸짓에 어떤 마음이었는지 맞혀요 · ${R.length ? `${R.length}번 풀었어요` : `${mindItems().length}문제`}</span></span><span class="go" aria-hidden="true">›</span></a>`;
  const i = h.indexOf("</section>"); return i < 0 ? h : h.slice(0, i + 10) + box + h.slice(i + 10);   /* 제목 카드 바로 아래 */
};
const _v7click0 = window.BR_V7_CLICK;
window.BR_V7_CLICK = function (e, t, r){ if (mindClick(e, t, r)) return true; return _v7click0 ? _v7click0(e, t, r) : false; };
