/* ───────── 러닝 노트 — 체화 탭 · 오늘 떠올리기 (palace.html 이 끼운다 · 2026-12-05 동욱 「러닝 노트」 1차) ─────────
   읽기  pl.data/learn  {pages, logs} ← 맥 learn_app.py 가 볼트 1_MyBrain/학습/체화/*.md · 학습 로그/*.md 에서
   쓰기  pl.edit/<id>   {kind "review", src learn|log, file, key, date "MM-DD", mark ✓|△|✗, before} → 맥이 그 「복습:」 줄에
   채점은 5초 기다렸다가 보낸다 — 그 사이 「되돌리기」를 누르면 아무것도 안 보낸다.
   2차(2026-12-09) 체화 페이지 네 단계 · 해설 · 첨삭 · 기반 — 아래 「체화 페이지 2차」.
   3차(2026-12-18) ① 은 교과서 — 한 주제를 한 번에 읽고, 부분마다 ★ · ✓ 표시 · 바로 이동 · 해설 초안 한 번에 넣기 = pl-book.js.
   상태 표시 한 벌 (색만으로 말하지 않음): ○ 글로 본 것(대기) · ◐ 외우는 중 · ● 내 지식(체화됨). 외우는 중은 3개까지. */
let LEARN = null;
const LN_REVIEW = { open: false, hide: false, undo: null };
const LN_ST = { "대기": { ic: "○", word: "글로 본 것", cls: "wait" }, "외우는 중": { ic: "◐", word: "외우는 중", cls: "on" }, "체화됨": { ic: "●", word: "내 지식", cls: "done" } };
const LN_MAX = 3;
const lnPages = () => LEARN?.pages || [];
const lnLogs = () => LEARN?.logs || [];
const lnHash = () => decodeURIComponent((location.hash || "").slice(1));
const lnSub = () => { const h = lnHash(); return h.startsWith("learn/") ? h.slice(6).split("/")[0] : ""; };   // #learn/<주제>/<단계>
const lnLink = s => esc(String(s || "")).replace(/\[\[([^\]|#]+)(?:[#|][^\]]*)?\]\]/g, (m, t) => `<span class="ln-ref">${t}</span>`);
const lnMd = iso => iso.slice(5);
const lnAdd = (iso, n) => { const d = new Date(iso + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const lnDays = (a, b) => Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 864e5);
/* 나라는 사람의 우선순위 (2026-12-19 동욱) — 「닿는 일」 중 홈에서 A · B 로 정한 일이 있는 페이지가 같은 날 · 같은 순위 안에서만 먼저.
   규칙은 next-one.js NX.linkTier 한 곳. 복습 날짜 · 순위 · 외우기 시작(직접 고름)은 그대로 — A~D 를 못 읽으면 예전 순서 */
let LN_PRIO = null;
const lnTier = p => NX.linkTier(LN_PRIO, p?.tasks);
const lnAB = p => ({ 3: "A", 4: "B" })[lnTier(p)] || "";

/* 아직 맥이 넣지 않은 채점은 화면에 먼저 얹는다 (넣고 나면 pl.data/learn 이 같은 값을 준다) */
function lnPend(src, file, key){ return EDITS.filter(x => x.kind === "review" && x.src === src && x.file === file && (src !== "log" || x.key === key)); }
function lnSlots(it){
  const slots = (it.due || []).map(s => ({ ...s }));
  lnPend(it.src, it.file, it.key).filter(x => x.status === "올림" || (x.status === "끝" && String(x.doneAt || "") > String(LEARN?.updatedAt || ""))).forEach(x => { const s = slots.find(y => y.md === x.date && !y.mark); if (s) s.mark = x.mark; });
  if (LN_REVIEW.undo && LN_REVIEW.undo.it.id === it.id) { const s = slots.find(y => y.md === LN_REVIEW.undo.md && !y.mark); if (s) s.mark = LN_REVIEW.undo.mark; }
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
  /* 날짜 → 순위 → (같은 순위일 때만) 홈 A · B (2026-12-19 검수 ①) */
  return out.sort((a, b) => (a.it.src === b.it.src ? 0 : a.it.src === "learn" ? -1 : 1) || a.slot.iso.localeCompare(b.slot.iso) || (a.it.page?.rank ?? 99) - (b.it.page?.rank ?? 99) || lnTier(a.it.page) - lnTier(b.it.page));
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
  LN_REVIEW.undo = { it, md: slot.md, mark, timer: setTimeout(lnFlush, 5000) };
  LN_REVIEW.open = false;
  render();
  lnUndoBar(`${mark === "✓" ? "✓ 떠올림" : mark === "△" ? "△ 헷갈림" : "✗ 못 떠올림"} — 「${it.title.slice(0, 24)}」${next ? " · 다음 " + next : ""}`);
}
function lnFlush(){
  const u = LN_REVIEW.undo; if (!u) return;
  clearTimeout(u.timer); LN_REVIEW.undo = null; lnUndoBar("");
  sendEdit({ kind: "review", src: u.it.src, file: u.it.file, key: u.it.key, date: u.md, mark: u.mark, before: u.it.dueLine }, "볼트 「복습:」 줄에 넣어요");
}
function lnUndo(){ const u = LN_REVIEW.undo; if (!u) return; clearTimeout(u.timer); LN_REVIEW.undo = null; lnUndoBar(""); render(); toast("되돌렸어요 — 볼트에는 아무것도 안 보냈어요"); }
function lnUndoBar(msg){
  let el = document.getElementById("lnUndo");
  if (!msg) { if (el) el.hidden = true; return; }
  if (!el) { el = document.createElement("div"); el.id = "lnUndo"; el.setAttribute("role", "status"); document.body.appendChild(el); }
  el.innerHTML = `<span>${esc(msg)}</span><button type="button" class="btn sm" data-ln="undo">되돌리기</button>`; el.hidden = false;
}
window.addEventListener("pagehide", lnFlush);

let LEARN_WORDS = [];
function lnRecommendations(){
  const pages = lnPages(), titles = new Set(pages.map(p => p.title));
  const app = window.BRAINY_APP?.name || "러닝 노트";
  const sent = new Set(EDITS.filter(e => e.kind === "learn-in" && e.status !== "못 넣음" &&
    e.link?.includes("/vocab/")).map(e => e.chid));
  const work = lnWait().filter(p => p.tasks.length).slice(0, 3);
  const upcoming = LEARN_WORDS.filter(t => t.why !== "내가 씀" && t.def && !sent.has(t.id) && !titles.has(app + " " + t.term) &&
    !titles.has(t.term) && (t.soon || t.work || ["곧 나옴", "일하며 나옴", "열린 일"].includes(t.why)));
  upcoming.sort((a, b) => Number(!!b.soon) - Number(!!a.soon) || (b.pw || 0) - (a.pw || 0) || NX.linkTier(LN_PRIO, a.tk) - NX.linkTier(LN_PRIO, b.tk));
  const picked = [], seen = new Set();
  for (const term of upcoming) {
    const source = term.soon && term.ep ? term.ep : term.cat;
    if (seen.has(source)) continue;
    seen.add(source);
    picked.push(term);
    if (picked.length === 4) break;
  }
  if (!work.length && !picked.length) return "";
  return `<section class="card stack"><h2>곧 필요한 학습</h2>
    ${work.length ? `<div class="list">${work.map(p => `<a class="row" href="#learn/${encodeURIComponent(p.id)}"><div class="t">
      <b>${esc(p.title)}</b><span>지금 하는 일과 연결 · ${p.tasks.length}건${lnAB(p) ? ` · 홈에서 ${lnAB(p)}로 정한 일` : ""}</span></div></a>`).join("")}</div>` : ""}
    ${picked.map(t => {
      const reason = t.soon || t.why === "곧 나옴" ? "다음 실습" + (t.ep ? " · " + t.ep : "") : "일에 바로 쓸 개념";
      const preview = { t: t.term, chid: t.id, key: "recommended-vocab|" + t.id,
        flow: [t.def], ask: ["‘" + t.term + "’이 필요한 상황을 내 말로 설명해 봐요."], why: reason,
        src: t.cat, link: new URL("../vocab/?word=" + encodeURIComponent(t.term) + "#list", location.href).href };
      return `<details class="ln-rec"><summary><b>${esc(t.term)}</b><span class="small muted">${esc(reason)}</span></summary>
        <div class="stack"><p>${esc(t.def)}</p>${LN.btn(preview, "학습 노트에 담기")}</div></details>`;
    }).join("")}
  </section>`;
}
/* ---------- 오늘 — 첫 카드 하나 ---------- */
function lnTodayHtml(){
  if (!LEARN) return mode === "local" ? "" : `<section class="card"><p class="empty">체화 페이지를 불러오는 중이에요…</p></section>`;
  const recommendations = lnRecommendations();
  const due = lnDue(), on = lnPages().filter(p => p.state === "외우는 중");
  const map = `<section class="card stack"><div class="meta"><h2>외우는 중 ◐ ${on.length}/${LN_MAX}</h2><a class="small" href="#learn">체화 전체 →</a></div>
    ${on.length ? `<div class="list">${on.map(p => { const it = lnItemPage(p), n = lnNext(it); return `<a class="row" href="#learn/${encodeURIComponent(p.id)}"><span class="ln-st on" aria-hidden="true">◐</span><div class="t"><b>${esc(p.title)}</b><span>${n ? "다음 복습 " + esc(n.md) : "복습 다 했어요 — 체화됐는지 볼 차례"}</span></div>${lnDots(it)}</a>`; }).join("")}</div>` : ""}
    ${on.length < LN_MAX ? `<p class="ln-empty small">빈자리 ${LN_MAX - on.length}개${lnWait()[0] ? ` — 다음 순위 「${esc(lnWait()[0].title)}」` : " — 대화에서 「이거 학습해」라고 하면 여기 놓여요"}</p>` : ""}
    ${lnMapLine()}</section>`;
  if (!due.length) {
    const up = on.map(p => ({ p, n: lnNext(lnItemPage(p)) })).filter(x => x.n).sort((a, b) => a.n.iso.localeCompare(b.n.iso))[0];
    return recommendations + `<section class="card stack"><h2>오늘 떠올리기</h2><p>${up ? `오늘 떠올릴 것이 없어요. 「${esc(up.p.title)}」 다음 복습은 <b>${esc(up.n.md)}</b>이에요.` : "오늘 떠올릴 것이 없어요."}</p></section>` + map;
  }
  const { it, slot } = due[0], err = lnErr(it), body = LN_REVIEW.open;
  const flow = it.flow.length ? `<ol class="ln-flow">${it.flow.map((f, k) => `<li>${it.page ? lbStar(it.page, k + 1) : ""}${lnLink(f)}</li>`).join("")}</ol>` : `<p class="small muted">흐름이 비어 있어요 — 볼트 페이지에 「## 흐름」을 적으면 여기 떠요.</p>`;
  const btn = (m, cls, label) => { const n = lnPreview(it, slot, m); return `<button class="btn ${cls}" data-lngrade="${m}" data-id="${esc(it.id)}">${label}${n ? `<small>${m === "✗" ? "내일 " + n + " 다시" : m === "△" ? "다음 " + n : "다음 " + n}</small>` : m === "✓" ? "<small>마지막 복습</small>" : ""}</button>`; };
  return recommendations + `<section class="card stack ln-card" aria-label="오늘 떠올리기">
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
const lnWait = () => lnPages().filter(p => p.state === "대기").sort((a, b) => a.rank - b.rank || lnTier(a) - lnTier(b));
function lnMapLine(){
  const n = s => lnPages().filter(p => p.state === s).length;
  return `<p class="ln-map small"><span class="ln-st wait">○</span> 글로 본 것 <b class="mono">${n("대기")}</b> · <span class="ln-st on">◐</span> 외우는 중 <b class="mono">${n("외우는 중")}</b> · <span class="ln-st done">●</span> 내 지식 <b class="mono">${n("체화됨")}</b> · 학습 로그 칸 <b class="mono">${lnLogs().length}</b></p>`;
}

/* ---------- 체화 탭 ---------- */
function renderLearn(){
  if (!LEARN) return `<section class="card"><p class="empty">${mode === "local" ? "기록 저장소에 연결되지 않아 체화 페이지를 못 불러왔어요.<br>인터넷을 확인하고 새로고침해 주세요." : "체화 페이지를 불러오는 중이에요…<br>맥 동기화가 볼트 「학습/체화」를 올리면 여기에 떠요."}</p></section>`;
  const id = lnSub();
  if (id) { const p = lnPages().find(x => x.id === id); return p ? lnPageHtml(p) : `<section class="card stack"><a class="small" href="#learn">‹ 체화</a><p class="empty">「${esc(id)}」 페이지가 볼트에 없어요. 이름이 바뀌었을 수 있어요.</p></section>`; }
  const row = p => { const it = lnItemPage(p), n = lnNext(it), st = LN_ST[p.state] || LN_ST["대기"], mk = lbCount(p);
    return `<a class="row" href="#learn/${encodeURIComponent(p.id)}"><span class="ln-st ${st.cls}" aria-label="${st.word}">${st.ic}</span><div class="t"><b>${esc(p.title)}</b><span>${p.state === "외우는 중" ? (n ? "다음 복습 " + esc(n.md) : "복습 다 했어요") : p.state === "대기" ? "순위 " + (p.rank < 99 ? p.rank : "—") : "체화됨"}${p.tasks.length ? " · 닿는 일 " + p.tasks.length : ""}${p.state === "대기" && lnAB(p) ? " · 홈 " + lnAB(p) : ""}${mk.fav ? " · ★ " + mk.fav : ""}${mk.known ? " · ✓ 앎 " + mk.known : ""}</span></div>${p.state === "외우는 중" ? lnDots(it) : ""}</a>`; };
  const grp = (s, head, extra) => { const ps = s === "대기" ? lnWait() : lnPages().filter(p => p.state === s); return `<section class="card stack"><h2>${head} ${s === "외우는 중" ? ps.length + "/" + LN_MAX : ps.length}</h2>${ps.length ? `<div class="list">${ps.map(row).join("")}</div>` : ""}${extra || (ps.length ? "" : `<p class="small muted">아직 없어요.</p>`)}</section>`; };
  const on = lnPages().filter(p => p.state === "외우는 중").length;
  const slots = on < LN_MAX ? `<p class="ln-empty small">빈자리 ${LN_MAX - on}개${lnWait()[0] ? ` — 다음 순위 「${esc(lnWait()[0].title)}」가 올라올 차례예요` : ""}</p>` : "";
  const logs = lnLogs().slice().sort((a, b) => b.day.localeCompare(a.day));
  return lnRecommendations() + `<section class="card stack"><h3>체화 — 글로 본 것을 내 지식으로</h3>${lnMapLine()}
      ${lnIntro()}</section>` + lbFavCard() +
    grp("외우는 중", "◐ 외우는 중", slots) + grp("대기", "○ 글로 본 것 · 대기") + grp("체화됨", "● 내 지식") +
    `<section class="card stack"><h2>학습 로그 칸 ${logs.length}</h2>${logs.length ? `<div class="list">${logs.map(c => { const it = lnItemLog(c), n = lnNext(it); return `<div class="row" style="cursor:default"><span class="mono small muted">${esc(c.day.slice(5))}</span><div class="t"><b>${esc(c.topic)}</b><span>${esc(c.learned)}${n ? " · 다음 " + esc(n.md) : ""}</span></div>${lnDots(it)}</div>`; }).join("")}</div>` : `<p class="small muted">아직 칸이 없어요. 작업에서 한 걸음 나아갈 때 「배운 거 남겨」라고 하면 한 칸씩 쌓여요.</p>`}</section>`;
}
/* ───────── 체화 페이지 2차 — ① 이해하기 · ② 외울 부분 · ③ 기반에 놓기 · ④ 복습 (2026-12-09) ─────────
   동욱 「체화의 부분을 가져왔는데 내가 외울부분만 첨삭하고 해설을 자세히 볼수 있는 칸을 만들어줘. 이렇게 올리기만 하고 하면 이해가 안되서 안외워져.
   그리고 기존기반이나 즉석기반을 만들어서 외울수 있게 세팅도」 · 설계 `UI·UX 설계.md` §10.
   쓰기 pl.edit (맥 learn_app.py 가 볼트 그 줄만 — before 가 다르면 덮지 않고 「못 넣음」):
     learn-note {file, i, line, before, why|ex|ctx|bind}  「## 해설」 「### i」 · learn-line {file, i, before, text("" = 지우기)}
     learn-base {file, base, from, before}  frontmatter 「기반:」 · learn-state {file, state "외우는 중", before}
   해설 초안은 「Brainy에게 해설 받기」(맥 Claude · 볼트 떼어 온 곳을 읽음) → 칸에 채움 → 동욱이 고쳐 「저장」해야 볼트에 들어간다. */
const LE = { edit: null, draft: {}, ask: {}, bind: {}, base: null };   // draft[파일#i] = {why, ex, ctx, pick, _brainy} (아직 볼트에 없음 · 줄바꿈 그대로 — 넣을 때 pl-book.js LB_ENC)
const LN_NOTE = [["why", "왜"], ["ex", "예시"], ["ctx", "맥락"]];
const lnStepOf = () => { const s = +(lnHash().split("/")[2] || 0); return s >= 1 && s <= 4 ? s : 0; };
const lnPendOf = (kind, file) => EDITS.filter(x => x.kind === kind && x.file === file && x.status === "올림").sort((a, b) => String(a.at).localeCompare(String(b.at)));
const lnErrOf = file => { const e = EDITS.filter(x => String(x.kind).startsWith("learn-") && x.file === file && x.status === "못 넣음").sort((a, b) => String(b.at).localeCompare(String(a.at)))[0];
  return e && Date.now() - Date.parse(e.doneAt || e.at || 0) < 864e5 ? e.err || "볼트에 넣지 못했어요" : ""; };
/* 맥이 아직 넣지 않은 고침을 화면에 먼저 얹은 흐름 · 해설 · 기반 · 상태 */
function lnView(p){
  const flow = p.flow.slice(), notes = JSON.parse(JSON.stringify(p.notes || {}));
  lnPendOf("learn-line", p.id).forEach(x => { if (x.text) flow[x.i - 1] = x.text; else flow.splice(x.i - 1, 1); });
  lnPendOf("learn-note", p.id).forEach(x => { const n = notes[x.i] = notes[x.i] || {}; ["why", "ex", "ctx", "bind"].forEach(k => { if (k in x) n[k] = x[k]; }); });
  const bp = lnPendOf("learn-base", p.id).pop(), sp = lnPendOf("learn-state", p.id).pop();
  return { flow, notes, base: bp ? (bp.base ? { name: bp.base, from: bp.from } : null) : p.base, state: sp ? sp.state : p.state,
    pending: lnPendOf("learn-line", p.id).length + lnPendOf("learn-note", p.id).length + (bp ? 1 : 0) + (sp ? 1 : 0) };
}
/* 기반 면 — 걷는 순서(장 1→, 면 1~10 = 전화 다이얼). 쓰는 면: 회화장 문장 · 프로젝트 항목 · 다른 체화 페이지 */
function lnUsed(pal, except){
  const u = new Set(), P = pals().find(x => x.name === pal);
  if (P) Object.keys(palData(P).byFace).forEach(k => u.add(k));
  pjList().forEach(pr => { if (pr.base === pal) (pr.items || []).forEach(it => { const f = pjFace(it); if (f) u.add(f); }); });
  lnPages().forEach(q => { if (q.id === except || !q.base || q.base.name !== pal) return; lnFaces(pal, q.base.from, q.flow.length).forEach(f => u.add(f)); });
  return u;
}
function lnFaces(pal, from, n){
  const all = slotsOf(pals().find(x => x.name === pal)).map(s => s.no), i = Math.max(0, all.indexOf(from));
  return all.slice(i, i + n);
}
function lnFreeFrom(pal, n, except){
  const all = slotsOf(pals().find(x => x.name === pal)).map(s => s.no), used = lnUsed(pal, except);
  for (let i = 0; i < all.length; i++) if (all.slice(i, i + n).length === n && all.slice(i, i + n).every(f => !used.has(f))) return all[i];
  return all.find(f => !used.has(f)) || all[0] || "";
}
/* 면 판 — 이 면에 놓인 체화 줄 (pl-face.js 가 부른다) */
function lnOnFace(pal, no){
  const out = [];
  lnPages().forEach(p => { const v = lnView(p); if (!v.base || v.base.name !== pal) return; const fs = lnFaces(pal, v.base.from, v.flow.length), i = fs.indexOf(no); if (i >= 0) out.push({ p, i: i + 1, line: v.flow[i], bind: v.notes[i + 1]?.bind || "" }); });
  return out;
}
const lnFaceLine = x => `<div class="mi stack" style="gap:6px"><span class="lbl" style="margin:0">체화 「${esc(x.p.title)}」 · 흐름 ${x.i}</span><p class="sent" style="font-size:16px">${lnLink(x.line)}</p>
  ${x.bind ? `<p class="scene-t">${esc(x.bind)}</p>` : `<p class="small muted">결합 글이 아직 없어요.</p>`}<a class="btn ghost sm" href="#learn/${encodeURIComponent(x.p.id)}/3">체화 페이지에서 결합 고치기 →</a></div>`;

/* 체화 탭 맨 위 설명 — 교과서와 같은 모양(explain-rich.js · 흐름 도식 + 해석 한 줄) */
function lnIntro(){
  return lbEr([
    "위키는 글로 본 지식, 여기는 **외우는 토막**이에요. 대화에서 「이거 학습해」라고 하면 필요한 부분만 떼어 `학습/체화`에 놓이고 여기 떠요.",
    "", "```흐름", "○ 글로 본 것 :: 대기 · 순위대로", "◐ 외우는 중 :: 1 · 3 · 7 · 14일 복습", "!! ● 내 지식 :: 체화됨", "```",
    "→ 볼 곳: 외우는 중은 ==" + LN_MAX + "개까지== — 하나가 내 지식이 되면 다음 순위가 올라와요.",
    "", "**한 주제는 이렇게**", "", "① 교과서 → ② 외울 부분 → ③ 기반에 놓기 → ④ 복습",
    "", "① 교과서에서는 한 주제를 위에서 아래로 한 번에 읽고, 부분마다 **★ 즐겨찾기** · **✓ 이미 앎**을 표시해 바로 가거나 건너뛰어요."
  ].join("\n"));
}
/* ✨ 바꾼 글 자리 열쇠 (pick-rewrite.js · 2026-12-19) — 체화 페이지는 #learn/<id>/<단계>/<부분> 에서 부분(바로 가기)만 달라도 같은 글이다 */
window.PX_PAGE = () => { const h = (location.hash || "#").split("/"); return h[0] === "#learn" && h[1] ? "palace|learn:" + h[1] + "|" + (h[2] || "1") : "palace|" + (location.hash || "#"); };
function lnPageHtml(p){
  const v = lnView(p), it = lnItemPage(p), st = LN_ST[v.state] || LN_ST["대기"], sl = lnSlots(it), nx = sl.find(s => !s.mark), err = lnErr(it) || lnErrOf(p.id);
  const noted = v.flow.filter((_, k) => LN_NOTE.some(([f]) => v.notes[k + 1]?.[f])).length, binds = v.flow.filter((_, k) => v.notes[k + 1]?.bind).length;
  const step = lnStepOf() || 1;   // 주소에 단계가 없으면 늘 ① 교과서 — 해설이 다 차도 다른 단계로 튀지 않는다 (명시한 /2~4 는 그대로)
  const href = n => "#learn/" + encodeURIComponent(p.id) + "/" + n;
  const steps = [[1, "① 교과서", `해설 ${noted}/${v.flow.length}`], [2, "② 외울 부분", `${v.flow.length}줄`], [3, "③ 기반에 놓기", v.base ? `결합 ${binds}/${v.flow.length}` : "아직"], [4, "④ 복습", v.state === "대기" ? "시작 전" : nx ? "다음 " + nx.md : st.word]];
  const obs = LEARN.vault ? "obsidian://open?vault=" + encodeURIComponent(LEARN.vault) + "&file=" + encodeURIComponent("1_MyBrain/학습/체화/" + p.id) : "";   // 볼트 이름은 맥이 실어 보낸다
  let body = "";
  if (step === 1) {
    body = lbBook(p, v);
  } else if (step === 2) {
    body = `<div class="meta"><p class="small muted">외울 부분만 남겨요 — ✎ 고치기 · 지우기는 볼트 그 줄만 바뀌어요. 3~6줄이 좋아요.</p>${v.flow.length ? `<button class="btn ghost sm" data-ln="hide" aria-pressed="${LN_REVIEW.hide}">${LN_REVIEW.hide ? "흐름 보기" : "가리고 떠올려 보기"}</button>` : ""}</div>
      ${LN_REVIEW.hide ? `<p class="ln-hidden">흐름 ${v.flow.length}줄을 가렸어요 — 아래 질문에 소리 내어 답해 본 뒤 「흐름 보기」</p>` : `<div>${v.flow.map((f, k) => LE.edit === k + 1
        ? `<div class="ln-line"><label class="small muted">${k + 1}번째 줄<textarea class="pl-in" id="leTx" rows="2" maxlength="300">${esc(f)}</textarea></label><div class="btns"><button class="btn primary sm" data-le="lsave" data-i="${k + 1}">저장 — 볼트로</button><button class="btn ghost sm" data-le="lcancel">닫기</button></div></div>`
        : `<div class="ln-line"><div class="ln-lh"><span class="n">${k + 1}</span><span class="x">${lbStar(p, k + 1)}${lnLink(f)}${lbParts(p, v)[k]?.m.known ? ` <span class="pill ok">✓ 이미 앎</span>` : ""}</span></div><div class="btns" style="flex-wrap:nowrap"><button class="btn ghost sm" data-le="ledit" data-i="${k + 1}" aria-label="${k + 1}번째 줄 고치기">✎ 고치기</button><button class="btn ghost sm" data-le="ldel" data-i="${k + 1}" aria-label="${k + 1}번째 줄 지우기">지우기</button></div></div>`).join("")}</div>`}
      ${p.ask.length ? `<div class="stack ln-sec"><h2>떠올리기</h2><ul class="ln-ul">${p.ask.map(x => `<li>${lnLink(x)}</li>`).join("")}</ul></div>` : ""}`;
  } else if (step === 3) {
    const { pal, from, faces, P } = lnBindSel(p, v), used = pal ? lnUsed(pal, p.id) : new Set();
    const slot = no => (P ? slotsOf(P).map(s => slotView(P, s)) : []).find(s => s.no === no) || { no, name: "" };
    const changed = !v.base || v.base.name !== pal || v.base.from !== from;
    body = `<p class="small muted">흐름 줄을 기반의 면에 하나씩 놓아요 (전화 다이얼 순서). 기존 장소든, 몸 · 눈앞 물건 같은 즉석 기반이든 돼요.</p>
      ${pals().length ? `<div class="chips" role="group" aria-label="기반 고르기">${pals().map(x => `<button class="chip${x.name === pal ? " on" : ""}" data-le="bsel" data-b="${esc(x.name)}" aria-pressed="${x.name === pal}">${esc(x.name.replace(/^궁전-/, ""))}<span>${x.kind === "즉석" ? "즉석" : "기존"}</span></button>`).join("")}<a class="chip" href="#place/new" data-back="#learn/${esc(encodeURIComponent(p.id))}/3">＋ 즉석 기반</a></div>
        <label class="small muted">시작 면<select class="pl-in" id="leFrom">${(P ? slotsOf(P) : []).map(s => `<option value="${esc(s.no)}"${s.no === from ? " selected" : ""}>${esc(s.no)}${s.name ? " " + esc(s.name) : ""}${used.has(s.no) ? " · 쓰는 중" : ""}</option>`).join("")}</select></label>
        ${faces.some(f => used.has(f)) ? `<p class="note">고른 면 중에 이미 다른 것이 놓인 면이 있어요 — 시작 면을 바꾸거나 그대로 겹쳐 놓아도 돼요(한 면에 1~2개).</p>` : ""}
        ${faces.length < v.flow.length ? `<p class="note">면이 ${v.flow.length - faces.length}개 모자라요 — 장소 탭에서 장을 더하거나 앞쪽 면에서 시작해요.</p>` : ""}
        ${changed ? `<div class="btns"><button class="btn primary" data-le="bsave" data-b="${esc(pal)}" data-from="${esc(from)}">이 기반에 ${v.flow.length}줄 놓기</button></div>` : `<p class="small muted">「${esc(pal.replace(/^궁전-/, ""))}」 ${esc(from)}부터 놓았어요.</p>`}`
      : `<p class="small muted">기반이 아직 없어요. <a href="#place/new" data-back="#learn/${esc(encodeURIComponent(p.id))}/3">＋ 즉석 기반 만들기</a></p>`}
      <div>${v.flow.map((f, k) => { const no = faces[k], s = no ? slot(no) : null, b0 = LE.bind[p.id + "#" + (k + 1)], b = lnBindFor(b0, pal, no), stale = b0?.r?.scene && !b0.used && !b;
        return `<div class="ln-line"><div class="ln-lh"><span class="n">${k + 1}</span><span class="x">${lnLink(f)}</span></div>
          <p class="small">${no ? `→ <a href="${pjPlaceHref(pal, no)}">면 ${esc(no)}${s.name ? " · " + esc(s.name) : " · 이름 없음"}</a>` : `<span class="muted">→ 짝지을 면이 없어요</span>`}</p>
          ${!no ? (v.notes[k + 1]?.bind ? `<p class="small muted">전에 넣은 결합: ${esc(v.notes[k + 1].bind)}</p>` : "") + `<p class="small muted">면이 생기면 결합을 넣을 수 있어요.</p></div>` : `<label class="small muted">결합 — 이 면에서 벌어지는 장면 (줄의 핵심 말을 이미지로)<textarea class="pl-in" id="leBind${k + 1}" rows="2" maxlength="300">${esc(b?.r?.scene && !b.used ? b.r.scene : v.notes[k + 1]?.bind || "")}</textarea></label>
          ${stale ? `<p class="note">다른 면 추천이라 다시 받아야 해요 — 💡 를 다시 눌러 주세요.</p>` : ""}${b?.busy ? `<p class="small muted" role="status">Brainy가 결합 장면을 만드는 중이에요…</p>` : b?.err ? `<p class="note">${esc(b.err)}</p>` : b?.r?.tip ? `<p class="small muted">${esc(b.r.tip)}</p>` : ""}
          <div class="btns"><button class="btn ghost sm" data-le="bindsave" data-i="${k + 1}">결합 볼트에 넣기</button><button class="btn gold sm" data-le="bindask" data-i="${k + 1}" data-no="${esc(no)}" ${b?.busy ? "disabled" : ""}>💡 이렇게 결합해서 외우세요</button></div></div>`}`; }).join("")}</div>`;
  } else {
    const on = lnPages().filter(x => x.state === "외우는 중").length;
    body = v.state === "대기" ? `<p>아직 외우기 전이에요(○ 글로 본 것). 시작하면 내일부터 1 · 3 · 7 · 14일 뒤 오늘 탭에 떠올리기 카드로 와요.</p>
        ${on >= LN_MAX ? `<p class="note">외우는 중이 이미 ${on}/${LN_MAX}개예요 — 하나가 체화된 뒤 시작할 수 있어요.</p>` : ""}
        <div class="btns"><button class="btn primary" data-le="start" ${on >= LN_MAX || !canWrite() ? "disabled" : ""}>외우기 시작</button></div>`
      : `${sl.length ? `<div class="ln-due" aria-label="복습 날짜">${sl.map(s => `<span class="${s.mark === "✓" ? "ok" : s.mark === "△" ? "mid" : s.mark === "✗" ? "bad" : s === nx ? "nx" : ""}">${s.mark ? s.mark + " " : s === nx ? "다음 " : ""}${esc(s.md)}</span>`).join("")}</div>` : `<p class="small muted">복습 날짜를 넣는 중이에요…</p>`}
        <p class="small muted">복습 날이 되면 오늘 탭에 떠올리기 카드로 와요. ${v.base ? "기반 면을 차례로 떠올리며 흐름을 말해 봐요." : ""}</p>`;
  }
  const sec = (h, arr) => arr.length ? `<details class="mt"><summary class="small"><b>${h}</b> ${arr.length}</summary><ul class="ln-ul">${arr.map(x => `<li>${lnLink(x)}</li>`).join("")}</ul></details>` : "";
  return `<section class="card stack ln-page">
    <a class="small" href="#learn">‹ 체화</a>
    <div class="ln-seg" role="group" aria-label="상태">${["대기", "외우는 중", "체화됨"].map(s => `<span class="${s === v.state ? "on " + LN_ST[s].cls : ""}">${LN_ST[s].ic} ${LN_ST[s].word}</span>`).join("")}<span class="small muted mono">순위 ${p.rank < 99 ? p.rank : "—"}</span></div>
    <h3>${esc(p.title)}</h3>
    ${p.why && step !== 1 ? `<p class="muted">${lnLink(p.why)}</p>` : ""}
    ${p.tasks.length ? `<div class="chips">${p.tasks.map(t => `<span class="pill">${esc(t)}</span>`).join("")}</div>` : ""}
    <nav class="ln-steps" aria-label="단계">${steps.map(([n, nm, sm]) => `<a href="${href(n)}" class="${n === step ? "on" : ""}"${n === step ? ` aria-current="step"` : ""}>${nm}<small>${esc(sm)}</small></a>`).join("")}</nav>
    ${v.pending ? `<p class="small muted" role="status">● 볼트에 넣는 중 — 맥이 켜져 있으면 몇 초 안에 들어가요</p>` : ""}${err ? `<p class="note">${esc(err)}</p>` : ""}
    <div class="stack">${body}</div>
    ${step < 4 ? `<div class="btns"><a class="btn ghost" href="${href(step + 1)}">다음 — ${steps[step][1]} →</a></div>` : ""}
    ${step === 1 ? "" : lnFull(p.full)}
    ${sec("📌 찾아봄 · 외우지 않아요", p.look)}${sec("떼어 온 곳", p.from)}${sec("기록", p.log)}
    ${obs ? `<p class="small muted"><a href="${esc(obs)}">옵시디언에서 열기</a></p>` : ""}
  </section>`;
}
/* 📝 설명 그대로 — 앱 「📒 학습 노트로」 창이 원문째 실어 보낸 설명 (볼트 「## 설명 그대로」 · 2026-12-11 동욱 「너가 설명한걸 그대로 넣는 칸도」). 외울 흐름과 따로 — 읽기만 */
function lnFull(L){
  if (!Array.isArray(L) || !L.length) return "";
  return `<details class="mt ln-full"><summary class="small"><b>📝 설명 그대로</b> <span class="muted">원문 · 외울 흐름과 따로 · ① 교과서 맨 끝에도 있어요</span></summary><div class="stack" data-learnpick data-learntitle="설명 그대로">${lbEr(L.join("\n"))}</div></details>`;
}
/* ③ 화면에 보이는 기반 · 시작 면 · 줄마다 면 — 화면 그리기와 결합 추천이 같은 값 하나를 읽는다
   (직접 고른 것 → 저장된 기반 → 첫 기반 자동 선택 · 2026-12-19 Codex 재검수 ①) */
function lnBindSel(p, v = lnView(p)){
  const sel = LE.base?.file === p.id ? LE.base : null, pal = sel?.name || v.base?.name || pals()[0]?.name || "";
  const from = sel?.from || (v.base && v.base.name === pal ? v.base.from : "") || lnFreeFrom(pal, v.flow.length, p.id);
  return { pal, from, faces: pal ? lnFaces(pal, from, v.flow.length) : [], P: pals().find(x => x.name === pal) };
}
/* 받은 추천은 그 기반 · 그 면 것만 — 기반 · 면이 바뀌면 옛 장면을 칸에 넣지 않는다 (2026-12-19 Codex 재검수 ②) */
const lnBindFor = (b, pal, no) => b && (b.pal === pal && b.no === no) ? b : null;
/* 체화 줄 결합 추천 — 볼트 궁전 결합 규칙(mtRules)대로 */
async function lnAskBind(p, i){
  const sm = await Promise.resolve(window.claude?.use?.("sample")).catch(() => null);
  if (!sm?.json) { toast("Brainy에 연결된 뒤 추천받을 수 있어요"); return; }
  const v = lnView(p), { pal, faces, P } = lnBindSel(p, v), no = faces[i - 1], s = P && no ? slotsOf(P).map(x => slotView(P, x)).find(x => x.no === no) : null;
  if (!pal || !no) { toast("짝지을 면이 없어요 — 기반을 먼저 골라 주세요"); return; }
  const k = p.id + "#" + i, c = LE.bind[k] = { busy: true, pal, no }; render();
  const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 180000);
  const prompt = `기억의 궁전 「${pal}」 ${no}면에 체화 지식 한 줄을 결합해 외우게 할 장면을 추천한다.
볼트 노트(${MT_NOTES.join(" · ")})를 읽을 수 있으면 그 방식을 따르고, 못 읽으면 아래 줄임본을 따른다.
${mtRules(["palace", "combine"])}
[이 자리] 면 이름: ${s?.name || "(빈칸)"} · 장소 메모: ${s?.memo || "(없음)"} — 이 자리에 실제로 있는 것에 이미지를 건다. 장·면 이름은 새로 짓지 않는다.
[페이지] ${p.title}
[외울 줄 ${i}] ${v.flow[i - 1]}
- 줄의 핵심 말 2~4개를 눈에 보이는 이미지로 바꾸고, 줄의 순서대로 이 자리에서 벌어지는 과장된 장면 한두 문장(200자 안쪽, 한국어).
- tip 은 해요체 한 문장(떠올리는 법).
출력 JSON만: {"scene":"…","tip":"…"}`;
  try { const r = await sm.json(prompt, { where: "mac", modelTier: "default", cache: false, signal: ctl.signal }); if (LE.bind[k] !== c) return; if (!r?.scene) throw new Error("답이 비었어요"); c.r = r; }
  catch(e) { if (LE.bind[k] !== c) return; c.err = e?.code === "cancelled" ? "너무 오래 걸려 멈췄어요 — 다시 눌러 주세요." : "추천을 받지 못했어요 — " + (e?.message || "") + " 다시 눌러 주세요."; }
  finally { clearTimeout(tm); c.busy = false; render(); }
}
document.addEventListener("change", e => {
  if (e.target?.id !== "leFrom") return;
  const p = lnPages().find(x => x.id === lnSub()); if (!p) return;
  const cur = LE.base?.file === p.id ? LE.base : { file: p.id, name: lnView(p).base?.name || pals()[0]?.name };
  LE.base = { ...cur, from: e.target.value }; e.target.blur(); render();
});
document.addEventListener("click", e => {
  const b = e.target.closest("[data-le]"); if (!b) return;
  const p = lnPages().find(x => x.id === lnSub()); if (!p) return;
  const a = b.dataset.le, i = +b.dataset.i || 0, v = lnView(p), key = p.id + "#" + i, raw = p.notes?.[i] || {};
  if (a === "ledit") { LE.edit = i; render(); document.getElementById("leTx")?.focus(); return; }
  if (a === "lcancel") { LE.edit = null; document.activeElement?.blur?.(); render(); return; }
  if (a === "lsave") {
    const t = (document.getElementById("leTx")?.value || "").trim(); document.activeElement?.blur?.();
    if (!t) { toast("비우려면 「지우기」를 눌러요"); return; }
    if (t !== p.flow[i - 1] && canWrite()) lbMove(p, i, t);   // ★ · ✓ 표시가 고친 줄을 따라가게 (보내기 전 — 고친 글이 화면에 얹히기 전에)
    if (t !== p.flow[i - 1]) sendEdit({ kind: "learn-line", file: p.id, i, before: p.flow[i - 1], text: t }, `흐름 ${i}번째 줄을 볼트에 고쳐 넣어요`);
    LE.edit = null;
    render(); return;
  }
  if (a === "ldel") {
    if (v.flow.length <= 1) { toast("한 줄은 남겨야 해요 — 고쳐 주세요"); return; }
    if (lnPendOf("learn-line", p.id).length) { toast("앞에 고친 줄을 볼트에 넣는 중이에요 — 몇 초 뒤 다시 눌러 주세요"); return; }
    if (!confirm(`${i}번째 줄을 지울까요?\n「${p.flow[i - 1]}」\n이 줄의 해설도 같이 지워지고 뒤 번호가 당겨져요.`)) return;
    if (canWrite()) lbGone(p, i);
    sendEdit({ kind: "learn-line", file: p.id, i, before: p.flow[i - 1], text: "" }, `흐름 ${i}번째 줄을 볼트에서 지워요`); return;
  }
  if (a === "bsel") { const name = b.dataset.b; LE.base = { file: p.id, name, from: lnFreeFrom(name, v.flow.length, p.id) }; render(); return; }
  if (a === "bsave") {
    const cur = p.base ? p.base.name + (p.base.from ? " · " + p.base.from : "") : "";
    if (sendEdit({ kind: "learn-base", file: p.id, base: b.dataset.b, from: b.dataset.from, before: cur }, `「${b.dataset.b.replace(/^궁전-/, "")}」 ${b.dataset.from}부터 놓아요`)) LE.base = null;
    render(); return;
  }
  if (a === "bindask") { lnAskBind(p, i); return; }
  if (a === "bindsave") {
    const t = (document.getElementById("leBind" + i)?.value || "").trim(); document.activeElement?.blur?.();
    const sl = lnBindSel(p, v), old = LE.bind[key];
    if (old?.r?.scene && t === old.r.scene.trim() && !lnBindFor(old, sl.pal, sl.faces[i - 1])) { toast("다른 면 추천이라 다시 받아야 해요"); render(); return; }
    if (t === (raw.bind || "")) { toast("바뀐 게 없어요"); return; }
    if (sendEdit({ kind: "learn-note", file: p.id, i, line: p.flow[i - 1], before: { bind: raw.bind || "" }, bind: t }, `흐름 ${i} 결합을 볼트 「## 해설」에 넣어요`) && LE.bind[key]) LE.bind[key].used = true;
    render(); return;
  }
  if (a === "start") { sendEdit({ kind: "learn-state", file: p.id, state: "외우는 중", before: p.state }, "외우기 시작 — 볼트 상태와 복습 날짜를 넣어요"); return; }
});

/* 줄 고치기 칸에서 Esc — 저장하지 않고 닫고, 그 줄 「✎ 고치기」로 돌아간다 (한글 입력 조합 중 Esc 는 조합만 끝낸다) */
document.addEventListener("keydown", e => {
  if (e.key !== "Escape" || e.isComposing || e.target?.id !== "leTx" || !LE.edit) return;
  e.preventDefault(); const i = LE.edit; LE.edit = null; e.target.blur(); render();   // 입력 칸에 초점이 있으면 render 가 미루므로 먼저 뗀다 (lcancel 과 같음)
  document.querySelector(`[data-le="ledit"][data-i="${i}"]`)?.focus();
});
document.addEventListener("click", e => {
  const g = e.target.closest("[data-lngrade]"); if (g) { lnGrade(g.dataset.id, g.dataset.lngrade); return; }
  const b = e.target.closest("[data-ln]"); if (!b) return;
  if (b.dataset.ln === "open") { LN_REVIEW.open = true; render(); document.querySelector(".ln-grade .btn.primary")?.focus(); }
  else if (b.dataset.ln === "undo") lnUndo();
  else if (b.dataset.ln === "hide") { LN_REVIEW.hide = !LN_REVIEW.hide; render(); }
});
document.addEventListener("keydown", e => {
  if (view() !== "today" || e.target.closest?.("input,textarea,select,[contenteditable]") || e.metaKey || e.ctrlKey || e.altKey) return;
  const d = lnDue()[0]; if (!d) return;
  if (e.key === " " && !LN_REVIEW.open && !document.activeElement?.closest("button,a,summary")) { e.preventDefault(); LN_REVIEW.open = true; render(); return; }
  if (LN_REVIEW.open && ["1", "2", "3"].includes(e.key)) { e.preventDefault(); lnGrade(d.it.id, { 1: "✗", 2: "△", 3: "✓" }[e.key]); }
});
