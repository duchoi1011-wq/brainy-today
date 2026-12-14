/* 큰바위 훈련기 4판 — 상황별 라이브러리 · 학습 방법 · 장면 맥락 (br-v3*.js 위, A · B 같이 · bigrock.html 이 끼움)
   2026-12-14 — 장면에 맥락이 없다는 정정 · 운동 앱처럼 상황별로 골라 반복하는 연습 요청.
   - 맥락: 장면마다 관계 · 무슨 일 · 앞 대화(이전 턴 내가 고른 답 포함) · 지금 상대 말 · 목표를 칸을 나눠 보인다. 예전 저장분(scene.situation)도 그대로.
   - 라이브러리(#<v>/lib[/<분류>] · #<v>/sit/<id>): 볼트 situations-v4.json → 맥 bigrock_v3.py → br.data/sit(읽기만, 맞는 항목만).
     자료가 아직 없으면 위키 기술의 장면(scenes)으로 기본 목록을 만든다(분류는 낱말로 짐작 · 「기본 장면」 표시).
   - 학습 방법(play.mode): judge 비교·판단(맥 안 부름 · 고른 뒤 해설) · write 힌트 없이 직접 한 마디 · rep 한마디 반복 3회 세트 · play 연속 상황극 · 복습은 약한 상황을 write 로.
   - 채널(play.chan): chat 카톡 — 말풍선 · 보낼 답, 표정 · 몸짓 입력 · 채점 없음 / phone 전화 — 보이는 단서 없음 / face 대면.
   상황 · 방법 · 자료의 방법과 기준은 장면 열기 · 채점 · 결산 요청에 그대로 들어간다(v4Lines). */
let SITD = null;
const CATS4 = [["카톡", "💬"], ["대면 대화", "🗣"], ["첫 만남", "👋"], ["모임", "👥"], ["데이트", "☕"], ["전화", "📞"], ["갈등·거절", "⚡"], ["직장·일상", "🏢"]];
const CAT_RE = [["카톡", /카톡|메시지|문자|DM|답장|읽씹/], ["전화", /전화|통화/], ["갈등·거절", /거절|다툼|갈등|서운|사과|싫은 소리|화가|화난/], ["데이트", /데이트|소개팅|둘이 저녁|영화 보/],
  ["모임", /모임|회식|파티|동호회|스터디|친구들|여럿/], ["첫 만남", /처음|첫 만남|낯선|옆자리|처음 본/], ["직장·일상", /회사|직장|동료|팀장|상사|출근|가게|이웃|점원/]];
const chanOf = c => c === "카톡" ? "chat" : c === "전화" ? "phone" : "face";
const catIcon = c => (CATS4.find(x => x[0] === c) || [, "•"])[1];
const guessCat = t => { const s = String(t || ""); for (const [c, re] of CAT_RE) if (re.test(s)) return c; return "대면 대화"; };
const MODE4 = {
  judge: ["비교·판단", "두 답 중 더 맞는 말을 고르고 이유를 쓴 뒤 해설을 봐요", "2분"],
  write: ["힌트 없이 직접", "고를 말 · 해석 없이 내 말로 한 마디 → 행동별 채점 → 다시", "3분"],
  rep: ["한마디 반복 세트", "같은 첫 말에 3번 — 매번 피드백 받고 바꿔 말해요", "3회 · 6분"],
  play: ["연속 상황극", "고를 말과 함께 3턴 이어 가요", "3턴 · 6분"] };
const MODE_RULE = { write: "힌트 · 고를 말 없이 동욱이 직접 쓴 한 마디만 채점한다. 한 턴으로 끝난다(end true). options · body 는 빈 배열.",
  rep: "같은 첫 말에 한 마디씩 3번 반복하는 세트다. 한 턴만 채점하고 바꿀 한 가지를 준다(end true). options · body 는 빈 배열.",
  play: "같은 상황에서 이어지는 상황극(여러 턴).", judge: "두 답 비교 — 앱이 해설한다." };
const CHAT_RULE = "- 카카오톡 대화다: 상대의 표정 · 눈빛 · 몸짓 · 행동을 쓰지 않는다(action 은 빈 칸, cues · body 는 빈 배열). 메시지 말투로 짧게. 동욱 행동은 채점하지 않는다 — 보낸 메시지 글만 본다.";
const PHONE_RULE = "- 전화 통화다: 보이는 것(표정 · 몸짓 · 눈빛)은 없다. action 은 목소리 · 쉼만 아주 짧게, cues · body 는 빈 배열. 채점은 말만.";

