/* 폰 화면 맞춤 — 모든 앱 공통 (2026-12-18 동욱 「앱으로 볼 때 내용이 너무 좁게 보여서 안 보여 · 모든 앱」). 모양은 phone-fit.css.
   build.py emit() 이 앱 코드 뒤(</body> 바로 앞)에 끼운다. 폰 폭(700px 이하)에서만 돈다 — 넓히면 손댄 것을 모두 되돌린다.
   · 붙어 다니는 머리말(첫 sticky <header>, 큰바위는 #hd)이 80px 를 넘으면: 남길 줄(K) = [data-pf-keep] → 없으면 머리말 바로 아래 칸 중
     마지막 nav · .seg · .segwrap · .chips · .bchips · .tabs · [role=tablist] (72px 이하 · 그 줄부터 머리말 끝까지 120px 이하일 때). 없으면 남길 줄 없음.
     머리말 top = 묶음 아래(cap) − K 의 머리말 안 높이 → 내리면 K 위는 같이 올라가고 K 만 묶음 밑에 붙는다(sticky 그대로 · 스크롤마다 옮기지 않음).
     묶음(cap) = 오른쪽 위 고정 묶음(#bc-top · #hm-top · #bc-fab2) · 이동 단추(#anav-fix) 의 아래 + 4px — 「맨 위 띠」 = 안전 영역(노치) 아래 40px 안. 없으면 안전 영역 아래.
     붙은 채로도 폰 폭 · 안전 영역(가로 · 세로 돌림) · 머리말 안 높이 · 묶음 단추(로그인 뒤 늦게 뜨는 것 포함)가 바뀌면 바로 다시 잰다(머리말 top 만 바꿈 — 그리는 사이 깜빡임 없음).
   · 머리말이 위로 올라가기 시작하면 html.pf-cap → 머리말 위 띠(화면 맨 위 ~ 묶음 아래)가 묶음 뒤를 가린다(그 밑 단추는 안 눌림). 다 붙으면 html.pf-stuck. --pf-pin = 붙은 높이 → html scroll-padding-top(# 이동이 그 밑에).
   · 몸 양옆 여백이 16px 인 앱(홈 빼고)은 html.pf-gut → 12px · 카드 14px.
   · 앱 머리말 [data-pf-off] 면 이 앱은 건드리지 않는다. 공통 이동(app-nav.js)은 붙은 동안 자리 계산을 쉰다(PFIT.stuck()). */
