/* ───────── 📒 학습 노트로 — 모든 앱 공통 (learn-note.js · LN · 2026-12-11 · 앱 규칙 「만들 때」 28) ─────────
   참고서(textbook.js) 안에 있던 고른 글 줄 · 보내기 창 · learnIn 을 떼어 모든 앱이 끼운다. CSS 는 learn-note.css.
   · 고르기: 읽는 칸(PICK_IN — 참고서 · 대화 답 · [data-learnpick])에서 글을 고르면(드래그 · 폰은 길게 누르기)
     「📒 고른 글 학습 노트로 · n줄」 줄이 뜬다(컴퓨터는 고른 글 바로 위 · 폰은 화면 아래) → 창.
   · 창(sheet): 제목 · 외울 흐름(줄마다 체크 · 그 자리 고치기 · 8줄까지) · 떠올리기 질문(2개까지) → learnIn.
   · 앱 단추: data-learn='{"t":…, "flow":[…] 또는 글, "ask":…, "src":…, "why":…}' 를 단 단추를 누르면 그 값으로 창이 열린다 — LN.btn(o, 글) 이 만들어 준다.
   · learnIn: pl.edit/tb-<hash> {kind "learn-in", from, cid, cname, chid, chtitle, flow, ask, why?, src?, link?, status "올림"}
     → 맥 palace_app → learn_app.apply_learn_in 이 볼트 1_MyBrain/학습/체화/<앱 이름> <제목>.md 를 「상태: 대기」로 → 러닝 노트 「체화」 탭.
     link = 보낸 앱의 그 자리 주소 — 체화 페이지 「떼어 온 곳」에 남는다.
   · db 는 받침(shim)의 claude.use("db") 로 스스로 받는다 — 앱은 끼우기만.
   · 📝 설명 그대로 (2026-12-11) — 창 맨 아래 칸. 체크하면 원문째 full 로 실려
     체화 페이지 「## 설명 그대로」에 들어간다(외울 흐름 8줄과 따로 · 6,000자까지). 원문 = o.full · 없으면 고른 글 · 흐름 글.
   · 🧠 단어장으로 (2026-12-11) — 고른 글 줄의 「🧠 단어장으로」 ·
     용어 풀이 칸(LN.gloss)의 단추 → 단어 창(용어 · 뜻 줄마다 체크 · 고치기) → vo.in/<앱>-<hash> {from, cid, cname, chid, chtitle, f, items:[{t,d,k}], status "요청"}
     → 체화 단어장 「강의」 탭 「📥 <앱 이름>」 (to-vocab.js 와 같은 문서 모양).
   · 모든 앱 기본 (2026-12-19): 앱 원본에 없으면 build.py 가 끝에 끼운다 — 두 번 끼워져도 처음 것을 그대로 쓴다.
     고르기를 막는 곳(NO): 입력 · 편집 칸(contenteditable) · 단추 · 메뉴 · 탭 · 목차(nav) · 로그인 화면 · [data-private](민감한 칸) · [data-learnskip]. */
