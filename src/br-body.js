/* 큰바위 훈련기 — 몸짓 연습 (bigrock.html 의 include 자리 · 같은 스크립트).
   내 시선 · 자세 · 표정 · 거리 · 목소리 · 긴장을 거울 · 셀카 화면 앞에서 직접 해 보고, 내가 본 것을 적는다. 녹화 · 사진은 저장하지 않는다.
   다른 사람의 몸짓으로 호감을 읽어 주지 않는다 — 내 쪽 관찰만. 정본: 볼트 훈련 내용 body.
   기록: br.body/<id> { drill, area, title, marks[], tension, note, next, at } · br.log kind "body" → 「훈련 기록.md」 「몸짓」 줄. 실전 횟수에 안 들어간다. */
const bodies = () => (D && Array.isArray(D.body) ? D.body : []);
const drillOf = k => bodies().find(x => x.id === k);
const bodyList = () => Object.values(BODY).filter(x => x && x.id).sort((a, b) => String(b.at || "").localeCompare(String(a.at || "")));
const bodyDraft = k => "br.draft.body." + k;
let BTIMER = null;   /* { drill, end, t } */

function bodyHome(){
  const L = bodies();
  if (!L.length) return `<div class="center card stack tight"><p class="lead">몸짓 연습을 아직 못 받았어요</p><p class="sub">볼트 훈련 내용에 body 가 들어가면 몇 초 안에 와요.</p></div>`;
  const n = k => bodyList().filter(x => x.drill === k).length;
  return `<div class="center stack"><section class="card stack tight"><span class="pill me">몸짓 연습</span><h2 class="lead">내 시선 · 자세 · 표정 · 거리 · 목소리</h2>
      <p class="sub">거울이나 셀카 화면 앞에서 1~2분 해 보고, 내가 본 것을 골라 적어요. 녹화는 하지 않아요.</p>
      <p class="tiny muted">상대 몸짓으로 호감을 읽는 연습이 아니에요 — 내가 어떻게 보이고 들리는지를 알아채는 연습이에요.</p></section>
    <section class="card"><div class="list">${L.map(b => `<a class="li" href="#body/${esc(b.id)}"><div class="tx"><b>${esc(b.area)} · ${esc(b.title)}</b><span>약 ${esc(Math.round((b.secs || 60) / 60) || 1)}분${n(b.id) ? ` · ${n(b.id)}번 함` : ""}</span></div><span class="go" aria-hidden="true">›</span></a>`).join("")}</div></section>
    ${bodyList().length ? `<section class="card"><h2 class="sec-t">최근 관찰 <a href="#log/body">전체 →</a></h2><div class="list">${bodyList().slice(0, 3).map(bodyRow).join("")}</div></section>` : ""}</div>`;
}
function bodyRow(x){
  return `<a class="li" href="#body/${esc(x.drill)}"><div class="tx"><b>${esc(x.area || "")} · ${esc((x.marks || []).join(" · ") || "관찰 적음")}</b><span>${esc(md(x.at))}${x.note ? " · " + esc(x.note) : ""}</span></div>${x.tension ? `<span class="pill dash">긴장 ${esc(x.tension)}/5</span>` : ""}</a>`;
}
function bodyView(k){
  const b = drillOf(k);
  if (!b) return `<div class="center card stack tight"><p class="lead">이 몸짓 연습을 못 찾았어요</p><a class="btn" href="#body">목록</a></div>`;
  const dk = bodyDraft(b.id), marks = lsGet(dk + ".marks", []), ten = lsGet(dk + ".tension", 0);
  const run = BTIMER && BTIMER.drill === b.id, past = bodyList().filter(x => x.drill === b.id);
  return `<div class="two"><div class="stack" style="max-width:720px;width:100%;margin:0 auto"><a href="#body" class="small">← 몸짓 연습</a>
    <section class="card stack tight"><span class="pill me">${esc(b.area)}</span><h2 class="lead">${esc(b.title)}</h2><p class="sub">${esc(b.why || "")}</p>
      <ol class="small" style="padding-left:20px;margin:0">${(b.how || []).map(h => `<li>${esc(h)}</li>`).join("")}</ol>
      <div class="btns"><button type="button" class="btn ${run ? "" : "pri "}big" data-btimer="${esc(b.id)}">${run ? "멈추기" : `타이머 ${esc(b.secs || 60)}초 시작`}</button>${run ? `<span class="num lead" data-bleft>${Math.max(0, Math.ceil((BTIMER.end - Date.now()) / 1000))}초</span>` : ""}</div>
      <p class="tiny muted">⚠︎ ${esc(b.caution || "")}</p></section>
    <section class="card stack tight" aria-labelledby="bd-ob"><h2 class="sec-t" id="bd-ob">해 보니 어땠나요 (여러 개 골라도 돼요)</h2>
      <div class="chips" role="group" aria-label="내가 본 것">${(b.observe || []).map(o => { const on = marks.includes(o); return `<button type="button" class="chip${on ? " on" : ""}" data-bmark="${esc(o)}" aria-pressed="${on}">${esc(o)}</button>`; }).join("")}</div>
      <details class="more"${ten ? " open" : ""}><summary>긴장 정도 (안 골라도 돼요)</summary><div class="seg" role="radiogroup" aria-label="긴장 정도">${[1, 2, 3, 4, 5].map(n => `<button type="button" role="radio" data-bten="${n}" aria-checked="${ten === n}" aria-pressed="${ten === n}">${n}</button>`).join("")}</div></details>
      <div><label class="lb" for="bd-note">${esc(b.note || "본 것 한 줄")}</label><textarea class="in" id="bd-note" data-draft="${dk}.note" style="min-height:64px" placeholder="예: 생각하는 문장에서 아래를 봤다"></textarea></div>
      <div><label class="lb" for="bd-next">다음에 해 볼 한 가지 (안 써도 돼요)</label><textarea class="in" id="bd-next" data-draft="${dk}.next" style="min-height:56px" placeholder="예: 말끝 한 단어까지 화면 보기"></textarea></div>
      <p class="saved" data-savedline data-ok="쓰는 대로 이 기기에 저장돼요"></p>
      <button type="button" class="btn pri big" data-bsave="${esc(b.id)}">관찰 남기기</button>
      <p class="tiny muted">내가 본 내 모습이에요 — 앱이 판정하지 않아요. 상황극 · 연습처럼 실전 횟수에는 세지 않아요.</p></section>
    ${past.length ? `<section class="card"><h2 class="sec-t">이 연습 기록 ${past.length}개</h2><div class="list">${past.slice(0, 6).map(bodyRow).join("")}</div></section>` : ""}</div>
    <div class="side">${srcLinks(b.src)}</div></div>`;
}
function bodySave(k){
  const b = drillOf(k); if (!b) return;
  if (!LIVE.body) toast("서버 기록을 아직 못 읽어서 이 기기에 먼저 저장해요");
  const dk = bodyDraft(k), marks = lsGet(dk + ".marks", []), ten = lsGet(dk + ".tension", 0);
  const v = id => ((document.getElementById(id) || {}).value || "").trim(), note = v("bd-note"), next = v("bd-next");
  if (!marks.length && !note) { toast("본 것을 하나 고르거나 한 줄 적어 주세요"); return; }
  const x = { id: uid(), drill: b.id, area: b.area, title: b.title, marks, tension: ten || null, note, next, at: nowIso(), ver: D.version || "" };
  BODY[x.id] = x; put("br.body/" + x.id, x);
  logLine("bd-" + x.id, { kind: "body", skill: "body", skillName: b.area, situ: b.title, first: marks.join(" · "), retry: note, next, tension: x.tension, help: [] });
  ["marks", "tension", "note", "next"].forEach(s => { try { localStorage.removeItem(dk + "." + s); } catch (e) {} });
  if (BTIMER) { clearInterval(BTIMER.t); BTIMER = null; }
  toast("관찰을 남겼어요 — 기록 「몸짓」에 보여요"); render();
}
function bodyTimer(k){
  if (BTIMER) { clearInterval(BTIMER.t); const same = BTIMER.drill === k; BTIMER = null; if (same) { render(); return; } }
  const b = drillOf(k); if (!b) return;
  BTIMER = { drill: k, end: Date.now() + (b.secs || 60) * 1000 };
  BTIMER.t = setInterval(() => {
    const left = Math.ceil((BTIMER.end - Date.now()) / 1000), e = document.querySelector("[data-bleft]");
    if (left <= 0) { clearInterval(BTIMER.t); BTIMER = null; toast("시간 끝 — 본 것을 골라 적어요"); safeRender(); return; }
    if (e) e.textContent = left + "초";
  }, 500);
  render();
}
window.BR_BODY_CLICK = function (e, t){
  const r = route(); if (r.v !== "body") return false;
  const bm = t.closest("[data-bmark]"); if (bm) { const dk = bodyDraft(r.drill), m = lsGet(dk + ".marks", []), o = bm.dataset.bmark, i = m.indexOf(o); if (i < 0) m.push(o); else m.splice(i, 1); lsPut(dk + ".marks", m); render(); return true; }
  const bt = t.closest("[data-bten]"); if (bt) { const dk = bodyDraft(r.drill), n = +bt.dataset.bten; lsPut(dk + ".tension", lsGet(dk + ".tension", 0) === n ? 0 : n); render(); return true; }
  const tm = t.closest("[data-btimer]"); if (tm) { bodyTimer(tm.dataset.btimer); return true; }
  const sv = t.closest("[data-bsave]"); if (sv) { bodySave(sv.dataset.bsave); return true; }
  return false;
};
