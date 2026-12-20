/* ---------- 내 태스크 찾기 — 오늘 하루 검토 줄에서 이을 태스크를 찾고 추천한다 (DAYFIND, 2026-12-18 동욱 「이런 건 내 태스크에서 검색해서 지정할 수 있도록」).
   AI 나 규칙이 후보를 놓치거나 받아쓰기가 틀려도, 줄의 제목 · 원문 · 방법과 실제 태스크의 제목 · 미션 · 프로젝트 · 실행 앱 이름 · 다음 걸음을 맞춰 본다.
   읽기만 한다 — 고르기 · 저장은 화면(home-day.js)이 사람 확인 뒤에.

   docs[i] = { key, title, mission, project, app(실행 앱 이름), next(다음 걸음), st(doing|todo|hold|done), today(오늘 줄 상태 | ""), lock(앞 과 먼저) }
   DAYFIND.rank(q, docs, { n })      → [{ key, doc, score, hit[필드], partial, fuzzy }]  입력한 말로 순위 — 띄어쓰기 · 대소문자 무시,
        여러 낱말은 모두 맞는 것만(없으면 절반 이상 맞는 것을 「일부만 맞음」으로), 낱말 일부 · 붙여 쓴 말(「촬영분편집」) · 한 글자 틀린 말도 낮은 순위로.
   DAYFIND.suggest(row, docs, { n, skip }) → [{ key, why, step, score }]  줄 내용으로 추천 — 열린 일만, 갈래(편집 · 실습 · 회의 · 식사)가 다르거나
        말에 없는 곁가지 말(검증 · 점검 · 테스트 · 참고 · 레퍼런스 · 조사 · 리서치)이 제목에 있는 일은 추천하지 않는다.
   DAYFIND.meta(row, doc) → 곁가지 말이면 그 말, 아니면 "" (AI · 규칙 후보도 같은 기준으로 거른다) ---------- */
