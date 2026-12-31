/* 🔢 운동 카운팅 세션 · 세트 기록 — 운동 자세 「카운팅」(pose-go.js)과 Brainy 홈 「바로 세기」(home-wocount.js)가 같이 쓴다 (2026-12-27 동욱 「브레인 홈에서도 진행을 할 수 있게」).
   · 세션 = 이 기기 localStorage ps.go (두 앱이 같은 주소 아래라 같은 칸) — 홈에서 세던 것을 운동 자세 앱 카메라로 이어 세고, 반대도 된다.
     { v:1, date, name, src(불러온 저장 루틴 id), items:[{ id, key(홈 기록 이름), ex · form(운동 자세 운동 · 자세 — 있으면 카메라), sets, reps(0 = 자유), kg }],
       run:{ at, cur, count, cam:[], done:{ 줄id:[{sid,rep,kg,at}] }, hist:[{id,sid,key,rep,kg,cam,day}], phase:"count"|"rest"|"end", restEnd, next, pend, rang }, rest, view }
   · 세트 한 번 = 날짜 문서 checks/<날짜> 에 applySet 한 번 — notes.workout 한 세트(번호표 sid) · items.workout · 연결된 습관 루틴 카운트(psRt) · 번호표 표(psGo).
     같은 번호표가 psGo 에 있으면 아무것도 안 바꾸고 dup — 저장 중 꺼지거나 다시 눌러도 두 번 들어가지 않는다.
   · drop = 「방금 세트 취소」 · 「세트 빼기」 — 번호표를 주면 그 세트만(같은 중량 · 횟수의 다른 세트는 안 뺌), 그 세트로 올린 습관 카운트 · 번호표도 같이 내린다.
   계산만 — 화면 · 저장은 각 앱. node 에서도 돈다(tests/home/wocount.cjs). */
