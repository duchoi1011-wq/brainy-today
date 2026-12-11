/* 운동 세트 기록 — Brainy 홈 「운동」 칸과 운동 자세 앱이 같이 쓴다 (2026-12-11 동욱 「이 앱에서 운동갯수 세고 업로딩되게」).
   하루 기록 checks/<날짜>.notes.workout = { sets: 운동별 글(밤 결산이 읽음), log: 세트마다 {ex · kg · rep · at(시:분)} (읽지 못한 줄은 {raw · at}) }.
   두 앱이 같은 모양으로 쓰도록 읽기(entries)·쓰기(text)를 여기 한 곳에 둔다. */
var WOLOG = (function () {
  var WO_ALIAS = { "맨몸 풀업": "풀업" };
  function kgStr(k) { return String(Math.round(k * 10) / 10); }
  function woLine(ex, kg, sets) { return kg > 0 ? ex + " " + kgStr(kg) + "kg " + sets.join("·") : ex + " " + sets.join(" "); }
  function woName(x) { return WO_ALIAS[x] || x; }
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
    idx.forEach(function (i) { var q = String(+es[i].kg || 0); if (!by[q]) { by[q] = { kg: +q, idx: [] }; a.push(by[q]); } by[q].idx.push(i); });
    return a;
  }
  function woText(es) {
    return woGroups(es).map(function (g) {
      if (g.raw != null) return g.raw;
      return woByKg(es, g.idx).map(function (k) { return woLine(g.ex, k.kg, k.idx.map(function (i) { return es[i].rep; })); }).join("\n");
    }).join("\n");
  }
  function woEntries(n, text) {
    text = String(text != null ? text : (n || {}).sets || "").trim(); var log = Array.isArray((n || {}).log) ? n.log.filter(function (e) { return e && (e.raw != null || (e.ex && +e.rep > 0)); }) : [];
    if (log.length && woText(log) === text) return log.map(function (e) { return Object.assign({}, e); });
    var es = woParse(text), used = [];
    es.forEach(function (e) {
      for (var i = 0; i < log.length; i++) if (!used[i] && (e.raw != null ? log[i].raw === e.raw : log[i].ex === e.ex && +log[i].kg === e.kg && +log[i].rep === e.rep)) { used[i] = 1; e.at = log[i].at || ""; break; }
    });
    return es;
  }
  /* 세트 하나 더하기 — 그날 기록(notes.workout)에 붙이고 sets 글도 다시 만든 새 workout 을 돌려준다 */
  function woAppend(n, e) {
    var es = woEntries(n); es.push(e);
    var log = es.map(function (x) { return x.raw != null ? { raw: x.raw, at: x.at || "" } : { ex: x.ex, kg: +x.kg || 0, rep: +x.rep, at: x.at || "" }; });
    return Object.assign({}, n || {}, { sets: woText(log), log: log });
  }
  return { ALIAS: WO_ALIAS, kgStr: kgStr, line: woLine, name: woName, parse: woParse, groups: woGroups, byKg: woByKg, text: woText, entries: woEntries, append: woAppend };
})();
