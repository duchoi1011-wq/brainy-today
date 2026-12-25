/* 📒 업무 학습 모아보기 계산 (2026-12-25 동욱 「자동으로 일진행할때 단어와 학습장에 넣을 자료들도 미션 태스크에서 자세히 보기랑 보이게 해주고
   이번주 오늘 등 진행해서 넣음 자료를 보기좋게 볼수 있게도 정리해줘」)
   재료: OPS.learnNorm(ops.learn/main) 결과 L + 업무 판 항목(제목 · 프로젝트 — 연결된 업무로 가는 길). 계약은 home-ops.js 머리 설명.
   · 같은 자료가 여러 일에 붙어 있으면 한 번만 — 학습 노트는 주소(없으면 제목), 낱말은 말(대소문자 · 유니코드 꼴 무시)로 합치고 붙은 일을 모두 links 에.
     상태는 넣음 > 기존 > 넣을 예정 > 미확인 차례로 가장 확실한 것, 날짜는 그 상태 줄의 가장 이른 날(없으면 다른 줄의 가장 이른 날).
   · 기간은 한국 시각(UTC+9) — 오늘 · 이번 주(월요일 시작 ~ 일요일) · 전체. 날짜는 맥이 준 것만 쓴다(업무 시각으로 짐작하지 않음).
   · 기간 보기의 본문은 「넣음」 중 그 기간 날짜인 것(날짜 · 종류별). 기존은 그 기간에 등록된 것만 따로, 넣을 예정 · 날짜/상태 미확인은 수만(전체에서 봄).
   순수 계산 — 브라우저(window.OPLN)와 Node 단위 시험 둘 다에서 돈다. 시험: tests/home/learn.cjs */
