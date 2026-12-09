/* ───────── 러닝 노트 — 암기 프로젝트 · 즉석 기반 (palace.html 이 끼운다 · 2026-12-09) ─────────
   동욱 「여기서 전반적으로 프로젝트를 만들어서 기존 기반에 기록하는 프로젝트를 만들도록하자. 영회화 100개. 성경영어암송 100개 등 말야.
   그걸 만들어놓은 기반과 매칭해서 기억하는 태스크를 만들어서 하는거지 여기서 편하게」 · 설계 에이전트 볼트 `UI·UX 설계.md` §10.
   읽기  pl.data/mem  {projects:[{id, name, base, goal, src, items:[{n, text, def, face, bind, meta, mission, at, stage, due, rec}]}]}
                      ← 맥 mem_app.py 가 볼트 외국어 암기/암기-<이름>.md (항목이 회화장이면 그 회화장 표)에서
   쓰기  pl.edit      mem-new {name, base, goal, src} · mem-add {project, text, def} · mem-set {project, n, field bind|meta|mission, value, before}
                      · mem-review {project, n, mark ✓|✗, before(다음 복습)} · base-new {name, count, faces[]}  → 맥이 볼트 그 줄만
   항목 k 는 기반의 면에 전화 다이얼 순서로 하나씩 — 면 번호는 맥이 넣을 때 정한다(이미 쓰는 면은 건너뜀).
   단계: 장소와 결합 → 메타반복 → 미션 → 복습. 문장·구절·이름은 코드에 넣지 않는다 — 빈 칸은 빈 칸. */
let MEM = null;
const PJ_STEPS = [["bind", "장소와 결합"], ["meta", "메타반복"], ["mission", "미션"], ["review", "복습"]];
const PJ_NEXT = { 0: 1, 1: 3, 2: 7, 3: 14, 4: 30 };   // 단계 → 다음 복습까지 날 (외국어 암기 안내 — 맥 mem_app.NEXT 와 같음)
const pjList = () => MEM?.projects || [];
const pjSub = () => { const h = decodeURIComponent((location.hash || "").slice(1)); return h.startsWith("proj/") ? h.slice(5) : ""; };
const pjFace = it => (String(it.face || "").match(/\d+-\d+/) || [""])[0];
const pjStep = it => !it.bind ? "bind" : !it.meta ? "meta" : !it.mission ? "mission" : "review";
const pjStepName = k => (PJ_STEPS.find(x => x[0] === k) || ["", ""])[1];
const pjDue = it => !!it.bind && /^\d{4}-\d{2}-\d{2}/.test(String(it.due || "")) && String(it.due).slice(0, 10) <= kday();
const pjPlaceHref = (base, no) => "#place/" + encodeURIComponent(base) + "/" + encodeURIComponent(no);
const PJ_MADE = {};   // 이 화면에서 방금 만들라고 보낸 이름 → 보낸 시각 (맥이 받기 전 틈에도 「만드는 중」)
const pjPend = (kind, f) => EDITS.filter(x => x.kind === kind && x.status === "올림" && (!f || f(x)));
const pjErr = f => { const e = EDITS.filter(x => String(x.kind).match(/^(mem|base)-/) && x.status === "못 넣음" && f(x)).sort((a, b) => String(b.at).localeCompare(String(a.at)))[0];
  return e && Date.now() - Date.parse(e.doneAt || e.at || 0) < 864e5 ? e.err || "볼트에 넣지 못했어요" : ""; };
function pjToday(pr){   // 오늘 할 일 하나 — 복습 → 미션·메타반복 → 새 결합
  const its = pr.items || [], due = its.filter(pjDue);
  if (due.length) return { it: due[0], what: "복습", more: due.length };
  const go = its.find(it => it.bind && (!it.meta || !it.mission)); if (go) return { it: go, what: pjStepName(pjStep(go)) };
  const nb = its.find(it => !it.bind && it.text); if (nb) return { it: nb, what: "장소와 결합" };
  return null;
}
function pjBar(pr){
  const its = pr.items || [], goal = pr.goal || its.length || 1, n = its.filter(it => it.bind).length;
  return `<div class="bar" role="img" aria-label="결합 ${n}/${goal}"><i class="b" style="width:${Math.min(100, its.length / goal * 100)}%"></i><i class="f" style="width:${Math.min(100, n / goal * 100)}%"></i></div>`;
}
function pjTaskLink(pr, t){
  if (!t) return (pr.items || []).length ? `<span>오늘 할 일이 없어요 — 넣은 항목을 다 했어요</span>` : `<span>항목이 아직 없어요 — 넣으면 기반 면에 하나씩 짝지어져요</span>`;
  const f = pjFace(t.it);
  return `<span>${esc(t.it.n)}번 · ${esc(t.what)}${t.more > 1 ? ` (복습 ${t.more})` : ""}${f ? " · 면 " + esc(f) : " · 면 없음"}</span>`;
}

