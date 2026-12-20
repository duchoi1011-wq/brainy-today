/* ---------- L3 태그 — 프로젝트 · 태스크가 지금 L3(분기 목표) 어디에 드는지 (L3, 2026-12-20 동욱 「브레이니 홈 자체가 L3별 어디 포함되는지 태그처럼 파악, 최신 L3에 따른 미션 태스크 정리」).
   화면은 그리지 않는다 — 홈 프로젝트 탭(home-map.js)이 쓴다. node 에서도 돈다(tests/home/l3.cjs).

   재료 snapshot/main.l3 (맥 dash_sync.py _export_l3 가 볼트에서 올림 — 홈은 읽기만):
     { period: "기간 글", list: [{ key: L3 이름, goal, role }] (차례 = Purpose 표 차례),
       hubs: { 허브 이름: { l3: 앵커, st, arch: 보관일(보관 폴더면 늘 채움), due, goal, mis: 「## 미션」 절(### · [[T-…]] 줄만) } } }
   of(d, 프로젝트, 목록)  허브 l3 › 위 프로젝트(parent) 의 l3 › "" — 고리는 한 번만 돈다
   slot(d, 앵커)         지금 L3 목록에 있으면 그 이름, 아니면(빈 값 · 옛 앵커) OUT — 「L3 밖」 칸
   merge(목록, d, 원래 이름들)  정본 프로젝트 목록(중요도 차례)은 그대로 두고, 목록에 없는 허브 중 보관 아닌 것 · 태스크가 가리키는 것을 뒤에 붙인다
                         (L3 차례 › 이름). 붙인 것은 fromHub — 순서는 아직 안 정한 프로젝트. ---------- */
var L3 = (function () {
  var OUT = "__none";
  function data(main) {
    var d = main && main.l3;
    return d && Array.isArray(d.list) && d.list.length && d.hubs && typeof d.hubs === "object" ? d : null;
  }
  function keys(d) { return d ? d.list.map(function (x) { return String((x && x.key) || ""); }).filter(Boolean) : []; }
  function info(d, k) { return (d && d.list.filter(function (x) { return x && x.key === k; })[0]) || null; }
  function hub(d, name) { return (d && name && Object.prototype.hasOwnProperty.call(d.hubs, name) && d.hubs[name]) || null; }
  function of(d, name, projects) {
    if (!d) return "";
    var seen = {}, cur = name, ps = projects || [];
    while (cur && !seen[cur]) {
      seen[cur] = 1;
      var h = hub(d, cur); if (h && h.l3) return String(h.l3);
      var p = ps.filter(function (x) { return x && x.name === cur; })[0]; cur = p && p.parent;
    }
    return "";
  }
  function slot(d, k) { return k && keys(d).indexOf(k) >= 0 ? k : OUT; }
  function merge(projects, d, raws) {
    var ps = projects || []; if (!d) return ps;
    var has = {}, used = {}, ks = keys(d);
    ps.forEach(function (p) { if (p && p.name) has[p.name] = 1; });
    (raws || []).forEach(function (r) { r = String(r || "").trim(); if (r) used[r] = 1; });
    var add = Object.keys(d.hubs).filter(function (n) { var h = d.hubs[n] || {}; return n && !has[n] && (!h.arch || used[n]); });
    if (!add.length) return ps;
    var rk = function (n) { var i = ks.indexOf(String((d.hubs[n] || {}).l3 || "")); return i < 0 ? ks.length : i; };
    add.sort(function (a, b) { return rk(a) - rk(b) || a.localeCompare(b, "ko"); });
    return ps.concat(add.map(function (n) { var h = d.hubs[n] || {}; return { name: n, short: "", parent: "", deliverable: String(h.goal || ""), note: "", metrics: [], milestones: [], fromHub: true }; }));
  }
  return { OUT: OUT, data: data, keys: keys, info: info, hub: hub, of: of, slot: slot, merge: merge };
})();
if (typeof module !== "undefined" && module.exports) module.exports = L3;
