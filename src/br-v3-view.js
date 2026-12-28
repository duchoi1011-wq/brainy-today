/* 큰바위 훈련기 3판 — A · B 가 같이 쓰는 화면 (br-v3.js 엔진 위). 화면 모양만 다르고(body.va 밝은 종이 · body.vb 어두운 극장) 기록 · 주소는 같은 틀:
   #<v>/p/<id> 상황극 · #<v>/wiki[/<id>] 위키 · #<v>/real 주간 실전 · #<v>/log 기록 · #<v>/voice[/<id>] 음성 훈련문 · 결산 가져오기.  v = a | b */
const ICO = { chat: "💬", eye: "👁", laugh: "😄", body: "🧍" };
const areaIcon = a => (a && ICO[a.icon]) || ["💬", "👁", "😄", "🧍"][areaIx(a && a.id)] || "•";
const tone = id => "t" + (areaIx(id) + 1);
const ex = "";
function dots(n){ n = Math.max(1, Math.min(3, n || 2)); return `<span class="lvl" aria-label="난이도 ${n}/3">${"●".repeat(n)}${"○".repeat(3 - n)}</span>`; }
const scoreTone = (p, m) => !m ? "" : p / m >= 0.75 ? "ok" : p / m >= 0.45 ? "mid" : "low";
function ring(t, m, big){ if (!m) return `<div class="ring na${big ? " big" : ""}" style="--p:0" role="img" aria-label="점수 없음 — 근거 있는 항목이 없어요"><span class="num">—</span></div>`;
  const pc = Math.round(t / m * 100); return `<div class="ring${big ? " big" : ""}" style="--p:${pc}" role="img" aria-label="${t} / ${m}점"><span class="num">${t}<small>/${m}</small></span></div>`; }
const sx = (t, m) => m ? `${t}/${m}` : "—";   /* 0/0 을 점수처럼 보이지 않게 */
/* 점수를 못 낸 까닭 — 채점표가 비었는지(예전 저장분) · 모든 항목이 관찰 불가인지. 0점과 다르다 */
function noScore(p, items){
  if (!(p.rubric || []).length) return `<p class="mark warn" role="note">이 장면엔 채점할 행동 기준이 없었어요 — 점수가 아니에요. 상황으로 돌아가 다시 시작하면 지금 기준으로 채점해요.</p>`;
  return (items || []).length && (items || []).every(i => i.pts == null) ? `<p class="mark" role="note">이번엔 근거가 있는 항목이 없어 모두 관찰 불가예요 — 0점이 아니에요. ${p.chan === "face" ? "한 행동 · 말을 그대로 적으면" : "한 말을 그대로 적으면"} 근거로 봐요.</p>` : ""; }

/* ── 머리말 · 탭 ── */
function v3Head(r){
  const H = document.getElementById("hd"), v = r.v, p = r.pid && PLAYS[r.pid];
  let left;
  const aTop = v === "a" && !p && (r.sub === "fav" || (r.sub === "mock" && !r.id7));   /* 8판 A — 아래 탭 화면(모의고사 · 내 것)은 ← 없이 */
  const aSub = v === "a" && !p && ((r.sub === "wiki" && !r.wid) || (r.sub === "book" && !r.uid) || r.sub === "sum");   /* 탭에서 빠진 위키 · 교과서 · 썸 시뮬은 훈련 안 화면 — ← 훈련 */
  if (!aTop && (aSub || p || r.wid || r.sub === "sit" || r.sub === "prep" || r.sub === "dir" || r.sub === "plan" || (r.sub === "book" && r.uid) || (r.sub === "voice" && r.id) || r.sub === "mock" || r.sub === "score" || r.sub === "fav" || r.sub === "act" || r.sub === "mind" || r.sub === "st10")) {
    const dd = r.sub === "dir" && dirOf(r.did), nb = !p && (r.sub === "st10" ? st10Nav(navBack7(v), r) : navBack7(v));   /* 7판 — 연습 화면은 6판대로 고른 기술로 · — 들어온 화면이 있으면 「← 그 화면」 = 뒤로(그 자리 · 쓰던 글 · 위치 그대로) */
    const back = nb ? nb : r.sub === "st10" ? (r.st && r.st !== "day" && r.st !== "log" ? ["#" + v + "/st10", "스몰토크"] : ["#" + v + "/mock", "시즌·모의"]) : aSub ? ["#a", "훈련"] : r.sub === "mind" ? (r.id7 ? ["#" + v + "/mind", "마음 읽기"] : ["#" + v, "훈련"]) : r.sub === "act" ? ["#" + v, "훈련"] : r.sub === "mock" ? (r.id7 ? ["#" + v + "/mock", "모의고사"] : ["#" + v, "훈련"]) : r.sub === "score" ? (r.id7 ? ["#" + v + "/score", "체득"] : ["#" + v, "훈련"]) : r.sub === "fav" ? ["#" + v, "훈련"] : p && p.sit && p.wsel ? ["#" + v + "/dir/" + encodeURIComponent(p.wsel), "기술"] : p && p.sit ? ["#" + v + "/sit/" + encodeURIComponent(p.sit), "상황"] : r.sub === "sit" ? (r.sw && dirOfWiki(wikiOf(r.sw)) ? ["#" + v + "/dir/" + encodeURIComponent(dirOfWiki(wikiOf(r.sw)).id), "기술"] : ["#" + v + "/lib", v === "a" ? "상황별" : "상황"]) : p ? (p.story ? (v === "a" ? ["#a/sum", "썸 시뮬"] : ["#b", "이야기"]) : (v === "a" ? ["#a", "훈련"] : ["#b/gym", "훈련장"])) : r.wid ? ["#" + v + "/wiki", "위키"] : r.sub === "voice" ? ["#" + v + "/voice", "음성"]
      : dd ? (v === "a" ? ["#a/plan/" + dd.area, (areaOf(dd.area) || {}).name || "영역"] : ["#b/gym", "훈련장"]) : r.sub === "plan" ? ["#a", "훈련"] : r.sub === "book" ? ["#" + v + "/book", "교과서"] : ["#b", "이야기"];
    left = `<a class="back" href="${esc(back[0])}"${nb ? " data-v7back" : ""} aria-label="${back[1]}로 돌아가기">← ${back[1]}</a><div class="brand"></div>`;
  } else left = `<div class="brand"><h1><span class="logo" aria-hidden="true">큰</span>큰바위 훈련기</h1></div>`;
  const pk = aiPick(), short = pk.key === "app" ? "앱 설정" : pk.name.replace(/ · .*\((\w+)\)/, " · $1").replace("Claude ", "");
  H.innerHTML = left + `<div class="vsw seg" role="group" aria-label="화면 고르기 (기록은 같아요)"><button type="button" data-v3var="a" aria-pressed="${v === "a"}" title="${VNAME.a}">A</button><button type="button" data-v3var="b" aria-pressed="${v === "b"}" title="${VNAME.b}">B</button></div>
    <button type="button" class="mdl" data-v3sheet="model" aria-label="대화 모델 고르기 — 지금 ${esc(pk.name)}"><span aria-hidden="true">⚙</span><span class="mdl-t">${esc(short)}</span></button>
    <button type="button" class="mic" data-v3sheet="voice" aria-label="음성 훈련문 만들기 (ChatGPT · Claude)"><span aria-hidden="true">🎙</span><span class="mic-t">음성</span></button>
    <a class="iconbtn" href="#settings" aria-label="설정 · 내보내기" title="설정 · 내보내기" style="text-decoration:none">⋯</a>`;
}
/* 8판 A 아래 탭 — 훈련(능력별 · 상황별 · 위키 · 교과서 · 썸 시뮬 · 연습 화면 모두) · 시즌·모의(시즌별 훈련 + 모의고사 한 화면 · 2026-12-28) · 실전 · 내 것 · 기록. B 는 그대로 */
const A8TABS = [["", "✦", "훈련"], ["mock", "✎", "시즌·모의"], ["real", "⚑", "실전"], ["fav", "★", "내 것"], ["log", "≡", "기록"]];
function a8Tab(r){
  const p = r.pid && PLAYS[r.pid];
  if (p) return p.mock ? "mock" : "";
  return r.sub === "mock" || r.sub === "st10" ? "mock" : r.sub === "real" ? "real" : r.sub === "fav" ? "fav" : r.sub === "log" || r.sub === "voice" ? "log" : "";
}
function v3Tabs(r){
  if (r.v === "a") {
    const cur = a8Tab(r), live = typeof mockList === "function" && mockList().some(m => m.qs.some(q => !q.pid && !q.skip));
    document.getElementById("tabbar").innerHTML = A8TABS.map(([k, ic, n]) => `<a href="#a${k ? "/" + k : ""}" data-t="${k || "train"}" class="${cur === k ? "on" : ""}"${cur === k ? ' aria-current="page"' : ""}><span aria-hidden="true">${ic}</span>${n}${k === "mock" && live ? `<i class="tnew" role="img" aria-label="풀던 것 있음"></i>` : ""}</a>`).join("");
    return;
  }
  const v = r.v, T = v === "a" ? [["", "✦", "훈련"], ["lib", "☰", "상황"], ["sum", "♡", "썸 시뮬"], ["real", "⚑", "실전"], ["wiki", "▤", "위키"], ["log", "≡", "기록"]]
    : [["", "♡", "이야기"], ["lib", "☰", "상황"], ["gym", "✦", "훈련장"], ["real", "⚑", "실전"], ["wiki", "▤", "위키"], ["log", "≡", "기록"]];
  const p = r.pid && PLAYS[r.pid];
  const cur = p && p.sit ? "lib" : r.sub === "sit" ? "lib" : p ? (p.story ? (v === "a" ? "sum" : "") : (v === "a" ? "" : "gym")) : r.sub === "plan" ? "" : r.sub === "prep" ? "" : r.sub === "voice" ? "log" : r.sub === "book" ? "wiki" : r.sub === "dir" ? (v === "a" ? "" : "gym") : r.sub === "mock" || r.sub === "score" || r.sub === "fav" || r.sub === "act" || r.sub === "mind" || r.sub === "st10" ? (v === "a" ? "" : "gym") : r.sub || "";
  document.getElementById("tabbar").innerHTML = T.map(([k, ic, n]) => `<a href="#${v}${k ? "/" + k : ""}" class="${cur === k ? "on" : ""}"${cur === k ? ' aria-current="page"' : ""}><span aria-hidden="true">${ic}</span>${n}</a>`).join("");
}
function noV3(v){
  return `<div class="center stack"><section class="card stack tight"><p class="lead">3판 훈련 내용을 아직 못 받았어요</p>
    <p class="sub">맥이 켜지면 볼트 3판 자료(영역 · 위키 · 이야기)가 몇 초 안에 와요. 그동안 지난 기록은 그대로 있어요.</p>
    <div class="btns"><a class="btn" href="#today">2판 화면 열기</a><a class="btn" href="#log">지난 기록</a></div></section></div>`;
}