/* ---------- 오늘 탭 한 칸 ---------- */
function pjTodayHtml(){
  if (!MEM) return "";
  const ps = pjList();
  if (!ps.length) return `<section class="card stack"><div class="meta"><h2>암기 프로젝트</h2><a class="small" href="#proj/new">＋ 만들기</a></div><p class="small muted">목록을 기반의 면에 하나씩 놓고 외우는 프로젝트를 만들 수 있어요.</p></section>`;
  return `<section class="card stack"><div class="meta"><h2>암기 프로젝트 ${ps.length}</h2><a class="small" href="#proj">전체 →</a></div><div class="list">${ps.map(pr => {
    const t = pjToday(pr), f = t && pjFace(t.it), n = (pr.items || []).filter(it => it.bind).length;
    return `<a class="row" href="${t && f ? pjPlaceHref(pr.base, f) + "/" + encodeURIComponent(pr.id + "-" + t.it.n) : "#proj/" + encodeURIComponent(pr.id)}"><span class="pill acc mono">결합 ${n}/${pr.goal || "—"}</span><div class="t"><b>${esc(pr.name)}</b>${pjTaskLink(pr, t)}</div></a>`; }).join("")}</div></section>`;
}

/* ---------- 프로젝트 탭 ---------- */
function renderProj(){
  if (!MEM) return `<section class="card"><p class="empty">${mode === "local" ? "기록 저장소에 연결되지 않아 프로젝트를 못 불러왔어요." : "암기 프로젝트를 불러오는 중이에요…"}</p></section>`;
  const sub = pjSub();
  if (sub === "new") return pjNewHtml();
  if (sub) { const pr = pjList().find(x => x.id === sub); return pr ? pjPageHtml(pr) : (pjPend("mem-new", x => x.name === sub).length || Date.now() - (PJ_MADE[sub] || 0) < 90000 ? `<section class="card"><a class="small" href="#proj">‹ 프로젝트</a><p class="empty">「${esc(sub)}」를 볼트에 만드는 중이에요 — 몇 초 뒤 여기 떠요.</p></section>` : `<section class="card stack"><a class="small" href="#proj">‹ 프로젝트</a><p class="empty">「${esc(sub)}」 프로젝트가 볼트에 없어요.</p></section>`); }
  const making = pjPend("mem-new").filter(x => !pjList().some(p => p.name === x.name));
  const err = pjErr(x => x.kind === "mem-new");
  return `<section class="card stack"><h3>암기 프로젝트</h3><p class="small muted">목록(문장 · 구절)을 기반의 면에 전화 다이얼 순서로 하나씩 놓고, 항목마다 장소와 결합 → 메타반복 → 미션 → 복습으로 외워요. 내용은 볼트 「외국어 암기」에 남아요.</p>
    <div class="btns"><a class="btn primary" href="#proj/new">＋ 새 프로젝트</a><a class="btn ghost" href="#place/new">＋ 즉석 기반 만들기</a></div>${err ? `<p class="note">${esc(err)}</p>` : ""}</section>` +
    (pjList().length || making.length ? pjList().map(pr => { const t = pjToday(pr), its = pr.items || [];
      return `<a class="card stack" href="#proj/${encodeURIComponent(pr.id)}" style="text-decoration:none;color:inherit"><div class="meta"><b style="font-size:17px">${esc(pr.name)}</b><span class="small muted">기반 ${esc(pr.base.replace(/^궁전-/, ""))}</span></div>
        ${pjBar(pr)}<p class="small"><span class="mono">결합 ${its.filter(it => it.bind).length}/${pr.goal || "—"}</span> · 넣은 항목 ${its.length} · 오늘 복습 ${its.filter(pjDue).length}</p><p class="small muted">${pjTaskLink(pr, t)}</p></a>`; }).join("") +
      making.map(x => `<section class="card"><p class="small muted" role="status">「${esc(x.name)}」 프로젝트를 볼트에 만드는 중이에요 — 몇 초 뒤 여기 떠요.</p></section>`).join("")
    : `<section class="card"><p class="empty">아직 프로젝트가 없어요.<br>「＋ 새 프로젝트」로 이름 · 기반 · 목표 수를 정하면 시작돼요.</p></section>`);
}
function baseOpts(sel){
  return pals().map(p => { const n = slotsOf(p).length; return `<option value="${esc(p.name)}"${p.name === sel ? " selected" : ""}>${esc(p.name.replace(/^궁전-/, ""))}${p.kind === "즉석" ? " (즉석)" : ""} — 면 ${n}</option>`; }).join("");
}
function pjNewHtml(){
  const cnt = c => FOREIGN.filter(t => t.cat === c).length, en = cnt("영어 회화"), zh = cnt("중국어 회화");
  return `<section class="card stack"><a class="small" href="#proj">‹ 프로젝트</a><h3>새 암기 프로젝트</h3>
    <label class="small muted">이름<input class="pl-in" id="pjName" maxlength="40" placeholder="예: 영회화 100 · 성경영어암송 100"></label>
    <label class="small muted">기반 — 항목을 놓을 장소 (면 순서대로 하나씩)<select class="pl-in" id="pjBase">${baseOpts()}</select></label>
    <p class="small"><a href="#place/new">＋ 즉석 기반을 먼저 만들기</a></p>
    <label class="small muted">목표 수<input class="pl-in" id="pjGoal" type="number" min="1" max="1000" value="100" inputmode="numeric"></label>
    <label class="small muted">항목은 어디서
      <select class="pl-in" id="pjSrc"><option value="">여기서 직접 넣기 (이 프로젝트 노트의 표)</option><option value="영어 회화장"${en ? " selected" : ""}>영어 회화장 표 — 지금 ${en}줄</option><option value="중국어 회화장">중국어 회화장 표 — 지금 ${zh}줄</option></select></label>
    <p class="small muted">문장 · 구절은 앱이 지어 넣지 않아요. 고른 표에 있는 것과 여기서 넣는 것만 들어가요.</p>
    <div class="btns"><button class="btn primary" data-pj="new" ${canWrite() ? "" : "disabled"}>프로젝트 만들기</button></div></section>`;
}
function pjPageHtml(pr){
  const its = pr.items || [], cnt = k => its.filter(it => it.text && pjStep(it) === k).length;
  const adding = pjPend("mem-add", x => x.project === pr.name), err = pjErr(x => x.project === pr.name), t = pjToday(pr);
  const left = Math.max(0, (pr.goal || 0) - its.length - adding.length);
  return `<section class="card stack"><a class="small" href="#proj">‹ 프로젝트</a>
    <div class="meta"><h3>${esc(pr.name)}</h3><a class="small" href="#place/${encodeURIComponent(pr.base)}">기반 ${esc(pr.base.replace(/^궁전-/, ""))} →</a></div>
    ${pjBar(pr)}<p class="small"><span class="mono">결합 ${its.filter(it => it.bind).length}/${pr.goal || "—"}</span> · 넣은 항목 ${its.length}${pr.src ? ` · 항목은 「${esc(pr.src)}」 표` : ""}</p>
    <div class="chips">${PJ_STEPS.map(([k, nm]) => `<span class="pill">${esc(nm)} 차례 <b class="mono">${cnt(k)}</b></span>`).join("")}<span class="pill${its.some(pjDue) ? " warn" : ""}">오늘 복습 <b class="mono">${its.filter(pjDue).length}</b></span></div>
    <p class="small"><b>오늘 할 일</b> · ${pjTaskLink(pr, t)}${t && pjFace(t.it) ? ` <a class="btn ghost sm" href="${pjPlaceHref(pr.base, pjFace(t.it))}/${encodeURIComponent(pr.id + "-" + t.it.n)}">그 면 열기 →</a>` : ""}</p>
    ${err ? `<p class="note">${esc(err)}</p>` : ""}</section>
  <section class="card stack"><h2>항목 넣기</h2>
    <label class="small muted">문장 · 구절<textarea class="pl-in" id="pjText" maxlength="300" rows="2"></textarea></label>
    <label class="small muted">뜻 (비워도 돼요)<input class="pl-in" id="pjDef" maxlength="300"></label>
    <div class="btns"><button class="btn primary" data-pj="add" data-id="${esc(pr.id)}" ${canWrite() ? "" : "disabled"}>넣기 — 다음 빈 면에</button></div>
    <details class="mt"><summary class="small">여러 줄 한 번에 붙여넣기</summary>
      <label class="small muted">한 줄에 하나 · 「문장 | 뜻」 (뜻은 없어도 돼요)<textarea class="pl-in" id="pjBulk" rows="5"></textarea></label>
      <div class="btns"><button class="btn ghost" data-pj="bulk" data-id="${esc(pr.id)}" ${canWrite() ? "" : "disabled"}>모두 넣기</button></div></details>
    ${adding.length ? `<p class="small muted" role="status">${adding.length}개를 볼트에 넣는 중이에요 — 맥이 면을 정해 줘요.</p>` : ""}</section>
  <section class="card stack"><h2>항목 ${its.length}${pr.goal ? " / " + pr.goal : ""}</h2>
    ${its.length ? `<div class="list">${its.map(it => { const f = pjFace(it), st = pjStep(it);
      return `<a class="row" href="${f ? pjPlaceHref(pr.base, f) + "/" + encodeURIComponent(pr.id + "-" + it.n) : "#proj/" + encodeURIComponent(pr.id)}"><span class="mono small" style="min-width:2.4em;color:var(--accent)">${esc(f || "면?")}</span><div class="t"><b>${it.text ? esc(it.text) : `<span class="muted">(빈 칸)</span>`}</b><span>${esc(it.n)}번 · ${pjDue(it) ? "오늘 복습" : esc(pjStepName(st)) + " 차례"}${it.def ? " · " + esc(it.def) : ""}</span></div></a>`; }).join("")}</div>`
      : `<p class="small muted">${pr.src ? `「${esc(pr.src)}」 표가 비어 있어요(0줄). 위 칸에 넣으면 그 표에 한 줄씩 더해져요.` : "아직 항목이 없어요. 위 칸에 넣으면 기반의 다음 빈 면에 놓여요."}</p>`}
    ${left ? `<p class="ln-empty small">남은 자리 ${left} — 비어 있어요</p>` : ""}</section>`;
}

