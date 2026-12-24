/* 큰바위 훈련기 7판 (2026-12-18) — 영역 목차가 중심인 첫 화면 · 상황 바로 답하기 · 실전으로 가져오기 · 모의고사 · ★ 내 것 · 체득 점수.
   동선: 첫 화면 네 영역 → 방향(#<v>/dir/<id> — 핵심 · 교과서 · 상세 위키) → 관련 상황(#<v>/sit/<상황>/<기술>) → 그 화면 맨 위 「바로 답하기」.
   방법 고르기(따라 하기 · 비교 · 반복 · 상황극 · 음성)는 지우지 않고 「다른 연습 방법」에 접는다(6판 기록 · 채점 그대로).
   기록: br.mock/<id> 모의고사 한 번 = 문제 목록(상황 · 기술 · 영역)과 답한 연습 id. 답과 채점은 br.play(mode write, mock 표시)에 그대로 쌓여 체득 · 추천에도 들어간다.
   ★ br.fav/main ids — 위키 id(그대로) · "dir:<방향>" · "sit:<상황>/<기술>" · "bk:<교과서 장>". 좋은 답 ★ 은 답마다 br.fav/g_<키>(따로 · 답 글 그대로 — 아래 「좋은 답 ★」).
   체득 점수 — 혼자(예시 · 힌트를 보지 않고 · 고를 말을 그대로 고르지 않은) 첫 시도의 행동 채점만, 방향마다 최근 5번. 근거 없으면 「미측정」. */
let MOCKS = {};
const M7N = 5;
const mockList = () => Object.values(MOCKS).filter(m => m && m.id && Array.isArray(m.qs)).sort((a, b) => String(b.at || "").localeCompare(String(a.at || "")));
const mockSave = m => { m.updatedAt = nowIso(); MOCKS[m.id] = m; return put("br.mock/" + m.id, m); };
const short7 = w => String((w && w.name) || "").split(" — ")[0];

/* ── 체득 점수 ── */
const dirKey7 = wid => { const w = baseSkill(wid) || wikiOf(wid), d = w && dirOfWiki(w); return d ? d.id : ""; };
let M7C = { k: "", v: null };
const voiceHelped = im => !!im.sawAnswer || (im.turns || []).some(t => (t.help || "").trim());
const turnHelped = (p, tu) => !!tu.sawAnswer || p.mode === "learn" || (p.help || []).some(h => h !== PEEK);
function m7Attempts(){
  const P = playList(), V = voiceList(), k = P.length + ":" + V.length + ":" + P.map(p => p.updatedAt || "").sort().slice(-1)[0] + ":" + V.map(x => x.updatedAt || "").sort().slice(-1)[0] + ":" + (v3().version || "");
  if (M7C.k === k && M7C.v) return M7C.v;
  const A = [];
  const add = (src, items, rub, base) => { const G = {}; (items || []).forEach(i => { const r = (rub || []).find(x => x.k === i.k); if (!r || i.pts == null) return; const d = dirKey7(r.wid); if (!d) return;
    const g = G[d] || (G[d] = Object.assign({ dir: d, area: (dirOf(d) || {}).area || r.area, pts: 0, max: 0, rows: [] }, base)); g.pts += i.pts; g.max += 2; g.rows.push({ label: r.label, pts: i.pts, ev: i.ev || "", why: i.why || "" }); });
    Object.values(G).forEach(g => A.push(g)); };
  P.forEach(p => { if (p.mode === "judge") return; (p.turns || []).forEach((tu, ti) => { const tr = (tu.tries || [])[0]; if (!tr || !tr.sc) return;
    const solo = !turnHelped(p, tu) && !(tr.say && (tu.options || []).includes(tr.say));   /* 고를 말을 그대로 고른 답 · 예시 · 힌트를 본 답은 도움 */
    add("play", trItems(p, tr), p.rubric, { key: "p:" + p.id + ":" + ti, pid: p.id, ti, at: tr.at || p.startedAt, solo, mock: !!p.mock, title: (p.scene || {}).title || "", sit: p.sit || "", mode: p.mode || (p.story ? "chapter" : "play"), say: tr.say || "" }); }); });
  V.forEach(x => (x.imports || []).forEach((im, j) => add("voice", imItems(x, im), x.rubric, { key: "v:" + x.id + ":" + j, vid: x.id, ti: j, at: im.at || x.createdAt, solo: !voiceHelped(im), title: x.title || "음성", mode: "voice", say: ((im.turns || [])[0] || {}).me || "" })));
  A.sort((a, b) => String(b.at || "").localeCompare(String(a.at || "")));
  M7C = { k, v: A }; return A;
}
function m7Dir(did){
  const L = m7Attempts().filter(a => a.dir === did), S = L.filter(a => a.solo), top = S.slice(0, M7N);
  let t = 0, m = 0; top.forEach(a => { t += a.pts; m += a.max; });
  return { pct: m ? Math.round(t / m * 100) : null, n: S.length, used: top.length, items: top.reduce((s, a) => s + a.rows.length, 0), help: L.length - S.length, last: (L[0] || {}).at || "", top, all: L };
}
/* 횟수는 고유 시도로 — 한 답이 여러 방향 항목으로 채점돼도 영역 · 전체에선 한 번(점수 평균은 방향마다 그대로) */
const uniq7 = (L, solo) => new Set(L.filter(a => !!a.solo === solo).map(a => a.key)).size;
function m7Area(aid){
  const D = dirsIn(aid).map(d => ({ d, m: m7Dir(d.id) })), M = D.filter(o => o.m.pct != null), all = [].concat(...D.map(o => o.m.all));
  return { pct: M.length ? Math.round(M.reduce((s, o) => s + o.m.pct, 0) / M.length) : null, k: M.length, N: D.length, n: uniq7(all, true), help: uniq7(all, false), D };
}
function m7All(){
  const A = areas().map(a => ({ a, m: m7Area(a.id) })), M = A.filter(o => o.m.pct != null), ds = new Set([].concat(...areas().map(a => dirsIn(a.id).map(d => d.id)))), all = m7Attempts().filter(a => ds.has(a.dir));
  return { pct: M.length ? Math.round(M.reduce((s, o) => s + o.m.pct, 0) / M.length) : null, k: M.length, N: A.length, n: uniq7(all, true), help: uniq7(all, false), A };
}
const pctRing7 = p => p == null ? ring(0, 0, true) : `<div class="ring big" style="--p:${p}" role="img" aria-label="체득 ${p}%"><span class="num">${p}<small>%</small></span></div>`;
const m7Word = p => p == null ? "미측정" : p >= 75 ? "몸에 붙음" : p >= 45 ? "익히는 중" : "아직 낯섦";
const m7Tone = p => p == null ? "na" : p >= 75 ? "ok" : p >= 45 ? "mid" : "low";
function m7Chip(m){   /* 방향 · 영역 · 전체 공통 — 미측정은 숫자 없이 */
  if (m.pct == null) return `<span class="m7 na">${m.help ? `미측정 · 도움만 ${m.help}` : "미측정"}</span>`;
  return `<span class="m7 ${m7Tone(m.pct)}">${m.pct}%<span class="tiny"> · ${m.n}번${m.n < 3 ? " · 근거 적음" : ""}</span></span>`;
}

/* ── 첫 화면 영역 목차 · 위치 기억(접기) ── */
const keepOpen = (k, dflt) => { const o = lsGet("br.v7open", {}) || {}; return (k in o ? o[k] : dflt) ? " open" : ""; };
document.addEventListener("toggle", e => { const d = e.target; if (!d || !d.dataset || !d.dataset.keep || d.dataset.v7peek) return; const o = lsGet("br.v7open", {}) || {}; o[d.dataset.keep] = d.open; lsPut("br.v7open", o); }, true);
function areaToc(v, a, open){
  const D = dirsIn(a.id), M = m7Area(a.id), R = recommend(a.id)[0], rd = R && dirOfWiki(R.w);
  return `<section class="tile toc ${tone(a.id)}"><details data-keep="home:${esc(a.id)}"${keepOpen("home:" + a.id, open)}><summary><span class="wic" aria-hidden="true">${areaIcon(a)}</span><span class="tx"><b>${esc(a.name)}</b><span class="tiny muted">방향 ${D.length} · 측정 ${M.k}/${M.N}</span></span>${m7Chip(M)}</summary>
    <div class="trows">${D.map(d => { const m = m7Dir(d.id); return `<a class="trow" href="#${v}/dir/${esc(d.id)}"><span class="tx"><b>${esc(d.name.split(" — ")[0])}${isFav("dir:" + d.id) ? " ★" : ""}${rd && rd.id === d.id ? ` <span class="pill me">추천</span>` : ""}</b><span class="tiny muted">${esc(d.one || (d.name.split(" — ")[1] || ""))}</span></span>${m7Chip(m)}<span class="go" aria-hidden="true">›</span></a>`; }).join("")}</div>
    <a class="small" href="#${v}/plan/${esc(a.id)}">코치와 상의해서 고르기 ›</a></details></section>`;
}
function quick7(v){
  const T = m7All(), live = mockList().find(m => m.qs.some(q => !q.pid && !q.skip)), ng = goodList().length, nf = Object.keys((FAV && FAV.ids) || {}).length + ng;
  return `<div class="quick7"><a class="q7" href="#${v}/score"><span class="tiny muted">체득 점수</span><b>${T.pct == null ? "미측정" : T.pct + "%"}</b><span class="tiny muted">${T.pct == null ? "혼자 답하면 생겨요" : `영역 ${T.k}/${T.N} · ${T.n}번`}</span></a>
    <a class="q7" href="#${v}/mock${live ? "/" + esc(live.id) : ""}"><span class="tiny muted">모의고사</span><b>${live ? "이어서" : "📝 풀기"}</b><span class="tiny muted">${live ? `${live.qs.filter(q => q.pid || q.skip).length}/${live.qs.length}` : "배운 영역 고르게"}</span></a>
    <a class="q7" href="#${v}/fav"><span class="tiny muted">★ 내 것</span><b>${nf}개</b><span class="tiny muted">${ng ? `좋은 답 ${ng} · ` : ""}정보 · 방향 · 상황</span></a></div>`;
}

/* ── 상황 바로 답하기 (#<v>/sit/<상황>/<기술> 맨 위) ── */
const ansKey = (id, w) => "br.v7a." + id + "." + (w || "0");
function sitDirect(v, x, sw, embed){   /* embed — 기술 화면 「지금 연습」 안: 그 칸 제목이 있으니 「바로 답하기」 제목 줄은 뺀다(답 칸이 첫 화면에 들어오게) */
  const chan = chanOf(x.category), R = sitRubric(x, chan, sw);
  if (sw && !sitFits(x, sw)) return "";
  if (!R.length) return `<p class="tiny muted">이 상황엔 이 채널에서 채점할 기준이 없어요 — 다른 상황을 골라요.</p>`;
  const L = sitStats(x.id).live;
  if (L && L.state !== "turn" && L.state !== "scored") return `<section class="card stack tight direct"><h3 class="sec-t">바로 답하기</h3><p class="small">${L.state === "wait" ? "보낸 답을 채점하는 중이에요." : "하던 연습이 있어요."}</p><a class="btn pri" href="#${v}/p/${esc(L.id)}">그 화면 보기 ›</a></section>`;
  if (!x.opening) return `<section class="card stack tight direct"><h3 class="sec-t">바로 답하기</h3><p class="small">이 상황은 상대 첫 말이 정해져 있지 않아요 — 코치가 첫 말을 만들면 바로 답해요.</p><button type="button" class="btn pri" data-v4go="${esc(x.id)}" data-v4mode="write"${sw ? ` data-v4w="${esc(sw)}"` : ""}>▶ 첫 말 받고 답하기</button></section>`;
  const k = ansKey(x.id, sw), nb = rubBody(R, chan), nv = rubVoice(R, chan), chat = chan === "chat";
  return `${peekBox(v, { x, wid: sw || (x.skills || []).find(wikiOf) || "", part: "ans" })}<section class="card stack tight direct" ${embed ? `aria-label="바로 답하기"` : `aria-labelledby="v7-dq"`}>${embed ? "" : `<h3 class="sec-t" id="v7-dq">바로 답하기 <span class="tiny muted">힌트 없이 내 말로 · 막히면 💡</span></h3>`}
    <label class="lb" for="v7-say">${chat ? "보낼 답" : "내 말"}${!chat && chan !== "phone" ? ` <span class="tiny muted">· 말 없이 행동만 했다면 비워요</span>` : ""}</label>
    <textarea class="in" id="v7-say" data-draft="${esc(k)}" style="min-height:72px" placeholder="${chat ? "보낼 메시지를 그대로 써요" : "소리 내어 말해 보고 그대로 적어요"}"></textarea>
    ${dictBtn("data-v7dict")}
    ${chat ? "" : nv ? `<label class="lb" for="v7-body">내 목소리 · 쉼 <span class="pill me">채점해요</span></label><input class="in" id="v7-body" data-draft="${esc(k)}.b" placeholder="예: 평소 속도로 · 한 박자 쉬고">`
      : chan === "phone" ? "" : `<label class="lb" for="v7-body">내가 한 행동 · 몸짓 ${nb ? `<span class="pill me">채점해요</span>` : `<span class="tiny muted">선택</span>`}</label><input class="in" id="v7-body" data-draft="${esc(k)}.b" placeholder="예: 휴대폰을 내려놓고 몸을 상대 쪽으로 돌림">`}
    <button type="button" class="btn pri big" data-v7ans="${esc(x.id)}" data-v7w="${esc(sw || "")}">이걸로 답하기 · 채점</button>
    <p class="tiny muted">${embed ? "힌트 없이 내 말로 · 답이 궁금하면 위 💡 · " : ""}쓰는 글은 이 기기에 바로 저장돼요 — 위키 · 교과서에 갔다 와도 그대로예요.</p></section>`;
}
/* ── 기술 화면 「지금 연습」 (#<v>/dir/<id> 제목 카드 바로 아래, 2026-12-19 「정보만 있고 연습할 칸이 없다」) ──
   이 기술 상황 하나의 맥락 + 「바로 답하기」(sitDirect — 상황 화면과 같은 칸 · 같은 채점)를 눌러 들어가지 않고 그대로 편다.
   고르는 순서는 무작위 없이(다시 그려도 같은 상황 · 쓰던 글 유지): 「다른 상황」으로 고른 것(그 뒤 새 기록이 없을 때만) → 안 푼 것 → 배우기 · 단계 없음 · 새 문제 · 상황극 차례(새 문제는 배운 뒤에 남게) → 연습이 적은 것. */
