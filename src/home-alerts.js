/* ---------- ✅ 확인 · 컨펌 — 계산만 (ALERTS, 2026-12-19 동욱 「내가 한 알림들, 그러니까 예약 같은 후크와 그걸 컨펌하는 역할을 이 브레이닝 홈에서」
     → 같은 날 「브레이니 홈에서 결산과 예약 후크등을 전반적으로 확인하고 컴펌하는 칸을 만들도록 해 . 앱이나 t3로 바로가게 하고」).
   재료 sync/alerts = { items: [{ id, kind: launchd|claude|t3|hook, title, when, last, ok: 성공|실패|기다림|도는 중|모름, note, go?: { name, url } }], updatedAt } — 맥 alerts_app.py 가 올림(읽기만).
   확인 저장 marks/alerts = { seen: { <id>: <확인한 last 시각> } } — 그 실행 건을 확인함. 다음 실행(last 가 바뀜)이 오면 다시 「새 결과」.
   묶음: 예약(launchd · claude · t3) · 후크(hook). go.url 은 홈 안(#…) · 같은 뿌리(/…) · 맥 로컬(http://127.0.0.1:포트)만 링크로 — 그 밖은 버림(safeGo).
   화면은 home-today.js alertsSection 이 그린다. node 에서도 돈다(tests/home/alerts.cjs). */
