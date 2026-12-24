/* 운동 세트 기록 — Brainy 홈 「운동」 칸과 운동 자세 앱이 같이 쓴다 (2026-12-11 동욱 「이 앱에서 운동갯수 세고 업로딩되게」).
   하루 기록 checks/<날짜>.notes.workout = { sets: 운동별 글(밤 결산이 읽음), log: 세트마다 {ex · kg · rep · at(시:분)} (읽지 못한 줄은 {raw · at}) }.
   두 앱이 같은 모양으로 쓰도록 읽기(entries)·쓰기(text)를 여기 한 곳에 둔다. */
var WOLOG = (function () {
  var WO_ALIAS = { "맨몸 풀업": "풀업" };
  function kgStr(k) { return String(Math.round(k * 10) / 10); }
  function woLine(ex, kg, sets) { return kg > 0 ? ex + " " + kgStr(kg) + "kg " + sets.join("·") : ex + " " + sets.join(" "); }
  function woName(x) { return WO_ALIAS[x] || x; }
  /* 구간 세트 (2026-12-18 동욱 「사레레 2→6→8kg ±2kg, 내림 무게도, 구간마다 횟수와 합계」) — 한 세트 안에서 무게를 바꿔 이어 한 것.
     세트 하나 = {ex · kg(첫 구간) · rep(구간 합계) · run: [{kg, rep}, …] · at}. 글은 한 세트 한 줄: 「사레레 2→6→8kg 15·12·10 (총 37회)」 */
  function runTotal(run) { return run.reduce(function (a, x) { return a + (+x.rep || 0); }, 0); }
  function runLine(ex, run) { return ex + " " + run.map(function (x) { return kgStr(+x.kg || 0); }).join("→") + "kg " + run.map(function (x) { return +x.rep; }).join("·") + " (총 " + runTotal(run) + "회)"; }
  function runOf(e) { return Array.isArray(e.run) && e.run.length > 1 ? e.run : null; }
  function runEntry(ex, run, at) { run = run.map(function (x) { return { kg: Math.max(0, Math.round((+x.kg || 0) * 10) / 10), rep: Math.max(1, Math.round(+x.rep || 0)) }; }); return { ex: ex, kg: run[0].kg, rep: runTotal(run), run: run, at: at || "" }; }
  var WO_RX_RUN = /^(.+?)\s+(\d+(?:\.\d+)?(?:\s*(?:→|->)\s*\d+(?:\.\d+)?)+)\s*kg\s+(\d+(?:\s*[·,]\s*\d+)+)(?:\s*\(\s*총\s*\d+\s*회\s*\))?$/i;
  /* 세트 기록 — notes.workout.log = 세트마다 {ex · kg · rep · at(시:분)} (읽지 못한 줄은 {raw · at}), 기록한 순서대로.
     sets 글은 log 를 운동별로 묶어 만든 것 (무게가 다르면 그 운동 줄이 무게마다 한 줄 — 「워킹런지 8kg 20·20」 「워킹런지 28kg 20·20·20」) — 밤 결산은 지금처럼 sets 글을 읽는다.
     sets 글이 log 로 만든 것과 다르면(예전 기록 · 직접 쓰기 · Brainy가 고침) 글을 다시 읽어 세트로 나누고, 같은 운동·무게·횟수의 시각은 log 에서 이어 받는다 */
  var WO_REPS = "\\d+(?:(?:\\s*[·,]\\s*|\\s+)\\d+)*";
  var WO_RX = new RegExp("^(.+?)\\s+(?:(\\d+(?:\\.\\d+)?)\\s*kg\\s*)?(" + WO_REPS + ")$", "i");
  var WO_RX_KG = new RegExp("^(\\d+(?:\\.\\d+)?)\\s*kg\\s*(" + WO_REPS + ")$", "i");
  function woParse(text) {
    var out = [];
    String(text || "").split("\n").forEach(function (line) {
      var prev = "";
      line.split(/\s\/\s/).forEach(function (seg) {
        seg = seg.trim(); if (!seg) return;
        var mr = seg.match(WO_RX_RUN);
        if (mr) {
          var ks = mr[2].split(/\s*(?:→|->)\s*/), rs = mr[3].split(/\s*[·,]\s*/);
          if (ks.length === rs.length && rs.every(function (r) { return +r > 0; })) { prev = woName(mr[1].trim()); out.push(runEntry(prev, ks.map(function (k, i) { return { kg: +k, rep: +rs[i] }; }), "")); return; }
        }
        if (/\d\s*(?:→|->)\s*\d/.test(seg)) { out.push({ raw: seg, at: "" }); return; }   /* 구간 수와 횟수 수가 안 맞는 줄은 그대로 둔다 */
        var mk = seg.match(WO_RX_KG), m = mk ? null : seg.match(WO_RX), ex = mk ? prev : m ? woName(m[1].trim()) : "";
        if (!ex || (m && /^\d+(\.\d+)?\s*kg$/i.test(m[1].trim()))) { out.push({ raw: seg, at: "" }); return; }
        prev = ex;
        var kg = mk ? +mk[1] : m[2] ? +m[2] : 0;
        (mk ? mk[2] : m[3]).split(/[\s·,]+/).forEach(function (r) { if (+r > 0) out.push({ ex: ex, kg: kg, rep: +r, at: "" }); });
      });
    });
    return out;
  }
  /* 운동별 묶음 — 기록 순서가 섞여도 같은 운동은 처음 나온 자리에 한 묶음 (읽지 못한 줄은 제자리에 하나씩) */
  function woGroups(es) {
    var keys = [], g = {};
    es.forEach(function (e, i) { var k = e.raw != null ? "\u0001" + i : "\u0002" + e.ex; if (!g[k]) { g[k] = { ex: e.ex, raw: e.raw, idx: [] }; keys.push(k); } g[k].idx.push(i); });
    return keys.map(function (k) { return g[k]; });
  }
  /* 한 묶음을 무게별로 — [{kg, idx:[...]}] (처음 나온 무게 순서) */
  function woByKg(es, idx) {
    var a = [], by = {};
    idx.forEach(function (i) { if (runOf(es[i])) { a.push({ kg: +es[i].kg || 0, run: true, idx: [i] }); return; } var q = String(+es[i].kg || 0); if (!by[q]) { by[q] = { kg: +q, idx: [] }; a.push(by[q]); } by[q].idx.push(i); });
    return a;
  }
  function woText(es) {
    return woGroups(es).map(function (g) {
      if (g.raw != null) return g.raw;
      return woByKg(es, g.idx).map(function (k) { return k.run ? runLine(g.ex, es[k.idx[0]].run) : woLine(g.ex, k.kg, k.idx.map(function (i) { return es[i].rep; })); }).join("\n");
    }).join("\n");
  }
  function woEntries(n, text) {
    text = String(text != null ? text : (n || {}).sets || "").trim(); var log = Array.isArray((n || {}).log) ? n.log.filter(function (e) { return e && (e.raw != null || (e.ex && +e.rep > 0)); }) : [];
    if (log.length && woText(log) === text) return log.map(function (e) { var c = Object.assign({}, e); if (runOf(e)) c.run = e.run.map(function (x) { return { kg: +x.kg || 0, rep: +x.rep }; }); return c; });
    var es = woParse(text), used = [];
    es.forEach(function (e) {
      var key = function (x) { return runOf(x) ? JSON.stringify(x.run.map(function (y) { return [+y.kg || 0, +y.rep]; })) : ""; };
      for (var i = 0; i < log.length; i++) if (!used[i] && (e.raw != null ? log[i].raw === e.raw : log[i].ex === e.ex && +log[i].kg === e.kg && +log[i].rep === e.rep && key(log[i]) === key(e))) { used[i] = 1; e.at = log[i].at || ""; if (log[i].sid && e.raw == null) e.sid = log[i].sid; break; }
    });
    return es;
  }
  /* 세트 하나 더하기 — 그날 기록(notes.workout)에 붙이고 sets 글도 다시 만든 새 workout 을 돌려준다 */
  function woAppend(n, e) {
    var es = woEntries(n); es.push(e);
    var log = woLog(es);
    return Object.assign({}, n || {}, { sets: woText(log), log: log });
  }
  /* 저장 모양 — 일반 세트 {ex · kg · rep · at}, 구간 세트는 run 을 더한다, 읽지 못한 줄 {raw · at}.
     sid = 그 세트의 번호표(운동 자세 카운팅이 넣은 세트) — 있으면 그대로 지닌다. 「방금 세트 취소」는 번호표가 같은 세트만 뺀다(같은 중량 · 횟수의 다른 세트를 빼지 않게, 2026-12-24) */
  function woLog(es) { return es.map(function (x) { var o; if (x.raw != null) return { raw: x.raw, at: x.at || "" }; o = runOf(x) ? runEntry(x.ex, x.run, x.at) : { ex: x.ex, kg: +x.kg || 0, rep: +x.rep, at: x.at || "" }; if (x.sid) o.sid = String(x.sid); return o; }); }
  /* 빠른 고르기 — Brainy 홈 「운동」 칸의 무게 칩 · 횟수 묶음 · 같은 세트 반복을 운동 자세 「카운팅」(#go)도 같이 쓴다 (2026-12-24 동욱 「브레이닝 앱에 기록한거처럼 편하게」).
     KG = 바로 고르는 무게(0 = 맨몸), 횟수 묶음은 최근 횟수가 15회 이상(또는 기록 없이 고반복 운동)이면 고반복 쪽, 최근 횟수 · 지금 무게(소수 포함)는 꼭 들어가게. */
  var KG = [0, 4, 8, 12, 16, 20, 24], REP_LO = [3, 5, 8, 10, 12, 15, 20], REP_HI = [10, 15, 20, 25, 30, 40, 50];
  function sortNum(a) { return a.sort(function (x, y) { return x - y; }); }
  function repsFor(r, hi) { var a = (r >= 15 || (r == null && hi) ? REP_HI : REP_LO).slice(); if (r && a.indexOf(r) < 0) { a.push(r); sortNum(a); } return a; }
  function kgsFor(k) { var a = KG.slice(); k = Math.round((+k || 0) * 10) / 10; if (k > 0 && a.indexOf(k) < 0) { a.push(k); sortNum(a); } return a; }
  /* 지난 세트 — days = [{d, es}] 새 날부터. 이름이 정확히 같은 일반 세트만 본다(구간 세트 · 같은 운동의 다른 자세 줄 「운동 · 자세」는 섞지 않음).
     돌려줌: 그날 마지막 세트 {d, kg, rep} + 그날 그 이름 세트들 sets, 없으면 null */
  function lastSet(days, ex) {
    ex = woName(ex);
    for (var i = 0; i < days.length; i++) {
      var L = (days[i].es || []).filter(function (e) { return e && e.raw == null && !runOf(e) && woName(e.ex) === ex && +e.rep > 0; });
      if (L.length) { var l = L[L.length - 1]; return { d: days[i].d, kg: +l.kg || 0, rep: +l.rep, sets: L.map(function (e) { return { kg: +e.kg || 0, rep: +e.rep }; }) }; }
    }
    return null;
  }
  return { KG: KG, repsFor: repsFor, kgsFor: kgsFor, lastSet: lastSet, ALIAS: WO_ALIAS, kgStr: kgStr, line: woLine, name: woName, parse: woParse, groups: woGroups, byKg: woByKg, text: woText, entries: woEntries, append: woAppend, log: woLog, runLine: runLine, runEntry: runEntry, runOf: runOf, runTotal: runTotal };
})();