const dpKey = wid => "br.v7dp." + wid;
function dirSits(w){
  const L = techPool(w.id), n = x => sitStats(x.id).n, st = { learn: 0, check: 2, play: 3 };
  return L.map((x, i) => ({ x, i, k: [solved(x.id) ? 1 : 0, x.stage in st ? st[x.stage] : 1, n(x)] })).sort((a, b) => a.k[0] - b.k[0] || a.k[1] - b.k[1] || a.k[2] - b.k[2] || a.i - b.i).map(o => o.x);
}
function dirSit(w){
  const L = dirSits(w), s = lsGet(dpKey(w.id), null), keep = s && L.find(x => x.id === s.id && sitStats(x.id).n === s.n);
  return keep || L[0] || null;
}
function dirPractice(v, w){
  const L = dirSits(w), x = dirSit(w);
  if (!x) return `<section class="card stack tight prac7" id="v7-prac"><h3 class="sec-t">✍️ 지금 연습</h3><p class="small">이 기술엔 바로 답할 상황이 아직 없어요 — 코치가 장면을 만들면 바로 답해요.</p><button type="button" class="btn pri" data-v7dmore>코치가 만든 장면으로 연습 ›</button></section>`;
  const canL = L.some(y => POOL5.learn(y, w)), g = sitGoal(x, w.id);   /* 목표 줄은 이 상황만의 목표일 때만 — 기술 목표는 바로 아래 핵심 정보에 있다 */
  return `<section class="stack tight prac7" id="v7-prac" aria-labelledby="v7-prac-t"><div class="row"><h3 class="sec-t" id="v7-prac-t">✍️ 지금 연습</h3><span class="sp"></span>${L.length > 1 ? `<button type="button" class="btn sm" data-v7dnext="${esc(w.id)}">다른 상황 ↻</button>` : ""}</div>
    <p class="prac7-t"><b>${esc(x.title)}</b> <span class="tiny muted">${catIcon(x.category)} ${esc(x.category)} · 상황 ${L.indexOf(x) + 1}/${L.length}</span></p>${sitCtx(x, g && g !== w.goal ? g : "")}${(d => d + peekRest(v, d, { x, wid: w.id }))(sitDirect(v, x, w.id, true))}${chatBar(v, x, w.id)}
    <div class="btns">${canL ? `<button type="button" class="btn sm" data-v5t="${esc(w.id)}" data-v5m="learn">👀 예시 보고 따라 하기</button>` : ""}<a class="btn sm" href="#${v}/sit/${encodeURIComponent(x.id)}/${encodeURIComponent(w.id)}">이 상황 자세히 ›</a></div></section>`;
}
function dirNext(wid){
  const w = wikiOf(wid); if (!w) return;
  const L = dirSits(w), cur = dirSit(w), n = L[(L.indexOf(cur) + 1) % L.length];
  if (n) lsPut(dpKey(w.id), { id: n.id, n: sitStats(n.id).n });
  render();
}
function directAnswer(v, id, wid){
  const x = sitOf(id); if (!x) { toast("이 상황을 못 찾았어요"); return; }
  const chan = chanOf(x.category), R = sitRubric(x, chan, wid), ta = document.getElementById("v7-say"), bi = document.getElementById("v7-body");
  const say = ta ? ta.value.trim() : "", body = bi ? bi.value.trim() : "";
  if (!say && !(body && chan === "face")) { toast(chat7(chan)); if (ta) ta.focus(); return; }
  if (rubBody(R, chan) && !body) { toast("몸짓도 보는 상황이에요 — 내가 한 행동을 적어 주세요(말 없이 한 동작도)"); if (bi) bi.focus(); return; }
  const mode = x.stage === "check" ? "check" : "write", sw = sitWid(x, wid), L = sitStats(id).live;
  if (L && L.mode === mode && (L.wsel || "") === sw && L.state === "scored") finishLocal(L);   /* 채점 끝난 지난 답은 닫고 새 기록으로 */
  const p = startSit(v, id, mode, { wid, noMove: true }); if (!p) return;
  const tu = p.turns[p.turns.length - 1];
  if (p.state !== "turn" || !tu || tu.tries.length) { toast("하던 연습이 있어 그 화면으로 왔어요 — 쓴 답은 상황 화면에 그대로 있어요"); return; }
  try { localStorage.removeItem(ansKey(id, wid)); localStorage.removeItem(ansKey(id, wid) + ".b"); } catch (e) {}
  submitTry(p, { say, body });
}
const chat7 = chan => chan === "chat" ? "보낼 답을 써 주세요" : chan === "phone" ? "할 말을 써 주세요" : "말이나 행동 중 하나는 적어 주세요";

/* ── 실전으로 가져오기 — 모든 상황 · 연습 · 모의고사 답에서 ── */
function realOf7(sid, wid){ const wk = weekKey(); return realList().find(r => r.week === wk && r.status === "planned" && (sid ? r.sit === sid : !r.sit && r.wid === wid)); }
function realBtn7(sid, wid, pid){
  const r = realOf7(sid, wid);
  return r ? `<a class="btn sm" href="#real/${esc(r.id)}">⚑ 이번 주 실전에 있음</a>` : `<button type="button" class="btn sm" data-v7real="${esc(sid || "")}" data-v7w="${esc(wid || "")}"${pid ? ` data-v7p="${esc(pid)}"` : ""}>⚑ 실전으로 가져오기</button>`;
}
function realFrom7(sid, wid, pid){
  if (!LIVE.real) { toast("실전 목록을 아직 못 읽었어요 — 잠깐 뒤 다시 눌러 주세요"); return; }
  if (realOf7(sid, wid)) { toast("이번 주 실전에 이미 있어요"); render(); return; }
  const x = sid && sitOf(sid), w = wikiOf(x ? sitWid(x, wid) || (x.skills || []).find(wikiOf) : wid) || {};
  if (!x && !w.id) { toast("가져올 상황을 못 찾았어요"); return; }
  const p = pid && PLAYS[pid], tr = p && pickTry((p.turns || [])[0]), e = weekStart(); e.setDate(e.getDate() + 6);
  const text = x ? `「${x.title}」 같은 순간이 오면 — ${short7(w) || "연습한 대로"}${w.goal ? ": " + w.goal : ""}` : `「${short7(w)}」 한 번 써 보기${w.goal ? " — " + w.goal : ""}`;
  const r = { id: uid(), skill: "", area: w.area || (x ? sitArea(x) : ""), wid: w.id || "", sit: sid || "", text, where: x ? `${x.category} · ${String(x.context || "").slice(0, 60)}` : "생활 속 비슷한 자리", why: tr && tr.say ? `연습에서 한 내 말: 「${String(tr.say).slice(0, 80)}」${(tr.sc || {}).change ? " · 바꿀 것 " + tr.sc.change : ""}` : x ? "상황 연습에서 가져옴" : "모의고사 약점에서 가져옴",
    due: dayKey(e), status: "planned", at: nowIso(), week: weekKey() };
  saveReal(r); toast("이번 주 실전에 넣었어요 — 실제로 해 보고 「실전」에서 복기해요"); render();
}

