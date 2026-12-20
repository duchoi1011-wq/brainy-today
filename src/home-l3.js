/* ---------- L3 태그 — 프로젝트 · 태스크가 지금 L3(분기 목표) 어디에 드는지 (L3, 2026-12-20 동욱 「브레이니 홈 자체가 L3별 어디 포함되는지 태그처럼 파악, 최신 L3에 따른 미션 태스크 정리」).
   화면은 그리지 않는다 — 홈 프로젝트 탭(home-map.js)이 쓴다. node 에서도 돈다(tests/home/l3.cjs).

   재료 snapshot/main.l3 (맥 dash_sync.py _export_l3 가 볼트에서 올림 — 홈은 읽기만):
     { period: "기간 글", list: [{ key: L3 이름, goal, role }] (차례 = Purpose 표 차례),
       hubs: { 허브 이름: { l3: 앵커, st, arch: 보관일(보관 폴더면 늘 채움), due, goal, mis: 「## 미션」 절(### · [[T-…]] 줄만) } } }
   of(d, 프로젝트, 목록)  허브 l3 › 위 프로젝트(parent) 의 l3 › "" — 고리는 한 번만 돈다
   slot(d, 앵커)         지금 L3 목록에 있으면 그 이름, 아니면(빈 값 · 옛 앵커) OUT — 「L3 밖」 칸
   merge(목록, d, 원래 이름들)  정본 프로젝트 목록(중요도 차례)은 그대로 두고, 목록에 없는 허브 중 보관 아닌 것 · 태스크가 가리키는 보관 허브를 뒤에 붙인다
                         (보관 아닌 것: 진행 › 그 밖, L3 차례 › 이름 — 그 뒤에 보관). 붙인 것은 fromHub — 순서는 아직 안 정한 프로젝트.
                         목록에 이미 있는지는 이름 · 줄임 이름(short)을 띄어쓰기 없이 본다 — 같은 허브가 두 번 붙지 않게.
                         「태스크가 가리킨다」는 pick 과 같은 셈 — 정본 · 살아 있는 허브에 먼저 맞으면 보관 허브는 안 붙인다 (2026-12-20 검수)
   hub(d, 이름, 목록)    허브 찾기 — merge 가 「같은 허브」로 보는 셈과 한 규칙: 이름 그대로 › 띄어쓰기 없이 같은 이름 › (목록을 주면) 그 프로젝트 줄임 이름(short).
                         of · 홈 archOf · L3 태그 · 미션 · 멈춤 판정이 다 이것을 쓴다 — 정본이 「큰 일」, 허브가 「큰일」(보관)이어도 보관으로 본다 (2026-12-20 재검수)
   pick(목록, 원래 이름, d)  홈 projOf 와 한 규칙: 이름 그대로 › 줄임 이름 그대로 › 띄어쓰기 없이 이름 › 띄어쓰기 없이 줄임 이름 ›
                         부분 일치(원래 이름이 줄임 이름 · 이름을 품거나 이름이 원래 이름을 품음) 중 더 길게 맞은 것 › 같으면 보관 아닌 것 › 목록 차례.
                         구체적으로 맞은 진행 허브가 목록 앞의 보관 프로젝트 짧은 줄임 이름에 밀리지 않게 (2026-12-20 재검수). 순위는 새로 만들지 않는다 — 고르는 것만.
   stamp(글, 기준 ms)    프로젝트 문서 exportedAt 시각 → ms. 맥은 「12/20 13:45」(한국, 연도 없음)로 올린다 — Date.parse 는 2001년으로 읽어서
                         작업실 문서의 새 상태가 늘 아침 목록에 밀렸다(2026-12-20 재검수). 연도는 기준 시각의 해(이틀 넘게 미래면 지난해), 틀린 날 · 모르는 꼴은 0 ---------- */
