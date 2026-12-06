/* ───────── 러닝 노트 — 체화 탭 · 오늘 떠올리기 (palace.html 이 끼운다 · 2026-12-05 동욱 「러닝 노트」 1차) ─────────
   읽기  pl.data/learn  {pages, logs} ← 맥 learn_app.py 가 볼트 1_MyBrain/학습/체화/*.md · 학습 로그/*.md 에서
   쓰기  pl.edit/<id>   {kind "review", src learn|log, file, key, date "MM-DD", mark ✓|△|✗, before} → 맥이 그 「복습:」 줄에
   채점은 5초 기다렸다가 보낸다 — 그 사이 「되돌리기」를 누르면 아무것도 안 보낸다.
   펼친 페이지 순서 (2026-12-06 동욱 「외울 부분만 첨삭하고 해설을 자세히 볼 수 있는 칸」): ① 이해(해설) → ② 외울 부분(흐름) → ③ 기반에 놓기 → ④ 복습
     첨삭  pl.edit {kind "learn-edit", file, flow[외울 줄], look[참고로 둔 줄 → 「📌 찾아봄」], state, rank, before} → 맥이 노트 「## 흐름」·「## 찾아봄」·상태·순위에
     해설  pl.edit {kind "learn-expl", file, expl {all, lines [{line, why, ex, ctx}]}} → 맥이 노트 「## 해설」에 (줄마다 「### n. 흐름 줄」 + 왜 · 예시 · 원래 맥락)
           읽기는 pl.data/learn pages[].expl 같은 모양. 「Brainy에게 해설 받기」는 초안만 — 동욱이 고쳐 「볼트에 넣기」를 눌러야 저장.
     기반에 놓기 = pl-proj.js 결합 추천 창 (외울 줄을 기존 기반 · 즉석 기반 자리에 하나씩) · 놓인 것은 pages[].placed [{line, slot}] + 올린 place 요청
   상태 표시 한 벌 (색만으로 말하지 않음): ○ 글로 본 것(대기) · ◐ 외우는 중 · ● 내 지식(체화됨). 외우는 중은 3개까지. */
