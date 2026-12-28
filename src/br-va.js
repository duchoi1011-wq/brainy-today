/* 큰바위 훈련기 3판 · 시안 A 「장면 훈련」 — 네 영역 목차 → 방향 → 상황에 바로 답하기 · 행동별 채점 · 다시.
   썸 시뮬(#a/sum)은 B 이야기와 같은 br.story 를 밝은 화면으로 보인다.
   2026-12-18 디자인 개편(기능 · 주소 · 기록 그대로): 첫 화면 = 오늘 연습 하나 → 네 영역 · 교과서 바로 찾기 → 체득 · 모의고사 · ★ → 영역 목차 → 상황 → 이어 가기.
   아이콘은 아래 VA_ICON 한 벌(24 격자 · 선 1.8 · 둥근 끝)만 쓴다 — 영역 · 상황 분류는 글 속 그림으로, 탭 · 머리말 단추는 CSS 가림판(--i-*)으로. */
const PLANOPT = {}, PLANCHAT = {};
const VA_ICON = {
  heart: '<path d="M12 19.5s-7-4.3-7-9.6A3.9 3.9 0 0 1 12 7.6a3.9 3.9 0 0 1 7 2.3c0 5.3-7 9.6-7 9.6z"/>',
  people: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><path d="M15.5 5.6a3 3 0 0 1 0 5.8"/><path d="M17.2 14.4A5.5 5.5 0 0 1 20.5 19"/>',
  smile: '<circle cx="12" cy="12" r="8.5"/><path d="M8.6 14.2a4 4 0 0 0 6.8 0"/><path d="M9.2 9.6v.6M14.8 9.6v.6"/>',
  body: '<circle cx="12" cy="4.9" r="2.2"/><path d="M6 9.6h12M12 9.6v5M12 14.6l-3 5.9M12 14.6l3 5.9"/>',
  chat: '<path d="M5.5 5h13A1.5 1.5 0 0 1 20 6.5v8a1.5 1.5 0 0 1-1.5 1.5H11l-4 3.2V16H5.5A1.5 1.5 0 0 1 4 14.5v-8A1.5 1.5 0 0 1 5.5 5z"/>',
  talk: '<path d="M4 5.5h9.5v7H9l-3 2.6v-2.6H4z"/><path d="M16.5 9h3.5v7h-1.7v2.5l-3-2.5H11v-1.5"/>',
  hello: '<circle cx="10" cy="8" r="3.4"/><path d="M3.5 19.5a6.5 6.5 0 0 1 13 0"/><path d="M19 7.5v6M16 10.5h6"/>',
  group: '<circle cx="12" cy="7.6" r="2.7"/><circle cx="5.6" cy="10.2" r="2.1"/><circle cx="18.4" cy="10.2" r="2.1"/><path d="M7.2 19.5a4.8 4.8 0 0 1 9.6 0M2.6 18a3.4 3.4 0 0 1 3.9-3.3M21.4 18a3.4 3.4 0 0 0-3.9-3.3"/>',
  cup: '<path d="M5 9.5h11v4.5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 11h1.4a2.4 2.4 0 0 1 0 4.8H16"/><path d="M8.7 3.8c-.7 1 .7 1.8 0 3M12.2 3.8c-.7 1 .7 1.8 0 3"/>',
  phone: '<path d="M6.6 3.8h2.8l1.4 3.8-1.9 1.3a10 10 0 0 0 6.2 6.2l1.3-1.9 3.8 1.4v2.8a2 2 0 0 1-2.1 2A16 16 0 0 1 4.6 5.9a2 2 0 0 1 2-2.1z"/>',
  bolt: '<path d="M13 3.2 5.5 13.4h5.7L10.5 20.8l7.6-10.3h-5.8z"/>',
  toast: '<path d="M5.5 7.5h9v10.5a1.5 1.5 0 0 1-1.5 1.5H7a1.5 1.5 0 0 1-1.5-1.5z"/><path d="M14.5 10h2a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2h-2"/><path d="M5.5 7.5c0-1.6 1.2-2.8 2.8-2.8.9-.9 2.8-.9 3.6 0 1.5 0 2.6 1.2 2.6 2.8"/>',
  stranger: '<circle cx="9" cy="8" r="3.2"/><path d="M3 19.5a6 6 0 0 1 12 0"/><path d="M16.6 7.4a2.1 2.1 0 1 1 2.9 1.9c-.7.4-1.1.9-1.1 1.7M18.4 13.6h.01"/>',
  bridge: '<circle cx="6.5" cy="8.5" r="2.6"/><circle cx="17.5" cy="8.5" r="2.6"/><path d="M2.5 18.5a4 4 0 0 1 8 0M13.5 18.5a4 4 0 0 1 8 0M10 13h.01M12 13h.01M14 13h.01"/>',
  work: '<rect x="3.5" y="7.5" width="17" height="12" rx="2"/><path d="M9 7.5V5.6A1.6 1.6 0 0 1 10.6 4h2.8A1.6 1.6 0 0 1 15 5.6v1.9M3.5 12.5h17"/>',
  all: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6"/>',
  home: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.4"/><path d="M12 11.6v.8"/>',
  list: '<rect x="4" y="4.5" width="16" height="6" rx="1.8"/><rect x="4" y="13.5" width="16" height="6" rx="1.8"/>',
  flag: '<path d="M5.5 20.5V4M5.5 4.6h11.5l-2.2 3.7 2.2 3.7H5.5"/>',
  wiki: '<path d="M12 6.6C10 5.1 7 4.6 3.6 5.1v12.8c3.4-.5 6.4 0 8.4 1.5 2-1.5 5-2 8.4-1.5V5.1C17 4.6 14 5.1 12 6.6zM12 6.6v12.8"/>',
  log: '<path d="M4 19.5h16M7.5 16v-4M12 16V7.5M16.5 16v-6"/>',
  gym: '<path d="M6.5 7.5v9M17.5 7.5v9M3.8 10v4M20.2 10v4M6.5 12h11"/>',
  model: '<path d="M4 7h9M17.5 7H20M4 17h2.5M11 17h9"/><circle cx="15.2" cy="7" r="2.2"/><circle cx="8.8" cy="17" r="2.2"/>',
  mic: '<rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.6 11.6a6.4 6.4 0 0 0 12.8 0M12 18v2.5"/>',
  more: '<path d="M6 12h.01M12 12h.01M18 12h.01" stroke-width="3"/>',
  gauge: '<path d="M4.2 16a8 8 0 1 1 15.6 0"/><path d="M12 15.5l3.6-4.2"/><path d="M4 19.5h16"/>',
  test: '<rect x="5" y="4.5" width="14" height="16" rx="2"/><path d="M9.2 4.5V3.5h5.6v1M9 12.6l2.1 2.1 4-4.2"/>',
  star: '<path d="M12 3.9l2.5 5.1 5.6.8-4.1 3.9 1 5.6L12 16.6l-5 2.7 1-5.6-4.1-3.9 5.6-.8z"/>',
  book: '<path d="M5.5 5.5A1.5 1.5 0 0 1 7 4h11.5v13.5H7a1.5 1.5 0 0 0-1.5 1.5zM5.5 19A1.5 1.5 0 0 0 7 20.5h11.5v-3"/>',
  spark: '<path d="M12 3.5l1.9 5.4 5.6 1.9-5.6 1.9L12 18.1l-1.9-5.4-5.6-1.9 5.6-1.9z"/>'
};
const vaSvg = (k, cls) => `<svg class="ico${cls ? " " + cls : ""}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${VA_ICON[k] || VA_ICON.spark}</svg>`;
/* 영역 · 상황 분류 아이콘을 같은 묶음으로 — ICO(3판 화면) · CATS4(4판 상황, 뒤에서 정의돼 스크립트 끝에 바꿈)는 글자 대신 그림을 꺼낸다. 이름 · 순서 · 거르기는 그대로 */
Object.assign(ICO, { heart: vaSvg("heart"), people: vaSvg("people"), smile: vaSvg("smile"), laugh: vaSvg("smile"), body: vaSvg("body"), chat: vaSvg("chat"), eye: vaSvg("people") });
queueMicrotask(() => { try { const C = { "카톡": "chat", "대면 대화": "talk", "첫 만남": "hello", "모임": "group", "데이트": "cup", "전화": "phone", "갈등·거절": "bolt", "직장·일상": "work", "술자리": "toast", "낯선 사람": "stranger", "안 친한 사이": "bridge" };
  CATS4.forEach(c => { if (C[c[0]]) c[1] = vaSvg(C[c[0]]); }); } catch (e) {} });
