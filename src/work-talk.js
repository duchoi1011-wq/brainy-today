/* 같이 하기 — 일하는 대화 칸, 일하는 앱 공통 (앱 규칙 「만들 때」 10 · 2026-12-05 동욱 「나는 옆칸 채티창에 진행하고 싶지 않고 직접 일하는 칸은
   클로드앱처럼 너처럼 대화하는 칸을 직접 만들어서 진행하면 좋겠어 … 채팅은 모든일들의 오류등 수정할대 하는거야」 → 콘텐츠 관제에서 만들어
   「내 모든 강의 실습, 광고 실습 앱도 이렇게 만들어」로 나눔).
   · 화면 본문의 자리(WT.slot)에 붙는다. 말은 맥(본계정)의 Claude 가 받는다 — 옆 대화창과 같은 길(shim sample → 맥 ai_runner.py, agent 면 팀 폴더).
   · 대화는 <coll>/<칸 id> 한 문서 {at, turns:[{role, content, at, to?, err?, wait?}], past:[{at, title, turns}]} — 다른 기기에서도 같은 대화가 보인다.
   · 답 아래에는 그 말을 보낸 때부터 다음 말까지 결과 폴더에 새로 생긴 자료를 미리보기로 보인다 (cfg.made → WM.strip).
   · 칸 요소(#wt)는 한 번만 만들고 화면을 다시 그릴 때마다 자리로 옮긴다 — 쓰던 글·스크롤을 잃지 않게. 앱은 그린 뒤 WT.mount() 를 부른다.
   앱이 주는 것 — WT.setup({coll, toast}) · WT.connect(db, sample) · WT.slot(id, cfg) 의 cfg:
     who(to) 받는 이 이름 · agent(to) {agent, agentName} 또는 null(볼트 Brainy) · rules(to) 맨 앞에 보낼 규칙+지금 상태 · chips() [[이름, 채울 말, to, 바로 보내기]]
     made(from, to) 그사이 생긴 자료 목록 · extra() 칸 안에 더 보일 줄(도는 작업 등) · hello 첫 안내 html · foot 아랫줄 · title · switchTo 다른 받는 이(to 값) 이름
     · deco(답 글, 마지막 답인가) 답 안의 정해진 블록을 카드 html 로(없으면 null — 그대로 글).  WT.turns() 지금 칸의 대화. */
