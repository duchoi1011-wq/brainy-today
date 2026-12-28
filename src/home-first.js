/* 🏠 홈 첫 화면 「지금 정할 것」 셈 한 곳 (2026-12-28 동욱이 고른 초안 — 지금 정할 것 하나 → 내 프로젝트 → 나머지는 눌러야 나옴).
   정할 것 = 업무 판에서 동욱만 정할 수 있는 일 + 활성 채널의 「컨펌 대기」 대본. 첫 화면 · 업무 한 줄 · 맡긴 업무의 「내 결정」이 모두 이 셈을 쓴다(수가 어디서나 같게).
   · 대본 기준은 콘텐츠 관제(cw.html scrWaitN)와 같다: 열쇠 있음 · 제작 전 · 컨펌 전 · 상태가 「컨펌 대기」 · 비활성 채널 · 보관 · 지운 대본은 뺌.
   · 업무 판의 「대본부터 정하기」가 같은 대본이면 한 번만 센다. 그 대본이 이미 컨펌됐으면(판이 옛것) 세지 않는다.
   · 준비가 덜 된 결재(OPSA.mode "not")는 세지 않는다.
   순수 계산 — 브라우저(window.HFIRST)와 Node 시험(tests/home/first.cjs) 둘 다에서 돈다. */
(function (root) {
  "use strict";
  var WAIT = "컨펌 대기";
  function str(v) { return String(v == null ? "" : v); }
  function own(o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); }
  function sid(b, k) { return "s:" + b + "|" + k; }
  /* 관제 문서의 채널에서 첫 화면에 쓸 대본 칸만 */
  function slim(b) {
    var p = (b && b.plan) || {};
    return { inactive: p.inactive === true, scripts: (Array.isArray(p.scripts) ? p.scripts : []).filter(function (s) { return s && s.key; }).map(function (s) {
      return { key: str(s.key), title: str(s.title), concept: str(s.concept), week: str(s.week), state: str(s.state), conf: str(s.conf), work: str(s.work) };
    }) };
  }
  /* set = 기획 앱 설정(ct.set/<채널>) — 읽었으면 그쪽이 정본, 아직이면(undefined) 관제에 실린 값 */
  function off(b, set) { return set && typeof set.inactive === "boolean" ? set.inactive : !!b.inactive; }
  function isWait(s, set) {
    if (s.work || s.state !== WAIT) return false;
    if (set) return !own(set.confirm, s.key) && !own(set.gone, "script:" + s.key) && !(own(set.scArch, s.key) && set.scArch[s.key]);
    return !s.conf;
  }
  /* 채널 차례는 관제 그대로 · 채널 안에서는 새 주 먼저 */
  function scripts(brands, sets) {
    var out = [];
    (brands || []).forEach(function (b) {
      var set = (sets || {})[b.id]; if (off(b, set)) return;
      (b.scr || []).filter(function (s) { return isWait(s, set); }).map(function (s, i) { return { s: s, i: i }; })
        .sort(function (x, y) { return y.s.week.localeCompare(x.s.week) || x.i - y.i; })
        .forEach(function (x) { out.push({ id: sid(b.id, x.s.key), kind: "script", bid: b.id, bname: b.name, key: x.s.key, title: x.s.title, concept: x.s.concept, week: x.s.week }); });
    });
    return out;
  }
  function planRef(href) {   /* 콘텐츠 기획 대본 주소 → { b, sc } */
    var m = /\/content-plan\/(?:index\.html)?\?([^#]*)/.exec(str(href)), b = "", sc = "";
    if (!m) return null;
    m[1].split("&").forEach(function (p) { var i = p.indexOf("="), k = p.slice(0, i), v = p.slice(i + 1).replace(/\+/g, " "); try { v = decodeURIComponent(v); } catch (e) {} if (k === "b") b = v; if (k === "sc") sc = v; });
    return b && sc ? { b: b, sc: sc } : null;
  }
  /* ops: [{ id, title, q, then, script(대본 결재인가), href, ready }] — 업무 판의 「내 결정」. 멈춰 있는 일이 있는 것부터, 그다음 대본 */
  function merge(ops, scr, brands) {
    var by = {}, used = {}, first = [];
    scr.forEach(function (x) { by[x.id] = x; });
    (ops || []).forEach(function (o) {
      if (o.ready === false) return;
      var r = o.script ? planRef(o.href) : null, hit = r && by[sid(r.b, r.sc)];
      if (hit) { if (!used[hit.id]) { used[hit.id] = 1; first.push(Object.assign({}, hit, { op: o.id, opTitle: o.title, rec: o.rec || "" })); } return; }
      var known = r && (brands || []).some(function (b) { return b.id === r.b && (b.scr || []).some(function (s) { return s.key === r.sc; }); });
      if (known) return;   /* 채널에 있는 대본인데 이제 기다리지 않음 = 이미 정함 */
      first.push({ id: "o:" + o.id, kind: "op", op: o.id, title: o.title, q: o.q, then: o.then, why: o.why, rec: o.rec || "", script: !!o.script, href: o.href });
    });
    return first.concat(scr.filter(function (x) { return !used[x.id]; }));
  }
  function groups(list) {
    var out = [], by = {};
    list.forEach(function (x) { var k = x.kind === "script" ? x.bid : "_op"; if (!by[k]) out.push(by[k] = { k: k, name: x.kind === "script" ? x.bname : "맡긴 업무", items: [] }); by[k].items.push(x); });
    return out;
  }
  /* 지금 볼 것 — 고른 것이 사라졌으면(정했으면) 그 자리의 다음 것 */
  function at(list, cur) {
    if (!list.length) return -1;
    if (cur && cur.id) { for (var i = 0; i < list.length; i++) if (list[i].id === cur.id) return i; return Math.min(cur.i || 0, list.length - 1); }
    return 0;
  }
  function plain(s) { return str(s).replace(/\*\*/g, "").replace(/\s+/g, " ").trim(); }
  /* 대본 요약 글 → { one: 한 줄, steps: 줄거리 } */
  function brief(text) {
    var one = "", steps = [], on = false, any = [];
    str(text).split("\n").forEach(function (raw) {
      var l = plain(raw), m = /^-\s*한 줄:\s*(.+)$/.exec(l); if (!l) return;
      if (m) { one = m[1]; return; }
      if (/^-\s*(?:흐름|이야기 줄기)/.test(l)) { on = true; return; }
      var n = /^(?:-\s*)?\d+\.\s*(.+)$/.exec(l);
      if (n && (on || !/^\s/.test(raw))) { steps.push(n[1].replace(/\s*·\s*약 \d+\s?(?:초|분)$/, "").replace(/^훅:\s*/, "")); return; }
      if (/^-\s/.test(l)) on = false;
      any.push(l.replace(/^-\s*/, ""));
    });
    if (!one && !steps.length) { if (any.length > 1) steps = any; else one = any[0] || ""; }
    return { one: one, steps: steps };
  }
  var api = { slim: slim, scripts: scripts, planRef: planRef, merge: merge, groups: groups, at: at, brief: brief };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.HFIRST = api;
})(typeof window !== "undefined" ? window : globalThis);
