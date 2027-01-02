/* 공통 뒤로 · 앞으로 · 홈 + 자리 기억 — 모든 웹앱 (2026-12-18 동욱 「공통 뒤로/앞으로/홈, 앱·탭 오갈 때 원래 스크롤·펼침 상태 복원」).
   build.py 머리말(HEAD)이 모든 앱에 끼운다. 앱 코드는 고칠 것 없음 — 앱이 직접 기억할 칸이 있으면 ANAV.state(이름, 값)만 쓴다.
   · 단추 자리: ① 앱이 둔 빈 칸 [data-anav] ② 머리줄 한 줄(.hd)이면 그 맨 앞 ③ 첫 <header> 맨 위 한 줄 ④ 없으면 왼쪽 위 작은 묶음.
     폰 · 터치는 44px, 컴퓨터는 34px. ⌂ 는 Brainy 홈(홈에서는 오늘 탭 맨 위).
   · 뒤로 · 앞으로: 브라우저 기록(history) 그대로 — 홈 탭 · 앱 사이 모두. 갈 곳이 없으면 그 자리에 한 줄로 알린다(말없이 끝내지 않음).
     기록 없이 바로 연 화면(홈 화면 아이콘 · 새 창 · 알림 링크)에서도 「뒤로」는 죽지 않는다 (2026-12-22 동욱 「뒤로가기 버튼등이 이상하고 없거나해」):
     # 이 「칸/하위」면 그 칸(#칸)으로, 「#칸?조건」이면 #칸 으로(바꿔 적기 — 기록을 늘리지 않음), 맨 위 칸이면 Brainy 홈으로. 홈은 #today 로, 홈 #today 에서만 흐리게 + 알림.
   · 위 안전 영역(노치 · 상태 표시줄, env(safe-area-inset-top))도 가림으로 센다 — 그 밑에 깔린 단추는 안 보이고 안 눌린다(phone-fit 위 덮개).
   · 가림 막기 (2026-12-18 검수 — 390 터치 · 데이터 절약 켬에서 오른쪽 위 고정 묶음이 단추를 덮어 「뒤로」가 새로고침이 되던 것):
     오른쪽 위 고정 묶음(#bc-top · 홈 #hm-top — 동기화 · 절약 · ✦ Brainy · 엔진)은 화면 안에서만(동기화 알약 글이 줄어듦), 이동 단추가 그 묶음과
     같은 높이 · 같은 가로에 걸리면 이동 줄을 묶음 바로 아래로 내린다(넓은 화면에선 안 걸려 그대로). 격자 머리줄(프로젝트 작업실)에선 이동 줄이 한 줄을 다 쓴다.
     앱 머리말에 따로 있던 「← Brainy 홈」 글 링크는 ⌂ 와 겹치므로 숨긴다.
   · 보조 이동 묶음 #anav-mini (2026-12-22 검수 — 폰 320 · 390 에서 620px 내리면 13개 앱의 뒤 · 앞 · ⌂ 가 화면 밖이나 위 띠(pf-cap) 뒤로 가 못 누름 · 1280 도 ad · pw 등.
     UI·UX 기준 §3 「긴 머리말을 접어도 스크롤 도중 뒤로 · 앞으로 · 홈이 보이고 눌린다」): 원래 묶음(.anav)이 화면 밖 · 위 띠 · 다른 것에 가려졌을 때만
     왼쪽 아래에 같은 단추 셋(터치 44px · 컴퓨터 34px)을 띄운다 — 원래 단추가 보이고 눌리면(맨 위로 오면 · 홈 · 강의 실습처럼 붙어 있는 곳) 안 뜬다(이중 노출 없음).
     자리는 바닥에 붙은 줄(탭 줄 · 다음 단계 줄 · 아래 고정 단추)을 재서 그 위 8px, 왼쪽에 붙은 긴 기둥(목차 · 목록 칸)이면 그 오른쪽. 창 · 시트가 덮으면,
     열린 다이얼로그(dialog · aria-modal · 설정 창), 폰에서 글 입력 중(화상 키보드), 컴퓨터에서 입력 칸과 겹치면 숨긴다. 페이지 끝 글이 그 밑에 깔리지 않게 끝에 그만큼 빈 칸.
     (brainy-chat.js 의 ✦ 쌍둥이(#bc-fab2)와 같은 방식 — 원래 것이 사라질 때만 대신 뜬다)
   · 기록 없이 연 앱 맨 위에서 「뒤로」 → Brainy 홈은 바꿔 적기(location.replace) — 홈에서 다시 「뒤로」를 눌러 그 앱으로 돌아가는 고리가 없게.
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
    ".anav .anav-b,#anav-mini .anav-b{display:inline-grid;place-items:center;width:34px;height:34px;min-height:0;padding:0;border-radius:999px;border:1px solid var(--g-line,#ccc);background:var(--g-card,#fff);color:var(--g-fg,#111);font:inherit;font-size:16px;line-height:1;text-decoration:none;cursor:pointer}" +
    ".anav .anav-b:hover,#anav-mini .anav-b:hover{border-color:var(--g-acc,#1f5e52)}.anav .anav-b:focus-visible,#anav-mini .anav-b:focus-visible{outline:2px solid var(--g-acc,#1f5e52);outline-offset:2px}" +
    ".anav .anav-b[aria-disabled=true],#anav-mini .anav-b[aria-disabled=true]{opacity:.45}" +
    ".anav .anav-b svg,#anav-mini .anav-b svg{width:17px;height:17px}" +
    "@media (pointer:coarse){.anav .anav-b,#anav-mini .anav-b{width:44px;height:44px}}" +
    /* 보조 이동 묶음 — 묶음 틈은 아래를 누를 수 있게(단추만 눌림) · 숨김은 visibility(읽기 · Tab 에서도 빠짐) */
    "#anav-mini{position:fixed;z-index:19;left:max(10px,env(safe-area-inset-left,0px));bottom:calc(10px + env(safe-area-inset-bottom,0px));display:flex;gap:8px;pointer-events:none;visibility:hidden;opacity:0;transition:opacity .16s ease,visibility 0s linear .16s}" +
    "#anav-mini.on{visibility:visible;opacity:1;transition:opacity .16s ease}" +
    "#anav-mini .anav-b{pointer-events:auto;box-shadow:0 2px 10px rgba(0,0,0,.18)}" +
    "#anav-mini:not(.on) .anav-b{pointer-events:none}" +
    "@media (prefers-reduced-motion:reduce){#anav-mini,#anav-mini.on{transition:none}}" +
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
      raf = requestAnimationFrame(function () { raf = 0; var e = document.querySelector("[data-anav]:not(.anav)"); if (e) fill(e, true); else if (!document.querySelector(".anav")) mountAll(); guardSoon(); miniSoon(); });
    }).observe(document.body, { childList: true, subtree: true });
    /* 창 · 다이얼로그가 속성만 바꿔 열리고 닫히는 것(dialog open · hidden · html.setm-open) — 보조 이동 묶음을 숨기거나 다시 띄운다 */
    var mo = new MutationObserver(function () { miniSoon(); });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    mo.observe(document.body, { subtree: true, attributes: true, attributeFilter: ["open", "hidden", "aria-modal"] });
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
  var saEl = null;
  function safeTop() {   /* env(safe-area-inset-top) 를 px 로 — 보이지 않는 잣대 하나를 두고 잰다 */
    if (!document.body) return 0;
    if (!saEl || !saEl.isConnected) { saEl = document.createElement("div"); saEl.setAttribute("aria-hidden", "true"); saEl.style.cssText = "position:fixed;top:0;left:0;width:0;height:env(safe-area-inset-top,0px);visibility:hidden;pointer-events:none"; document.body.appendChild(saEl); }
    return saEl.getBoundingClientRect().height || 0;
  }
  function stickTop(el) {   /* 붙어 다니는(sticky · fixed) 조상이 있으면 그 자리에서의 위 — 없으면 null */
    for (var a = el.parentElement; a && a !== document.body; a = a.parentElement) {
      var p = getComputedStyle(a).position;
      if (p === "fixed") return el.getBoundingClientRect().top;
      if (p === "sticky") { var t = parseFloat(getComputedStyle(a).top) || 0; return t + (el.getBoundingClientRect().top - a.getBoundingClientRect().top); }
    }
    return null;
  }
  var navTop = "";   /* 직전에 잰 이동 줄 자리 — 다시 그린 새 줄에 바로 넣어 한 박자 밀리지 않게 */
  function guard() {
    var g = document.querySelector(".anav"); if (!g) return;
    var fixed = g.id === "anav-fix", row = fixed ? g : (g.closest(".anav-row") || (g.matches("[data-anav]") ? g : null));
    if (!row) return;   /* 머리줄 한 줄(.hd) 안에 끼운 것은 그 줄이 자리를 맡는다 */
    var band = bandRects();
    if (g.classList.contains("anav-line")) {
      // 홈의 이동 줄은 스크롤 중에도 같은 높이에 붙는다. 겹치는 고정 버튼만 피한다.
      var rect = g.getBoundingClientRect(), top = 0;
      band.forEach(function (b) { if (b.left < rect.right && b.right > rect.left) top = Math.max(top, Math.ceil(b.bottom + 8)); });
      navTop = "max(calc(8px + env(safe-area-inset-top, 0px)), " + top + "px)"; g.style.setProperty("--nav-top", navTop);
      return;
    }
    if (!fixed && window.PFIT && window.PFIT.stuck()) return;   /* 폰에서 머리말이 접혀 붙은 동안엔 자리를 다시 재지 않는다(phone-fit.js) */
    if (fixed) row.style.top = ""; else row.style.marginTop = "";
    var sa = safeTop(); if (sa > 0) band.push({ top: -1e4, bottom: sa, left: -1e4, right: 1e5 });   /* 위 안전 영역 — 가로 전체 */
    if (!band.length) return;
    var r = g.getBoundingClientRect(); if (!r.width) return;
    var y = window.scrollY || 0, hi = fixed ? r.top : r.top + y, st = fixed ? null : stickTop(g);
    /* 가장 높이 올라가는 자리 — 폰에서 접히는 머리말(phone-fit.js)은 이 줄이 위 띠 밑으로 숨어 올라가니 처음 자리만 본다 */
    if (st != null && !(window.PFIT && window.PFIT.state())) hi = Math.min(hi, st);
    /* 위 고정 묶음 · 안전 영역과 8px (누를 곳 사이 8px · 2026-12-19, 전엔 6px) — 하나를 피해 내려간 자리가 다른 것에 걸리면 한 번 더 */
    var at = hi;
    for (var k = 0; k < 4; k++) {
      var moved = false;
      band.forEach(function (b) { if (b.left < r.right && b.right > r.left && at < b.bottom && at + r.height > b.top) { at = Math.max(at, b.bottom + 8); moved = true; } });
      if (!moved) break;
    }
    var need = at - hi;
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
  /* ---------- 보조 이동 묶음 (원래 단추가 화면 밖 · 가려졌을 때만) ---------- */
  var mini = null, miniPad = null, miniOn = false, mRaf = 0, mT = 0;
  var COARSE = window.matchMedia ? window.matchMedia("(pointer:coarse)") : { matches: false };
  function miniMake() {
    if (mini && mini.isConnected) return mini;
    if (!document.body) return null;
    mini = document.createElement("div"); mini.id = "anav-mini";
    mini.setAttribute("role", "group"); mini.setAttribute("aria-label", "이동");
    mini.innerHTML = html(true); document.body.appendChild(mini); paint();
    return mini;
  }
  function vis(e) { if (!e || !e.getClientRects().length) return false; var cs = getComputedStyle(e); return cs.display !== "none" && cs.visibility !== "hidden"; }
  /* 원래 묶음의 단추 중 하나라도 화면 밖 · 위 띠 · 안전 영역 밑 · 다른 것에 가려졌으면 true. 앱이 일부러 숨긴 것(크기 0 — 집중 보기 등)은 셈하지 않는다 */
  function lost() {
    var g = document.querySelector(".anav"); if (!g) return false;
    var bs = g.querySelectorAll("[data-anav-go]"), any = false, out = false;
    if (window.PFIT && window.PFIT.stuck) { try { window.PFIT.stuck(); } catch (e) {} }   /* 위 띠(pf-cap)를 지금 스크롤 자리로 */
    var W = window.innerWidth, H = window.innerHeight, st = window.PFIT && window.PFIT.state && window.PFIT.state();
    var lim = Math.max(safeTop(), st && document.documentElement.classList.contains("pf-cap") ? st.cap : 0);
    for (var i = 0; i < bs.length && !out; i++) {
      var r = bs[i].getBoundingClientRect(); if (!r.width || !r.height) continue;
      any = true;
      var x = r.left + r.width / 2, y = r.top + r.height / 2;
      if (x < 0 || x > W || y < lim || y > H) { out = true; break; }
      var hit = document.elementFromPoint(x, y);
      if (!hit || !(bs[i].contains(hit) || (mini && mini.contains(hit)))) out = true;
    }
    return any && out;
  }
  function editing() {
    var a = document.activeElement; if (!a || a === document.body || (mini && mini.contains(a))) return null;
    if (a.isContentEditable || a.tagName === "TEXTAREA" || a.tagName === "SELECT") return a;
    if (a.tagName === "INPUT" && !/^(button|submit|reset|checkbox|radio|range|color|file|image|hidden)$/i.test(a.type || "")) return a;
    return null;
  }
  function modalOpen() {
    if (document.documentElement.classList.contains("setm-open")) return true;   /* 콘텐츠 기획 ⚙ 설정 창 */
    var m = document.querySelectorAll("dialog[open], [aria-modal=true]");
    for (var i = 0; i < m.length; i++) if (vis(m[i])) return true;
    return false;
  }
  /* 자리 — 바닥에 붙은 줄(fixed · bottom 이 있는 sticky)은 그 위 8px, 왼쪽의 긴 기둥(높이 40% 넘는 붙은 칸)은 그 오른쪽 8px.
     창 · 시트처럼 화면 반 넘게 덮는 것이 그 자리에 있으면 false(숨김). 알림(toast · tip)은 잠깐이라 피하지 않는다 */
  function miniPlace() {
    var m = mini; m.style.bottom = ""; m.style.left = "";
    var r = m.getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight;
    if (!r.width) return false;
    var w = r.width, h = r.height, L = r.left, B = H - r.bottom, base = B, baseL = L;
    for (var k = 0; k < 6; k++) {
      var top = H - B - h, raise = -1, shift = -1, over = false;
      [L + 2, L + w / 2, L + w - 2].forEach(function (x) {
        [top + 2, top + h / 2, top + h - 2].forEach(function (y) {
          if (over || y < 0 || y >= H || x < 0 || x >= W || !document.elementsFromPoint) return;
          document.elementsFromPoint(x, y).forEach(function (el) {
            if (over || el === m || m.contains(el) || el === document.body || el === document.documentElement) return;
            var cs = getComputedStyle(el), p = cs.position;
            if (p !== "fixed" && p !== "sticky") return;
            if (/toast|tip/i.test(el.id + " " + (typeof el.className === "string" ? el.className : ""))) return;
            var er = el.getBoundingClientRect();
            if (er.height > H * 0.5 && er.width > W * 0.5) { over = true; return; }
            if (er.height > H * 0.4) { shift = Math.max(shift, er.right + 8); return; }
            if (p === "sticky" && cs.bottom === "auto") return;   /* 위에 붙는 머리말 · 칸 제목이 지나가는 것 — 피하지 않음 */
            raise = Math.max(raise, H - er.top + 8);
          });
        });
      });
      if (over) return false;
      if (shift > L) { L = shift; continue; }
      if (raise > B) { B = raise; continue; }
      break;
    }
    if (L + w > W - 4 || H - B - h < H * 0.3) return false;   /* 밀다 보니 자리가 없음 */
    if (B !== base) m.style.bottom = Math.round(B) + "px";
    if (L !== baseL) m.style.left = Math.round(L) + "px";
    return true;
  }
  function miniPadFor(h) {   /* 페이지 끝 글 · 단추가 묶음 밑에 깔리지 않게 — 처음 뜰 때 한 번, 끝에 빈 칸 */
    if (miniPad && miniPad.isConnected) return;
    miniPad = document.createElement("div"); miniPad.id = "anav-mini-pad"; miniPad.setAttribute("aria-hidden", "true");
    miniPad.style.cssText = "height:" + Math.ceil(h + 16) + "px;pointer-events:none";
    document.body.appendChild(miniPad);
  }
  function miniSet(on) {
    if (!mini) return;
    if (!on && miniOn && mini.contains(document.activeElement)) {   /* 묶음에 있던 글쇠 초점은 원래 단추로 */
      var go = document.activeElement.getAttribute("data-anav-go"), o = document.querySelector('.anav [data-anav-go="' + go + '"]');
      try { if (o) o.focus({ preventScroll: true }); else document.activeElement.blur(); } catch (e) {}
    }
    miniOn = on; mini.classList.toggle("on", on);
  }
  function miniCheck() {
    mRaf = 0;
    if (!document.body || !document.querySelector(".anav")) return;
    var want = lost();
    if (want && modalOpen()) want = false;
    if (want && editing() && (COARSE.matches || (window.visualViewport && window.visualViewport.height < window.innerHeight - 120))) want = false;   /* 화상 키보드 */
    if (want) {
      if (!miniMake()) return;
      if (!miniOn && !miniPlace()) want = false;   /* 뜰 때 자리부터 — 떠 있는 동안은 스크롤 · 크기가 멈추면 다시 잰다(miniRest) */
      var ed = want && editing();
      if (ed) { var er = ed.getBoundingClientRect(), mr = mini.getBoundingClientRect(); if (er.left < mr.right && er.right > mr.left && er.top < mr.bottom && er.bottom > mr.top) want = false; }
      if (want) miniPadFor(mini.getBoundingClientRect().height);
    }
    if (want !== miniOn) miniSet(want);
  }
  function miniSoon() { if (!mRaf) mRaf = requestAnimationFrame(miniCheck); }
  function miniRest() {   /* 스크롤 · 크기가 멈추면 자리 다시(바닥 줄이 나타나거나 사라졌을 수 있음) */
    clearTimeout(mT);
    mT = setTimeout(function () { if (miniOn && mini) { if (!miniPlace()) miniSet(false); } miniSoon(); }, 160);
  }
  window.addEventListener("scroll", function () { miniSoon(); miniRest(); }, { passive: true });
  window.addEventListener("resize", function () { miniSoon(); miniRest(); });
  window.addEventListener("hashchange", miniRest);
  window.addEventListener("load", miniSoon);
  document.addEventListener("focusin", miniSoon); document.addEventListener("focusout", function () { setTimeout(miniSoon, 0); });
  if (window.visualViewport) window.visualViewport.addEventListener("resize", miniSoon);
  function canGo(dir) {
    var n = window.navigation;
    if (n && typeof n.canGoBack === "boolean") return dir === "back" ? n.canGoBack : n.canGoForward;
    return dir === "back" ? history.length > 1 : null;   // 앞으로는 알 길이 없다 → 눌러 보고 안 바뀌면 알림
  }
  /* 기록 없이 연 화면에서 「뒤로」가 갈 곳 — #칸/하위 → #칸 · #칸?조건 → #칸 · 맨 위 칸 → Brainy 홈 (홈은 #today). 없으면 null */
  function upTarget() {
    var h = location.hash || "", top = h.replace(/^#/, "").split("?")[0].split("/")[0];
    if (top && h !== "#" + top) return { hash: "#" + top };
    if (IS_HOME) return top && top !== "today" ? { hash: "#today" } : null;
    return { href: HOME };
  }
  function paint() {
    document.querySelectorAll('.anav [data-anav-go="back"],.anav [data-anav-go="fwd"],#anav-mini [data-anav-go="back"],#anav-mini [data-anav-go="fwd"]').forEach(function (b) {
      var back = b.getAttribute("data-anav-go") === "back", c = canGo(back ? "back" : "fwd");
      b.setAttribute("aria-disabled", String(c === false && !(back && upTarget())));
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
    if (c === false && dir === "back") {   /* 기록 없이 연 화면 — 윗 칸 → Brainy 홈 */
      var up = upTarget();
      if (!up) { tip("홈 첫 화면이에요 — 뒤로 갈 곳이 없어요"); return; }
      if (up.hash) { location.replace(location.pathname + location.search + up.hash); return; }
      location.replace(up.href); return;   /* 바꿔 적기 — 홈에서 「뒤로」가 이 앱으로 되돌아오는 고리 없음 */
    }
    if (c === false) { tip("앞으로 갈 곳이 없어요 — 뒤로 갔다가 돌아올 때 써요"); return; }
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
  window.ANAV = { save: save, restore: restore, stop: stop /* 앱이 정한 칸으로 갈 때 — 보던 자리 되돌리기가 덮어쓰지 않게 */, state: state, mount: function () { var r = mountAll(), g = document.querySelector(".anav-line"); if (g && navTop) g.style.setProperty("--nav-top", navTop); paint(); guardSoon(); return r;   /* 자리 재기(guard)는 다음 그리기 직전 한 번만 — 여기서 바로 재면 그릴 때마다 화면 전체 배치를 두 번 셈 (2027-01-01) */ }, guard: guard, mini: function () { miniCheck(); return miniOn; } };
})();