var LN = window.LN && window.LN.addPick ? window.LN : (function () {
  var db = null, MAX_FLOW = 8, MAX_FULL = 6000, MAX_WORDS = 40, LEARN = "../palace/#learn", VOCAB = "../vocab/?tv=1";
  if (window.claude && claude.use) claude.use("db").then(function (d) { if (d) db = d; }, function () {});
  var PICK_IN = ".tb-card, .tb-doc, .adbk, .tm.ai, .bc-ai, [data-learnpick]";   // 참고서 · 광고 교과서 · 같이 하기 답 · 옆 Brainy 답 · 앱이 고른 읽는 칸
  var NO = "input, textarea, select, button, [contenteditable]:not([contenteditable=false]), nav, [role=menu], [role=menubar], [role=menuitem], [role=tablist], [role=tab], [role=toolbar], #gate, [data-private], .ln-sheet, .ln-vsheet, .ln-pickbar,.tb-gen, .ln-pickhint, [data-tbchat], [data-learnskip], .px-dlg";
  var PICK_SKIP_BASE = ".tb-gen, .tb-hint, .ln-pickhint, .tb-send, .tb-fixit, .tb-acts, .tb-src, .tb-meta, .tb-eye, .tb-err, [data-tbchat], .btn, a.btn, button, input, textarea, select, .ln-pickbar, .ex-chips, .ex-f, .muted.small, .ex-sent, .ex-wait, .ex-err, .tm .tl, .tm .who, .tm .when, .tm .av, .tm .picks, [data-learnskip]";
  var PICK_SKIP = PICK_SKIP_BASE + ", " + NO;   // 다른 앱에서도 안내 · 입력 · 편집 · 메뉴 · 민감한 칸은 통째로 뺀다(주변 설명 aroundOf 포함)
  var NO_CROSS = "input, textarea, select, [contenteditable]:not([contenteditable=false]), #gate, [data-private], .ln-sheet, .ln-vsheet, .px-dlg";   // 고른 범위가 가로지르면 거절
  var HINT = '<p class="ln-pickhint">💡 외우고 싶은 곳을 골라 보세요(드래그 · 폰은 길게 누르기) — 「📒 학습 노트로 · 🧠 단어장으로」 줄이 떠요.</p>';
  var PICK = null, SHEET = null;
  /* 앱이 고른 글 줄에 단추를 더할 수 있다 — LN.addPick({key, label, title, run(pick)}) · pick = {txt, title, src, range}.
     앱이 따로 여는 창이 있으면 LN.addBusy(() => 열림?) — 열려 있는 동안 앱이 본문을 다시 그리지 않는다(open()). (2026-12-14 고른 글 바꿔 보기 — pick-rewrite.js) */
  var EXT = [], BUSY = [];
  function addPick(o) { if (o && o.key && !EXT.some(function (x) { return x.key === o.key; })) { EXT.push(o); var b = document.querySelector(".ln-pickbar"); if (b) b.remove(); } }
  function addBusy(f) { if (typeof f === "function") BUSY.push(f); }

  function h(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function plain(s) { return String(s || "").replace(/`([^`]*)`/g, "$1").replace(/\*\*|__|==/g, "").replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, "$2").replace(/\[\[([^\]]+)\]\]/g, "$1").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/\s+/g, " ").trim(); }
  function hid(s) { var x = 2166136261; for (var c of String(s)) { x ^= c.codePointAt(0); x = Math.imul(x, 16777619) >>> 0; } return x.toString(36); }
  function eul(w) { var c = String(w).replace(/[\s」)\]]+$/, "").slice(-1).charCodeAt(0); return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 === 0 ? "를" : "을"; }   // 받침 없으면 「를」
  function appInfo() { var a = window.BRAINY_APP || {}; return { cid: a.key || "", cname: a.name || "" }; }
  function here() { return location.origin + location.pathname + location.hash; }   // ?v= 같은 판 번호는 빼고 그 자리 주소만

  /* 러닝 노트 「체화」로 한 덩이. 같은 key 로 다시 보내면 흐름만 바뀐다 */
  function learnIn(o) {
    if (!db) return Promise.reject(new Error("no db"));
    var ai = appInfo();
    var ed = { kind: "learn-in", from: o.app || ai.cid, cid: String(o.cid || o.app || ai.cid), cname: o.cname || ai.cname, chid: String(o.chid || ""),
      chtitle: String(o.t || "").trim(), flow: o.flow, ask: (o.ask || []).slice(0, 2), status: "올림", at: new Date().toISOString() };
    if (o.why) ed.why = String(o.why).trim();
    if (o.src) ed.src = String(o.src).trim();
    if (o.full && String(o.full).trim()) ed.full = String(o.full).trim().slice(0, MAX_FULL);   // 📝 설명 그대로
    ed.link = o.link || here();
    return db.doc("pl.edit/tb-" + hid(o.key || ed.chid + "|" + ed.chtitle)).set(ed).then(function () { return ed; });
  }

  function cleanLines(txt) {
    return String(txt || "").replace(/\r/g, "").split(/\n+/).map(function (l) { return l.replace(/^[\s•\-*·▸►✓✔]+/, "").replace(/`|\*\*/g, "").replace(/\t+/g, " · ").trim(); }).filter(function (l) { return l.length > 1; });
  }
  function linesOf(txt) {
    return cleanLines(txt).reduce(function (a, l) { return a.concat(l.length > 90 ? l.split(/(?<=[.!?])\s+/).map(function (x) { return x.trim(); }).filter(Boolean) : [l]); }, []);   // 긴 문단은 문장마다 한 줄 — 줄마다 골라 보낸다
  }
  function shortT(x, n) { n = n || 24; x = String(x).replace(/[.。!?]+$/, ""); if (x.length <= n) return x; var c = x.slice(0, n), k = c.lastIndexOf(" "); return (k > 8 ? c.slice(0, k) : c) + "…"; }
  function cleanT(x) { return shortT(String(x || "").replace(/^[^0-9A-Za-z가-힣]+/, "").replace(/\s*[—-]\s*눌러서.*$/, "").trim(), 30); }
  function titleNear(node) {
    var e = node && (node.nodeType === 1 ? node : node.parentElement); if (!e) return "";
    if (e.closest(NO)) return "";   // 민감한 칸 · 입력 · 편집 칸 가까이 제목은 쓰지 않는다
    var lt = e.closest("[data-learntitle]"); if (lt) return cleanT(lt.dataset.learntitle);   // 앱이 정해 둔 제목
    var d = e.closest("details"), s = d && d.querySelector(":scope > summary"), sb = s && s.querySelector(".tb-st b");
    if (sb) return cleanT(plain(sb.textContent));   // 참고서 챕터: 번호 · 미리보기 빼고 챕터 이름만
    if (s) return cleanT(plain(s.textContent).replace(/^📘\s*이 칸이 하는 챕터\s*/, ""));
    for (var x = e; x && x.matches && !x.matches(PICK_IN); x = x.parentElement) { var hd = x.querySelector && x.querySelector(":scope > h1, :scope > h2, :scope > h3, :scope > h4"); if (hd && !hd.closest(NO)) return cleanT(hd.textContent); }
    return "";
  }
  function pickNow() {
    var sel = window.getSelection && window.getSelection(); if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
    var r = sel.getRangeAt(0), box = r.commonAncestorContainer; box = box.nodeType === 1 ? box : box.parentElement;
    var st = r.startContainer.nodeType === 1 ? r.startContainer : r.startContainer.parentElement;
    var en = r.endContainer.nodeType === 1 ? r.endContainer : r.endContainer.parentElement;
    if (!box || !box.closest(PICK_IN) || box.closest(NO) || (st && st.closest(NO)) || (en && en.closest(NO))) return null;   // 고르기 시작 · 끝이 안내 · 쓰는 칸 · 단추 · 메뉴 · 민감한 칸이면 줄 없음
    var tmp = document.createElement("div"); tmp.style.cssText = "position:fixed;left:-9999px;top:0;white-space:pre-wrap"; tmp.appendChild(r.cloneContents());
    if (tmp.querySelector(NO_CROSS)) return null;   // 중간에 민감한 칸 · 입력 · 편집 칸을 가로지른 선택은 거절
    tmp.querySelectorAll(PICK_SKIP).forEach(function (x) { x.remove(); });   // 단추 글자·안내 글은 빼고 본문만
    tmp.querySelectorAll("dt").forEach(function (dt) {   // 용어 풀이 줄 = 「용어 — 뜻」 한 줄 (일부만 고르면 dl 없이 줄만 복제된다)
      var dd = dt.nextElementSibling && dt.nextElementSibling.tagName === "DD" ? dt.nextElementSibling : null, up = dt.parentElement;
      var line = document.createTextNode(dt.textContent.trim() + (dd ? " — " + dd.textContent.trim() : "") + "\n");
      if (up && up !== tmp && up.tagName === "DIV" && up.children.length <= 2) up.replaceWith(line); else { dt.replaceWith(line); if (dd) dd.remove(); }
    });
    tmp.querySelectorAll("p, li, h1, h2, h3, h4, div, summary, tr").forEach(function (x) { x.appendChild(document.createTextNode("\n")); });
    document.body.appendChild(tmp); var txt = (tmp.innerText || tmp.textContent || "").trim(); tmp.remove();
    if (txt.length < 4) return null;
    var lt = st && st.closest("[data-learnsrc]");
    return { txt: txt, title: titleNear(r.startContainer), src: lt ? lt.dataset.learnsrc : "", range: r.cloneRange() };
  }
  function pickBar() {
    var b = document.querySelector(".ln-pickbar"); if (b) return b;
    b = document.createElement("div"); b.className = "ln-pickbar"; b.hidden = true; b.setAttribute("role", "region"); b.setAttribute("aria-label", "고른 글 학습 노트로");
    b.innerHTML = '<button type="button" class="btn primary" data-lnpick>📒 고른 글 학습 노트로 · <span data-lnpickn></span></button><button type="button" class="btn" data-lnpickv>🧠 단어장으로</button>' +
      EXT.map(function (x) { return '<button type="button" class="btn" data-lnext="' + h(x.key) + '"' + (x.title ? ' title="' + h(x.title) + '"' : "") + ">" + h(x.label) + "</button>"; }).join("") +
      '<button type="button" class="btn" data-lnpickx aria-label="고르기 풀기">✕</button>';
    b.addEventListener("mousedown", function (e) { e.preventDefault(); });   // 누를 때 고른 글이 풀리지 않게
    document.body.appendChild(b); return b;
  }
  function placeBar(b) {   // 마우스 화면은 고른 글 바로 위(아래 입력칸을 안 가리게) · 터치 화면은 아래(폰 복사 메뉴가 위에 뜸)
    b.style.top = ""; b.style.bottom = "";
    if (!window.matchMedia || !matchMedia("(pointer: fine)").matches) return;
    try { var r = getSelection().getRangeAt(0).getBoundingClientRect(), bh = b.offsetHeight || 62, y = r.top - bh - 8; if (y < 8) y = r.bottom + 8; y = Math.max(8, Math.min(innerHeight - bh - 8, y)); b.style.top = Math.round(y) + "px"; b.style.bottom = "auto"; } catch (e) {}
  }
  var pickT = 0;
  document.addEventListener("selectionchange", function () {
    clearTimeout(pickT); pickT = setTimeout(function () {
      if (open()) return;
      var p = pickNow(), b = pickBar();
      if (p) { PICK = p; b.querySelector("[data-lnpickn]").textContent = linesOf(p.txt).length + "줄"; b.hidden = false; placeBar(b); } else { b.hidden = true; }
    }, 150);
  });

  function sheet(o) {   // o: {t, flow:[…] 또는 글, ask, src, why, key, chid, onSent}
    var ai = appInfo(), flow = Array.isArray(o.flow) ? o.flow : linesOf(o.flow);
    if (o.t && flow.length > 1 && cleanT(flow[0]) === cleanT(o.t)) flow = flow.slice(1);   // 고른 글 첫 줄이 칸 제목이면 뺀다
    // 외울 흐름은 줄마다 체크 + 그 자리 고치기 (2026-12-11) — 처음엔 소제목 빼고 앞 8줄만 체크
    var ask = Array.isArray(o.ask) ? o.ask.join("\n") : o.ask;
    var full = String(o.full != null ? o.full : Array.isArray(o.flow) ? o.flow.join("\n") : o.flow || "").trim();   // 📝 설명 그대로 — 원문째
    SHEET = { o: o, t: o.t || "", rows: rowsInit(flow, Array.isArray(o.flow)), ask: ask || (o.t ? "「" + o.t + "」" + eul(o.t) + " 내 말로 설명해 봐" : ""), full: full, fullOn: !!full };
    var w = document.querySelector(".ln-sheet"); if (w) w.remove();
    w = document.createElement("div"); w.className = "ln-sheet"; w.setAttribute("role", "dialog"); w.setAttribute("aria-modal", "true"); w.setAttribute("aria-label", "학습 노트로 보내기");
    // 보낼 곳 탭 (2026-12-19 내 노트함): o.dests [{key,label}] · o.cur · o.onDest(key) — 같은 창 안에서 탭만 바꾼다.
    //   o.body(html) 를 주면 흐름 칸 대신 앱이 준 칸을 그리고, o.send(값, 창) 이 보내기를 맡는다(o.extra 는 흐름 칸 아래 더 넣을 칸).
    var tabs = o.dests ? '<div class="ln-dests" role="tablist" aria-label="보낼 곳">' + o.dests.map(function (d) { return '<button type="button" role="tab" class="ln-dest' + (d.key === o.cur ? " on" : "") + '" aria-selected="' + (d.key === o.cur) + '" data-lndest="' + h(d.key) + '">' + h(d.label) + "</button>"; }).join("") + "</div>" : "";
    if (o.body != null) {
      w = document.createElement("div"); w.className = "ln-sheet ln-csheet"; w.setAttribute("role", "dialog"); w.setAttribute("aria-modal", "true"); w.setAttribute("aria-label", o.label || "보내기");
      w.innerHTML = '<div class="ln-bd" data-lnshx></div><div class="ln-in">' + tabs + "<b>" + h(o.head || "") + "</b>" + o.body +
        '<div class="ln-acts"><button type="button" class="btn primary" data-lnshok>' + h(o.okLabel || "보내기") + '</button><button type="button" class="btn" data-lnshx>닫기</button></div></div>';
      document.body.appendChild(w); pickBar().hidden = true;
      setTimeout(function () { var t = w.querySelector("[data-lnfocus]") || w.querySelector(".ln-dest.on"); if (t) t.focus(); }, 30);
      return;
    }
    w.innerHTML = '<div class="ln-bd" data-lnshx></div><div class="ln-in">' + tabs + '<b>📒 학습 노트(러닝 노트 「체화」)로 — 고친 뒤 보내요</b>' +
      (o.src ? '<p class="ln-hint">가져온 곳: ' + h((ai.cname ? ai.cname + " · " : "") + o.src) + "</p>" : "") +
      '<label><span>제목</span><input class="ln-field" data-lnsh="t" value="' + h(SHEET.t) + '"></label>' +
      '<div class="ln-flow"><div class="ln-flow-h"><b>외울 흐름</b> <span data-lnshn></span></div>' +
      '<p class="ln-hint">보낼 줄만 체크하세요. 글은 눌러서 바로 고쳐요.</p><div class="ln-rows" data-lnrows></div>' +
      '<div class="ln-acts"><button type="button" class="btn" data-lnadd>＋ 줄 더하기</button><button type="button" class="btn" data-lnall></button></div></div>' +
      '<label><span>떠올리기 질문 · 한 줄에 하나 (2개까지)</span><textarea class="ln-field" data-lnsh="ask" rows="2">' + h(SHEET.ask) + "</textarea></label>" +
      '<div class="ln-full"><div class="ln-full-h"><label class="ln-chk"><input type="checkbox" data-lnfullon' + (SHEET.fullOn ? " checked" : "") + ' aria-label="설명 그대로 같이 넣기"></label>' +
      '<div><b>📝 설명 그대로</b> <span class="ln-hint" data-lnfulln></span><p class="ln-hint">체크하면 이 글이 원문째 학습 노트 「설명 그대로」 칸에 같이 들어가요. 외울 흐름과 따로예요.</p></div></div>' +
      '<textarea class="ln-field" data-lnsh="full" rows="6" aria-label="설명 그대로">' + h(SHEET.full) + "</textarea></div>" +
      (o.extra || "") + '<p class="ln-hint">같은 제목으로 다시 보내면 흐름만 바뀌어요. 외울지는 러닝 노트에서 정해요.</p>' +
      '<div class="ln-acts"><button type="button" class="btn primary" data-lnshok>보내기</button><button type="button" class="btn" data-lnshx>닫기</button></div></div>';
    document.body.appendChild(w); pickBar().hidden = true; rowsPaint();
    setTimeout(function () { var t = w.querySelector('[data-lnsh="t"]'); if (t) t.focus(); }, 30);
  }
  function headish(x) { x = String(x).trim(); return x.length <= 12 && !/[.!?다요]$/.test(x); }   // 「해설」 「★ 핵심」 「예시로 보기」 같은 소제목 줄
  function rowsInit(flow, given) { var n = 0; return flow.map(function (x) { var on = (given || !headish(x)) && n < MAX_FLOW; if (on) n++; return { t: x, on: on }; }); }   // 처음엔 앞 8줄만 체크 — 고른 글이면 소제목 줄은 빼고, 앱이 줄로 준 흐름(given)은 소제목 거르기 없이
  function rowsOn() { return SHEET.rows.filter(function (r) { return r.on; }).map(function (r) { return r.t.split("\n"); }).reduce(function (a, b) { return a.concat(b); }, []).map(function (x) { return x.trim(); }).filter(Boolean); }
  function rowsCount() {
    var w = document.querySelector(".ln-sheet"); if (!w || !SHEET) return;
    var n = rowsOn().length, c = w.querySelector("[data-lnshn]"), all = SHEET.rows.length && SHEET.rows.every(function (r) { return r.on; });
    c.textContent = "보낼 줄 " + n + " / " + MAX_FLOW + (n > MAX_FLOW ? " — 체크를 줄여 주세요" : ""); c.classList.toggle("ln-over", n > MAX_FLOW);
    w.querySelector("[data-lnall]").textContent = all ? "모두 풀기" : "모두 체크";
    w.querySelectorAll(".ln-row").forEach(function (el, i) { el.classList.toggle("ln-off", !SHEET.rows[i].on); });
    var fl = SHEET.full.trim().length, fn = w.querySelector("[data-lnfulln]"), fb = w.querySelector(".ln-full");
    if (fn) { fn.textContent = fl.toLocaleString() + " / " + MAX_FULL.toLocaleString() + "자" + (fl > MAX_FULL ? " — 넘는 글은 잘려요" : ""); fn.classList.toggle("ln-over", fl > MAX_FULL); }
    if (fb) fb.classList.toggle("ln-off", !SHEET.fullOn);
  }
  function grow(t) { t.style.height = "auto"; t.style.height = t.scrollHeight + 2 + "px"; }
  function rowsPaint(focusI) {
    var box = document.querySelector(".ln-sheet [data-lnrows]"); if (!box) return;
    box.innerHTML = SHEET.rows.map(function (r, i) {
      return '<div class="ln-row"><label class="ln-chk"><input type="checkbox" data-lnon="' + i + '"' + (r.on ? " checked" : "") + ' aria-label="' + (i + 1) + '번째 줄 보내기"></label>' +
        '<textarea class="ln-field ln-rt" data-lnrt="' + i + '" rows="1" aria-label="' + (i + 1) + '번째 줄">' + h(r.t) + "</textarea></div>";
    }).join("");
    box.querySelectorAll("textarea").forEach(grow); rowsCount();
    if (focusI != null) { var t = box.querySelector('[data-lnrt="' + focusI + '"]'); if (t) t.focus(); }
  }
  function sheetClose() { var w = document.querySelector(".ln-sheet"); if (w) w.remove(); SHEET = null; }
  function sheetSend() {
    var S = SHEET; if (!S) return;
    if (S.o.body != null) { var cw = document.querySelector(".ln-sheet"); if (S.o.send(null, cw) !== false) sheetClose(); return; }   // 앱이 준 칸 — 앱이 보낸다 (false = 창 그대로)
    var flow = rowsOn(), ask = S.ask.split("\n").map(function (x) { return x.trim(); }).filter(Boolean), ai = appInfo();
    if (!S.t.trim() || !flow.length) { toast("제목과 외울 흐름 한 줄은 있어야 해요."); return; }
    if (flow.length > MAX_FLOW) { toast("외울 흐름은 " + MAX_FLOW + "줄까지예요. 지금 " + flow.length + "줄 체크 — 체크를 줄여 주세요."); return; }
    if (!db) { toast("기록 저장소에 연결된 뒤 보낼 수 있어요. 새로고침해 주세요."); return; }
    var full = S.fullOn ? S.full.trim() : "";
    if (S.o.send) { if (S.o.send({ t: S.t.trim(), flow: flow, ask: ask, full: full }, document.querySelector(".ln-sheet")) !== false) sheetClose(); return; }
    learnIn({ chid: S.o.chid || (location.hash || "") + "|pick|" + hid(flow.join("\n")), t: S.t, flow: flow, ask: ask, why: S.o.why, src: S.o.src, link: S.o.link, full: full,
      key: S.o.key || ai.cid + "|pick|" + S.t.trim() }).then(function (ed) {
      sheetClose(); toast("러닝 노트 「체화」 탭에 보냈어요 — 흐름 " + flow.length + "줄" + (full ? " · 설명 그대로 " + Math.min(full.length, MAX_FULL).toLocaleString() + "자" : "") + " (맥이 볼트에 넣으면 보여요)");
      if (S.o.onSent) S.o.onSent(ed);
    }, function () { toast("못 보냈어요 — 인터넷 연결을 보고 다시 눌러 주세요."); });
  }
  /* ── 🧠 단어장으로 — 고른 글에서 용어 · 뜻 카드 만들기 ── */
  var VS = null, SEPS = [" — ", " – ", " = ", " → ", ": ", " : ", " - ", " · "];
  // 선택한 본문은 굵은 글씨가 사라진다. 조사와 풀이 말끝이 함께 있을 때만 자동 체크한다.
  function definitionOf(all) {
    var m = all.match(/^(.{1,32}?)(이란|란|은|는) (.+)$/);
    if (!m || !/(?:예요|에요|입니다|이다|이죠|(?:말|뜻|의미)(?:해요|합니다))[.!。]?$/u.test(m[3])) return null;
    var t = m[1].trim().replace(/^[「“‘"'](.+)[」”’"']$/, "$1");
    if (!t || /[?!。:：=→—–]| [·-] /.test(t)) return null;
    if (/^(?:저|제|나|내|우리|오늘|지금|이것|그것|이거|그거|여기|다음|먼저|이번)(?: |$)/.test(t)) return null;
    if (/^(은|는)$/.test(m[2]) && /(?:^| )(?:하|되|있|없|많|같|좋|보|주|쓰|않)$/.test(t)) return null;
    return { t: t, d: m[3] };
  }
  function cardOf(line) {
    var raw = String(line || "").replace(/^\s*(?:[-*+•]|\d+[.)])\s+/, "").trim(), all = plain(raw);
    if (all.length < 2) return null;
    var b = raw.match(/\*\*([^*]{1,40})\*\*/);
    if (b && plain(b[1]) !== all) { var bt = plain(b[1]), rest = all.indexOf(bt) === 0 ? all.slice(bt.length).replace(/^\s*(?:—|–|=|→|:|-|·|은|는|이란|란)\s*/, "") : all; return { t: bt, d: rest || all }; }
    var def = definitionOf(all);
    if (def) return def;
    for (var k = 0; k < SEPS.length; k++) {
      var i = all.indexOf(SEPS[k]);
      if (i > 0 && i <= 32 && all.length - i - SEPS[k].length > 1) return { t: all.slice(0, i).trim(), d: all.slice(i + SEPS[k].length).trim() };
    }
    var sep = all.match(/^(.{1,32}?)(?:[：:](?!\/|\d)|[—→])\s*(.{2,})$/);
    if (sep) return { t: sep[1].trim(), d: sep[2].trim() };
    return all.length <= 24 ? { t: all, d: "" } : { t: "", d: all };
  }
  // 같은 줄에 풀이가 여러 개면 새 풀이부터 분리하고, 이어지는 보충 문장은 뜻에 남긴다.
  function vocabCards(txt) {
    var cards = [];
    cleanLines(txt).forEach(function (line) {
      var last;
      line.replace(/^\d+[.)]\s+/, "").split(/(?<=[.!?。])(?<!\d\.)\s+/).forEach(function (sentence) {
        var c = cardOf(sentence);
        if (last && last.t && last.d && !(c && c.t && c.d) && !/(?:세요|시오|해요|합시다|예요|에요|입니다|이다)[.!]?$/u.test(sentence)) last.d += " " + plain(sentence);
        else if (c) { cards.push(c); last = c; }
      });
    });
    return cards;
  }
  function vsheet(o) {   // o: {t, terms:[{t,d}] 또는 txt, src, chid, cid, cname, f, link}
    var rows = [], seen = Object.create(null);
    function add(t, d, on, kind) {
      t = plain(t); d = plain(d);
      var k = t.toLowerCase().replace(/\s+/g, "");
      if (!t && !d) return;
      if (k && seen[k]) {
        if (!seen[k].d && d) { seen[k].d = d; seen[k].on = on; }
        return;
      }
      var row = { t: t, d: d, on: on, k:kind || "용어" };
      if (k) seen[k] = row;
      rows.push(row);
    }
    (o.terms || []).forEach(function (x) { if (x) add(x.t, x.d, true, x.k); });
    if (!rows.length && o.txt) vocabCards(o.txt).forEach(function (c) { if (!/^(용어|단어|말|이름|뜻)$/.test(c.t)) add(c.t, c.d, !!(c.t && c.d)); });
    var n = 0; rows.forEach(function (r) { if (r.on && ++n > (o.limit || MAX_WORDS)) r.on = false; });
    VS = { o: o, limit:o.limit || MAX_WORDS, title: o.t || "고른 용어", rows: rows.length ? rows : [{ t: "", d: "", on: false }] };
    var w = document.querySelector(".ln-vsheet"); if (w) w.remove();
    w = document.createElement("div"); w.className = "ln-sheet ln-vsheet"; w.setAttribute("role", "dialog"); w.setAttribute("aria-modal", "true"); w.setAttribute("aria-label", "단어장으로 보내기");
    w.innerHTML = '<div class="ln-bd" data-lnvx></div><div class="ln-in"><b>🧠 체화 단어장으로 — 넣을 용어만 체크</b>' +
      (o.src ? '<p class="ln-hint">가져온 곳: ' + h((appInfo().cname ? appInfo().cname + " · " : "") + o.src) + "</p>" : "") +
      '<label><span>묶음 이름</span><input class="ln-field" data-lnvtitle value="' + h(VS.title) + '"></label>' +
      '<div class="ln-flow"><div class="ln-flow-h"><b>용어 · 뜻</b> <span data-lnvn></span></div>' +
      '<p class="ln-hint">모르는 말은 「AI 설명·뜻 다듬기」에서 예시를 보거나 질문해 보세요. 뜻을 직접 수정한 뒤 체크한 카드만 저장해요.</p><div class="ln-rows" data-lnvrows></div>' +
      '<div class="ln-acts"><button type="button" class="btn" data-lnvadd>＋ 용어 더하기</button><button type="button" class="btn" data-lnvall></button></div></div>' +
      '<p class="ln-hint">체화 단어장 「강의」 탭 「📥 ' + h(o.cname || appInfo().cname || "받은 카드") + '」에 들어가요. 외웠는지는 단어장에서 표시해요.</p>' +
      '<div class="ln-acts"><button type="button" class="btn primary" data-lnvok>단어장에 넣기</button><button type="button" class="btn" data-lnvx>닫기</button></div></div>';
    document.body.appendChild(w); pickBar().hidden = true; vPaint();
    setTimeout(function () { var t = w.querySelector(".ln-in"); if (t) { t.tabIndex = -1; t.focus({preventScroll:true}); } }, 30);
  }
  function vOn() { return VS.rows.filter(function (r) { return r.on && r.t.trim(); }); }
  function vCount() {
    var w = document.querySelector(".ln-vsheet"); if (!w || !VS) return;
    var n = vOn().length, c = w.querySelector("[data-lnvn]"), all = VS.rows.every(function (r) { return r.on; });
    c.textContent = "넣을 용어 " + n + " / " + VS.limit + (n > VS.limit ? " — 체크를 줄여 주세요" : ""); c.classList.toggle("ln-over", n > VS.limit);
    w.querySelector("[data-lnvall]").textContent = all ? "모두 풀기" : "모두 체크";
    w.querySelectorAll(".ln-vrow").forEach(function (el, i) { el.classList.toggle("ln-off", !VS.rows[i].on); });
  }
  function vPaint(focusI) {
    var box = document.querySelector(".ln-vsheet [data-lnvrows]"); if (!box) return;
    box.innerHTML = VS.rows.map(function (r, i) {
      return '<div class="ln-row ln-vrow"><label class="ln-chk"><input type="checkbox" data-lnvon="' + i + '"' + (r.on ? " checked" : "") + ' aria-label="' + (i + 1) + '번째 용어 넣기"></label>' +
        '<div class="ln-vf"><input class="ln-field" data-lnvtt="' + i + '" value="' + h(r.t) + '" placeholder="용어" aria-label="' + (i + 1) + '번째 용어">' +
        '<textarea class="ln-field ln-rt" data-lnvd="' + i + '" rows="1" placeholder="뜻" aria-label="' + (i + 1) + '번째 뜻">' + h(r.d) + '</textarea><button type="button" class="btn word-ask" data-word-help="' + i + '">AI 설명·뜻 다듬기</button></div></div>';
    }).join("");
    box.querySelectorAll("textarea").forEach(grow); vCount();
    if (focusI != null) { var t = box.querySelector('[data-lnvtt="' + focusI + '"]'); if (t) t.focus(); }
  }
  function vClose() { var w = document.querySelector(".ln-vsheet"); if (w) w.remove(); VS = null; }
  function vSend() {
    var S = VS; if (!S || S.saving) return;
    var on = vOn(), ai = appInfo();
    if (S.rows.some(r => r.on && !r.t.trim())) { toast("이름이 빈 용어를 적거나 체크를 풀어 주세요."); return; }
    if (!on.length) { toast("넣을 용어를 하나 이상 체크해 주세요."); return; }
    if (on.some(function (r) { return !r.d.trim(); })) { toast("뜻이 빈 용어가 있어요 — 뜻을 쓰거나 체크를 풀어 주세요."); return; }
    if (on.length > S.limit) { toast("한 번에 " + S.limit + "개까지예요. 지금 " + on.length + "개 체크 — 체크를 줄여 주세요."); return; }
    if (!db) { toast("기록 저장소에 연결된 뒤 넣을 수 있어요. 새로고침해 주세요."); return; }
    var items = on.map(function (r) { return { t: r.t.trim(), d: r.d.trim(), k: r.k || "용어" }; });
    if (S.o.saveCards) {
      S.saving = true;
      const sheet = document.querySelector(".ln-vsheet");
      sheet.inert = true;
      S.o.saveCards(items, S.title.trim()).then(ok => { if (ok && VS === S) vClose(); })
        .catch(() => toast("저장하지 못했어요. 다시 시도해 주세요."))
        .finally(() => { S.saving = false; sheet.inert = false; });
      return;
    }
    var from = S.o.from || ai.cid || "app", cid = String(S.o.cid || from), cname = S.o.cname || ai.cname || "받은 카드";
    var chid = (S.o.chid ? S.o.chid + "|" : "pick|") + hid(items.map(function (x) { return x.t; }).join("|"));   // 고른 묶음마다 한 장 — 같은 묶음을 다시 넣으면 덮는다
    var body = { from: from, cid: cid, cname: cname, chid: chid, chtitle: S.title.trim() || "고른 용어", f: S.o.f || "", items: items, status: "요청", at: new Date().toISOString(), link: S.o.link || here() };
    S.saving = true;
    const view = document.querySelector(".ln-vsheet");
    view.inert = true;
    db.doc("vo.in/" + from + "-" + hid(cid + "|" + chid)).set(body).then(function () {
      if (VS === S) vClose(); toast("체화 단어장 「강의」 탭 「📥 " + cname + "」에 " + items.length + "장 넣었어요");
      if (S.o.onSent) S.o.onSent(body);
    }, function () { S.saving = false; view.inert = false; toast("못 넣었어요 — 인터넷 연결을 보고 다시 눌러 주세요."); });
  }
  /* 📖 용어 풀이 칸 — 앱 교과서 칸마다 붙인다. o: {t(묶음 이름), terms:[{t,d}], src, chid, cid, cname, f, empty(용어가 없을 때 HTML)} */
  function gloss(o) {
    var L = (o.terms || []).filter(function (x) { return x && x.t; });
    return '<section class="ln-gloss"' + (o.t ? ' data-learntitle="' + h(o.t) + '"' : "") + '><div class="ln-gloss-h"><b>📖 용어 풀이</b>' + (L.length ? ' <span class="ln-hint">' + L.length + "개 · 골라서 단어장으로</span>" : "") + "</div>" +
      (L.length ? '<dl class="ln-gl">' + L.map(function (x) { return "<div><dt>" + h(plain(x.t)) + "</dt><dd>" + h(plain(x.d)) + "</dd></div>"; }).join("") + "</dl>" +
        vbtn({ t: o.t, terms: L, src: o.src, chid: o.chid, cid: o.cid, cname: o.cname, f: o.f }, "🧠 골라서 단어장으로 · " + L.length + "개")
        : (o.empty || '<p class="ln-hint">이 칸에 나오는 용어가 아직 없어요.</p>')) + "</section>";
  }
  function vbtn(o, label) { return '<button type="button" class="btn ln-btn ln-vbtn" data-vocab="' + h(JSON.stringify(o)) + '">' + h(label || "🧠 단어장으로") + "</button>"; }
  /* 앱 카드에 붙이는 「📒 학습 노트로」 단추 — o 는 sheet() 와 같은 값 (JSON 으로 단추에 싣는다) */
  function btn(o, label) { return '<button type="button" class="btn ln-btn" data-learn="' + h(JSON.stringify(o)) + '">' + h(label || "📒 학습 노트로") + "</button>"; }

  document.addEventListener("click", function (e) {
    if (!e.target.closest) return;
    var lb = e.target.closest("[data-learn]");
    if (lb) { e.preventDefault(); e.stopPropagation(); var o = {}; try { o = JSON.parse(lb.dataset.learn) || {}; } catch (x) {} if (!o.t && !(o.flow && o.flow.length)) { toast("보낼 글이 없어요."); return; } sheet(o); return; }
    if (e.target.closest("[data-lnpick],[data-lnpickv]") && PICK && API.route) { var pr = PICK; try { window.getSelection().removeAllRanges(); } catch (x) {} pickBar().hidden = true; API.route(e.target.closest("[data-lnpickv]") ? "vocab" : "learn", pr); return; }   // 앱이 보내는 길을 맡음 (LN.route · 내 노트함 2026-12-19)
    if (e.target.closest("[data-lnpick]") && PICK) { var p = PICK; try { window.getSelection().removeAllRanges(); } catch (x) {} sheet({ t: p.title || shortT(linesOf(p.txt)[0] || ""), flow: p.txt, src: p.src || p.title || "고른 글" }); return; }
    var xb = e.target.closest("[data-lnext]");
    if (xb && PICK) { var px = PICK, ext = EXT.filter(function (x) { return x.key === xb.dataset.lnext; })[0]; e.preventDefault(); e.stopPropagation(); pickBar().hidden = true; if (ext) ext.run(px); return; }
    var vb = e.target.closest("[data-vocab]");
    if (vb) { e.preventDefault(); e.stopPropagation(); var vo = {}; try { vo = JSON.parse(vb.dataset.vocab) || {}; } catch (x) {} vsheet(vo); return; }
    if (e.target.closest("[data-lnpickv]") && PICK) { var pv = PICK; try { window.getSelection().removeAllRanges(); } catch (x) {} vsheet({ t: pv.title ? (/용어$/.test(pv.title) ? pv.title : pv.title + " 용어") : "고른 용어", txt: pv.txt, src: pv.src || pv.title || "고른 글" }); return; }
    const help = e.target.closest("[data-word-help]");
    if (help && VS) {
      const sheet = VS, i = Number(help.dataset.wordHelp), row = sheet.rows[i];
      if (!row.t.trim()) { toast("먼저 용어를 적어 주세요."); help.closest(".ln-vrow").querySelector("[data-lnvtt]").focus(); return; }
      if (typeof WordHelp === "undefined" || !WordHelp.open) { toast("이 앱에서는 AI 설명을 아직 못 불러요 — 뜻을 직접 적어 주세요."); return; }   // word-help.js 를 안 끼운 앱
      WordHelp.open({term:row.t.trim(), meaning:row.d, source:[appInfo().cname,sheet.title,sheet.o.src].filter(Boolean).join(" · "),
        apply(text) {
          if (sheet !== VS || sheet.rows[i] !== row) throw Error("changed");
          const field = document.querySelector('.ln-vsheet [data-lnvd="' + i + '"]');
          field.value = text; field.dispatchEvent(new Event("input",{bubbles:true}));
          requestAnimationFrame(() => { grow(field); field.scrollIntoView({block:"nearest"}); });
        }});
      return;
    }
    if (e.target.closest("[data-lnvok]")) return vSend();
    if (e.target.closest("[data-lnvx]")) return vClose();
    if (e.target.closest("[data-lnvadd]") && VS) { VS.rows.push({ t: "", d: "", on: false }); return vPaint(VS.rows.length - 1); }
    if (e.target.closest("[data-lnvall]") && VS) { var va = VS.rows.every(function (r) { return r.on; }); VS.rows.forEach(function (r) { r.on = !va; }); return vPaint(); }
    if (e.target.closest("[data-lnpickx]")) { try { window.getSelection().removeAllRanges(); } catch (x) {} pickBar().hidden = true; return; }
    if (e.target.closest("[data-lnshok]")) return sheetSend();
    var dt = SHEET && e.target.closest("[data-lndest]"); if (dt) { if (SHEET.o.onDest && dt.dataset.lndest !== SHEET.o.cur) SHEET.o.onDest(dt.dataset.lndest); return; }
    if (e.target.closest("[data-lnadd]") && SHEET) { SHEET.rows.push({ t: "", on: false }); /* 빈 줄은 안 감 — 글을 쓰면(8줄 안일 때) 저절로 체크 */ return rowsPaint(SHEET.rows.length - 1); }
    if (e.target.closest("[data-lnall]") && SHEET) { var all = SHEET.rows.every(function (r) { return r.on; }); SHEET.rows.forEach(function (r) { r.on = !all; }); return rowsPaint(); }
    if (e.target.closest("[data-lnshx]")) return sheetClose();
  }, true);
  document.addEventListener("input", function (e) {
    if (VS && e.target.closest) {
      if (e.target.closest("[data-lnvtitle]")) { VS.title = e.target.value; return; }
      var vt = e.target.closest("[data-lnvtt],[data-lnvd]");
      if (vt) { var vr = VS.rows[+(vt.dataset.lnvtt || vt.dataset.lnvd)]; if (vt.dataset.lnvtt != null) vr.t = vt.value; else { vr.d = vt.value; grow(vt); }
        if (!vr.on && vr.t.trim() && vr.d.trim() && vOn().length < VS.limit) { vr.on = true; var vcb = vt.closest(".ln-vrow").querySelector("input[type=checkbox]"); if (vcb) vcb.checked = true; }   /* 용어 · 뜻을 다 쓰면 저절로 체크 */
        return vCount(); }
    }
    if (!SHEET || !e.target.closest) return;
    var f = e.target.closest("[data-lnsh]"); if (f) { SHEET[f.dataset.lnsh] = f.value; if (f.dataset.lnsh === "full") rowsCount(); return; }
    var rt = e.target.closest("[data-lnrt]"); if (rt) { var r = SHEET.rows[+rt.dataset.lnrt]; r.t = rt.value; if (rt.value.trim() && !r.on && rowsOn().length < MAX_FLOW && rt.value.trim().length <= 2) { r.on = true; var cb = rt.parentNode.querySelector("input"); if (cb) cb.checked = true; } grow(rt); rowsCount(); }
  });
  document.addEventListener("change", function (e) {
    if (!e.target.closest) return;
    var vc = VS && e.target.closest("[data-lnvon]"); if (vc) { VS.rows[+vc.dataset.lnvon].on = vc.checked; return vCount(); }
    if (SHEET && e.target.closest("[data-lnfullon]")) { SHEET.fullOn = e.target.checked; return rowsCount(); }
    var cb = SHEET && e.target.closest("[data-lnon]"); if (!cb) return; SHEET.rows[+cb.dataset.lnon].on = cb.checked; rowsCount();
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && VS && !VS.saving) return vClose(); if (e.key === "Escape" && SHEET) sheetClose(); });
  window.addEventListener("resize", function () { if (SHEET || VS) document.querySelectorAll(".ln-sheet .ln-rt").forEach(grow); });   // 폰을 돌려도 줄 칸 높이 맞춤
  function toast(m) { if (window.BRAINY_TOAST) window.BRAINY_TOAST(m); else { var t = document.createElement("div"); t.className = "ln-toast"; t.setAttribute("role", "status"); t.textContent = m; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 3500); } }
  function open() { return !!(SHEET || VS) || BUSY.some(function (f) { try { return !!f(); } catch (x) { return false; } }); }   // 창이 열려 있으면 앱이 본문을 다시 그리지 않게 (한글 조합 보호)

  var API = { learnIn: learnIn, sheet: sheet, btn: btn, open: open, HINT: HINT, MAX_FLOW: MAX_FLOW, LEARN: LEARN, vsheet: vsheet, vbtn: vbtn, gloss: gloss, cardOf: cardOf, VOCAB: VOCAB, addPick: addPick, addBusy: addBusy, PICK_IN: PICK_IN, PICK_SKIP: PICK_SKIP, plain: plain, toast: toast, route: null };   // route(kind "learn"|"vocab", pick) — 앱이 주면 고른 글 📒 · 🧠 단추가 그 앱의 보내기 창을 연다
  return API;
})();
