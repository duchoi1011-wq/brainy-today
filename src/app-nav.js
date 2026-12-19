/* 공통 뒤로 · 앞으로 · 홈 + 자리 기억 — 모든 웹앱 (2026-12-18 동욱 「공통 뒤로/앞으로/홈, 앱·탭 오갈 때 원래 스크롤·펼침 상태 복원」).
   build.py 머리말(HEAD)이 모든 앱에 끼운다. 앱 코드는 고칠 것 없음 — 앱이 직접 기억할 칸이 있으면 ANAV.state(이름, 값)만 쓴다.
   · 단추 자리: ① 앱이 둔 빈 칸 [data-anav] ② 머리줄 한 줄(.hd)이면 그 맨 앞 ③ 첫 <header> 맨 위 한 줄 ④ 없으면 왼쪽 위 작은 묶음.
     폰 · 터치는 44px, 컴퓨터는 34px. ⌂ 는 Brainy 홈(홈에서는 오늘 탭 맨 위).
   · 뒤로 · 앞으로: 브라우저 기록(history) 그대로 — 홈 탭 · 앱 사이 모두. 갈 곳이 없으면 그 자리에 한 줄로 알린다(말없이 끝내지 않음).
   · 가림 막기 (2026-12-18 검수 — 390 터치 · 데이터 절약 켬에서 오른쪽 위 고정 묶음이 단추를 덮어 「뒤로」가 새로고침이 되던 것):
     오른쪽 위 고정 묶음(#bc-top · 홈 #hm-top — 동기화 · 절약 · ✦ Brainy · 엔진)은 화면 안에서만(동기화 알약 글이 줄어듦), 이동 단추가 그 묶음과
     같은 높이 · 같은 가로에 걸리면 이동 줄을 묶음 바로 아래로 내린다(넓은 화면에선 안 걸려 그대로). 격자 머리줄(프로젝트 작업실)에선 이동 줄이 한 줄을 다 쓴다.
     앱 머리말에 따로 있던 「← Brainy 홈」 글 링크는 ⌂ 와 겹치므로 숨긴다.
   · 자리: 주소(경로 + #)마다 스크롤 위치와 열린 <details> 를 sessionStorage 「anav.pos」에 두고, 그 주소로 돌아오면
     화면이 다 그려질 때까지(최대 4초) 다시 맞춘다. 그사이 손으로 스크롤 · 누르면 멈춘다. 저장은 이 기기 · 이 창에서만(서버에 안 씀). */