var WOGO = (function () {
  var KEY = "ps.go", REST = [15, 600], MAX_SETS = 20;
  function blank(day) { return { v: 1, date: day, name: "", src: "", items: [], run: null, rest: 60, view: "" }; }
  function norm(g, day) { return g && g.v === 1 && Array.isArray(g.items) ? Object.assign(blank(day), g) : blank(day); }
  function clampSets(v) { return Math.min(MAX_SETS, Math.max(1, Math.round(+v) || 3)); }
  function clampReps(v) { var n = Math.round(+v); return n >= 1 ? Math.min(999, n) : 0; }   /* 0 = 목표 없음(자유 카운트) */
  function clampKg(v) { var k = Math.round((+v || 0) * 10) / 10; return k > 0 ? Math.min(500, k) : 0; }
  function item(id, key, o) { o = o || {}; return { id: id, key: key, ex: o.ex || "", form: o.ex ? o.form || "" : "", sets: clampSets(o.sets), reps: clampReps(o.reps), kg: clampKg(o.kg) }; }
  function itemOf(g, id) { for (var i = 0; i < g.items.length; i++) if (g.items[i].id === id) return g.items[i]; return null; }
  function doneOf(g, id) { return (g.run && g.run.done[id]) || []; }
  /* 다음에 셀 줄 — id 의 남은 세트 → 그 뒤 줄 → 앞 줄(남은 세트가 있는 것). 없으면 null */
  function next(g, id) {
    var I = g.items, k = -1, j, left = function (x) { return doneOf(g, x.id).length < x.sets; };
    if (id) for (j = 0; j < I.length; j++) if (I[j].id === id) { k = j; break; }
    if (k >= 0 && left(I[k])) return I[k].id;
    for (j = 1; j <= I.length; j++) { var x = I[(Math.max(k, -1) + j + I.length) % I.length]; if (x && x.id !== id && left(x)) return x.id; }
    return null;
  }
  /* 남은 세트 — 줄마다 목표 − 끝낸 세트(0 아래로 안 감)의 합 */
  function left(g) { return g.items.reduce(function (a, x) { return a + Math.max(0, x.sets - doneOf(g, x.id).length); }, 0); }
  /* 목표 세트 바꾸기 — 시작 전 · 세는 중 · 쉬는 중 모두 (2026-12-27 동욱 「세트 숫자도 수정 진행되게」).
     끝낸 세트 · 지금 세는 숫자 · 저장 대기 세트는 그대로, 목표만 바꾼다. 끝낸 세트보다 적게는 못 줄인다(최소 1).
     쉬는 중이면 「다음」을 다시 고른다(늘리면 같은 운동 한 세트 더, 줄이면 다음 운동). 돌려줌 = 실제로 정한 세트 수(못 찾으면 0) */
  function setSets(g, id, n) {
    var it = itemOf(g, id); if (!it) return 0;
    var v = Math.round(+n); if (!(v >= 1)) return it.sets;
    it.sets = Math.min(MAX_SETS, Math.max(v, doneOf(g, id).length, 1));
    var r = g.run;
    if (r && r.phase === "rest") { var h = r.hist[r.hist.length - 1]; r.next = next(g, h && itemOf(g, h.id) ? h.id : null); }
    return it.sets;
  }
  function move(r, id) { r.cur = id; r.count = 0; r.cam = []; r.phase = "count"; r.restEnd = 0; r.rang = 0; }
  function start(g, day, iso) {
    if (!g.items.length) return false;
    g.run = { at: iso, cur: "", count: 0, cam: [], done: {}, hist: [], phase: "count", restEnd: 0, next: null, pend: null };
    g.date = day; g.view = ""; move(g.run, next(g, null) || g.items[0].id); return true;
  }
  /* 세트 하나 끝 — P = { sid, id(줄), key, rep, kg, cam:[], at } · 같은 번호표는 한 번만 센다 · 쉬는 시간으로 */
  function markDone(g, P, day, nowMs) {
    var r = g.run; if (!r) return;
    if (!doneOf(g, P.id).some(function (x) { return x.sid === P.sid; })) r.done[P.id] = doneOf(g, P.id).concat([{ sid: P.sid, rep: P.rep, kg: P.kg, at: P.at }]);
    if (!r.hist.some(function (x) { return x.sid === P.sid; })) r.hist.push({ id: P.id, sid: P.sid, key: P.key, rep: P.rep, kg: P.kg, cam: P.cam && P.cam.length ? 1 : 0, day: day });
    r.pend = null; r.count = 0; r.cam = []; r.next = next(g, P.id); r.phase = "rest"; r.restEnd = nowMs + g.rest * 1000; r.rang = 0;
  }
  /* 방금 세트 취소 뒤 — 세션에서 그 세트를 내리고 다시 세는 화면으로 */
  function unmark(g, h) {
    var r = g.run; if (!r) return;
    r.hist = r.hist.filter(function (x) { return x.sid !== h.sid; }); r.done[h.id] = doneOf(g, h.id).filter(function (x) { return x.sid !== h.sid; });
    if (itemOf(g, h.id)) { move(r, h.id); r.count = h.rep; } else { var nx = next(g, null); if (nx) move(r, nx); else r.phase = "end"; }
  }
  function hm(d) { return (d.getHours() < 10 ? "0" : "") + d.getHours() + ":" + (d.getMinutes() < 10 ? "0" : "") + d.getMinutes(); }
  /* 날짜 문서 b 에 세트 하나 — o = { ex, kg, rep, sid, at(시:분) } · rt = 연결된 습관 루틴(없으면 null) · iso = 지금 시각.
     돌려줌 { dup } 또는 { dup:false, rt:{ rtTitle, count, goal, unit, done } | null } */
  function applySet(b, o, rt, iso) {
    var ex = WOLOG.name(o.ex), kg = +o.kg || 0, rep = +o.rep, at = o.at || hm(new Date(iso)), sid = o.sid ? String(o.sid) : "";
    if (sid && Array.isArray(b.psGo) && b.psGo.some(function (x) { return x && x.sid === sid; })) return { dup: true };
    b.items = b.items || {}; b.notes = b.notes || {};
    var e = { ex: ex, kg: kg, rep: rep, at: at }; if (sid) e.sid = sid;
    b.notes.workout = WOLOG.append(b.notes.workout, e);
    b.items.workout = true;
    var rtRes = null;
    if (typeof RTN !== "undefined" && RTN.isHabit(rt)) {
      var delta = RTN.poseDelta(rt, rep), c = RTN.addCount(b, rt, delta, iso);
      b.routine = c.routine; b.routineCount = c.routineCount;
      rtRes = { rtTitle: rt.title, count: c.count, goal: rt.goal, unit: rt.unit || "회", done: c.done };
      /* 이 세트로 올린 카운트 표 — 「세트 빼기」가 같은 세트를 찾아 카운트를 같이 내린다 (오래된 것부터 버림, 최대 100) */
      var q = { ex: ex, kg: kg, rep: rep, at: at, rt: rt.id, d: delta }; if (sid) q.sid = sid;
      b.psRt = (Array.isArray(b.psRt) ? b.psRt : []).concat([q]).slice(-100);
    }
    if (sid) b.psGo = (Array.isArray(b.psGo) ? b.psGo : []).concat([{ sid: sid, ex: ex, kg: kg, rep: rep, at: at }]).slice(-100);
    return { dup: false, rt: rtRes };
  }
  /* 세트 하나 내리기(날짜 문서 b 를 고친다). 뺄 세트가 없으면 false
     · want.sid 를 주면 기록에 같은 번호표가 붙은 세트만 — 못 찾으면(다른 날짜 · 이미 빠짐 · 번호표 없는 예전 기록) 아무것도 안 빼고 false (2026-12-24 검수 「동값 두 세트에서 다른 세트 삭제」)
     · want 가 없으면 그 이름의 마지막 세트
     · 같이 내리는 것: 그 세트로 올린 습관 카운트(psRt — 번호표가 있으면 번호표로만 짝지음) · 번호표(psGo). rtList = 습관 루틴 목록 */
  function drop(b, iso, ex, want, rtList) {
    b.notes = b.notes || {};
    var L = WOLOG.entries(b.notes.workout), sid = want && want.sid ? String(want.sid) : "", j = -1, rtMsg = "", k;
    if (want && !sid) return false;
    for (k = L.length - 1; k >= 0; k--) if (L[k].raw == null && L[k].ex === ex && (sid ? L[k].sid === sid : true)) { j = k; break; }
    if (j < 0) return false;
    var x = L.splice(j, 1)[0], log = WOLOG.log(L), xs = x.sid || ""; b.notes.workout = Object.assign({}, b.notes.workout, { sets: WOLOG.text(log), log: log });
    var M = Array.isArray(b.psRt) ? b.psRt.slice() : [];
    for (k = M.length - 1; k >= 0; k--) {
      var q = M[k] || {};
      if (xs ? q.sid !== xs : (q.sid || q.ex !== x.ex || +q.kg !== +x.kg || +q.rep !== +x.rep || (x.at && q.at && q.at !== x.at))) continue;
      M.splice(k, 1);
      var r = (rtList || []).filter(function (y) { return y.id === q.rt; })[0];
      if (r && !r.rec && +q.d > 0 && typeof RTN !== "undefined") { var c = RTN.addCount(b, r, -Math.floor(+q.d), iso); b.routine = c.routine; b.routineCount = c.routineCount; rtMsg = " · 습관 루틴 「" + r.title + "」 " + c.count + (r.goal ? "/" + r.goal : "") + (r.unit || "회"); }
      break;
    }
    if (M.length) b.psRt = M; else delete b.psRt;
    if (xs && Array.isArray(b.psGo)) { var Q = b.psGo.filter(function (y) { return !y || y.sid !== xs; }); if (Q.length) b.psGo = Q; else delete b.psGo; }
    return { x: x, rtMsg: rtMsg };
  }
  /* ── 운동 고르기 — 부위별 · ★ 자세만/전체 · 찾기 (2026-12-27 13:13 동욱 「즐겨찾기를 부위별 분류에서 바로 지정한거 넣을수 있도록 … 직관적 ui」) ──
     두 앱이 같은 기준으로 거른다. L = [{ n: 운동, p: 부위, s: 세부 부위, f: [자세 이름…] }] — 숨긴 운동 · 자세는 이미 뺀 목록(ps.pref/main.hidden).
     ffav = ps.pref/main.ffav(「운동|자세」 · 나중에 누른 것이 뒤 · 「📚|」 정보 ★ 은 운동이 아님). 고르기만 — 쓰기는 각 앱 */
  var PORDER = ["준비운동", "하체", "가슴", "등", "어깨", "팔", "코어", "맨몸운동", "전신", "달리기"];
  function qn(s) { return String(s == null ? "" : s).toLowerCase().replace(/\s+/g, ""); }
  function fkey(ex, form) { return ex + "|" + form; }
  function favKeys(ffav) { return (Array.isArray(ffav) ? ffav : []).filter(function (k) { return typeof k === "string" && k.indexOf("📚|") !== 0 && k.indexOf("|") > 0; }); }
  function partRank(p) { var i = PORDER.indexOf(p); return i < 0 ? 99 : i; }
  /* 줄 = 운동 × 자세 하나(자세가 없는 운동은 운동 한 줄). o = { q, part, fav(★ 만) } · 돌려줌 { rows:[{ex, form, part, sub, fav}], more, total }
     ★ 만이면 ★ 누른 차례(나중 것 먼저), 전체면 ★ 먼저 → 부위 차례 → 목록 차례. 찾기는 운동 · 자세 · 부위 · 세부 이름(띄어쓰기 · 대소문자 무시) */
  function pick(L, ffav, o) {
    o = o || {}; var F = favKeys(ffav), fs = {}, q = qn(o.q), max = o.max || 60, all = [];
    F.forEach(function (k, i) { fs[k] = i + 1; });
    (Array.isArray(L) ? L : []).forEach(function (e, ei) {
      if (!e || !e.n) return;
      var p = e.p || "기타", forms = Array.isArray(e.f) && e.f.length ? e.f : [""];
      if (o.part && p !== o.part) return;
      forms.forEach(function (f, fi) {
        var fav = !!(f && fs[fkey(e.n, f)]);
        if (o.fav && !fav) return;
        if (q && [e.n, f, p, e.s || ""].every(function (x) { return qn(x).indexOf(q) < 0; })) return;
        all.push({ ex: e.n, form: f, part: p, sub: e.s || "", fav: fav, r: fav ? -fs[fkey(e.n, f)] : 0, o: ei * 100 + fi });
      });
    });
    all.sort(function (a, b) { return (o.fav ? a.r - b.r : (b.fav - a.fav) || (a.fav ? a.r - b.r : 0) || (partRank(a.part) - partRank(b.part))) || a.o - b.o; });
    return { rows: all.slice(0, max).map(function (x) { return { ex: x.ex, form: x.form, part: x.part, sub: x.sub, fav: x.fav }; }), more: Math.max(0, all.length - max), total: all.length };
  }
  /* 부위 칩 — [[부위, 줄 수]] 부위 차례대로 (★ 만이면 ★ 줄만 셈) */
  function parts(L, ffav, favOnly) {
    var m = {}; pick(L, ffav, { fav: favOnly, max: 1e9 }).rows.forEach(function (r) { m[r.part] = (m[r.part] || 0) + 1; });
    return Object.keys(m).sort(function (a, b) { return partRank(a) - partRank(b) || (a < b ? -1 : a > b ? 1 : 0); }).map(function (p) { return [p, m[p]]; });
  }
  /* ★ 넣기 · 빼기 — 새 배열(다른 ★ · 정보 ★ 「📚|」 차례 그대로, 넣으면 맨 뒤 = 가장 최근) */
  function ffavSet(ffav, key, on) { var a = (Array.isArray(ffav) ? ffav : []).filter(function (k) { return k !== key; }); if (on) a.push(key); return a; }
  return { KEY: KEY, REST: REST, blank: blank, norm: norm, clampSets: clampSets, clampReps: clampReps, clampKg: clampKg, item: item, itemOf: itemOf, doneOf: doneOf,
    next: next, left: left, setSets: setSets, MAX_SETS: MAX_SETS, move: move, start: start, markDone: markDone, unmark: unmark, applySet: applySet, drop: drop,
    PORDER: PORDER, qn: qn, fkey: fkey, favKeys: favKeys, pick: pick, parts: parts, ffavSet: ffavSet };
})();
if (typeof module !== "undefined" && module.exports) module.exports = WOGO;