/* ---------- 즉석 기반 만들기 (#place/new) ---------- */
function baseNewHtml(){
  const err = pjErr(x => x.kind === "base-new"), making = pjPend("base-new");
  const rows = [[1, 2, 3], [4, 5, 6], [7, 8, 9], [10]];
  return `<section class="card stack"><a class="small" href="#place">‹ 장소</a><h3>즉석 기반 만들기</h3>
    <p class="small muted">몸 · 눈앞 물건처럼 그 자리에서 바로 쓸 자리예요. 이름과 자리 이름은 직접 정해요 — 앱은 지어 넣지 않아요.</p>
    <label class="small muted">기반 이름<input class="pl-in" id="bnName" maxlength="40" placeholder="예: 몸 · 책상 · 내 방"></label>
    <label class="small muted">자리 수 (1~30 · 10개 = 1장)<input class="pl-in" id="bnCount" type="number" min="1" max="30" value="10" inputmode="numeric"></label>
    <span class="lbl">자리 이름 — 1장 (비워도 돼요 · 나중에 장소 탭에서)</span>
    <div class="dial">${rows.map(r => `<div class="dial-row">${r.map(k => `<input class="pl-in bn-f" data-k="${k}" maxlength="40" aria-label="${k}번째 자리 이름" placeholder="${k === 10 ? "0" : k}"${k === 10 ? ` style="grid-column:2"` : ""}>`).join("")}</div>`).join("")}</div>
    <div class="btns"><button class="btn primary" data-pj="base" ${canWrite() ? "" : "disabled"}>기반 만들기</button></div>
    ${making.length ? `<p class="small muted" role="status">「${esc(making[0].name)}」 기반을 볼트에 만드는 중이에요…</p>` : ""}${err ? `<p class="note">${esc(err)}</p>` : ""}</section>`;
}

