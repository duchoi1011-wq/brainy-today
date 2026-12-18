/* ───────── ✨ 로컬 앱의 「쉬운 말로」 받침 — 편집 믹서 · 촬영실 · 검증 대시보드 (pick-local.js · PICK_LOCAL · 2026-12-19)
   웹앱 공통 learn-note.js(고른 글 줄) · pick-rewrite.js(✨ 바꿔 보기)를 고치지 않고 그대로 쓰고, 웹 받침(shim)이 주던 두 가지만 이 맥 안에서 준다.
   · db — 바꾼 곳(px.edit/<id>)만. 브라우저 localStorage 「px.local.<앱>」 한 곳에 둔다(다른 기기 · 다른 브라우저와는 나누지 않음).
     자리 열쇠 pk = 앱|화면|자료 (아래 PX_PAGE). 같은 서버의 다른 창(믹서 ↔ 촬영실)이 고치면 storage 알림으로 다시 받는다.
     학습 노트(pl.edit) · 단어장(vo.in) 같은 다른 문서는 받지 않는다 — 그 단추는 pick-local.css 가 숨긴다.
   · sample — 서버 POST /api/pick-ai (mac/pick_local.py: 같은 출처 · 크기 제한 · 도구 없는 구독 AI 한 번). 새로고침 뒤 이어 받기는 없다(watch → 「다시 만들어 주세요」).
   · 서버 GET /pick-local.js 가 이 파일 + common.js + learn-note.js + pick-rewrite.js + CSS 를 하나로 내준다. 두 공통 파일은 함수 안에서 돌려
     window.claude 를 남기지 않는다 — 대화창(brainy-chat.js) · AI 선택(ai-engine.js)이 웹 받침이 있다고 착각하지 않게.
   · 로컬에서 되는 것: 「✨ 쉬운 말로」 → 바꾼 칸 안에서 다시 골라 「다시 쉽게」 · 저장 · ↩ 되돌리기 · 원문 보기 · 🗑 원문으로. 학습 노트 · 단어장 · 표 · 그림은 숨긴다.
   · 앱이 할 일: BRAINY_APP 을 정한 뒤 <script src="/pick-local.js"> 하나 · 읽는 본문에 data-learnpick(편집칸 · 대본 원본 · 단추 줄에는 달지 않는다) ·
     window.PICK_LOCAL_PAGE = () => "화면|자료" (자료를 아직 모르면 null — 그동안 화면 본문은 끼우지도 만들지도 않는다).
     창(dialog) · 접는 칸처럼 떴다 사라지는 읽는 본문은 data-pxscope="자료 열쇠"(pick-rewrite.js) — 그 칸이 보일 때만 그 칸 것을 끼우고, 안 보이면 「자리 못 찾은 곳」에도 안 넣는다.
     옆 Brainy 대화 답(.bc-ai)은 PX 가 따로(앱|bc + 답 표지) 맞춘다. */
