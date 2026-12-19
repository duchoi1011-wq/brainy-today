/* ---------- 🔔 알림 · 예약 확인 — 계산만 (ALERTS, 2026-12-19 동욱 「내가 한 알림들, 그러니까 예약 같은 후크와 그걸 컨펌하는 역할을 이 브레이닝 홈에서」).
   재료 sync/alerts = { items: [{ id, kind: launchd|claude|t3, title, when, last, ok: 성공|실패|기다림|도는 중|모름, note }], updatedAt } — 맥 alerts_app.py 가 올림(읽기만).
   확인 저장 marks/alerts = { seen: { <id>: <확인한 last 시각> } } — 그 실행 건을 확인함. 다음 실행(last 가 바뀜)이 오면 다시 「새 결과」.
   화면은 home-today.js alertsSection 이 그린다. node 에서도 돈다(tests/home/alerts.cjs). */
var ALERTS = (function () {
  var RANK = { "실패": 0, "기다림": 1, "모름": 2, "도는 중": 3, "성공": 4 };
  function norm(doc) {
    var items = (doc && Array.isArray(doc.items) ? doc.items : []).filter(function (x) { return x && typeof x.id === "string" && x.id; });
    var seen = {}, out = [];
    items.forEach(function (x) {
      if (seen[x.id]) return; seen[x.id] = 1;
      out.push({ id: x.id, kind: String(x.kind || ""), title: String(x.title || x.id), when: String(x.when || ""), last: String(x.last || ""), ok: RANK.hasOwnProperty(x.ok) ? x.ok : "모름", note: String(x.note || "") });
    });
    return out;
  }
  function seenOf(marks) { var s = marks && marks.seen; return s && typeof s === "object" && !Array.isArray(s) ? s : {}; }
  /* 확인함 = 그 줄의 마지막 실행 시각까지 확인 · 실행 기록이 없으면(last "") 확인할 것 없음으로 봄 */
  function isSeen(x, seen) { return !x.last || seen[x.id] === x.last; }
  function needs(x) { return x.ok === "실패" || x.ok === "기다림"; }
  function split(doc, marks) {
    /* 잘 돈 것(성공 · 도는 중)은 확인을 기다리지 않는다 — 몇 분마다 도는 작업이 매번 「확인」을 달라고 하지 않게(quiet). 확인이 필요한 건 실패 · 기다림 · 모름 */
    var seen = seenOf(marks), fresh = [], done = [], quiet = [];
    norm(doc).forEach(function (x) { (isSeen(x, seen) ? done : (x.ok === "성공" || x.ok === "도는 중") ? quiet : fresh).push(x); });
    var by = function (a, b) { return (RANK[a.ok] - RANK[b.ok]) || (b.last < a.last ? -1 : b.last > a.last ? 1 : 0) || (a.title < b.title ? -1 : 1); };
    fresh.sort(by); done.sort(by); quiet.sort(by);
    return { fresh: fresh, done: done, quiet: quiet, nBad: fresh.filter(needs).length };
  }
  /* 확인 — 새 marks 문서(원래 것은 그대로) · 모르는 id 는 바꾸지 않음 */
  function see(marks, doc, ids) {
    var cur = seenOf(marks), next = {}, items = norm(doc), changed = false;
    Object.keys(cur).forEach(function (k) { next[k] = cur[k]; });
    items.forEach(function (x) { if (ids.indexOf(x.id) >= 0 && x.last && next[x.id] !== x.last) { next[x.id] = x.last; changed = true; } });
    var live = {}; items.forEach(function (x) { live[x.id] = 1; });
    Object.keys(next).forEach(function (k) { if (!live[k]) delete next[k]; });   /* 없어진 예약 작업의 확인 기록은 치움 */
    return { doc: { seen: next }, changed: changed };
  }
  function seeAll(marks, doc) { return see(marks, doc, split(doc, marks).fresh.map(function (x) { return x.id; })); }
  var KIND = { launchd: "맥 예약", claude: "Claude 예약", t3: "T3 예약" };
  function kindLabel(k) { return KIND[k] || "예약"; }
  return { norm: norm, split: split, see: see, seeAll: seeAll, isSeen: isSeen, needs: needs, kindLabel: kindLabel };
})();
if (typeof module !== "undefined" && module.exports) module.exports = ALERTS;