let LEARN = null;
const LN = { open: false, hide: false, undo: null, edit: null, draft: null, ex: {}, exOpen: new Set() };   // edit = 첨삭 중인 페이지 · ex = 해설 초안 {id, busy, err, draft}
const LN_ST = { "대기": { ic: "○", word: "글로 본 것", cls: "wait" }, "외우는 중": { ic: "◐", word: "외우는 중", cls: "on" }, "체화됨": { ic: "●", word: "내 지식", cls: "done" } };
const LN_MAX = 3;
/* 첨삭(learn-edit)·해설(learn-expl)은 맥이 볼트 노트에 넣기 전까지 올린 요청을 페이지에 먼저 얹는다 */
const lnPages = () => (LEARN?.pages || []).map(lnView);
function lnView(p){
  const e = EDITS.filter(x => x.file === p.id && x.status === "올림" && (x.kind === "learn-edit" || x.kind === "learn-expl")).sort((a, b) => String(a.at).localeCompare(String(b.at)));
  if (!e.length) return p;
  const v = { ...p, pend: true };
  e.forEach(x => { if (x.kind === "learn-edit") ["flow", "look", "state", "rank"].forEach(k => { if (x[k] != null) v[k] = x[k]; }); else v.expl = x.expl; });
  return v;
}
const lnLogs = () => LEARN?.logs || [];
const lnHash = () => decodeURIComponent((location.hash || "").slice(1));
const lnSub = () => { const h = lnHash(); return h.startsWith("learn/") ? h.slice(6) : ""; };
const lnLink = s => esc(String(s || "")).replace(/\[\[([^\]|#]+)(?:[#|][^\]]*)?\]\]/g, (m, t) => `<span class="ln-ref">${t}</span>`);
const lnMd = iso => iso.slice(5);
const lnAdd = (iso, n) => { const d = new Date(iso + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const lnDays = (a, b) => Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 864e5);

/* 아직 맥이 넣지 않은 채점은 화면에 먼저 얹는다 (넣고 나면 pl.data/learn 이 같은 값을 준다) */
function lnPend(src, file, key){ return EDITS.filter(x => x.kind === "review" && x.src === src && x.file === file && (src !== "log" || x.key === key)); }
function lnSlots(it){
  const slots = (it.due || []).map(s => ({ ...s }));
  lnPend(it.src, it.file, it.key).filter(x => x.status === "올림" || (x.status === "끝" && String(x.doneAt || "") > String(LEARN?.updatedAt || ""))).forEach(x => { const s = slots.find(y => y.md === x.date && !y.mark); if (s) s.mark = x.mark; });
  if (LN.undo && LN.undo.it.id === it.id) { const s = slots.find(y => y.md === LN.undo.md && !y.mark); if (s) s.mark = LN.undo.mark; }
  return slots;
}
const lnErr = it => { const e = lnPend(it.src, it.file, it.key).filter(x => x.status === "못 넣음").sort((a, b) => String(b.at).localeCompare(String(a.at)))[0]; return e && Date.now() - Date.parse(e.doneAt || e.at || 0) < 864e5 ? e.err || "볼트에 넣지 못했어요" : ""; };
/* 체화 페이지 · 로그 칸 → 떠올릴 것 한 벌 */
const lnItemPage = p => ({ id: "p:" + p.id, src: "learn", file: p.id, key: "", kind: "체화 토막", title: p.title, ask: p.ask[0] || "「" + p.title + "」 흐름을 내 말로 설명해 봐", flow: p.flow, due: p.due, dueLine: p.dueLine, page: p });
const lnItemLog = c => ({ id: "l:" + c.id, src: "log", file: c.file, key: c.key, kind: "학습 로그", title: c.topic, ask: c.ask || "「" + c.topic + "」에서 배운 것을 내 말로 말해 봐", flow: c.learned ? [c.learned] : [], due: c.due, dueLine: c.dueLine, log: c });
function lnNext(it){ const sl = lnSlots(it); return sl.find(s => !s.mark) || null; }
function lnDue(){
  const today = kday(), out = [];
  lnPages().filter(p => p.state === "외우는 중").forEach(p => { const it = lnItemPage(p), n = lnNext(it); if (n && n.iso <= today) out.push({ it, slot: n }); });
  lnLogs().forEach(c => { const it = lnItemLog(c), n = lnNext(it); if (n && n.iso <= today) out.push({ it, slot: n }); });
  return out.sort((a, b) => (a.it.src === b.it.src ? 0 : a.it.src === "learn" ? -1 : 1) || a.slot.iso.localeCompare(b.slot.iso));
}
/* 채점하면 다음 날짜가 어떻게 되나 — 맥 learn_app.grade 와 같은 셈 (단추 글에 미리 보여 준다) */
function lnPreview(it, slot, mark){
  const sl = lnSlots(it), i = sl.findIndex(s => s.md === slot.md && !s.mark), today = kday();
  if (mark === "✗") return lnMd(lnAdd(today, 1));
  const nx = sl[i + 1]; if (!nx) return "";
  if (mark === "△") { const gap = i > 0 ? Math.max(1, lnDays(sl[i - 1].iso, sl[i].iso)) : 1, base = today > sl[i].iso ? today : sl[i].iso, n = lnAdd(base, gap); return lnMd(n < nx.iso ? n : nx.iso); }
  return lnMd(nx.iso);
}
function lnDots(it){
  const sl = lnSlots(it), nx = sl.find(s => !s.mark);
  return `<span class="ln-dots" role="img" aria-label="복습 ${sl.filter(s => s.mark).length}/${sl.length}">${sl.map(s => `<i class="${s.mark === "✓" ? "ok" : s.mark === "△" ? "mid" : s.mark === "✗" ? "bad" : s === nx ? "nx" : ""}"></i>`).join("")}</span>`;
}

/* ---------- 채점 (5초 되돌리기) ---------- */
function lnGrade(id, mark){
  const d = lnDue().find(x => x.it.id === id); if (!d) return;
  if (!canWrite()) { toast("기록 저장소에 연결된 뒤 채점할 수 있어요"); return; }
  lnFlush();
  const { it, slot } = d, next = lnPreview(it, slot, mark);
  LN.undo = { it, md: slot.md, mark, timer: setTimeout(lnFlush, 5000) };
  LN.open = false;
  render();
  lnUndoBar(`${mark === "✓" ? "✓ 떠올림" : mark === "△" ? "△ 헷갈림" : "✗ 못 떠올림"} — 「${it.title.slice(0, 24)}」${next ? " · 다음 " + next : ""}`);
}
function lnFlush(){
  const u = LN.undo; if (!u) return;
  clearTimeout(u.timer); LN.undo = null; lnUndoBar("");
  sendEdit({ kind: "review", src: u.it.src, file: u.it.file, key: u.it.key, date: u.md, mark: u.mark, before: u.it.dueLine }, "볼트 「복습:」 줄에 넣어요");
}
function lnUndo(){ const u = LN.undo; if (!u) return; clearTimeout(u.timer); LN.undo = null; lnUndoBar(""); render(); toast("되돌렸어요 — 볼트에는 아무것도 안 보냈어요"); }
function lnUndoBar(msg){
  let el = document.getElementById("lnUndo");
  if (!msg) { if (el) el.hidden = true; return; }
  if (!el) { el = document.createElement("div"); el.id = "lnUndo"; el.setAttribute("role", "status"); document.body.appendChild(el); }
  el.innerHTML = `<span>${esc(msg)}</span><button type="button" class="btn sm" data-ln="undo">되돌리기</button>`; el.hidden = false;
}
window.addEventListener("pagehide", lnFlush);

/* ---------- 오늘 — 첫 카드 하나 ---------- */
function lnTodayHtml(){
  if (!LEARN) return mode === "local" ? "" : `<section class="card"><p class="empty">체화 페이지를 불러오는 중이에요…</p></section>`;
  const due = lnDue(), on = lnPages().filter(p => p.state === "외우는 중");
  const map = `<section class="card stack"><div class="meta"><h2>외우는 중 ◐ ${on.length}/${LN_MAX}</h2><a class="small" href="#learn">체화 전체 →</a></div>
    ${on.length ? `<div class="list">${on.map(p => { const it = lnItemPage(p), n = lnNext(it); return `<a class="row" href="#learn/${encodeURIComponent(p.id)}"><span class="ln-st on" aria-hidden="true">◐</span><div class="t"><b>${esc(p.title)}</b><span>${n ? "다음 복습 " + esc(n.md) : "복습 다 했어요 — 체화됐는지 볼 차례"}</span></div>${lnDots(it)}</a>`; }).join("")}</div>` : ""}
    ${on.length < LN_MAX ? `<p class="ln-empty small">빈자리 ${LN_MAX - on.length}개${lnWait()[0] ? ` — 다음 순위 「${esc(lnWait()[0].title)}」` : " — 대화에서 「이거 학습해」라고 하면 여기 놓여요"}</p>` : ""}
    ${lnMapLine()}</section>`;
  if (!due.length) {
    const up = on.map(p => ({ p, n: lnNext(lnItemPage(p)) })).filter(x => x.n).sort((a, b) => a.n.iso.localeCompare(b.n.iso))[0];
    return `<section class="card stack"><h2>오늘 떠올리기</h2><p>${up ? `오늘 떠올릴 것이 없어요. 「${esc(up.p.title)}」 다음 복습은 <b>${esc(up.n.md)}</b>이에요.` : "오늘 떠올릴 것이 없어요."}</p></section>` + map;
  }
  const { it, slot } = due[0], err = lnErr(it), body = LN.open;
  const flow = it.flow.length ? `<ol class="ln-flow">${it.flow.map(f => `<li>${lnLink(f)}</li>`).join("")}</ol>` : `<p class="small muted">흐름이 비어 있어요 — 볼트 페이지에 「## 흐름」을 적으면 여기 떠요.</p>`;
  const btn = (m, cls, label) => { const n = lnPreview(it, slot, m); return `<button class="btn ${cls}" data-lngrade="${m}" data-id="${esc(it.id)}">${label}${n ? `<small>${m === "✗" ? "내일 " + n + " 다시" : m === "△" ? "다음 " + n : "다음 " + n}</small>` : m === "✓" ? "<small>마지막 복습</small>" : ""}</button>`; };
  return `<section class="card stack ln-card" aria-label="오늘 떠올리기">
    <div class="meta"><h2>오늘 떠올리기 · ${due.length}개 중 1번째</h2><span class="small muted mono">${esc(slot.md)} 차례</span></div>
    <div class="steps" aria-hidden="true">${due.map((_, i) => `<i class="${i === 0 ? "on" : ""}"></i>`).join("")}</div>
    <div class="chips"><span class="pill acc">${esc(it.kind)}</span>${it.page ? `<span class="pill acc">◐ 외우는 중</span>` : ""}${lnDots(it)}</div>
    <p class="small muted">${esc(it.title)}</p>
    <p class="ln-q">${lnLink(it.ask)}</p>
    ${body ? flow + `<div class="ln-grade">${btn("✗", "ghost", "✗ 못 떠올림")}${btn("△", "ghost", "△ 헷갈림")}${btn("✓", "primary", "✓ 떠올림")}</div>`
      : `<p class="small muted">소리 내어 끝까지 설명해 본 뒤 펼쳐요.</p><button class="btn primary" data-ln="open">흐름 펼치기 <span class="mono small ln-key">Space</span></button>`}
    ${err ? `<p class="note">${esc(err)}</p>` : ""}
    <div class="btns">${it.page ? `<a class="btn ghost sm" href="#learn/${encodeURIComponent(it.page.id)}">페이지 열기 →</a>` : ""}</div>
  </section>` + (due.length > 1 ? `<section class="card stack"><h2>오늘 남은 것 ${due.length - 1}</h2><div class="list">${due.slice(1).map(x => `<div class="row" style="cursor:default"><span class="pill acc">${esc(x.it.kind)}</span><div class="t"><b>${esc(x.it.title)}</b><span>${esc(x.slot.md)} 차례</span></div></div>`).join("")}</div></section>` : "") + map;
}
const lnWait = () => lnPages().filter(p => p.state === "대기").sort((a, b) => a.rank - b.rank);
function lnMapLine(){
  const n = s => lnPages().filter(p => p.state === s).length;
  return `<p class="ln-map small"><span class="ln-st wait">○</span> 글로 본 것 <b class="mono">${n("대기")}</b> · <span class="ln-st on">◐</span> 외우는 중 <b class="mono">${n("외우는 중")}</b> · <span class="ln-st done">●</span> 내 지식 <b class="mono">${n("체화됨")}</b> · 학습 로그 칸 <b class="mono">${lnLogs().length}</b></p>`;
}

/* ---------- 체화 탭 ---------- */
function renderLearn(){
  if (!LEARN) return `<section class="card"><p class="empty">${mode === "local" ? "기록 저장소에 연결되지 않아 체화 페이지를 못 불러왔어요.<br>인터넷을 확인하고 새로고침해 주세요." : "체화 페이지를 불러오는 중이에요…<br>맥 동기화가 볼트 「학습/체화」를 올리면 여기에 떠요."}</p></section>`;
  const id = lnSub();
  if (id) { const p = lnPages().find(x => x.id === id); return p ? lnPageHtml(p) : `<section class="card stack"><a class="small" href="#learn">‹ 체화</a><p class="empty">「${esc(id)}」 페이지가 볼트에 없어요. 이름이 바뀌었을 수 있어요.</p></section>`; }
  const row = p => { const it = lnItemPage(p), n = lnNext(it), st = LN_ST[p.state] || LN_ST["대기"];
    return `<a class="row" href="#learn/${encodeURIComponent(p.id)}"><span class="ln-st ${st.cls}" aria-label="${st.word}">${st.ic}</span><div class="t"><b>${esc(p.title)}</b><span>${p.state === "외우는 중" ? (n ? "다음 복습 " + esc(n.md) : "복습 다 했어요") : p.state === "대기" ? "순위 " + (p.rank < 99 ? p.rank : "—") : "체화됨"}${p.tasks.length ? " · 닿는 일 " + p.tasks.length : ""}</span></div>${p.state === "외우는 중" ? lnDots(it) : ""}</a>`; };
  const grp = (s, head, extra) => { const ps = lnPages().filter(p => p.state === s); return `<section class="card stack"><h2>${head} ${s === "외우는 중" ? ps.length + "/" + LN_MAX : ps.length}</h2>${ps.length ? `<div class="list">${ps.map(row).join("")}</div>` : ""}${extra || (ps.length ? "" : `<p class="small muted">아직 없어요.</p>`)}</section>`; };
  const on = lnPages().filter(p => p.state === "외우는 중").length;
  const slots = on < LN_MAX ? `<p class="ln-empty small">빈자리 ${LN_MAX - on}개${lnWait()[0] ? ` — 다음 순위 「${esc(lnWait()[0].title)}」가 올라올 차례예요` : ""}</p>` : "";
  const logs = lnLogs().slice().sort((a, b) => b.day.localeCompare(a.day));
  return `<section class="card stack"><h3>체화 — 글로 본 것을 내 지식으로</h3>${lnMapLine()}
      <p class="small muted">위키는 글로 본 지식, 여기는 외우는 토막이에요. 대화에서 「이거 학습해」라고 하면 필요한 부분만 떼어 <span class="mono">학습/체화</span>에 놓이고 여기 떠요.</p></section>` +
    grp("외우는 중", "◐ 외우는 중", slots + (on ? "" : "")) + grp("대기", "○ 글로 본 것 · 대기") + grp("체화됨", "● 내 지식") +
    `<section class="card stack"><h2>학습 로그 칸 ${logs.length}</h2>${logs.length ? `<div class="list">${logs.map(c => { const it = lnItemLog(c), n = lnNext(it); return `<div class="row" style="cursor:default"><span class="mono small muted">${esc(c.day.slice(5))}</span><div class="t"><b>${esc(c.topic)}</b><span>${esc(c.learned)}${n ? " · 다음 " + esc(n.md) : ""}</span></div>${lnDots(it)}</div>`; }).join("")}</div>` : `<p class="small muted">아직 칸이 없어요. 작업에서 한 걸음 나아갈 때 「배운 거 남겨」라고 하면 한 칸씩 쌓여요.</p>`}</section>`;
}
function lnPageHtml(p){
  const it = lnItemPage(p), st = LN_ST[p.state] || LN_ST["대기"], sl = lnSlots(it), nx = sl.find(s => !s.mark), err = lnErr(it);
  const sec = (h, arr, ol) => arr.length ? `<div class="stack ln-sec"><h2>${h}</h2>${ol ? `<ol class="ln-flow">` : `<ul class="ln-ul">`}${arr.map(x => `<li>${lnLink(x)}</li>`).join("")}${ol ? "</ol>" : "</ul>"}</div>` : "";
  const obs = LEARN.vault ? "obsidian://open?vault=" + encodeURIComponent(LEARN.vault) + "&file=" + encodeURIComponent("1_MyBrain/학습/체화/" + p.id) : "";   // 볼트 이름은 맥이 실어 보낸다 (공개 코드에 실명을 넣지 않는다)
  return `<section class="card stack ln-page">
    <a class="small" href="#learn">‹ 체화</a>
    <div class="ln-seg" role="group" aria-label="상태">${["대기", "외우는 중", "체화됨"].map(s => `<span class="${s === p.state ? "on " + LN_ST[s].cls : ""}">${LN_ST[s].ic} ${LN_ST[s].word}</span>`).join("")}<span class="small muted mono">순위 ${p.rank < 99 ? p.rank : "—"}</span></div>
    <h3>${esc(p.title)}</h3>
    ${p.why ? `<p class="muted">${lnLink(p.why)}</p>` : ""}
    ${p.tasks.length ? `<div class="chips">${p.tasks.map(t => `<span class="pill">${esc(t)}</span>`).join("")}</div>` : ""}
    ${err ? `<p class="note">${esc(err)}</p>` : ""}${lnEditErr(p)}
    ${p.pend ? `<p class="small muted" role="status">고친 것을 볼트 체화 노트에 넣는 중이에요 — 맥이 켜져 있으면 몇 초 안에 들어가요.</p>` : ""}
    ${lnExHtml(p)}
    ${LN.edit === p.id ? lnEditHtml(p) : `<div class="stack ln-sec"><div class="meta"><h2>② 외울 부분 — 이것만 외워요</h2><span class="btns ln-eb">${p.flow.length ? `<button class="btn ghost sm" data-ln="hide" aria-pressed="${LN.hide}">${LN.hide ? "흐름 보기" : "가리고 떠올려 보기"}</button>` : ""}<button class="btn ghost sm" data-ln="edit">✏ 첨삭</button></span></div>
      ${p.flow.length ? (LN.hide ? `<p class="ln-hidden">흐름 ${p.flow.length}줄을 가렸어요 — 아래 질문에 소리 내어 답해 본 뒤 「흐름 보기」</p>` : `<ol class="ln-flow">${p.flow.map(f => `<li>${lnLink(f)}</li>`).join("")}</ol>`) : `<p class="small muted">흐름이 비어 있어요 — 「✏ 첨삭」에서 외울 줄을 적어요.</p>`}</div>`}
    ${lnBaseHtml(p)}
    <div class="stack ln-sec"><h2>④ 복습</h2>
      ${sl.length ? `<div class="ln-due" aria-label="복습 날짜">${sl.map(s => `<span class="${s.mark === "✓" ? "ok" : s.mark === "△" ? "mid" : s.mark === "✗" ? "bad" : s === nx ? "nx" : ""}">${s.mark ? s.mark + " " : s === nx ? "다음 " : ""}${esc(s.md)}</span>`).join("")}</div>` : `<p class="small muted">${p.state === "외우는 중" ? "복습 날짜가 아직 없어요." : "「외우는 중」이 되면 복습 날짜가 잡혀요."}</p>`}
      ${p.ask.length ? `<span class="lbl" style="margin:0">떠올리기 — 소리 내어 답해 봐요</span><ul class="ln-ul">${p.ask.map(x => `<li>${lnLink(x)}</li>`).join("")}</ul>` : ""}</div>
    ${sec("📌 찾아봄 · 외우지 않아요", p.look)}${sec("떼어 온 곳", p.from)}${sec("기록", p.log)}
    <p class="small muted">첨삭·해설은 볼트 체화 노트에 들어가요. 옵시디언에서 고쳐도 몇 초 안에 여기 떠요${obs ? ` — <a href="${esc(obs)}">옵시디언에서 열기</a>` : ""}.</p>
  </section>`;
}
const lnPlain = s => String(s || "").replace(/\[\[([^\]|#]+)(?:[#|][^\]]*)?\]\]/g, "$1").trim();
function lnEditErr(p){
  const e = EDITS.filter(x => x.file === p.id && (x.kind === "learn-edit" || x.kind === "learn-expl") && x.status === "못 넣음").sort((a, b) => String(b.at).localeCompare(String(a.at)))[0];
  return e && Date.now() - Date.parse(e.doneAt || e.at || 0) < 864e5 ? `<p class="note">${esc(e.err || "고친 것을 볼트에 넣지 못했어요")}</p>` : "";
}

/* ---------- ① 이해 — 해설 (줄마다 왜 · 예시 · 원래 맥락) ---------- */
function lnExpl(p){ const x = p.expl || {}; return { all: String(x.all || ""), lines: Array.isArray(x.lines) ? x.lines.filter(Boolean) : [] }; }
function lnExFor(p, ex, f, i){ return ex.lines.find(x => lnPlain(x.line) === lnPlain(f)) || (ex.lines[i] && !p.flow.some(y => lnPlain(y) === lnPlain(ex.lines[i].line)) ? ex.lines[i] : null); }
function lnExHtml(p){
  const ex = lnExpl(p), has = !!(ex.all || ex.lines.some(x => x.why || x.ex || x.ctx)), st = LN.ex.id === p.id ? LN.ex : {};
  const body = st.draft ? lnExDraftHtml(p, st.draft)
    : has ? `${ex.all ? `<p class="ln-exall">${lnLink(ex.all)}</p>` : ""}${p.flow.map((f, i) => { const x = lnExFor(p, ex, f, i), k = p.id + ":" + i;
        return `<details class="ln-ex" data-k="${esc(k)}"${LN.exOpen.has(k) ? " open" : ""}><summary><span class="mono">${i + 1}</span><span>${lnLink(f)}</span></summary>
          ${x && (x.why || x.ex || x.ctx) ? `<dl class="ln-exb">${x.why ? `<dt>왜</dt><dd>${lnLink(x.why)}</dd>` : ""}${x.ex ? `<dt>예시</dt><dd>${lnLink(x.ex)}</dd>` : ""}${x.ctx ? `<dt>원래 맥락</dt><dd>${lnLink(x.ctx)}</dd>` : ""}</dl>` : `<p class="small muted">이 줄은 해설이 아직 없어요 — 「해설 고치기」에서 적을 수 있어요.</p>`}</details>`; }).join("")}`
    : `<p class="small muted">해설이 아직 없어요. 왜 그런지 알고 외우면 훨씬 오래 남아요 — Brainy가 초안을 쓰면 확인하고 고친 뒤 넣어요.</p>`;
  return `<div class="stack ln-sec"><div class="meta"><h2>① 이해 — 왜 그런지부터</h2>${has && !st.draft ? `<button class="btn ghost sm" data-ln="exfix">해설 고치기</button>` : ""}</div>
    ${body}
    ${st.busy ? `<p class="small muted" role="status">Brainy가 볼트 노트와 떼어 온 곳을 보며 해설 초안을 쓰는 중이에요… (맥이 받아요)</p>` : ""}
    ${st.err ? `<p class="note">${esc(st.err)}</p>` : ""}
    ${st.draft || !p.flow.length ? "" : `<div class="btns"><button class="btn ${has ? "ghost" : "primary"}" data-ln="exask" ${st.busy ? "disabled" : ""}>${st.busy ? "해설 쓰는 중…" : has ? "Brainy에게 해설 다시 받기" : "💡 Brainy에게 해설 받기"}</button></div>`}
  </div>`;
}
function lnExDraftHtml(p, d){
  return `<div class="stack ln-exd"><p class="small muted">초안이에요 — 맞는지 보고 고친 뒤 「이대로 볼트에 넣기」를 눌러야 저장돼요.</p>
    <label class="small muted">전체 그림 (이 토막이 무엇을 말하나 — 두세 문장)<textarea class="pl-in" id="exAll" rows="3" maxlength="600">${esc(d.all || "")}</textarea></label>
    ${p.flow.map((f, i) => { const x = d.lines[i] || {}; return `<div class="stack ln-exl"><b><span class="mono">${i + 1}</span> ${lnLink(f)}</b>
      <label class="small muted">왜 그런지<textarea class="pl-in" id="exW${i}" rows="2" maxlength="500">${esc(x.why || "")}</textarea></label>
      <label class="small muted">예시<textarea class="pl-in" id="exE${i}" rows="2" maxlength="400">${esc(x.ex || "")}</textarea></label>
      <label class="small muted">원래 맥락 (떼어 온 곳에서 어떤 이야기 속에 있었나)<textarea class="pl-in" id="exC${i}" rows="2" maxlength="400">${esc(x.ctx || "")}</textarea></label></div>`; }).join("")}
    <div class="btns"><button class="btn primary" data-ln="exsave">이대로 볼트에 넣기</button><button class="btn ghost" data-ln="exdrop">버리기</button></div></div>`;
}
function lnExSync(p){
  const d = LN.ex.id === p.id && LN.ex.draft; if (!d || !document.getElementById("exAll")) return;
  d.all = document.getElementById("exAll").value;
  p.flow.forEach((f, i) => { const v = id => document.getElementById(id + i)?.value ?? ""; d.lines[i] = { line: lnPlain(f), why: v("exW"), ex: v("exE"), ctx: v("exC") }; });
}
async function lnExAsk(p){
  const sm = await Promise.resolve(window.claude?.use?.("sample")).catch(() => null);
  if (!sm?.json) { toast("Brainy에 연결된 뒤 해설을 받을 수 있어요"); return; }
  const st = LN.ex = { id: p.id, busy: true }; render();
  const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 180000);
  const prompt = `러닝 노트 체화 페이지 「${p.title}」(볼트 1_MyBrain/학습/체화/${p.id})의 외울 줄마다 해설 초안을 쓴다. 동욱이 이해하고 외우게 하려는 것이다.
볼트 노트와 떼어 온 곳을 읽을 수 있으면 읽고 그 맥락대로 쓴다. 못 읽으면 아래만 보고 쓰고, 모르는 것은 지어내지 말고 빈칸으로 둔다.
[왜 외우나] ${lnPlain(p.why) || "(없음)"}
[외울 줄]
${p.flow.map((f, i) => `${i + 1}. ${lnPlain(f)}`).join("\n")}
[찾아봄 — 외우지 않는 참고] ${p.look.map(lnPlain).join(" / ") || "(없음)"}
[떼어 온 곳] ${p.from.map(lnPlain).join(" / ") || "(없음)"}
- all: 이 토막 전체가 무엇을 말하는지 두세 문장.
- lines: 외울 줄마다 하나씩, 줄 글(line)은 위 그대로. why = 왜 그런지(원리·이유) 두세 문장 · ex = 구체 예시 하나 · ctx = 떼어 온 곳에서 이 줄이 나온 자리·앞뒤 이야기 한두 문장(모르면 빈칸).
- 한국어 해요체, 쉬운 말. 외울 줄을 고치거나 새 줄을 더하지 않는다.
출력 JSON만: {"all":"…","lines":[{"line":"…","why":"…","ex":"…","ctx":"…"}]}`;
  try {
    const r = await sm.json(prompt, { where: "mac", modelTier: "default", cache: false, signal: ctl.signal });
    if (LN.ex !== st) return;
    const ls = Array.isArray(r?.lines) ? r.lines : [];
    if (!r?.all && !ls.length) throw new Error("empty");
    st.draft = { all: String(r.all || "").slice(0, 600), lines: p.flow.map((f, i) => { const x = ls.find(y => lnPlain(y?.line) === lnPlain(f)) || ls[i] || {}; return { line: lnPlain(f), why: String(x.why || "").slice(0, 500), ex: String(x.ex || "").slice(0, 400), ctx: String(x.ctx || "").slice(0, 400) }; }) };
  } catch(e) { if (LN.ex !== st) return; st.err = e?.name === "AbortError" || e?.code === "cancelled" ? "너무 오래 걸려 멈췄어요 — 다시 눌러 주세요." : "해설을 받지 못했어요 — 맥이 켜져 있는지 보고 다시 눌러 주세요."; }
  finally { clearTimeout(tm); st.busy = false; render(); }
}

/* ---------- ② 첨삭 — 외울 줄만 남기고 고치기 (☆ 참고로 둔 줄은 「찾아봄」으로) ---------- */
function lnEditStart(p){
  LN.edit = p.id; LN.hide = false;
  LN.draft = { rows: [...p.flow.map(t => ({ t, keep: true })), ...p.look.map(t => ({ t, keep: false }))], state: p.state, rank: p.rank < 99 ? String(p.rank) : "" };
}
function lnEditHtml(p){
  const d = LN.draft, keep = d.rows.filter(r => r.keep && r.t.trim()).length, look = d.rows.filter(r => !r.keep && r.t.trim()).length;
  return `<div class="stack ln-sec ln-edit"><h2>② 외울 부분 — 첨삭</h2>
    <p class="small muted">외울 줄만 ★로 남겨요. ☆ 참고로 둔 줄은 「📌 찾아봄」으로 옮겨 가고, 「빼기」는 노트에서 지워요. 흐름은 3~6줄이 외우기 좋아요.</p>
    ${d.rows.map((r, i) => `<div class="ln-er${r.keep ? " keep" : ""}">
      <textarea class="pl-in" id="lnR${i}" rows="2" maxlength="300" aria-label="${i + 1}번째 줄">${esc(r.t)}</textarea>
      <div class="ln-eb"><button class="btn sm ${r.keep ? "primary" : "ghost"}" data-ln="keep" data-i="${i}" aria-pressed="${r.keep}">${r.keep ? "★ 외울 줄" : "☆ 참고로"}</button><button class="btn ghost sm" data-ln="up" data-i="${i}" ${i ? "" : "disabled"} aria-label="${i + 1}번째 줄 위로">↑</button><button class="btn ghost sm" data-ln="del" data-i="${i}">빼기</button></div></div>`).join("")}
    <button class="btn ghost sm" data-ln="add">+ 줄 더하기</button>
    <div class="stack" style="gap:6px"><span class="lbl" style="margin:0">상태</span>
      <div class="chips" role="group" aria-label="상태">${["대기", "외우는 중", "체화됨"].map(s => `<button class="chip${d.state === s ? " on" : ""}" data-ln="state" data-s="${s}" aria-pressed="${d.state === s}">${LN_ST[s].ic} ${LN_ST[s].word}</button>`).join("")}</div>
      <label class="small muted">순위 (대기 줄에서 몇 번째로 올라올지 — 비우면 순위 없음)<input class="pl-in" id="lnRank" type="number" min="1" max="98" inputmode="numeric" value="${esc(d.rank)}" style="max-width:120px"></label></div>
    ${keep > 6 ? `<p class="note">외울 줄이 ${keep}줄이에요 — 6줄 밑으로 줄이면 더 잘 외워져요 (넣을 수는 있어요).</p>` : ""}
    <p class="small"><b>외울 줄 ${keep}</b> · 참고로 ${look}${d.rows.length - keep - look ? ` · 빈 줄 ${d.rows.length - keep - look}(안 넣어요)` : ""}</p>
    <div class="btns"><button class="btn primary" data-ln="save" ${keep ? "" : "disabled"}>이대로 볼트에 넣기</button><button class="btn ghost" data-ln="cancel">닫기</button></div>
  </div>`;
}
function lnEditSync(){
  if (!LN.draft) return;
  LN.draft.rows.forEach((r, i) => { const el = document.getElementById("lnR" + i); if (el) r.t = el.value; });
  const rk = document.getElementById("lnRank"); if (rk) LN.draft.rank = rk.value;
}
function lnEditSave(p){
  const d = LN.draft, rows = d.rows.map(r => ({ t: r.t.trim(), keep: r.keep })).filter(r => r.t);
  const flow = rows.filter(r => r.keep).map(r => r.t), look = rows.filter(r => !r.keep).map(r => r.t);
  if (!flow.length) { toast("외울 줄을 하나 이상 ★로 남겨 주세요"); return; }
  if (d.state === "외우는 중" && p.state !== "외우는 중" && lnPages().filter(x => x.state === "외우는 중" && x.id !== p.id).length >= LN_MAX) { toast(`외우는 중은 ${LN_MAX}개까지예요 — 다른 페이지를 먼저 「내 지식」이나 「대기」로 옮겨요`); return; }
  const rank = /^\d+$/.test(String(d.rank).trim()) ? Math.min(98, Math.max(1, +d.rank)) : 99;
  const data = { kind: "learn-edit", file: p.id, title: p.title, flow, look, before: { flow: p.flow, look: p.look, state: p.state, rank: p.rank } };
  if (d.state !== p.state) data.state = d.state;
  if (rank !== p.rank) data.rank = rank;
  document.activeElement?.blur?.();
  if (sendEdit(data, "첨삭한 흐름을 볼트 체화 노트에 넣어요")) { LN.edit = null; LN.draft = null; render(); }
}

/* ---------- ③ 기반에 놓기 — 외울 줄을 자리에 하나씩 (pl-proj.js 결합 추천 창) ---------- */
function lnPlaced(p){
  const out = (Array.isArray(p.placed) ? p.placed : []).map(x => ({ line: lnPlain(x.line), slot: String(x.slot || x.no || "") }));
  EDITS.filter(x => x.kind === "place" && x.status === "올림" && x.src?.learn === p.id).forEach(x => out.push({ line: lnPlain(x.text), slot: `${x.baseName || ""} ${x.slot || x.no}`.trim(), pend: true }));
  return out;
}
function lnBaseHtml(p){
  const pl = lnPlaced(p);
  return `<div class="stack ln-sec"><h2>③ 기반에 놓기</h2>
    ${pl.length ? `<ul class="ln-ul">${pl.map(x => `<li>${esc(x.line)} → <b>${esc(x.slot)}</b>${x.pend ? ` <span class="small muted">(넣는 중)</span>` : ""}</li>`).join("")}</ul>`
      : `<p class="small muted">외울 줄을 순서 있는 자리에 하나씩 놓으면, 자리를 따라 걸으며 흐름이 떠올라요. 이미 만든 장소(기존 기반)나 지금 바로 만드는 몸·눈앞 물건 자리(즉석 기반) 중 골라요.</p>`}
    ${p.flow.length ? `<div class="btns"><button class="btn ghost" data-ln="base" data-t="palace">📍 기존 기반에 놓기</button><button class="btn ghost" data-ln="base" data-t="quick">⚡ 즉석 기반에 놓기</button></div>` : ""}
  </div>`;
}
function lnToBase(p, type){
  const targets = p.flow.map((f, i) => ({ kind: "learn", text: lnPlain(f), def: "", src: { learn: p.id, line: i }, tag: p.title }));
  if (type === "palace") {
    const pal = curPal() || pals()[0];
    if (!pal) { toast("장소(기존 기반)가 아직 없어요 — 즉석 기반에 놓아 보세요"); return; }
    rcOpen(targets, { base: { type: "palace", name: pal.name } });
  } else {
    const q = quickBases()[0];
    if (!q) { PJ.qb = true; location.hash = "proj"; toast("즉석 기반을 먼저 만들어요 — 자리 이름을 넣으면 거기에 놓을 수 있어요"); return; }
    rcOpen(targets, { base: { type: "quick", id: q.id, name: q.name } });
  }
}

document.addEventListener("input", e => {   // 적는 중에 데이터가 들어와 다시 그려도 글이 남게
  const id = e.target?.id || "";
  if (/^lnR/.test(id)) lnEditSync();
  else if (/^ex[A-Z]/.test(id)) { const p = lnPages().find(x => x.id === lnSub()); if (p) lnExSync(p); }
});
document.addEventListener("toggle", e => { const d = e.target; if (!d?.classList?.contains("ln-ex")) return; d.open ? LN.exOpen.add(d.dataset.k) : LN.exOpen.delete(d.dataset.k); }, true);
document.addEventListener("click", e => {
  const g = e.target.closest("[data-lngrade]"); if (g) { lnGrade(g.dataset.id, g.dataset.lngrade); return; }
  const b = e.target.closest("[data-ln]"); if (!b) return;
  const a = b.dataset.ln, p = lnPages().find(x => x.id === lnSub());
  if (a === "open") { LN.open = true; render(); document.querySelector(".ln-grade .btn.primary")?.focus(); return; }
  if (a === "undo") { lnUndo(); return; }
  if (a === "hide") { LN.hide = !LN.hide; render(); return; }
  if (!p) return;
  if (LN.edit === p.id) lnEditSync();
  lnExSync(p);
  const i = +b.dataset.i, rows = LN.draft?.rows;
  if (a === "edit") { lnEditStart(p); render(); document.getElementById("lnR0")?.focus(); }
  else if (a === "cancel") { LN.edit = null; LN.draft = null; document.activeElement?.blur?.(); render(); }
  else if (a === "keep" && rows?.[i]) { rows[i].keep = !rows[i].keep; render(); }
  else if (a === "up" && rows && i > 0) { [rows[i - 1], rows[i]] = [rows[i], rows[i - 1]]; render(); }
  else if (a === "del" && rows) { rows.splice(i, 1); render(); }
  else if (a === "add" && rows) { rows.push({ t: "", keep: true }); render(); document.getElementById("lnR" + (rows.length - 1))?.focus(); }
  else if (a === "state" && LN.draft) { LN.draft.state = b.dataset.s; render(); }
  else if (a === "save") lnEditSave(p);
  else if (a === "exask") lnExAsk(p);
  else if (a === "exfix") { const ex = lnExpl(p); LN.ex = { id: p.id, draft: { all: ex.all, lines: p.flow.map((f, k) => { const x = lnExFor(p, ex, f, k) || {}; return { line: lnPlain(f), why: x.why || "", ex: x.ex || "", ctx: x.ctx || "" }; }) } }; render(); }
  else if (a === "exdrop") { LN.ex = {}; document.activeElement?.blur?.(); render(); }
  else if (a === "exsave") {
    const d = LN.ex.draft; if (!d) return;
    const expl = { all: d.all.trim(), lines: d.lines.map(x => ({ line: x.line, why: x.why.trim(), ex: x.ex.trim(), ctx: x.ctx.trim() })) };
    if (!expl.all && !expl.lines.some(x => x.why || x.ex || x.ctx)) { toast("해설이 비어 있어요"); return; }
    document.activeElement?.blur?.();
    if (sendEdit({ kind: "learn-expl", file: p.id, title: p.title, expl }, "해설을 볼트 체화 노트 「## 해설」에 넣어요")) { LN.ex = {}; render(); }
  }
  else if (a === "base") lnToBase(p, b.dataset.t);
});
document.addEventListener("keydown", e => {
  if (view() !== "today" || document.getElementById("pjSheet") || e.target.closest?.("input,textarea,select,[contenteditable]") || e.metaKey || e.ctrlKey || e.altKey) return;
  const d = lnDue()[0]; if (!d) return;
  if (e.key === " " && !LN.open) { e.preventDefault(); LN.open = true; render(); return; }
  if (LN.open && ["1", "2", "3"].includes(e.key)) { e.preventDefault(); lnGrade(d.it.id, { 1: "✗", 2: "△", 3: "✓" }[e.key]); }
});