/* ── 상황극 한 판 ── */
function playView(v, p){
  if (!p) return `<div class="center card stack tight"><p class="lead">이 상황극을 못 찾았어요</p><p class="sub">${LIVE.play ? "지워졌거나 주소가 바뀌었어요." : "기록을 불러오는 중이에요…"}</p><a class="btn" href="#${v}">처음으로</a></div>`;
  v4Fix(p);   /* 4판 예전 저장분 — 빈 채점표 · 카톡/전화에 안 보이는 항목 · 몸짓 칸 (화면에서만, 저장은 다음 동작 때) */
  const pd = p.pend, run = V3RUN["play/" + p.id];
  if (pd && pd.err) return wrapPlay(v, p, errV3(pd, "play", p.id, p.state === "opening" ? "장면을 못 열었어요" : p.state === "ending" ? "결산을 못 받았어요" : "채점을 못 받았어요"));
  if (p.state === "opening") return wrapPlay(v, p, waitV3(p, "장면을 만드는 중 — 상대 · 몸짓 단서 · 고를 말", run));
  if (p.state === "ending" && !pd && !run) return wrapPlay(v, p, v3Scene(v, p, p.turns.length - 1, true) + `<div class="card stack tight"><p class="small">장면이 끝났어요 — 결산을 받아요.</p><button type="button" class="btn pri" data-v3end>결산 받기</button></div>`);
  if (p.state === "ending") return wrapPlay(v, p, v3Scene(v, p, p.turns.length - 1, true) + waitV3(p, examLock(p) ? "시험이 끝났어요 — 코치가 장면 전체를 채점 · 결산하는 중" : "코치가 장면 전체를 결산하는 중", run));
  if (p.mode === "judge") return wrapPlay(v, p, judgeView(v, p));   /* 4판 비교·판단 — 맥 안 부름 */
  if (p.state === "done") return wrapPlay(v, p, doneV3(v, p));
  const ti = p.turns.length - 1, tu = p.turns[ti];
  if (p.state === "wait") return wrapPlay(v, p, v3Scene(v, p, ti, true) + `<div class="me-line"><small>내 대답</small><p class="quote">${esc((lastTry(tu) || {}).say || "")}</p>${(lastTry(tu) || {}).body ? `<p class="tiny muted">행동: ${esc(lastTry(tu).body)}</p>` : ""}</div>` + waitV3(p, examLock(p) ? `${esc(playPartner(p).name || "상대")}가 듣는 중` : `${esc(playPartner(p).name || "상대")}가 듣고 · 코치가 행동별로 채점하는 중`, run, true));
  if (p.state === "scored" && !examLock(p)) return wrapPlay(v, p, scoreV3(v, p, tu));
  if (p.state === "scored") return wrapPlay(v, p, v3Scene(v, p, ti, true) + `<div class="card stack tight"><p class="small">대답했어요 — 채점은 시험이 끝난 뒤 복기에서 봐요.</p><button type="button" class="btn pri" data-v3next="${tu.tries.length - 1}">다음</button></div>`);   /* 예전 판에서 채점 화면에 멈춘 시험 — 점수는 보이지 않고 이어 가기만 */
  return wrapPlay(v, p, v3Scene(v, p, ti) + answerBox(v, p, tu));
}
function wrapPlay(v, p, mid){
  const side = !WIDE.matches ? "" : examLock(p) ? `<aside class="side stack"><section class="card stack tight"><h2 class="sec-t">종합시험</h2><p class="small">고를 말 · 몸짓 추천 · 채점 · 다시 해 보기 · 코칭 없이 끝까지 해요. 채점표와 해설은 장면이 끝난 뒤 복기에서 열려요.</p></section></aside>`
    : `<aside class="side stack">${rubricBox(v, p)}${WT.slot("p-" + p.id, coachCfg())}</aside>`;
  return `<div class="two play"><div class="stack pmain">${p.sit ? d10Strip(v, p.sit, p.wsel || "", true) : ""}${mid}</div>${side}</div>`;
}
function rubricBox(v, p){
  return `<section class="card stack tight"><h2 class="sec-t">이 장면에서 보는 행동</h2><ul class="rub">${(p.rubric || []).map(r => `<li><span class="dot ${tone(r.area)}" aria-hidden="true"></span><span>${esc(r.label)}${r.wid && wikiOf(r.wid) ? `<br><a class="tiny" href="#${v}/wiki/${esc(r.wid)}">근거 · ${esc(wikiOf(r.wid).name)}</a>` : ""}</span></li>`).join("")}</ul>
    <p class="tiny muted">내가 한 말 · 행동만 0~2로 채점해요. 상대의 호감이나 내 매력은 점수로 매기지 않아요. 모델 · ${esc(aiPick().name)}</p></section>`;
}
function portrait(mood){   /* 만든 인물 그림(실제 사람 아님) — 표정만 바뀐다 */
  const mouth = mood === "smile" ? "M88 132 Q100 142 112 132" : mood === "tight" ? "M91 135 L109 134" : "M90 134 Q100 138 110 134";
  return `<svg class="por" viewBox="0 0 200 220" aria-hidden="true"><path d="M40 220 Q40 160 100 156 Q160 160 160 220Z" fill="var(--por-cloth)"/><rect x="88" y="138" width="24" height="22" rx="6" fill="var(--por-skin)"/>
    <path d="M52 112 Q48 40 100 36 Q152 40 148 112 Q150 160 132 170 L68 170 Q50 160 52 112Z" fill="var(--por-hair)"/><ellipse cx="100" cy="104" rx="38" ry="44" fill="var(--por-skin)"/>
    <path d="M62 92 Q70 52 100 50 Q132 52 138 92 Q120 70 96 66 Q74 72 62 92Z" fill="var(--por-hair)"/><circle cx="85" cy="104" r="3.4" fill="#2a211b"/><circle cx="115" cy="104" r="3.4" fill="#2a211b"/>
    <path d="${mouth}" stroke="#9b3b33" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`;
}
function v3Scene(v, p, ti, ro){
  const tu = p.turns[ti] || {}, t = tu.them || {}, sc = p.scene || {}, pa = playPartner(p), ch = chapterOf(p);
  const lock = examLock(p) || isLone(p), showRead = !lock && lsGet("br.v3cues", p.level !== "check");   /* 종합시험 중엔 해석을 숨긴다 — 복기에서 */
  const cues = (t.cues || []).length ? `<div class="cues"><div class="row"><span class="tiny">몸짓 단서 ${t.cues.length}</span><span class="sp"></span>${ro || lock ? "" : `<button type="button" class="btn sm ghost onDark" data-v3cues aria-pressed="${showRead}">${showRead ? "뜻 숨기기 (확인 모드)" : "뜻 보기 (배우기 모드)"}</button>`}</div>
    ${t.cues.map(c => `<div class="cue"><b>${esc(c.cue)}</b>${showRead && c.reads.length ? `<span class="reads">${c.reads.map(esc).join(" · ")}</span>` : ""}${showRead && c.hint ? `<span class="hint">→ ${esc(c.hint)}</span>` : ""}</div>`).join("")}
    ${showRead ? `<p class="tiny dim">해석은 여러 가지예요 — 하나로 단정하지 말고 내 행동과 말로 맞춰 봐요.</p>` : ""}</div>` : "";
  const steps = `<span class="pdots" aria-label="${ti + 1} / ${p.turnsMax}턴">${Array.from({ length: p.turnsMax }, (_, i) => `<i class="${i < ti ? "d" : i === ti ? "n" : ""}"></i>`).join("")}</span>`;
  const place = ch ? `${ch.n}장 ${esc(ch.title)}${ch.exam ? " · 종합시험" : ""} · ${esc(sc.place || ch.place || "")}` : `${esc(sc.title || "")} · ${esc(sc.place || "")}`;
  /* 4판 — 맥락(관계 · 무슨 일 · 앞 대화)을 장면 위에, 목표를 아래에. 몸짓은 단서 목록이 있으면 한 번만(행동 줄과 겹치지 않게) */
  if (p.chan === "chat") return `<div class="row"><span class="tiny muted">${place}</span><span class="sp"></span>${steps}</div>${ctxTop(p, ti, true)}${chatThread(p, ti)}${ctxGoal(p)}`;
  const act = t.action && !(t.cues || []).length ? `<p class="act">(${esc(t.action)})</p>` : "", nm = esc(t.who || pa.name || "상대");
  if (v === "b") return `${ctxTop(p, ti)}<section class="stage" aria-label="지금 상대 말"><div class="stage-top"><span class="tiny">${place}</span>${steps}</div>
      <div class="stage-por">${portrait(ti === 0 && p.story && (ch || {}).tag === "갈등" ? "tight" : (t.action || "").match(/웃|미소/) ? "smile" : "")}</div>
      <div class="stage-say"><small>지금 ${nm}의 말${p.chan === "phone" ? " · 📞 전화" : ""}</small>${act}<p class="say">“${esc(t.say || "")}”</p></div></section>${cues ? `<div class="stage-cues">${cues}</div>` : ""}${ctxGoal(p)}`;
  return `${ctxTop(p, ti)}<section class="scene" aria-label="지금 상대 말"><div class="row"><span class="tiny dim">${place}</span><span class="sp"></span>${steps}</div>
    <div class="who"><span class="av" aria-hidden="true">${esc((t.who || pa.name || "상")[0])}</span><div><b>${nm}</b> <span class="pill dash onDark">만든 인물</span><br><span class="tiny dim">지금 ${nm}의 말${p.chan === "phone" ? " · 📞 전화" : ""}</span></div></div>
    ${act}<p class="say">“${esc(t.say || "")}”</p>${cues}</section>${ctxGoal(p)}`;
}
/* 4단계 칸 — ① ② 는 내 말 위, ④ 는 행동 아래(step4Bot). 쓰던 글은 이 기기 br.v4s.<연습>.<칸> (data-draft) */
const STEP4 = { obs: ["① 보이는 것만", "해석 없이 — 예: 대답이 짧아졌고 휴대폰을 두 번 봤다"], reads: ["② 여러 해석", "두 개 이상 — 예: 피곤 · 다음 약속 · 이 화제가 불편"], check: ["④ 반응 보고 다음", "반응마다 — 예: 웃으며 이어 가면 계속 / 짧게 답하면 마무리 제안"] };
const step4F = (p, k) => `<label class="lb" for="v4-${k}">${STEP4[k][0]}</label><textarea class="in" id="v4-${k}" data-draft="br.v4s.${esc(p.id)}.${k}" style="min-height:56px" placeholder="${esc(STEP4[k][1])}"></textarea>`;
function step4Top(v, p){ const B = typeof bookFor === "function" ? bookFor("bl-cue-read") : [];
  return `<section class="card stack tight step4" aria-label="4단계 앞 두 칸"><p class="tiny muted">교과서 바디랭귀지 6장 순서 — 보이는 것 → 여러 해석 → 어느 쪽이어도 괜찮은 작은 행동 → 반응 보고 다음.${B.length ? ` <a href="#${v}/book/${esc(B[0].u.id)}/${esc(B[0].c.id)}">교과서 그 장 ›</a>` : ""}</p>${step4F(p, "obs")}${step4F(p, "reads")}<p class="lb">③ 작은 행동 — 아래 「내 말」 · 「행동」 칸</p></section>`; }
