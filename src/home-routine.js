/* ---------- 🔁 오늘 루틴 — 개인 · 사업 · 채널 루틴의 계산만 (RTN, 2026-12-19 동욱 「루틴이라는 시스템도 정해 · 삶에서 반복적으로 진행해야 될 게 루틴이고 브레이닝홈에서 첫 체크 돼야 되는 일들」 · 「그냥 온라인으로 하면 안 돼?」).
   화면은 그리지 않는다 — 홈 오늘 탭 첫 카드(home-today.js routineSection)가 쓴다. node 에서도 돈다(tests/home/routine.cjs).

   저장 모양(맥 없이 웹에서 읽고 씀 — 새 서버 · 새 권한 · 새 로그인 없음, 이미 받는 컬렉션 marks · checks):
     marks/routines = { list: [{ id, title, scope: "personal"|"business"|"channel", owner: 사업명·채널명, days: [0~6 · 빈 배열 = 매일], paused: false | "YYYY-MM-DD", createdAt, time: "HH:MM" | "", times: ["HH:MM", …], when: 상황·타이밍 | "", whens: [상황, …], proj: 프로젝트 이름 | "", rec: 기록 칸 키 | "", goal: 목표 숫자(0 = 단순 체크), unit: 단위("회"|"세트"|…), poseEx: 운동 앱 운동 이름 | "" }], recSeeded, updatedAt }
     checks/<날짜>.routine = { <루틴 id>: "체크한 시각 ISO" }   ← 기존 기록(items · notes)과 같은 날짜 문서, 다른 칸
     checks/<날짜>.routineCount = { <루틴 id>: 오늘 센 수 }       ← 카운팅 루틴 · 운동 자세 앱(직접 · 카메라)이 함께 읽고 쓴다(앱 규칙 26)
     checks/<날짜>.routineSlots = { <루틴 id>: { <"t:HH:MM"|"w:상황">: 시각 ISO } } ← 시간대 · 상황이 2개 이상인 루틴의 개별 체크
   요일은 Date.getDay() 그대로(0 일 … 6 토). 쉬는 루틴은 오늘 목록에서 빠지고 「쉬는 루틴」에서 다시 켠다.
   기록 루틴(rec, 2026-12-19 동욱 「경건생활 · QnA · 운동 · 지출 · 스킨케어 그런 거 루틴으로 빼 · 어느 프로젝트 · 어느 시간에 할지 세팅 · 수정 삭제 버튼」):
     기본 기록 칸 하나를 루틴으로 — 체크 · 쓰기 칸은 그 기록 칸 그대로(checks/<날짜>.items[rec] · 볼트 반영 길 같음), 루틴은 요일 · 시간 · 상황 · 프로젝트 · 이름만 가진다.
     처음엔 REC_DEFAULT 다섯이 목록 앞에 들어 있고(recSeeded 없을 때만 — 한 번 저장하면 지운 것은 다시 안 생김), 지우면 기록 칸은 「그 밖의 기록」에 남는다. ---------- */
