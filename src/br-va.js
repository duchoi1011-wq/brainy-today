/* 큰바위 훈련기 3판 · 시안 A 「장면 훈련」 — 밝은 종이 바탕 + 어두운 장면 카드. 네 영역 타일 → 코치 추천 상의 → 바로 상황극 → 행동별 채점 · 다시.
   썸 시뮬(#a/sum)은 B 이야기와 같은 br.story 를 밝은 화면으로 보인다. */
const PLANOPT = {}, PLANCHAT = {};
function aHome(){
  const t = todayPick(), s = curStory(), w = weekDoc(), mineReal = realList().filter(r => r.week === w.id), act = playList().find(p => p.state !== "done" && !p.story && daysSince(p.updatedAt || p.startedAt) < 3);
  const waitV = voiceList().find(x => !(x.imports || []).length && daysSince(x.createdAt) < 7);
  const hero = act ? `<section class="hero"><span class="tiny dim">이어서 하기 · ${esc(ago(act.updatedAt))}</span><h2>${esc((act.scene || {}).title || "장면")}</h2><p class="dim">${esc((areaOf(act.area) || {}).name || "")} · ${act.turns.length}/${act.turnsMax}턴</p><div class="btns"><a class="btn light" href="#a/p/${esc(act.id)}">▶ 이어서</a></div></section>`
    : t && t.w ? `<section class="hero"><span class="tiny dim">오늘의 장면 · 약 6분</span><h2>${esc(t.w.name)}</h2><p class="dim">${esc(t.a.name)} · ${esc(t.w.one || "")}</p>
      <p class="why">왜 이것: ${esc(t.why)}</p><div class="btns"><button type="button" class="btn light" data-v3drill="${esc(t.w.id)}">▶ 바로 시작</button><a class="btn onDark" href="#a/plan/${esc(t.a.id)}">코치와 상의</a></div></section>` : "";
  const tiles = areas().map(a => { const st = areaStats(a.id), r = recommend(a.id)[0];
    return `<a class="tile ${tone(a.id)}" href="#a/plan/${esc(a.id)}"><span class="wic" aria-hidden="true">${areaIcon(a)}</span><b>${esc(a.name)}</b><span class="tiny muted">상황극 ${st.n}번${st.pct != null ? " · " + st.pct + "%" : ""}</span>
      <span class="track"><i style="width:${st.pct || 0}%"></i></span><span class="tiny muted">${esc(dirsIn(a.id).slice(0, 4).map(d => d.name.split(" — ")[0]).join(" · "))}${dirsIn(a.id).length > 4 ? ` 외 ${dirsIn(a.id).length - 4}` : ""}</span><span class="next">${r ? "다음: " + esc(r.w.name) : ""}</span></a>`; }).join("");
  const sim = s ? (() => { const done = s.chapters.filter(c => c.status === "done").length, nx = s.chapters.find(c => c.status === "open");
    return `<a class="card simc" href="#a/sum"><div class="row"><span class="av" aria-hidden="true">${esc(((s.partner || {}).name || "상")[0])}</span><div class="tx"><b>${esc((s.partner || {}).name || "")}${(s.partner || {}).name ? "과의 이야기" : esc(s.title)}</b><span class="tiny muted">${done}/${s.chapters.length}장${nx ? ` · 다음: ${nx.n}장 「${esc(nx.title)}」` : " · 다 했어요"}</span></div></div>
      <span class="segs">${s.chapters.map(c => `<i class="${c.status === "done" ? "d" : c.status === "open" ? "n" : ""}"></i>`).join("")}</span></a>`; })()
    : storyT() ? `<section class="card stack tight"><p class="small">같은 사람과 이어지는 썸 · 연애 이야기 ${storyT().chapters.length}장 — 훈련에서 익힌 걸 이어서 써 보고 마지막에 종합시험.</p><a class="btn" href="#a/sum">썸 시뮬 보기</a></section>` : "";
  return `<div class="two"><div class="stack">${hero}${libTeaser("a")}
    ${waitV ? `<a class="card li" href="#a/voice/${esc(waitV.id)}"><div class="tx"><b>🎙 음성 결산 기다림 · ${esc(waitV.code)}</b><span>${esc(waitV.title)} — 끝났으면 결산 글을 가져와 채점받아요</span></div><span class="go">›</span></a>` : ""}
    <section class="stack tight"><h2 class="sec-t">네 영역 <span class="tiny muted">눌러서 추천 받기</span></h2><div class="tiles">${tiles}</div></section>
    <section class="stack tight"><h2 class="sec-t">썸 시뮬 이어 가기 <a href="#a/sum">전체 ›</a></h2>${sim}</section>
    <section class="stack tight"><h2 class="sec-t">이번 주 실전 <a href="#a/real">정하기 ›</a></h2><a class="card li" href="#a/real"><div class="tx"><b>${mineReal.length ? `${mineReal.length}개 정함 · ${mineReal.filter(r => r.status !== "planned").length}개 복기` : w.rest ? "이번 주는 쉬어요" : "아직 안 정했어요"}</b><span>${esc(weekRange())} · 기록으로 같이 정해요</span></div><span class="go">›</span></a></section>
    </div><aside class="side stack">${aSide()}</aside></div>`;
}
function aSide(){
  if (!WIDE.matches) return "";
  const W = weakLabels(3);
  return `<section class="card stack tight"><h2 class="sec-t">요즘 약한 행동</h2>${W.length ? W.map(w => `<a class="li" href="#a/wiki/${esc(w.wid)}"><div class="tx"><b>${esc(w.label)}</b><span>${esc((areaOf(w.area) || {}).name || "")} · ${w.pts}/${w.max}</span></div></a>`).join("") : `<p class="sub">한 장면을 하면 여기 보여요.</p>`}</section>${WT.slot("a-home", coachCfg())}`;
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