const step4Bot = p => (p.mode === "step4" ? `<section class="card stack tight step4" aria-label="4단계 마지막 칸">${step4F(p, "check")}</section>` : "");
function answerBox(v, p, tu){
  const dk = "br.draft.v3." + p.id, cur = lsGet(dk, ""), bsel = lsGet("br.v3body." + p.id, ""), n = tu.tries.length;
  const chat = p.chan === "chat", phone = p.chan === "phone", noHint = isLone(p), seen = chat || phone;
  const chips = (tu.bodyOpts || []).length && !noHint && !examLock(p);   /* 고를 행동은 힌트 — 직접 · 반복 · 시험엔 없음. 적는 칸은 대면이면 늘 있다(내가 한 동작 그대로) */
  return `${n ? `<p class="mark">다시 해 보기 ${n + 1}번째 — 바꿀 한 가지: ${esc(((lastTry(tu) || {}).sc || {}).change || "")}</p>` : ""}
    ${noHint ? v5Box(p) : howChips(p)}${examLock(p) ? "" : peekBox(v, { p, wid: techOf(p).id })}${p.mode === "step4" ? step4Top(v, p) : ""}<section class="stack tight" aria-labelledby="v3-q"><h2 class="sec-t" id="v3-q"${examLock(p) || noHint || !(tu.options || []).length ? " hidden" : ""}>${chat ? "뭐라고 보낼까요?" : "무슨 말로 받을까요?"}</h2>
    <div class="opts" role="radiogroup" aria-labelledby="v3-q">${(examLock(p) || noHint ? [] : tu.options || []).map((o, i) => `<button type="button" class="opt" role="radio" aria-checked="${cur === o}" data-v3opt="${esc(o)}"><span class="ol">${"ABC"[i]}</span><span>“${esc(o)}”</span></button>`).join("")}</div>
    <label class="lb" for="v3-say">${chat ? "보낼 답" : "내 말"} <span class="tiny muted">${examLock(p) ? "· 시험이에요 — 직접 말해 보고 그대로 적어요" : noHint ? "· 직접 써요" : "· 골라도 되고 직접 고쳐도 돼요(직접 쓰는 게 더 늘어요)"}${!seen ? " · 말 없이 행동만 했다면 비워 둬요" : ""}</span></label>
    <textarea class="in" id="v3-say" data-draft="${dk}" style="min-height:72px" placeholder="${chat ? "보낼 메시지를 그대로 써요" : "소리 내어 말해 보고 그대로 적어요"}"></textarea>
    ${dictBtn("data-v3dict")}</section>
    ${chat ? "" : phone ? (p.voice ? `<section class="stack tight"><label class="lb" for="v3-body">내 목소리 · 쉼 <span class="pill me">채점해요</span> <span class="tiny muted">· 녹음이 없어요 — 어떻게 말했는지 적은 것만 봐요(안 적으면 그 항목은 관찰 불가)</span></label>
      <input class="in" id="v3-body" placeholder="예: 평소 속도로 · 말끝을 내려서 · 한 박자 쉬고" value="${esc(bsel)}"></section>` : "")
    : examLock(p) ? `<section class="stack tight"><label class="lb" for="v3-body">내 행동 · 몸짓 <span class="tiny muted">· 말과 같이 한 행동을 적어요(없으면 비워요)</span></label>
      <input class="in" id="v3-body" placeholder="내가 한 행동을 적어요" value="${esc(bsel)}"></section>`
    : `<section class="stack tight" aria-labelledby="v3-b"><h2 class="sec-t" id="v3-b">${chips ? "몸짓은요?" : (p.rubric || []).some(r => actOf(r.label, wikiOf(r.wid)) === "voice") ? "내가 한 행동 · 목소리" : "내가 한 행동 · 몸짓"}${p.body ? ` <span class="pill me">채점해요</span>` : ` <span class="tiny muted">선택</span>`}</h2>
      ${chips ? `<div class="chips" role="radiogroup" aria-labelledby="v3-b">${tu.bodyOpts.map(o => `<button type="button" class="chip${bsel === o ? " on" : ""}" role="radio" aria-checked="${bsel === o}" data-v3body="${esc(o)}">${esc(o)}</button>`).join("")}</div>` : `<p class="tiny muted">${p.body ? "이 장면은 행동도 채점해요 — 실제로 해 보고, 한 동작을 그대로 적어요." : "말과 같이 한 행동이 있으면 적어요."}</p>`}
      <input class="in" id="v3-body" placeholder="${chips ? "직접 적기 — " : ""}예: 휴대폰을 내려놓고 몸을 상대 쪽으로 돌림" value="${esc(chips && tu.bodyOpts.includes(bsel) ? "" : bsel)}" aria-label="내 행동 직접 적기"></section>`}
    ${step4Bot(p)}${foot(`<button type="button" class="btn pri big" data-v3submit>${examLock(p) ? "이걸로 대답" : chat ? "보내기 · 채점 받기" : "이걸로 대답 · 채점 받기"}</button>`)}${p.sit && sitOf(p.sit) && !examLock(p) && !p.mock ? chatBar(v, sitOf(p.sit), p.wsel || "") : !examLock(p) && !p.sit ? `<button type="button" class="btn" data-v3sheet="voice">💬 ChatGPT · Claude로 이어가기</button><button type="button" class="btn" data-v7paste>결산 붙여넣기 → 바로 채점</button>` : ""}`;
}
function itemRows(v, p, items, prev){
  return `<div class="items">${(items || []).map(i => { const r = (p.rubric || []).find(x => x.k === i.k) || {}, w = wikiOf(r.wid), pv = prev && prev.find(x => x.k === i.k);
    const mk = i.pts == null ? ["na", "○"] : i.pts === 2 ? ["ok", "✓"] : i.pts === 1 ? ["mid", "△"] : ["no", "✕"];
    return `<div class="item ${mk[0]}"><span class="mk" aria-hidden="true">${mk[1]}</span><div class="tx"><b>${esc(r.label || i.k)}</b>${i.why ? `<p>${esc(i.why)}</p>` : ""}${i.ev ? `<p class="ev">「${esc(i.ev)}」</p>` : ""}
      ${w ? `<a class="src" href="#${v}/wiki/${esc(w.id)}">▤ 근거 · ${esc(w.name)}</a>` : ""}</div><span class="pt num">${pv ? `<s>${pv.pts == null ? "—" : pv.pts}</s> → ` : ""}${i.pts == null ? "관찰 불가" : i.pts + "/2"}</span></div>`; }).join("")}</div>`;
}
/* ── 첨삭 칸 (2026-12-24) — 원래 답 → 고친 답(새로 들어간 낱말만 표시) · 바꾼 까닭 · ☆ 좋은 답. 원래 답 · 점수는 위 그대로.
   종합시험은 끝나기 전엔 그리지 않는다(examLock) — 복기에서 처음 보인다 */
function diffWords(a, b){
  const A = String(a || "").split(/(\s+)/).filter(Boolean), B = String(b || "").split(/(\s+)/).filter(Boolean), n = A.length, m = B.length;
  if (!n || n * m > 40000) return esc(b);
  const T = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) T[i][j] = A[i] === B[j] ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
  let i = 0, j = 0, out = "";
  while (j < m) { if (i < n && A[i] === B[j]) { out += esc(B[j]); i++; j++; } else if (i < n && T[i + 1][j] >= T[i][j + 1]) i++; else { out += /^\s+$/.test(B[j]) ? B[j] : `<ins>${esc(B[j])}</ins>`; j++; } }
  return out;
}
function editBox(v, p, tr, ti, ri){
  const e = tr && tr.sc && tr.sc.edit; if (!e || examLock(p)) return "";
  const gc = typeof goodCtx === "function" ? goodCtx(p.sit && typeof sitOf === "function" ? sitOf(p.sit) : null, p, techOf(p).id || (p.focus || [])[0] || "", ti + 1) : null;
  const star = e.say && gc ? goodStar7(gc, e.say, `e:${p.id}:${ti}:${ri}`) : "", ph = p.chan === "phone" ? "목소리" : "행동";
  return `<section class="card edit7 stack tight" aria-label="내 답 첨삭"><h3 class="sec-t">✍️ 내 답 첨삭 <span class="tiny muted">내 말투 · 뜻은 살리고 기준 · 모범답 원리만 — 점수는 원래 답 기준</span></h3>
    <div class="cmpq"><small>내 답</small><p class="quote">${esc(tr.say || "(말 없이 행동만)")}</p>${tr.body ? `<span class="tiny muted">${ph}: ${esc(tr.body)}</span>` : ""}</div>
    <div class="cmpq now"><small>고친 답 <span class="tiny muted">· 새로 들어간 말은 밑줄</span></small>${e.say ? `<div class="good7row"><p class="quote">${diffWords(tr.say, e.say)}</p>${star}</div>` : `<p class="tiny muted">말은 그대로</p>`}${e.body ? `<span class="tiny muted">${ph}: ${diffWords(tr.body, e.body)}</span>` : ""}</div>
    ${(e.why || []).length ? `<ul class="small edit7-why">${e.why.map(w => `<li>${esc(w)}</li>`).join("")}</ul>` : ""}</section>`;
}
function scoreV3(v, p, tu){
  const tr = lastTry(tu), sc = tr.sc || { items: [] }, its = trItems(p, tr), s = sumItems(its), lone = isLone(p), nx = lone ? {} : tr.next || {}, n = tu.tries.length, first = tu.tries[0], last = p.turns.length >= p.turnsMax || nx.end;
  const head = v === "b" ? `<div class="bigscore"><span class="tiny">${p.turns.length}턴 · 행동 채점${n > 1 ? " · " + n + "번째 시도" : ""}</span><b class="num">${s.max ? `${s.total}<small>/${s.max}</small>` : "—"}</b><h2>${esc(sc.headline || "")}</h2></div>`
    : `<div class="row" style="gap:16px;flex-wrap:nowrap">${ring(s.total, s.max)}<div><span class="tiny muted">${p.turns.length}턴 행동 채점 · 근거 붙음${n > 1 ? " · " + n + "번째 시도" : ""}</span><h2 class="lead">${esc(sc.headline || "")}</h2></div></div>`;
  const cmp = n > 1 ? (() => { const f = sumItems(trItems(p, first)); return `<section class="card cmp stack tight"><h3 class="sec-t">같은 턴 다시${s.max && f.max ? ` — ${s.total - f.total >= 0 ? "+" : ""}${s.total - f.total}점` : ""}</h3>
      <div class="cmpq"><small>첫 시도 ${sx(f.total, f.max)}</small><p class="quote">${esc(first.say || "(말 없이 행동만)")}</p>${first.body ? `<span class="tiny muted">행동: ${esc(first.body)}</span>` : ""}</div>
      <div class="cmpq now"><small>다시 ${sx(s.total, s.max)}</small><p class="quote">${esc(tr.say || "(말 없이 행동만)")}</p>${tr.body ? `<span class="tiny muted">행동: ${esc(tr.body)}</span>` : ""}</div>
      <p class="tiny muted">${lone ? "기록엔 마지막 시도가 남아요." : "이야기는 고른 시도로 이어져요."}</p><div class="btns"${lone ? " hidden" : ""}><button type="button" class="btn" data-v3next="0">첫 시도로 이어 가기</button><button type="button" class="btn pri" data-v3next="${n - 1}">이 선택으로 이어 가기</button></div></section>`; })() : "";
  return `<section class="stack tight scorebox">${head}
    ${nx.them && nx.them.say ? `<div class="them-next"><small>${esc(nx.them.who || playPartner(p).name || "상대")}${last ? " · 마지막 말" : ""}</small><p class="quote">${esc(nx.them.say)}</p>${nx.them.action ? `<p class="tiny muted">${esc(nx.them.action)}</p>` : ""}</div>` : ""}
    ${tr.steps ? `<div class="prev"><small>내 4단계</small>① ${esc(tr.steps.obs)}<br>② ${esc(tr.steps.reads)}<br>③ ${esc(tr.say || "")}${tr.body ? ` (${esc(tr.body)})` : ""}<br>④ ${esc(tr.steps.check)}</div>` : ""}${noScore(p, its)}${itemRows(v, p, its, n > 1 ? trItems(p, first) : null)}
    ${sc.change ? `<p class="mark">다시 할 때 바꿀 한 가지 — ${esc(sc.change)}</p>` : ""}${editBox(v, p, tr, p.turns.length - 1, n - 1)}${lone ? refBox(p) + setSummary(p) + `<p class="tiny muted">${helpTag(p)}${tr.took != null ? ` · ⏱ ${tr.took}초(채점 안 함)` : ""}</p>` : ""}
    <div class="ask"><button type="button" class="btn sm" data-v3why="why">왜 이게 바꿀 점이에요?</button><button type="button" class="btn sm" data-v3why="mine">내 답이 더 나은데요</button></div>
    ${sc.used ? `<p class="tiny muted">${esc(sc.used)}${sc.secs != null ? " · " + esc(sc.secs) + "초" : ""}</p>` : ""}</section>${cmp}
    ${lone ? loneFoot(p) : foot(`<div class="btns"><button type="button" class="btn big" data-v3retry>↺ 다시 해 보기</button><button type="button" class="btn pri big" data-v3next="${n - 1}">${last ? "장면 끝 · 결산" : "다음 턴"}</button></div>`)}`;
}
function waitV3(p, what, run, stop){
  const t0 = (run && run.t0) || Date.parse((p.pend || {}).askAt) || Date.now();
  return `<div class="plan card" aria-live="polite"><div class="now"><span class="ic pulse">●</span>${what} <span class="num" data-elapsed="${t0}">0초째</span></div><p class="tiny muted">${esc(aiPick().name)} · 맥이 답해요</p>
    <p class="small" data-slow hidden style="color:var(--warn)">평소보다 오래 걸려요 — 기다리거나 멈추고 다시 보내도 돼요(내 말은 저장돼 있어요).</p>${stop ? `<button type="button" class="btn" data-v3stop>멈춤 · 내 말 고치기</button>` : ""}</div>`;
}
function errV3(pd, c, id, msg){
  return `<div class="err" role="alert"><b>! ${esc(msg)} — ${esc(pd.err)}</b><p class="small">지금까지 한 것은 기록에 저장돼 있어요.</p><div class="btns"><button type="button" class="btn pri" data-v3again="${c}/${esc(id)}">다시 보내기</button><a class="btn" href="#${route().v}">나중에</a></div>${pd.raw ? `<details class="more"><summary>자세히</summary><pre>${esc(pd.raw)}</pre></details>` : ""}</div>`;
}
function doneV3(v, p){
  const s = Object.assign({}, p.sum || {}, playScore(p)), ch = chapterOf(p), st = p.story && STORIES[p.story];
  const nextCh = st && st.chapters.find(c => c.n === p.ch + 1);
  const turns = (p.turns || []).map((tu, i) => { const a = tu.tries[0], b = pickTry(tu); if (!a || !a.sc) return ""; const fa = sumItems(trItems(p, a)), fb = sumItems(trItems(p, b));
    return `<li><b>${i + 1}턴</b> <span class="num">${sx(fa.total, fa.max)}${tu.tries.length > 1 ? ` → ${sx(fb.total, fb.max)}` : ""}</span><p class="small">「${esc(b.say || "(말 없이 행동만)")}」</p></li>`; }).join("");
  const A = {}; (p.turns || []).forEach(tu => { const tr = pickTry(tu); trItems(p, tr).forEach(i => { const r = (p.rubric || []).find(x => x.k === i.k); if (!r || !i || i.pts == null) return; const m = A[r.area] || (A[r.area] = { p: 0, m: 0 }); m.p += i.pts; m.m += 2; }); });
  /* 복기 — 턴마다 상대 말 · 몸짓 단서 해석 · 내 말 · 행동별 채점 근거 · 바꿀 것. 종합시험은 여기서 처음 열린다 */
  const rev = (p.turns || []).map((tu, i) => { const b = pickTry(tu), t = tu.them || {}; if (!b || !b.sc) return "";
    return `<li class="stack tight"><b>${i + 1}턴</b><p class="small"><b>${esc(t.who || playPartner(p).name || "상대")}</b> “${esc(t.say || "")}”${t.action ? ` <span class="tiny muted">(${esc(t.action)})</span>` : ""}</p>
      ${(t.cues || []).map(c => `<div class="cue light"><b>${esc(c.cue)}</b>${(c.reads || []).length ? `<span class="reads">${c.reads.map(esc).join(" · ")}</span>` : ""}${c.hint ? `<span class="hint">→ ${esc(c.hint)}</span>` : ""}</div>`).join("")}
      <p class="small"><b>나</b> 「${esc(b.say || "(말 없이 행동만)")}」${b.body ? ` <span class="tiny muted">${p.chan === "phone" ? "목소리" : "행동"}: ${esc(b.body)}</span>` : ""}</p>${itemRows(v, p, trItems(p, b))}${b.sc.change ? `<p class="mark">바꿀 한 가지 — ${esc(b.sc.change)}</p>` : ""}${editBox(v, p, b, i, tu.tries.indexOf(b))}</li>`; }).join("");
  return `<section class="card stack tight"><span class="pill ok">${ch ? ch.n + "장 끝" : "장면 끝"}</span>${p.practice ? ` <span class="pill dash">따로 연습 · ${esc(p.practice)} — 이야기 점수엔 안 더해요</span>` : ""}<div class="row" style="gap:16px;flex-wrap:nowrap">${ring(s.total, s.max, true)}<div><h2 class="lead">${esc((p.scene || {}).title || "")}</h2><p class="tiny muted">${p.turns.length}턴 · 내가 한 행동만 채점 · 첫 시도 합 ${sx(s.first, s.firstMax)}</p></div></div>${s.max ? "" : noScore(p, [].concat(...(p.turns || []).map(tu => trItems(p, pickTry(tu)))))}
    ${Object.keys(A).map(a => bar((areaOf(a) || {}).name || a, A[a].p, A[a].m, tone(a))).join("")}
    ${s.summary ? `<div class="prev"><small>무슨 일이 있었나</small>${esc(s.summary)}</div>` : ""}${s.carry && p.story ? `<div class="prev"><small>${esc(playPartner(p).name || "상대")}가 기억할 것 — 다음 장에 이어져요</small>${esc(s.carry)}</div>` : ""}
    ${s.coach ? `<p class="mark">코치 — ${esc(s.coach)}</p>` : ""}${p.sit ? refBox(p) : ""}${s.next ? `<p class="small"><b>다음 연습</b> · ${esc(s.next)}</p>` : ""}
    ${p.story ? "" : `<details class="more"><summary>장면 맥락 — 관계 · 무슨 일 · 앞 대화</summary>${ctxTop(p, 0)}</details>`}
    ${howChips(p) ? `<div class="stack tight"><span class="tiny muted">복기 · 기술 쓰는 법 다시 보기</span>${howChips(p)}</div>` : ""}<details class="more"${p.exam || (ch && ch.exam) ? " open" : ""}><summary>복기 · 턴마다 채점 근거와 해설</summary><ol class="turnlist">${rev}</ol></details><details class="more"><summary>턴마다 첫 시도 → 이어 간 것</summary><ol class="turnlist">${turns}</ol></details>
    <p class="tiny muted">상대의 호감이나 내 매력은 점수로 매기지 않아요. ${esc(s.used || "")}</p></section>
    <div class="btns">${nextCh ? `<a class="btn pri big" href="${v === "b" ? `#b/prep/${esc(st.id)}/${nextCh.n}` : `#a/sum`}">다음 · ${nextCh.n}장 ${esc(nextCh.title)} →</a>` : ""}
      ${p.sit ? `${setSummary(p)}<button type="button" class="btn pri" data-v4go="${esc(p.sit)}" data-v4mode="${esc(p.mode === "rep" ? "rep" : p.mode || "write")}"${p.wsel ? ` data-v4w="${esc(p.wsel)}"` : ""}>같은 상황 다시 연습</button><a class="btn" href="#${v}/sit/${encodeURIComponent(p.sit)}${p.wsel ? "/" + encodeURIComponent(p.wsel) : ""}">다른 방법으로</a>${realBtn7(p.sit, p.wsel || (p.focus || [])[0] || "", p.id)}${p.wsel && p.mode !== "judge" ? `<button type="button" class="btn" data-v5t="${esc(p.wsel)}" data-v5m="check">이 기술 새 문제</button>` : ""}` : !p.story ? `<button type="button" class="btn pri" data-v3again-play="${esc(p.id)}">같은 기술로 새 장면</button>` : ""}<button type="button" class="btn" data-v3sheet="voice">🎙 음성으로 이어 하기</button><a class="btn" href="#${v}/log">기록</a></div>`;
}
function bar(name, p, m, t){ const pc = m ? Math.round(p / m * 100) : 0; return `<div class="bar"><span>${esc(name)}</span><span class="track"><i class="${t}" style="width:${pc}%"></i></span><span class="num">${p}/${m}</span></div>`; }