/* ── ★ 내 것 (#<v>/fav) — 필요한 정보 · 훈련 방향 · 상황을 모아 바로 연습 ── */
function favStar7(key, label){ const on = isFav(key); return `<button type="button" class="btn sm star" data-v3fav="${esc(key)}" aria-pressed="${on}" aria-label="${esc(label || "")} ★ ${on ? "빼기" : "넣기"}">${on ? "★ 내 것" : "☆ 내 것"}</button>`; }
/* 연습할 기술 — 그 기술에 바로 답할 상황이 없으면(응용 위키 · 교과서 장) 위 기술(baseSkill)로 잇는다. via = 원래 고른 것(화면에 「무엇으로 연습하는지」 같이 보인다) */
function practiceOf(wid){
  if (wid && techPool(wid).length) return { wid, via: "" };
  const b = baseSkill(wid); if (b && b.id !== wid && techPool(b.id).length) return { wid: b.id, via: wid };
  return { wid: "", via: wid || "" };
}
function chapDrill(c){   /* 교과서 장 — 연결된 기술 중 바로 답할 수 있는 첫 기술(응용이면 그 위 기술) */
  const ids = (c.drillIds || []).filter(wikiOf); for (const k of ids) { const d = practiceOf(k); if (d.wid) return Object.assign(d, { via: d.via || "" , from: k }); }
  return { wid: "", via: ids[0] || "", from: ids[0] || "" };
}
const via7 = d => d.via && d.via !== d.wid && wikiOf(d.via) ? `「${short7(wikiOf(d.via))}」은 바로 답할 상황이 없어 기본 기술 「${short7(wikiOf(d.wid))}」로 연습해요` : "";
const goLbl7 = d => d.wid ? `▶ 바로 연습${d.via ? " · " + short7(wikiOf(d.wid)) : ""}` : "";
function favGo7(v, wid){   /* 방향 · 기술 · 응용 · 교과서 ★ → 안 푼 상황으로 바로 답하기(응용은 위 기술로 · 없으면 기술 화면) */
  const d = practiceOf(wid), t = d.wid, x = t && (techPick(t, "check") || techPick(t, "write"));
  if (x) { if (d.via) toast(via7(d)); location.hash = "#" + v + "/sit/" + encodeURIComponent(x.id) + "/" + encodeURIComponent(t); return; }
  const dd = dirOfWiki(baseSkill(wid) || wikiOf(wid)); toast("이 기술에 바로 답할 상황이 아직 없어요 — 기술 화면에서 코치가 장면을 만들어요"); if (dd) location.hash = "#" + v + "/dir/" + dd.id;
}
function favView(v){
  const ids = Object.entries((FAV && FAV.ids) || {}).sort((a, b) => String(b[1]).localeCompare(String(a[1]))).map(e => e[0]);
  const dirs = [], sits = [], info = [];
  ids.forEach(k => { if (k.startsWith("dir:")) { const d = dirOf(k.slice(4)); if (d) dirs.push({ k, d }); }
    else if (k.startsWith("sit:")) { const [s, w] = k.slice(4).split("/"), x = sitOf(s); if (x) sits.push({ k, x, w }); }
    else if (k.startsWith("bk:")) { const c = chapOf(k.slice(3)); if (c) info.push({ k, c }); }
    else if (wikiOf(k)) info.push({ k, w: wikiOf(k) }); });
  const rm = (k, n) => `<button type="button" class="star" data-v3fav="${esc(k)}" aria-pressed="true" aria-label="${esc(n)} ★ 빼기">★</button>`;
  const sec = (t, n, h, empty) => `<section class="card stack tight"><h3 class="sec-t">${t} <span class="tiny muted">${n}</span></h3>${n ? `<div class="list">${h}</div>` : `<p class="sub">${empty}</p>`}</section>`;
  const GL = goodList(), reopen = g => sitOf(g.sit) ? `#${v}/sit/${encodeURIComponent(g.sit)}${g.wid ? "/" + encodeURIComponent(g.wid) : ""}` : g.pid && PLAYS[g.pid] ? `#${v}/p/${encodeURIComponent(g.pid)}` : "";
  const goodSec = sec("좋은 답", GL.length, GL.map(g => { const x = sitOf(g.sit), h = reopen(g), w = wikiOf(g.wid), pl = g.turn > 1 && g.pid && PLAYS[g.pid] && sitOf(g.sit);
    return `<div class="li fav7 good7li"><div class="tx"><b class="exg">✓ ${esc(g.text)}</b>
      <span>${x ? catIcon(x.category) + " " : ""}${esc((x && x.title) || g.title || "상황")}${g.turn > 1 ? ` · ${g.turn}번째 턴` : ""} · ${esc((w && short7(w)) || g.tech || "기술")} · ${esc(GOODSRC[g.src] || "답")}</span>
      ${g.them ? `<span>상대: 「${esc(g.them)}」</span>` : ""}${g.mine ? `<span class="tiny">내 원래 답 · 「${esc(g.mine)}」</span>` : ""}${g.why ? `<span class="tiny">${g.src === "edit" ? "고친 까닭" : "왜 좋은지"} · ${esc(g.why)}</span>` : ""}${pl ? `<a class="tiny" href="#${v}/p/${encodeURIComponent(g.pid)}">그 연습 보기 ›</a>` : ""}</div>
      ${h ? `<a class="btn sm pri" href="${h}">▶ 문제 다시 열기</a>` : `<span class="tiny muted">문제를 못 찾았어요 — 답은 그대로 남아요</span>`}<button type="button" class="star" data-v7goodrm="${esc(g.key)}" aria-pressed="true" aria-label="${esc(g.text.slice(0, 30))} ★ 좋은 답에서 빼기">★</button></div>`; }).join(""), "문제의 「💡 최적의 답 보기」에서 마음에 드는 답 옆 ☆ 을 누르면 여기 모여요.");
  return `<div class="center stack"><h2 class="lead">★ 내 것</h2><p class="sub">좋은 답 · 필요한 정보 · 훈련 방향 · 상황을 모아 두고 바로 연습해요. ☆ 은 답 옆 · 방향 · 상황 · 위키 · 교과서 화면 위쪽에 있어요.</p>
    ${goodSec}
    ${sec("훈련 방향", dirs.length, dirs.map(({ k, d }) => { const m = m7Dir(d.id), w0 = wikiOf(d.id) || wikiOf((d.items || [])[0]);
      return `<div class="li fav7"><a class="tx" href="#${v}/dir/${esc(d.id)}"><b>${esc(d.name.split(" — ")[0])}</b><span>${esc((areaOf(d.area) || {}).name || "")} · ${m.pct == null ? "미측정" : "체득 " + m.pct + "%"}</span></a>${w0 ? `<button type="button" class="btn sm pri" data-v7fgo="${esc(w0.id)}">▶ 바로 연습</button>` : ""}${rm(k, d.name)}</div>`; }).join(""), "방향 화면의 ☆ 을 누르면 여기 모여요.")}
    ${sec("상황", sits.length, sits.map(({ k, x, w }) => `<div class="li fav7"><a class="tx" href="#${v}/sit/${encodeURIComponent(x.id)}${w ? "/" + encodeURIComponent(w) : ""}"><b>${catIcon(x.category)} ${esc(x.title)}</b><span>${esc(x.category)}${wikiOf(w) ? " · " + esc(short7(wikiOf(w))) : ""} · ${sitStats(x.id).n ? "기록 " + sitStats(x.id).n + "번" : "처음"}</span></a><a class="btn sm pri" href="#${v}/sit/${encodeURIComponent(x.id)}${w ? "/" + encodeURIComponent(w) : ""}">▶ 바로 답하기</a>${rm(k, x.title)}</div>`).join(""), "상황 화면의 ☆ 을 누르면 여기 모여요.")}
    ${sec("정보 · 위키 · 교과서", info.length, info.map(o => { const d = o.w ? practiceOf(o.w.id) : chapDrill(o.c.c), how = d.wid ? `<span class="tiny muted">연습 기술 · ${esc(short7(wikiOf(d.wid)))}${d.via ? ` <span class="pill dash">${o.w ? "응용 → 기본 기술" : "교과서 → 기본 기술"}</span>` : ""}</span>` : `<span class="tiny muted">바로 답할 상황 없음 — 기술 화면에서 코치 장면</span>`,
      go = d.wid ? `<button type="button" class="btn sm pri" data-v7fgo="${esc(d.from || o.w.id)}">${esc(goLbl7(d))}</button>` : "";
      return o.w ? `<div class="li fav7"><a class="tx" href="#${v}/wiki/${esc(o.w.id)}"><b>▤ ${esc(o.w.name)}</b><span>${esc((areaOf(o.w.area) || {}).name || "")} · ${esc(o.w.one || "")}</span>${how}</a>${go}${rm(o.k, o.w.name)}</div>`
        : `<div class="li fav7"><a class="tx" href="#${v}/book/${esc(o.c.u.id)}/${esc(o.c.c.id)}"><b>📘 ${esc(o.c.c.title)}</b><span>${esc(o.c.u.title)}</span>${how}</a>${go}${rm(o.k, o.c.c.title)}</div>`; }).join(""), "위키 · 교과서의 ☆ 을 누르면 여기 모여요.")}</div>`;
}

/* ── 체득 점수 (#<v>/score · #<v>/score/<방향>) ── */
function scoreView(v, did){
  if (did) { const d = dirOf(did); if (!d) return `<div class="center card stack tight"><p class="lead">이 방향을 못 찾았어요</p><a class="btn" href="#${v}/score">체득 점수</a></div>`;
    const m = m7Dir(did), A = areaOf(d.area);
    const row = a => `<li class="stack tight"><div class="row"><b class="small">${esc(md(a.at))} · ${esc(a.title || "장면")}</b><span class="sp"></span><span class="pill ${a.solo ? "ok" : "dash"}">${a.solo ? (a.mock ? "모의고사 · 혼자" : a.mode === "voice" ? "음성 · 혼자" : "혼자") : "도움"}</span><span class="num">${a.pts}/${a.max}</span></div>
      ${a.say ? `<p class="small">「${esc(a.say)}」</p>` : ""}<ul class="small">${a.rows.map(x => `<li>${x.pts}/2 · ${esc(x.label)}${x.ev ? ` <span class="tiny muted">근거 「${esc(x.ev)}」</span>` : ""}</li>`).join("")}</ul>${a.pid ? `<a class="small" href="#${v}/p/${esc(a.pid)}">그 연습 보기 ›</a>` : a.vid ? `<a class="small" href="#${v}/voice/${esc(a.vid)}">그 음성 결산 보기 ›</a>` : ""}</li>`;
    return `<div class="center stack"><section class="card stack tight whead ${tone(d.area)}"><span class="pill">${areaIcon(A)} ${esc(A ? A.name : "")} · 체득 근거</span><h2 class="lead">${esc(d.name.split(" — ")[0])}</h2>${m7Chip(m)}
      <p class="tiny muted">점수에 쓴 것: 혼자 첫 시도 최근 ${m.used}번(채점 항목 ${m.items}개)${m.n > m.used ? ` · 그 전 ${m.n - m.used}번은 기록만` : ""} · 도움 받은 시도 ${m.help}번은 따로(점수 안 넣음)</p>
      <div class="btns"><a class="btn pri" href="#${v}/dir/${esc(d.id)}">이 방향 연습 ›</a></div></section>
      ${m.top.length ? `<section class="card stack tight"><h3 class="sec-t">점수에 쓴 시도 ${m.top.length}</h3><ol class="turnlist">${m.top.map(row).join("")}</ol></section>` : `<p class="sub">아직 혼자 한 시도가 없어요 — 상황에서 「바로 답하기」나 모의고사로 생겨요.</p>`}
      ${m.all.length > m.top.length ? `<details class="more"><summary>나머지 기록 ${m.all.length - m.top.length} — 도움 받은 것 · 오래된 것</summary><ol class="turnlist">${m.all.filter(a => !m.top.includes(a)).slice(0, 30).map(row).join("")}</ol></details>` : ""}</div>`; }
  const T = m7All();
  return `<div class="center stack"><section class="card stack tight"><span class="tiny muted">체득 점수</span><div class="row" style="gap:16px;flex-wrap:nowrap">${pctRing7(T.pct)}<div><h2 class="lead">${T.pct == null ? "아직 미측정" : `전체 ${T.pct}% · ${m7Word(T.pct)}`}</h2><p class="tiny muted">측정된 영역 ${T.k}/${T.N} · 혼자 한 시도 ${T.n}번</p></div></div>
    <p class="tiny muted">어떻게 셈: 방향마다 예시 · 힌트를 보지 않고 고를 말도 그대로 고르지 않은 <b>첫 시도</b>의 행동 채점(근거 인용이 있는 항목만) 최근 ${M7N}번 → 영역은 측정된 방향의 평균, 전체는 측정된 영역의 평균. 혼자 한 시도가 없는 방향은 「미측정」으로 따로 둬요(0점이 아니에요). 다시 쓴 답 · 비교 고르기는 넣지 않아요.</p></section>
    ${T.A.map(({ a, m }) => `<section class="card stack tight ${tone(a.id)}"><details data-keep="score:${esc(a.id)}"${keepOpen("score:" + a.id, m.k > 0)}><summary class="row"><span class="wic" aria-hidden="true">${areaIcon(a)}</span><b>${esc(a.name)}</b><span class="sp"></span>${m7Chip(m)}</summary>
      <p class="tiny muted">측정된 방향 ${m.k}/${m.N}${m.help ? ` · 도움 받은 시도 ${m.help}번은 따로` : ""}</p>
      <div class="trows">${m.D.map(({ d, m: dm }) => `<a class="trow" href="#${v}/score/${esc(d.id)}"><span class="tx"><b>${esc(d.name.split(" — ")[0])}</b><span class="tiny muted">${dm.pct == null ? (dm.help ? `도움 받은 시도 ${dm.help}번 — 혼자 해 보면 측정돼요` : "아직 기록 없음") : `${m7Word(dm.pct)} · 근거 ${dm.used}번 · 마지막 ${md(dm.last)}`}</span></span>${m7Chip(dm)}<span class="go" aria-hidden="true">›</span></a>`).join("")}</div></details></section>`).join("")}
    <a class="btn pri" href="#${v}/mock">📝 모의고사로 고르게 재기</a></div>`;
}

/* ── 모의고사 (#<v>/mock · #<v>/mock/<id>) — 썸 시뮬 이야기와 따로. 배운 영역 상황을 고르게 돌아가며 ── */
function learnedTechs(){   /* 배운 기술 — 끝냈거나 채점받은 연습 · 음성 결산이 있는 기술(모의고사 답은 빼고) */
  const S = new Set();
  playList().forEach(p => { if (p.mock) return; const did = p.state === "done" || (p.turns || []).some(tu => (tu.tries || []).some(t => t.sc)); if (!did) return; [p.wsel].concat((p.focus || []).slice(0, 1)).forEach(k => { if (k && wikiOf(k)) S.add(k); }); });
  voiceList().forEach(x => { if ((x.imports || []).length) (x.focus || []).slice(0, 1).forEach(k => { if (wikiOf(k)) S.add(k); }); });
  return [...S];
}
function mockPool(aid){   /* 이 영역 배운 기술의 상황 — 응용 · 교과서처럼 바로 답할 상황이 없는 기술은 위 기술(practiceOf)로. 같은 상황 · 기술 쌍은 한 번 */
  const out = [], seen = new Set();
  learnedTechs().filter(k => (wikiOf(k) || {}).area === aid).forEach(k => { const d = practiceOf(k); if (!d.wid) return;
    techPool(d.wid).forEach(x => { const key = x.id + "|" + d.wid; if (seen.has(key)) return; seen.add(key); out.push({ x, wid: d.wid, via: d.via }); }); });
  return out;
}
const poolN = L => new Set(L.map(c => c.x.id)).size;   /* 고유 상황 수 */
function mockCap(){ const S = new Set(); areas().forEach(a => mockPool(a.id).forEach(c => S.add(c.x.id))); return S.size; }   /* 이번에 낼 수 있는 고유 문제 수(여러 영역 상황도 한 번) */
/* 문제 고르기 — 영역마다 고르게(나머지 한두 문제는 지금까지 모의고사에서 덜 나온 영역부터 · 누적 횟수) → 영역 안에선 덜 나온 기술 · 상황부터.
   같은 상황은 한 번만 · 한 영역 상황이 모자라면 그만큼 다른 영역에서 채운다 · 내는 순서는 영역이 번갈아 */