/* ── 상황 목록 — 볼트 자료(맞는 것만) + 자료가 없을 때 위키 장면 ── */
let SITC = { k: null, v: [] };
function sitAll(){
  if (SITC.k === V3D && SITC.s === SITD) return SITC.v;
  const cur = (SITD && Array.isArray(SITD.items) ? SITD.items : []).filter(x => x && x.id && CATS4.some(c => c[0] === x.category) && (x.skills || []).some(wikiOf));
  const der = [];
  wikis().forEach(w => (w.scenes || []).forEach((s, i) => { if (!s || !s.situ) return;
    der.push({ id: "w~" + w.id + "~" + i, category: guessCat(s.situ + " " + w.name), title: s.situ.length > 36 ? s.situ.slice(0, 34) + "…" : s.situ, skills: [w.id], level: w.level || 2,
      context: s.situ, before: [], opening: "", goal: w.one ? w.name + " — " + w.one : w.name, method: (w.steps || []).join(" → "), good: "", bad: "", why: "", next: "", criteria: [],
      sources: (w.src || []).map(x => ({ t: x.t, url: x.url || "", path: x.path || "", note: x.note || "", kind: x.kind || "" })), der: true }); }));
  SITC = { k: V3D, s: SITD, v: cur.concat(der) };
  return SITC.v;
}
const sitOf = id => sitAll().find(x => x.id === id);
const sitArea = x => (wikiOf((x.skills || [])[0]) || {}).area || "";
const srcName = s => String((s && (s.t || s.name)) || "").split(/\s·\s|·|:|—/)[0].trim().slice(0, 12);
const sitSrcs = x => [...new Set((x.sources || []).map(srcName).filter(Boolean))];
const sitHay = x => [x.title, x.context, x.opening, x.goal, x.category, ...(x.skills || []).map(k => (wikiOf(k) || {}).name || ""), ...sitSrcs(x)].join(" ").toLowerCase();
function sitStats(id){
  const L = playList().filter(p => p.sit === id), D = L.filter(p => p.state === "done"), last = D[0], s = last ? playScore(last) : null;
  return { n: D.length, live: L.find(p => p.state !== "done"), last, pct: s && s.max ? Math.round(s.total / s.max * 100) : null, sc: s };
}
function weakSits(){
  const M = {}; playList().filter(p => p.sit && p.state === "done").forEach(p => { if (!M[p.sit]) { const s = playScore(p); M[p.sit] = s.max ? s.total / s.max : null; } });
  const out = Object.keys(M).filter(k => M[k] != null && M[k] < 0.6 && sitOf(k)).map(k => ({ x: sitOf(k), why: `지난번 ${Math.round(M[k] * 100)}%`, r: M[k] }));
  const W = weakLabels(3).filter(w => w.wid);
  sitAll().filter(x => !(x.id in M) && x.opening).forEach(x => { const w = W.find(y => (x.skills || []).includes(y.wid)); if (w && out.length < 6) out.push({ x, why: `약한 행동 「${w.label.split(" — ")[0]}」 ${w.pts}/${w.max}`, r: 0.7 }); });
  return out.sort((a, b) => a.r - b.r).slice(0, 5);
}

