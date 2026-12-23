/* 다음 말 미리 보기 — 모든 앱 대화 입력칸 공통 (2026-12-24).
   · 입력칸이 비어 있으면 직전 대화 · 지금 화면에 맞는 다음 말 한 줄을 칸 안에 흐리게(안내 글 자리) 바로 보인다. AI 를 따로 부르지 않는다 — 이미 받은 답과 화면 글로만 고른다.
   · Tab · → (컴퓨터) 또는 칸 오른쪽 「채우기」(폰)를 누르면 그 글이 칸에 들어가고 커서가 끝에 간다 — 고쳐 쓸 수 있고(되돌리기 ⌘Z 로 뺄 수 있음), 보내기는 직접(↑ · Enter). 저절로 보내지 않는다.
   · 지키는 것: 쓰던 글(초안)이 있으면 안 보이고 덮지 않음 · 한글 조합 중엔 키를 가로채지 않음 · /명령은 제안하지 않음 ·
     승인 · 되돌리기 어려운 문을 여는 말(적용 · 승인 · 진행해 · 발송 · 삭제 · 결제 …)은 제안하지 않고 승인 카드가 기다리면 비움 (앱 규칙 「만들 때」 36) ·
     확인 문제(보고 블록 quiz 포함)엔 예상 답안 · 다음 무엇도 미리 채우지 않음 · 화면 · 대화가 바뀌었으면 옛 제안을 넣지 않고 새로 고른다 ·
     칸 높이를 잴 때도 입력칸 글(value)은 건드리지 않는다(보이지 않는 복제 칸으로 잰다 — 되돌리기 기록 · 한글 조합을 깨지 않게).
   쓰는 곳: 옆 대화창(brainy-chat.js) · 같이 하기 칸(work-talk.js — 강의 실습 · 광고 실습 · 프로젝트 작업실 …) · Brainy 홈 대화(brainy-home.html).
   build.py 머리말이 모든 앱에 먼저 싣는다(window.BRAINY_GHOST). 고르는 규칙(suggest)은 순수 함수라 node 시험(tests/gs/run.mjs 0)이 그대로 읽는다.
   쓰는 법: BRAINY_GHOST.attach(textarea, { get: () => ({ key: 화면·대화 표시, text: BRAINY_GHOST.suggest({...}) }) }) → 앱이 다시 그린 뒤 .refresh() */
