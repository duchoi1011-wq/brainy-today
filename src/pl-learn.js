/* ───────── 러닝 노트 — 체화 탭 · 오늘 떠올리기 (palace.html 이 끼운다 · 2026-12-05 동욱 「러닝 노트」 1차) ─────────
   읽기  pl.data/learn  {pages, logs} ← 맥 learn_app.py 가 볼트 1_MyBrain/학습/체화/*.md · 학습 로그/*.md 에서
   쓰기  pl.edit/<id>   {kind "review", src learn|log, file, key, date "MM-DD", mark ✓|△|✗, before} → 맥이 그 「복습:」 줄에
   채점은 5초 기다렸다가 보낸다 — 그 사이 「되돌리기」를 누르면 아무것도 안 보낸다.
   상태 표시 한 벌 (색만으로 말하지 않음): ○ 글로 본 것(대기) · ◐ 외우는 중 · ● 내 지식(체화됨). 외우는 중은 3개까지. */
let LEARN = null;
const LN = { open: false, hide: false, undo: null };
const LN_ST = { "대기": { ic: "○", word: "글로 본 것", cls: "wait" }, "외우는 중": { ic: "◐", word: "외우는 중", cls: "on" }, "체화됨": { ic: "●", word: "내 지식", cls: "done" } };
const LN_MAX = 3;
const lnPages = () => LEARN?.pages || [];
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
    ${sl.length ? `<div class="ln-due" aria-label="복습 날짜">${sl.map(s => `<span class="${s.mark === "✓" ? "ok" : s.mark === "△" ? "mid" : s.mark === "✗" ? "bad" : s === nx ? "nx" : ""}">${s.mark ? s.mark + " " : s === nx ? "다음 " : ""}${esc(s.md)}</span>`).join("")}</div>` : ""}
    ${err ? `<p class="note">${esc(err)}</p>` : ""}
    <div class="stack ln-sec"><div class="meta"><h2>흐름 — 이것만 외워요</h2>${p.flow.length ? `<button class="btn ghost sm" data-ln="hide" aria-pressed="${LN.hide}">${LN.hide ? "흐름 보기" : "가리고 떠올려 보기"}</button>` : ""}</div>
      ${p.flow.length ? (LN.hide ? `<p class="ln-hidden">흐름 ${p.flow.length}줄을 가렸어요 — 아래 질문에 소리 내어 답해 본 뒤 「흐름 보기」</p>` : `<ol class="ln-flow">${p.flow.map(f => `<li>${lnLink(f)}</li>`).join("")}</ol>`) : `<p class="small muted">흐름이 비어 있어요.</p>`}</div>
    ${sec("떠올리기", p.ask)}${sec("📌 찾아봄 · 외우지 않아요", p.look)}${sec("떼어 온 곳", p.from)}${sec("기록", p.log)}
    <p class="small muted">고치기(흐름 · 상태 · 순위)는 다음 차례에 이 화면에 붙어요. 지금은 옵시디언에서 고치면 몇 초 안에 여기 떠요${obs ? ` — <a href="${esc(obs)}">옵시디언에서 열기</a>` : ""}.</p>
  </section>`;
}

document.addEventListener("click", e => {
  const g = e.target.closest("[data-lngrade]"); if (g) { lnGrade(g.dataset.id, g.dataset.lngrade); return; }
  const b = e.target.closest("[data-ln]"); if (!b) return;
  if (b.dataset.ln === "open") { LN.open = true; render(); document.querySelector(".ln-grade .btn.primary")?.focus(); }
  else if (b.dataset.ln === "undo") lnUndo();
  else if (b.dataset.ln === "hide") { LN.hide = !LN.hide; render(); }
});
document.addEventListener("keydown", e => {
  if (view() !== "today" || e.target.closest?.("input,textarea,select,[contenteditable]") || e.metaKey || e.ctrlKey || e.altKey) return;
  const d = lnDue()[0]; if (!d) return;
  if (e.key === " " && !LN.open) { e.preventDefault(); LN.open = true; render(); return; }
  if (LN.open && ["1", "2", "3"].includes(e.key)) { e.preventDefault(); lnGrade(d.it.id, { 1: "✗", 2: "△", 3: "✓" }[e.key]); }
});