/* ---------- 면 판 — 이 면에 놓인 프로젝트 항목 (pl-face.js faceHtml 이 부른다) ---------- */
function pjOnFace(pal, no){
  const out = [];
  pjList().forEach(pr => { if (pr.base === pal) (pr.items || []).forEach(it => { if (pjFace(it) === no && it.text) out.push({ pr, it }); }); });
  return out;
}
const pjAsSent = (pr, it) => ({ term: it.text, def: it.def, pic: it.bind, cat: "", _pj: pr.id, _n: it.n });
function pjItemHtml(pr, it, k, pal){
  const st = pjStep(it), t = pjAsSent(pr, it), kw = sentWords(t), cb = CB[t.term];
  const pend = pjPend("mem-set", x => x.project === pr.name && String(x.n) === String(it.n)).concat(pjPend("mem-review", x => x.project === pr.name && String(x.n) === String(it.n)));
  const err = pjErr(x => x.project === pr.name && String(x.n) === String(it.n));
  const focus = decodeURIComponent((location.hash || "").split("/")[3] || "") === pr.id + "-" + it.n;
  const stage = +it.stage || 0, ok = Math.min(5, stage + 1), okDays = ok >= 5 ? 0 : PJ_NEXT[ok];
  const box = (f, lbl, ph) => `<label class="small muted">${lbl}<input class="pl-in" id="mi-${f}-${k}" maxlength="300" value="${esc(it[f] || "")}" placeholder="${esc(ph)}"></label><div class="btns"><button class="btn ghost sm" data-mi="${f}" data-pj="${esc(pr.id)}" data-n="${esc(it.n)}" data-k="${k}">${lbl.split(" ")[0]} 볼트에 넣기</button></div>`;
  return `<div class="stack mi${focus ? " mi-on" : ""}" id="mi-${esc(pr.id)}-${esc(it.n)}" style="gap:10px">
    <span class="lbl" style="margin:0">암기 프로젝트 「${esc(pr.name)}」 · ${esc(it.n)}번 · 지금 <b>${esc(pjDue(it) ? "복습" : pjStepName(st))}</b></span>
    <div class="stg" role="list" aria-label="단계">${PJ_STEPS.map(([s, nm]) => `<span role="listitem" class="${(s === "bind" ? !!it.bind : s === "meta" ? !!it.meta : s === "mission" ? !!it.mission : stage > 0) ? "on" : ""}">${s === st ? "▼ " : ""}${esc(nm)}</span>`).join("")}</div>
    <p class="sent">${esc(it.text)}</p>${it.def ? `<p class="small">${esc(it.def)}</p>` : ""}
    ${kw.length ? `<div class="chips" aria-label="단어장 매개">${kw.map(w => `<button class="chip" data-wopen="${esc(w.id)}">${esc(w.term)}${w.hook ? `<span>${esc(w.hook)}</span>` : `<span>매개 없음</span>`}</button>`).join("")}</div>` : ""}
    <label class="small muted">① 장소와 결합 — 이 자리에서 벌어지는 장면 (핵심 단어 이미지를 영어 어순대로 · 모르는 단어는 발음매개로)
      <textarea class="pl-in" id="scTx${k}" maxlength="200" rows="3">${esc(it.bind || "")}</textarea></label>
    <div class="btns"><button class="btn ghost sm" data-mi="bind" data-pj="${esc(pr.id)}" data-n="${esc(it.n)}" data-k="${k}">결합 볼트에 넣기</button>
      <button class="btn gold sm" data-fe="cb" data-term="${esc(t.term)}" ${cb?.busy ? "disabled" : ""}>${cb?.busy ? "추천 만드는 중…" : "💡 이렇게 결합해서 외우세요"}</button></div>
    ${cbHtml(t, k)}
    ${box("meta", "② 메타반복 — 단어·구조를 바꿔 써 본 문장", "바꿔 써 본 문장")}
    ${box("mission", "③ 미션 — 이 문장으로 해 본 것", "언제 · 어디서 써 봤나")}
    <div class="stack" style="gap:6px"><span class="lbl" style="margin:0">④ 복습</span>
      ${it.bind ? `<p class="small mono muted">단계 ${esc(it.stage || "0")} · 다음 복습 ${esc(it.due || "—")}${it.rec ? " · 기록 " + esc(it.rec) : ""}</p>
        ${pjDue(it) ? `<p class="small muted">면을 떠올리고 장면을 따라 문장을 먼저 말한 뒤 눌러요.</p><div class="ln-grade" style="grid-template-columns:1fr 1fr"><button class="btn ghost" data-mi="bad" data-pj="${esc(pr.id)}" data-n="${esc(it.n)}">✗ 틀림<small>내일 다시</small></button><button class="btn primary" data-mi="ok" data-pj="${esc(pr.id)}" data-n="${esc(it.n)}">✓ 맞음<small>${okDays ? okDays + "일 뒤" : "장기 기억"}</small></button></div>` : ""}`
        : `<p class="small muted">결합을 넣으면 내일부터 복습이 시작돼요.</p>`}</div>
    ${pend.length ? `<p class="small muted" role="status">볼트에 넣는 중이에요…</p>` : ""}${err ? `<p class="note">${esc(err)}</p>` : ""}
  </div>`;
}