var L3 = (function () {
  var OUT = "__none";
  function data(main) {
    var d = main && main.l3;
    return d && Array.isArray(d.list) && d.list.length && d.hubs && typeof d.hubs === "object" ? d : null;
  }
  function keys(d) { return d ? d.list.map(function (x) { return String((x && x.key) || ""); }).filter(Boolean) : []; }
  function info(d, k) { return (d && d.list.filter(function (x) { return x && x.key === k; })[0]) || null; }
  function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function nz(v) { return String(v || "").replace(/\s+/g, ""); }
  var zx = { d: null, m: null };
  function zmap(d) {   /* 띄어쓰기 뺀 이름 → 허브 열쇠(처음 것). 재료가 바뀔 때만 다시 만든다 */
    if (zx.d !== d) { var m = {}; Object.keys(d.hubs).forEach(function (k) { var z = nz(k); if (z && !own(m, z)) m[z] = k; }); zx = { d: d, m: m }; }
    return zx.m;
  }
  function hub(d, name, ps) {
    if (!d || !name) return null;
    if (own(d.hubs, name)) return d.hubs[name] || null;
    var m = zmap(d), z = nz(name);
    if (z && own(m, z)) return d.hubs[m[z]] || null;
    var p = (ps || []).filter(function (x) { return x && x.name === name; })[0], sz = p && nz(p.short);
    return sz && own(m, sz) ? d.hubs[m[sz]] || null : null;
  }
  function of(d, name, projects) {
    if (!d) return "";
    var seen = {}, cur = name, ps = projects || [];
    while (cur && !seen[cur]) {
      seen[cur] = 1;
      var h = hub(d, cur, ps); if (h && h.l3) return String(h.l3);
      var p = ps.filter(function (x) { return x && x.name === cur; })[0]; cur = p && p.parent;
    }
    return "";
  }
  function slot(d, k) { return k && keys(d).indexOf(k) >= 0 ? k : OUT; }
  function archP(p, ps, d) { if (typeof p.arch === "boolean") return p.arch; var h = d && hub(d, p.name, ps); return !!(h && h.arch); }
  function pick(ps, raw, d) {
    var v = String(raw || "").trim(); if (!v) return null;
    var n = nz(v), i, q = ps.filter(Boolean);
    var tries = [function (p) { return p.name === v; }, function (p) { return !!p.short && p.short === v; },
      function (p) { return nz(p.name) === n; }, function (p) { return !!nz(p.short) && nz(p.short) === n; }];
    for (var j = 0; j < tries.length; j++) for (i = 0; i < q.length; i++) if (tries[j](q[i])) return q[i];
    var best = null, bs = 0, ba = true;
    for (i = 0; i < q.length; i++) {
      var pn = nz(q[i].name), sh = nz(q[i].short), sc = 0;
      if (sh && n.indexOf(sh) >= 0) sc = sh.length;
      if (pn.length >= 2 && n.indexOf(pn) >= 0) sc = Math.max(sc, pn.length);
      if (pn && pn.indexOf(n) >= 0) sc = Math.max(sc, n.length);
      if (!sc) continue;
      var a = archP(q[i], ps, d);
      if (sc > bs || (sc === bs && ba && !a)) { best = q[i]; bs = sc; ba = a; }
    }
    return best;
  }
  function stamp(v, ref) {
    var s = String(v || "").trim(); if (!s) return 0;
    var m = /^(\d{1,2})\/(\d{1,2})(?:\s+(\d{1,2}):(\d{2}))?$/.exec(s);
    if (m) {
      var mo = +m[1], dd = +m[2], hh = m[3] ? +m[3] : 0, mi = m[4] ? +m[4] : 0, K = 9 * 3600e3;
      if (mo < 1 || mo > 12 || dd < 1 || dd > 31 || hh > 23 || mi > 59) return 0;
      var r = +ref || Date.now(), y = new Date(r + K).getUTCFullYear();
      var at = function (yy) { var t = Date.UTC(yy, mo - 1, dd, hh, mi) - K, x = new Date(t + K); return x.getUTCMonth() === mo - 1 && x.getUTCDate() === dd ? t : 0; };
      var t = at(y);
      if (!t || t > r + 2 * 86400e3) t = at(y - 1);   /* 12/31 기록을 1/1에 볼 때 · 2/29 처럼 올해 없는 날 */
      return t;
    }
    if (!/^\d{4}-\d{2}-\d{2}/.test(s)) return 0;   /* 연도 없는 다른 꼴은 믿지 않는다 */
    var t2 = Date.parse(s); return isNaN(t2) ? 0 : t2;
  }
  function merge(projects, d, raws) {
    var ps = projects || []; if (!d) return ps;
    var has = {}, ks = keys(d);
    ps.forEach(function (p) { if (p && p.name) { has[nz(p.name)] = 1; if (p.short) has[nz(p.short)] = 1; } });
    var cand = Object.keys(d.hubs).filter(function (n) { return n && !has[nz(n)]; });
    if (!cand.length) return ps;
    var hb = function (n) { return d.hubs[n] || {}; };
    var rk = function (n) { var i = ks.indexOf(String(hb(n).l3 || "")); return i < 0 ? ks.length : i; };
    var go = function (n) { return /진행/.test(String(hb(n).st || "")) ? 0 : 1; };
    var by = function (a, b) { return go(a) - go(b) || rk(a) - rk(b) || a.localeCompare(b, "ko"); };
    var live = cand.filter(function (n) { return !hb(n).arch; }).sort(by), arch = cand.filter(function (n) { return hb(n).arch; }).sort(by);
    var seq = ps.concat(live.concat(arch).map(function (n) { return { name: n, short: "", arch: !!hb(n).arch }; })), hit = {};
    (raws || []).forEach(function (r) { var p = pick(seq, r, d); if (p && p.arch && seq.indexOf(p) >= ps.length) hit[p.name] = 1; });
    var add = live.concat(arch.filter(function (n) { return hit[n]; }));
    if (!add.length) return ps;
    return ps.concat(add.map(function (n) { var h = hb(n); return { name: n, short: "", parent: "", deliverable: String(h.goal || ""), note: "", metrics: [], milestones: [], fromHub: true }; }));
  }
  /* L1 · L2 — 단계별 보기 맨 위 맥락 (2026-12-20 동욱 「L2 L1까지도 어느 정도 볼 수 있게」). 재료는 같은 snapshot/main.l3 의 l1(한 문장) · l2([{ no, name, def }]).
     roles(역할 글) — L3 표 「어느 역할(L2)에서?」 칸의 번호(① · ② … 또는 맨 앞 숫자)를 차례대로. 첫 번호가 그 L3 이 서는 L2, 뒤(+ …)는 돕는 L2.
     번호가 없으면 [] — 화면은 「L2 미정」에 둔다(이름으로 짐작해 잇지 않는다).
     l2s(d) — L2 칸 차례: 정본 L2 표(l2) 차례 그대로, 없으면 L3 역할 글에 나온 번호 차례로 이름만(정의 없음). */
  function l1(d) { return d && typeof d.l1 === "string" ? d.l1.trim() : ""; }
  function roles(t) {
    var s = String(t || ""), out = [], m, re = /[\u2460-\u2473]/g;
    while ((m = re.exec(s))) { var n = m[0].charCodeAt(0) - 0x245f; if (out.indexOf(n) < 0) out.push(n); }
    if (!out.length) { var q = /^\s*(\d{1,2})(?!\d)/.exec(s); if (q) out.push(+q[1]); }
    return out;
  }
  function roleName(t, n) {   /* 역할 글에서 그 번호 뒤 이름 — 「③ 사업가·비즈니스 빌더 (+ ④ 미디어 크리에이터)」 → 3 이면 「사업가·비즈니스 빌더」 */
    var c = String.fromCharCode(0x245f + n), s = String(t || ""), i = s.indexOf(c); if (i < 0) return "";
    return s.slice(i + 1).replace(/[(（+][\s\S]*$/, "").replace(/[\u2460-\u2473][\s\S]*$/, "").replace(/[)）\s]+$/, "").trim();
  }
  function l2s(d) {
    if (!d) return [];
    if (Array.isArray(d.l2) && d.l2.length) return d.l2.filter(function (x) { return x && +x.no > 0; }).map(function (x) { return { no: +x.no, name: String(x.name || ""), def: String(x.def || "") }; });
    var seen = {}, out = [];
    d.list.forEach(function (x) { roles(x && x.role).forEach(function (n) { if (!seen[n]) { seen[n] = 1; out.push({ no: n, name: roleName(x.role, n), def: "" }); } }); });
    return out.sort(function (a, b) { return a.no - b.no; });
  }
  function l2Of(d, k) { var x = info(d, k); return x ? roles(x.role) : []; }
  return { OUT: OUT, data: data, keys: keys, info: info, hub: hub, of: of, slot: slot, merge: merge, pick: pick, stamp: stamp, l1: l1, l2s: l2s, l2Of: l2Of, roles: roles };
})();
if (typeof module !== "undefined" && module.exports) module.exports = L3;
