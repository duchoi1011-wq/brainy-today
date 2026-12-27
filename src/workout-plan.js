/* 📋 운동 루틴 먼저 정하기 — 계산만 (2026-12-21 동욱 「운동할때 운동 루틴 먼저정하고 하는것도 좋은 거같아」). 화면 · 저장은 home-woplan.js.
   · 그날 계획  checks/<날짜>.woPlan = { items: [{ ex, sets(목표 세트) }], name, src(저장한 루틴 id), startedAt(시작 누른 ISO 시각 · 없으면 ""), at }
   · 저장한 루틴 marks/woplans = { list: [{ id, name, items, at, fav(★ 즐겨찾기 — 있을 때만 true) }], rtFav: [★ 한 카운팅 습관 루틴 id], updatedAt }
     (2026-12-27 동욱 「루틴 즐겨찾기도 만들고 … 바꾼 루틴도 즐겨찾기로」 — ★ 루틴은 홈 「바로 세기」 · 운동 자세 「카운팅」 맨 앞. 두 앱 모두 list → toDoc(…, keep(읽은 문서)) 로 써서 ★ 이 빠지지 않게)
   계획은 실적과 따로다 — 세트는 지금처럼 notes.workout(log · sets)에만 쌓이고, 진행은 그날 기록한 세트 수를 운동 이름으로 세어 보여 줄 뿐이다.
   시작을 눌러도 세트 · 완료(items.workout)는 생기지 않는다. 운동 처방은 하지 않는다 — 운동 · 순서 · 세트 수는 사람이 정한다. */