/* ── 위키 — 영역별 · ★ 내 것 · 검색, 항목마다 이 기술로 상황극 ── */
function wikiList(v){
  const f = lsGet("br.v3wf", "all"), q = (lsGet("br.v3wq", "") || "").trim().toLowerCase(), S = itemStats();
  const base = wikis().filter(w => !q || nq(w.name + " " + (w.one || "") + " " + (w.tags || []).join(" ") + " " + (w.aka || []).join(" ")).includes(nq(q)));
  const pass = (w, k) => k === "star" ? isFav(w.id) : (q || w.kind !== "apply") && (k === "all" || w.area === k);   /* 응용은 그 기술 안에 — 찾기 · ★ 에선 보인다 */
  const L = base.filter(w => pass(w, f)), cnt = k => base.filter(w => pass(w, k)).length;
  const F = [["all", "전체"], ["star", "★ 내 것"], ...areas().map(a => [a.id, a.name])];
  return `<div class="stack"><div class="row"><h2 class="lead">기술 위키</h2><span class="sp"></span><a class="btn sm" href="#${v}/book">📘 교과서${units().length ? " " + units().length + "단원" : ""}</a></div>
    <input class="in" type="search" id="v3-wq" placeholder="찾기 — 예: 이름 붙이기, 콜백, 시선, 거절" value="${esc(lsGet("br.v3wq", ""))}" aria-label="위키 찾기">
    <div class="chips" role="group" aria-label="거르기">${F.map(([k, n]) => `<button type="button" class="chip${f === k ? " on" : ""}" aria-pressed="${f === k}" data-v3wf="${k}">${esc(n)} <span class="num">${cnt(k)}</span></button>`).join("")}</div>
    <p class="tiny muted">${L.length}개${f === "star" && !L.length ? " — ★ 을 누르면 여기 모여요. 「전체」에서 골라 보세요" : !L.length ? " — 찾는 말을 바꾸거나 「전체」로" : ""}</p>
    <div class="wgrid">${L.map(w => { const s = S[w.id], A = areaOf(w.area);
      return `<article class="wcard ${tone(w.area)}"><a class="wlink" href="#${v}/wiki/${esc(w.id)}"><span class="wic" aria-hidden="true">${areaIcon(A)}</span><span class="tx"><b>${esc(w.name)}</b><span>${esc(w.one || "")}</span>
        <span class="tiny muted">${dots(w.level)} ${esc(A ? A.name : "")}${w.kind === "apply" && wikiOf(w.parent) ? " · " + esc(wikiOf(w.parent).name) + " 응용" : appliesOf(w).length ? " · 응용 " + appliesOf(w).length : ""} · 내 기록 ${s ? `${s.n}번 · ${Math.round(s.pts / s.max * 100)}%` : "아직 없음"}</span></span></a>
        <button type="button" class="star" data-v3fav="${esc(w.id)}" aria-pressed="${isFav(w.id)}" aria-label="${esc(w.name)} ★ ${isFav(w.id) ? "빼기" : "넣기"}">${isFav(w.id) ? "★" : "☆"}</button></article>`; }).join("")}</div></div>`;
}
function srcV3(list){
  const vault = ((D || {}).sources || {}).vault || (v3().sources || {}).vault || "";
  const L = (list || []).filter(x => x && (x.t || x.title));
  if (!L.length) return `<p class="sub">근거가 아직 안 붙었어요.</p>`;
  return `<ul class="src small">${L.map(x => { const t = x.t || x.title, href = x.url ? x.url : x.path && vault ? "obsidian://open?vault=" + encodeURIComponent(vault) + "&file=" + encodeURIComponent(String(x.path).replace(/\.md$/, "")) : "";
    return `<li>${x.kind ? `<span class="pill dash">${esc(x.kind)}</span> ` : ""}${href ? `<a href="${esc(href)}" target="_blank" rel="noopener">${esc(t)}</a>` : esc(t)}${x.note ? `<span class="tiny muted"> · ${esc(x.note)}</span>` : ""}</li>`; }).join("")}</ul>`;
}
function wikiDetail(v, id){
  const w = wikiOf(id); if (!w) return `<div class="center card stack tight"><p class="lead">이 위키 항목을 못 찾았어요</p><a class="btn" href="#${v}/wiki">위키로</a></div>`;
  const A = areaOf(w.area), s = itemStats()[w.id], sec = (t, h) => h ? `<section class="card stack tight"><h3 class="sec-t">${t}</h3>${h}</section>` : "";
  const li = a => (a || []).length ? `<ul class="small">${a.map(x => `<li>${esc(typeof x === "string" ? x : x.t || x.cue || JSON.stringify(x))}</li>`).join("")}</ul>` : "";
  const ex2 = (w.good || w.bad) ? `${(w.good ? [].concat(w.good) : []).map(g => `<p class="exg">✓ ${esc(g)}</p>`).join("")}${(w.bad ? [].concat(w.bad) : []).map(b => `<p class="exb">✕ ${esc(b)}</p>`).join("")}` : "";
  return `<div class="center stack"><section class="card stack tight whead ${tone(w.area)}"><div class="row"><span class="pill">${areaIcon(A)} ${esc(A ? A.name : "")}</span>${w.kind === "apply" && wikiOf(w.parent) ? `<a class="tiny" href="#${v}/wiki/${esc(w.parent)}">${esc(wikiOf(w.parent).name)}의 응용 →</a>` : ""}<span class="sp"></span>
      <button type="button" class="star" data-v3fav="${esc(w.id)}" aria-pressed="${isFav(w.id)}" aria-label="★ ${isFav(w.id) ? "빼기" : "넣기"}">${isFav(w.id) ? "★" : "☆"}</button></div>
    <h2 class="lead">${esc(w.name)}</h2><p class="sub">${esc(w.one || "")}</p><p class="tiny muted">${dots(w.level)} 난이도 · 내 기록 ${s ? `${s.n}번 채점 · ${s.pts}/${s.max}` : "아직 없음"}</p>
    <div class="btns">${(w.scenes || []).length && dirOfWiki(w) ? `<a class="btn pri" href="#${v}/dir/${esc(dirOfWiki(w).id)}">▶ 장면 골라 상황극</a>` : ""}<button type="button" class="btn${(w.scenes || []).length ? "" : " pri"}" data-v3drill="${esc(w.id)}">${(w.scenes || []).length ? "코치가 장면 만들기" : "▶ 이 기술로 상황극"}</button>${w.area === bodyArea() ? "" : `<button type="button" class="btn" data-v3drill="${esc(w.id)}" data-v3withbody>몸짓도 같이</button>`}</div></section>
    ${(d7 => { const L7 = d7.wid ? techPool(d7.wid) : [];   /* 7판 — 응용처럼 바로 답할 상황이 없으면 위 기술 상황으로(무슨 기술로 연습하는지 같이) */
      return L7.length ? sec(`관련 상황 예시 <span class="tiny muted">눌러서 바로 답하기 · ${L7.length}개</span>`, `${d7.via ? `<p class="tiny muted">${esc(via7(d7))}</p>` : ""}<div class="sitlist">${L7.slice(0, 6).map(x => sitCard(v, x, d7.wid)).join("")}</div>${L7.length > 6 ? `<a class="small" href="#${v}/dir/${esc((dirOfWiki(wikiOf(d7.wid)) || {}).id || "")}">이 기술 상황 더 보기 ›</a>` : ""}`) : ""; })(practiceOf(w.id))}
    ${bookBlock(v, w.id)}${sec("원리", w.principle ? `<p class="small">${esc(w.principle)}</p>` : "")}${sec("이렇게 해요", (w.steps || []).length ? `<ol class="small">${w.steps.map(x => `<li>${esc(x)}</li>`).join("")}</ol>` : "")}
    ${sec("이런 장면", w.scene ? `<p class="small">${esc(w.scene)}</p>` : "")}${sec("예", ex2)}
    ${sec("같이 보는 몸짓 단서", (w.cues || []).length ? `<div class="stack tight">${w.cues.map(c => typeof c === "string" ? `<p class="small">${esc(c)}</p>` : `<div class="cue light"><b>${esc(c.cue || "")}</b>${(c.reads || c.readings || []).length ? `<span class="reads">${(c.reads || c.readings).map(esc).join(" · ")}</span>` : ""}${c.do || c.hint ? `<span class="hint">→ ${esc(c.do || c.hint)}</span>` : ""}</div>`).join("")}</div>` : "")}
    ${sec("채점 기준 (행동만)", li(w.criteria))}${sec("혼자 연습", w.drill ? `<p class="small">${esc(w.drill)}</p>` : "")}${sec("주의 · 한계", w.caution ? `<p class="small">${esc(w.caution)}</p>` : "")}
    ${w.kind === "apply" ? "" : applyList(v, w)}${sec("근거 — 눌러서 원문", srcV3((w.src || []).concat(w.wikiRef || [])))}
    ${(w.related || []).filter(wikiOf).length ? sec("이어지는 기술", `<div class="chips">${w.related.filter(wikiOf).map(k => `<a class="chip" href="#${v}/wiki/${esc(k)}" style="text-decoration:none">${esc(wikiOf(k).name)}</a>`).join("")}</div>`) : ""}</div>`;
}