function mockPick(n){
  const lastSit = {}, lastTech = {}, lastArea = {}, cum = {};
  mockList().forEach(m => { const t = Date.parse(m.at) || 0; (m.qs || []).forEach(q => { lastSit[q.sit] = Math.max(lastSit[q.sit] || 0, t); lastTech[q.wid] = Math.max(lastTech[q.wid] || 0, t); lastArea[q.area] = Math.max(lastArea[q.area] || 0, t); if (q.skip !== "gone") cum[q.area] = (cum[q.area] || 0) + 1; }); });
  const A = areas().map(a => ({ a, pool: mockPool(a.id) })).filter(o => o.pool.length).sort((p, q) => (cum[p.a.id] || 0) - (cum[q.a.id] || 0) || (lastArea[p.a.id] || 0) - (lastArea[q.a.id] || 0) || areaIx(p.a.id) - areaIx(q.a.id));
  if (!A.length) return [];
  n = Math.min(n, mockCap());
  const took = new Set(), use = {}, got = {}, sel = {}, base = Math.floor(n / A.length), quota = {};
  A.forEach((o, i) => { quota[o.a.id] = base + (i < n - base * A.length ? 1 : 0); got[o.a.id] = 0; sel[o.a.id] = []; });
  const shared = (o, id) => A.filter(z => z !== o && got[z.a.id] < quota[z.a.id] && z.pool.some(c => c.x.id === id)).length;   /* 다른 영역도 아직 필요한 상황은 뒤로 — 그 영역 몫이 모자라지 않게 */
  const one = o => { const C = shuffle(o.pool.filter(c => !took.has(c.x.id))); if (!C.length) return false;
    C.sort((c, d) => shared(o, c.x.id) - shared(o, d.x.id) || (use[c.wid] || 0) - (use[d.wid] || 0) || (lastTech[c.wid] || 0) - (lastTech[d.wid] || 0) || (lastSit[c.x.id] || 0) - (lastSit[d.x.id] || 0) || (solved(c.x.id) ? 1 : 0) - (solved(d.x.id) ? 1 : 0));
    const c = C[0]; took.add(c.x.id); use[c.wid] = (use[c.wid] || 0) + 1; got[o.a.id]++; sel[o.a.id].push(c); return true; };
  let total = 0, moved = true;
  while (moved && total < n) { moved = false; for (const o of A) if (total < n && got[o.a.id] < quota[o.a.id] && one(o)) { total++; moved = true; } }   /* 몫만큼 돌아가며 */
  moved = true; while (moved && total < n) { moved = false; for (const o of A) if (total < n && one(o)) { total++; moved = true; } }   /* 모자란 몫은 남은 영역에서 */
  const qs = [], left = {}; A.forEach(o => { left[o.a.id] = sel[o.a.id].slice(); });
  while (qs.length < total) {   /* 남은 문제가 많은 영역부터 · 바로 앞과 다른 영역 */
    const prev = qs.length ? qs[qs.length - 1].area : "", L = A.filter(o => left[o.a.id].length).sort((p, q) => left[q.a.id].length - left[p.a.id].length), o = L.find(z => z.a.id !== prev) || L[0];
    const c = left[o.a.id].shift(); qs.push(Object.assign({ i: qs.length, sit: c.x.id, wid: c.wid, area: o.a.id, pid: "" }, c.via ? { via: c.via } : {}));
  }
  return qs;
}
function mockStart(v, n){
  if (!LIVE.mock) { toast("모의고사 기록을 아직 못 읽었어요 — 잠깐 뒤 다시 눌러 주세요"); return; }
  const live = mockList().find(m => m.qs.some(q => !q.pid && !q.skip)); if (live) { location.hash = "#" + v + "/mock/" + live.id; toast("풀던 모의고사가 있어요 — 이어서 해요"); return; }
  const qs = mockPick(n); if (!qs.length) { toast("아직 배운 기술이 없어요 — 영역에서 한 기술을 먼저 연습해요"); return; }
  if (qs.length < n) toast(`낼 수 있는 상황이 ${qs.length}개라 ${qs.length}문제로 내요`);
  const m = { id: uid(), v, at: nowIso(), n: qs.length, qs, untested: areas().filter(a => !qs.some(q => q.area === a.id)).map(a => a.id) };
  mockSave(m); location.hash = "#" + v + "/mock/" + m.id;
}
function mockAnswer(v, m, skip){
  const q = m.qs.find(z => !z.pid && !z.skip); if (!q) return;
  const k = "br.v7mk." + m.id + "." + q.i;
  if (skip) { q.skip = "skip"; mockSave(m); try { localStorage.removeItem(k); localStorage.removeItem(k + ".b"); } catch (e) {} render(); window.scrollTo(0, 0); return; }
  const x = sitOf(q.sit); if (!x) { q.skip = "gone"; mockSave(m); toast("이 상황이 자료에서 빠져 건너뛰었어요"); render(); return; }
  const chan = chanOf(x.category), R = sitRubric(x, chan, q.wid), ta = document.getElementById("m7-say"), bi = document.getElementById("m7-body");
  const say = ta ? ta.value.trim() : "", body = bi ? bi.value.trim() : "";
  if (!say && !(body && chan === "face")) { toast(chat7(chan)); if (ta) ta.focus(); return; }
  if (rubBody(R, chan) && !body) { toast("몸짓도 보는 문제예요 — 내가 한 행동을 적어 주세요(말 없이 한 동작도)"); if (bi) bi.focus(); return; }
  const p = startSit(v, q.sit, "write", { wid: q.wid, mock: m.id + "/" + q.i, stay: true, noMove: true }); if (!p) { q.skip = "gone"; mockSave(m); render(); return; }
  q.pid = p.id; q.at = nowIso(); mockSave(m);
  try { localStorage.removeItem(k); localStorage.removeItem(k + ".b"); } catch (e) {}
  submitTry(p, { say, body }); render(); window.scrollTo(0, 0);
}
const mockState = m => { const Q = m.qs.filter(q => q.pid), P = Q.map(q => PLAYS[q.pid]).filter(Boolean);
  return { left: m.qs.filter(q => !q.pid && !q.skip).length, wait: P.filter(p => p.state !== "done" && !(p.pend && p.pend.err)).length, err: P.filter(p => p.pend && p.pend.err), done: P.filter(p => p.state === "done") }; };
function mockSc(m){ let t = 0, x = 0; mockState(m).done.forEach(p => { const s = sumItems(trItems(p, (p.turns[0] || {}).tries ? p.turns[0].tries[0] : null)); t += s.total; x += s.max; }); return { total: t, max: x }; }
/* 문제마다 상태 — 채점됨 · 미측정(근거 있는 항목 없음) · 건너뜀 · 상황 빠짐 · 채점 오류 · 채점 중 */
const QST7 = { scored: ["채점됨", "ok"], na: ["미측정", "dash"], skip: ["건너뜀", "dash"], gone: ["상황 빠짐", "dash"], err: ["채점 오류", "dash"], wait: ["채점 중", ""] };
function qState7(q){ const p = q.pid && PLAYS[q.pid]; if (q.skip === "gone") return "gone"; if (q.skip || !p) return q.pid ? "wait" : "skip";
  if (p.pend && p.pend.err) return "err"; if (p.state !== "done") return "wait"; return sumItems(trItems(p, ((p.turns[0] || {}).tries || [])[0])).max ? "scored" : "na"; }