var WOPLAN = (function () {
  var MAX_ITEMS = 20, MAX_SETS = 20, DEF_SETS = 3, MAX_LIST = 50;
  function clean(s) { return String(s == null ? "" : s).trim().replace(/\s+/g, " ").slice(0, 40); }
  function setsOf(v) { var n = Math.round(+v); return n >= 1 ? Math.min(MAX_SETS, n) : DEF_SETS; }
  /* 운동 줄 — 이름 없는 줄 버림 · 같은 운동은 처음 것 · 세트 1~20.
     한 세트 목표 횟수(reps 1~999) · 중량(kg 0~500 · 0은 맨몸, 값 없음은 미지정)은 있을 때만 그대로 둔다 — 운동 자세 앱 「카운팅」이 저장한 루틴에 넣고, 홈이 루틴을 고쳐 다시 써도 남게 (2026-12-24) */
  function extra(x, o) {
    var r = Math.round(+x.reps); if (r >= 1 && r <= 999) o.reps = r;
    var k = Math.round(+x.kg * 10) / 10; if (x.kg === 0 || (k > 0 && k <= 500)) o.kg = k;
    return o;
  }
  function items(a, nameFn) {
    var out = [], seen = {};
    (Array.isArray(a) ? a : []).forEach(function (x) {
      if (!x || typeof x !== "object" || out.length >= MAX_ITEMS) return;
      var ex = clean(x.ex); if (nameFn) ex = clean(nameFn(ex)); if (!ex || seen[ex]) return;
      seen[ex] = 1; out.push(extra(x, { ex: ex, sets: setsOf(x.sets) }));
    });
    return out;
  }
  /* 그날 계획 — 운동이 하나도 없으면 계획 없음(null) */
  function plan(p, nameFn) {
    if (!p || typeof p !== "object") return null;
    var it = items(p.items, nameFn); if (!it.length) return null;
    return { items: it, name: clean(p.name), src: String(p.src || ""), startedAt: typeof p.startedAt === "string" ? p.startedAt : "", at: typeof p.at === "string" ? p.at : "" };
  }
  /* 저장한 루틴 목록 — 틀린 줄 · 같은 id 버림, 이름 없으면 「루틴 n」 */
  function list(doc, nameFn) {
    var out = [], ids = {};
    ((doc && Array.isArray(doc.list)) ? doc.list : []).forEach(function (r) {
      if (!r || typeof r !== "object" || out.length >= MAX_LIST) return;
      var id = String(r.id || ""), it = items(r.items, nameFn); if (!id || ids[id] || !it.length) return;
      ids[id] = 1; var o = { id: id, name: clean(r.name) || "루틴 " + (out.length + 1), items: it, at: typeof r.at === "string" ? r.at : "" }; if (r.fav === true) o.fav = true; out.push(o);
    });
    return out;
  }
  /* 문서에서 루틴 목록 밖에 지킬 칸 — ★ 한 습관 루틴 id(rtFav). 읽은 문서로 만들어 toDoc 에 넘긴다 */
  function keep(doc) { var a = doc && Array.isArray(doc.rtFav) ? doc.rtFav.filter(function (x) { return typeof x === "string" && x; }).slice(0, 50) : []; return { rtFav: a }; }
  function toDoc(l, now, kp) {
    var d = { list: l.map(function (r) { var o = { id: r.id, name: r.name, items: r.items.map(function (x) { return extra(x, { ex: x.ex, sets: x.sets }); }), at: r.at || "" }; if (r.fav) o.fav = true; return o; }), updatedAt: now || new Date().toISOString() };
    if (kp && kp.rtFav && kp.rtFav.length) d.rtFav = kp.rtFav.slice();
    return d;
  }
  /* ★ 먼저(목록 차례 그대로) — 화면에 늘어놓을 때만. 저장 차례는 안 바꾼다 */
  function favFirst(l) { return l.filter(function (r) { return r.fav; }).concat(l.filter(function (r) { return !r.fav; })); }
  /* 같은 이름 루틴(띄어쓰기 · 대소문자 무시) — 고치는 루틴 자신은 뺀다 */
  function key(s) { return clean(s).replace(/\s/g, "").toLowerCase(); }
  function nameTaken(l, name, exceptId) { var k = key(name); return !!k && l.some(function (r) { return r.id !== exceptId && key(r.name) === k; }); }
  function newId(l) { var id; do { id = "w" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); } while (l.some(function (r) { return r.id === id; })); return id; }
  /* 줄 옮기기 · 빼기 · 세트 바꾸기 · 운동 넣고 빼기 — 늘 새 배열 */
  function move(it, i, d) { var a = it.slice(), j = i + d; if (i < 0 || i >= a.length || j < 0 || j >= a.length) return a; var x = a[i]; a[i] = a[j]; a[j] = x; return a; }
  function drop(it, i) { return it.filter(function (_, k) { return k !== i; }); }
  function setSets(it, i, d) { return it.map(function (x, k) { return k === i ? Object.assign({}, x, { sets: Math.min(MAX_SETS, Math.max(1, x.sets + d)) }) : x; }); }
  function toggle(it, ex, sets) { ex = clean(ex); if (!ex) return it.slice(); var has = it.some(function (x) { return x.ex === ex; }); if (has) return it.filter(function (x) { return x.ex !== ex; }); if (it.length >= MAX_ITEMS) return it.slice(); return it.concat([{ ex: ex, sets: setsOf(sets) }]); }
  function same(a, b) { return JSON.stringify(items(a)) === JSON.stringify(items(b)); }
  /* 진행 — es = 그날 세트(WOLOG.entries). 운동마다 한 세트 = 기록 한 줄(구간 세트도 한 세트). 읽지 못한 줄은 세지 않는다.
     next = 목표를 다 못 채운 첫 운동(계획 차례), 다 했으면 -1. extra = 계획 밖에서 한 운동 */
  function progress(p, es) {
    var cnt = {}, order = [];
    (es || []).forEach(function (e) { if (!e || e.raw != null || !e.ex) return; if (!cnt[e.ex]) { cnt[e.ex] = 0; order.push(e.ex); } cnt[e.ex]++; });
    var rows = (p ? p.items : []).map(function (x) { var n = cnt[x.ex] || 0; return { ex: x.ex, sets: x.sets, done: n, full: n >= x.sets }; });
    var next = -1; for (var i = 0; i < rows.length; i++) if (!rows[i].full) { next = i; break; }
    var inPlan = {}; rows.forEach(function (r) { inPlan[r.ex] = 1; });
    return {
      rows: rows, next: next,
      doneSets: rows.reduce(function (a, r) { return a + Math.min(r.done, r.sets); }, 0),
      totalSets: rows.reduce(function (a, r) { return a + r.sets; }, 0),
      doneEx: rows.filter(function (r) { return r.full; }).length,
      extra: order.filter(function (x) { return !inPlan[x]; }).map(function (x) { return { ex: x, n: cnt[x] }; })
    };
  }
  /* 시작 시각 「21:05」 — ISO 가 아니면 "" */
  function hm(iso) { var d = iso ? new Date(iso) : null; if (!d || isNaN(d)) return ""; var p = function (n) { return (n < 10 ? "0" : "") + n; }; return p(d.getHours()) + ":" + p(d.getMinutes()); }
  /* ── 이름 붙인 루틴 (2026-12-27 13:13 동욱 「루틴 즐겨찾기도 넣고 … 루틴에 이름을 붙힐수도」) — 홈 「바로 세기」 · 운동 자세 「카운팅」이 같은 규칙으로 marks/woplans 에 쓴다.
     오늘 세는 목록(세션 줄 { key, sets, kg })을 루틴 줄 { ex, sets, kg } 로 — 목표 횟수는 넣지 않는다(횟수는 세면서). 원본 루틴은 그 루틴을 고르고 「덮어쓰기」를 눌러야만 바뀐다 */
  function ofSession(its) { return items((its || []).map(function (x) { return { ex: x.key, sets: x.sets, kg: x.kg }; })); }
  /* 루틴 원본(r.items)과 오늘 목록이 같은가 — 운동 · 차례 · 세트 · 중량만 본다(예전 루틴에 남은 목표 횟수는 안 봄) */
  function sameAsSession(rItems, its) { var f = function (a) { return items(a).map(function (x) { return [x.ex, x.sets, x.kg || 0]; }); }; return JSON.stringify(f(rItems)) === JSON.stringify(f(ofSession(its))); }
  /* 새 루틴 — 이름이 비었거나(name) 같은 이름이 있거나(taken) 50개가 찼거나(full) 운동이 없으면(empty) { err }. 되면 { list, id } (새 배열, 맨 뒤에 하나) */
  function saveNew(l, name, its, fav, now) {
    name = clean(name); if (!its || !its.length) return { err: "empty" }; if (!name) return { err: "name" };
    if (nameTaken(l, name, "")) return { err: "taken" }; if (l.length >= MAX_LIST) return { err: "full" };
    var id = newId(l), r = { id: id, name: name, items: its, at: now || new Date().toISOString() }; if (fav) r.fav = true;
    return { list: l.concat([r]), id: id };
  }
  /* 그 루틴만 고친 목록으로(이름 · id · ★ 그대로) — 없으면 null */
  function overwrite(l, id, its, now) { var hit = false, o = l.map(function (r) { if (r.id !== id) return r; hit = true; return Object.assign({}, r, { items: its, at: now || new Date().toISOString() }); }); return hit && its.length ? o : null; }
  /* ★ 켜고 끄기 — 그 줄의 fav 만(차례 · 이름 · 운동 그대로) */
  function setFav(l, id, on) { return l.map(function (r) { if (r.id !== id) return r; var o = Object.assign({}, r); if (on) o.fav = true; else delete o.fav; return o; }); }
  return { MAX_ITEMS: MAX_ITEMS, MAX_SETS: MAX_SETS, DEF_SETS: DEF_SETS, MAX_LIST: MAX_LIST, clean: clean, items: items, plan: plan, list: list, keep: keep, toDoc: toDoc, favFirst: favFirst, nameTaken: nameTaken, newId: newId,
    move: move, drop: drop, setSets: setSets, toggle: toggle, same: same, progress: progress, hm: hm, ofSession: ofSession, sameAsSession: sameAsSession, saveNew: saveNew, overwrite: overwrite, setFav: setFav };
})();
if (typeof module !== "undefined" && module.exports) module.exports = WOPLAN;