(function () {
  "use strict";
  if (window.ANAV) return;
  var POS = "anav.pos.v1", ST = "anav.state.v1", MAX = 80;
  var HOME = /\/content-plan\//.test(location.pathname) ? "/brainy-today/home/" : "../home/";
  var IS_HOME = (window.BRAINY_APP || {}).key === "home";
  try { if ("scrollRestoration" in history) history.scrollRestoration = "manual"; } catch (e) {}

  function rd(k) { try { return JSON.parse(sessionStorage.getItem(k) || "{}") || {}; } catch (e) { return {}; } }
  function wr(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function here(u) { var x = u ? new URL(u, location.href) : location; return x.pathname + (x.hash || ""); }
  function sumKey(d) { var s = d.querySelector("summary"); return s ? String(s.textContent || "").replace(/\s+/g, " ").trim().slice(0, 50) : ""; }

  /* ---------- 자리 저장 · 되돌리기 ---------- */
  function save(key) {
    key = key || here();
    var all = rd(POS), open = [];
    document.querySelectorAll("details[open]").forEach(function (d) { var k = sumKey(d); if (k && open.indexOf(k) < 0) open.push(k); });
    all[key] = { y: Math.round(window.scrollY || 0), open: open, at: Date.now() };
    var ks = Object.keys(all); if (ks.length > MAX) ks.sort(function (a, b) { return all[a].at - all[b].at; }).slice(0, ks.length - MAX).forEach(function (k) { delete all[k]; });
    wr(POS, all);
  }
  var job = 0;
  function restore(key) {
    if (window.BRAINY_OWN_RESTORE) { stop(); return; } /* 앱이 위치 복원을 직접 맡는다고 밝힌 경우 공통 복원은 물러난다 */
    key = key || here();
    var p = rd(POS)[key]; if (!p) return;
    var my = ++job, tries = 0, opened = false;
    function step() {
      if (my !== job) return;
      if (!opened && p.open && p.open.length) {
        var hit = 0;
        document.querySelectorAll("details").forEach(function (d) { if (!d.open && p.open.indexOf(sumKey(d)) >= 0) { d.open = true; hit++; } });
        if (hit || tries > 6) opened = true;
      }
      var maxY = document.documentElement.scrollHeight - window.innerHeight;
      if (p.y > 0) window.scrollTo(0, Math.min(p.y, Math.max(0, maxY)));
      var ok = Math.abs((window.scrollY || 0) - p.y) < 4 || p.y <= 0;
      if ((ok && opened) || ++tries > 24) return;
      setTimeout(step, tries < 6 ? 60 : 160);
    }
    setTimeout(step, 0);
  }
  function stop() { job++; }
  ["wheel", "touchstart", "keydown", "mousedown"].forEach(function (t) { window.addEventListener(t, stop, { passive: true, capture: true }); });
  var sT = 0;
  window.addEventListener("scroll", function () { clearTimeout(sT); sT = setTimeout(function () { save(); }, 250); }, { passive: true });
  window.addEventListener("pagehide", function () { save(); });
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") save(); });
  /* # 이 바뀌면(탭 · 칸 이동 · 뒤로) — 떠나는 주소의 자리를 남기고(앱이 다시 그리기 전, 이 듣개가 먼저 붙어 먼저 돈다), 새 주소의 자리로 */
  window.addEventListener("hashchange", function (e) {
    clearTimeout(sT);
    try { if (e.oldURL) save(here(e.oldURL)); } catch (x) {}
    restore(here());
  });
  window.addEventListener("pageshow", function (e) { if (e.persisted) restore(); });
  function boot() { setTimeout(function () { restore(); }, 30); mountAll(); guardSoon(); }

  /* ---------- 앱이 기억할 것 (열린 칸 · 고른 보기 등) — ANAV.state("홈.칸", 값) ---------- */
  function state(name, val) {
    var all = rd(ST);
    if (arguments.length < 2) return all[name];
    all[name] = val; wr(ST, all); return val;
  }

  /* ---------- 단추 ---------- */
  var CSS = ".anav{display:inline-flex;align-items:center;gap:8px;flex:none}" +   /* 누를 곳 사이 8px (UI·UX 기준 §2 · 2026-12-19, 전엔 4px) */
    ".anav .anav-b{display:inline-grid;place-items:center;width:34px;height:34px;padding:0;border-radius:999px;border:1px solid var(--g-line,#ccc);background:var(--g-card,#fff);color:var(--g-fg,#111);font:inherit;font-size:16px;line-height:1;text-decoration:none;cursor:pointer}" +
    ".anav .anav-b:hover{border-color:var(--g-acc,#1f5e52)}.anav .anav-b:focus-visible{outline:2px solid var(--g-acc,#1f5e52);outline-offset:2px}" +
    ".anav .anav-b[aria-disabled=true]{opacity:.45}" +
    ".anav .anav-b svg{width:17px;height:17px}" +
    "@media (pointer:coarse){.anav .anav-b{width:44px;height:44px}}" +
    ".anav-row{display:flex;align-items:center;min-height:34px;margin:0 0 6px;width:100%;max-width:100%}" +
    "#anav-fix{position:fixed;z-index:12;top:calc(8px + env(safe-area-inset-top,0px));left:max(10px,env(safe-area-inset-left,0px))}" +
    /* 오른쪽 위 고정 묶음 — 화면 밖으로 안 나가게, 동기화 알약 글이 먼저 줄어든다. 묶음의 빈 틈은 아래를 누를 수 있게 */
    "#bc-top,#hm-top{max-width:calc(100vw - 20px - env(safe-area-inset-left,0px) - env(safe-area-inset-right,0px));pointer-events:none}" +
    "#bc-top>*,#hm-top>*{pointer-events:auto}" +
    "#bc-top>#bsync,#hm-top>#bsync{flex:0 1 auto;min-width:44px;max-width:none}#bc-top #bsync .bs-tx,#hm-top #bsync .bs-tx{min-width:0}" +
    "#anav-tip{position:fixed;pointer-events:none;z-index:60;left:50%;transform:translateX(-50%);top:calc(56px + env(safe-area-inset-top,0px));max-width:min(86vw,340px);padding:8px 12px;border-radius:12px;border:1px solid var(--g-line,#ccc);background:var(--g-card,#fff);color:var(--g-fg,#111);font-size:13px;line-height:1.45;box-shadow:0 4px 14px rgba(0,0,0,.14)}";
  var IC = {
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
    fwd: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11l8-7 8 7"/><path d="M6 10v9h12v-9"/></svg>'
  };
  function html(withHome) {
    return '<button type="button" class="anav-b" data-anav-go="back" aria-label="뒤로" title="뒤로">' + IC.back + "</button>" +
      '<button type="button" class="anav-b" data-anav-go="fwd" aria-label="앞으로" title="앞으로">' + IC.fwd + "</button>" +
      (withHome ? '<a class="anav-b" data-anav-go="home" href="' + (IS_HOME ? "#today" : HOME) + '" aria-label="Brainy 홈" title="Brainy 홈">' + IC.home + "</a>" : "");
  }
  function css() { if (document.getElementById("anav-css")) return; var s = document.createElement("style"); s.id = "anav-css"; s.textContent = CSS; document.head.appendChild(s); }
  function fill(el, withHome) { el.classList.add("anav"); el.setAttribute("role", "group"); el.setAttribute("aria-label", "이동"); el.innerHTML = html(withHome); paint(); }
  function mountAll() {
    css();
    var slots = document.querySelectorAll("[data-anav]");
    if (slots.length) { slots.forEach(function (s) { if (!s.querySelector(".anav-b")) fill(s, true); }); return true; }
    if (document.querySelector(".anav")) return true;
    var hd = document.querySelector("header .hd"), hr = document.querySelector("header");
    var box = document.createElement("span");
    if (hd) { hd.insertBefore(box, hd.firstChild); fill(box, !hd.querySelector('a[href="../home/"]')); return true; }
    if (hr) {
      var row = document.createElement("div"); row.className = "anav-row"; row.appendChild(box); hr.insertBefore(row, hr.firstChild); fill(box, true);
      /* 머리말이 격자 · 줄바꿈 가로줄이면 이동 줄이 한 줄을 다 쓴다(첫 칸 폭 0 에 끼지 않게) */
      var cs = getComputedStyle(hr);
      row.style.gridColumn = "1 / -1";   /* 격자 머리말(넓은 화면)에서 한 줄 — 가로줄이면 아무 일 안 함 */
      if (/flex/.test(cs.display) && !/column/.test(cs.flexDirection) && cs.flexWrap !== "nowrap") row.style.flexBasis = "100%";
      return true;
    }
    if (!document.body) return false;
    box.id = "anav-fix"; document.body.appendChild(box); fill(box, true); return true;
  }
  /* 앱이 머리줄 · 빈 칸을 나중에 그리면(홈은 탭마다 다시 그림) 다시 채운다 — 한 프레임에 한 번 */
  var raf = 0;
  function watch() {
    if (!window.MutationObserver || !document.body) return;
    new MutationObserver(function () {
      if (raf) return;
      raf = requestAnimationFrame(function () { raf = 0; var e = document.querySelector("[data-anav]:not(.anav)"); if (e) fill(e, true); else if (!document.querySelector(".anav")) mountAll(); guardSoon(); });
    }).observe(document.body, { childList: true, subtree: true });
  }
  /* ---------- 가림 막기 ---------- */
  var TOPS = ["#bc-top", "#hm-top", "#bc-fab2"];
  function bandRects() {   /* 오른쪽 위 고정 묶음 안 실제 단추들의 자리 */
    var out = [];
    TOPS.forEach(function (q) {
      var e = document.querySelector(q); if (!e || e.hidden || getComputedStyle(e).position !== "fixed") return;
      var kids = q === "#bc-fab2" ? [e] : [].slice.call(e.children);
      kids.forEach(function (k) { if (k.hidden) return; var r = k.getBoundingClientRect(); if (r.width > 0 && r.height > 0) out.push(r); });
    });
    return out;
  }
  function stickTop(el) {   /* 붙어 다니는(sticky · fixed) 조상이 있으면 그 자리에서의 위 — 없으면 null */
    for (var a = el.parentElement; a && a !== document.body; a = a.parentElement) {
      var p = getComputedStyle(a).position;
      if (p === "fixed") return el.getBoundingClientRect().top;
      if (p === "sticky") { var t = parseFloat(getComputedStyle(a).top) || 0; return t + (el.getBoundingClientRect().top - a.getBoundingClientRect().top); }
    }
    return null;
  }
  function guard() {
    var g = document.querySelector(".anav"); if (!g) return;
    var fixed = g.id === "anav-fix", row = fixed ? g : (g.closest(".anav-row") || (g.matches("[data-anav]") ? g : null));
    if (!row) return;   /* 머리줄 한 줄(.hd) 안에 끼운 것은 그 줄이 자리를 맡는다 */
    var band = bandRects();
    if (g.classList.contains("anav-line")) {
      // 홈의 이동 줄은 스크롤 중에도 같은 높이에 붙는다. 겹치는 고정 버튼만 피한다.
      var rect = g.getBoundingClientRect(), top = 0;
      band.forEach(function (b) { if (b.left < rect.right && b.right > rect.left) top = Math.max(top, Math.ceil(b.bottom + 8)); });
      g.style.setProperty("--nav-top", "max(calc(8px + env(safe-area-inset-top, 0px)), " + top + "px)");
      return;
    }
    if (!fixed && window.PFIT && window.PFIT.stuck()) return;   /* 폰에서 머리말이 접혀 붙은 동안엔 자리를 다시 재지 않는다(phone-fit.js) */
    if (fixed) row.style.top = ""; else row.style.marginTop = "";
    if (!band.length) return;
    var r = g.getBoundingClientRect(); if (!r.width) return;
    var y = window.scrollY || 0, hi = fixed ? r.top : r.top + y, st = fixed ? null : stickTop(g);
    /* 가장 높이 올라가는 자리 — 폰에서 접히는 머리말(phone-fit.js)은 이 줄이 위 띠 밑으로 숨어 올라가니 처음 자리만 본다 */
    if (st != null && !(window.PFIT && window.PFIT.state())) hi = Math.min(hi, st);
    var need = 0;   /* 위 고정 묶음과 8px (누를 곳 사이 8px · 2026-12-19, 전엔 6px) */
    band.forEach(function (b) { if (b.left < r.right && b.right > r.left && hi < b.bottom && hi + r.height > b.top) need = Math.max(need, b.bottom + 8 - hi); });
    if (need <= 0) return;
    if (fixed) row.style.top = (r.top + need) + "px"; else row.style.marginTop = Math.ceil(need) + "px";
  }
  /* 앱 머리말의 「← Brainy 홈」 글 링크 — ⌂ 와 같은 일이라 숨긴다(뒤 「 · 」 도) */
  function dedupe() {
    if (IS_HOME || !document.querySelector('.anav [data-anav-go="home"]')) return;
    document.querySelectorAll('header a[href="../home/"], header a[href="/brainy-today/home/"], .brand a[href="../home/"]').forEach(function (a) {
      if (a.closest(".anav") || a.hasAttribute("data-anav-dup") || !/Brainy|홈/.test(a.textContent || "")) return;
      a.setAttribute("data-anav-dup", ""); a.style.display = "none";
      var n = a.nextSibling; if (n && n.nodeType === 3 && /^\s*·\s*/.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(/^\s*·\s*/, "");
    });
  }
  var gT = 0;
  function guardSoon() { if (!gT) gT = requestAnimationFrame(function () { gT = 0; dedupe(); guard(); }); }
  window.addEventListener("resize", guardSoon);
  window.addEventListener("load", guardSoon);
  function canGo(dir) {
    var n = window.navigation;
    if (n && typeof n.canGoBack === "boolean") return dir === "back" ? n.canGoBack : n.canGoForward;
    return dir === "back" ? history.length > 1 : null;   // 앞으로는 알 길이 없다 → 눌러 보고 안 바뀌면 알림
  }
  function paint() {
    document.querySelectorAll('.anav [data-anav-go="back"],.anav [data-anav-go="fwd"]').forEach(function (b) {
      var c = canGo(b.getAttribute("data-anav-go") === "back" ? "back" : "fwd");
      b.setAttribute("aria-disabled", String(c === false));
    });
  }
  var tipT = 0;
  function tip(msg) {
    var t = document.getElementById("anav-tip");
    if (!t) { t = document.createElement("div"); t.id = "anav-tip"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    var nav = document.querySelector(".anav");
    t.style.top = nav ? "max(calc(56px + env(safe-area-inset-top,0px)), " + Math.ceil(nav.getBoundingClientRect().bottom + 6) + "px)" : "";
    t.textContent = msg; t.hidden = false; clearTimeout(tipT); tipT = setTimeout(function () { t.hidden = true; }, 2600);
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-anav-go]"); if (!b) return;
    var go = b.getAttribute("data-anav-go");
    save();
    if (go === "home") {
      if (IS_HOME) { e.preventDefault(); if (location.hash !== "#today") location.hash = "#today"; else window.scrollTo(0, 0); }
      return;   /* 다른 앱에서는 링크 그대로 */
    }
    var dir = go === "back" ? "back" : "fwd", c = canGo(dir);
    if (c === false) { tip(dir === "back" ? "처음 연 화면이라 뒤로 갈 곳이 없어요 — ⌂ 로 홈에 가요" : "앞으로 갈 곳이 없어요 — 뒤로 갔다가 돌아올 때 써요"); return; }
    var before = location.href, left = false;
    var onHide = function () { left = true; };
    window.addEventListener("pagehide", onHide, { once: true });
    if (dir === "back") history.back(); else history.forward();
    setTimeout(function () { window.removeEventListener("pagehide", onHide); if (!left && location.href === before) tip(dir === "back" ? "뒤로 갈 곳이 없어요 — ⌂ 로 홈에 가요" : "앞으로 갈 곳이 없어요"); }, 700);
  });
  window.addEventListener("hashchange", paint);
  window.addEventListener("pageshow", paint);
  if (window.navigation && window.navigation.addEventListener) { try { window.navigation.addEventListener("currententrychange", paint); } catch (e) {} }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { boot(); watch(); });
  else { boot(); watch(); }
  window.ANAV = { save: save, restore: restore, state: state, mount: function () { var r = mountAll(); guard(); guardSoon(); return r; }, guard: guard };
})();
