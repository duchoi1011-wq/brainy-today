/* ---------- L3 관제 · 관계 성장 — 운동 실제 수행 (WODESK, 2026-12-24 — 「운동앱있잖아 그것까지 파악가능한거라고」).
   화면은 그리지 않는다 — src/l3.html 이 서버에서 읽어 와 넘긴다. node 에서도 돈다(tests/l3/workout.cjs). 읽기만 한다.
   재료(문서 하나씩 BRAINY.fetch — 이 앱이 늘 받는 컬렉션은 늘리지 않는다):
     checks/<날짜> 최근 7일   .notes.workout = 실행(세트 기록 — 운동 자세 앱 카메라 · 「카메라 없이 세트 끝」 · 홈 운동 칸이 같은 모양으로 씀, WOLOG)
                              .woPlan        = 홈 「운동 루틴 먼저 정하기」 그날 계획(WOPLAN)
                              .routineCount  = 습관 루틴 카운트(RTN) · .items.workout = 홈 「운동」 체크
     ps.plan/<오늘>           .items[{ ex, form, sets, reps }] = 운동 자세 앱 「오늘」에 넣은 계획 — 홈 계획과 같은 운동이면 한 줄로 합친다(실행은 한 번만 셈)
     marks/routines           루틴 이름 · 목표 · 단위(RTN.norm)
   셈 규칙:
     · 실행 = 세트 기록만. 계획(ps.plan)은 할 생각, 루틴 카운트는 따로 보인다 — 카메라 세트는 세트 기록과 연결 루틴 카운트에 함께 들어가므로 둘을 더하지 않는다.
     · 운동한 날 = 그날 세트 기록이 하나라도 있는 날. 홈 「운동」 체크만 있고 세트가 없는 날은 「체크만」으로 따로(운동한 날로 세지 않음).
     · 못 읽은 날(서버 오류)은 「?」 — 기록 없음(0)과 섞지 않는다. 모두 못 읽으면 미연결.
     · 턱걸이 = 운동 이름이 PULL 에 맞는 세트(풀업 · 뉴트럴 그립 풀업 · 친업 …). 종류별로 나눠 보여 잘못 묶인 것을 알아보게 한다.
     · 턱걸이 목표 근거 = 프로젝트 지표 중 이름이 PULL 에 맞는 것 — 지금 값 · 날짜 판정은 DESK.metricHas 하나. 세트 기록 최대와 지표는 출처가 달라 섞지 않는다. ---------- */