/* ── 주간 실전 ── */
function realV3(v){
  const w = weekDoc(), pd = w.pend, run = V3RUN["week/" + w.id];
  const mine = realList().filter(r => r.week === w.id), due = realList().filter(r => r.status === "planned" && r.week !== w.id && (!r.due || r.due <= dayKey()));
  const last = (w.chat || []).filter(c => c.who === "coach").slice(-1)[0];
  const props = (w.props || []).map(x => { const A = areaOf(x.area), ch = w.chosen && w.chosen[x.id];
    return `<div class="prop ${tone(x.area)}"><div class="tx"><span class="pill">${esc(A ? A.name : "기타")}${x.skill && wikiOf(x.skill) ? " · " + esc(wikiOf(x.skill).name) : ""}</span><b>${esc(x.text)}</b><span class="tiny muted">${esc(x.where || "")}</span><span class="tiny">근거: ${esc(x.why || "")}</span></div>
      ${ch ? `<a class="btn sm" href="#real/${esc(ch)}">✓ 넣음</a>` : `<button type="button" class="btn sm pri" data-v3choose="${esc(x.id)}">이걸로</button>`}</div>`; }).join("");
  return `<div class="center stack"><section class="card stack tight"><span class="tiny muted">실전 · ${weekRange()}</span><h2 class="lead">이번 주에 해 볼 것 같이 정해요</h2>
    ${w.rest ? `<p class="sub">이번 주는 쉬기로 했어요. 훈련 기록은 그대로 쌓여요.</p><button type="button" class="btn" data-v3rest="0">다시 정하기</button>` : `
    <div class="bubble coach"><span class="av" aria-hidden="true">코</span><p>${last ? esc(last.text) : props ? "" : "지난 훈련 · 실전 기록을 보고 이번 주 작은 행동 세 개를 제안할게요. 고른 것만 실전에 들어가요."}</p></div>
    ${pd && pd.err ? errV3(pd, "week", w.id, "제안을 못 받았어요") : pd ? waitV3(w, "기록을 읽고 제안 만드는 중", run) : props ? `<div class="stack tight">${props}</div>` : `<button type="button" class="btn pri big" data-v3week>기록으로 제안 받기</button>`}
    ${props && !pd ? `<div class="chips"><button type="button" class="chip" data-v3weekq="더 작게 바꿔 줘">더 작게</button><button type="button" class="chip" data-v3weekq="다른 장소로 바꿔 줘">다른 장소로</button><button type="button" class="chip" data-v3rest="1">이번 주는 쉬기</button></div>
      <div class="sendrow"><input class="in" id="v3-wk" placeholder="코치에게 말하기 — 예: 수요일 모임에서만" aria-label="제안 고치기"><button type="button" class="btn pri" data-v3weeksend aria-label="보내기">→</button></div>` : ""}`}
    <p class="tiny muted">제안 근거는 이 앱 기록(상황극 채점 · 실전 복기)이에요. 상대를 시험하는 행동 · 운전 중 행동은 넣지 않아요.</p></section>
    <section class="card stack tight"><h3 class="sec-t">이번 주 고른 것 ${mine.length}</h3>${mine.length ? `<div class="list">${mine.map(r => realRow3(r)).join("")}</div>` : `<p class="sub">위에서 「이걸로」를 누르면 여기 들어와요.</p>`}</section>
    ${due.length ? `<section class="card stack tight"><h3 class="sec-t">복기 차례 ${due.length}</h3><div class="list">${due.map(r => realRow3(r)).join("")}</div></section>` : ""}
    <p class="tiny muted"><a href="#real">실전 전체 · 지난 복기 →</a></p></div>`;
}
function realRow3(r){ const A = areaOf(r.area) || skillOf(r.skill); const st = { planned: ["복기 쓰기", "me"], done: ["✓ 복기", "ok"], nochance: ["기회 없음", "dash"], skip: ["안 하기로", "dash"] }[r.status] || ["", ""];
  return `<a class="li" href="#real/${esc(r.id)}"><div class="tx"><b>${esc(r.text)}</b><span>${esc(A ? A.name : "직접")}${r.where ? " · " + esc(r.where) : ""}</span></div><span class="pill ${st[1]}">${st[0]}</span></a>`; }

/* ── 기록 — 첫 시도 → 다시, 이야기 장, 음성 결산 ── */
function logV3(v){
  const P = playList(), V = voiceList().filter(x => (x.imports || []).length);
  const row = p => { const s = playScore(p), A = areaOf(p.area); return `<a class="li" href="#${v}/p/${esc(p.id)}"><div class="tx"><b>${esc((p.scene || {}).title || "장면")}</b><span>${esc(md(p.startedAt))} · ${p.story ? "이야기 " + p.ch + "장" : p.sit ? esc(((p.scene || {}).place || "상황") + " · " + (MODE4[p.mode] || ["상황극"])[0]) : esc(A ? A.name : "")} · ${p.state === "done" ? "끝" : "하는 중"}</span></div>
    <span class="mini num">${s.firstMax ? `${s.first}/${s.firstMax}${s.total !== s.first ? ` → <b>${s.total}/${s.max}</b>` : ""}` : "—"}</span></a>`; };
  return `<div class="stack"><h2 class="lead">기록</h2><p class="tiny muted">행동 점수만 · 첫 시도와 다시를 나란히. A · B 어느 화면에서 해도 같은 기록이에요.</p>
    ${areas().length ? `<section class="card stack tight"><h3 class="sec-t">영역별</h3>${areas().map(a => { const s = areaStats(a.id); return bar(a.name + ` · ${s.n}번`, s.pct || 0, 100, tone(a.id)); }).join("")}</section>` : ""}
    <section class="card"><h3 class="sec-t">상황극 ${P.length}</h3>${P.length ? `<div class="list">${P.slice(0, 40).map(row).join("")}</div>` : `<p class="sub">훈련을 하면 여기 쌓여요.</p>`}</section>
    ${V.length ? `<section class="card"><h3 class="sec-t">음성 결산 ${V.length}</h3><div class="list">${V.map(x => { const im = x.imports.slice(-1)[0]; return `<a class="li" href="#${v}/voice/${esc(x.id)}"><div class="tx"><b>${esc(x.title)}</b><span>${esc(x.code)} · ${esc(md(im.at))} · 이 앱이 다시 채점</span></div><span class="mini num">${(s => sx(s.total, s.max))(imScore(x, im))}</span></a>`; }).join("")}</div></section>` : ""}
    <section class="card"><h3 class="sec-t">2판 기록 (연습 · 상황극 · 몸짓 · 실전)</h3><p class="small">연습 ${sessList().length} · 상황극 ${simList().length} · 몸짓 ${bodyList().length} · 실전 ${realList().length}</p><a class="btn sm" href="#log">2판 기록 보기</a></section></div>`;
}

