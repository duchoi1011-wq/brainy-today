/* 내 몸 — 근력 기록 → 부위별 자극 · 회복 · 추천 (계산만, 2026-12-28 동욱 「내 근력한 것을 봐서 몸에 근력운동으로 어느 데미지가 들어갔고 어느 부위운동할수 있었는지 … 쉬어있는 근육부위에 따른 추천운동」).
   화면은 pose-body.js, 시험은 tests/ps/body.cjs. 읽기만 — 저장은 없다.
   · 주로 쓰는 부위 = 위키 운동의 부위 · 세부 부위(e.part · e.sub), 자세에 「타깃」이 있으면 그 타깃이 먼저. 한 세트 = 1.
   · 같이 쓰는 부위(ALSO) · 다르게 적은 이름(ALIAS) · 위키에 없는 흔한 운동(OWN)만 여기 표로 둔다. 같이 쓰는 부위는 한 세트 = 0.5.
   · 회복 시간은 추정이다 — 큰 부위 72시간 · 작은 부위 48시간을 기준으로 그날 그 부위 세트가 적으면 짧게(0.5세트 55% ~ 5세트부터 100%). 통증 · 수면 · 강도는 모른다.
   · 이름으로 부위를 알 수 없는 기록은 버리지 않고 unk 로 돌려준다. 준비운동 · 달리기는 근력 자극으로 세지 않는다(skip). */