var RTN = (function () {
  var DOW = ["일", "월", "화", "수", "목", "금", "토"];
  var MAX_T = 60;   /* 이름 길이만 — 루틴 수 제한은 두지 않는다 (2026-12-19) */
  var MAX_SLOTS = 12;
  var REC_DEFAULT = [["worship", "경건생활"], ["qna", "QnA"], ["workout", "운동"], ["spend", "지출"], ["skin", "스킨케어"]];
  var WHEN_PRESETS = ["기상 후", "식사 전", "식사 후", "외출 전", "귀가 후", "취침 전"];
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function ymd(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function dowOf(date) { var p = String(date).split("-"); return new Date(+p[0], +p[1] - 1, +p[2]).getDay(); }
  function cleanTitle(s) { return String(s == null ? "" : s).replace(/\s+/g, " ").trim().slice(0, MAX_T); }
  function cleanDays(a) {
    var o = {}; (Array.isArray(a) ? a : []).forEach(function (x) { var n = +x; if (n >= 0 && n <= 6 && n === Math.floor(n)) o[n] = 1; });
    var d = Object.keys(o).map(Number).sort(function (a, b) { return a - b; });
    return d.length === 7 ? [] : d;   /* 일곱 요일 다 = 매일 */
  }
  /* 시간 "7:5" · "07:05" → "07:05", 아니면 "" (시간 안 정함) */
  function cleanTime(s) {
    var m = /^(\d{1,2}):(\d{1,2})$/.exec(String(s == null ? "" : s).trim());
    return m && +m[1] < 24 && +m[2] < 60 ? pad(+m[1]) + ":" + pad(+m[2]) : "";
  }
  /* 여러 시간대 — 배열 · 단일 문자열 모두 받아 중복 제거 후 시간 순 정렬 (2026-12-20 동욱) */
  function cleanTimes(a, single) {
    var raw = (Array.isArray(a) ? a : []).concat(single ? [single] : []), seen = {}, out = [];
    raw.forEach(function (x) { var t = cleanTime(x); if (t && !seen[t]) { seen[t] = 1; out.push(t); } });
    return out.sort().slice(0, MAX_SLOTS);
  }
  /* 상황 · 타이밍 ("식사 후" · "식사 전" 등 직접 기록, 2026-12-20 동욱) */
  function cleanWhen(s) { return String(s == null ? "" : s).replace(/\s+/g, " ").trim().slice(0, 40); }
  /* 여러 상황 — 배열 · 쉼표/가운뎃점 구분 문자열 모두 받아 순서 유지 · 중복 제거 */
  function cleanWhens(a, single) {
    var raw = [], pushParts = function (x) {
      String(x == null ? "" : x).split(/[,·]/).forEach(function (p) { var w = cleanWhen(p); if (w) raw.push(w); });
    };
    (Array.isArray(a) ? a : []).forEach(pushParts);
    if (single) pushParts(single);
    var seen = {}, out = [];
    raw.forEach(function (w) { var k = w.replace(/\s/g, "").toLowerCase(); if (!seen[k]) { seen[k] = 1; out.push(w); } });
    return out.slice(0, MAX_SLOTS);
  }
  function cleanProj(s) { return String(s == null ? "" : s).replace(/\s+/g, " ").trim().slice(0, 80); }
  function cleanRec(s) { s = String(s == null ? "" : s).trim(); return /^[a-z][a-z0-9_]{0,30}$/.test(s) ? s : ""; }
  function cleanGoal(v) { var n = Math.floor(+v || 0); return n > 0 && isFinite(n) ? Math.min(9999, n) : 0; }
  function cleanUnit(s, goal) { var u = String(s == null ? "" : s).replace(/\s+/g, " ").trim().slice(0, 10); return goal > 0 ? (u || "회") : u; }
  function cleanPoseEx(s) { return String(s == null ? "" : s).replace(/\s+/g, " ").trim().slice(0, 60); }
  /* 정확히 뭘 할지 — 줄바꿈은 살리고 앞뒤 공백만 정리 (2026-12-20 동욱) */
  function cleanWhat(s) { return String(s == null ? "" : s).replace(/\r\n?/g, "\n").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim().slice(0, 300); }
  function scopeOf(r) {
    return r && !r.rec && (r.scope === "business" || r.scope === "channel") ? r.scope : "personal";
  }
  function isHabit(r) { return !!r && !r.rec && scopeOf(r) === "personal"; }
  function area(r) {
    var scope = scopeOf(r);
    return { scope: scope, owner: scope === "personal" ? "" : cleanProj(r.owner).normalize("NFC") };
  }
  function sameArea(a, b) {
    return scopeOf(a) === scopeOf(b) && (scopeOf(a) === "personal" ||
      area(a).owner.replace(/\s/g, "").toLowerCase() === area(b).owner.replace(/\s/g, "").toLowerCase());
  }
  function item(id, title, days, paused, createdAt, time, proj, rec, when, goal, unit, poseEx, times, whens, what, source) {
    var g = rec ? 0 : cleanGoal(goal);
    var ts = Array.isArray(times) ? cleanTimes(times, time) : cleanTimes([], time);
    var ws = Array.isArray(whens) ? cleanWhens(whens, when) : cleanWhens([], when);
    var place = area(rec ? null : source);
    return { id: id, scope: place.scope, owner: place.owner, title: title, what: cleanWhat(what), days: days, paused: paused, createdAt: createdAt, time: ts[0] || "", times: ts, when: ws.join(" · "), whens: ws, proj: proj, rec: rec, goal: g, unit: rec ? "" : cleanUnit(unit, g), poseEx: rec || place.scope !== "personal" ? "" : cleanPoseEx(poseEx) };
  }
  /* 서버 문서 → 깨끗한 목록 (모양이 틀린 줄은 버리고, 같은 id · 같은 기록 칸은 처음 것 하나). recSeeded 가 없으면 기본 기록 루틴을 앞에 */
  function norm(doc) {
    var seen = {}, seenRec = {}, out = [];
    ((doc && Array.isArray(doc.list)) ? doc.list : []).forEach(function (r) {
      if (!r || typeof r !== "object") return;
      var id = String(r.id || "").trim(), t = cleanTitle(r.title), rec = cleanRec(r.rec);
      if (!id || !t || seen[id] || (rec && seenRec[rec])) return; seen[id] = 1; if (rec) seenRec[rec] = 1;
      var ts = Array.isArray(r.times) ? cleanTimes(r.times) : cleanTimes([], r.time);
      var ws = Array.isArray(r.whens) ? cleanWhens(r.whens) : cleanWhens([], r.when);
      out.push(item(id, t, cleanDays(r.days), typeof r.paused === "string" && r.paused ? r.paused : false, String(r.createdAt || ""), "", cleanProj(r.proj), rec, "", r.goal, r.unit, r.poseEx, ts, ws, r.what, r));
    });
    if (!(doc && doc.recSeeded)) out = REC_DEFAULT.filter(function (x) { return !seenRec[x[0]] && !seen["rec-" + x[0]]; }).map(function (x) { return item("rec-" + x[0], x[1], [], false, "", "", "", x[0], "", 0, "", "", [], [], ""); }).concat(out);
    return out;
  }
  function isDue(r, date) { return !!r && !r.paused && (!r.days.length || r.days.indexOf(dowOf(date)) >= 0); }
  /* 오늘 할 루틴 — 시간 정한 것이 가장 이른 시간 순으로 먼저, 안 정한 것은 목록 순서대로 뒤에 */
  function dueList(list, date) {
    return (list || []).map(function (r, i) { return { r: r, i: i }; }).filter(function (x) { return isDue(x.r, date); })
      .sort(function (a, b) { var ta = a.r.time || "99", tb = b.r.time || "99"; return ta < tb ? -1 : ta > tb ? 1 : a.i - b.i; }).map(function (x) { return x.r; });
  }
  function daysLabel(days) {
    var d = cleanDays(days), s = d.join(",");
    if (!d.length) return "매일";
    if (s === "1,2,3,4,5") return "평일";
    if (s === "0,6") return "주말";
    return d.slice().sort(function (a, b) { return ((a + 6) % 7) - ((b + 6) % 7); }).map(function (i) { return DOW[i]; }).join("·");   /* 월요일부터 */
  }
  function whenLabel(r) {
    var ts = r && Array.isArray(r.times) && r.times.length ? r.times.join(" · ") : (r && r.time) || "";
    var ws = r && Array.isArray(r.whens) && r.whens.length ? r.whens.join(" · ") : (r && r.when) || "";
    return [ts, ws].filter(Boolean).join(" · ");
  }
  /* 루틴의 시간 · 상황 슬롯 목록 — 2개 이상이면 하루에 슬롯마다 따로 체크할 수 있다 */
  function slotsOf(r) {
    if (!r) return [];
    var ts = Array.isArray(r.times) ? r.times : (r.time ? [r.time] : []);
    var ws = Array.isArray(r.whens) ? r.whens : (r.when ? [r.when] : []);
    return ts.map(function (t) { return { k: "t:" + t, kind: "time", v: t, label: "⏰ " + t }; })
      .concat(ws.map(function (w) { return { k: "w:" + w, kind: "when", v: w, label: "📌 " + w }; }));
  }
  function slotState(r, slotsMap) {
    var slots = slotsOf(r), raw = (slotsMap && slotsMap[r.id]) || {};
    var doneN = slots.filter(function (s) { return !!raw[s.k]; }).length;
    return { slots: slots, doneN: doneN, total: slots.length, allDone: slots.length > 0 && doneN >= slots.length, map: raw };
  }
  function toggleSlot(day, r, slotKey, at) {
    var slots = slotsOf(r), all = Object.assign({}, (day && day.routineSlots) || {});
    var cur = Object.assign({}, all[r.id] || {});
    if (cur[slotKey]) delete cur[slotKey]; else cur[slotKey] = at;
    var valid = {}; slots.forEach(function (s) { if (cur[s.k]) valid[s.k] = cur[s.k]; });
    if (Object.keys(valid).length) all[r.id] = valid; else delete all[r.id];
    var doneN = slots.filter(function (s) { return !!valid[s.k]; }).length, done = slots.length > 0 && doneN >= slots.length;
    var map = Object.assign({}, (day && day.routine) || {});
    if (done) map[r.id] = map[r.id] || at; else delete map[r.id];
    return { routine: map, routineSlots: all, doneN: doneN, total: slots.length, done: done };
  }
  function toggleAllSlots(day, r, at) {
    var st = slotState(r, day && day.routineSlots), all = Object.assign({}, (day && day.routineSlots) || {}), map = Object.assign({}, (day && day.routine) || {});
    if (st.allDone) { delete all[r.id]; delete map[r.id]; return { routine: map, routineSlots: all, doneN: 0, total: st.total, done: false }; }
    var next = {}; st.slots.forEach(function (s) { next[s.k] = st.map[s.k] || at; });
    all[r.id] = next; map[r.id] = map[r.id] || at;
    return { routine: map, routineSlots: all, doneN: st.total, total: st.total, done: true };
  }
  function newId(now) { return "r" + now.getTime().toString(36) + Math.floor(Math.random() * 1296).toString(36); }
  /* 바꾸기 — 모두 새 목록을 돌려주고(원래 목록은 그대로) 안 되면 { err } */
  function key(s) { return cleanTitle(s).replace(/\s/g, "").toLowerCase(); }
  /* reserved = 기본 기록 칸 이름들(예배 · QnA …) — 같은 이름의 루틴을 또 만들지 않게 */
  function clash(list, t, reserved, place) {
    if (place.scope !== "personal" && !place.owner) return place.scope === "channel" ? "채널 이름을 써 주세요" : "사업 이름을 써 주세요";
    var k = key(t);
    if (place.scope === "personal" && (reserved || []).some(function (x) { return key(x) === k; })) return "「" + t + "」은 위 기본 기록에 이미 있어요";
    var same = (list || []).filter(function (r) { return sameArea(r, place) && key(r.title) === k; })[0];
    if (same) return same.paused ? "「" + same.title + "」은 쉬는 중이에요 — 쉬는 루틴에서 다시 켜 주세요" : "「" + same.title + "」은 이미 있어요";
    return "";
  }
  /* opt = { time, times, when, whens, proj, rec, goal, unit, poseEx } — rec 이 있으면 그 기록 칸을 루틴으로(기본 기록 이름 막기는 건너뜀, 같은 기록 칸 루틴은 하나만) */
  function add(list, title, days, now, reserved, opt) {
    var t = cleanTitle(title), o = opt || {}, rec = cleanRec(o.rec); list = list || [];
    if (!t) return { err: "루틴 이름을 써 주세요" };
    var same = rec && list.filter(function (r) { return r.rec === rec; })[0];
    if (same) return { err: "「" + same.title + "」은 이미 루틴에 있어요" + (same.paused ? " — 쉬는 루틴에서 다시 켜 주세요" : "") };
    var c = clash(list, t, rec ? [] : reserved, area(rec ? null : o)); if (c) return { err: c };
    now = now || new Date();
    var id = newId(now), base = id, n = 0, used = {};
    list.forEach(function (x) { used[x.id] = 1; });
    while (used[id]) id = base + "-" + (++n);   /* 같은 밀리초 · 같은 난수로 겹치면 목록에 없는 id 가 될 때까지 접미사 */
    var r = item(id, t, cleanDays(days), false, now.toISOString(), o.time, cleanProj(o.proj), rec, o.when, o.goal, o.unit, o.poseEx, o.times, o.whens, o.what, o);
    return { list: list.concat([r]), item: r };
  }
  /* 고치기 — 이름 · 할 일(what) · 요일 · 시간(들) · 상황(들) · 프로젝트 · 목표 · 단위 · 연결 운동 한 번에(f 에 없는 칸은 그대로). 이름이 다른 루틴 · reserved 와 겹치면 거절 */
  function update(list, id, f, reserved) {
    var cur = (list || []).filter(function (r) { return r.id === id; })[0];
    if (!cur) return { err: "그 루틴을 찾지 못했어요 — 다른 기기에서 바뀌었을 수 있어요" };
    var t = f.title != null ? cleanTitle(f.title) : cur.title;
    if (!t) return { err: "루틴 이름을 써 주세요" };
    var place = area({ rec: cur.rec, scope: f.scope == null ? cur.scope : f.scope, owner: f.owner == null ? cur.owner : f.owner });
    if (key(t) !== key(cur.title) || !sameArea(cur, place)) {
      var c = clash(list.filter(function (r) { return r.id !== id; }), t, reserved, place);
      if (c) return { err: c };
    }
    var res = patch(list, id, function (r) {
      r.title = t; r.scope = place.scope; r.owner = place.owner;
      if (f.what != null) r.what = cleanWhat(f.what);
      if (f.days != null) r.days = cleanDays(f.days);
      if (f.times != null || f.time != null) { r.times = cleanTimes(f.times != null ? f.times : [], f.time); r.time = r.times[0] || ""; }
      if (f.whens != null || f.when != null) { r.whens = cleanWhens(f.whens != null ? f.whens : [], f.when); r.when = r.whens.join(" · "); }
      if (f.proj != null) r.proj = cleanProj(f.proj);
      if (!r.rec) {
        if (f.goal != null) r.goal = cleanGoal(f.goal);
        if (f.unit != null || f.goal != null) r.unit = cleanUnit(f.unit != null ? f.unit : r.unit, r.goal);
        if (place.scope !== "personal") r.poseEx = "";
        else if (f.poseEx != null) r.poseEx = cleanPoseEx(f.poseEx);
      }
    });
    if (res.list) res.item = res.list.filter(function (r) { return r.id === id; })[0];
    return res;
  }
  /* 지우기 — 지운 줄과 자리를 돌려줘 되돌리기(restore)에 쓴다. 그날 체크 기록(checks)은 건드리지 않는다 */
  function remove(list, id) {
    var i = -1; (list || []).forEach(function (r, j) { if (r.id === id) i = j; });
    if (i < 0) return { err: "그 루틴을 찾지 못했어요 — 다른 기기에서 바뀌었을 수 있어요" };
    var out = list.slice(); var gone = out.splice(i, 1)[0];
    return { list: out, item: gone, index: i };
  }
  function restore(list, it, index) {
    list = list || [];
    if (!it || list.some(function (r) { return r.id === it.id || (it.rec && r.rec === it.rec); })) return { err: "이미 다시 들어 있어요" };
    var out = list.slice(); out.splice(Math.max(0, Math.min(index == null ? out.length : index, out.length)), 0, it);
    return { list: out, item: it };
  }
  function patch(list, id, fn) {
    var hit = false, out = (list || []).map(function (r) { if (r.id !== id) return r; hit = true; var c = JSON.parse(JSON.stringify(r)); fn(c); return c; });
    return hit ? { list: out } : { err: "그 루틴을 찾지 못했어요 — 다른 기기에서 바뀌었을 수 있어요" };
  }
  function pause(list, id, date) { return patch(list, id, function (r) { r.paused = date; }); }
  function resume(list, id) { return patch(list, id, function (r) { r.paused = false; }); }
  /* 그날 체크 칸 { id: 시각 } — 켜고 끄기. 원래 칸은 그대로 */
  function toggle(map, id, at) { var m = Object.assign({}, map || {}); if (m[id]) delete m[id]; else m[id] = at; return m; }
  /* 오늘 센 수(checks/<날짜>.routineCount) 읽기 · 바꾸기 · 더하기 — 목표가 있으면 목표 이상일 때 routine 체크도 같이 켜고, 모자라면 푼다 */
  function countOf(counts, id) { var n = counts && counts[id]; return typeof n === "number" && isFinite(n) && n > 0 ? Math.floor(n) : 0; }
  function setCount(day, r, val, at) {
    var n = Math.max(0, Math.min(9999, Math.floor(+val || 0)));
    var counts = Object.assign({}, (day && day.routineCount) || {});
    var map = Object.assign({}, (day && day.routine) || {});
    if (n > 0) counts[r.id] = n; else delete counts[r.id];
    if (r.goal > 0) { if (n >= r.goal) map[r.id] = map[r.id] || at; else delete map[r.id]; }
    else if (n > 0) map[r.id] = map[r.id] || at;
    return { routine: map, routineCount: counts, count: n, done: isDone(r, map, day && day.items, counts) };
  }
  function addCount(day, r, delta, at) { return setCount(day, r, countOf(day && day.routineCount, r.id) + Math.floor(+delta || 0), at); }
  /* 운동 자세 앱에서 한 세트를 끝냈을 때 루틴에 더할 수 — 단위가 「세트」면 1, 나머지는 센 횟수 */
  function poseDelta(r, reps) { return r && r.unit === "세트" ? 1 : Math.max(1, Math.floor(+reps || 0)); }
  function matchPose(list, exName) {
    var k = key(exName); if (!k) return [];
    return (list || []).filter(function (r) { return isHabit(r) && !r.paused && r.poseEx && key(r.poseEx) === k; });
  }
  /* 한 날짜에 화면을 연 채 자정을 넘기면 그 날짜에는 더 쓰지 않는다 — 열어 둔 날(openDay)이 지금 날짜와 같을 때만 */
  function sameDay(openDay, now) { return openDay === ymd(now || new Date()); }
  /* 진행 수 — 내 루틴은 목표가 있으면 count >= goal, 슬롯 2개 이상이면 슬롯 전체 완료, 아니면 그날 routine 칸, 기록 루틴은 items[rec] */
  function isDone(r, map, items, counts, slotsMap) {
    if (r.rec) return !!(items || {})[r.rec];
    if (r.goal > 0) return countOf(counts, r.id) >= r.goal;
    if (slotsMap && slotsOf(r).length >= 2) return slotState(r, slotsMap).allDone;
    return !!(map || {})[r.id];
  }
  function progress(list, date, map, items, counts, slotsMap) {
    var due = dueList(list, date);
    return { total: due.length, done: due.filter(function (r) { return isDone(r, map, items, counts, slotsMap); }).length };
  }
  function toDoc(list, now) { return { list: JSON.parse(JSON.stringify(list || [])), recSeeded: true, updatedAt: (now || new Date()).toISOString() }; }
  return { scopeOf: scopeOf, isHabit: isHabit, DOW: DOW, REC_DEFAULT: REC_DEFAULT, WHEN_PRESETS: WHEN_PRESETS, ymd: ymd, dowOf: dowOf, norm: norm, isDue: isDue, dueList: dueList, daysLabel: daysLabel, whenLabel: whenLabel,
    slotsOf: slotsOf, slotState: slotState, toggleSlot: toggleSlot, toggleAllSlots: toggleAllSlots,
    cleanDays: cleanDays, cleanTime: cleanTime, cleanTimes: cleanTimes, cleanWhen: cleanWhen, cleanWhens: cleanWhens, cleanWhat: cleanWhat, cleanGoal: cleanGoal, cleanUnit: cleanUnit, cleanPoseEx: cleanPoseEx,
    add: add, update: update, remove: remove, restore: restore, pause: pause, resume: resume, toggle: toggle, countOf: countOf, setCount: setCount, addCount: addCount, poseDelta: poseDelta, matchPose: matchPose,
    sameDay: sameDay, isDone: isDone, progress: progress, toDoc: toDoc };
})();
if (typeof module !== "undefined" && module.exports) module.exports = RTN;