/* 탭 · 머리말 단추 · 바로가기 칸이 쓰는 가림판 그림 — CSS 는 html.va-ic 일 때만 그림으로 바꾼다(스크립트가 안 돌면 원래 글자 그대로) */
(() => { const R = document.documentElement;
  Object.keys(VA_ICON).forEach(k => R.style.setProperty("--i-" + k, `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${VA_ICON[k]}</svg>`)}")`));
  R.classList.add("va-ic"); })();
/* 영역 바로 찾기 — 같은 화면의 목차를 펼치고 그 자리로(주소는 그대로 #a · 펼침은 7판 위치 기억에 그대로 남음) */
document.addEventListener("click", e => {
  const b = e.target && e.target.closest && e.target.closest("[data-vajump]"); if (!b) return;
  const d = document.querySelector(`details[data-keep="home:${CSS.escape(b.dataset.vajump)}"]`); if (!d) return;
  e.preventDefault(); d.open = true;
  const box = d.closest("section") || d, still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  box.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
  const s = d.querySelector("summary"); if (s) s.focus({ preventScroll: true });
});

/* 8판 훈련 한 화면 (2026-12-24 동욱 「합쳐보자」) — 맨 위 능력별(#a) · 상황별(#a/lib[/분류]) 전환 → 공통 칸(체득 점수 · 썸 시뮬 · 교과서 · 위키) → 그 방식의 목록.
   예전 위키 · 썸 시뮬 · 상황 탭과 첫 화면 바로가기(모의고사 · 내 것 · 이번 주 실전 · 상황별 칸)는 아래 탭과 이 전환으로 옮겨 겹치지 않게 했다. 주소는 그대로. */
