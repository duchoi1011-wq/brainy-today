/* 큰바위 훈련기 3판 · 시안 B 「서윤 이야기」 — 어두운 극장 화면. 같은 사람과 만남 → 갈등 → 화해까지 이어지는 이야기가 첫 화면,
   네 영역은 「훈련장」 — 다음 장에 필요한 기술이 먼저. 기록은 A 와 같다(br.play · br.story). */
function chapterNeeds(c){
  const S = itemStats();
  return (c.skills || []).filter(wikiOf).map(k => { const w = wikiOf(k), s = S[k], pc = s && s.max ? s.pts / s.max : null;
    return { w, s, st: pc == null ? "처음" : pc >= 0.75 ? "✓" : pc >= 0.5 ? "보통" : "연습 필요" }; });
}
function pathHtml(s, v){
  return `<ol class="path">${s.chapters.map(c => `<li class="${c.status}"><a ${c.status === "lock" ? `aria-disabled="true" data-v3lock` : `href="#${v}/prep/${esc(s.id)}/${c.n}"`}><span class="cn" aria-hidden="true">${c.status === "done" ? "✓" : c.status === "lock" ? "🔒" : c.n}</span><span class="tx"><b>${c.n}장 ${esc(c.title)}${c.tag ? ` <span class="tag">${esc(c.tag)}</span>` : ""}${c.exam ? ` <span class="tag ex">종합시험</span>` : ""}</b><span>${esc(c.place || "")}</span></span><span class="num">${c.status === "done" ? (t => sx(t.total, t.max))(chScore(c)) : ""}</span></a></li>`).join("")}</ol>`;
}
function seasonBox(s){ const M = seasonAreas(s); return `<section class="card stack tight"><h3 class="sec-t">시즌 종합 (${s.chapters.filter(c => c.status === "done").length}장까지)</h3>${areas().map(a => bar(a.short || a.name, M[a.id].pts, M[a.id].max, tone(a.id))).join("")}</section>`; }
function bLeft(s){ return WIDE.matches && s ? `<aside class="left stack"><span class="tiny muted">${esc((s.partner || {}).name || "")}과의 이야기 · ${esc(s.title || "")}</span>${pathHtml(s, "b")}${seasonBox(s)}</aside>` : ""; }
function bHome(){
  const s = curStory(), T = storyT();
  if (!s) return `<div class="center stack"><section class="stage hero-b"><div class="stage-por">${portrait("smile")}</div><div class="stage-say"><small>시즌 1 · 같은 사람과 이어지는 이야기</small><p class="say">${T ? esc(T.title || "이어지는 이야기") : "이야기 틀을 아직 못 받았어요"}</p>
      <p class="tiny dim">만남 → 가까워짐 → 갈등 → 화해 — 앞 장의 대화가 다음 장에 그대로 이어지고, 마지막 장은 종합시험이에요.</p></div></section>
    ${T ? `<button type="button" class="btn pri big" data-v3story>이야기 시작</button>` : ""}<a class="btn" href="#b/gym">훈련장 먼저</a>${st10Entry("b")}</div>`;
  const done = s.chapters.filter(c => c.status === "done").length, nx = s.chapters.find(c => c.status === "open"), pa = s.partner || {};
  const used = new Set(); s.chapters.filter(c => c.status === "done").forEach(c => (c.skills || []).forEach(k => used.add(k)));
  const next = nx ? (() => { const N = chapterNeeds(nx), live = nx.pid && PLAYS[nx.pid] && PLAYS[nx.pid].state !== "done";
    return `<section class="nextch"><span class="tiny accent">다음 장${nx.tag ? " · " + esc(nx.tag) : ""}${nx.exam ? " · 종합시험" : ""}</span><h2>${nx.n}장 ${esc(nx.title)}</h2><p class="dim">${esc(nx.situation || "")}</p>
      <ul class="needs">${N.map(n => `<li><span class="tag ${tone(n.w.area)}">${esc((areaOf(n.w.area) || {}).short || (areaOf(n.w.area) || {}).name || "")}</span><a href="#b/wiki/${esc(n.w.id)}">${esc(n.w.name)}</a><span class="st ${n.st === "✓" ? "ok" : n.st === "연습 필요" ? "warn" : ""}">${esc(n.st)}</span></li>`).join("")}</ul>
      <div class="btns"><a class="btn onDark" href="#b/prep/${esc(s.id)}/${nx.n}">먼저 상의</a><button type="button" class="btn pri" data-v3ch="${nx.n}" data-v3sid="${esc(s.id)}">▶ ${live ? "이어서" : nx.n + "장 시작"}</button></div></section>`; })()
    : `<section class="nextch"><h2>이야기를 다 했어요</h2>${finalBox(s, "b")}</section>`;
  const w = weekDoc(), mineReal = realList().filter(r => r.week === w.id);
  return `<div class="three">${bLeft(s)}<div class="stack bmain"><section class="stage hero-b"><div class="stage-por">${portrait("smile")}</div><div class="stage-say"><small>${esc(s.title || "시즌")} · 같은 사람과 이어지는 이야기</small><p class="say">${esc(pa.name || "")}${pa.name ? "과의 이야기" : ""}</p>
      <p class="tiny dim">${s.chapters.length}장 중 ${done}장 · 배운 기술 ${used.size}개가 이야기에 쓰였어요</p><span class="segs">${s.chapters.map(c => `<i class="${c.status === "done" ? "d" : c.status === "open" ? "n" : ""}"></i>`).join("")}</span></div></section>
    ${next}${WIDE.matches ? "" : `<section class="stack tight"><h3 class="sec-t">이야기 지도 <span class="tiny muted">장마다 행동 점수</span></h3>${pathHtml(s, "b")}</section>`}
    ${st10Entry("b")}<a class="card li" href="#b/real"><div class="tx"><b>이번 주 실전 · ${mineReal.length ? mineReal.length + "개 정함" : "정하기"}</b><span>${esc(weekRange())} · 이야기 밖에서 해 볼 것</span></div><span class="go">›</span></a></div>
    <aside class="side">${WIDE.matches ? WT.slot("b-home", coachCfg()) : ""}</aside></div>`;
}
function bPrep(sid, n){
  const s = STORIES[sid], c = s && s.chapters.find(x => x.n === n);
  if (!c) return `<div class="center card"><p class="lead">이 장을 못 찾았어요</p><a class="btn" href="#b">이야기</a></div>`;
  if (c.status === "done") { const p = PLAYS[c.pid]; return `<div class="center stack"><section class="card stack tight"><span class="pill ok">${c.n}장 끝 · ${(t => sx(t.total, t.max))(chScore(c))}${c.via === "voice" ? " · 음성" : ""}</span><h2 class="lead">${esc(c.title)}</h2>${c.summary ? `<p class="sub">${esc(c.summary)}</p>` : ""}${c.carry ? `<div class="prev"><small>${esc((s.partner || {}).name || "상대")}가 기억할 것</small>${esc(c.carry)}</div>` : ""}
    <div class="btns">${p ? `<a class="btn" href="#b/p/${esc(p.id)}">장면 다시 보기</a>` : ""}${c.vid ? `<a class="btn" href="#b/voice/${esc(c.vid)}">음성 결산 보기</a>` : ""}<a class="btn pri" href="#b">이야기로</a></div></section></div>`; }
  const N = chapterNeeds(c), weak = N.filter(x => x.st === "연습 필요" || x.st === "처음"), prev = s.chapters.find(x => x.n === n - 1);
  const intro = `${c.n}장 「${c.title}」 — ${c.situation || ""} ${weak.length ? `${weak.map(x => "「" + x.w.name + "」").join(" · ")}은 아직 ${weak[0].st === "처음" ? "안 해 봤어요" : "약했어요"}. 먼저 3분짜리 하나 하고 갈까요?` : "필요한 기술은 다 해 봤어요. 바로 가도 돼요."}`;
  return `<div class="three">${bLeft(s)}<div class="stack bmain center" style="margin:0"><span class="tiny accent">${c.n}장 전에 코치와 상의</span><h2 class="lead">이번 장, 이렇게 준비할까요?</h2>
    <div class="bubble coach"><span class="av" aria-hidden="true">코</span><p>${esc(intro)}</p></div>
    <div class="stack tight">${weak.slice(0, 2).map(x => `<button type="button" class="pickcard" data-v3quick="${esc(x.w.id)}"><span class="n" aria-hidden="true">${areaIcon(areaOf(x.w.area))}</span><span class="tx"><b>${esc(x.w.name)} · 3분</b><span>${esc((areaOf(x.w.area) || {}).name || "")} · 짧은 장면 2턴 · ${esc(x.st)}</span></span><span class="go">›</span></button>`).join("")}
      <button type="button" class="pickcard" data-v3ch="${c.n}" data-v3sid="${esc(s.id)}"><span class="n" aria-hidden="true">▶</span><span class="tx"><b>바로 ${c.n}장으로</b><span>준비 없이 해 보고 채점에서 배우기 · ${c.turns || 4}턴</span></span><span class="go">›</span></button></div>
    <details class="more"><summary>${esc((s.partner || {}).name || "상대")} 다시 보기</summary><p class="small">${esc((s.partner || {}).about || "첫 장에서 정해져요.")}</p>${s.chapters.filter(x => x.status === "done" && x.carry).map(x => `<p class="small"><b>${x.n}장</b> ${esc(x.carry)}</p>`).join("")}</details>
    ${prev && prev.pid ? `<a class="small" href="#b/p/${esc(prev.pid)}">${prev.n}장 복기 보기 →</a>` : ""}
    <button type="button" class="btn" data-v3sheet="voice">🎙 이 장을 음성으로 (ChatGPT · Claude)</button></div><aside class="side">${WIDE.matches ? WT.slot("prep-" + sid + "-" + n, coachCfg()) : ""}</aside></div>`;
}
function bGym(){
  const s = curStory(), nx = s && s.chapters.find(c => c.status === "open"), need = nx ? (nx.skills || []) : [];
  const order = areas().slice().sort((a, b) => (need.some(k => (wikiOf(k) || {}).area === b.id) ? 1 : 0) - (need.some(k => (wikiOf(k) || {}).area === a.id) ? 1 : 0));
  return `<div class="stack"><h2 class="lead">훈련장</h2><p class="sub">네 영역 · ${nx ? `다음 장(${nx.n}장)에 필요한 기술이 먼저 보여요` : "약한 것부터"}. 방향을 누르면 장면을 골라요, ▶ 은 바로 3분 장면.</p>
    ${quick7("b")}${libTeaser("b")}<h3 class="sec-t">기술별 · 네 영역</h3><div class="gym">${order.map(a => { const nk = need.filter(k => (wikiOf(k) || {}).area === a.id), R = recommend(a.id), st = areaStats(a.id), top = (nk[0] && wikiOf(nk[0])) || (R[0] && R[0].w);
      return `<section class="card gcard ${tone(a.id)}"><div class="row"><span class="wic" aria-hidden="true">${areaIcon(a)}</span><b>${esc(a.name)}</b><span class="sp"></span><span class="tiny muted">${st.n}번${st.pct != null ? " · " + st.pct + "%" : ""}</span></div>
        ${nk.length ? `<p class="tag accent-t">${nx.n}장에 필요 · ${nk.map(k => esc(wikiOf(k).name)).join(" · ")}</p>` : ""}
        <div class="chips" role="group" aria-label="${esc(a.name)} 훈련 방향">${dirsIn(a.id).map(d => `<a class="chip sm" href="#b/dir/${esc(d.id)}" style="text-decoration:none">${esc(d.name.split(" — ")[0])}${(d.items || []).length > 1 ? ` <span class="num">+${d.items.length - 1}</span>` : ""}</a>`).join("")}</div>
        ${top ? `<button type="button" class="btn pri sm" data-v3quick="${esc(top.id)}">▶ ${esc(top.name)} · 3분</button>` : ""}</section>`; }).join("")}</div></div>`;
}