function mockTally(m){ const C = {}; m.qs.forEach(q => { const k = qState7(q); C[k] = (C[k] || 0) + 1; }); return C; }
function mockHome(v){
  const live = mockList().find(m => m.qs.some(q => !q.pid && !q.skip)), L = learnedTechs();
  const per = areas().map(a => { const P = mockPool(a.id); return { a, n: L.filter(k => (wikiOf(k) || {}).area === a.id).length, pool: poolN(P) }; });
  const ok = per.filter(o => o.pool).length, cap = mockCap();
  const n1 = Math.min(Math.max(4, ok), cap), n2 = Math.min(ok * 2 > 4 ? ok * 2 : 8, cap);   /* 버튼 수 = 실제로 낼 수 있는 고유 문제 수까지 · 같은 수 버튼은 하나만 */
  const btn = (n, pri) => `<button type="button" class="btn${pri ? " pri" : ""} big" data-v7mock="${n}">${n}문제${pri ? ` · 약 ${n * 2}분` : ""}</button>`;
  return `<div class="center stack"><section class="card stack tight"><span class="pill me">모의고사 · 썸 시뮬과 따로</span><h2 class="lead">배운 영역을 고르게 섞어 풀어요</h2>
    <p class="sub">배운 기술의 상황을 영역마다 돌아가며 내요 — 지금까지 덜 나온 영역 · 기술 · 상황이 먼저. 답과 교과서는 문제마다 펼쳐 볼 수 있어요. 펼쳐 본 문제는 결과에 표시돼요.</p>
    <div class="trows">${per.map(o => `<div class="trow"><span class="wic" aria-hidden="true">${areaIcon(o.a)}</span><span class="tx"><b>${esc(o.a.name)}</b><span class="tiny muted">${o.pool ? `배운 기술 ${o.n} · 낼 수 있는 상황 ${o.pool}` : o.n ? "배운 기술의 상황이 아직 없어요" : "아직 배운 기술 없음 — 문제 안 냄(미측정)"}</span></span></div>`).join("")}</div>
    ${live ? `<a class="btn pri big" href="#${v}/mock/${esc(live.id)}">풀던 것 이어서 · ${live.qs.filter(q => q.pid || q.skip).length}/${live.qs.length}</a>`
      : ok ? `<div class="btns">${btn(n1, true)}${n2 > n1 ? btn(n2, false) : ""}</div>${cap < 4 ? `<p class="tiny muted">지금 배운 기술로 낼 수 있는 상황이 ${cap}개라 ${cap}문제까지예요 — 다른 기술을 배우면 늘어요.</p>` : ""}`
      : `<p class="mark">아직 배운 기술이 없어요 — 첫 화면 영역에서 한 기술을 골라 상황 하나에 답해 보면 모의고사가 열려요.</p><a class="btn" href="#${v}">영역 목차</a>`}</section>
    ${mockList().filter(m => !m.qs.some(q => !q.pid && !q.skip)).length ? `<section class="card stack tight"><h3 class="sec-t">지난 모의고사</h3><div class="list">${mockList().filter(m => !m.qs.some(q => !q.pid && !q.skip)).slice(0, 12).map(m => { const s = mockSc(m), C = mockTally(m);
      return `<a class="li" href="#${v}/mock/${esc(m.id)}"><div class="tx"><b>${esc(md(m.at))} · ${m.qs.length}문제</b><span>${[...new Set(m.qs.map(q => (areaOf(q.area) || {}).name).filter(Boolean))].map(esc).join(" · ")}${C.wait ? " · 채점 중" : ""}${C.na ? ` · 미측정 ${C.na}` : ""}${C.skip ? ` · 건너뜀 ${C.skip}` : ""}${C.err ? ` · 오류 ${C.err}` : ""}</span></div><span class="mini num">${s.max ? sx(s.total, s.max) : C.wait ? "채점 중" : "미측정"}</span></a>`; }).join("")}</div></section>` : ""}</div>`;
}
function mockQ(v, m, q){
  const x = sitOf(q.sit), w = wikiOf(q.wid) || {}, A = areaOf(q.area); if (!x) return `<div class="center card stack tight"><p class="lead">이 문제 상황이 자료에서 빠졌어요</p><button type="button" class="btn pri" data-v7mskip>건너뛰기</button></div>`;
  const chan = chanOf(x.category), R = sitRubric(x, chan, q.wid), nb = rubBody(R, chan), nv = rubVoice(R, chan), k = "br.v7mk." + m.id + "." + q.i, chat = chan === "chat";
  const goal = sitGoal(x, sitWid(x, q.wid));   /* 상황 화면 · 연습 시작과 같은 목표 */
  const pre = x.before && x.before.length ? `<div class="ctx-r"><span class="ctx-k">앞 대화</span><div class="ctx-log${chat ? " kk" : ""}">${x.before.map(b => bub({ who: b.who === "나" ? "나" : "상대", text: b.text }, "상대")).join("")}</div></div>` : "";
  return `<div class="center stack"><div class="row"><span class="pill me">모의고사 ${q.i + 1}/${m.qs.length}</span><span class="pill ${tone(q.area)}">${areaIcon(A)} ${esc(A ? A.name : "")}</span><span class="pill">${catIcon(x.category)} ${esc(x.category)}</span></div>
    <span class="segs" aria-hidden="true">${m.qs.map(z => `<i class="${z.pid || z.skip ? "d" : z === q ? "n" : ""}"></i>`).join("")}</span>
    <section class="card stack tight"><h2 class="lead">${esc(x.title)}</h2>${goal ? `<p class="ctx-goal"><span class="ctx-k">목표</span>${esc(goal)}</p>` : ""}<p class="tiny muted">연습 기술 · ${esc(short7(w))}${q.via && wikiOf(q.via) ? ` — 배운 응용 「${esc(short7(wikiOf(q.via)))}」의 기본 기술` : ""}</p></section>
    <section class="ctx" aria-label="상황 맥락"><div class="ctx-r"><span class="ctx-k">무슨 일</span><p>${esc(x.context)}</p></div>${pre}<div class="ctx-r"><span class="ctx-k">${chat ? "지금 온 메시지" : "상대가 지금 한 말"}</span><p class="say4">“${esc(x.opening)}”</p></div></section>
    ${peekBox(v, { x, wid: sitWid(x, q.wid), part: "ans" })}<section class="card stack tight"><label class="lb" for="m7-say">${chat ? "보낼 답" : "내 말"} <span class="tiny muted">· 시험이에요 — 먼저 혼자, 채점은 다 푼 뒤에</span></label>
      <textarea class="in" id="m7-say" data-draft="${esc(k)}" style="min-height:80px" placeholder="${chat ? "보낼 메시지를 그대로 써요" : "소리 내어 말해 보고 그대로 적어요"}"></textarea>${dictBtn("data-m7dict")}
      ${chat ? "" : nv ? `<label class="lb" for="m7-body">내 목소리 · 쉼 <span class="pill me">채점해요</span></label><input class="in" id="m7-body" data-draft="${esc(k)}.b" placeholder="예: 평소 속도로 · 한 박자 쉬고">`
        : chan === "phone" ? "" : `<label class="lb" for="m7-body">내가 한 행동 · 몸짓 ${nb ? `<span class="pill me">채점해요</span>` : `<span class="tiny muted">선택</span>`}</label><input class="in" id="m7-body" data-draft="${esc(k)}.b" placeholder="예: 몸을 상대 쪽으로 돌리고 끄덕임">`}
      <div class="btns"><button type="button" class="btn pri big" data-v7mans>${q.i + 1 < m.qs.length ? "답하고 다음 문제 →" : "답하고 끝내기 · 결과 보기"}</button><button type="button" class="btn" data-v7mskip>건너뛰기</button></div>
      <p class="tiny muted">중간에 나가도 쓰던 답과 순서가 남아요 — 첫 화면 「모의고사 · 이어서」.</p></section>${peekBox(v, { x, wid: sitWid(x, q.wid), part: "book" })}${chatBar(v, x, q.wid, true)}</div>`;
}
function teachBody(v, wid){   /* 교과서 해설 — 그 기술 「쓰는 법」 절(정답 절 빼고) · 그 장으로 바로. 교과서 장이 없으면 위키의 원리 · 순서 */
  const H = howOf(wid), w = wikiOf(wid) || {};
  if (!H.length) return w.principle || (w.steps || []).length ? { t: "📘 해설 · " + short7(w) + " 쓰는 법", html: `${w.principle ? `<p class="small">${esc(w.principle)}</p>` : ""}${(w.steps || []).length ? `<ol class="small">${w.steps.map(s => `<li>${esc(s)}</li>`).join("")}</ol>` : ""}<a class="small" href="#${v}/wiki/${esc(wid)}">위키 자세히 ›</a>` } : null;
  const h = H[0];
  return { t: "📘 교과서 해설 · " + h.c.title, pick: true, html: `${h.secs.slice(0, 3).map(s => `<div class="bk-doc">${s.h ? `<h4 class="bk-h">${esc(s.h)}</h4>` : ""}${mdHtml(s.md)}</div>`).join("")}<div class="btns" data-learnskip><a class="btn sm" href="#${v}/book/${esc(h.u.id)}/${esc(h.c.id)}">교과서 이 장</a><a class="btn sm" href="#${v}/wiki/${esc(wid)}">▤ 위키</a></div>` };
}
function mockTeach(v, p, wid){ const T = teachBody(v, wid); return T ? `<details class="more"${T.pick ? " data-learnpick" : ""}><summary>${esc(T.t)}</summary>${T.html}</details>` : ""; }

/* ── 모든 문제 「💡 최적의 답 · 교과서」 (2026-12-19 동욱 「모의고사든 문제든 모든 문제에서 최적의 답과 교과서를 바로 볼 수 있게」) ──
   기술 화면 지금 연습 · 상황 화면 · 연습 답 칸 · 모의고사 문제에 같은 접힌 칸 하나. 종합시험(이야기 시험 장)만 뺀다.
   펼친 뒤 낸 답은 「답 봄」 도움으로 따로 센다(힌트 보기와 같은 규칙 — 체득 점수 · 새 문제에서 빠짐):
   답하기 전 화면은 이 기기 br.v7peek["s:<상황>"] 에 두었다가 startSit 가 새 연습의 help 로 옮기고, 연습 화면은 첫 답을 내기 전이면 바로 p.help 에 남긴다. */
const PEEK = "답 봄";
const peekSet = () => lsGet("br.v7peek", {}) || {};
function peekTake(k){ const o = peekSet(); if (!o[k]) return false; delete o[k]; lsPut("br.v7peek", o); return true; }
/* 2026-12-23 동욱 「최적의 답이 맘에 안 드니깐 다른 걸로 바꾸는 버튼 또는 추가 버튼 · 최적의 답은 그 페이지 안에서 바로 클릭하면 볼 수 있게」
   — 문제 바로 아래 눈에 띄는 「💡 최적의 답 보기」 한 번 누르면 그 자리에 답. 「🔄 다른 답」은 맥(sampleApi)이 상황 · 고른 기술 · 지금 턴 · 이미 본 답을 보고 새 답을 하나 더 만든다.
   원래 답과 받은 답은 「원래 답 · 다른 답 1 · 2 …」로 다시 볼 수 있다(이 기기 br.v7alt — 문제 · 기술 · 턴마다 따로라 섞이지 않는다). 교과서는 아래 따로 접는다(펼쳐도 답 봄 아님). */
/* part — "ans": 답 단추만(입력 칸 맨 위 · 상대 말 바로 다음) · "book": 교과서만(아래) · 없으면 둘 다 */
function peekBox(v, { x, p, wid, part }){
  const k = p ? "p:" + p.id : x ? "s:" + x.id : "";
  if (!k || (p && examLock(p))) return "";
  const n = p ? p.turns.length : 0, w = wikiOf(wid), T = w && part !== "ans" ? teachBody(v, w.id) : null;
  const A = part === "book" ? "" : `<details class="peek7" data-keep="answer:${esc(k)}:${esc(wid || "")}:${n}" data-v7peek="${esc(k)}" data-wid="${esc(wid || "")}" data-turn="${n}"><summary><span class="peek7-s"><span class="peek7-c">💡 최적의 답 보기</span><span class="peek7-x">💡 최적의 답 접기</span></span><span class="tiny peek7-o">다른 답도 받기</span></summary></details>`;
  const B = part === "ans" ? "" : T ? `<details class="more peek7b" data-keep="book7:${esc(k)}:${esc(wid || "")}" data-v7book="${esc(w.id)}"><summary>${esc(T.t)}</summary></details>` : `<a class="small" href="#${v}/book">📘 교과서 전체 보기</a>`;
  return `<div class="peek7w${part ? " " + part : ""}">${A}${B}</div>`;
}
/* 바로 답 칸이 답 단추를 이미 품었으면 아래엔 교과서만 */
const peekRest = (v, html, o) => (html.includes("data-v7peek=") ? peekBox(v, Object.assign({}, o, { part: "book" })) : peekBox(v, o));
/* 이 문제 · 기술 · 턴의 원래 답(html) — 없으면 "" · goods = ☆ 을 따로 다는 답 하나하나(원래 예문 하나 또는 기술 예문 여럿) */
function peekOrig(x, p, wid, n){
  const w = wikiOf(wid) || {}, gc = goodCtx(x, p, wid, n);
  const first = x && (x.skills || []).find(wikiOf), other = !!(x && w.id && first && w.id !== first);
  const R = p && p.turns.length > 1 ? {} : p && p.ref && p.ref.good ? p.ref : x ? { good: x.good || "", bad: x.bad || "", why: x.why || "", next: x.next || "", of: other ? short7(wikiOf(first)) : "" } : {};
  const EX = (w.good || []).slice(0, 2).map(g => { const i = g.indexOf(" — "); return { text: i > 0 ? g.slice(0, i) : g, why: i > 0 ? g.slice(i + 3) : "", src: "ex" }; });
  const goods = R.good ? [{ text: R.good, why: R.why || "", src: "orig" }] : EX;
  const G = EX.map((g, i) => `<div class="good7row"><p class="exg">✓ “${esc(g.text)}”${g.why ? `<br><span class="small">${esc(g.why)}</span>` : ""}</p>${goodStar7(gc, g.text, "o" + i)}</div>`).join("");
  const html = R.good ? `${R.of ? `<p class="tiny muted">이 답은 이 상황의 「${esc(R.of)}」 기준 예문이에요 — 채점은 고른 기술 기준.</p>` : ""}<div class="good7row"><p class="exg">✓ ${esc(R.good)}</p>${goodStar7(gc, R.good, "o0")}</div>${R.why ? `<p class="small">${esc(R.why)}</p>` : ""}${R.bad ? `<p class="exb">✕ ${esc(R.bad)}</p>` : ""}${R.next ? `<p class="small"><b>상대 반응에 따라</b> · ${esc(R.next)}</p>` : ""}`
    : G ? `<p class="tiny muted">「${esc(short7(w))}」 예시를 지금 대화에 맞게 바꿔 써요.</p>${G}` : "";
  return { html, goods, good: R.good || "", ex: EX.map(g => g.text) };
}
/* 다른 답 — 이 기기 br.v7alt[문제|기술|턴] = { list: [{good, why, at}], cur: -1(원래) | i } · 만드는 중 · 실패는 메모리에만 */
const ALT7 = { busy: {}, err: {} }, ALTMAX = 10;
const altKey = (k, wid, n) => [k, wid || "", n || 0].join("|");
const altAll = () => lsGet("br.v7alt", {}) || {};
const altOf = ak => Object.assign({ list: [], cur: -1 }, altAll()[ak] || {});
function altPut(ak, o){ const A = altAll(); A[ak] = { list: o.list, cur: o.cur }; const ks = Object.keys(A), last = z => ((A[z].list || []).slice(-1)[0] || {}).at || "";
  if (ks.length > 120) ks.sort((a, b) => last(a) < last(b) ? -1 : 1).slice(0, ks.length - 120).forEach(z => { delete A[z]; }); lsPut("br.v7alt", A); }