(function (root) {
  "use strict";
  if (root.BRAINY_GHOST) return;
  var MAX = 48;   // 한 줄 — 폰 입력칸에서 안 잘릴 길이
  /* 미리 채우지 않는 말 — 앱 대화의 「적용」 · 「바로 고쳐 올리기」 문을 여는 말, 되돌리기 어려운 일, 비밀값 */
  var GATE = /적용|승인|진행\s*해|진행하|그렇게\s*해|ㄱㄱ|고고|올려|배포|푸시|머지|결제|구매|충전|발송|게시|보내|전송|삭제|지워|지우|없애|버려|로그인|비밀\s*번호|비번|API\s*키|토큰|예산|입찰/i;
  var QUIZ = /확인\s*문제|복습\s*문제|퀴즈|정답|맞는\s*(것|답|걸)|맞혀|떠올려/;
  var APPROVE = /```approve/;
  function plain(s) {   // 답 글에서 블록(```report · choices · approve …)과 꾸밈 기호를 뺀 보이는 말
    return String(s == null ? "" : s).replace(/```[\s\S]*?(```|$)/g, " ").replace(/[*#>`_]+/g, "").replace(/[ \t]+/g, " ").trim();
  }
  function safe(s) {
    s = String(s == null ? "" : s).replace(/\s+/g, " ").trim();
    if (!s || s.length > MAX || s.charAt(0) === "/" || /○○|[`<>{}]/.test(s) || GATE.test(s)) return "";
    return s;
  }
  function firstSafe(list) { list = list || []; for (var i = 0; i < list.length; i++) { var x = safe(list[i]); if (x) return x; } return ""; }
  function clip(s, n) { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1).trim() + "…" : s; }
  function lastLine(s) { var L = String(s || "").split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean); return L.length ? L[L.length - 1] : ""; }
  /* 다음 말 한 줄 — o: { turns [{role, content, err, pending}], busy 답하는 중, wait 승인 카드 등 동욱을 기다림, quiz 마지막 답이 확인 문제(보고 블록 quiz 등 — 앱이 판정),
     choices 예상 답안, next 보고 블록의 다음, screen 빈 대화일 때 화면 말, first 화면 말이 없거나 다 걸러졌을 때 이 대화에 맞는 첫 질문(여럿이면 앞에서부터) } */
  function suggest(o) {
    o = o || {};
    if (o.busy || o.wait) return "";
    var L = (o.turns || []).filter(function (t) { return t && (t.role === "user" || t.role === "assistant"); });
    var last = L[L.length - 1];
    if (!last) return firstSafe(o.screen) || firstSafe([].concat(o.first || []));
    if (last.role !== "assistant" || last.pending) return "";   // 내 말에 아직 답이 없음
    var raw = String(last.content || "");
    if (!raw.trim()) return "";
    if (APPROVE.test(raw)) return "";   // 승인은 카드 단추로만
    if (last.err) return "어디서 멈췄는지 알려 줘";
    if (o.quiz) return "";   // 확인 문제(본문에 그 말이 없어도) — 보기 · 다음 무엇도 미리 채우지 않는다
    var say = plain(raw);
    if (QUIZ.test(say)) return "";   // 확인 문제 — 동욱이 스스로 답한다
    var c = firstSafe(o.choices); if (c) return c;
    if (o.next) { var n = safe("「" + clip(plain(o.next), 24) + "」 어떻게 하면 돼?"); if (n) return n; }
    if (/[?？]$/.test(lastLine(say))) return "";   // 나에게 묻는 답 — 내 말로 답하게 비워 둔다
    if (say.length > 600) return "핵심만 세 줄로 정리해 줘";
    return "다음엔 뭘 하면 돼?";
  }

  var CSS = "textarea.bg-on{padding-right:66px!important}" +
    ".bg-take{position:absolute;z-index:2;display:none;align-items:center;justify-content:center;height:28px;min-width:44px;padding:0 10px;margin:0;border-radius:999px;border:1px solid var(--g-line,rgba(0,0,0,.15));background:var(--g-card,#fff);color:var(--g-mut,#6b7280);font:600 12px/1 var(--g-font,system-ui,sans-serif);cursor:pointer;white-space:nowrap;box-sizing:border-box}" +
    ".bg-take.on{display:inline-flex}.bg-take:hover{color:var(--g-fg,#16181d);border-color:var(--g-acc,#2f6f5e)}" +
    "@media (pointer:coarse){.bg-take{height:44px;min-width:58px;padding:0 8px;font-size:13px}textarea.bg-on{padding-right:72px!important}}";
  function injectCss() {
    if (!root.document || document.getElementById("bg-css")) return;
    var st = document.createElement("style"); st.id = "bg-css"; st.textContent = CSS; (document.head || document.documentElement).appendChild(st);
  }
  function fine() { return !!(root.matchMedia && root.matchMedia("(pointer: fine)").matches); }

  function attach(ta, opt) {
    if (!ta) return null;
    if (ta.__bg) return ta.__bg;
    injectCss();
    var host = ta.parentNode;
    if (host && getComputedStyle(host).position === "static") host.style.position = "relative";
    var btn = document.createElement("button");
    btn.type = "button"; btn.className = "bg-take"; btn.tabIndex = -1;   // 키보드는 칸 안 Tab · → 로 — 탭 순서에 칸을 하나 더 넣지 않는다
    btn.title = "다음 말을 칸에 채워요 (Tab · →) — 보내기는 직접";
    if (host) host.insertBefore(btn, ta.nextSibling);
    var cur = null, basePh = ta.placeholder, ourPh = null, composing = false, h0 = null;
    function compute() {
      var g = null; try { g = opt.get(); } catch (e) { g = null; }
      var t = g && safe(g.text);
      return t ? { key: String(g.key == null ? "" : g.key), text: t } : null;
    }
    function place() {
      if (!cur) return;
      var h = btn.offsetHeight || 28;
      btn.style.left = Math.max(0, ta.offsetLeft + ta.offsetWidth - btn.offsetWidth - 6) + "px";
      btn.style.top = (ta.offsetTop + Math.max(0, (ta.offsetHeight - h) / 2)) + "px";
    }
    /* 좁은 폰에서 제안이 한 줄에 안 들어가면 빈 칸을 그 글만큼(3줄까지) 늘려 다 보이게 하고, 제안이 사라지면 앱이 정한 높이로 되돌린다.
       글이 있을 때는 건드리지 않는다 — 그때 높이는 앱의 자동 늘이기 몫.
       잴 때 입력칸 글(value)은 한순간도 바꾸지 않는다 — 같은 자리에 보이지 않는 복제 칸을 두고 거기에 제안 글을 넣어 잰다(되돌리기 기록 · 한글 조합 · input 듣개 보호) */
    var probe = null;
    function measure(text) {
      if (!probe) {
        probe = ta.cloneNode(false);
        ["id", "name", "placeholder", "autofocus", "required", "form", "aria-label", "aria-labelledby", "aria-describedby"].forEach(function (a) { probe.removeAttribute(a); });
        probe.setAttribute("aria-hidden", "true"); probe.tabIndex = -1; probe.readOnly = true; probe.__bgProbe = true;
      }
      probe.className = ta.className;
      probe.style.cssText = ta.style.cssText;
      probe.style.position = "absolute"; probe.style.visibility = "hidden"; probe.style.pointerEvents = "none";
      probe.style.left = "-10000px"; probe.style.top = "0"; probe.style.boxSizing = "border-box";   // 바깥 폭(offsetWidth)을 그대로 — 안쪽 글 폭이 입력칸과 같다
      probe.style.width = ta.offsetWidth + "px"; probe.style.minHeight = "0"; probe.style.maxHeight = "none"; probe.style.height = "auto"; probe.style.overflow = "hidden";
      probe.value = text;
      if (probe.parentNode !== host) host.insertBefore(probe, btn.nextSibling);
      var need = probe.scrollHeight + (ta.offsetHeight - ta.clientHeight);
      probe.value = ""; if (probe.parentNode) probe.parentNode.removeChild(probe);
      return need;
    }
    function fit(on) {
      if (ta.value) { h0 = null; return; }
      if (!on) { if (h0 !== null) { ta.style.height = h0; h0 = null; } return; }
      if (h0 === null) h0 = ta.style.height;
      ta.style.height = h0;
      if (!host) return;
      var base = ta.offsetHeight, need = measure(cur.text);
      if (need > base + 2) ta.style.height = Math.min(need, base * 3) + "px";
    }
    function refresh() {
      if (ta.placeholder !== ourPh) basePh = ta.placeholder;   // 앱이 안내 글을 바꿨으면(답하는 중 등) 그것이 새 바탕
      var g = !ta.value && !composing && !ta.disabled && !ta.readOnly && ta.isConnected !== false ? compute() : null;
      cur = g;
      ourPh = g ? g.text : basePh;
      if (ta.placeholder !== ourPh) ta.placeholder = ourPh;
      ta.classList.toggle("bg-on", !!g);
      btn.classList.toggle("on", !!g);
      if (g) {
        btn.textContent = fine() ? "Tab ⇥" : "채우기";
        btn.setAttribute("aria-label", "다음 말 채우기 — " + g.text);
      }
      fit(!!g);
      place();
      return g ? g.text : "";
    }
    /* 채우기 — 비어 있을 때만 · 지금 고른 것과 같을 때만(그사이 화면 · 대화가 바뀌었으면 넣지 않고 새로 고른다). 보내지 않는다 */
    function take() {
      if (ta.value || composing || ta.disabled || ta.readOnly) return false;
      var g = compute();
      if (!g || !cur || g.key !== cur.key || g.text !== cur.text) { refresh(); return false; }
      /* 되돌리기(⌘Z)로 뺄 수 있게 입력처럼 넣는다(insertText 가 input 도 낸다). 안 되는 브라우저면 값으로 넣고 input 을 알린다 */
      var done = false;
      try { ta.focus(); done = !!(document.execCommand && document.execCommand("insertText", false, g.text)) && ta.value === g.text; } catch (e) { done = false; }
      if (!done) { ta.value = g.text; ta.dispatchEvent(new Event("input", { bubbles: true })); }
      try { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); } catch (e) {}
      refresh();
      return true;
    }
    btn.addEventListener("mousedown", function (e) { e.preventDefault(); });   // 칸의 초점을 뺏지 않게
    btn.addEventListener("click", function (e) { e.preventDefault(); take(); });
    ta.addEventListener("keydown", function (e) {
      if (e.isComposing || e.keyCode === 229 || composing) return;   // 한글 조합 중 — 가로채지 않는다
      if ((e.key === "Tab" || e.key === "ArrowRight") && !e.shiftKey && !e.altKey && !e.ctrlKey && !e.metaKey && !ta.value && cur) { if (take()) e.preventDefault(); }
    });
    ta.addEventListener("input", refresh);
    ta.addEventListener("focus", refresh);
    ta.addEventListener("compositionstart", function () { composing = true; refresh(); });
    ta.addEventListener("compositionend", function () { composing = false; setTimeout(refresh, 0); });
    root.addEventListener("hashchange", refresh);
    root.addEventListener("popstate", refresh);
    root.addEventListener("resize", function () { if (cur || h0 !== null) refresh(); });   // 폭이 바뀌면 다시 재서 늘이기 · 단추 자리
    var api = { refresh: refresh, take: take, text: function () { return cur ? cur.text : ""; } };
    ta.__bg = api;
    refresh();
    return api;
  }

  var G = { suggest: suggest, safe: safe, plain: plain, attach: attach };
  root.BRAINY_GHOST = G;
  if (typeof module !== "undefined" && module.exports) module.exports = G;
})(typeof window !== "undefined" ? window : this);