/* ── 음성 — 시트(만들기 · 보내기) · 화면(결산 가져오기 · 다시 채점) ── */
let V3SHEET = "", VOICE_NOW = "", VPREP = null;
const VDRAFT = {};
function v3Sheet(){
  let el = document.getElementById("v3sheet"); if (!el) { el = document.createElement("div"); el.id = "v3sheet"; document.body.appendChild(el); }
  if (!V3SHEET) { el.innerHTML = ""; el._k = ""; return; }
  const key = V3SHEET + "|" + VOICE_NOW + "|" + (VPREP ? "p" + VPREP.use : ""), ae = document.activeElement;
  if (el._k === key && ae && el.contains(ae) && /^(TEXTAREA|INPUT)$/.test(ae.tagName) && ae.type !== "checkbox") return;   /* 쓰는 중엔 다시 그리지 않는다(동기 알림 때문에 글 · 커서가 날아가지 않게) */
  el._k = key;
  const r = route();
  let body = "";
  const isHow = V3SHEET.indexOf("how:") === 0;
  if (isHow) body = howSheet(V3SHEET.slice(4));
  else if (V3SHEET === "model") {
    const cur = aiPick();
    body = `<p class="small">상대역 · 코치 · 채점 · 결산 다시 채점에 같이 써요. 바꾸면 다음 요청부터. 앱 · 다른 앱의 AI 설정은 그대로예요.</p>
      <div class="stack tight" role="radiogroup" aria-label="대화 모델">${AI_PICKS.map(x => `<button type="button" class="btn pickrow" role="radio" data-aipick="${esc(x.key)}" aria-checked="${x.key === cur.key}" style="justify-content:flex-start;text-align:left;white-space:normal;${x.key === cur.key ? "border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent)" : ""}"><span>${x.key === cur.key ? "● " : "○ "}<b>${esc(x.name)}</b><br><span class="tiny muted">${esc(x.note)}</span></span></button>`).join("")}</div>
      ${PREF && PREF.used ? `<p class="tiny">최근 실제 사용 · <b>${esc(PREF.used)}</b>${PREF.secs != null ? " · " + esc(PREF.secs) + "초" : ""} · ${esc(ago(PREF.usedAt))}</p>` : ""}<p class="tiny muted">맥이 구독 로그인으로 답해요(API 요금 없음 · 구독 한도 사용). 한 장면 ≈ 맥에 4~6번.</p>`;
  } else {
    const x = VOICE_NOW && VOICES[VOICE_NOW];
    if (x) body = voiceSend(x, r.v || "a");
    else if (VPREP) body = voicePrep(VPREP);
    else { const tg = voiceTarget(r), s = curStory(), exam = s && s.chapters.find(c => c.exam), exPrac = exam && (exam.status === "lock" ? "잠긴 장" : chapterTaken(exam) ? "이미 끝낸 장" : "");
      const tgC = tg && tg.sid && STORIES[tg.sid] && STORIES[tg.sid].chapters.find(c => c.n === tg.ch), tgPrac = tgC && (tgC.status === "lock" ? "잠긴 장" : chapterTaken(tgC) ? "이미 끝낸 장" : "");
      body = `<p class="small">지금 배운 내용으로 음성 대화용 훈련문(Markdown)을 만들어요. ChatGPT나 Claude에 붙여 넣고 <b>음성 버튼은 직접</b> 눌러 대화해요. 끝나면 「결산」이라고 말하고, 나온 글을 여기로 가져오면 이 앱 모델이 다시 채점해요.</p>
        <div class="stack tight">${tg ? `<button type="button" class="btn pickrow" data-v3mkvoice="now"><span><b>지금 것</b> — ${esc(tg.sid ? "이야기 " + tg.ch + "장" + (tgC && tgC.exam ? " · 종합시험" : "") : ((wikiOf((tg.focus || [])[0]) || {}).name || "훈련"))}${tgPrac ? " · 따로 연습" : ""}<br><span class="tiny muted">${tgPrac ? tgPrac + "이라 결산을 가져와도 이야기 장은 안 바뀌어요" : tg.sid ? "앞 장 요약을 넣을지 다음 화면에서 골라요" : tg.pid ? "하던 장면 · 대화를 넣을지 다음 화면에서 골라요" : "이 기술 · 몸짓 단서 · 내 약한 행동"}</span></span></button>` : ""}
        ${s && exam && !(tg && tg.sid === s.id && tg.ch === exam.n) ? `<button type="button" class="btn pickrow" data-v3mkvoice="exam"><span><b>썸 · 연애 종합시험${exPrac ? " · 따로 연습" : ""}</b> — ${esc(s.title || "")} ${exam.n}장<br><span class="tiny muted">${exPrac ? exPrac + "이라 이야기 장은 끝나거나 열리지 않아요 — 연습 기록으로만 남아요" : "네 영역에서 하나씩 · 도중 힌트 없음. 결산을 가져오면 이 장이 끝나요"}</span></span></button>` : ""}</div>
        <p class="tiny muted">운전 중엔 시작하지 마세요. 훈련문에 무엇이 들어가는지는 다음 화면 미리 보기에서 확인해요.</p>
        ${voiceList().length ? `<a class="small" href="#${r.v || "a"}/voice">지난 훈련문 · 결산 가져오기 →</a>` : ""}`; }
  }
  el.innerHTML = `<div class="v3scrim" data-v3close></div><div class="sheet v3s" role="dialog" aria-modal="true" aria-labelledby="v3s-t"><div class="grab"><b id="v3s-t">${isHow ? "📘 " + esc((wikiOf(V3SHEET.slice(4)) || {}).name || "") + " 쓰는 법" : V3SHEET === "model" ? "대화 모델" : "🎙 음성 훈련 (ChatGPT · Claude)"}</b><button type="button" class="iconbtn" data-v3close aria-label="닫기">✕</button></div><div class="body sc">${body}</div></div>`;
}
/* 만들기 전 — 넣을 맥락을 고르고(체크) 미리 보며 고친다. 전화번호 · 메일 · 주소 꼴은 이미 지운 글. 이름은 사람이 본다 */
function voicePrep(o){
  const tg = o.tg, has = !!o.ctx.trim(), lbl = tg.sid && !tg.pid ? "앞 장 요약 · 상대가 기억할 것 넣기" : tg.sid ? "앞 장 요약 · 지금 장면 대화 넣기" : "하던 장면 · 지금까지 대화 넣기";
  return `<div class="stack tight"><p class="small"><b>훈련문에 들어가는 것</b> — 기술 이름 · 만든 인물 · 결산 모양${o.use && has ? " · 아래 맥락" : ""}. 실제 기록 원문은 내가 고른 것만 들어가요.</p>
    ${has ? `<label class="row" style="gap:8px;align-items:center"><input type="checkbox" data-v3ctxuse ${o.use ? "checked" : ""}> <span class="small">${lbl}</span></label>
      ${o.use ? `<textarea class="in" id="v3-ctx" style="min-height:140px" aria-label="넣을 맥락 고치기">${esc(o.ctx)}</textarea>
      <p class="tiny muted">전화번호 · 메일 · 주소(URL) · 계정 꼴은 미리 지웠어요. 사람 이름 · 회사 · 학교처럼 알아볼 수 있는 말은 자동으로 못 걸러요 — 여기서 지우거나 바꿔 주세요.</p>` : `<p class="tiny muted">넣지 않아요 — 대화 상대가 장면을 새로 만들어요.</p>`}`
      : `<p class="tiny muted">넣을 장면 · 대화 기록이 없어요 — 대화 상대가 장면을 새로 만들어요.</p>`}
    <div class="btns"><button type="button" class="btn ghost" data-v3prepback>뒤로</button><button type="button" class="btn pri" data-v3mkgo>이걸로 훈련문 만들기</button></div></div>`;
}
function voiceSend(x, v){
  return `<div class="stack tight"><p class="tiny muted">${esc(x.title)}</p><p class="vcode num" aria-label="식별번호">${esc(x.code)}</p>
    <div class="btns col"><button type="button" class="btn pri big" data-v3vgo="${esc(x.id)}">① 복사하고 ChatGPT 열기</button><button type="button" class="btn" data-v3vgo="${esc(x.id)}" data-chat="claude">복사하고 Claude 열기</button>
    <button type="button" class="btn" data-v3vshare="${esc(x.id)}">공유 (다른 앱으로)</button><button type="button" class="btn" data-v3vsave="${esc(x.id)}">.md 파일로 저장</button><button type="button" class="btn ghost" data-v3vcopy="${esc(x.id)}">복사만</button></div>
    <ol class="small steps2"><li>새 대화에 붙여 넣고 보내요.</li><li><b>음성 버튼은 직접</b> 눌러 대화해요(이 앱이 대신 시작하지 않아요).</li><li>끝나면 「결산」이라고 말해요 → 나온 글을 복사.</li><li><a href="#${v}/voice/${esc(x.id)}" data-v3close>여기서 결산 가져오기</a> → 미리 보고 고친 뒤 이 앱 모델로 채점.</li></ol>
    ${x.practice ? `<p class="tiny">따로 연습(${esc(x.practice)}) — 결산을 가져와도 이야기 장은 그대로예요.</p>` : ""}<details class="more"><summary>훈련문 미리 보기 — 보내기 전에 한 번 봐요</summary><pre class="mdv" id="v3-mdv">${esc(x.md)}</pre></details></div>`;
}
function copyText(t){
  try { if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t).then(() => true, () => false); } catch (e) {}
  return Promise.resolve(false);
}
function voiceGo(x, T){   /* T — [앱 이름, 주소] (7판 「대화로 연습」에서 Claude 로도). 누른 그 순간에 복사를 시작하고 바로 새 탭을 연다(팝업 막힘 방지). 주소에 개인 내용을 붙이지 않는다.
     "noopener" 를 넘기면 브라우저가 늘 null 을 돌려줘 막힘을 못 가린다 — 그냥 열고 opener 를 끊는다 */
  T = T || ["ChatGPT", "https://chatgpt.com/"];
  const cp = copyText(x.md); let w = null; try { w = window.open(T[1], "_blank"); if (w) w.opener = null; } catch (e) { w = null; }
  cp.then(ok => toast((ok ? `복사했어요 — ${T[0]} 새 대화에 붙여 넣고 보내요(음성은 그 앱에서 직접) · 끝나면 「결산」` : "복사가 막혔어요 — 🎙 음성 → 지난 훈련문에서 「훈련문 미리 보기」를 길게 눌러 복사해요") + (w ? "" : ` · 새 탭이 안 열렸어요 — ${T[1].replace(/^https:\/\/|\/.*$/g, "")} 을 직접 열어요`)));
  x.sentAt = nowIso(); v3Save("voice", x);
}
function voiceShare(x){
  const name = "큰바위 음성 훈련 " + x.code + ".md";
  try { const f = new File([x.md], name, { type: "text/markdown" });
    if (navigator.canShare && navigator.canShare({ files: [f] })) { navigator.share({ files: [f], title: "큰바위 음성 훈련" }).catch(() => {}); return; } } catch (e) {}
  if (navigator.share) { navigator.share({ title: "큰바위 음성 훈련", text: x.md }).catch(() => {}); return; }
  toast("이 브라우저는 공유를 못 해요 — 복사나 파일 저장을 써 주세요");
}
function voiceSave(x){ window.claude.use("downloads").then(d => d.save({ filename: "큰바위 음성 훈련 " + x.code + ".md", data: x.md, mimeType: "text/markdown" })).then(() => toast("파일을 만들었어요 — 다운로드 폴더"), () => toast("파일을 못 만들었어요")); }