var DAYFIND = (function () {
  "use strict";
  var W = { title: 5, mission: 3, project: 3, app: 3, next: 2 };
  var FIELDS = ["title", "mission", "project", "app", "next"];
  var FKO = { title: "제목", mission: "미션", project: "프로젝트", app: "실행 앱", next: "다음 걸음" };
  var JOSA = /(?:으로|에서|에게|까지|부터|이랑|로|을|를|이|가|은|는|의|도|만|와|과|에)$/;
  var VEND = /(?:시작하기|진행하기|마치기|끝내기|하기|해서|하고|하는|해요|해)$/;
  function set(s) { var o = Object.create(null); s.split(" ").forEach(function (w) { if (w) o[w] = 1; }); return o; }
  /* 추천에서 뜻 없는 말 · 약한 말(이것만 겹치면 같은 일로 보지 않는다) */
  var STOP = set("오늘 오늘만 새 일 하기 시작 진행 앱 앱으로 어플 불러와 불러오기 써서 이용해서 이용 통해 통해서 그리고 거 것 정도 먼저 다음 바로 지금 하나 한 개 건 편 번 쯤");
  var WEAK = set("실습 회의 미팅 편집 정리 작업 준비 확인 공부 영상 글 컷 자막 촬영 녹음 녹화 업로드 참석 일정 장소 식사 아침 점심 저녁 오전 오후 결과 파일 마무리 완성 만들기 작성 쓰기");
  var META = /검증|점검|테스트|참고|레퍼런스|조사|리서치/;
  var KINDS = [
    { re: /실습/, syn: /실습|과제|교안|차시|part|파트/i },
    { re: /편집/, syn: /편집|컷|자막/ },
    { re: /회의|미팅|모임|면담|세미나/, syn: /회의|미팅|모임|면담|세미나/ },
    { re: /식사|밥/, syn: /식사|밥|끼니/ }
  ];
  var ST_ORD = { doing: 0, todo: 1, hold: 3, done: 4 };

  function nz(s) { return String(s == null ? "" : s).toLowerCase().replace(/[\s·・,.!?()\[\]{}「」『』"'`~\-—–_/:;|<>›»▶#]+/g, ""); }
  /* 끝 조사 · 끝 동사를 뗀 줄기 — 남는 게 두 글자 이상일 때만(「회의」는 그대로) */
  function stem(w) {
    w = nz(w); var v;
    for (var k = 0; k < 2; k++) {
      v = w.replace(VEND, ""); if (v !== w && v.length >= 2) w = v;
      v = w.replace(JOSA, ""); if (v !== w && v.length >= 2) w = v;
    }
    return w;
  }
  function words(s) {
    var seen = Object.create(null), out = [];
    String(s || "").split(/[\s,·]+/).forEach(function (w) { var r = nz(w), st = stem(w); if (!r || seen[st]) return; seen[st] = 1; out.push({ raw: r, st: st }); });
    return out;
  }
  function zOf(d) {
    var key = FIELDS.map(function (f) { return d[f] || ""; }).join("\u0001");
    if (!d.__z || d.__zk !== key) {
      var z = {}; FIELDS.forEach(function (f) { z[f] = nz(d[f]); });
      try { Object.defineProperty(d, "__z", { value: z, writable: true, configurable: true, enumerable: false }); Object.defineProperty(d, "__zk", { value: key, writable: true, configurable: true, enumerable: false }); }
      catch (e) { return z; }
    }
    return d.__z;
  }
  /* 한 낱말이 어느 칸에 맞나 — 그대로 > 붙여 쓴 말 나눠서 > 끝 한 글자 틀림(받아쓰기) */
  function match(t, Z, strict) {
    var best = null;
    FIELDS.forEach(function (f) { var s = Z[f]; if (s && (s.indexOf(t.st) >= 0 || s.indexOf(t.raw) >= 0) && (!best || W[f] > best.v)) best = { f: f, v: W[f] }; });
    if (best || strict) return best;
    var w = t.st, i, a, b;
    if (w.length >= 4) for (i = 2; i <= w.length - 2; i++) {
      a = w.slice(0, i); b = w.slice(i);
      var fa = FIELDS.filter(function (f) { return Z[f].indexOf(a) >= 0; }), fb = FIELDS.filter(function (f) { return Z[f].indexOf(b) >= 0; });
      if (fa.length && fb.length) { var f0 = fa.concat(fb).sort(function (x, y) { return W[y] - W[x]; })[0]; return { f: f0, v: W[f0] * 0.7, split: true }; }
    }
    if (w.length >= 3) {
      a = w.slice(0, w.length - 1);
      FIELDS.forEach(function (f) { if (Z[f].indexOf(a) >= 0 && (!best || W[f] * 0.4 > best.v)) best = { f: f, v: W[f] * 0.4, fz: true }; });
    }
    return best;
  }
  function stOrd(d) { return d.lock ? 2 : ST_ORD[d.st] != null ? ST_ORD[d.st] : 1; }

  function rank(q, docs, o) {
    o = o || {};
    var T = words(q); if (!T.length) return [];
    var whole = nz(q), out = [];
    (docs || []).forEach(function (d) {
      if (!d || !d.key) return;
      var Z = zOf(d), sc = 0, got = 0, hit = Object.create(null), fz = false;
      T.forEach(function (t) { var m = match(t, Z); if (!m) return; got++; sc += m.v; hit[m.f] = 1; if (m.fz) fz = true; });
      if (!got) return;
      if (whole.length >= 2 && Z.title.indexOf(whole) >= 0) sc += 4;
      if (Z.title.indexOf(T[0].st) === 0) sc += 1;
      out.push({ d: d, sc: sc, got: got, hit: Object.keys(hit), fz: fz });
    });
    var all = out.filter(function (x) { return x.got === T.length; }), part = false;
    if (!all.length) { part = true; all = out.filter(function (x) { return x.got >= Math.ceil(T.length / 2); }); }
    all.sort(function (a, b) { return b.sc - a.sc || stOrd(a.d) - stOrd(b.d) || String(a.d.title).localeCompare(String(b.d.title), "ko"); });
    return all.slice(0, o.n || 8).map(function (x) { return { key: String(x.d.key), doc: x.d, score: Math.round(x.sc * 10) / 10, hit: x.hit, partial: part, fuzzy: x.fz }; });
  }

  function kindOf(s) { for (var i = 0; i < KINDS.length; i++) if (KINDS[i].re.test(s)) return KINDS[i]; return null; }
  function meta(row, d) {
    var m = META.exec((d && d.title) || ""); if (!m) return "";
    return META.test([row && row.text, row && row.raw].join(" ")) ? "" : m[0];
  }
  /* 과 번호 — 광고 실습 5개 접두(C · N · M · G · W + 숫자). 「광고 실습 C2」의 C2. C2 와 C20 은 다른 과(숫자 뒤에 숫자가 이어지면 아님).
     C 는 예전처럼 어디서나, N · M · G · W 는 (1) 실제 앱에 그 과가 있고 (2) 광고 맥락이 있거나 코드만 단독일 때만 —
     「맥북 M1 수리」 같은 일반 문장은 과로 보지 않는다. */
  var CODE_RE = /(?:^|[^a-z0-9])([cnmgw])(\d+)(?![0-9a-z])/ig;
  var CODE_FILL = set("마치기 끝내기 하기 시작하기 진행하기 시작 진행 과 실습 오늘 오늘만 하자 해요 해");
  function codesIn(s) {
    var out = [], m, re = new RegExp(CODE_RE.source, "ig"); s = String(s || "");
    while ((m = re.exec(s))) { var c = m[1].toUpperCase() + String(parseInt(m[2], 10)); if (out.indexOf(c) < 0) out.push(c); re.lastIndex = m.index + m[0].length - 1; }
    return out;
  }
  function lessonOf(s) { return codesIn(s)[0] || ""; }   /* 실행 앱 이름(「광고 실습 C2」)의 과 코드 */
  function appBase(s) { return nz(String(s || "").replace(new RegExp(CODE_RE.source, "ig"), " ")); }
  function standalone(s) {
    var rest = String(s || "").replace(new RegExp(CODE_RE.source, "ig"), " ");
    return words(rest).every(function (w) { return CODE_FILL[w.raw] || CODE_FILL[w.st]; });
  }
  function openDoc(d) { return d && d.st !== "done" && d.st !== "hold" && !d.lock; }
  /* 줄이 정확히 가리킨 과 코드 목록(없으면 []) — 실제 앱(docs)에 있는 과만 접두 확장을 받는다 */
  function rowCodes(row, docs) {
    row = row || {};
    var have = Object.create(null); (docs || []).forEach(function (d) { var c = d && lessonOf(d.app); if (c) have[c] = 1; });
    var ad = /광고/.test([row.text, row.raw].join(" "));
    var srcs = [row.text, row.raw];
    for (var i = 0; i < srcs.length; i++) {
      var got = codesIn(srcs[i]).filter(function (c) { return c.charAt(0) === "C" || (have[c] && (ad || standalone(srcs[i]))); });
      if (got.length) return got;
    }
    return [];
  }
  /* 정확히 명시한 과 — [{ key, why, step, score, exact:true }] (열린 과만, 다른 앱 이름을 말했으면 그 앱의 과만) */
  function named(row, docs, o) {
    o = o || {}; row = row || {};
    var codes = rowCodes(row, docs); if (!codes.length) return null;
    var skip = o.skip || {}, out = [], said0 = nz([row.text, row.raw].join(" "));
    var nameD = (docs || []).some(function (d) { var b = d && appBase(d.app); return b && b.length >= 2 && said0.indexOf(b) >= 0 && lessonOf(d.app); });
    (docs || []).forEach(function (d) {
      var c = d && d.key && lessonOf(d.app);
      if (!c || codes.indexOf(c) < 0 || skip[d.key] || !openDoc(d)) return;
      var b = appBase(d.app), has = b.length >= 2 && said0.indexOf(b) >= 0;
      if (nameD && !has) return;   /* 다른 앱 이름을 말했으면 그 앱의 과만 */
      out.push({ d: d, sc: 10 + (has ? 3 : 0), why: "내 태스크에서 찾음 · 실행 앱 " + d.app + " · 과 " + c + " 일치" });
    });
    out.sort(function (a, b) { return b.sc - a.sc || stOrd(a.d) - stOrd(b.d); });
    return out.slice(0, o.n || 3).map(function (x) { return { key: String(x.d.key), why: x.why, step: String(x.d.next || ""), score: Math.round(x.sc * 10) / 10, exact: true }; });
  }
  function suggest(row, docs, o) {
    o = o || {}; row = row || {};
    var text = String(row.text || ""), said = nz([text, row.raw, row.how].join(" "));
    var tt = words(text).filter(function (w) { return !STOP[w.raw] && !STOP[w.st] && !/^\d+[개건편번]?$/.test(w.st); });
    if (!tt.length) return [];
    var strong = tt.filter(function (w) { return !WEAK[w.st] && w.st.length >= 2; }), weak = tt.filter(function (w) { return WEAK[w.st] || w.st.length < 2; });
    var kind = kindOf(text), skip = o.skip || {}, out = [];
    var nm = named(row, docs, o);   /* 줄에 과를 명시했나 — 그러면 그 과만 */
    if (nm) return nm;
    (docs || []).forEach(function (d) {
      if (!d || !d.key || skip[d.key] || !openDoc(d) || meta(row, d)) return;
      if (kind && !kind.syn.test([d.title, d.next].join(" "))) return;   /* 갈래가 다른 일에 억지로 잇지 않는다 */
      var Z = zOf(d), ab = appBase(d.app), sameApp = ab.length >= 2 && said.indexOf(ab) >= 0;
      var by = Object.create(null), sH = 0, core = 0, wH = 0, sc = 0;
      function note(f, w) { (by[f] = by[f] || []).push(w); }
      strong.forEach(function (w) { var m = match(w, Z, true); if (!m) return; sH++; sc += m.v; note(m.f, w.st); if (m.f === "title" || m.f === "next" || m.f === "mission") core++; });
      weak.forEach(function (w) { var m = match(w, Z, true); if (!m) return; wH++; sc += m.v * 0.4; note(m.f, w.st); });
      if (strong.length) { if (!core || sH / strong.length < 0.5) return; }
      else if (!(sameApp && (kind || wH === weak.length)) && !(weak.length >= 2 && wH === weak.length)) return;   /* 약한 말만 있으면 같은 앱 + 같은 갈래, 또는 약한 말이 모두 맞을 때만 */
      if (sameApp) sc += 3;
      if (kind) sc += 1;
      sc *= strong.length ? 0.5 + 0.5 * sH / strong.length : 1;
      if (sc < (o.min || 3)) return;
      var why = FIELDS.filter(function (f) { return by[f] && f !== "app"; }).map(function (f) { return FKO[f] + " 「" + by[f].join(" ") + "」"; });
      if (sameApp) why.push("실행 앱 " + d.app);
      out.push({ d: d, sc: sc, why: "내 태스크에서 찾음 · " + why.join(" · ") });
    });
    out.sort(function (a, b) { return b.sc - a.sc || stOrd(a.d) - stOrd(b.d); });
    return out.slice(0, o.n || 3).map(function (x) { return { key: String(x.d.key), why: x.why, step: String(x.d.next || ""), score: Math.round(x.sc * 10) / 10 }; });
  }

  return { nz: nz, words: words, rank: rank, suggest: suggest, meta: meta, named: named, lessonOf: lessonOf };
})();
if (typeof module !== "undefined" && module.exports) module.exports = DAYFIND;