function trainBar(mode){
  const lc = lsGet("br.a8lib", ""), libH = "#a/lib" + (lc && CATS4.some(c => c[0] === lc) ? "/" + encodeURIComponent(lc) : "");   /* 상황별로 돌아오면 고르던 분류 그대로 */
  const S = sitAll(), top = CATS4.map(c => [c[0], S.filter(x => x.category === c[0]).length]).filter(c => c[1]).sort((x, y) => y[1] - x[1]).slice(0, 3).map(c => c[0]);
  const cell = (on, h, name, sub) => `<a href="${esc(h)}"${on ? ' aria-current="page"' : ""}><b>${name}</b><span>${esc(sub)}</span></a>`;
  return `<nav class="mode8" aria-label="훈련 방식 — 능력별 · 상황별">${cell(mode === "skill", "#a", "능력별", areas().map(a => a.short || a.name).join(" · ") || "네 영역")}${cell(mode === "sit", libH, "상황별", top.length ? top.join(" · ") + " …" : "상황 고르기")}</nav>`;
}
function trainTools(){
  const T = m7All(), s = curStory(), st = storyT(), nDone = s ? s.chapters.filter(c => c.status === "done").length : 0, nx = s && s.chapters.find(c => c.status === "open"), U = units().length, W = wikis().filter(w => w.kind !== "apply").length;
  return `<div class="quick7 q8" role="group" aria-label="훈련 도구"><a class="q7" href="#a/score"><span class="tiny muted">체득 점수</span><b>${T.pct == null ? "미측정" : T.pct + "%"}</b><span class="tiny muted">${T.pct == null ? "혼자 답하면 생겨요" : `영역 ${T.k}/${T.N} · ${T.n}번`}</span></a>
    <a class="q7" href="#a/sum"><span class="tiny muted">썸 시뮬</span><b>${s ? `${nDone}/${s.chapters.length}장` : st ? "시작" : "준비 중"}</b><span class="tiny muted">${s ? (nx ? `다음 「${esc(nx.title)}」` : "다 했어요") : "이어지는 이야기"}</span></a>
    <a class="q7" href="#a/book"><span class="tiny muted">교과서</span><b>${U ? U + "단원" : "보기"}</b><span class="tiny muted">원리 · 개념</span></a>
    <a class="q7" href="#a/wiki"><span class="tiny muted">위키</span><b>${W ? W + "개" : "보기"}</b><span class="tiny muted">기술 사전</span></a></div>`;
}
/* 능력별 — 오늘 연습 하나(하던 것 → 이어서 · 없으면 추천 방향) · 영역 바로 찾기 · 네 영역 목차 · (음성 결산 기다림) */
function aHome(){
  const t = todayPick(), act = playList().find(p => p.state !== "done" && !p.story && !p.mock && daysSince(p.updatedAt || p.startedAt) < 3);
  const waitV = voiceList().find(x => !(x.imports || []).length && daysSince(x.createdAt) < 7), A = areas();
  const td = !act && t && t.w && dirOfWiki(t.w), openA = (t && t.a && t.a.id) || (A[0] || {}).id;
  const today = act ? (() => { const ar = areaOf(act.area); return `<section class="today7" aria-labelledby="va-today"><p class="today-k">이어서 하기 · ${esc(ago(act.updatedAt))}</p>
      <h2 class="today-t" id="va-today">${esc((act.scene || {}).title || "하던 장면")}</h2><p class="today-s">${ar ? `<span class="tdot ${tone(ar.id)}">${areaIcon(ar)}</span>${esc(ar.name)} · ` : ""}${act.turns.length}/${act.turnsMax}턴</p>
      <a class="btn pri big" href="#a/p/${esc(act.id)}">이어서 하기</a></section>`; })()
    : td ? `<section class="today7" aria-labelledby="va-today"><p class="today-k">오늘의 연습</p><h2 class="today-t" id="va-today">${esc(short7(t.w))}</h2>
      <p class="today-s"><span class="tdot ${tone(t.a.id)}">${areaIcon(t.a)}</span>${t.why.includes(t.a.name) ? "" : esc(t.a.name) + " · "}${esc(t.why)}</p>
      <a class="btn pri big" href="#a/dir/${esc(td.id)}">바로 연습하기</a></section>` : "";
  const jump = `<nav class="jump7 n4" aria-label="영역 바로 찾기">${A.map(a => `<button type="button" class="jp ${tone(a.id)}" data-vajump="${esc(a.id)}"><span class="jic">${areaIcon(a)}</span><span class="jn">${esc(a.short || a.name)}</span></button>`).join("")}</nav>`;
  const tiles = A.map(a => areaToc("a", a, WIDE.matches || a.id === openA)).join("");
  const voice = waitV ? `<a class="li" href="#a/voice/${esc(waitV.id)}"><span class="lic">${vaSvg("mic")}</span><div class="tx"><b>음성 결산 기다림 · ${esc(waitV.code)}</b><span>${esc(waitV.title)} · 결산 글을 가져오면 채점해요</span></div><span class="go" aria-hidden="true">›</span></a>` : "";
  return `<div class="stack train8">${trainBar("skill")}<div class="two home7"><div class="stack">${today}${st10Entry("a")}${trainTools()}${jump}
    <section class="stack tight"><h2 class="sec-t">네 영역</h2><div class="tiles toc7">${tiles}</div></section>
    ${voice ? `<section class="stack tight"><h2 class="sec-t">이어 가기</h2><div class="card list grp">${voice}</div></section>` : ""}
    </div><aside class="side stack">${aSide()}</aside></div></div>`;
}
function aSide(){
  if (!WIDE.matches) return "";
  const W = weakLabels(3);
  return `<section class="card stack tight"><h2 class="sec-t">요즘 약한 행동</h2>${W.length ? `<div class="list">${W.map(w => `<a class="li" href="#a/wiki/${esc(w.wid)}"><div class="tx"><b>${esc(w.label)}</b><span>${esc((areaOf(w.area) || {}).name || "")} · ${w.pts}/${w.max}</span></div><span class="go" aria-hidden="true">›</span></a>`).join("")}</div>` : `<p class="sub">한 장면을 하면 여기 보여요.</p>`}</section>${WT.slot("a-home", coachCfg())}`;
}
function aPlan(area){
  const a = areaOf(area); if (!a) return `<div class="center card"><p class="lead">이 영역을 못 찾았어요</p><a class="btn" href="#a">훈련</a></div>`;
  const o = PLANOPT[area] || (PLANOPT[area] = { body: area === bodyArea(), short: false, easy: false }), C = PLANCHAT[area] || { msgs: [] };
  const R = recommend(area), pick = (C.picks || []).map(wikiOf).filter(Boolean), list = (pick.length ? pick.map(w => ({ w })) : []).concat(R.filter(x => !pick.includes(x.w))).slice(0, 3);
  const st = areaStats(area), wk = weakLabels(6).filter(w => w.area === area)[0];
  const intro = `${st.n ? `지난 ${a.name} 기록 ${st.n}번${st.pct != null ? `(평균 ${st.pct}%)` : ""}을 보면` : `${a.name}은 아직 안 해 봤어요 —`} ${wk ? `「${wk.label}」이 ${wk.pts}/${wk.max}로 약했어요.` : "쉬운 것부터 해 봐요."} 이 셋 중 하나 어때요?`;
  return `<div class="two"><div class="stack center" style="margin:0"><span class="pill ${tone(area)}">${areaIcon(a)} ${esc(a.name)} · 코치와 상의</span><h2 class="lead">오늘은 어떤 장면으로 해 볼까요?</h2>
    <div class="bubble coach"><span class="av" aria-hidden="true">코</span><p>${esc(intro)}</p></div>
    ${C.msgs.map(m => `<div class="bubble ${m.who === "me" ? "me" : "coach"}">${m.who === "me" ? "" : `<span class="av" aria-hidden="true">코</span>`}<p>${esc(m.text)}</p></div>`).join("")}
    ${C.busy ? `<div class="plan"><div class="now"><span class="ic pulse">●</span>코치가 생각하는 중</div></div>` : ""}
    ${list[0] ? `<button type="button" class="pickcard" data-v3drill="${esc(list[0].w.id)}" data-v3plan="${esc(area)}"><span class="n" aria-hidden="true">▶</span><span class="tx"><b>바로 시작 · ${esc(list[0].w.name)} <span class="pill me">추천</span></b><span>코치가 장면을 만들어요</span><span class="tiny muted">${o.short ? "2턴 · 약 3분" : "3턴 · 약 6분"}${o.body ? " · 몸짓 채점" : ""}${list[0].s ? ` · 지난 ${list[0].s.pts}/${list[0].s.max}` : " · 처음"}</span></span><span class="go" aria-hidden="true">›</span></button>` : ""}
    <h3 class="sec-t">기술 바로 고르기 <span class="tiny muted">${dirsIn(area).length}가지 · 순서 없음</span></h3>
    <div class="chips" role="group" aria-label="${esc(a.name)} 기술 바로 고르기">${dirsIn(area).map(d => `<a class="chip" href="#a/dir/${esc(d.id)}" style="text-decoration:none">${esc(d.name.split(" — ")[0])}</a>`).join("")}</div>
    <h3 class="sec-t">훈련 방향 자세히 <span class="tiny muted">추천 순 · 누르면 연습 방법 고르기</span></h3>
    <div class="stack tight">${(() => { const top = list.map(x => (dirOfWiki(x.w) || {}).id).filter(Boolean), D = dirsIn(area); return D.slice().sort((a, b) => (top.indexOf(a.id) < 0 ? 99 : top.indexOf(a.id)) - (top.indexOf(b.id) < 0 ? 99 : top.indexOf(b.id))).map(d => dirCard("a", d, top[0] === d.id)).join(""); })()}</div>
    <div class="chips" role="group" aria-label="고치기"><button type="button" class="chip${o.easy ? " on" : ""}" aria-pressed="${o.easy}" data-v3popt="easy">더 쉬운 걸로</button><button type="button" class="chip${o.body ? " on" : ""}" aria-pressed="${o.body}" data-v3popt="body">몸짓도 같이</button><button type="button" class="chip${o.short ? " on" : ""}" aria-pressed="${o.short}" data-v3popt="short">3분만</button><a class="chip" href="#a" style="text-decoration:none">다른 영역</a></div>
    <div class="sendrow"><input class="in" id="v3-plan" placeholder="코치에게 말하기 — 예: 모임에서 처음 본 사람" aria-label="코치에게 말하기"><button type="button" class="btn pri" data-v3plansend="${esc(area)}" aria-label="보내기">→</button></div>
    </div><aside class="side">${WIDE.matches ? WT.slot("plan-" + area, coachCfg()) : ""}</aside></div>`;
}
/* 상의 — 말로 고치면 맥이 위키 안에서 골라 준다(목록 밖 이름은 버린다) */
function planSend(area){
  const inp = document.getElementById("v3-plan"), text = inp ? inp.value.trim() : ""; if (!text) { toast("한 줄 써 주세요"); return; }
  if (!sampleApi) { toast("맥 연결을 준비하는 중이에요"); return; }
  const C = PLANCHAT[area] || (PLANCHAT[area] = { msgs: [] }); if (C.busy) return;
  C.msgs.push({ who: "me", text }); C.busy = true; render();
  const W = wikiIn(area).concat(wikiIn(bodyArea()).filter(w => w.area !== area));
  const prompt = [`[큰바위 3판 — 훈련 상의 ${area}-${uid()}]`, ...rulesOf("plan"), "- 동욱과 오늘 할 장면을 정한다. 아래 목록 id 에서만 골라라. 답은 짧게(두 문장).", "", "[동욱 기록]", historyDigest(), "", "[고를 수 있는 기술]", ...W.map(w => `${w.id}: ${w.name} — ${w.one || ""}`), "", "[대화]", ...C.msgs.map(m => (m.who === "me" ? "동욱: " : "코치: ") + m.text), "",
    'JSON 하나만: {"reply":"코치 답","picks":["id","id","id"],"body":false,"short":false}'].join("\n");
  sampleApi.json(prompt, Object.assign({ model: "sonnet", onMeta: m => { if (m && m.used) rememberUsed(m); } }, pinOpts())).then(v => { v = parseJson(v);
    C.msgs.push({ who: "coach", text: str(v.reply) || "골라 봤어요." }); C.picks = arr(v.picks, 3).filter(k => W.some(w => w.id === k));
    const o = PLANOPT[area] || (PLANOPT[area] = {}); if (v.body === true) o.body = true; if (v.short === true) o.short = true; }, e => { C.msgs.push({ who: "coach", text: "답을 못 받았어요 — " + errMsg(e) }); })
    .finally(() => { C.busy = false; safeRender(); });
}
function startDrill(v, wid, area, withBody){
  const w = wikiOf(wid); if (!w) return;
  const o = PLANOPT[area || w.area] || {};
  const focus = [wid], rel = (w.related || []).filter(wikiOf)[0]; if (rel) focus.push(rel);
  newPlay({ v, area: w.area, focus, body: withBody || o.body || w.area === bodyArea(), turnsMax: o.short ? 2 : 3, level: o.easy ? "learn" : lsGet("br.v3cues", true) ? "learn" : "check" });
}
function aSum(){
  const s = curStory(), T = storyT();
  if (!s) return `<div class="center stack"><section class="card stack tight"><span class="pill me">썸 · 연애 종합 시뮬</span><h2 class="lead">${T ? esc(T.title || "이어지는 이야기") : "이야기 틀을 아직 못 받았어요"}</h2>
    <p class="sub">훈련에서 익힌 기술을 같은 사람과의 이야기 안에서 이어서 써요. 앞 장의 대화 · 선택이 다음 장에 그대로 이어지고, 장마다 행동 채점, 마지막 장은 종합시험이에요.</p>
    ${T ? `<ol class="small">${T.chapters.map(c => `<li>${esc(c.title)}${c.place ? ` <span class="tiny muted">· ${esc(c.place)}</span>` : ""}</li>`).join("")}</ol><button type="button" class="btn pri big" data-v3story>이야기 시작</button>` : ""}
    <p class="tiny muted">B 화면(이야기)과 같은 기록이에요.</p></section></div>`;
  const M = seasonAreas(s), pa = s.partner || {};
  return `<div class="center stack"><section class="card stack tight"><div class="row"><span class="av" aria-hidden="true">${esc((pa.name || "상")[0])}</span><div><b>썸 · 연애 종합 시뮬</b> <span class="tiny muted">${esc(s.title || "")}</span><br><span class="tiny muted">${esc(pa.name || "")} ${pa.about ? "— " + esc(pa.about) : ""}</span></div></div>
    <p class="sub">훈련에서 익힌 기술이 같은 사람과의 이야기 안에서 이어져요. 장면마다 행동 채점, 끝나면 종합.</p></section>
    <ol class="chapters">${s.chapters.map(c => `<li class="ch ${c.status}"><span class="cn" aria-hidden="true">${c.status === "done" ? "✓" : c.status === "lock" ? "🔒" : c.n}</span><div class="tx"><b>${c.n}장 ${esc(c.title)}${c.exam ? ` <span class="pill me">종합시험</span>` : ""}</b><span class="tiny muted">${esc(c.place || "")}${c.status === "done" ? ` · ${(t => sx(t.total, t.max))(chScore(c))}${c.via === "voice" ? " · 음성" : ""}` : ""}</span>
      <span class="chips">${(c.skills || []).filter(wikiOf).map(k => `<a class="chip sm ${tone(wikiOf(k).area)}" href="#a/wiki/${esc(k)}" style="text-decoration:none">${esc(wikiOf(k).name)}</a>`).join("")}</span></div>
      ${c.status === "open" ? `<button type="button" class="btn pri sm" data-v3ch="${c.n}" data-v3sid="${esc(s.id)}">${c.pid && PLAYS[c.pid] && PLAYS[c.pid].state !== "done" ? "이어서" : "시작"}</button>` : c.status === "done" && c.via === "voice" && c.vid ? `<a class="btn sm" href="#a/voice/${esc(c.vid)}">보기</a>` : c.status === "done" && c.pid ? `<a class="btn sm" href="#a/p/${esc(c.pid)}">보기</a>` : ""}</li>`).join("")}</ol>
    <section class="card stack tight"><h3 class="sec-t">종합 채점 · 행동만</h3>${areas().map(a => bar(a.name, M[a.id].pts, M[a.id].max, tone(a.id))).join("")}
      ${finalBox(s, "a")}<p class="tiny muted">상대의 호감이나 내 매력은 점수로 매기지 않아요. 내가 한 행동만 근거와 함께 채점해요.</p></section></div>`;
}
function finalBox(s, v){
  const allDone = s.chapters.every(c => c.status === "done"), pd = s.pend;
  if (s.final) return `<div class="prev"><small>시즌 종합 · ${esc(md(s.final.at))}</small><b>${esc(s.final.strong)}</b></div><p class="small">자주 놓친 행동 — ${esc(s.final.miss)}</p><p class="small"><b>다음</b> · ${esc(s.final.next)}</p><p class="mark">실전에 옮길 것 — ${esc(s.final.real)}</p><a class="btn sm" href="#${v}/real">주간 실전에서 정하기</a>`;
  if (pd && pd.err) return errV3(pd, "story", s.id, "종합 평가를 못 받았어요");
  if (pd) return waitV3(s, "시즌 전체를 종합 평가하는 중", V3RUN["story/" + s.id]);
  return allDone ? `<button type="button" class="btn pri" data-v3final="${esc(s.id)}">시즌 종합 평가 받기</button>` : `<p class="tiny muted">자주 놓친 행동 — ${weakLabels(1).map(w => `${esc(w.label)} (${w.pts}/${w.max})`).join("") || "아직 없음"}</p>`;
}