/* ── 맥락 칸 — 관계 · 무슨 일 · 앞 대화 / 목표 (지금 상대 말은 장면 카드) ── */
const bub = (b, name) => `<p class="bub${b.who === "나" ? " me" : ""}"><small>${b.who === "나" ? (b.mine ? "내가 한 답" : "나") : esc(name)}</small>${esc(b.text)}</p>`;
function ctxLog(p, ti){
  const sc = p.scene || {}, name = playPartner(p).name || "상대", L = (sc.before || []).filter(b => b && b.text).map(b => ({ who: b.who === "나" ? "나" : "상대", text: b.text }));
  (p.turns || []).slice(0, ti).forEach(tu => { if (tu.them && tu.them.say) L.push({ who: "상대", text: tu.them.say }); const tr = pickTry(tu); if (tr && tr.say) L.push({ who: "나", text: tr.say, mine: true }); });
  return { L, name };
}
function ctxTop(p, ti, noLog){
  const sc = p.scene || {}, pa = playPartner(p), ch = chapterOf(p), what = sc.situation || (ch && ch.situation) || "", rel = sc.rel || pa.about || "";
  const { L, name } = ctxLog(p, ti), shown = L.slice(-4);
  const log = L.length && !noLog ? `<div class="ctx-r"><span class="ctx-k">앞 대화</span><div class="ctx-log">${L.length > shown.length ? `<details class="more"><summary>대화 전체 ${L.length}줄 펼쳐보기</summary>${L.map(b => bub(b, name)).join("")}</details>` : ""}${shown.map(b => bub(b, name)).join("")}</div></div>` : "";
  if (!what && !rel && !log) return `<section class="ctx thin" aria-label="장면 맥락"><p class="small">이 장면엔 맥락 설명이 없어요 — 코치가 만든 예전 장면이에요. <button type="button" class="btn sm" data-v4remake="${esc(p.id)}">맥락 있게 새로 만들기</button></p></section>`;
  return `<section class="ctx" aria-label="장면 맥락">${pa.name || rel ? `<div class="ctx-r"><span class="ctx-k">관계</span><p><b>${esc(pa.name || "상대")}</b>${rel ? " · " + esc(rel) : ""}</p></div>` : ""}
    ${what ? `<div class="ctx-r"><span class="ctx-k">무슨 일</span><p>${esc(what)}</p>${sc.ask && sc.ask !== what ? `<p class="tiny muted">내가 고른 장면: ${esc(sc.ask)}</p>` : ""}</div>` : ""}${log}</section>`;
}
function ctxGoal(p){
  if (examLock(p)) return "";
  const sc = p.scene || {}, w = wikiOf((p.focus || [])[0]), g = sc.goal || (w ? w.name + (w.one ? " — " + w.one : "") : "");
  return g ? `<p class="ctx-goal"><span class="ctx-k">목표</span>${esc(g)}${p.mode && MODE4[p.mode] ? ` <span class="pill dash">${esc(MODE4[p.mode][0])}${p.mode === "rep" ? " " + (p.rep || 1) + "/3" : ""}</span>` : ""}</p>` : "";
}
/* 카톡 — 앞 대화와 지금 온 메시지를 말풍선으로. 표정 · 몸짓 없음 */
function chatThread(p, ti){
  const { L, name } = ctxLog(p, ti), t = (p.turns[ti] || {}).them || {};
  return `<section class="kakao" aria-label="카톡 대화"><div class="k-top"><b>${esc(name)}</b><span class="tiny">카톡</span></div>${L.map(b => bub(b, name)).join("")}${t.say ? `<p class="bub now"><small>지금 온 메시지</small>${esc(t.say)}</p>` : ""}</section>`;
}
/* 채널에 맞게 — 카톡은 표정 · 몸짓을, 전화는 보이는 단서를 뺀다(AI 가 넣어도) */
function chanStrip(p, them, body){
  if (!p || (p.chan !== "chat" && p.chan !== "phone")) return { them, body };
  const t = Object.assign({}, them, { cues: [] }); t.action = p.chan === "phone" && /목소리|쉼|한숨|웃음소리|침묵|말이 빨라|조용/.test(t.action || "") ? t.action : "";
  return { them: t, body: [] };
}
function v4Lines(p){
  const sc = p.scene || {}, L = [], name = playPartner(p).name || "상대";
  if (sc.rel) L.push("관계: " + sc.rel);
  if ((sc.before || []).length) L.push("[이 장면 바로 앞에 주고받은 말]", ...sc.before.map(b => (b.who === "나" ? "동욱: " : name + ": ") + b.text));
  if (sc.goal) L.push("연습 목표: " + sc.goal);
  if (p.ref && p.ref.method) L.push("이 상황에서 기술 쓰는 방법(자료 — 코칭 · change 는 이 순서에 맞춰): " + p.ref.method);
  if (p.ref && (p.ref.src || []).length) L.push("자료: " + p.ref.src.join(" / "));
  if (p.chan === "chat") L.push(CHAT_RULE); else if (p.chan === "phone") L.push(PHONE_RULE);
  if (p.mode && MODE4[p.mode]) L.push(`학습 방법: ${MODE4[p.mode][0]}${p.mode === "rep" ? ` ${p.rep || 1}/3번째` : ""} — ${MODE_RULE[p.mode]}`);
  if (p.mode === "rep" && p.setId) { const prev = playList().filter(q => q.setId === p.setId && q.id !== p.id && q.state === "done").map(q => ((pickTry(q.turns[0] || {}) || {}).sc || {}).change).filter(Boolean); if (prev.length) L.push("앞 반복에서 받은 바꿀 것: " + prev.join(" / ")); }
  return L;
}