function peekCtx(d){ const k = d.dataset.v7peek, p = k.startsWith("p:") ? PLAYS[k.slice(2)] || null : null; return { k, p, x: sitOf(p ? p.sit : k.slice(2)), wid: d.dataset.wid || "", n: +d.dataset.turn || 0 }; }
function peekContents(v, x, p, wid, n){
  const ak = altKey(p ? "p:" + p.id : "s:" + ((x || {}).id || ""), wid, n != null ? n : p ? p.turns.length : 0);
  return `<div class="stack tight peek7-in">
    <p class="tiny muted">먼저 혼자 답해 보면 더 늘어요 — 펼쳐 보고 낸 답은 「도움 받은 답」으로 따로 세요.</p>
    <div class="stack tight" data-v7altbox="${esc(ak)}">${altBody(ak, peekOrig(x, p, wid, n).html, goodCtx(x, p, wid, n))}</div></div>`;
}
function altBody(ak, ans, gc){
  const o = altOf(ak), L = o.list, busy = !!ALT7.busy[ak], err = ALT7.err[ak] || "";
  const cur = L.length && o.cur >= 0 && o.cur < L.length ? o.cur : ans || !L.length ? -1 : L.length - 1, a = L[cur];
  const tabs = L.length ? `<div class="chips peek7-tabs" role="group" aria-label="받은 답 다시 보기">${ans ? `<button type="button" class="chip sm${cur < 0 ? " on" : ""}" aria-pressed="${cur < 0}" data-v7altgo="-1">원래 답</button>` : ""}${L.map((z, i) => `<button type="button" class="chip sm${cur === i ? " on" : ""}" aria-pressed="${cur === i}" data-v7altgo="${i}">다른 답 ${i + 1}${gc && isGood(gc, z.good) ? " ★" : ""}</button>`).join("")}</div>` : "";
  const body = a ? `<p class="tiny muted">맥이 이 상황 · 기술 · 지금 턴에 맞춰 새로 만든 답이에요</p><div class="good7row"><p class="exg">✓ ${esc(a.good)}</p>${gc ? goodStar7(gc, a.good, "a" + cur) : ""}</div>${a.why ? `<p class="small">${esc(a.why)}</p>` : ""}`
    : ans || `<p class="small muted">이 턴에 맞는 예문이 아직 없어요 — 「다른 답」으로 지금 대화에 맞는 답을 받아 보세요.</p>`;
  const full = L.length >= ALTMAX;
  return `${tabs}<h4 class="peek7-h">${a ? "다른 답 " + (cur + 1) : "최적의 답"}</h4>${body}
    <div class="btns peek7-alt"><button type="button" class="btn sm" data-v7alt${busy || full ? ` aria-disabled="true"` : ""}>${busy ? "다른 답 만드는 중…" : full ? `다른 답은 ${ALTMAX}개까지예요` : L.length ? "🔄 다른 답 하나 더" : "🔄 다른 답 보기"}</button></div>
    ${busy ? `<p class="tiny muted" role="status">맥이 만들고 있어요 — 쓰던 답은 그대로 두고 계속 써도 돼요</p>` : err ? `<p class="small mark" role="alert">${esc(err)} — 다시 눌러 보세요</p>` : ""}`;
}
/* 받은 답 · 상태가 바뀌면 그 칸만 다시 그린다(화면 전체를 다시 그리지 않아 쓰던 글 · 커서 · 위치가 그대로) */
function altPaint(ak, focus){ document.querySelectorAll("details.peek7 [data-v7altbox]").forEach(b => { if (b.dataset.v7altbox !== ak) return;
  const a = document.activeElement, had = a && b.contains(a) ? (a.dataset.v7altgo != null ? `[data-v7altgo="${a.dataset.v7altgo}"]` : a.matches("[data-v7alt]") ? "[data-v7alt]" : "") : "";
  const c = peekCtx(b.closest("details.peek7")); b.innerHTML = altBody(ak, peekOrig(c.x, c.p, c.wid, c.n).html, goodCtx(c.x, c.p, c.wid, c.n));
  const f = focus || had; if (f) { const e = b.querySelector(f); if (e) e.focus({ preventScroll: true }); } }); }