var WODESK = (function () {
  var WL = typeof WOLOG !== "undefined" ? WOLOG : (typeof require === "function" ? require("./workout-log.js") : null);
  var WP = typeof WOPLAN !== "undefined" ? WOPLAN : (typeof require === "function" ? require("./workout-plan.js") : null);
  var RT = typeof RTN !== "undefined" ? RTN : (typeof require === "function" ? require("./home-routine.js") : null);
  var PULL = /턱걸이|풀\s*업|친\s*업|pull[\s-]*up|chin[\s-]*up/i;
  var DAYS = 7;
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function ymd(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  /* 오늘부터 거꾸로 7일(오늘 맨 앞) — 이 기기 시간 기준(운동 자세 앱 dayKey 와 같은 셈) */
  function lastDays(now) {
    var out = [], t = now || new Date();
    for (var i = 0; i < DAYS; i++) out.push(ymd(new Date(t.getFullYear(), t.getMonth(), t.getDate() - i)));
    return out;
  }
  function nz(s) { return String(s || "").replace(/\s+/g, ""); }
  function isPull(ex) { return PULL.test(String(ex || "")); }
  /* 그날 세트 — WOLOG 가 sets 글과 log 를 맞춰 읽은 것. 읽지 못한 줄은 raw 로 따로 */
  function setsOf(doc) {
    var w = doc && doc.notes && doc.notes.workout;
    if (!w || (typeof w === "string" ? !w.trim() : (!w.sets && !(Array.isArray(w.log) && w.log.length)))) return { sets: [], raw: [] };
    var es = WL.entries(typeof w === "string" ? { sets: w } : w);
    return { sets: es.filter(function (e) { return e.raw == null; }), raw: es.filter(function (e) { return e.raw != null; }).map(function (e) { return e.raw; }) };
  }
  /* 운동별 묶음 — 처음 나온 차례, 세트마다 횟수 · 무게 */
  function byEx(sets) {
    var keys = [], g = {};
    sets.forEach(function (e) {
      var k = nz(e.ex); if (!g[k]) { g[k] = { ex: e.ex, sets: 0, reps: 0, list: [], kgs: [] }; keys.push(k); }
      var x = g[k], rep = +e.rep || 0, run = WL.runOf(e);
      x.sets++; x.reps += rep; x.list.push(run ? run.map(function (r) { return +r.rep; }).join("→") : String(rep));
      (run ? run.map(function (r) { return +r.kg || 0; }) : [+e.kg || 0]).forEach(function (k) { if (x.kgs.indexOf(k) < 0) x.kgs.push(k); });
    });
    return keys.map(function (k) { return g[k]; });
  }
  /* 계획 줄 ↔ 오늘 실행 — 홈 계획(woPlan) · 운동 자세 「오늘」(ps.plan) 을 운동 이름(띄어쓰기 · 별칭 무시)으로 한 줄씩 합치고,
     그 운동의 오늘 세트를 한 번만 센다. 계획에 없는 실행은 따로. 계획이 둘 다 없으면 rows 빈 배열 */
  function planVsDone(home, pose, done) {
    var keys = [], row = {};
    function put(ex, src, aim) {
      ex = String(ex || "").trim(); if (!ex) return;
      var k = nz(WL.name(ex)); if (!row[k]) { row[k] = { ex: ex, aims: [] }; keys.push(k); }
      row[k].aims.push({ src: src, aim: aim });
    }
    ((home && home.items) || []).forEach(function (it) { put(it.ex, "홈 운동 계획", it.sets + "세트"); });
    ((pose && Array.isArray(pose.items)) ? pose.items : []).forEach(function (it) {
      if (!it || !it.ex) return;
      var st = Math.max(0, Math.floor(+it.sets || 0)), rp = Math.max(0, Math.floor(+it.reps || 0));
      put(it.ex, "운동 자세 오늘", (st ? st + "세트" : "") + (st && rp ? " × " : "") + (rp ? rp + "회" : "") + (it.form ? " · " + String(it.form) : ""));
    });
    var rows = keys.map(function (k) {
      var d = done.filter(function (x) { return nz(x.ex) === k; })[0] || null;
      return { ex: row[k].ex, aims: row[k].aims, doneSets: d ? d.sets : 0, doneReps: d ? d.reps : 0, list: d ? d.list : [] };
    });
    return { rows: rows, extra: done.filter(function (x) { return !row[nz(x.ex)]; }), name: (home && home.name) || "", started: !!(home && home.startedAt) };
  }
  /* 오늘 할 카운팅 루틴(목표 있거나 운동 이름이 연결된 것) — 오늘 센 수. 기록 루틴(rec)은 체크 칸이라 뺀다 */
  function routinesOf(rdoc, day, date) {
    if (!rdoc) return [];
    var counts = (day && day.routineCount) || {};
    return RT.dueList(RT.norm(rdoc), date).filter(function (r) { return RT.isHabit(r) && (r.goal > 0 || r.poseEx); }).map(function (r) {
      var n = RT.countOf(counts, r.id);
      return { title: r.title, count: n, goal: r.goal, unit: r.unit || "회", poseEx: r.poseEx, done: r.goal > 0 ? n >= r.goal : n > 0, pull: isPull(r.title) || isPull(r.poseEx) };
    });
  }
  /* 턱걸이 목표 지표 — snapshot 프로젝트 지표 중 이름이 맞는 것 (판정은 DESK.metricHas) */
  function pullMetrics(main, has) {
    var out = [];
    ((main && main.projects) || []).forEach(function (p) {
      ((p && Array.isArray(p.metrics)) ? p.metrics : []).forEach(function (m) {
        if (m && m.label && isPull(m.label)) out.push({ label: String(m.label), now: m.now, goal: m.goal, unit: m.unit || "", asOf: m.asOf || "", proj: String(p.name || ""), has: !!(has && has(m)) });
      });
    });
    return out;
  }

  /* in = { now: Date, docs: { "checks/<날짜>": { ok, doc }, "ps.plan/<오늘>": { ok, doc }, "marks/routines": { ok, doc } }, main(snapshot), has(지표 판정) }
     out = null(재료 없음) | { state: "off" | "ok", today, plan, routines, week, pull } */
  function model(inp) {
    if (!inp || !inp.docs) return null;
    var dates = lastDays(inp.now), D = inp.docs, today = dates[0];
    var got = dates.map(function (d) { return D["checks/" + d] || { ok: false }; });
    if (!got.some(function (x) { return x.ok; })) return { state: "off", dates: dates };
    var week = dates.map(function (d, i) {
      var g = got[i]; if (!g.ok) return { date: d, ok: false };
      var s = setsOf(g.doc), pull = s.sets.filter(function (e) { return isPull(e.ex); });
      return { date: d, ok: true, sets: s.sets.length, reps: s.sets.reduce(function (a, e) { return a + (+e.rep || 0); }, 0), raw: s.raw.length,
        worked: s.sets.length + s.raw.length > 0, checkOnly: !(s.sets.length + s.raw.length) && !!(g.doc && g.doc.items && g.doc.items.workout),
        ex: byEx(s.sets), pull: pull, routineCount: (g.doc && g.doc.routineCount) || {} };
    });
    var t0 = week[0], done = t0.ok ? t0.ex : [];
    var pg = D["ps.plan/" + today] || { ok: false }, rg = D["marks/routines"] || { ok: false };
    var home = t0.ok && WP ? WP.plan(got[0].doc && got[0].doc.woPlan, WL.name) : null;
    var plan = t0.ok ? planVsDone(home, pg.ok ? pg.doc : null, done) : null;
    var routines = rg.ok && t0.ok ? routinesOf(rg.doc, got[0].doc, today) : null;
    /* 턱걸이 — 7일 세트 · 횟수 합, 1세트 최대(날짜 · 종류), 종류별, 날마다 */
    var P = { sets: 0, reps: 0, best: null, kinds: [], days: [] }, kind = {};
    week.forEach(function (w) {
      if (!w.ok || !w.pull.length) return;
      var dr = 0;
      w.pull.forEach(function (e) {
        var r = +e.rep || 0; P.sets++; P.reps += r; dr += r;
        if (!P.best || r > P.best.rep) P.best = { rep: r, date: w.date, ex: e.ex, kg: +e.kg || 0 };
        var k = nz(e.ex); if (!kind[k]) { kind[k] = { ex: e.ex, sets: 0, reps: 0 }; P.kinds.push(kind[k]); } kind[k].sets++; kind[k].reps += r;
      });
      P.days.push({ date: w.date, sets: w.pull.length, reps: dr });
    });
    P.metrics = pullMetrics(inp.main, inp.has);
    P.routines = (routines || []).filter(function (r) { return r.pull; });
    var okDays = week.filter(function (w) { return w.ok; });
    return { state: "ok", dates: dates, today: { date: today, ok: t0.ok, ex: done, sets: t0.ok ? t0.sets : 0, reps: t0.ok ? t0.reps : 0, raw: t0.ok ? t0.raw : 0, checkOnly: !!t0.checkOnly },
      plan: plan, planOk: pg.ok, routines: routines, routinesOk: rg.ok,
      week: { days: week, worked: okDays.filter(function (w) { return w.worked; }).length, checkOnly: okDays.filter(function (w) { return w.checkOnly; }).length, read: okDays.length, missing: DAYS - okDays.length },
      pull: P };
  }
  /* 서버에서 읽을 문서 이름 — 이것만 읽는다 */
  function paths(now) { var ds = lastDays(now); return ds.map(function (d) { return "checks/" + d; }).concat(["ps.plan/" + ds[0], "marks/routines"]); }
  return { PULL: PULL, DAYS: DAYS, lastDays: lastDays, paths: paths, isPull: isPull, setsOf: setsOf, model: model };
})();
if (typeof module !== "undefined" && module.exports) module.exports = WODESK;