/* ── 상황 시작 ── */
function sitRubric(x, chan){
  const w = wikiOf(x.skills[0]), R = (x.criteria || []).slice(0, 3).map((c, i) => ({ k: "r" + (i + 1), label: c, wid: w.id, area: w.area, na: "" }));
  rubricFor(x.skills.filter(wikiOf).slice(0, 2), false).forEach(r => { if (R.length < 4 && r.area !== bodyArea() && !R.some(y => y.label === r.label)) R.push(Object.assign({}, r, { k: "r" + (R.length + 1) })); });
  return R;
}
const shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
function startSit(v, id, mode, o){
  o = o || {};
  const x = sitOf(id); if (!x) { toast("이 상황을 못 찾았어요 — 자료가 바뀌었을 수 있어요"); return null; }
  if (mode === "judge" && !(x.good && x.bad)) { toast("이 상황엔 비교할 두 답이 아직 없어요 — 「힌트 없이 직접」으로 해 봐요"); return null; }
  const st = sitStats(id); if (st.live && st.live.mode === mode && !o.setId) { location.hash = "#" + v + "/p/" + st.live.id; return st.live; }
  const chan = chanOf(x.category), focus = x.skills.filter(wikiOf).slice(0, 2), w = wikiOf(focus[0]);
  const scene = { title: x.title, place: x.category, situation: x.context, before: (x.before || []).slice(), goal: x.goal || "", opening: x.opening || "", fixed: true, sit: true, partner: { name: "", about: "" } };
  const rubric = mode === "judge" ? [{ k: "r1", label: "상황 판단 — 더 맞는 말 고르기", wid: w.id, area: w.area, na: "" }] : sitRubric(x, chan);
  const ref = { good: x.good || "", bad: x.bad || "", why: x.why || "", method: x.method || "", next: x.next || "", src: (x.sources || []).map(s => s.t || s.name).filter(Boolean).slice(0, 4) };
  const local = mode !== "play" && x.opening ? { them: { who: "", say: x.opening, action: "", cues: [] }, options: mode === "judge" ? shuffle([x.good, x.bad]) : [], bodyOpts: [], tries: [] } : null;
  return newPlay({ v, area: w.area, focus, body: false, turnsMax: mode === "play" ? 3 : 1, level: mode === "play" ? "learn" : "check", scene, rubric, sit: x.id, mode, chan, ref,
    setId: mode === "rep" ? (o.setId || uid()) : "", rep: mode === "rep" ? (o.rep || 1) : 0, review: !!o.review, local });
}
/* 한 턴짜리(직접 · 반복 · 판단)는 맥에 결산을 따로 묻지 않고 앱이 닫는다 */
function finishLocal(p){
  const tu = p.turns[p.turns.length - 1]; if (tu && tu.tries.length) tu.pick = tu.pick != null ? tu.pick : tu.tries.length - 1;
  const tr = pickTry(tu) || {};
  p.sum = Object.assign(playScore(p), { summary: "", coach: "", next: (tr.sc || {}).change || (p.ref || {}).next || "", used: (tr.sc || {}).used || "" });
  p.state = "done"; p.doneAt = nowIso(); v3Save("play", p); playDone(p);
}
function judgeSubmit(p){
  const tu = p.turns[0], pick = lsGet("br.v4pick." + p.id, ""), why = ((document.getElementById("v4-why") || {}).value || "").trim();
  if (!pick) { toast("더 맞는 말을 하나 골라 주세요"); return; }
  const ok = pick === (p.ref || {}).good;
  tu.tries.push({ say: pick, why, at: nowIso(), sc: { items: [{ k: "r1", pts: ok ? 2 : 0, why: ok ? "더 맞는 말을 골랐어요" : "아쉬운 말을 골랐어요", ev: pick }], headline: ok ? "맞게 골랐어요" : "다른 쪽이 더 맞아요", change: (p.ref || {}).why || "" } });
  try { localStorage.removeItem("br.v4pick." + p.id); } catch (e) {}
  finishLocal(p); render();
}

