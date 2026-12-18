/* ---------- 🔁 오늘 루틴 — 내 생활 루틴의 계산만 (RTN, 2026-12-19 동욱 「루틴이라는 시스템도 정해 · 삶에서 반복적으로 진행해야 될 게 루틴이고 브레이닝홈에서 첫 체크 돼야 되는 일들」 · 「그냥 온라인으로 하면 안 돼?」).
   화면은 그리지 않는다 — 홈 오늘 탭 첫 카드(home-today.js routineSection)가 쓴다. node 에서도 돈다(tests/home/routine.cjs).

   저장 모양(맥 없이 웹에서 읽고 씀 — 새 서버 · 새 권한 · 새 로그인 없음, 이미 받는 컬렉션 marks · checks):
     marks/routines = { list: [{ id, title, days: [0~6 · 빈 배열 = 매일], paused: false | "YYYY-MM-DD", createdAt }], updatedAt }
     checks/<날짜>.routine = { <루틴 id>: "체크한 시각 ISO" }   ← 기존 7개 기록(items · notes)과 같은 날짜 문서, 다른 칸
   요일은 Date.getDay() 그대로(0 일 … 6 토). 쉬는 루틴은 오늘 목록에서 빠지고 「쉬는 루틴」에서 다시 켠다. ---------- */
var RTN = (function () {
  var DOW = ["일", "월", "화", "수", "목", "금", "토"];
  var MAX_T = 60;   /* 이름 길이만 — 루틴 수 제한은 두지 않는다 (2026-12-19) */
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function ymd(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function dowOf(date) { var p = String(date).split("-"); return new Date(+p[0], +p[1] - 1, +p[2]).getDay(); }
  function cleanTitle(s) { return String(s == null ? "" : s).replace(/\s+/g, " ").trim().slice(0, MAX_T); }
  function cleanDays(a) {
    var o = {}; (Array.isArray(a) ? a : []).forEach(function (x) { var n = +x; if (n >= 0 && n <= 6 && n === Math.floor(n)) o[n] = 1; });
    var d = Object.keys(o).map(Number).sort(function (a, b) { return a - b; });
    return d.length === 7 ? [] : d;   /* 일곱 요일 다 = 매일 */
  }
  /* 서버 문서 → 깨끗한 목록 (모양이 틀린 줄은 버리고, 같은 id 는 처음 것 하나) */
  function norm(doc) {
    var seen = {}, out = [];
    ((doc && Array.isArray(doc.list)) ? doc.list : []).forEach(function (r) {
      if (!r || typeof r !== "object") return;
      var id = String(r.id || "").trim(), t = cleanTitle(r.title);
      if (!id || !t || seen[id]) return; seen[id] = 1;
      out.push({ id: id, title: t, days: cleanDays(r.days), paused: typeof r.paused === "string" && r.paused ? r.paused : false, createdAt: String(r.createdAt || "") });
    });
    return out;
  }
  function isDue(r, date) { return !!r && !r.paused && (!r.days.length || r.days.indexOf(dowOf(date)) >= 0); }
  function dueList(list, date) { return (list || []).filter(function (r) { return isDue(r, date); }); }
  function daysLabel(days) {
    var d = cleanDays(days), s = d.join(",");
    if (!d.length) return "매일";
    if (s === "1,2,3,4,5") return "평일";
    if (s === "0,6") return "주말";
    return d.slice().sort(function (a, b) { return ((a + 6) % 7) - ((b + 6) % 7); }).map(function (i) { return DOW[i]; }).join("·");   /* 월요일부터 */
  }
  function newId(now) { return "r" + now.getTime().toString(36) + Math.floor(Math.random() * 1296).toString(36); }
  /* 바꾸기 — 모두 새 목록을 돌려주고(원래 목록은 그대로) 안 되면 { err } */
  function key(s) { return cleanTitle(s).replace(/\s/g, "").toLowerCase(); }
  /* reserved = 기본 기록 칸 이름들(예배 · QnA …) — 같은 이름의 루틴을 또 만들지 않게 */
  function clash(list, t, reserved) {
    var k = key(t);
    if ((reserved || []).some(function (x) { return key(x) === k; })) return "「" + t + "」은 위 기본 기록에 이미 있어요";
    var same = (list || []).filter(function (r) { return key(r.title) === k; })[0];
    if (same) return same.paused ? "「" + same.title + "」은 쉬는 중이에요 — 쉬는 루틴에서 다시 켜 주세요" : "「" + same.title + "」은 이미 있어요";
    return "";
  }
  function add(list, title, days, now, reserved) {
    var t = cleanTitle(title); list = list || [];
    if (!t) return { err: "루틴 이름을 써 주세요" };
    var c = clash(list, t, reserved); if (c) return { err: c };
    now = now || new Date();
    var id = newId(now), base = id, n = 0, used = {};
    list.forEach(function (x) { used[x.id] = 1; });
    while (used[id]) id = base + "-" + (++n);   /* 같은 밀리초 · 같은 난수로 겹치면 목록에 없는 id 가 될 때까지 접미사 */
    var r = { id: id, title: t, days: cleanDays(days), paused: false, createdAt: now.toISOString() };
    return { list: list.concat([r]), item: r };
  }
  function patch(list, id, fn) {
    var hit = false, out = (list || []).map(function (r) { if (r.id !== id) return r; hit = true; var c = JSON.parse(JSON.stringify(r)); fn(c); return c; });
    return hit ? { list: out } : { err: "그 루틴을 찾지 못했어요 — 다른 기기에서 바뀌었을 수 있어요" };
  }
  function setDays(list, id, days) { return patch(list, id, function (r) { r.days = cleanDays(days); }); }
  function pause(list, id, date) { return patch(list, id, function (r) { r.paused = date; }); }
  function resume(list, id) { return patch(list, id, function (r) { r.paused = false; }); }
  /* 그날 체크 칸 { id: 시각 } — 켜고 끄기. 원래 칸은 그대로 */
  function toggle(map, id, at) { var m = Object.assign({}, map || {}); if (m[id]) delete m[id]; else m[id] = at; return m; }
  /* 한 날짜에 화면을 연 채 자정을 넘기면 그 날짜에는 더 쓰지 않는다 — 열어 둔 날(openDay)이 지금 날짜와 같을 때만 */
  function sameDay(openDay, now) { return openDay === ymd(now || new Date()); }
  function progress(list, date, map) {
    var due = dueList(list, date), m = map || {};
    return { total: due.length, done: due.filter(function (r) { return !!m[r.id]; }).length };
  }
  function toDoc(list, now) { return { list: JSON.parse(JSON.stringify(list || [])), updatedAt: (now || new Date()).toISOString() }; }
  return { DOW: DOW, ymd: ymd, dowOf: dowOf, norm: norm, isDue: isDue, dueList: dueList, daysLabel: daysLabel, cleanDays: cleanDays,
    add: add, setDays: setDays, pause: pause, resume: resume, toggle: toggle, sameDay: sameDay, progress: progress, toDoc: toDoc };
})();
if (typeof module !== "undefined" && module.exports) module.exports = RTN;