window.WT = (() => {
  let coll = "", db = null, sample = null, toast = m => {}, T = null, pending = null;
  const CFG = {}, DRAFT = {}, MAX = 60;
  const hid = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); };
  const clock = s => (s >= 60 ? Math.floor(s / 60) + "분 " : "") + (s % 60) + "초째";
  /* 결과 폴더 이름 — 맥(practice_media.py)이 같은 규칙으로 읽는다: 파일 이름에 못 쓰는 글자는 빈칸 */
  const dirName = s => String(s || "").normalize("NFC").replace(/[\\/:*?"<>|#^\[\]]/g, " ").replace(/\s+/g, " ").trim();

  function setup(o){ coll = o.coll; if (o.toast) toast = o.toast; }
  function connect(d, s){ db = d; sample = s; if (T && !T.unsub) open(T.id); }
  const slot = (id, cfg) => { CFG[id] = cfg; return `<div class="wt-slot" data-wt="${esc(id)}" data-cls="${esc(cfg.cls || "card")}"></div>`; };   // cls: 앱의 카드 모양 (콘텐츠 관제·강의 card · 광고 panel)
  const cfg = () => (T && CFG[T.id]) || {};

  let E = null;   // 칸 요소는 하나 — 앱이 본문을 통째로 다시 그려 떨어져 나가도 이 요소를 그대로 다시 붙인다 (쓰던 글·스크롤 유지)
  function el(){
    if (E) return E;
    const e = E = document.createElement("section"); e.id = "wt"; e.setAttribute("aria-label", "같이 하기 — 대화 칸");
    /* 시안 A (2026-12-05 동욱 「최적의 슬랙등 가장 잘나가는 인터페이스 검토해서」 → 「시안 A로 만들어」):
       위 상태 줄 · 왼쪽 대화(슬랙처럼 얼굴·이름·시각 한 줄) · 오른쪽 진행(단계 타임라인)·만든 것(파일 카드)·보고서 — 좁으면 「대화 | 결과」 탭 */
    e.innerHTML = `<div class="wt-top"><div class="wt-head" id="wt-head"></div><button type="button" class="chip" data-wt-new hidden>새 대화</button></div>
      <div class="wt-tabs" role="group" aria-label="보기"><button type="button" data-wt-tab="chat" aria-pressed="true">대화</button><button type="button" data-wt-tab="side" aria-pressed="false">결과 <span class="wt-badge" id="wt-badge" hidden></span></button></div>
      <div class="wt-body">
        <div class="wt-chat">
          <div class="wt-msgs" id="wt-msgs" aria-live="polite"></div>
          <div class="wt-compose"><div class="wt-chips" id="wt-chips"></div>
            <form class="wt-box" id="wt-form"><label class="wt-sr" for="wt-in">할 말</label>
              <textarea id="wt-in" rows="1" placeholder="말로 맡겨요" enterkeyhint="send"></textarea>
              <button type="submit" class="btn primary wt-go" id="wt-go" aria-label="보내기">↑</button></form>
            <p class="wt-foot" id="wt-foot"></p></div>
        </div>
        <aside class="wt-side" id="wt-side" aria-label="진행과 결과"></aside>
      </div>
      <details class="more wt-past" id="wt-past" hidden><summary></summary><div class="in"></div></details>`;
    e.dataset.tab = "chat";
    const ta = e.querySelector("#wt-in"), ms = e.querySelector("#wt-msgs");
    ms.addEventListener("scroll", () => { E._y = ms.scrollTop; }, { passive: true });
    ta.addEventListener("input", () => { ta.style.height = "auto"; ta.style.height = Math.min(ta.scrollHeight, 160) + "px";
      if (T) { DRAFT[T.id] = ta.value; if (!ta.value.trim() && T.to) { T.to = ""; paint(); } } });   // 글을 다 지우면 받는 이도 원래대로 (콘텐츠 관제 12-05 검증 중간: 「버리기」 뒤 Brainy 가 남음)
    /* 폰에서는 입력줄이 보이는 동안 오른쪽 아래 Brainy 단추를 숨긴다 — ↑ 보내기를 덮는다 (콘텐츠 관제 12-05 검증 높음 · work.css html.wt-on) */
    if ("IntersectionObserver" in window) new IntersectionObserver(es => es.forEach(x => document.documentElement.classList.toggle("wt-on", x.isIntersecting))).observe(e.querySelector("#wt-form"));
    ta.addEventListener("keydown", ev => { if (ev.key === "Enter" && !ev.shiftKey && !ev.isComposing && window.matchMedia("(pointer: fine)").matches) { ev.preventDefault(); send(ta.value); } });   // 컴퓨터: Enter 보내기 · Shift+Enter 줄바꿈 · 폰: 줄바꿈
    e.querySelector("#wt-form").addEventListener("submit", ev => { ev.preventDefault(); if (T && T.busy) stop(); else send(ta.value); });
    e.addEventListener("click", ev => {
      const c = ev.target.closest("[data-wt-fill]"); if (c) { const go = c.dataset.wtSend === "1"; fill(T && T.id, c.dataset.wtFill, { to: c.dataset.wtTo || "", send: go }); return; }
      if (ev.target.closest("[data-wt-new]")) newTalk();
      const tb = ev.target.closest("[data-wt-tab]"); if (tb) { E.dataset.tab = tb.dataset.wtTab; paint(); if (tb.dataset.wtTab === "chat") { const m = E.querySelector("#wt-msgs"); m.scrollTop = m.scrollHeight; } return; }
      if (ev.target.closest("[data-wt-switch]") && T) { T.to = T.to ? "" : (cfg().switchTo || [""])[0]; paint(); }
    });
    return e;
  }

  /* 화면을 다시 그린 뒤 부른다 — 자리가 있으면 칸을 거기로 옮기고, 보는 자리가 바뀌었으면 그 대화로 바꾼다 */
  function mount(){
    const s = document.querySelector(".wt-slot");
    if (!s) { if (!E || !E.isConnected) document.documentElement.classList.remove("wt-on"); return; }   // 칸이 없는 화면에선 Brainy 단추를 다시 보인다
    const e = el(), m = e.querySelector("#wt-msgs");
    e.className = s.dataset.cls || "card";
    s.replaceWith(e); m.scrollTop = e._y || 0;
    const id = s.dataset.wt;
    if (!T || T.id !== id) open(id); else paint();
    if (pending && pending.id === id) { const f = pending; pending = null; setTimeout(() => apply(f), 0); }   // 앱이 맨 위로 올린 뒤에 칸으로
  }
  function open(id){
    if (T && T.unsub) T.unsub();
    T = { id, turns: [], past: [], busy: false, ctl: null, t0: 0, to: "", saved: "", loaded: false, unsub: null, doing: "" };
    const ta = el().querySelector("#wt-in"); ta.value = DRAFT[id] || ""; ta.dispatchEvent(new Event("input"));
    paint();
    if (!db) return;
    T.unsub = db.doc(coll + "/" + id).onSnapshot(s => {
      const t = T; if (!t || t.id !== id) return;
      const v = s.exists ? (s.data() || {}) : {};
      t.loaded = true;
      if (!t.busy && (v.at || "") !== t.saved) { t.turns = Array.isArray(v.turns) ? v.turns : []; t.past = Array.isArray(v.past) ? v.past : []; t.saved = v.at || ""; }   // 내가 쓴 것(같은 at)은 다시 받지 않는다 · 답하는 중엔 이 화면 것이 앞선다
      paint(true);
    }, () => { if (T && T.id === id) { T.loaded = true; paint(); } });
  }
  function save(t){
    t = t || T; if (!t || !db) return;
    const at = new Date().toISOString(); if (t === T) t.saved = at;
    const first = t.turns.find(x => x.role === "user");
    db.doc(coll + "/" + t.id).set({ at, title: first ? String(first.content).slice(0, 40) : "", turns: t.turns.slice(-MAX), past: t.past.slice(0, 5) })
      .catch(() => toast("대화를 저장하지 못했어요 — 인터넷을 봐 주세요. 이 화면에는 남아 있어요."));
  }
  /* 말 채우기 — 그 칸이 지금 화면에 있으면 바로, 아니면 그 칸이 붙을 때(앱이 화면을 바꾼 뒤) 채운다. send 면 바로 보낸다 */
  function fill(id, text, o){
    o = o || {};
    const f = { id, text: String(text || ""), to: o.to || "", send: !!o.send };
    if (T && T.id === id && E && E.isConnected) apply(f); else pending = f;
  }
  function apply(f){
    const e = el(), ta = e.querySelector("#wt-in");
    e.dataset.tab = "chat";   // 말을 넣을 땐 대화 쪽으로
    if (T) T.to = f.to;
    if (f.send && T && T.busy) { toast("앞 말에 아직 답하는 중이에요. 답이 끝나면 다시 눌러 주세요."); f.send = false; }
    ta.value = f.text; ta.dispatchEvent(new Event("input"));
    paint();
    e.scrollIntoView({ block: "start", behavior: "smooth" });   // 위 상태 줄부터 — 고정 머리가 있는 앱은 #wt 의 scroll-margin-top 으로 그 밑에 (2026-12-05 검증 중간)
    if (f.send) { send(f.text); return; }
    try { ta.focus({ preventScroll: true }); ta.setSelectionRange(ta.value.length, ta.value.length); } catch (x) {}
  }
  function newTalk(){
    const t = T; if (!t || t.busy || !t.turns.length) return;
    const first = t.turns.find(x => x.role === "user");
    t.past.unshift({ at: new Date().toISOString(), title: first ? String(first.content).slice(0, 40) : "", turns: t.turns.slice(-MAX) });
    t.turns = []; save(); paint();
  }
  function stop(){ if (T && T.ctl) T.ctl.abort(); }

  function send(q){
    const t = T, c = cfg(); q = String(q || "").trim();
    if (!t || !q || t.busy) return;
    if (!sample) { toast("지금은 보낼 수 없어요 — 로그인했는지 봐 주세요."); return; }
    const to = t.to || "";
    const hist = t.turns.filter(x => x.content && !x.err && !x.wait).slice(-10).map(x => ({ role: x.role, content: x.content }));
    const now = new Date().toISOString(), me = { role: "user", content: q, at: now, to }, ai = { role: "assistant", content: "", at: now, to, wait: true };
    t.turns.push(me, ai); t.busy = true; t.t0 = Date.now(); t.to = ""; t.ctl = new AbortController(); t.doing = "";
    const ta = el().querySelector("#wt-in"); ta.value = ""; delete DRAFT[t.id]; ta.dispatchEvent(new Event("input"));
    save(); paint(true);
    const opts = Object.assign({ where: "mac", cloud: false, engine: "claude", cache: false, tools: [], signal: t.ctl.signal,
      onText: u => { const x = String(u.text || ""); if (x.startsWith("⋯ ") && !ai.content) t.doing = x.slice(2); else { ai.content = x; t.doing = ""; } paintLast(); } }, (c.agent && c.agent(to)) || {});
    if (window.BRAINY_PARTS && BRAINY_PARTS.modelShort && BRAINY_PARTS.modelShort()) opts.model = BRAINY_PARTS.modelShort();
    sample([{ role: "user", content: c.rules ? c.rules(to) : "" }].concat(hist).concat([{ role: "user", content: q }]), opts).then(r => { ai.content = (r && r.text) || ai.content; }, e => {
      ai.content = (e && e.text) || ai.content || ""; ai.err = 1;
      ai.content += (ai.content ? "\n\n" : "") + (e && (e.code === "cancelled" || e.name === "AbortError") ? "멈췄어요." : "⚠ " + ((e && e.message) || "답을 받지 못했어요"));
    }).then(() => {
      delete ai.wait; ai.done = new Date().toISOString();
      t.busy = false; t.ctl = null; t.doing = "";
      save(t);   // 답하는 동안 다른 화면으로 갔어도 답은 그 칸 문서에 남긴다
      if (T === t) paint(true);
      if (c.done) c.done();
    });
  }

  /* 답 아래 「이번에 만든 것」 — 그 말을 보낸 때부터 다음 말까지 결과 폴더에 생긴 자료 */
  function made(i){
    const t = T, c = cfg(); if (!c.made) return "";
    const from = WM.toDate(t.turns[i].at), nx = t.turns.slice(i + 1).find(x => x.role === "user"), to = nx ? WM.toDate(nx.at) : null;
    if (!from) return "";
    const L = (c.made() || []).filter(m => !WM.isLog(m)).filter(m => { const d = WM.toDate(m.at); return d && d >= from - 5000 && (!to || d < to); }).sort((a, b) => String(b.at).localeCompare(String(a.at)));
    if (!L.length) return "";
    return `<div class="made">${WM.cards(L, "wt|" + t.id + "|" + i, 4)}${L.length > 4 ? `<p class="small muted">+${L.length - 4}개 더 — 「만든 것」에서</p>` : ""}</div>`;
  }
  const waitText = () => { const t = T, c = cfg(), last = t.turns[t.turns.length - 1]; return "⏱ " + clock(Math.round((Date.now() - t.t0) / 1000)) + " · " + (t.doing || "맥에서 " + (c.who ? c.who(last.to) : "Brainy") + " 일하는 중") + " (보통 1~8분)"; };
  const hm = iso => { const t = WM.toDate(iso); return t ? String(t.getHours()).padStart(2, "0") + ":" + String(t.getMinutes()).padStart(2, "0") : ""; };
  function turn(x, i){
    const c = cfg(), when = x.at ? `<span class="when">${esc(hm(x.at))}</span>` : "";
    if (x.role === "user") return `<div class="tm me"><span class="av" aria-hidden="true">나</span><div class="tb"><div class="tl"><b>나</b>${when}</div><div class="tx">${esc(x.content)}</div></div></div>`;
    const live = T.busy && i === T.turns.length - 1;
    let body;
    if (live) body = `<div class="tx" id="wt-last">${esc(x.content)}</div><p class="wait" id="wt-wait"><span class="dot" aria-hidden="true"></span><span>${esc(waitText())}</span></p>`;
    else if (x.wait) body = Date.now() - WM.toDate(x.at) < 9 * 60000 ? `<p class="wait"><span class="dot" aria-hidden="true"></span><span>다른 화면에서 답을 기다리는 중이에요. 끝나면 여기에 떠요.</span></p>` : `<div class="tx">${esc(x.content)}${x.content ? "\n\n" : ""}⚠ 답을 받기 전에 화면이 닫혔어요. 그사이 만든 것은 아래에 보여요.</div>`;
    else { const dz = !x.err && c.deco ? c.deco(String(x.content || ""), i === T.turns.length - 1) : null;   // 앱이 답 안의 정해진 블록을 카드로 (광고 실습 승인 카드 ```approve)
      body = dz != null ? dz : `<div class="tx${x.err ? " err" : ""}">${esc(x.content || "(빈 답)")}</div>`; }
    return `<div class="tm ai"><span class="av" aria-hidden="true">✦</span><div class="tb"><div class="tl"><b>${esc(c.who ? c.who(x.to) : "Brainy")}</b>${live ? `<span class="when live">작업 중</span>` : when}</div>${body}${made(i)}</div></div>`;
  }
  function paintLast(){
    const e = E && E.querySelector("#wt-last"); if (!e) return paint(true);
    side();   // 오른쪽 「지금」 단계 글이 Brainy 가 하는 일을 따라가게
    e.textContent = T.turns[T.turns.length - 1].content;
    const w = E.querySelector("#wt-wait span:last-child"); if (w) w.textContent = waitText();
    const m = E.querySelector("#wt-msgs"); if (m && m.scrollHeight - m.scrollTop - m.clientHeight < 120) m.scrollTop = m.scrollHeight;
  }
  setInterval(() => { if (T && T.busy) { const w = document.querySelector("#wt-wait span:last-child"); if (w) w.textContent = waitText(); } }, 1000);

  /* 오른쪽(좁으면 「결과」 탭) — 진행 막대(cfg.prog) · 단계 타임라인(결과 폴더 진행.md, cfg.steps === false 면 뺌) · 보고서 · 만든 것 카드 · 결과 폴더 */
  const SEEN = {};
  function side(){
    const t = T, c = cfg(), S = E.querySelector("#wt-side"), all = c.made ? (c.made() || []) : [];
    const files = all.filter(m => !WM.isLog(m)).sort((a, b) => String(b.at).localeCompare(String(a.at))), rep = WM.report(files);
    const lk = "wts|" + t.id, L = rep ? [rep].concat(files.filter(m => m !== rep)) : files;
    let h = c.prog ? `<div class="ws-sec">${c.prog()}</div>` : "";
    if (c.steps !== false) {
      const st = WM.steps(all), last = st[st.length - 1];
      const row = (cls, a, b) => `<li class="${cls}"><span class="sd" aria-hidden="true">${cls === "ok" ? "✓" : ""}</span><div><span class="sa">${esc(a)}</span>${b ? `<span class="sb">${esc(b)}</span>` : ""}</div></li>`;
      let li = st.slice(-6).map(x => row("ok", x.step, [x.time, x.file].filter(Boolean).join(" · "))).join("");
      if (st.length > 6) li = `<li class="more">앞 단계 ${st.length - 6}개 · 결과 폴더 「진행.md」</li>` + li;
      if (t.busy) li += row("now", t.doing || "다음 단계 하는 중", "지금");
      else if (last && last.next) li += row("todo", last.next, "다음");
      h += `<div class="ws-sec"><h3>진행</h3>${li ? `<ol class="ws-steps">${li}</ol>` : `<p class="small muted">아직 단계 기록이 없어요. ▶ 진행을 누르면 Brainy가 한 단계씩 여기 적어요.</p>`}</div>`;
    }
    h += `<div class="ws-sec"><h3>보고서</h3>${rep ? WM.cards([rep], lk, 1, L) : `<p class="ws-empty">${esc(c.reportHint || "끝내면 여기 생겨요 — 「보고서 써 줘」")}</p>`}</div>`;
    const rest = L.filter(m => m !== rep);
    h += `<div class="ws-sec"><h3>만든 것 · ${rest.length}</h3>${rest.length ? WM.cards(rest, lk, 12, L) + (rest.length > 12 ? `<p class="small muted">+${rest.length - 12}개 더</p>` : "") : `<p class="small muted">아직 없어요. Brainy가 만든 파일이 몇 초 안에 여기 떠요.</p>`}</div>`;
    if (c.folder) h += `<p class="ws-path">결과 폴더: 볼트 「${esc(c.folder)}」</p>`;
    if (S._h !== h) { S.innerHTML = h; S._h = h; }
    const wide = getComputedStyle(E.querySelector(".wt-tabs")).display === "none";   // 탭이 안 보이면 넓은 화면 — 결과가 늘 보임 (offsetParent 는 폰에서도 null 이 나와 못 씀)
    if (wide || E.dataset.tab === "side") SEEN[t.id] = files.length;
    if (SEEN[t.id] == null) SEEN[t.id] = files.length;   // 처음 연 때 있던 것은 새것이 아니다
    const nb = files.length - SEEN[t.id], B = E.querySelector("#wt-badge");
    B.hidden = !(nb > 0); B.textContent = nb > 0 ? nb : "";
    E.querySelectorAll("[data-wt-tab]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.wtTab === E.dataset.tab)));
  }
  function paint(bottom){
    const t = T, e = E; if (!t || !e || !CFG[t.id]) return;
    const c = cfg(), to = t.to || "", who = c.who ? c.who(to) : "Brainy";
    const sw = c.switchTo && c.switchTo.length ? ` · 받는 이 <b>${esc(who)}</b> <button type="button" class="wt-link" data-wt-switch>${to ? "원래대로" : esc(c.switchTo[1] || "바꾸기")}</button>` : "";
    const live = t.busy ? `<span class="wt-live"><span class="dot" aria-hidden="true"></span>${esc(who)} 작업 중</span>` : "";
    const hd = (c.head ? c.head() : `<b class="wt-t">${esc(c.title || "같이 하기")}</b>`) + live, H = e.querySelector("#wt-head");
    if (H._h !== hd) { H.innerHTML = hd; H._h = hd; }
    side();
    const m = e.querySelector("#wt-msgs"), extra = c.extra ? c.extra() : "";
    const html = !t.loaded && db ? `<p class="small muted">대화를 불러오는 중이에요…</p>`
      : t.turns.length || extra ? t.turns.map(turn).join("") + extra
      : `<div class="hello">${c.hello || "<p><b>여기서 말로 맡겨요.</b></p>"}</div>`;
    if (m._h !== html || (t.busy && !m.querySelector("#wt-last"))) { m.innerHTML = html; m._h = html; }   // 바뀐 게 있을 때만 다시 그린다 — 동기화마다 글 고르기·그림이 깜빡이지 않게
    if (bottom) m.scrollTop = m.scrollHeight;
    const ch = t.busy ? "" : (c.chips ? c.chips() : []).map(([l, tx, ct, go]) => `<button type="button" class="chip" data-wt-fill="${esc(tx)}" data-wt-to="${esc(ct || "")}"${go ? ' data-wt-send="1"' : ""}>${esc(l)}</button>`).join(""), cb = e.querySelector("#wt-chips");
    if (cb._h !== ch) { cb.innerHTML = ch; cb._h = ch; }
    const go = e.querySelector("#wt-go"); go.textContent = t.busy ? "■" : "↑"; go.setAttribute("aria-label", t.busy ? "멈추기" : "보내기"); go.classList.toggle("primary", !t.busy);
    const ta = e.querySelector("#wt-in"); ta.placeholder = t.busy ? "답하는 중이에요 — 멈추려면 ■" : `${who}에게 말로 맡겨요`; ta.disabled = t.busy;
    e.querySelector("[data-wt-new]").hidden = t.busy || !t.turns.length;
    const ft = esc(c.foot || "앱이 이상하면 오른쪽 아래 Brainy 창(고치기 전용)에 말해요.") + sw, F = e.querySelector("#wt-foot");
    if (F._h !== ft) { F.innerHTML = ft; F._h = ft; }
    const P = e.querySelector("#wt-past");
    P.hidden = !t.past.length;
    if (t.past.length) {
      P.querySelector("summary").textContent = `지난 대화 ${t.past.length}`;
      P.querySelector(".in").innerHTML = t.past.map(p => `<details><summary>${esc(WM.at(p.at))} · ${esc(p.title || "(제목 없음)")}</summary>${(p.turns || []).map(x => `<p class="small"><b>${x.role === "user" ? "나" : "✦"}</b> ${esc(String(x.content || "").slice(0, 600))}</p>`).join("")}</details>`).join("");
    }
  }
  return { setup, connect, slot, mount, fill, paint, hid, dirName, busy: () => !!(T && T.busy), cur: () => T && T.id, turns: () => (T ? T.turns : []) };
})();