var PICK_LOCAL = (function () {
  var APP = (window.BRAINY_APP || {}).key || "app", KEY = "px.local." + APP, MAX_DOCS = 300, URL_AI = "/api/pick-ai";
  var subs = [], tick = 0;

  /* ── db: px.edit 한 모음 · localStorage ── */
  function readAll() { try { var o = JSON.parse(localStorage.getItem(KEY) || "{}"); return o && typeof o === "object" && !Array.isArray(o) ? o : {}; } catch (x) { return {}; } }
  function writeAll(o) { localStorage.setItem(KEY, JSON.stringify(o)); }   // 꽉 차면 던진다 → set 이 실패로 돌려 PX 가 전 값으로 되돌린다
  function copy(v) { return JSON.parse(JSON.stringify(v)); }
  function snap() { var all = readAll(); return { docs: Object.keys(all).map(function (id) { var d = all[id]; return { id: id, exists: true, data: function () { return copy(d); } }; }) }; }
  function notify() { tick = 0; var s = snap(); subs.slice().forEach(function (f) { try { f(s); } catch (x) {} }); }
  function later() { if (!tick) tick = setTimeout(notify, 0); }
  function idOf(path) {
    var m = /^px\.edit\/([A-Za-z0-9_-]{1,120})$/.exec(String(path || ""));
    if (!m) throw new Error("이 앱에서는 바꾼 곳 기록만 저장해요");
    return m[1];
  }
  function trim(all, keep) {   // 오래된 것부터 MAX_DOCS 개까지만 — 지금 쓰는 문서는 남긴다
    var ids = Object.keys(all); if (ids.length <= MAX_DOCS) return;
    ids.filter(function (id) { return id !== keep; }).sort(function (a, b) { return String(all[a].upd || all[a].at || "").localeCompare(String(all[b].upd || all[b].at || "")); })
      .slice(0, ids.length - MAX_DOCS).forEach(function (id) { delete all[id]; });
  }
  var db = {
    collection: function (name) {
      return { onSnapshot: function (cb, err) {
        if (name !== "px.edit") { if (err) setTimeout(function () { err(new Error("이 앱에서는 바꾼 곳 기록만 받아요")); }, 0); return function () {}; }
        subs.push(cb); setTimeout(function () { if (subs.indexOf(cb) >= 0) { try { cb(snap()); } catch (x) {} } }, 0);
        return function () { subs = subs.filter(function (f) { return f !== cb; }); };
      } };
    },
    doc: function (path) {
      return {
        set: function (data) {
          return new Promise(function (ok, no) {
            try {
              var id = idOf(path), all = readAll();
              all[id] = copy(data || {}); trim(all, id); writeAll(all); later(); ok();
            } catch (x) { no(x); }
          });
        },
        delete: function () {
          return new Promise(function (ok, no) {
            try { var id = idOf(path), all = readAll(); delete all[id]; writeAll(all); later(); ok(); } catch (x) { no(x); }
          });
        }
      };
    }
  };
  window.addEventListener("storage", function (e) { if (e.key === KEY) later(); });   // 같은 서버의 다른 창

  /* ── sample: 이 맥 서버에 한 번 묻기 ── */
  function err(m, code) { var e = new Error(m); if (code) e.code = code; return e; }
  var sample = {
    json: function (prompt, o) {
      o = o || {};
      try { if (o.onId) o.onId("loc-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)); } catch (x) {}   // 새로고침하면 watch 가 「다시 만들어 주세요」로 끝낸다
      return fetch(URL_AI, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt: String(prompt || "") }), cache: "no-store", credentials: "same-origin", signal: o.signal })
        .then(function (r) {
          return r.json().then(function (j) { return j || {}; }, function () { return {}; }).then(function (j) {
            if (!r.ok || !j.json || typeof j.json !== "object") throw err(j.error || "맥 AI가 답하지 않았어요 (" + r.status + ")");
            return j.json;
          });
        }, function (x) {
          if (x && x.name === "AbortError") throw err("멈췄어요", "cancelled");
          throw err("맥의 앱 서버에 닿지 않았어요(맥에서 앱이 켜져 있는지 봐 주세요)");
        });
    },
    watch: function () { return Promise.reject(err("새로고침해서 이어 받지 못했어요", "gone")); }
  };
  var claude = { use: function (k) { return Promise.resolve(k === "db" ? db : k === "sample" ? sample : null); } };

  /* ── 자리 열쇠 — 앱의 PICK_LOCAL_PAGE() (창 · 접는 칸은 data-pxscope 가 먼저) ── */
  if (typeof window.PX_PAGE !== "function") window.PX_PAGE = function () {
    var f = window.PICK_LOCAL_PAGE;
    if (typeof f !== "function") return APP + "|" + location.pathname + (location.hash || "#");
    try { var k = f(); return k ? APP + "|" + k : null; } catch (x) { return null; }
  };
  document.addEventListener("selectionchange", function () {   // 고른 글 줄 이름표 — 로컬에서는 「쉬운 말로」만 뜬다
    setTimeout(function () { var b = document.querySelector(".ln-pickbar"); if (b) b.setAttribute("aria-label", "고른 글 쉬운 말로 바꾸기"); }, 200);
  });

  function style(css) { if (document.querySelector("style[data-pick-local]")) return; var s = document.createElement("style"); s.setAttribute("data-pick-local", ""); s.textContent = css; document.head.appendChild(s); }
  return { claude: claude, style: style, app: APP, key: KEY };
})();