/* ── 화면 — 라이브러리 · 상황 ── */
const lf = () => Object.assign({ area: "", lv: "", src: "", q: "" }, lsGet("br.v4lib", {}) || {});
function libTeaser(v){
  const A = sitAll(); if (!A.length) return "";
  const W = weakSits();
  return `<section class="stack tight libt"><h2 class="sec-t">상황별 연습 <a href="#${v}/lib">전체 ${A.length} ›</a></h2>
    <div class="libcats">${CATS4.map(([c, ic]) => { const n = A.filter(x => x.category === c).length; return `<a class="lcat${n ? "" : " off"}" href="#${v}/lib/${encodeURIComponent(c)}"${n ? "" : ' aria-disabled="true"'}><span aria-hidden="true">${ic}</span><b>${esc(c)}</b><span class="num tiny">${n}</span></a>`; }).join("")}</div>
    ${W.length ? `<button type="button" class="pickcard" data-v4rev><span class="n" aria-hidden="true">↺</span><span class="tx"><b>약한 것 복습 · ${W.length}개</b><span>${esc(W[0].x.title)} — ${esc(W[0].why)}</span></span><span class="go" aria-hidden="true">›</span></button>` : ""}</section>`;
}
function libView(v, r){
  const F = lf(), cat = r.cat && CATS4.some(c => c[0] === r.cat) ? r.cat : "", q = F.q.trim().toLowerCase(), A = sitAll();
  const pass = (x, skip) => (skip === "cat" || !cat || x.category === cat) && (skip === "area" || !F.area || sitArea(x) === F.area) && (skip === "lv" || !F.lv || x.level === +F.lv) && (skip === "src" || !F.src || sitSrcs(x).includes(F.src)) && (!q || sitHay(x).includes(q));
  const L = A.filter(x => pass(x)).sort((a, b) => (b.der ? 0 : 1) - (a.der ? 0 : 1) || a.level - b.level);
  const cnt = (k, f) => A.filter(x => pass(x, k) && f(x)).length;
  const SRC = {}; A.forEach(x => sitSrcs(x).forEach(n => { SRC[n] = (SRC[n] || 0) + 1; })); const srcs = Object.keys(SRC).sort((a, b) => SRC[b] - SRC[a]).slice(0, 6);
  const chip = (k, val, name, n) => `<button type="button" class="chip${F[k] === val ? " on" : ""}" aria-pressed="${F[k] === val}" data-v4f="${k}" data-v4val="${esc(val)}">${esc(name)} <span class="num">${n}</span></button>`;
  const W = weakSits(), cur = A.filter(x => !x.der).length;
  return `<div class="stack"><div class="row"><h2 class="lead">상황별 연습</h2><span class="sp"></span><span class="tiny muted">${cur ? `자료 ${cur}` : "기본 장면"} · 전체 ${A.length}</span></div>
    <p class="sub">상황을 고르면 → 자료 속 기술(원리 · 예문 · 출처) → 연습 방법 → 바로 실습. 기록이 상황마다 쌓여요.</p>
    ${cur ? "" : `<p class="tiny muted">상황별 자료(카톡 앞 대화 · 첫 말 · 예문)는 준비 중이에요 — 지금은 기술마다 있는 기본 장면이에요. 자료가 오면 저절로 바뀌어요.</p>`}
    <div class="libcats big" role="group" aria-label="상황 분류"><a class="lcat${cat ? "" : " on"}" href="#${v}/lib"${cat ? "" : ' aria-current="true"'}><span aria-hidden="true">✦</span><b>전체</b><span class="num tiny">${cnt("cat", () => true)}</span></a>${CATS4.map(([c, ic]) => { const n = cnt("cat", x => x.category === c);
      return `<a class="lcat${cat === c ? " on" : ""}${n ? "" : " off"}" href="#${v}/lib/${encodeURIComponent(c)}"${cat === c ? ' aria-current="true"' : ""}><span aria-hidden="true">${ic}</span><b>${esc(c)}</b><span class="num tiny">${n}</span></a>`; }).join("")}</div>
    <input class="in" type="search" id="v4-q" placeholder="찾기 — 예: 답장, 거절, 콜백, 분석좌" value="${esc(F.q)}" aria-label="상황 찾기">
    <details class="more"${F.area || F.lv || F.src ? " open" : ""}><summary>거르기 — 영역 · 난도 · 자료${F.area || F.lv || F.src ? " (켜짐)" : ""}</summary><div class="stack tight">
      <div class="chips" role="group" aria-label="영역">${chip("area", "", "모든 영역", cnt("area", () => true))}${areas().map(a => chip("area", a.id, a.name, cnt("area", x => sitArea(x) === a.id))).join("")}</div>
      <div class="chips" role="group" aria-label="난도">${chip("lv", "", "모든 난도", cnt("lv", () => true))}${[1, 2, 3].map(n => chip("lv", String(n), "●".repeat(n) + "○".repeat(3 - n), cnt("lv", x => x.level === n))).join("")}</div>
      ${srcs.length ? `<div class="chips" role="group" aria-label="자료">${chip("src", "", "모든 자료", cnt("src", () => true))}${srcs.map(n => chip("src", n, n, cnt("src", x => sitSrcs(x).includes(n)))).join("")}</div>` : ""}</div></details>
    <p class="tiny muted">${L.length}개${!L.length ? ` — ${q ? "찾는 말을 바꾸거나 " : ""}${F.area || F.lv || F.src ? "거르기를 풀거나 " : ""}「전체」로 봐요 <button type="button" class="btn sm" data-v4reset>거르기 풀기</button>` : ""}</p>
    ${W.length && !cat && !q ? `<section class="card stack tight"><h3 class="sec-t">↺ 틀리거나 약한 것 복습 <span class="tiny muted">힌트 없이 다시</span></h3>${W.map(o => `<button type="button" class="pickcard" data-v4go="${esc(o.x.id)}" data-v4mode="write" data-v4review><span class="n" aria-hidden="true">${catIcon(o.x.category)}</span><span class="tx"><b>${esc(o.x.title)}</b><span>${esc(o.why)}</span></span><span class="go" aria-hidden="true">▶</span></button>`).join("")}</section>` : ""}
    <div class="sitlist">${L.slice(0, 80).map(x => sitCard(v, x)).join("")}</div>${L.length > 80 ? `<p class="tiny muted">80개까지 보여요 — 찾기로 좁혀요</p>` : ""}</div>`;
}
function sitCard(v, x){
  const s = sitStats(x.id), w = wikiOf(x.skills[0]);
  return `<a class="sitc ${tone(sitArea(x))}" href="#${v}/sit/${encodeURIComponent(x.id)}"><span class="sic" aria-hidden="true">${catIcon(x.category)}</span><span class="tx"><b>${esc(x.title)}</b>
    <span class="small">${esc(x.goal || x.context)}</span><span class="tiny muted">${esc(x.category)} · ${dots(x.level)} · ${esc(w ? w.name : "")}${x.der ? " · 기본 장면" : ""}${sitSrcs(x).length ? " · " + esc(sitSrcs(x).slice(0, 2).join(" · ")) : ""}</span>
    <span class="tiny ${s.n ? "" : "muted"}">${s.live ? "하는 중 · " : ""}${s.n ? `기록 ${s.n}번 · 최근 ${s.pct != null ? s.pct + "%" : "—"}` : "처음"}</span></span><span class="go" aria-hidden="true">›</span></a>`;
}
function sitView(v, id){
  const x = sitOf(id); if (!x) return `<div class="center card stack tight"><p class="lead">이 상황을 못 찾았어요</p><p class="sub">자료가 바뀌었을 수 있어요.</p><a class="btn" href="#${v}/lib">상황 목록</a></div>`;
  const chan = chanOf(x.category), S = sitStats(x.id), H = playList().filter(p => p.sit === x.id), F = x.skills.map(wikiOf).filter(Boolean);
  const pre = x.before && x.before.length ? `<div class="ctx-r"><span class="ctx-k">앞 대화</span><div class="ctx-log${chan === "chat" ? " kk" : ""}">${x.before.map(b => bub({ who: b.who === "나" ? "나" : "상대", text: b.text }, "상대")).join("")}</div></div>` : "";
  const mode = (k, why) => { const M = MODE4[k], off = !!why;
    return `<button type="button" class="pickcard modec${off ? " off" : ""}" ${off ? `data-v4off="${esc(why)}" aria-disabled="true"` : `data-v4go="${esc(x.id)}" data-v4mode="${k}"`}><span class="n" aria-hidden="true">${{ judge: "⚖", write: "✎", rep: "↻", play: "▶" }[k]}</span><span class="tx"><b>${esc(M[0])} <span class="tiny muted">${esc(M[2])}</span></b><span>${esc(off ? why : M[1])}</span></span><span class="go" aria-hidden="true">›</span></button>`; };
  const skills = F.map(w => { const B = bookFor(w.id);
    return `<div class="skill4"><b>${esc(w.name)}</b> <span class="tiny muted">${esc((areaOf(w.area) || {}).name || "")}</span><p class="small">${esc(w.one || "")}</p>${w.principle ? `<details class="more"><summary>원리</summary><p class="small">${esc(w.principle)}</p></details>` : ""}
      <div class="btns"><a class="btn sm" href="#${v}/wiki/${esc(w.id)}">▤ 위키</a>${B.length ? `<a class="btn sm" href="#${v}/book/${esc(B[0].u.id)}">📘 교과서 · ${esc(B[0].c.title)}</a>` : ""}<button type="button" class="btn sm" data-v3how="${esc(w.id)}">쓰는 법</button></div></div>`; }).join("");
  const ex = x.good || x.bad ? `<details class="more"><summary>예문과 해설 — 먼저 직접 해 보고 보면 더 늘어요</summary>${x.good ? `<p class="exg">✓ ${esc(x.good)}</p>` : ""}${x.bad ? `<p class="exb">✕ ${esc(x.bad)}</p>` : ""}${x.why ? `<p class="small">${esc(x.why)}</p>` : ""}${x.next ? `<p class="small"><b>상대 반응에 따라</b> · ${esc(x.next)}</p>` : ""}</details>` : "";
  return `<div class="two"><div class="stack">
    <section class="card stack tight"><div class="row"><span class="pill">${catIcon(x.category)} ${esc(x.category)}</span>${dots(x.level)}${x.der ? ` <span class="pill dash">기본 장면</span>` : ""}</div><h2 class="lead">${esc(x.title)}</h2>${x.goal ? `<p class="ctx-goal"><span class="ctx-k">목표</span>${esc(x.goal)}</p>` : ""}</section>
    <section class="ctx" aria-label="상황 맥락"><div class="ctx-r"><span class="ctx-k">무슨 일</span><p>${esc(x.context)}</p></div>${pre}
      <div class="ctx-r"><span class="ctx-k">${chan === "chat" ? "지금 온 메시지" : "상대가 지금 한 말"}</span>${x.opening ? `<p class="say4">“${esc(x.opening)}”</p>` : `<p class="small muted">코치가 이 상황에 맞는 첫 말을 만들어요</p>`}</div></section>
    <section class="stack tight"><h3 class="sec-t">연습 방법 고르기 <span class="tiny muted">방법마다 실제로 하는 일이 달라요</span></h3>
      ${mode("judge", x.good && x.bad ? "" : "이 상황엔 비교할 두 답이 아직 없어요")}${mode("write", "")}${mode("rep", "")}${mode("play", "")}
      <button type="button" class="pickcard modec" data-v3sheet="voice"><span class="n" aria-hidden="true">🎙</span><span class="tx"><b>음성으로 (ChatGPT)</b><span>이 상황 · 앞 대화 · 첫 말을 넣은 음성 훈련문 — 결산을 가져와 채점</span></span><span class="go" aria-hidden="true">›</span></button></section>
    <section class="card stack tight"><h3 class="sec-t">자료 속 기술</h3>${skills}${x.method ? `<div class="prev"><small>이 상황에서 쓰는 법</small>${esc(x.method)}</div>` : ""}${ex}
      ${(x.sources || []).length ? `<h4 class="sec-t">출처 — 눌러서 그 대목</h4>${srcV3(x.sources.map(s => ({ t: s.t || s.name, url: s.url, path: s.path, note: s.note, kind: s.kind })))}` : ""}</section>
    <section class="card stack tight"><h3 class="sec-t">내 기록 ${H.length}</h3>${H.length ? `<div class="list">${H.slice(0, 12).map(p => { const s = playScore(p);
      return `<a class="li" href="#${v}/p/${esc(p.id)}"><div class="tx"><b>${esc((MODE4[p.mode] || ["상황극"])[0])}${p.mode === "rep" ? " " + (p.rep || 1) + "/3" : ""}${p.review ? " · 복습" : ""}</b><span>${esc(md(p.startedAt))} · ${p.state === "done" ? "끝" : "하는 중"}</span></div><span class="mini num">${s.max ? s.total + "/" + s.max : "—"}</span></a>`; }).join("")}</div>` : `<p class="sub">위에서 방법을 골라 시작해요.</p>`}</section>
    </div><aside class="side stack">${(x.criteria || []).length ? `<section class="card stack tight"><h3 class="sec-t">채점하는 행동</h3><ul class="small">${x.criteria.map(c => `<li>${esc(c)}</li>`).join("")}</ul><p class="tiny muted">내가 한 말만 봐요${chan === "chat" ? " — 카톡은 표정 · 몸짓을 보지 않아요" : chan === "phone" ? " — 전화는 보이는 단서가 없어요" : ""}.</p></section>` : ""}${S.n ? `<p class="tiny muted">최근 ${S.pct != null ? S.pct + "%" : "—"} · ${S.n}번</p>` : ""}</aside></div>`;
}
/* 판단 — 두 답 고르기 → 해설(맥 안 부름) */
function judgeView(v, p){
  const tu = p.turns[0] || {}, done = p.state === "done", tr = pickTry(tu), R = p.ref || {}, pick = lsGet("br.v4pick." + p.id, "");
  const opts = (tu.options || []).map((o, i) => { const g = o === R.good, me = done ? tr && tr.say === o : pick === o;
    return done ? `<div class="opt4 ${g ? "good" : "bad"}${me ? " me" : ""}"><span class="ol">${g ? "✓" : "✕"}</span><span>“${esc(o)}”${me ? ` <span class="pill">내가 고름</span>` : ""}</span></div>`
      : `<button type="button" class="opt" role="radio" aria-checked="${me}" data-v4pick="${esc(o)}"><span class="ol">${"AB"[i]}</span><span>“${esc(o)}”</span></button>`; }).join("");
  const top = (p.chan === "chat" ? ctxTop(p, 0, true) + chatThread(p, 0) : ctxTop(p, 0) + `<section class="scene"><p class="say">“${esc((tu.them || {}).say || "")}”</p></section>`) + ctxGoal(p);
  if (!done) return top + `<section class="stack tight"><h2 class="sec-t" id="v4-jq">어느 쪽이 더 맞을까요?</h2><div class="opts" role="radiogroup" aria-labelledby="v4-jq">${opts}</div>
    <label class="lb" for="v4-why">왜 그렇게 생각해요? <span class="tiny muted">· 한 줄이면 돼요(선택)</span></label><input class="in" id="v4-why" placeholder="예: 상대 고민을 먼저 받아서">${foot(`<button type="button" class="btn pri big" data-v4judge>판단하기 · 해설 보기</button>`)}</section>`;
  return top + `<section class="card stack tight"><span class="pill ${tr && tr.say === R.good ? "ok" : "dash"}">${tr && tr.say === R.good ? "맞게 골랐어요" : "다른 쪽이 더 맞아요"}</span><div class="opts">${opts}</div>${tr && tr.why ? `<p class="small">내 이유 · ${esc(tr.why)}</p>` : ""}
    ${R.why ? `<div class="prev"><small>해설 — 차이와 이유</small>${esc(R.why)}</div>` : ""}${R.method ? `<p class="small"><b>쓰는 법</b> · ${esc(R.method)}</p>` : ""}${R.next ? `<p class="small"><b>상대 반응에 따라</b> · ${esc(R.next)}</p>` : ""}</section>
    <div class="btns"><button type="button" class="btn pri big" data-v4go="${esc(p.sit)}" data-v4mode="write">이제 힌트 없이 직접 써 보기</button><button type="button" class="btn" data-v4go="${esc(p.sit)}" data-v4mode="rep">반복 세트</button><a class="btn" href="#${v}/sit/${encodeURIComponent(p.sit)}">상황으로</a></div>`;
}
/* 직접 · 반복 — 채점 뒤 해설(자료의 예문 · 이유)과 다음 반복 */
function refBox(p){
  const R = p.ref || {}; if (!(R.good || R.why || R.next)) return "";
  return `<details class="more refbox"><summary>해설 — 이렇게도 말해요</summary>${R.good ? `<p class="exg">✓ ${esc(R.good)}</p>` : ""}${R.bad ? `<p class="exb">✕ ${esc(R.bad)}</p>` : ""}${R.why ? `<p class="small">${esc(R.why)}</p>` : ""}${R.next ? `<p class="small"><b>상대 반응에 따라</b> · ${esc(R.next)}</p>` : ""}</details>`;
}
function loneFoot(p){
  const r = p.rep || 1, nx = p.mode === "rep" && r < 3;
  return foot(`<div class="btns"><button type="button" class="btn big" data-v3retry>↺ 다시 써 보기</button><button type="button" class="btn pri big" data-v4fin="${nx ? "next" : "end"}">${nx ? `다음 반복 ${r + 1}/3 →` : p.mode === "rep" ? "세트 끝" : "끝내기"}</button></div>`);
}
function setSummary(p){
  if (p.mode !== "rep" || !p.setId) return "";
  const L = playList().filter(q => q.setId === p.setId).sort((a, b) => (a.rep || 0) - (b.rep || 0));
  return `<div class="prev"><small>반복 세트 ${L.filter(q => q.state === "done").length}/3</small>${L.map(q => { const s = playScore(q); return `${q.rep || 1}회 ${s.max ? s.total + "/" + s.max : "—"}`; }).join(" → ")}</div>`;
}