function voicePage(v, id){
  if (!id) { const L = voiceList();
    return `<div class="center stack"><h2 class="lead">음성 훈련 · 결산 가져오기</h2><div class="btns"><button type="button" class="btn pri" data-v7paste>📋 결산 붙여넣기 → 바로 채점</button><button type="button" class="btn" data-v3sheet="voice">🎙 새 훈련문 만들기</button></div>
      ${L.length ? `<section class="card"><div class="list">${L.map(x => `<a class="li" href="#${v}/voice/${esc(x.id)}"><div class="tx"><b>${esc(x.title)}</b><span>${esc(x.code)} · ${esc(md(x.createdAt))} · ${(x.imports || []).length ? "채점함 " + x.imports.length + "번" : "결산 기다림"}</span></div><span class="go" aria-hidden="true">›</span></a>`).join("")}</div></section>` : `<p class="sub">아직 만든 훈련문이 없어요.</p>`}</div>`; }
  const x = VOICES[id]; if (!x) return `<div class="center card stack tight"><p class="lead">이 훈련문을 못 찾았어요</p><a class="btn" href="#${v}/voice">목록</a></div>`;
  const pd = x.pend, dr = VDRAFT[id] || lsGet("br.v3vd." + id, null);
  let mid;
  if (pd && pd.err) mid = errV3(pd, "voice", x.id, "다시 채점을 못 받았어요");
  else if (pd) mid = waitV3(x, "가져온 대화를 이 앱 모델로 다시 채점하는 중", V3RUN["voice/" + x.id]);
  else if (dr && dr.turns) mid = `<section class="card stack tight"><h3 class="sec-t">② 미리 보기 · 고치기 — ${dr.turns.length}턴</h3>${dr.warn ? `<p class="mark">${esc(dr.warn)}</p>` : ""}
      <p class="tiny muted">옮겨 적기가 틀린 곳만 고쳐요. 점수는 이 앱이 다시 매겨요.</p>
      ${dr.turns.map((t, i) => `<fieldset class="vturn"><legend>턴 ${i + 1} <button type="button" class="btn sm ghost" data-v3vdel="${i}" aria-label="턴 ${i + 1} 빼기">빼기</button></legend>
        <label class="tiny">상대</label><textarea class="in sm" data-v3vf="${i}.them">${esc(t.them)}</textarea>
        <label class="tiny">나 (내가 한 말)</label><textarea class="in sm" data-v3vf="${i}.me">${esc(t.me)}</textarea>
        <label class="tiny">내 행동 (말로 설명한 것 · 없으면 비움 = 관찰 불가)</label><input class="in" data-v3vf="${i}.act" value="${esc(t.act)}">${t.help ? `<p class="tiny muted">도움: ${esc(t.help)}</p>` : ""}</fieldset>`).join("")}
      <div class="btns"><button type="button" class="btn" data-v3vcancel>버리기</button>${dr.other && VOICES[dr.other] ? `<a class="btn" href="#${v}/voice/${esc(dr.other)}">그 훈련문으로</a>` : ""}<button type="button" class="btn pri big" data-v3vscore ${dr.block ? "disabled" : ""}>③ 이 앱 모델로 채점 받기</button></div></section>`;
  else mid = `<section class="card stack tight"><h3 class="sec-t">① 결산 가져오기</h3><p class="small">대화(ChatGPT · Claude)에서 「결산」 뒤 나온 글을 붙여 넣거나 파일(.md · .txt)을 골라요.</p>
      <textarea class="in" id="v3-vin" data-draft="br.v3vin.${esc(id)}" style="min-height:160px" placeholder="=== 큰바위 결산 ${esc(x.code)} === …"></textarea>
      <div class="btns"><label class="btn" for="v3-vfile">파일 고르기</label><input type="file" id="v3-vfile" accept=".md,.txt,text/plain,text/markdown" hidden><button type="button" class="btn pri" data-v3vparse>읽어 보기</button><button type="button" class="btn" data-v7paste="${esc(id)}">칸의 결산 또는 복사한 결산 바로 채점</button></div></section>`;
  const R = (x.imports || []).slice().reverse();
  return `<div class="center stack"><section class="card stack tight"><span class="tiny muted">${esc(x.title)} · ${esc(md(x.createdAt))}</span><p class="vcode num">${esc(x.code)}</p>
      <div class="btns"><button type="button" class="btn" data-v3vgo="${esc(x.id)}">복사하고 ChatGPT 열기</button><button type="button" class="btn" data-v3vgo="${esc(x.id)}" data-chat="claude">복사하고 Claude 열기</button><button type="button" class="btn ghost" data-v3vsave="${esc(x.id)}">.md 저장</button></div></section>
    <details class="more"><summary>훈련문 미리 보기 · 직접 복사</summary><pre class="mdv">${esc(x.md)}</pre></details>
    ${R.length && !pd && !dr ? `<details class="more"><summary>같은 훈련문으로 결산 더 가져오기</summary>${mid}</details>` : mid}
    ${R.map((im, k) => `<section class="card stack tight"><div class="row">${(s => ring(s.total, s.max))(imScore(x, im))}<div><span class="tiny muted">가져온 결산 ${R.length - k} · ${esc(md(im.at))} ${esc(hm(im.at))} · 이 앱이 다시 채점</span><h3 class="lead" style="font-size:16px">${esc(im.sc.headline || "")}</h3></div></div>
      ${voiceHelped(im) ? `<span class="pill dash">도움 받은 연습</span>` : ""}${im.practice ? `<p class="tiny">따로 연습(${esc(im.practice)}) — 이야기 장 점수엔 안 들어갔어요.</p>` : ""}${itemRows(v, { rubric: x.rubric }, imItems(x, im))}${(im.sc.unobs || []).length ? `<p class="small"><b>관찰 불가</b> · ${im.sc.unobs.map(esc).join(" · ")}</p>` : ""}
      ${im.sc.change ? `<p class="mark">바꿀 한 가지 — ${esc(im.sc.change)}</p>` : ""}${(im.sc.edits || []).length ? `<section class="edit7 stack tight" aria-label="내 말 첨삭"><h4 class="sec-t">✍️ 내 말 첨삭 <span class="tiny muted">점수는 원래 말 기준</span></h4>${im.sc.edits.map(e => { const t = (im.turns || []).find(z => z.n === e.n) || {}; return `<div class="cmpq"><small>${e.n}턴 · 내 말</small><p class="quote">${esc(t.me || "")}</p></div><div class="cmpq now"><small>고친 말</small><p class="quote">${diffWords(t.me, e.say)}</p></div>${(e.why || []).length ? `<ul class="small edit7-why">${e.why.map(w => `<li>${esc(w)}</li>`).join("")}</ul>` : ""}`; }).join("")}</section>` : ""}${im.sc.next ? `<p class="small"><b>다음</b> · ${esc(im.sc.next)}</p>` : ""}
      <details class="more"><summary>가져온 대화 ${im.turns.length}턴</summary>${im.turns.map(t => `<p class="small"><b>상대</b> ${esc(t.them)}<br><b>나</b> ${esc(t.me)}${t.act ? ` <span class="tiny muted">(${esc(t.act)})</span>` : ""}</p>`).join("")}</details></section>`).join("")}
    ${x.sid ? `<a class="btn" href="#${v === "a" ? "a/sum" : "b"}">이야기로</a>` : ""}</div>`;
}
function voiceParse(id){
  const x = VOICES[id], ta = document.getElementById("v3-vin"), P = parseVoice(ta ? ta.value : "");
  if (P.err) { toast(P.err); return; }
  const d = voiceDraftOf(x, P); VDRAFT[id] = d; lsPut("br.v3vd." + id, d); render();
}
function voiceQuick(v, text, id, scope = {}, fromField = false){   /* 7판 「결산 붙여넣기 → 바로 채점」 — 글의 식별번호로 훈련문을 찾는다. 번호가 맞고 끝 줄이 있으면 미리 보기 없이 채점, 아니면 미리 보기에서 멈춘다 */
  const P = parseVoice(text); if (P.err) { toast(P.err); return false; }
  const x = voiceList().find(y => y.code === P.code); if (!x) { toast(`이 결산 번호(${P.code})의 훈련문이 이 앱에 없어요 — 넘길 때 만든 훈련문의 결산인지 봐 주세요`); return false; }
  if ((id && x.id !== id) || (scope.sit && (x.sit !== scope.sit || (x.wsel || "") !== scope.wid))) { toast("다른 훈련문의 결산이에요 — 번호를 확인하고 음성 훈련 목록에서 가져오세요"); return false; }
  if (VDRAFT[x.id] || lsGet("br.v3vd." + x.id, null) || (!fromField && String(lsGet("br.v3vin." + x.id, "")).trim())) { location.hash = "#" + v + "/voice/" + x.id; toast("고치던 결산이 있어요 — 먼저 확인해 주세요"); return false; }
  location.hash = "#" + v + "/voice/" + x.id;   /* 주소 먼저 — 저장이 같은 호출 안에서 다시 그려도 그 화면에서 */
  if (x.pend) { toast(x.pend.err ? "지난 채점에 오류가 있어요 — 다시 보내기를 눌러요" : "이 훈련문은 지금 채점 중이에요"); return true; }
  const d = voiceDraftOf(x, P);
  if ((x.imports || []).some(im => im.hash === vhash(d.turns))) { toast("이미 가져와 채점한 결산이에요"); return false; }
  VDRAFT[x.id] = d; lsPut("br.v3vd." + x.id, d);
  if (d.warn || d.block || (x.sid && !id)) { toast("확인할 게 있어 미리 보기에서 멈췄어요"); render(); } else voiceScore(x.id);
  return true;
}
function voiceDraftOf(x, P){
  const turns = P.turns.map(t => ({ n: t.n, them: t.them + (t.themAct ? " (" + t.themAct + ")" : ""), me: t.me, act: t.act, help: t.help }));
  const d = { turns, code: P.code };
  if (P.code !== x.code) { const o = voiceList().find(y => y.code === P.code); d.block = true;   /* 번호가 다르면 늘 막는다 — 다른 장 · 다른 훈련의 대화가 이 훈련문(이야기 장)에 들어가지 않게 */
    d.warn = o ? `이 결산은 다른 훈련문(${P.code} · ${o.title})이에요 — 그 화면에서 가져와요.` : `식별번호가 달라요(${P.code}) — 이 훈련문은 ${x.code}예요. 맞는 훈련문에서 가져오거나, 결산 첫 줄 번호를 확인해 주세요.`; d.other = o ? o.id : ""; }
  if (!P.closed) d.warn = (d.warn ? d.warn + " · " : "") + "「=== 끝 ===」 줄이 없어요 — 대화가 다 들어왔는지 봐 주세요.";
  return d;
}
function voiceScore(id){
  const x = VOICES[id], d = VDRAFT[id] || lsGet("br.v3vd." + id, null); if (!x || !d) return;
  const turns = d.turns.filter(t => (t.me || "").trim() || (t.them || "").trim()); if (!turns.some(t => (t.me || "").trim())) { toast("「나」 칸이 모두 비었어요"); return; }
  if (d.block || (d.code && d.code !== x.code)) { toast("식별번호가 이 훈련문과 달라요 — 넣지 않았어요"); return; }
  const hash = vhash(turns);
  if ((x.imports || []).some(im => im.hash === hash)) { toast("이미 가져와 채점한 결산이에요 — 같은 기록을 두 번 넣지 않아요"); return; }
  x.draft = { turns, hash, code: d.code || x.code, sawAnswer: !!x.sawAnswer || !!(x.sit && currentPeek(x.sit)) }; delete VDRAFT[id]; try { localStorage.removeItem("br.v3vd." + id); localStorage.removeItem("br.v3vin." + id); } catch (e) {}
  v3Ask("voice", x, "vscore");
}

/* ── 주소 · 그리기 — bigrock.html route() · render() 가 부른다 ── */
function v3Route(a){
  const v = a[0], s = a[1] || "", r = { v, sub: s };
  if (s === "p") r.pid = a[2] || "";
  else if (s === "wiki") r.wid = a[2] || "";
  else if (s === "plan") r.area = a[2] || "";
  else if (s === "voice") r.id = a[2] || "";
  else if (s === "dir") r.did = a[2] || "";
  else if (s === "book") { r.uid = a[2] || ""; r.cid = a[3] || ""; }   /* 7판 — #<v>/book/<단원>/<장>: 그 장을 펼쳐 연다 */
  else if (s === "lib") r.cat = a[2] || "";
  else if (s === "sit") { r.sit = a[2] || ""; r.sw = a[3] || ""; }   /* 6판 — #<v>/sit/<상황>/<기술>: 그 기술로 연습 */
  else if (s === "prep") { r.sid = a[2] || ""; r.ch = +(a[3] || 0); }
  else if (s === "mock" || s === "score" || s === "fav") r.id7 = a[2] || "";
  else if (s === "d10") { r.sit = a[2] || ""; r.sw = a[3] || ""; }   /* 🗣 오늘 직접 훈련 — #<v>/d10 다음 문제 · #<v>/d10/<상황>/<기술> (br-d10.js) */
  else if (s === "st10") { r.st = a[2] || ""; r.sa = a[3] || ""; r.sb = a[4] || ""; r.sc = a[5] || ""; }   /* 🧭 시즌 1 낯선 사람 스몰토크 10일 — #<v>/st10[/go/<상황>/<차례>/<날>|guide|new|rec|day|log/…] (br-st10.js) */
  else if (s === "mind") { r.id7 = a[2] || ""; r.rec = a[3] || ""; }   /* 마음 읽기 — #<v>/mind/<문제>/<기록> */
  else if (s === "act") r.area = a[2] || "";   /* 상황별 행동 연습 — #<v>/act/<영역> */   /* 7판 — 모의고사 · 체득 점수 · ★ 내 것 */
  return r;
}
function v3View(r){
  const v = r.v; lsPut("br.variant", v);
  if (r.sub === "st10") return st10View(v, r);   /* 3판 자료 없이도 열린다 — 글은 서버 br.data/st10(볼트 교재) */
  if (r.sub === "mock" && !r.id7) return st10MockPage(v);   /* 시즌·모의 한 화면 — 시즌별 훈련 + 기존 모의고사(mockHome). 모의 칸은 3판 자료가 오면 열린다 */
  if (!V3D) return noV3(v);
  if (r.pid) return playView(v, PLAYS[r.pid]);
  if (r.sub === "d10") return d10View(v, r);
  if (r.sub === "wiki") return r.wid ? wikiDetail(v, r.wid) : wikiList(v);
  if (r.sub === "real") return realV3(v);
  if (r.sub === "log") return logV3(v);
  if (r.sub === "voice") return voicePage(v, r.id);
  if (r.sub === "dir") return dirView(v, r.did);
  if (r.sub === "book") return bookView(v, r.uid);
  if (r.sub === "lib") return libView(v, r);
  if (r.sub === "sit") return sitView(v, r.sit, r.sw);
  if (r.sub === "mock") return mockView(v, r.id7);
  if (r.sub === "score") return scoreView(v, r.id7);
  if (r.sub === "fav") return favView(v);
  if (r.sub === "mind") return mindView(v, r.id7, r.rec);
  if (r.sub === "act") return actView(v, r.area);
  if (v === "a") return r.sub === "plan" ? aPlan(r.area) : r.sub === "sum" ? aSum() : aHome();
  return r.sub === "prep" ? bPrep(r.sid, r.ch) : r.sub === "gym" ? bGym() : bHome();
}
const isV3 = r => r.v === "a" || r.v === "b";
function v3Work(r){ const p = r.pid && PLAYS[r.pid]; return !!(p && p.state !== "done"); }