(function () {
  "use strict";
  if (window.PFIT) return;
  var MQ = window.matchMedia ? window.matchMedia("(max-width: 700px)") : { matches: false };
  var IS_HOME = (window.BRAINY_APP || {}).key === "home";
  var KEEP = "nav, .seg, .segwrap, .chips, .bchips, .tabs, [role=tablist]";
  var CAPS = ["#bc-top", "#hm-top", "#bc-fab2", "#anav-fix"], ONE = { "#anav-fix": 1, "#bc-fab2": 1 };
  var root = document.documentElement, hdr = null, st = null, ro = null, raf = 0, probe = null, capRO = null, capMO = null, capSeen = [];

  function vis(e) { if (!e || !e.getClientRects().length) return false; var cs = getComputedStyle(e); return cs.display !== "none" && cs.visibility !== "hidden"; }
  function findHeader() {
    var list = [].slice.call(document.querySelectorAll("header, #hd"));
    for (var i = 0; i < list.length; i++) {
      var h = list[i]; if (!vis(h) || h.hasAttribute("data-pf-off")) continue;
      if (getComputedStyle(h).position !== "sticky" && !h.classList.contains("pf-hdr")) continue;
      var up = h.parentElement, nested = false;
      while (up && up !== document.body) { var p = getComputedStyle(up).position; if (p === "fixed" || p === "sticky") { nested = true; break; } up = up.parentElement; }
      if (!nested) return h;
    }
    return null;
  }
  /* 안전 영역(노치 · 상태 막대) 위 높이 — env() 를 높이로 가진 보이지 않는 고정 칸. 값이 바뀌면(돌림 · 앱 창) ResizeObserver 로 다시 잰다 */
  function safeTop() {
    if (!probe && document.body) {
      probe = document.createElement("div"); probe.id = "pf-safe"; probe.setAttribute("aria-hidden", "true");
      probe.style.cssText = "position:fixed;top:0;left:0;width:0;height:env(safe-area-inset-top,0px);visibility:hidden;pointer-events:none";
      document.body.appendChild(probe);
      if (window.ResizeObserver) new ResizeObserver(soon).observe(probe);
    }
    return probe ? probe.getBoundingClientRect().height : 0;
  }
  function capBottom(safe) {   /* 오른쪽 위 고정 묶음 · 이동 단추의 아래 끝 — 맨 위 띠(안전 영역 아래 40px 안에서 시작)에 있는 것만 */
    var b = 0, lim = safe + 40;
    CAPS.forEach(function (q) {
      var e = document.querySelector(q); if (!e || !vis(e) || getComputedStyle(e).position !== "fixed") return;
      var kids = ONE[q] ? [e] : [].slice.call(e.children);
      kids.forEach(function (k) { if (!vis(k)) return; var r = k.getBoundingClientRect(); if (r.height && r.top < lim) b = Math.max(b, r.bottom); });
    });
    return b ? Math.ceil(b + 4) : 0;
  }
  /* 묶음 · 이동 단추가 늦게 뜨거나(로그인 뒤 ✦ · 동기화) 크기 · 자리 · 숨김이 바뀌면 다시 잰다 */
  function watchCaps() {
    CAPS.forEach(function (q) {
      var e = document.querySelector(q); if (!e || capSeen.indexOf(e) >= 0) return;
      capSeen.push(e);
      if (window.ResizeObserver) { if (!capRO) capRO = new ResizeObserver(soon); capRO.observe(e); }
      if (window.MutationObserver) { if (!capMO) capMO = new MutationObserver(soon); capMO.observe(e, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "style", "class"] }); }
    });
  }
  function keepRow(h, hr) {
    var k = h.querySelector("[data-pf-keep]");
    if (k && vis(k)) return k;
    var kids = [].slice.call(h.children).filter(function (c) { return vis(c) && c.matches(KEEP) && c.getBoundingClientRect().height > 0; });
    k = kids[kids.length - 1]; if (!k) return null;
    var r = k.getBoundingClientRect();
    return r.height <= 72 && hr.bottom - r.top <= 120 ? k : null;
  }
  function bgOf(e) {   /* 머리말 바탕 — 비치면 몸 · 문서 바탕으로 */
    var list = [e, document.body, root];
    for (var i = 0; i < list.length; i++) {
      var c = getComputedStyle(list[i]).backgroundColor, m = /rgba?\(([^)]+)\)/.exec(c);
      if (!m) { if (c && c !== "transparent" && !/\/\s*0(\.0+)?\s*\)$/.test(c)) return c.replace(/\/\s*[\d.]+\s*\)$/, ")"); continue; }
      var p = m[1].split(/\s*,\s*/); if (p.length < 4 || +p[3] > 0) return "rgb(" + p.slice(0, 3).join(",") + ")";
    }
    return "Canvas";
  }
  function undo() {
    if (hdr) { hdr.style.top = ""; hdr.classList.remove("pf-hdr"); }
    ["pf-on", "pf-stuck", "pf-cap", "pf-gut"].forEach(function (c) { root.classList.remove(c); });
    ["--pf-pin", "--pf-cap", "--pf-capy", "--pf-keep", "--pf-l", "--pf-r", "--pf-bg"].forEach(function (v) { root.style.removeProperty(v); });
    st = null;
  }
  function gutter() {
    if (IS_HOME || !document.body) return;
    var pl = parseFloat(getComputedStyle(document.body).paddingLeft) || 0;
    if (root.classList.contains("pf-gut") || (pl >= 14 && pl <= 20)) root.classList.add("pf-gut");
  }
  function fit() {
    raf = 0;
    if (!MQ.matches) { undo(); return; }
    gutter();
    var h = findHeader();
    if (h !== hdr) { if (hdr) { hdr.style.top = ""; hdr.classList.remove("pf-hdr"); } hdr = h; watchHdr(); }
    watchCaps();
    if (!hdr) { root.classList.remove("pf-on", "pf-stuck", "pf-cap"); st = null; return; }
    /* 붙은 채로도 잰다 — top 을 잠깐 비우고 재서 같은 차례 안에 다시 넣으니 화면엔 안 보인다(높이 · 줄 위치 · 폭은 top 과 무관) */
    var oldTop = hdr.style.top; hdr.style.top = "";
    var hr = hdr.getBoundingClientRect();
    if (hr.height <= 80) { hdr.classList.remove("pf-hdr"); root.classList.remove("pf-on", "pf-stuck", "pf-cap"); st = null; return; }
    var k = keepRow(hdr, hr), keep = k ? Math.round(k.getBoundingClientRect().top - hr.top) : Math.round(hr.height);
    var safe = parseFloat(getComputedStyle(hdr).top) || 0;   /* 원래 top(보통 안전 영역) */
    var cap = capBottom(Math.max(safe, safeTop()));
    var base = Math.max(cap, safe), top = base - keep;
    if (st && oldTop === top + "px" && st.keep === keep && st.cap === base && st.h === Math.round(hr.height)) { hdr.style.top = oldTop; stuck(); return; }   /* 그대로면 끝 */
    hdr.classList.add("pf-hdr"); hdr.style.top = top + "px";
    st = { top: top, cap: base, keep: keep, h: Math.round(hr.height), pin: base + Math.round(hr.height) - keep };
    root.classList.add("pf-on");
    var R = root.style;
    R.setProperty("--pf-cap", base + "px"); R.setProperty("--pf-keep", keep + "px"); R.setProperty("--pf-pin", (st.pin + 8) + "px");
    R.setProperty("--pf-l", (-Math.round(hr.left)) + "px"); R.setProperty("--pf-r", (-Math.round(window.innerWidth - hr.right)) + "px");
    R.setProperty("--pf-bg", bgOf(hdr));
    stuck();
  }
  /* 붙음(pf-stuck) · 위 띠(pf-cap): 머리말이 화면 위로 올라가기 시작하면 바로 띠를 깔아, 지나가는 줄(이동 단추 등)이 묶음 밑에서 반쯤 보이며 잘못 눌리지 않게 */
  /* 없는 이름을 classList.remove 하면 class 를 그대로 다시 써서 「바뀜」 알림이 난다 → app-nav.js 의 감시가 다시 stuck() 을 불러 가만히 있어도 화면마다(초당 45~60번) 헛돌았다 (2026-12-27 맥 CPU). 그래서 toggle(이름, false) — 있을 때만 쓴다 */
  function stuck() {
    if (!hdr || !st) { root.classList.toggle("pf-stuck", false); root.classList.toggle("pf-cap", false); return false; }
    var t = hdr.getBoundingClientRect().top, on = (window.scrollY || 0) > 0 && t <= st.top + 0.5, under = st.cap > 0 && t < -0.5;
    root.classList.toggle("pf-stuck", on);
    root.classList.toggle("pf-cap", under);
    if (under) root.style.setProperty("--pf-capy", Math.round(-t) + "px");
    return on;
  }
  function soon() { if (!raf) raf = requestAnimationFrame(fit); }
  function watchHdr() {
    if (ro) { ro.disconnect(); ro = null; }
    if (!hdr || !window.ResizeObserver) return;
    ro = new ResizeObserver(soon);
    ro.observe(hdr);
  }
  var sRaf = 0;
  window.addEventListener("scroll", function () {
    if (sRaf || !st) return;
    sRaf = requestAnimationFrame(function () { sRaf = 0; stuck(); });
  }, { passive: true });
  window.addEventListener("resize", soon);
  if (MQ.addEventListener) MQ.addEventListener("change", soon); else if (MQ.addListener) MQ.addListener(soon);
  /* 오른쪽 위 묶음 · 이동 단추가 나중에 붙으면(로그인 뒤) 다시 — 몸 바로 아래 칸만 본다(머리말 안 변화는 ResizeObserver) */
  if (window.MutationObserver && document.body) new MutationObserver(soon).observe(document.body, { childList: true });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", soon); else soon();
  window.addEventListener("load", soon);
  window.PFIT = { fit: fit, stuck: function () { return stuck(); }   /* 지금 자리로 바로 잰다(스크롤 직후 다른 듣개가 먼저 돌아도 맞게) */, state: function () { return st; } };
})();