var ALERTS = (function () {
  var RANK = { "실패": 0, "기다림": 1, "모름": 2, "도는 중": 3, "성공": 4 };
  var ROOT = "https://duchoi1011-wq.github.io";
  /* 바로가기 주소 검사 — 홈 안 #… · 같은 뿌리 /…(// 로 시작하는 다른 도메인은 안 됨) · 맥 로컬 http://127.0.0.1:<포트>[/?#…] 만. 빈칸 · 따옴표 · 꺾쇠 · 역빗금 · 제어 글자가 있으면 버림 */
  function safeGo(go) {
    if (!go || typeof go !== "object" || typeof go.url !== "string") return null;
    var u = go.url.trim(), name = String(go.name || "").trim().slice(0, 40) || "앱";
    if (!u || u.length > 300 || /[\s"'<>\\\u0000-\u001f\u007f]/.test(u)) return null;
    if (/^#[^#]*$/.test(u)) return { name: name, url: u, href: u, where: "home" };
    if (/^\/(?![\/])/.test(u)) return { name: name, url: u, href: ROOT + u, where: "web" };
    if (/^http:\/\/127\.0\.0\.1:\d{2,5}(?:[\/?#]|$)/.test(u)) return { name: name, url: u, href: u, where: "mac" };
    return null;
  }
  function norm(doc) {
    var items = (doc && Array.isArray(doc.items) ? doc.items : []).filter(function (x) { return x && typeof x.id === "string" && x.id; });
    var seen = {}, out = [];
    items.forEach(function (x) {
      if (seen[x.id]) return; seen[x.id] = 1;
      out.push({ id: x.id, kind: String(x.kind || ""), title: String(x.title || x.id), when: String(x.when || ""), last: String(x.last || ""), ok: RANK.hasOwnProperty(x.ok) ? x.ok : "모름", note: String(x.note || ""), go: safeGo(x.go) });
    });
    return out;
  }
  function seenOf(marks) { var s = marks && marks.seen; return s && typeof s === "object" && !Array.isArray(s) ? s : {}; }
  /* 확인함 = 그 줄의 마지막 실행 시각까지 확인 · 실행 기록이 없으면(last "") 확인할 것 없음으로 봄 */
  function isSeen(x, seen) { return !x.last || seen[x.id] === x.last; }
  function needs(x) { return x.ok === "실패" || x.ok === "기다림"; }
  function by(a, b) { return (RANK[a.ok] - RANK[b.ok]) || (b.last < a.last ? -1 : b.last > a.last ? 1 : 0) || (a.title < b.title ? -1 : 1); }
  function splitList(list, seen) {
    var fresh = [], done = [], quiet = [];
    list.forEach(function (x) { (x.last && isSeen(x, seen) ? done : !needs(x) || !x.last ? quiet : fresh).push(x); });
    fresh.sort(by); done.sort(by); quiet.sort(by);
    return { fresh: fresh, done: done, quiet: quiet, nBad: fresh.filter(needs).length };
  }
  function split(doc, marks) { return splitList(norm(doc), seenOf(marks)); }
  /* 묶음 — 후크(hook)와 예약(그 밖 전부: launchd · claude · t3 · 모르는 종류) */
  function groupOf(kind) { return kind === "hook" ? "hook" : "sched"; }
  function groups(doc, marks) {
    var L = norm(doc), seen = seenOf(marks);
    return { sched: splitList(L.filter(function (x) { return groupOf(x.kind) === "sched"; }), seen), hook: splitList(L.filter(function (x) { return groupOf(x.kind) === "hook"; }), seen) };
  }
  /* 한눈에 — 결산 대기 · 새 점검(재료는 화면이 셈) · 예약 확인할 것(확인 안 한 새 결과) · 후크 오류(확인 안 한 실패). badge = 확인 안 한 실패 · 기다림 + 결산 대기 */
  function glance(doc, marks, nLedger, nReports) {
    var g = groups(doc, marks), nl = Math.max(0, nLedger | 0), nr = Math.max(0, nReports | 0);
    var hookErr = g.hook.fresh.filter(function (x) { return x.ok === "실패"; }).length;
    var o = { ledger: nl, reports: nr, sched: g.sched.fresh.length, hookErr: hookErr, nBad: g.sched.nBad + g.hook.nBad };
    o.badge = o.nBad + nl; o.zero = !(nl || nr || o.sched || hookErr);
    return o;
  }
  /* 몇 분 · 몇 시간 지났나 — 시각이 없거나 못 읽으면 null */
  function ageMin(iso, now) { var t = Date.parse(iso || ""); return t ? Math.round(((now == null ? Date.now() : now) - t) / 60000) : null; }
  function staleMac(updatedAt, now) { var a = ageMin(updatedAt, now); return a != null && a > 15; }
  function staleLedger(updatedAt, now) { var a = ageMin(updatedAt, now); return a != null && a > 30 * 60; }
  /* 확인 — 새 marks 문서(원래 것은 그대로) · 모르는 id 는 바꾸지 않음 */
  function see(marks, doc, ids) {
    var cur = seenOf(marks), next = {}, items = norm(doc), changed = false;
    Object.keys(cur).forEach(function (k) { next[k] = cur[k]; });
    items.forEach(function (x) { if (ids.indexOf(x.id) >= 0 && x.last && next[x.id] !== x.last) { next[x.id] = x.last; changed = true; } });
    var live = {}; items.forEach(function (x) { live[x.id] = 1; });
    Object.keys(next).forEach(function (k) { if (!live[k]) delete next[k]; });   /* 없어진 예약 작업의 확인 기록은 치움 */
    return { doc: { seen: next }, changed: changed };
  }
  function seeAll(marks, doc, group) {
    var g = groups(doc, marks), fr = group ? (g[group] || { fresh: [] }).fresh : g.sched.fresh.concat(g.hook.fresh);
    return see(marks, doc, fr.map(function (x) { return x.id; }));
  }
  var KIND = { launchd: "맥 예약", claude: "Claude 예약", t3: "T3 예약", hook: "후크" };
  function kindLabel(k) { return KIND[k] || "예약"; }
  return { norm: norm, split: split, groups: groups, groupOf: groupOf, glance: glance, safeGo: safeGo, ageMin: ageMin, staleMac: staleMac, staleLedger: staleLedger, see: see, seeAll: seeAll, isSeen: isSeen, needs: needs, kindLabel: kindLabel };
})();
if (typeof module !== "undefined" && module.exports) module.exports = ALERTS;