(function (root) {
  "use strict";
  var ST = {
    added: { label: "넣음", tone: "good", rank: 0, help: "이번 업무 학습이 실제로 넣은 자료" },
    existing: { label: "기존", tone: "", rank: 1, help: "전부터 있던 자료 — 이 일에 이어 붙임" },
    pending: { label: "넣을 예정", tone: "accent", rank: 2, help: "아직 안 넣은 자료" },
    unknown: { label: "미확인", tone: "", rank: 3, help: "넣었는지 · 언제인지 확인 못 한 자료" }
  };
  var KINDS = ["today", "week", "all"];
  var KIND_LABEL = { today: "오늘", week: "이번 주", all: "전체" };
  var DOW = ["일", "월", "화", "수", "목", "금", "토"];
  var DAY = 86400000;
  function dnum(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ""); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN; }
  function dstr(n) { return new Date(n).toISOString().slice(0, 10); }
  function kstDay(now) { return dstr(now + 9 * 3600000); }
  function shift(s, n) { return dstr(dnum(s) + n * DAY); }
  /* 한국 주 — 월요일부터 일요일까지 */
  function weekOf(s) { var from = shift(s, -((new Date(dnum(s)).getUTCDay() + 6) % 7)); return { from: from, to: shift(from, 6) }; }
  function range(kind, now) {
    var today = kstDay(now);
    if (kind === "week") { var w = weekOf(today); return { kind: kind, today: today, from: w.from, to: w.to }; }
    if (kind === "all") return { kind: kind, today: today, from: "", to: "" };
    return { kind: "today", today: today, from: today, to: today };
  }
  function inRange(r, d) { return r.kind === "all" || (!!d && d >= r.from && d <= r.to); }
  function md(s) { var n = dnum(s); if (isNaN(n)) return ""; var d = new Date(n); return (d.getUTCMonth() + 1) + "/" + d.getUTCDate() + " (" + DOW[d.getUTCDay()] + ")"; }
  function dayLabel(s, today) { var t = md(s); if (!t) return "날짜 모름"; return t + (s === today ? " · 오늘" : today && s === shift(today, -1) ? " · 어제" : ""); }
  function rangeLabel(r) { return r.kind === "all" ? "전체" : r.from === r.to ? md(r.from) : md(r.from) + " ~ " + md(r.to); }
  function wkey(t) { var s = String(t || ""); return (s.normalize ? s.normalize("NFC") : s).toLowerCase(); }
  function vocabHref(t) { return "../vocab/#list?term=" + encodeURIComponent(t); }

  /* 하나로 합치기 — 같은 자료의 여러 줄(일마다 하나) */
  function merge(e, rec) {
    e.recs.push(rec);
    if (e.links.every(function (l) { return l.id !== rec.link.id; })) e.links.push(rec.link);
  }
  function settle(e) {
    var best = e.recs.slice().sort(function (a, b) { return ST[a.status].rank - ST[b.status].rank; })[0], st = best.status;
    var early = function (rs) { return rs.map(function (r) { return r.date; }).filter(Boolean).sort()[0] || ""; };
    e.status = st;
    e.date = early(e.recs.filter(function (r) { return r.status === st; })) || early(e.recs);
    var pick = function (k) { var r = e.recs.filter(function (x) { return x.status === st && x[k]; })[0] || e.recs.filter(function (x) { return x[k]; })[0]; return r ? r[k] : ""; };
    e.title = pick("title"); e.summary = pick("summary");
    e.old = e.recs.every(function (r) { return r.old; });
    e.links.sort(function (a, b) { return (b.on ? 1 : 0) - (a.on ? 1 : 0) || (a.title < b.title ? -1 : a.title > b.title ? 1 : 0); });
    delete e.recs;
    return e;
  }
  /* → { ok, legacy, notes: [항목], words: [항목], byId: { 업무 id: [항목 열쇠] } }
     항목 = { kind: "note"|"word", key, title(노트 제목 · 낱말), summary(요점 · 뜻), href(노트 주소 · 단어장 주소 · 없으면 ""), date, status, old, links: [{ id, title, project, on(판에 있음) }] } */
  function collect(L, items) {
    var out = { ok: false, legacy: true, notes: [], words: [], byId: {} };
    if (!L || !L.ok || !L.items) return out;
    out.ok = true; out.legacy = !!L.legacy;
    var by = {}; (Array.isArray(items) ? items : []).forEach(function (x) { if (x && x.id) by[x.id] = x; });
    var notes = {}, words = {}, nOrder = [], wOrder = [];
    Object.keys(L.items).sort().forEach(function (id) {
      var v = L.items[id], x = by[id], link = { id: id, title: x ? String(x.title || "") : "", project: x ? String(x.project || "") : "", on: !!x }, keys = [];
      if (v.note || v.noteTitle) {
        var nk = v.note ? "h:" + v.note : "t:" + wkey(v.noteTitle);
        if (!notes[nk]) { notes[nk] = { kind: "note", key: nk, href: v.note || "", recs: [], links: [] }; nOrder.push(nk); }
        merge(notes[nk], { status: v.noteStatus || "unknown", date: v.noteDate || "", title: v.noteTitle || "", summary: v.noteSummary || "", old: !!v.old, link: link });
        keys.push(nk);
      }
      (v.words || []).forEach(function (w) {
        var k = "w:" + wkey(w.t);
        if (!words[k]) { words[k] = { kind: "word", key: k, href: vocabHref(w.t), recs: [], links: [] }; wOrder.push(k); }
        merge(words[k], { status: w.status || "unknown", date: w.date || "", title: w.t, summary: w.meaning || "", old: !!v.old, link: link });
        keys.push(k);
      });
      out.byId[id] = keys;
    });
    out.notes = nOrder.map(function (k) { return settle(notes[k]); });
    out.words = wOrder.map(function (k) { return settle(words[k]); });
    return out;
  }
  function all(C) { return C && C.ok ? C.notes.concat(C.words) : []; }
  /* 업무 id 몇 개에 붙은 자료 — { notes, words, n }. 같은 자료는 한 번 */
  function forIds(C, ids) {
    var want = {}, out = { notes: [], words: [], n: 0, added: 0 };
    if (!C || !C.ok) return out;
    (ids || []).forEach(function (id) { (C.byId[id] || []).forEach(function (k) { want[k] = 1; }); });
    C.notes.forEach(function (e) { if (want[e.key]) out.notes.push(e); });
    C.words.forEach(function (e) { if (want[e.key]) out.words.push(e); });
    out.n = out.notes.length + out.words.length;
    out.added = out.notes.concat(out.words).filter(function (e) { return e.status === "added"; }).length;
    return out;
  }
  /* 기간별 보기 → { r, label, days: [{ date, label, notes, words }](넣음 · 새 날 먼저), existing: [항목](날짜 새 것 먼저 · 날짜 없음 뒤),
                    pending, unknown(상태 미확인 + 넣었지만 날짜 없음), n: { added, existing, pending, unknown } } */
  function view(C, kind, now, type) {
    var r = range(KINDS.indexOf(kind) >= 0 ? kind : "today", now), es = ofType(all(C), type), byDay = {}, days = [];
    var tsort = function (a, b) { return a.title < b.title ? -1 : a.title > b.title ? 1 : 0; };
    var dsort = function (a, b) { return (b.date || "") < (a.date || "") ? -1 : (b.date || "") > (a.date || "") ? 1 : tsort(a, b); };
    es.forEach(function (e) {
      if (e.status !== "added" || !e.date || !inRange(r, e.date)) return;
      if (!byDay[e.date]) { byDay[e.date] = { date: e.date, label: dayLabel(e.date, r.today), notes: [], words: [] }; days.push(byDay[e.date]); }
      byDay[e.date][e.kind === "note" ? "notes" : "words"].push(e);
    });
    days.sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    days.forEach(function (d) { d.notes.sort(tsort); d.words.sort(tsort); });
    var existing = es.filter(function (e) { return e.status === "existing" && (r.kind === "all" || inRange(r, e.date)); }).sort(dsort);
    var pending = es.filter(function (e) { return e.status === "pending"; }).sort(tsort);
    var unknown = es.filter(function (e) { return e.status === "unknown" || (e.status === "added" && !e.date); }).sort(tsort);
    var added = days.reduce(function (n, d) { return n + d.notes.length + d.words.length; }, 0);
    return { r: r, label: rangeLabel(r), type: TYPES.indexOf(type) >= 0 ? type : "", days: days, existing: existing, pending: pending, unknown: unknown, n: { added: added, existing: existing.length, pending: pending.length, unknown: unknown.length } };
  }
  /* 종류 고르기(2026-12-25 검수 「노트 15장 뒤 낱말 25개라 너무 길다」) — "note" · "word" · ""(전체) */
  var TYPES = ["note", "word"];
  var TYPE_LABEL = { "": "전체", note: "노트", word: "낱말" };
  function ofType(es, type) { return TYPES.indexOf(type) >= 0 ? es.filter(function (e) { return e.kind === type; }) : es; }
  /* 그 기간 보기에 실제로 그려지는 자료 — 넣음(날짜별) · 기존 · (전체 기간만) 넣을 예정 · 미확인. 종류 칩 수 = 이 목록의 종류별 수 */
  function shown(V) {
    var out = []; V.days.forEach(function (d) { out = out.concat(d.notes, d.words); });
    out = out.concat(V.existing);
    if (V.r.kind === "all") out = out.concat(V.pending, V.unknown);
    return out;
  }
  function typeCounts(C, kind, now) {
    var es = shown(view(C, kind, now, ""));
    return { "": es.length, note: es.filter(function (e) { return e.kind === "note"; }).length, word: es.filter(function (e) { return e.kind === "word"; }).length };
  }
  /* 미션 하나에 든 업무 항목 id — 업무 판의 미션 소속(OPSM.index 자리)이 먼저, 판에 미션 칸이 없는 태스크만 이름 짝짓기(taskIds)로 보탠다.
     q = { proj: 홈 프로젝트 이름, name: 미션 이름(""면 「미션 없이」 — 짝짓기만), arch: 보관 미션인지, projOf(원래 이름) → 홈 이름,
           itemOf(id) → 업무 항목, dup: 그 프로젝트 허브에 같은 이름(같은 보관 여부) 미션이 둘 이상인지, taskIds: 허브 태스크 이름으로 찾은 항목 id }
     · 프로젝트가 다르면(같은 이름 미션) · 보관 여부가 다르면 · 이름이 없으면 미션 자리로 잇지 않는다.
     · 새 판(서버 미션)은 항목의 mission 칸이 그 이름과 같은 것만 — 「이름 없는 미션」 꼴 이름으로 잇지 않는다.
     · 같은 이름 미션이 허브에 둘이거나 판에 미션 id 가 둘 이상 걸리면 어느 쪽인지 몰라 미션 자리로는 잇지 않는다.
     · 이름으로 찾은 태스크라도 판이 다른 미션에 둔 항목은 뺀다(판 소속이 먼저). 강의(kind course)는 판 자리로만 들어온다. */
  function misIds(I, q) {
    q = q || {};
    var out = [], seen = {}, keys = {}, hits = [], name = String(q.name || "").trim();
    var add = function (id) { if (!seen[id]) { seen[id] = 1; out.push(id); } };
    if (I && I.list && name && q.proj && !q.dup) I.list.forEach(function (e) {
      if (e.cat !== "proj" || e.kind !== (q.arch ? "arch" : "mission") || e.name !== name) return;
      var pn = e.server ? (typeof q.projOf === "function" ? q.projOf(e.group) || "" : "") : e.group;
      if (pn !== q.proj) return;
      var ids = e.server ? e.ids.filter(function (id) { var x = typeof q.itemOf === "function" ? q.itemOf(id) : null; return !!x && String(x.mission || "").trim() === name; }) : e.ids;
      if (ids.length) hits.push({ key: e.key, ids: ids });
    });
    hits.forEach(function (h) { keys[h.key] = 1; if (hits.length === 1) h.ids.forEach(add); });
    (q.taskIds || []).forEach(function (id) {
      var s = I && I.of ? I.of[id] : null;
      if (s && (s.kind === "mission" || s.kind === "arch") && !keys[s.key]) return;
      add(id);
    });
    return out;
  }
  /* 기간마다 「넣음」 수 — 들어가는 줄 · 탭 숫자 */
  function counts(C, now, type) {
    var es = ofType(all(C), type), r1 = range("today", now), r7 = range("week", now);
    var a = es.filter(function (e) { return e.status === "added" && e.date; });
    return { today: a.filter(function (e) { return inRange(r1, e.date); }).length, week: a.filter(function (e) { return inRange(r7, e.date); }).length, all: es.length, added: a.length };
  }

  var api = { ST: ST, KINDS: KINDS, KIND_LABEL: KIND_LABEL, kstDay: kstDay, weekOf: weekOf, range: range, inRange: inRange, md: md, dayLabel: dayLabel, rangeLabel: rangeLabel, wkey: wkey,
    collect: collect, forIds: forIds, view: view, counts: counts,
    TYPES: TYPES, TYPE_LABEL: TYPE_LABEL, shown: shown, typeCounts: typeCounts, misIds: misIds };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.OPLN = api;
})(typeof window !== "undefined" ? window : globalThis);