var BODY = (function () {
  var REG = [
    ["quad", "하체", "허벅지 앞", 72], ["ham", "하체", "허벅지 뒤", 72], ["glute", "하체", "엉덩이", 72], ["calf", "하체", "종아리", 48],
    ["chest", "가슴", "가슴", 72],
    ["lat", "등", "광배", 72], ["upback", "등", "등 상부", 72], ["lowback", "등", "허리", 72],
    ["fdelt", "어깨", "전면", 48], ["sdelt", "어깨", "측면", 48], ["rdelt", "어깨", "후면", 48],
    ["bi", "팔", "이두", 48], ["tri", "팔", "삼두", 48], ["fore", "팔", "전완", 48],
    ["abs", "코어", "복근", 48], ["obl", "코어", "옆구리", 48]
  ].map(function (x) { return { k: x[0], part: x[1], sub: x[2], h: x[3], name: x[1] === "어깨" ? "어깨 " + x[2] : x[2] }; });
  var BY = {}; REG.forEach(function (r) { BY[r.k] = r; });
  var LEGS = ["quad", "ham", "glute", "calf"];
  /* 위키 세부 부위가 비었거나 「그 밖」일 때 */
  var PART = { "하체": ["quad", "glute"], "가슴": ["chest"], "등": ["lat", "upback"], "어깨": ["fdelt", "sdelt"], "팔": ["bi", "tri"], "코어": ["abs"] };
  /* 자세 「타깃」 글 → 부위 (앞에서부터 모두 찾는다) */
  var TGT = [[/엉덩이|둔근/, "glute"], [/허벅지\s*뒤|뒤\s*허벅지|뒷\s*허벅지|햄스트링/, "ham"], [/허벅지\s*앞|앞\s*허벅지|대퇴\s*사두/, "quad"], [/종아리/, "calf"], [/광배/, "lat"], [/승모|등\s*상부|능형/, "upback"], [/가슴/, "chest"],
    [/삼두/, "tri"], [/상완근|이두/, "bi"], [/전완|팔뚝|상완요골|손목|손가락/, "fore"], [/복근/, "abs"], [/옆구리|복사근/, "obl"], [/전면\s*어깨|어깨\s*전면/, "fdelt"], [/측면\s*어깨|어깨\s*측면/, "sdelt"], [/후면\s*어깨|어깨\s*후면/, "rdelt"]];
  /* 같이 쓰는 부위 — 위키 운동 이름 기준. main = 위키에 세부 부위가 없는 맨몸운동의 주 부위 */
  var ROW = ["upback", "rdelt", "bi"], PRESS = ["tri", "fdelt"];
  var ALSO = {
    "푸쉬업": { main: ["chest"], also: PRESS }, "90도 푸쉬업": { main: ["fdelt"], also: ["chest", "tri", "abs"] }, "견갑 푸쉬업": { main: ["upback"], also: ["chest"] },
    "플란체": { main: ["fdelt"], also: ["chest", "bi", "abs"] }, "핸드스탠드 푸쉬업": { main: ["fdelt"], also: ["tri", "upback"] },
    "턱걸이": { also: ["upback", "bi", "fore"] }, "랫풀다운": { also: ["upback", "bi"] }, "덤벨 로우": { also: ROW }, "리니어 로우": { also: ROW }, "시티드 로우": { also: ROW }, "하이로우": { also: ROW },
    "바벨 로우": { also: ROW.concat("lowback") }, "인버티드 로우": { also: ["lat", "rdelt", "bi"] }, "프론트레버": { also: ["abs"] }, "슈러그": { also: ["fore"] },
    "벤치프레스": { also: PRESS }, "체스트 프레스": { also: PRESS }, "디클라인 프레스": { also: PRESS }, "딥스": { also: PRESS },
    "덤벨 숄더 프레스": { also: ["sdelt", "tri"] }, "머신 숄더 프레스": { also: ["sdelt", "tri"] }, "바벨 숄더 프레스": { also: ["sdelt", "tri"] }, "업라이트 로우": { also: ["upback"] },
    "벤트오버 레터럴 레이즈": { also: ["upback"] }, "YTW 레이즈": { also: ["upback"] }, "클로즈그립 벤치프레스": { also: ["chest", "fdelt"] }, "해머 컬": { also: ["fore"] },
    "스쿼트": { also: ["glute", "lowback"] }, "런지": { also: ["glute", "ham"] }, "불가리안 스플릿 스쿼트": { also: ["glute", "ham"] }, "하체 머신": { also: ["glute"] },
    "스티프 레그 데드리프트": { also: ["glute", "lowback"] }, "힙 운동": { also: ["ham"] }
  };
  /* 기록에 다르게 적는 이름 → 위키 운동 이름 (띄어쓰기 무시). 긴 것부터 본다 */
  var ALIAS = {
    "사레레": "사이드 레터럴 레이즈", "사이드레이즈": "사이드 레터럴 레이즈", "벤트오버사레레": "벤트오버 레터럴 레이즈", "푸시업": "푸쉬업", "푸샵": "푸쉬업", "풀업": "턱걸이", "친업": "턱걸이", "맥길": "턱걸이",
    "워킹런지": "런지", "불가리안스쿼트": "불가리안 스플릿 스쿼트", "행잉레그레이즈": "레그레이즈", "행인레그레이즈": "레그레이즈", "트라이셉익스텐션": "라잉 트라이셉 익스텐션", "킥백": "트라이셉 킥백",
    "프레스다운": "케이블 프레스다운", "푸시다운": "케이블 프레스다운", "리스트컬": "전완근 운동", "손목컬": "전완근 운동", "악력기": "악력기 훈련", "이두컬": "덤벨 컬", "팔굽혀펴기": "푸쉬업", "랫풀": "랫풀다운", "숄더프레스": "덤벨 숄더 프레스", "벤치": "벤치프레스"
  };
  /* 위키에 없지만 부위가 분명한 운동 */
  var OWN = { "데드리프트": { main: ["ham", "glute"], also: ["lowback", "upback", "fore"] }, "레그프레스": { main: ["quad"], also: ["glute"] }, "힙쓰러스트": { main: ["glute"], also: ["ham"] }, "플랭크": { main: ["abs"], also: ["obl"] }, "크런치": { main: ["abs"], also: [] }, "윗몸일으키기": { main: ["abs"], also: [] } };
  /* 뜻이 여럿인 짧은 별명 — 다른 부위 말이 붙으면 부분으로 맞추지 않는다(「맥길 컬업」은 코어, 「글루트 킥백」은 엉덩이) */
  var NOT = { "맥길": /./, "킥백": /글루트|둔근|엉덩이|힙|레그|동키/ };
  var SKIP = ["준비운동", "달리기"];

  function nk(s) { return String(s == null ? "" : s).replace(/\s+/g, "").toLowerCase(); }
  function longest(q, keys) { var hit = ""; keys.forEach(function (k) { if (nk(k).length > nk(hit).length && nk(k).length >= 2 && q.indexOf(nk(k)) >= 0) hit = k; }); return hit; }
  /* 기록 이름 → { e(위키 운동), form } · { own } · null */
  function match(name, exs) {
    var parts = String(name || "").split(" · "), q0 = nk(name), i, e, f;
    var find = function (n) { var k = nk(n); return (exs || []).filter(function (x) { return x && (nk(x.name) === k || nk(x.file) === k); })[0] || null; };
    if (!q0) return null;
    e = find(name); if (e) return { e: e, form: null };
    for (i = parts.length - 1; i > 0; i--) { e = find(parts.slice(0, i).join(" · ")); if (e) { f = nk(parts.slice(i).join(" · ")); return { e: e, form: (e.forms || []).filter(function (x) { return nk(x["이름"]) === f; })[0] || null }; } }
    var a = Object.keys(ALIAS).filter(function (k) { return nk(k) === q0; })[0]; if (a && (e = find(ALIAS[a]))) return { e: e, form: null };
    if (OWN[Object.keys(OWN).filter(function (k) { return nk(k) === q0; })[0]]) return { own: OWN[Object.keys(OWN).filter(function (k) { return nk(k) === q0; })[0]] };
    /* 앞뒤에 말이 더 붙은 이름(「중량 풀업」 「뉴트럴 그립 풀업」 「인클라인 벤치프레스」) — 가장 길게 들어맞는 것 */
    var byN = {}; (exs || []).forEach(function (x) { if (x && x.name) byN[x.name] = 1; });
    var L = longest(q0, Object.keys(byN).concat(Object.keys(ALIAS).filter(function (k) { return !(NOT[k] && NOT[k].test(q0)); }), Object.keys(OWN))); if (!L) return null;
    e = find(L) || (ALIAS[L] && find(ALIAS[L])); if (e) return { e: e, form: null };
    return OWN[L] ? { own: OWN[L] } : null;
  }
  function targets(form) { var t = String((form && form["타깃"]) || ""); return t ? TGT.filter(function (x) { return x[0].test(t); }).map(function (x) { return x[1]; }) : []; }
  /* 운동(자세) → { main: [부위], also: [부위] } · 준비운동 · 달리기 = { skip } · 전신처럼 부위를 못 나누면 null */
  function muscles(e, form) {
    if (!e) return null; if (SKIP.indexOf(e.part) >= 0) return { skip: true, main: [], also: [] };
    var x = ALSO[e.name] || {}, main = REG.filter(function (r) { return r.part === e.part && (r.sub === e.sub || (r.part === "가슴")); }).map(function (r) { return r.k; });
    if (!main.length) main = x.main || PART[e.part] || [];
    var also = x.also || [], t = targets(form);
    if (t.length) { also = also.concat(main); main = t; }
    if (!main.length) return null;
    main = uniq(main); return { main: main, also: uniq(also).filter(function (k) { return main.indexOf(k) < 0; }) };
  }
  function uniq(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }
  function when(day, at, now) {
    var m = /^(\d{1,2}):(\d{2})$/.exec(at || ""), p = day.split("-");
    var t = m ? new Date(+p[0], p[1] - 1, +p[2], +m[1], +m[2]).getTime() : new Date(+p[0], p[1] - 1, +p[2], 23, 59).getTime();   /* 시각을 안 적은 세트는 그날 맨 끝으로 — 덜 쉰 쪽으로 본다 */
    return Math.min(t, now);
  }
  /* 하루 기록(WOLOG.entries) → { day, n, list:[{ ex, n, at, mus, name }], unk:[글], skip:[이름], reg:{ 부위: { s: 세트, t: 마지막 시각 } } } */
  function dayOf(day, es, exs, now) {
    var by = {}, o = { day: day, n: 0, list: [], unk: [], skip: [], reg: {} };
    (es || []).forEach(function (x) {
      if (x.raw != null) { if (String(x.raw).trim()) o.unk.push(String(x.raw).trim()); return; }
      if (!(+x.rep > 0)) return;
      var b = by[x.ex]; if (!b) { var m = match(x.ex, exs); b = by[x.ex] = { ex: x.ex, n: 0, at: "", t: 0, e: m && m.e || null, form: m && m.form || null, mus: m ? (m.own ? m.own : muscles(m.e, m.form)) : null }; if (b.mus && b.mus.skip) o.skip.push(x.ex); else { o.list.push(b); if (!b.mus) o.unk.push(x.ex); } }
      if (b.mus && b.mus.skip) return;
      b.n++; o.n++; var t = when(day, x.at, now); if (t > b.t) b.t = t;
    });
    o.list.forEach(function (b) { if (!b.mus) return; var put = function (k, w) { var r = o.reg[k] = o.reg[k] || { s: 0, t: 0 }; r.s += b.n * w; r.t = Math.max(r.t, b.t); }; b.mus.main.forEach(function (k) { put(k, 1); }); b.mus.also.forEach(function (k) { put(k, 0.5); }); });
    return o;
  }
  function need(k, s) { return BY[k].h * Math.min(1, 0.5 + 0.1 * s); }
  /* 부위마다 지금 상태 — days = dayOf 들. st: rest(쉬는 중) · near(거의 · 70%부터) · ok(운동 가능) · none(기록 없음) */
  function state(days, now) {
    var o = {}, wk = now - 7 * 864e5;
    REG.forEach(function (r) {
      var x = { k: r.k, pct: 100, left: 0, last: "", t: 0, s: 0, s7: 0, st: "none" }, worst = Infinity;
      days.forEach(function (d) {
        var g = d.reg[r.k]; if (!g) return;
        if (g.t > x.t) { x.t = g.t; x.last = d.day; x.s = g.s; }
        if (g.t >= wk) x.s7 += g.s;
        var n = need(r.k, g.s) * 36e5, f = Math.max(0, now - g.t) / n; x.left = Math.max(x.left, n - (now - g.t)); if (f < worst) worst = f;
      });
      if (x.t) { x.pct = Math.min(100, Math.floor(worst * 100)); x.left = Math.max(0, Math.ceil(x.left / 36e5)); x.st = x.pct >= 100 ? "ok" : x.pct >= 70 ? "near" : "rest"; }
      o[r.k] = x;
    });
    return o;
  }
  /* 최근 48시간 러닝 합계(km) — 5km 이상이면 하체는 「가볍게」 */
  function actT(a) { return a && a.date ? when(a.date, a.time, Infinity) : 0; }
  function isRun(a) { return !!a && /러닝|달리기|running/i.test(a.type || ""); }
  function isLift(a) { return !!a && /근력|웨이트|strength/i.test(a.type || ""); }
  function legKm(acts, now) { return Math.round((acts || []).filter(function (a) { var t = actT(a); return isRun(a) && t <= now + 864e5 && now - t <= 48 * 36e5; }).reduce(function (s, a) { return s + (+a.km || 0); }, 0) * 10) / 10; }
  /* 추천 — 부위마다 { st } 를 같이 준다: ok = 다 쉰 것을 기록으로 확인한 부위, none = 28일 기록이 없는 부위(다 쉬었다고 단정하지 않는다 — 화면이 따로 보인다). ok 먼저 · 오래 쉰 차례 · 러닝 뒤 하체는 뒤로.
     운동은 그 부위를 주로 쓰는 것 중 주 · 같이 쓰는 부위가 하나라도 쉬는 중 · 거의 회복이면 뺀다. ★ → 해 본 것 → 위키 차례. o.all 이면 쉬는 부위 · 덜 쉰 운동까지(부위 자세히 — tired 로 표시) */
  function recommend(o) {
    var st = o.state, heavy = (o.legKm || 0) >= 5, done = o.done || {}, out = [];
    REG.forEach(function (r, i) {
      var s = st[r.k]; if (!o.all && s.st !== "ok" && s.st !== "none") return;
      var L = []; (o.poses || []).forEach(function (p, j) {   /* poses = [{ e, form, fav }] 보이는 자세 전부 */
        var m = muscles(p.e, p.form); if (!m || m.skip || m.main.indexOf(r.k) < 0) return;
        var tired = uniq(m.main.concat(m.also)).filter(function (k) { return st[k].st === "rest" || st[k].st === "near"; });
        if (tired.length && !o.all) return;
        L.push({ e: p.e, form: p.form, fav: !!p.fav, tired: tired, did: !!done[p.e.name], j: j });
      });
      L.sort(function (a, b) { return (a.tired.length > 0) - (b.tired.length > 0) || b.fav - a.fav || b.did - a.did || a.j - b.j; });
      var seen = {}; L = L.filter(function (x) { if (seen[x.e.name]) return false; seen[x.e.name] = 1; return true; });
      out.push({ k: r.k, i: i, st: s.st, t: s.t, run: heavy && LEGS.indexOf(r.k) >= 0, ex: L });
    });
    return out.sort(function (a, b) { return (a.st === "none") - (b.st === "none") || a.run - b.run || (a.ex.length === 0) - (b.ex.length === 0) || a.t - b.t || a.i - b.i; });
  }
  /* 가민 근력 시간에 견줘 적힌 세트가 너무 적은 날 — 빠진 기록이 있으면 추천이 틀린다. 세트 하나에 8분 넘게 걸린 셈이거나 가민 세트 수가 더 많으면 */
  function gaps(acts, days, now) {
    var by = {}; (acts || []).forEach(function (a) { if (!isLift(a) || now - actT(a) > 7 * 864e5 || !((+a.min || 0) >= 20)) return; var g = by[a.date] = by[a.date] || { day: a.date, min: 0, sets: 0 }; g.min += +a.min; g.sets += +a.sets || 0; });
    return Object.keys(by).sort().reverse().map(function (d) { var x = days.filter(function (y) { return y.day === d; })[0]; by[d].app = x ? x.n : 0; return by[d]; })
      .filter(function (g) { return !g.app || g.sets > g.app || g.min / g.app > 8; });
  }
  function ymd(t) { var d = new Date(t), p = function (n) { return (n < 10 ? "0" : "") + n; }; return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()); }
  function monday(t) { var d = new Date(t); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d; }
  /* 주마다 러닝 — 최근 n주(월요일 시작), 오래된 주부터 [{ wk, km, n, min }] */
  function weeks(acts, now, n) {
    var W = [], i, m = monday(now); for (i = n - 1; i >= 0; i--) { var d = new Date(m); d.setDate(d.getDate() - 7 * i); W.push({ wk: ymd(d), km: 0, n: 0, min: 0 }); }
    (acts || []).forEach(function (a) { if (!isRun(a) || !a.date) return; var p = a.date.split("-"), k = ymd(monday(new Date(+p[0], p[1] - 1, +p[2], 12))); W.forEach(function (w) { if (w.wk === k) { w.km += +a.km || 0; w.min += +a.min || 0; w.n++; } }); });
    W.forEach(function (w) { w.km = Math.round(w.km * 10) / 10; }); return W;
  }
  function pace(km, min) { if (!(km >= 0.3) || !(min > 0)) return ""; var s = Math.round(min * 60 / km); return Math.floor(s / 60) + ":" + (s % 60 < 10 ? "0" : "") + s % 60; }
  return { REG: REG, BY: BY, LEGS: LEGS, ALSO: ALSO, ALIAS: ALIAS, OWN: OWN, match: match, muscles: muscles, dayOf: dayOf, need: need, state: state, legKm: legKm, recommend: recommend, gaps: gaps, weeks: weeks, pace: pace, isRun: isRun, isLift: isLift, ymd: ymd, monday: monday };
})();
if (typeof module !== "undefined" && module.exports) module.exports = BODY;