/* ── 누르기 · 입력 ── */
window.BR_V4_CLICK = function (e, t, r){
  const q = s => t.closest(s); let b;
  if ((b = q("[data-v4f]"))) { const F = lf(); F[b.dataset.v4f] = F[b.dataset.v4f] === b.dataset.v4val ? "" : b.dataset.v4val; lsPut("br.v4lib", F); render(); return true; }
  if (q("[data-v4reset]")) { lsPut("br.v4lib", {}); location.hash = "#" + r.v + "/lib"; render(); return true; }
  if ((b = q("[data-v4off]"))) { toast(b.dataset.v4off); return true; }
  if ((b = q("[data-v4go]"))) { startSit(r.v, b.dataset.v4go, b.dataset.v4mode || "write", { review: b.hasAttribute("data-v4review") }); return true; }
  if (q("[data-v4rev]")) { const W = weakSits()[0]; if (W) startSit(r.v, W.x.id, "write", { review: true }); else toast("복습할 게 아직 없어요 — 상황을 몇 번 하면 생겨요"); return true; }
  if (q(".lcat.off")) { e.preventDefault(); toast("이 분류엔 아직 상황이 없어요 — 자료가 오면 생겨요"); return true; }
  const p = r.pid && PLAYS[r.pid]; if (!p) return false;
  if ((b = q("[data-v4pick]"))) { lsPut("br.v4pick." + p.id, b.dataset.v4pick); document.querySelectorAll("[data-v4pick]").forEach(x => x.setAttribute("aria-checked", x === b)); return true; }
  if (q("[data-v4judge]")) { judgeSubmit(p); return true; }
  if ((b = q("[data-v4fin]"))) { if (p.state !== "scored") return true; const nx = b.dataset.v4fin === "next"; finishLocal(p);
    if (nx) startSit(r.v, p.sit, "rep", { setId: p.setId, rep: (p.rep || 1) + 1 }); else render(); return true; }
  if ((b = q("[data-v4remake]"))) { newPlay({ v: r.v, area: p.area, focus: p.focus, body: p.body, turnsMax: p.turnsMax, level: p.level, scene: p.scene && p.scene.situation ? { situation: p.scene.situation, fixed: true } : null }); return true; }
  return false;
};
document.addEventListener("input", e => { const t = e.target; if (t.id !== "v4-q") return;
  const F = lf(); F.q = t.value; lsPut("br.v4lib", F); clearTimeout(t._t);
  t._t = setTimeout(() => { const pos = t.selectionStart; render(); const n = document.getElementById("v4-q"); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (x) {} } }, 350); });