document.addEventListener("click", e => {
  const m = e.target.closest("[data-mi]");
  if (m) {
    const pr = pjList().find(x => x.id === m.dataset.pj), it = pr?.items.find(x => String(x.n) === m.dataset.n); if (!pr || !it) return;
    const a = m.dataset.mi;
    if (a === "ok" || a === "bad") { sendEdit({ kind: "mem-review", project: pr.name, n: it.n, mark: a === "ok" ? "✓" : "✗", before: it.due || "" }, a === "ok" ? "✓ 맞음 — 볼트 표에 넣어요" : "✗ 틀림 — 내일 다시"); return; }
    const el = document.getElementById(a === "bind" ? "scTx" + m.dataset.k : "mi-" + a + "-" + m.dataset.k), v = el?.value.trim() || "";
    document.activeElement?.blur?.();
    if (v === (it[a] || "")) { toast("바뀐 게 없어요"); return; }
    sendEdit({ kind: "mem-set", project: pr.name, n: it.n, field: a, value: v, before: it[a] || "" }, `${it.n}번 ${pjStepName(a)}을 볼트에 넣어요`);
    return;
  }
  const b = e.target.closest("[data-pj]"); if (!b || b.dataset.mi) return;
  const a = b.dataset.pj, val = id => document.getElementById(id)?.value.trim() || "";
  if (a === "new") {
    const name = val("pjName"), base = val("pjBase"), goal = +val("pjGoal") || 0;
    if (!name) { toast("이름을 적어 주세요 — 이름은 직접 정해요"); document.getElementById("pjName")?.focus(); return; }
    if (!base) { toast("기반을 골라 주세요 — 없으면 즉석 기반을 먼저 만들어요"); return; }
    if (pjList().some(p => p.name === name)) { toast("같은 이름의 프로젝트가 있어요"); return; }
    document.activeElement?.blur?.();
    if (sendEdit({ kind: "mem-new", name, base, goal: goal || 100, src: val("pjSrc") }, `「${name}」 프로젝트를 볼트에 만들어요`)) { const id = name.replace(/[\\/:*?"<>|#^\[\]]/g, " ").replace(/\s+/g, " ").trim(); PJ_MADE[id] = Date.now(); location.hash = "proj/" + encodeURIComponent(id); }
    return;
  }
  if (a === "add" || a === "bulk") {
    const pr = pjList().find(x => x.id === b.dataset.id); if (!pr) return;
    const list = a === "add" ? [[val("pjText"), val("pjDef")]] : val("pjBulk").split("\n").map(l => l.split("|").map(s => s.trim())).filter(x => x[0]);
    if (!list.length || !list[0][0]) { toast("넣을 문장을 적어 주세요"); return; }
    const have = new Set((pr.items || []).map(it => it.text));
    const todo = list.filter(([t]) => !have.has(t));
    if (todo.length < list.length) toast(`이미 있는 ${list.length - todo.length}개는 빼고 넣어요`);
    document.activeElement?.blur?.();
    todo.forEach(([text, def]) => sendEdit({ kind: "mem-add", project: pr.name, text, def: def || "" }));
    if (todo.length) { toast(`${todo.length}개를 볼트에 넣어요 — 맥이 다음 빈 면에 놓아요`); ["pjText", "pjDef", "pjBulk"].forEach(id => { const el = document.getElementById(id); if (el) el.value = ""; }); }
    return;
  }
  if (a === "base") {
    const name = val("bnName"), count = Math.max(1, Math.min(30, +val("bnCount") || 10));
    if (!name) { toast("기반 이름을 적어 주세요 — 이름은 직접 정해요"); document.getElementById("bnName")?.focus(); return; }
    const faces = [...document.querySelectorAll(".bn-f")].sort((x, y) => x.dataset.k - y.dataset.k).map(x => x.value.trim());
    document.activeElement?.blur?.();
    if (sendEdit({ kind: "base-new", name, count, faces }, `「${name}」 기반을 볼트에 만들어요 — 몇 초 뒤 장소에 떠요`)) location.hash = "place";
  }
});

/* 즉석 기반 — 자리 수를 줄이면 넘는 자리 이름 칸은 숨긴다 */
document.addEventListener("input", e => {
  if (e.target.id !== "bnCount") return;
  const n = Math.max(1, Math.min(30, +e.target.value || 10));
  document.querySelectorAll(".bn-f").forEach(el => { el.hidden = +el.dataset.k > n; });
});