/* ── 누르기 ── */
window.BR_V3_CLICK = function (e, t){
  const r = route(); if (!isV3(r) && !t.closest("[data-v3close],[data-aipick]")) return false;
  const q = s => t.closest(s);
  let b;
  if (window.BR_V7_CLICK && !q("[data-v3close]") && BR_V7_CLICK(e, t, r)) return true;   /* 7판 바로 답하기 · 실전으로 · 모의고사 · ★ · 뒤로 */
  if (window.BR_V4_CLICK && !q("[data-v3close]") && BR_V4_CLICK(e, t, r)) return true;   /* 4판 상황 · 방법 */
  if (q("[data-v3close]")) { V3SHEET = ""; VOICE_NOW = ""; VPREP = null; v3Sheet(); return !q("a"); }
  if ((b = q("[data-v3var]"))) { const nv = b.dataset.v3var; if (nv === r.v) return true; const h = location.hash.replace(/^#[ab]/, "#" + nv); location.hash = /^#[ab](\/|$)/.test(h) ? (r.sub === "plan" || r.sub === "sum" || r.sub === "prep" || r.sub === "gym" ? "#" + nv : h) : "#" + nv; toast(VNAME[nv] + " — 기록은 같아요"); return true; }
  if ((b = q("[data-v3sheet]"))) { V3SHEET = b.dataset.v3sheet; VOICE_NOW = ""; VPREP = null; v3Sheet(); setTimeout(() => { const f = document.querySelector("#v3sheet button"); if (f) f.focus(); }, 50); return true; }
  if ((b = q("[data-aipick]")) && V3SHEET === "model") { pickAi(b.dataset.aipick); v3Sheet(); return true; }
  if ((b = q("[data-v3mkvoice]"))) { const s = curStory(), tg = b.dataset.v3mkvoice === "exam" && s ? (() => { const c = s.chapters.find(x => x.exam); return { kind: "exam", sid: s.id, ch: c.n }; })() : voiceTarget(r);
    if (!tg) { toast("훈련문을 못 만들었어요 — 훈련 내용을 아직 못 받았을 수 있어요"); return true; }
    VPREP = { tg, ctx: voiceCtx(tg), use: ctxDefault(tg) }; v3Sheet(); return true; }
  if (q("[data-v3ctxuse]") && VPREP) { const ta = document.getElementById("v3-ctx"); if (ta) VPREP.ctx = ta.value; VPREP.use = !VPREP.use; v3Sheet(); return true; }
  if (q("[data-v3prepback]")) { VPREP = null; v3Sheet(); return true; }
  if (q("[data-v3mkgo]") && VPREP) { const ta = document.getElementById("v3-ctx"); if (ta) VPREP.ctx = ta.value;
    const x = makeVoice(VPREP.tg, { ctx: VPREP.use ? VPREP.ctx : "" }); if (!x) { toast("훈련문을 못 만들었어요 — 훈련 내용을 아직 못 받았을 수 있어요"); return true; } VPREP = null; VOICE_NOW = x.id; v3Sheet(); return true; }
  if ((b = q("[data-v3vgo]"))) { const x = VOICES[b.dataset.v3vgo]; if (x) voiceGo(x, CHAT7[b.dataset.chat]); return true; }
  if ((b = q("[data-v3vshare]"))) { const x = VOICES[b.dataset.v3vshare]; if (x) voiceShare(x); return true; }
  if ((b = q("[data-v3vsave]"))) { const x = VOICES[b.dataset.v3vsave]; if (x) voiceSave(x); return true; }
  if ((b = q("[data-v3vcopy]"))) { const x = VOICES[b.dataset.v3vcopy]; if (x) copyText(x.md).then(ok => toast(ok ? "복사했어요" : "복사가 막혔어요 — 미리 보기를 길게 눌러 복사해요")); return true; }
  if (q("[data-v3vparse]")) { voiceParse(r.id); return true; }
  if (q("[data-v3vcancel]")) { delete VDRAFT[r.id]; try { localStorage.removeItem("br.v3vd." + r.id); } catch (x) {} render(); return true; }
  if ((b = q("[data-v3vdel]"))) { const d = VDRAFT[r.id] || lsGet("br.v3vd." + r.id, null); if (d) { d.turns.splice(+b.dataset.v3vdel, 1); VDRAFT[r.id] = d; lsPut("br.v3vd." + r.id, d); render(); } return true; }
  if (q("[data-v3vscore]")) { voiceScore(r.id); return true; }
  if ((b = q("[data-v3fav]"))) { e.preventDefault(); toggleFav(b.dataset.v3fav); return true; }
  if ((b = q("[data-v3wf]"))) { lsPut("br.v3wf", b.dataset.v3wf); render(); return true; }
  if ((b = q("[data-v3drill]"))) { if (r.v === "a" || r.sub === "plan") startDrill(r.v, b.dataset.v3drill, b.dataset.v3plan, b.hasAttribute("data-v3withbody")); else startDrill(r.v, b.dataset.v3drill, "", b.hasAttribute("data-v3withbody")); return true; }
  if ((b = q("[data-v3scene]"))) { const w = wikiOf(b.dataset.v3scene), s = w && (w.scenes || [])[+b.dataset.v3si]; if (s) startScene(r.v, w.id, s.situ); return true; }
  if ((b = q("[data-v3mysc]"))) { const i = document.getElementById("v3-mysc-" + b.dataset.v3mysc), tx = i ? i.value.trim().slice(0, 300) : ""; if (!tx) { toast("장면을 한 줄 써 주세요"); if (i) i.focus(); return true; } startScene(r.v, b.dataset.v3mysc, tx); return true; }
  if ((b = q("[data-v3how]"))) { V3SHEET = "how:" + b.dataset.v3how; v3Sheet(); return true; }
  if ((b = q("[data-v3quick]"))) { const w = wikiOf(b.dataset.v3quick); if (w) newPlay({ v: r.v, area: w.area, focus: [w.id], body: w.area === bodyArea(), turnsMax: 2 }); return true; }
  if ((b = q("[data-v3popt]"))) { const o = PLANOPT[r.area] || (PLANOPT[r.area] = {}); o[b.dataset.v3popt] = !o[b.dataset.v3popt]; render(); return true; }
  if ((b = q("[data-v3plansend]"))) { planSend(b.dataset.v3plansend); return true; }
  if (q("[data-v3story]")) { const s = curStory() && !curStory().final ? curStory() : startStory(); if (s) render(); return true; }
  if ((b = q("[data-v3ch]"))) { const s = STORIES[b.dataset.v3sid]; if (s) startChapter(s, +b.dataset.v3ch, r.v); return true; }
  if (q("[data-v3lock]")) { toast("앞 장을 먼저 끝내요 — 이야기가 이어지거든요"); return true; }
  if ((b = q("[data-v3final]"))) { const s = STORIES[b.dataset.v3final]; if (s) v3Ask("story", s, "final"); return true; }
  if (q("[data-v3week]")) { weekAsk(""); return true; }
  if ((b = q("[data-v3weekq]"))) { weekAsk(b.dataset.v3weekq); return true; }
  if (q("[data-v3weeksend]")) { const i = document.getElementById("v3-wk"), tx = i ? i.value.trim() : ""; if (!tx) { toast("한 줄 써 주세요"); return true; } weekAsk(tx); return true; }
  if ((b = q("[data-v3rest]"))) { const w = weekDoc(); w.rest = b.dataset.v3rest === "1"; v3Save("week", w); render(); return true; }
  if ((b = q("[data-v3choose]"))) { weekChoose(b.dataset.v3choose); return true; }
  if ((b = q("[data-v3again]"))) { const [c, id] = b.dataset.v3again.split("/"), x = V3MAP(c)[id]; if (x && x.pend) v3Ask(c, x, x.pend.kind); return true; }
  if ((b = q("[data-v3again-play]"))) { const p = PLAYS[b.dataset.v3againPlay]; if (p) newPlay({ v: r.v, area: p.area, focus: p.focus, body: p.body, turnsMax: p.turnsMax, level: p.level }); return true; }
  const p = r.pid && PLAYS[r.pid]; if (!p) return false;
  if ((b = q("[data-v3opt]"))) { const ta = document.getElementById("v3-say"); if (ta) { ta.value = b.dataset.v3opt; lsPut("br.draft.v3." + p.id, ta.value); } document.querySelectorAll("[data-v3opt]").forEach(x => x.setAttribute("aria-checked", x === b)); return true; }
  if ((b = q("[data-v3body]"))) { const on = lsGet("br.v3body." + p.id, "") !== b.dataset.v3body; lsPut("br.v3body." + p.id, on ? b.dataset.v3body : ""); const i = document.getElementById("v3-body"); if (i) i.value = ""; document.querySelectorAll("[data-v3body]").forEach(x => { const o = on && x === b; x.classList.toggle("on", o); x.setAttribute("aria-checked", o); }); return true; }
  if (q("[data-v3cues]")) { lsPut("br.v3cues", !lsGet("br.v3cues", p.level !== "check")); render(); return true; }
  if ((b = q("[data-v3dict]"))) { dictate(b, "v3-say"); return true; }
  if (q("[data-v3submit]")) { submitTry(p); return true; }
  if (q("[data-v3retry]")) { if (!examLock(p)) retryTurn(p); return true; }
  if (q("[data-v3end]")) { if (p.state === "ending" && !p.pend && !V3RUN["play/" + p.id]) v3Ask("play", p, "end"); return true; }
  if ((b = q("[data-v3next]"))) { nextTurn(p, +b.dataset.v3next); return true; }
  if (q("[data-v3stop]")) { const R = V3RUN["play/" + p.id]; if (R) R.ctl.abort(); else if (p.pend) { p.pend = null; V3CANCEL.score(p); v3Save("play", p); render(); } return true; }
  if ((b = q("[data-v3why]"))) { const tr = lastTry(p.turns[p.turns.length - 1]) || {}, sc = tr.sc || {};
    if (b.dataset.v3why === "why") openCoach(`방금 채점에서 「바꿀 한 가지」(${sc.change || "없음"})가 왜 이것인지, 내 말 「${tr.say || ""}」의 어느 부분 때문인지 근거와 함께 짧게 설명해 줘.`, true);
    else openCoach(`내 말 「${tr.say || ""}」이 더 낫다고 생각해요. 이유: `, false); return true; }
  return false;
};
document.addEventListener("input", e => {
  const t = e.target;
  if (t.id === "v3-wq") { lsPut("br.v3wq", t.value); clearTimeout(t._t); t._t = setTimeout(() => { const pos = t.selectionStart; render(); const n = document.getElementById("v3-wq"); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (x) {} } }, 350); }
  if (t.id === "v3-body") { const p = PLAYS[route().pid]; if (p) { lsPut("br.v3body." + p.id, t.value.trim()); document.querySelectorAll("[data-v3body]").forEach(x => { x.classList.remove("on"); x.setAttribute("aria-checked", "false"); }); } }
  if (t.id === "v3-ctx" && VPREP) VPREP.ctx = t.value;
  const vf = t.dataset && t.dataset.v3vf; if (vf) { const r = route(), d = VDRAFT[r.id] || lsGet("br.v3vd." + r.id, null); if (d) { const [i, k] = vf.split("."); if (d.turns[+i]) { d.turns[+i][k] = t.value; VDRAFT[r.id] = d; lsPut("br.v3vd." + r.id, d); } } }
});
document.addEventListener("change", e => {
  const t = e.target; if (t.id !== "v3-vfile" || !t.files || !t.files[0]) return;
  const f = t.files[0]; if (f.size > VMAX * 3) { toast("파일이 너무 커요 — 결산 부분만 담은 파일을 골라 주세요"); return; }
  f.text().then(tx => { const ta = document.getElementById("v3-vin"); if (ta) { ta.value = tx; lsPut(ta.dataset.draft, tx); } voiceParse(route().id); }, () => toast("파일을 못 읽었어요"));
});
document.addEventListener("keydown", e => { if (e.key === "Escape" && V3SHEET) { V3SHEET = ""; VOICE_NOW = ""; VPREP = null; v3Sheet(); } if (e.key === "Enter" && e.target && (e.target.id === "v3-plan" || e.target.id === "v3-wk") && !e.isComposing) { e.preventDefault(); const b = document.querySelector(e.target.id === "v3-plan" ? "[data-v3plansend]" : "[data-v3weeksend]"); if (b) b.click(); } });