function altPrompt(c, ak){
  const { x, p, wid, n } = c, w = wikiOf(wid) || {}, O = peekOrig(x, p, wid, n), L = altOf(ak).list, chat = x && chanOf(x.category) === "chat";
  const tu = p ? p.turns[n - 1] || p.turns[p.turns.length - 1] || {} : null, sc = (p && p.scene) || {};
  const said = t => { const b = pickTry(t) || {}; return [b.say, b.body ? `(행동: ${b.body})` : ""].filter(Boolean).join(" ") || "(답 없음)"; };
  const hist = p ? p.turns.slice(0, Math.max(0, n - 1)).map(t => [`상대: ${(t.them || {}).say || ""}${(t.them || {}).action ? ` (${t.them.action})` : ""}`, `동욱: ${said(t)}`]).flat() : [];
  const bf = (x && x.before && x.before.length ? x.before : sc.before || []).map(b => `${b.who === "나" ? "동욱" : "상대"}(앞 대화): ${b.text}`);
  return [`[큰바위 3판 — 다른답 ${ak.replace(/\|/g, " ")}-${uid()}]`,
    "- 동욱이 연습하는 대화 기술 문제다. 아래 상황 · 고른 기술 · 지금 턴에 맞는, 실제로 입 밖에 낼 자연스러운 한국어 답 하나를 새로 만든다.",
    "- 「이미 본 답」과 표현 · 방향이 겹치지 않게 다른 답으로. 한두 문장. 상대 속마음을 단정하지 않는다. 과장 · 느끼한 말 금지." + (chat ? " 카톡이면 보낼 메시지 그대로." : ""),
    ...JUDGE7, ...riskLines([x && x.category, x && x.title, x && x.context, x && x.opening, ...(x && x.before || []).map(b => b.text), p ? playText(p) : "", tu && tu.them ? tu.them.say : ""].join(" ")),
    "- 이미 본 답이 위 판단과 어긋나면(억지 · 놀림 · 상투어) 그 방향을 버리고 고친 방향으로 새 답을 만든다.", "",
    "[상황]", `제목: ${(x && x.title) || sc.title || ""}`, `무슨 일: ${(x && x.context) || sc.situation || ""}`,
    ...(sc.rel ? ["관계: " + sc.rel] : []), ...bf, ...hist, "",
    "[지금 턴]", `상대: ${tu ? ((tu.them || {}).say || "") + ((tu.them || {}).action ? ` (${tu.them.action})` : "") : (x && x.opening) || ""}`, "",
    "[고른 기술]", `${w.name || ""}${w.one ? " — " + w.one : ""}`, ...(w.principle ? ["원리: " + w.principle] : []), "",
    "[이미 본 답 — 이것들과 겹치지 않게]", ...[...new Set([O.good].concat(O.ex, L.map(z => z.good)).filter(Boolean))].map(g => "- " + g), "",
    'JSON 하나만: {"good":"새 답 그대로","why":"이 기술에 맞는 이유 한 줄"}'].join("\n");
}
const norm7 = s => String(s || "").replace(/[\s"“”'‘’.,!?~…·]/g, "");
function altAsk(d){
  const c = peekCtx(d); if ((!c.x && !c.p) || (c.p && examLock(c.p))) return;
  const ak = altKey(c.k, c.wid, c.n); if (ALT7.busy[ak] || altOf(ak).list.length >= ALTMAX) return;
  peekMark(d);
  if (!sampleApi) { ALT7.err[ak] = "맥 연결을 아직 준비하는 중이에요"; altPaint(ak); return; }
  const tok = uid(); ALT7.busy[ak] = tok; delete ALT7.err[ak]; altPaint(ak);
  sampleApi.json(altPrompt(c, ak), Object.assign({ model: "sonnet", onMeta: m => { if (m && m.used && typeof rememberUsed === "function") rememberUsed(m); } }, pinOpts())).then(v => {
    v = parseJson(v); const good = str(v.good).slice(0, 400), why = str(v.why).slice(0, 300);
    if (!good) { const e = new Error("형식"); e.code = "invalid_json"; throw e; }
    const o = altOf(ak), O = peekOrig(c.x, c.p, c.wid, c.n), seen = [O.good].concat(O.ex, o.list.map(z => z.good)).filter(Boolean).map(norm7);
    if (seen.includes(norm7(good))) throw new Error("이미 본 답과 같은 답이 왔어요");
    o.list = o.list.concat({ good, why, at: new Date().toISOString() }).slice(0, ALTMAX); o.cur = o.list.length - 1; altPut(ak, o);
  }).catch(e => { if (ALT7.busy[ak] === tok) ALT7.err[ak] = e && e.code === "invalid_json" ? "맥 답이 정해진 형식이 아니에요" : errMsg(e).replace("피드백을", "다른 답을"); })
    .finally(() => { if (ALT7.busy[ak] === tok) { delete ALT7.busy[ak]; altPaint(ak); } });
}
/* ── 좋은 답 ★ (2026-12-23 동욱 「좋은 답을 즐겨찾기 시스템 만들어줘」) ──
   최적의 답 · 다른 답에서 마음에 드는 답마다 ☆ → ★ 내 것 맨 위 「좋은 답」에 모인다.
   답 하나 = 문서 하나 br.fav/g_<키> = { text, why, src(orig 원래 예문 · ex 기술 예문 · alt 다른 답), sit, wid, turn, them(상대 말), title, cat, tech, pid, at } · 뺀 답 = { off: true, at }(본문 없는 표시).
   — 답마다 따로라 두 기기 · 오프라인 다시 보내기에도 다른 답 ★ 이나 br.fav/main(ids)을 덮지 않는다. 답 글 · 상황 · 상대 말을 그대로 넣어 이 기기 br.v7alt 가 지워져도 남는다.
   키 = 상황 · 기술 · 턴 · 상대 말 · 답 글(띄어쓰기 · 문장부호 무시) — 같은 자리 같은 답은 하나, 다른 상황의 같은 글은 따로.
   br.fav 모음을 서버에서 한 번 읽기 전(LIVE.good)엔 안 쓴다 · 쓰기는 br.queue 로(실패해도 이 기기에 남고 연결되면 다시 올림) · 빨리 여러 번 눌러도 마지막 값만 서버에. */
let GOOD = null;
const GOODSRC = { orig: "원래 예문", ex: "기술 예문", alt: "AI 다른 답", edit: "내 답 첨삭" };
const goodItems = () => { const o = {}; Object.entries(GOOD || {}).forEach(([k, g]) => { if (g && !g.off && g.text) o[k] = g; }); return o; };
const goodList = () => Object.entries(goodItems()).map(([key, g]) => Object.assign({ key }, g)).sort((a, b) => String(b.at || "").localeCompare(String(a.at || "")));
function h32(s, h){ for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36); }
function goodCtx(x, p, wid, n){
  const t = Math.max(1, n != null && n > 0 ? n : p ? p.turns.length : 1), tu = p ? p.turns[t - 1] || {} : null, ts = tu && tu.them ? String(tu.them.say || "") : "";
  const them = (t <= 1 && x && x.opening) || ts || (x && x.opening) || "", w = wikiOf(wid);
  return { sit: (x && x.id) || (p && p.sit) || "", pid: p ? p.id : "", wid: wid || "", turn: t, them: them.slice(0, 300), title: String((x && x.title) || (p && p.scene && p.scene.title) || "").slice(0, 120), cat: (x && x.category) || "", tech: w ? short7(w) : "" };
}
const goodKey = (gc, text) => { const s = [gc.sit || "p:" + gc.pid, gc.wid, gc.turn, norm7(gc.them), norm7(text)].join("|"); return h32(s, 2166136261) + h32(s, 0x9747b28c); };
const isGood = (gc, text) => !!goodItems()[goodKey(gc, text)];
function goodStar7(gc, text, i){ const on = isGood(gc, text); return `<button type="button" class="star good7" data-v7good="${esc(i)}" aria-pressed="${on}" aria-label="이 답 ★ 좋은 답${on ? "에서 빼기" : "에 넣기"}" title="${on ? "좋은 답에서 빼기" : "좋은 답에 넣기"}">${on ? "★" : "☆"}</button>`; }
/* 누른 단추(o0 · o1 = 원래/기술 예문 · a3 = 다른 답 4)가 가리키는 답 — 그 자리 문제 · 턴 그대로 */
function goodOf(d, i){
  const c = peekCtx(d); if ((!c.x && !c.p) || (c.p && examLock(c.p))) return null;
  const gc = goodCtx(c.x, c.p, c.wid, c.n), k = +i.slice(1);
  const a = i[0] === "a" ? altOf(altKey(c.k, c.wid, c.n)).list[k] : peekOrig(c.x, c.p, c.wid, c.n).goods[k];
  if (!a) return null;
  const text = str(a.good != null ? a.good : a.text).slice(0, 400); if (!text) return null;
  return { key: goodKey(gc, text), ak: altKey(c.k, c.wid, c.n), e: Object.assign({}, gc, { text, why: str(a.why).slice(0, 300), src: i[0] === "a" ? "alt" : a.src }) };
}
function goodSet(key, e){
  if (!LIVE.good) { toast("좋은 답 목록을 아직 못 읽었어요 — 잠깐 뒤 다시 눌러 주세요"); return null; }
  const on = !goodItems()[key]; if (on && !e) return null;
  const doc = on ? Object.assign({}, e, { at: nowIso() }) : { off: true, at: nowIso() };
  GOOD = Object.assign({}, GOOD, { [key]: doc }); put("br.fav/g_" + key, doc);
  toast(on ? "★ 좋은 답에 넣었어요 — ★ 내 것 맨 위에서 모아 봐요" : "좋은 답에서 뺐어요"); return on;
}
function goodToggle(b){
  const i = b.dataset.v7good;
  if (i.startsWith("r:")) {   /* 채점 뒤 「해설 — 이렇게도 말해요」의 원래 예문 — 그 장면 첫 턴 */
    const p = PLAYS[i.slice(2)], R = (p && p.ref) || {}, text = str(R.good).slice(0, 400);
    if (!p || !text || examLock(p)) { toast("저장할 답을 못 찾았어요"); return; }
    const gc = goodCtx(sitOf(p.sit), p, techOf(p).id, 1);
    if (goodSet(goodKey(gc, text), Object.assign({}, gc, { text, why: str(R.why).slice(0, 300), src: "orig" })) == null) return;
    render(); const f = document.querySelector(`[data-v7good="${CSS.escape(i)}"]`); if (f) f.focus({ preventScroll: true }); return;
  }
  if (i.startsWith("e:")) {   /* 2026-12-24 첨삭본 ☆ — 그 연습 · 그 턴 · 그 시도의 고친 답(원래 답은 그대로) */
    const [, pid, ti, ri] = i.split(":"), p = PLAYS[pid], tu = p && p.turns[+ti], tr = tu && tu.tries[+ri], e = tr && tr.sc && tr.sc.edit, text = str(e && e.say).slice(0, 400);
    if (!p || !text || examLock(p)) { toast("저장할 답을 못 찾았어요"); return; }
    const gc = goodCtx(sitOf(p.sit), p, techOf(p).id || (p.focus || [])[0] || "", +ti + 1);
    if (goodSet(goodKey(gc, text), Object.assign({}, gc, { text, why: str((e.why || []).join(" · ")).slice(0, 300), src: "edit", mine: str(tr.say).slice(0, 300) })) == null) return;
    render(); const f = document.querySelector(`[data-v7good="${CSS.escape(i)}"]`); if (f) f.focus({ preventScroll: true }); return;
  }
  const d = b.closest("details.peek7"), box = b.closest("[data-v7altbox]"); if (!d || !box) return;
  const g = goodOf(d, i); if (!g) { toast("저장할 답을 못 찾았어요"); return; }
  if (goodSet(g.key, g.e) == null) return;
  altPaint(box.dataset.v7altbox, `[data-v7good="${i}"]`);
}

/* 펼침 = 답 봄(도움). 상황 문제는 이 기기에 두었다가 새 연습의 help 로, 연습 화면은 첫 답 전이면 바로 */
function peekMark(d){
  const k = d.dataset.v7peek, p = k.startsWith("p:") ? PLAYS[k.slice(2)] : null;
  if (!p && k.startsWith("p:")) return;
  if (!p) { const o = peekSet(); o[k] = 1; lsPut("br.v7peek", o); return; }
  const tu = (p.turns || [])[p.turns.length - 1];
  if (p.state === "turn" && tu && !(tu.tries || []).length && !tu.sawAnswer) markPeek(p, tu);   /* 다시 해 보기 단계에서 본 건 첫 답(혼자)을 도움으로 바꾸지 않는다 */
}
document.addEventListener("toggle", e => {
  const d = e.target; if (!d.isConnected || !d.open || !d.dataset) return;
  if (d.dataset.v7book) { if (d.childElementCount === 1) { const T = teachBody(route().v, d.dataset.v7book); if (T) d.insertAdjacentHTML("beforeend", `<div class="stack tight"${T.pick ? " data-learnpick" : ""}>${T.html}</div>`); } return; }
  if (!d.dataset.v7peek) return;
  const c = peekCtx(d); if (c.k.startsWith("p:") && !c.p) return;
  if (d.childElementCount === 1) d.insertAdjacentHTML("beforeend", peekContents(route().v, c.x, c.p, c.wid, c.n));
  peekMark(d);
  if (PEEK_USER.d === d && Date.now() - PEEK_USER.t < 800) { PEEK_USER.d = null; peekReveal(d); }   /* 직접 눌러 연 경우만 — 다시 그리기 · 뒤로 복원 · 늦게 온 답은 위치를 안 건드림 */
}, true);
/* 직접 누른 답 칸이 위 · 아래 고정 영역(머리 · 하단 메뉴)에 가려지면 필요한 만큼만 스크롤 — 예문과 「다른 답」 단추가 보이게(칸이 화면보다 크면 윗부분 우선) */
const PEEK_USER = { d: null, t: 0 };
document.addEventListener("click", e => { const s = e.target && e.target.closest && e.target.closest("details.peek7 > summary"); if (s) { PEEK_USER.d = s.parentElement; PEEK_USER.t = Date.now(); } }, true);
function peekReveal(d){
  const vh = window.innerHeight; let top = 0, bot = 0;
  document.querySelectorAll("header, #tabbar").forEach(el => { const cs = getComputedStyle(el); if (cs.position !== "fixed" && cs.position !== "sticky") return; const r = el.getBoundingClientRect(); if (!r.height) return;
    if (r.top <= 1 && r.bottom < vh / 2) top = Math.max(top, r.bottom); else if (r.bottom >= vh - 1 && r.top > vh / 2) bot = Math.max(bot, vh - r.top); });
  const sum = d.querySelector("summary").getBoundingClientRect(), btn = d.querySelector("[data-v7alt]"), end = (btn || d).getBoundingClientRect().bottom, floor = vh - bot - 12;
  if (end <= floor) return;
  window.scrollBy(0, Math.max(0, Math.min(end - floor, sum.top - top - 8)));
}

function markPeek(p, tu){
  tu.sawAnswer = true;
  if (!(p.help || []).includes(PEEK)) p.help = (p.help || []).concat(PEEK);
  v3Save("play", p);
}
function currentPeek(sid){
  const p = PLAYS[route().pid];
  return !!peekSet()["s:" + sid] || !!(p && p.sit === sid && helped(p));
}

/* ── 문제에서 바로 대화로 (2026-12-19 대화 연습과 결산 채점) ──
   단추 한 번 = 이 상황 훈련문(br.voice — 3판 음성 훈련과 같은 글 · 같은 식별번호 · 같은 채점)을 만들어 복사하고 대화 앱을 연다. 상황 자료만 넣는다(내가 쓴 답 · 대화는 안 넣음 — 미리 보기 단계 없이 가도 되게).
   돌아와서 「결산 붙여넣기」 = 클립보드 글의 식별번호로 훈련문을 찾아 바로 채점(voiceQuick). 번호가 다르면 중단하고 끝 줄이 없으면 미리 보기에서 멈춘다. */
const CHAT7 = { gpt: ["ChatGPT", "https://chatgpt.com/"], claude: ["Claude", "https://claude.ai/new"] };
function waitingChat(x, sw){
  return voiceList().find(y => y.quickChat && y.sit === x.id && (y.wsel || "") === sw && !(y.imports || []).length && !y.pend && !y.draft && !VDRAFT[y.id] && !lsGet("br.v3vd." + y.id, null));
}
function chatBar(v, x, wid, mock){
  const W = waitingChat(x, sitWid(x, wid));
  return `<section class="card stack tight chat7" aria-labelledby="v7-chat-t"><h3 class="sec-t" id="v7-chat-t">💬 대화로 연습 <span class="tiny muted">${mock ? "별도 연습 · 모의고사 답은 여기서 제출해요" : "글이나 음성으로 연습해요"}</span></h3>
    <div class="btns">${Object.keys(CHAT7).map(k => `<button type="button" class="btn" data-v7chat="${k}" data-v7cs="${esc(x.id)}" data-v7cw="${esc(wid || "")}">${CHAT7[k][0]}로 넘기기 ›</button>`).join("")}</div>
    <button type="button" class="btn pri" data-v7paste="${W ? esc(W.id) : ""}" data-sit="${esc(x.id)}" data-wid="${esc(sitWid(x, wid))}">📋 결산 붙여넣기 → 바로 채점</button>
    <p class="tiny muted">버튼을 누르면 훈련문을 복사해요. 새 대화에 붙여 넣고 보내세요. 끝날 때 「결산」이라고 한 뒤 받은 글을 복사해 돌아오세요.${W ? ` · 보낸 훈련문 ${esc(W.code)} — <a href="#${v}/voice/${esc(W.id)}">훈련문 보기 · 직접 붙여 넣기</a>` : ""}</p></section>`;
}
function chatGo(kind, sid, wid){
  const x = sitOf(sid), T = CHAT7[kind]; if (!x || !T) { toast("이 상황을 못 찾았어요"); return; }
  const sw = sitWid(x, wid), tg = voiceTarget({ sub: "sit", sit: sid, sw });
  const d = waitingChat(x, sw) || makeVoice(tg, { ctx: voiceCtx(tg), quickChat: true, sawAnswer: currentPeek(sid) });   /* 아직 결산 안 받은 같은 훈련문이 있으면 그걸 다시 보낸다(번호가 늘지 않게) */
  if (!d) { toast("훈련문을 못 만들었어요 — 훈련 내용을 아직 못 받았어요"); return; }
  if (currentPeek(sid)) d.sawAnswer = true;
  voiceGo(d, T); render();
}
function chatPaste(v, id, scope = {}){
  const field = document.getElementById("v3-vin");
  if (field && field.value.trim()) { voiceQuick(v, field.value, id, scope, true); return; }
  const page = location.hash;
  const manual = why => { const W = id && VOICES[id]; toast(why); location.hash = "#" + v + "/voice" + (W ? "/" + W.id : ""); };
  let pr; try { pr = navigator.clipboard && navigator.clipboard.readText ? navigator.clipboard.readText() : null; } catch (e) { pr = null; }
  if (!pr) { manual("이 화면은 붙여넣기를 대신 못 해요 — 여기 칸에 직접 붙여 넣어요"); return; }
  pr.then(tx => { if (location.hash !== page) return; if (!String(tx || "").trim()) manual("복사한 글이 없어요 — 대화에서 결산 글을 복사한 뒤 다시 눌러요"); else voiceQuick(v, tx, id, scope); }, () => manual("붙여넣기가 막혔어요 — 여기 칸에 직접 붙여 넣어요"));
}
function mockResult(v, m){
  const st = mockState(m), s = mockSc(m), C = mockTally(m), wait = !!C.wait, err = st.err;
  const AR = {}, TW = {};
  st.done.forEach(p => { const tr = p.turns[0].tries[0]; trItems(p, tr).forEach(i => { const r = (p.rubric || []).find(x => x.k === i.k); if (!r || i.pts == null) return;
    const a = AR[r.area] || (AR[r.area] = { p: 0, m: 0 }); a.p += i.pts; a.m += 2; const t = TW[r.wid] || (TW[r.wid] = { wid: r.wid, p: 0, m: 0, ch: [] }); t.p += i.pts; t.m += 2; if ((tr.sc || {}).change && !t.ch.includes(tr.sc.change)) t.ch.push(tr.sc.change); }); });
  const scoredT = Object.values(TW).filter(t => wikiOf(t.wid) && t.m).sort((a, b) => a.p / a.m - b.p / b.m);
  const weak = scoredT.filter(t => t.p / t.m < 0.75).slice(0, 3);
  const naT = [...new Set(m.qs.filter(q => ["na", "skip", "err"].includes(qState7(q)) && wikiOf(q.wid)).map(q => q.wid))].filter(k => !TW[k]);   /* 이번에 못 잰 기술 — 근거 없음 · 건너뜀 · 오류 */
  const untested = areas().filter(a => !m.qs.some(q => q.area === a.id && qState7(q) === "scored"));
  const pct = s.max ? Math.round(s.total / s.max * 100) : null;
  const qcard = q => { const x = sitOf(q.sit), p = q.pid && PLAYS[q.pid], A = areaOf(q.area), w = wikiOf(q.wid) || {}, k = qState7(q);
    const head = `<div class="row"><b>${q.i + 1}.</b><span class="pill ${tone(q.area)}">${areaIcon(A)} ${esc(A ? A.name : "")}</span><span class="tiny muted">${esc(short7(w))}</span><span class="sp"></span>`;
    if (k === "skip" || k === "gone") return `<li class="card stack tight">${head}<span class="pill dash">${QST7[k][0]}</span></div><p class="small">${esc(x ? x.title : q.sit)}</p>${x ? `<a class="btn sm" href="#${v}/sit/${encodeURIComponent(x.id)}/${encodeURIComponent(q.wid)}">이 상황 바로 답하기 ›</a>` : ""}</li>`;
    if (k === "err") return `<li class="card stack tight">${head}<span class="pill dash">채점 오류</span></div><p class="small">${esc(x ? x.title : "")}</p>${errV3(p.pend, "play", p.id, "채점을 못 받았어요")}</li>`;
    if (k === "wait") return `<li class="card stack tight">${head}<span class="pill">채점 중</span></div><p class="small">${esc(x ? x.title : "")}</p></li>`;
    const tr = p.turns[0].tries[0], its = trItems(p, tr), sc = sumItems(its);
    return `<li class="card stack tight">${head}${helped(p) ? helpTag(p) : ""}${k === "na" ? `<span class="pill dash">미측정</span>` : `<span class="num">${sx(sc.total, sc.max)}</span>`}</div><b class="small">${esc(x ? x.title : (p.scene || {}).title || "")}</b><p class="small muted">상대 “${esc(((p.turns[0] || {}).them || {}).say || "")}”</p>
      <p class="small"><b>내 답</b> 「${esc(tr.say || "(말 없이 행동만)")}」${tr.body ? ` <span class="tiny muted">${p.chan === "phone" ? "목소리" : "행동"}: ${esc(tr.body)}</span>` : ""}</p>
      ${noScore(p, its)}${itemRows(v, p, its)}${(tr.sc || {}).change ? `<p class="mark">바꿀 한 가지 — ${esc(tr.sc.change)}</p>` : ""}${editBox(v, p, tr, 0, 0)}${refBox(p)}${mockTeach(v, p, q.wid)}
      <div class="btns"><a class="btn sm" href="#${v}/sit/${encodeURIComponent(q.sit)}/${encodeURIComponent(q.wid)}">이 상황 다시 답하기</a>${realBtn7(q.sit, q.wid, p.id)}${favStar7("sit:" + q.sit + "/" + q.wid, x ? x.title : "")}</div></li>`; };
  /* 추천 — 약한 기술(75% 아래) → 없으면 잰 기술 중 낮은 것부터 「실전에서 써 볼 차례」 → 못 잰 기술은 다시 재기. 점수가 없으면 「모두 넘었어요」를 쓰지 않는다 */
  const tm = k => techPick(k, "check") ? "check" : "write";
  const card = (wid, tag, headT, sub, realFirst) => { const w = wikiOf(wid);
    const prac = `<button type="button" class="btn sm${realFirst ? "" : " pri"}" data-v5t="${esc(wid)}" data-v5m="${tm(wid)}">▶ 새 문제로 연습</button>`, learn = `<button type="button" class="btn sm" data-v5t="${esc(wid)}" data-v5m="learn">👀 예시 보고 따라 하기</button>`;
    return `<div class="prop ${tone(w.area)}"><div class="tx"><span class="pill">${esc((areaOf(w.area) || {}).name || "")} · ${esc(short7(w))} ${esc(tag)}</span><b>${esc(headT)}</b><span class="tiny muted">${esc(sub)}</span></div>
      <div class="btns">${realFirst ? realBtn7("", wid) + prac : prac + learn + realBtn7("", wid)}</div></div>`; };
  const recs = [];
  weak.forEach(t => { const w = wikiOf(t.wid); recs.push(card(t.wid, Math.round(t.p / t.m * 100) + "%", t.ch[0] || w.goal || w.one || "", w.one || "", false)); });
  if (!weak.length) scoredT.slice(0, 2).forEach(t => { const w = wikiOf(t.wid); recs.push(card(t.wid, Math.round(t.p / t.m * 100) + "%", "실전에서 써 볼 차례 — " + (w.goal || w.one || short7(w)), t.ch[0] ? "다듬을 것: " + t.ch[0] : (w.one || ""), true)); });
  naT.slice(0, 2).forEach(k => { const w = wikiOf(k), ks = m.qs.filter(q => q.wid === k).map(qState7); recs.push(card(k, ks.includes("na") ? "미측정" : ks.includes("err") ? "채점 오류" : "건너뜀", ks.includes("na") ? "근거 있는 항목이 없어 못 쟀어요 — 한 말 · 행동을 그대로 적어 다시 재요" : "이번엔 못 쟀어요 — 새 문제로 다시 재요", w.goal || w.one || "", false)); });
  const recHead = weak.length ? "약점 맞춤 실전 추천" : scoredT.length ? "다음 실전 추천" : "다시 재기 · 다음 연습";
  const recNote = weak.length ? "" : scoredT.length ? `<p class="small">이번에 잰 기술은 모두 75% 넘었어요 — 실전에서 한 번 써 보고 「실전」에서 복기해요.</p>` : `<p class="small">이번엔 점수를 낸 문제가 없어요(${Object.keys(QST7).filter(k => C[k] && k !== "scored").map(k => QST7[k][0] + " " + C[k]).join(" · ")}) — 0점이 아니라 미측정이에요.</p>`;
  const tally = Object.keys(QST7).filter(k => C[k]).map(k => `<span class="pill ${QST7[k][1]}">${QST7[k][0]} ${C[k]}</span>`).join("");
  const title = wait ? `채점 중 · ${st.done.length}/${m.qs.filter(q => q.pid).length}` : pct != null ? `${pct}% · ${m7Word(pct)}` : C.na ? "미측정 — 근거 있는 항목이 없어요" : C.err ? "채점 오류 — 다시 보내 주세요" : "점수 없음 — 답한 문제가 없어요";
  return `<div class="center stack"><section class="card stack tight"><span class="pill me">모의고사 결과 · ${esc(md(m.at))}</span><div class="row" style="gap:16px;flex-wrap:nowrap">${ring(s.total, s.max, true)}<div><h2 class="lead">${title}</h2>
      <p class="tiny muted">${m.qs.length}문제 · 답한 것 ${m.qs.filter(q => q.pid).length} · 행동 채점, 근거 인용이 있는 항목만</p></div></div>
    <div class="row" role="list" aria-label="문제 상태">${tally}</div>
    ${st.done.some(helped) ? `<p class="small">답을 보고 푼 ${st.done.filter(helped).length}문제도 총점에 포함돼요. 혼자 푼 체득 점수에서는 빠져요.</p>` : ""}
    ${Object.keys(AR).map(a => bar((areaOf(a) || {}).name || a, AR[a].p, AR[a].m, tone(a))).join("")}
    ${untested.length ? `<p class="tiny muted">이번에 못 잰 영역(미측정) — ${untested.map(a => { const ks = [...new Set(m.qs.filter(q => q.area === a.id).map(qState7).filter(k => k !== "scored" && QST7[k]))];
      return esc(a.name) + (ks.length ? "(" + ks.map(k => QST7[k][0]).join(" · ") + ")" : mockPool(a.id).length ? "(문제 수가 모자람)" : "(아직 배운 기술 없음)"); }).join(" · ")}</p>` : ""}
    ${wait ? `<p class="tiny muted">채점이 끝나는 대로 이 화면이 저절로 바뀌어요.</p>` : ""}${err.length ? `<p class="mark">${err.length}문제는 채점을 못 받았어요 — 아래 「다시 보내기」</p>` : ""}</section>
    ${!wait && recs.length ? `<section class="card stack tight rec7"><h3 class="sec-t">${recHead}</h3>${recNote}${recs.join("")}</section>` : ""}
    <ol class="stack tight mockq">${m.qs.map(qcard).join("")}</ol>
    <div class="btns"><button type="button" class="btn pri" data-v7mock="${m.qs.length}">새 모의고사 ${m.qs.length}문제</button><a class="btn" href="#${v}/score">체득 점수</a></div></div>`;
}
function mockView(v, id){
  if (!id) return mockHome(v);
  const m = MOCKS[id];
  if (!m) return LIVE.mock ? `<div class="center card stack tight"><p class="lead">이 모의고사를 못 찾았어요</p><a class="btn" href="#${v}/mock">모의고사</a></div>` : `<div class="center card"><p class="sub">모의고사 기록을 읽는 중이에요…</p></div>`;
  const q = m.qs.find(z => !z.pid && !z.skip);
  return q ? mockQ(v, m, q) : mockResult(v, m);
}

/* ── 앱 「← 」 — 들어온 화면이 있으면 그 화면으로(뒤로 = 그 자리 · 입력 · 위치 그대로) ── */
const NAV7 = { "": "훈련", sit: "상황", dir: "기술", wiki: "위키", p: "연습", lib: "상황", mock: "모의고사", fav: "내 것", score: "체득", book: "교과서", plan: "상의", real: "실전", log: "기록", sum: "썸 시뮬", gym: "훈련장", voice: "음성", prep: "이야기", mind: "마음 읽기", act: "행동 연습" };
function navBack7(v){
  const pv = (history.state || {}).brPrev; if (!pv || pv === location.hash || !/^#[ab](\/|$)/.test(pv)) return null;
  const a = decodeURIComponent(pv.slice(1)).split("/"), r = v3Route(a), n = r.sub === "" && a[0] === "b" ? "이야기" : r.sub === "lib" && a[0] === "a" ? "상황별" : NAV7[r.sub] || "이전";
  return [pv, n];
}

/* ── 누르기 ── */
window.BR_V7_CLICK = function (e, t, r){
  const q = s => t.closest(s); let b;
  if ((b = q("[data-v7back]"))) { if ((history.state || {}).brPrev === b.getAttribute("href")) { e.preventDefault(); history.back(); } return true; }
  if ((b = q("[data-v7ans]"))) { directAnswer(r.v, b.dataset.v7ans, b.dataset.v7w || ""); return true; }
  if ((b = q("[data-v7dnext]"))) { dirNext(b.dataset.v7dnext); return true; }
  if ((b = q("[data-v7chat]"))) { chatGo(b.dataset.v7chat, b.dataset.v7cs, b.dataset.v7cw || ""); return true; }
  if ((b = q("[data-v7good]"))) { goodToggle(b); return true; }
  if ((b = q("[data-v7goodrm]"))) { if (goodSet(b.dataset.v7goodrm) === false) render(); return true; }
  if ((b = q("[data-v7alt]"))) { const d = b.closest("details.peek7"); if (d) altAsk(d); return true; }
  if ((b = q("[data-v7altgo]"))) { const box = b.closest("[data-v7altbox]"); if (box) { const ak = box.dataset.v7altbox, o = altOf(ak); o.cur = +b.dataset.v7altgo; altPut(ak, o); altPaint(ak, `[data-v7altgo="${b.dataset.v7altgo}"]`); } return true; }
  if ((b = q("[data-v7paste]"))) { chatPaste(r.v, b.dataset.v7paste, b.dataset); return true; }
  if (q("[data-v7dmore]")) { const d = document.querySelector('details[data-keep="dirm"]'); if (d) { d.open = true; d.scrollIntoView({ behavior: "smooth", block: "start" }); } return true; }
  if ((b = q("[data-v7real]"))) { realFrom7(b.dataset.v7real, b.dataset.v7w || "", b.dataset.v7p || ""); return true; }
  if ((b = q("[data-v7fgo]"))) { favGo7(r.v, b.dataset.v7fgo); return true; }
  if ((b = q("[data-v7mock]"))) { mockStart(r.v, +b.dataset.v7mock || 4); return true; }
  const m = r.sub === "mock" && r.id7 && MOCKS[r.id7];
  if (m && q("[data-v7mans]")) { mockAnswer(r.v, m, false); return true; }
  if (m && q("[data-v7mskip]")) { mockAnswer(r.v, m, true); return true; }
  if ((b = q("[data-v7dict]"))) { dictate(b, "v7-say"); return true; }
  if ((b = q("[data-m7dict]"))) { dictate(b, "m7-say"); return true; }
  return false;
};
