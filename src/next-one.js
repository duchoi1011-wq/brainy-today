/* ---------- 지금 할 한 가지 — 고르는 규칙 한 곳 (NX, 2026-12-18: 커리큘럼 순서보다 직접 정한 우선순위와
   진행 프로젝트에 맞는 지금 할 한 가지가 먼저 뜨고 이어 할 수 있게). 홈 「지금 한 걸음」 · 프로젝트 작업실 「오늘 할 태스크」 ·
   광고 실습 「오늘 할 과」 · 강의 실습 「지금 태스크」가 같이 쓴다. 화면은 그리지 않는다 — 순서와 이유만.

   받는 것 item = { key, st: "doing"|"todo"|"hold"|"done", prio: "A"~"D"|"", due: "YYYY-MM-DD"|"", next: 다음 한 걸음 글,
     proj: 이어진 진행 프로젝트 이름(목록에 있을 때만 — 이름이 안 맞으면 ""), plan: 오늘 계획 순서(없으면 -1),
     mine: Brainy가 내 답을 기다림, run: Brainy가 하는 중, block: 선행 조건 글(데이터에 있을 때만), today: 오늘 계획에서 이미 체크한 일, ord: 그 앱의 원래 순서(목차 · 진도) }
   순서 (앞 칸이 먼저, 칸 안은 진행 → 기한 → 다음 걸음 있음 → 원래 순서):
     0 내 차례 · 1 Brainy가 하는 중   — 이미 하던 일 (끝난 것만 뺌)
     2 오늘 계획                       — 오늘 직접 고른 것 (끝 · 보류만 뺌)
     3 A · 4 B                         — 직접 정한 중요도
     5 정하지 않은 일 중 진행 프로젝트에 이어진 것 — 진행 중 · 기한 3일 안(지남 포함) · 다음 한 걸음이 있는 것만
     6 근거 없음                       — 원래 순서 그대로 (화면이 쓸지 말지 고른다)
   빼는 것: 끝 · 보류 · C · D · 선행 조건이 데이터에 적힌 것 · 오늘 계획에서 이미 체크한 일(today) — 오늘 계획(2) 칸에서도 뺀다(2026-12-18 검수 ①②:
     보류 A 가 오늘 계획에 남아 B 보다 먼저 뜨던 것). 내 차례 · 하는 중(0 · 1)만 그대로 — 이미 하던 일 표시는 지운 값과 상관없이 남는다.
   사업 · 분야 이름으로 더 얹지 않는다 — 근거는 직접 정한 값과 볼트 데이터뿐. ---------- */
var NX = (function () {
  "use strict";
  var LAB = ["✋ 내 차례", "● Brainy가 하는 중", "📅 오늘 계획", "A 중요 · 급함", "B 중요 · 여유", "진행 프로젝트의 다음 일", "원래 순서"];
  function days(a, b) { return Math.round((new Date(a + "T00:00:00") - new Date(b + "T00:00:00")) / 864e5); }
  function isDay(s) { return /^\d{4}-\d\d-\d\d$/.test(String(s || "")); }
  function dueIn(it, today) { return isDay(it.due) && isDay(today) ? days(it.due, today) : null; }
  function tierOf(it, today) {
    if (!it || it.st === "done") return -1;
    if (it.mine) return 0;
    if (it.run) return 1;
    if (it.st === "hold" || it.today) return -1;
    if (it.prio === "C" || it.prio === "D") return -1;
    if (it.block) return -1;
    if (it.plan != null && it.plan >= 0) return 2;
    if (it.prio === "A") return 3;
    if (it.prio === "B") return 4;
    var d = dueIn(it, today);
    if (it.proj && (it.st === "doing" || (d != null && d <= 3) || String(it.next || "").trim())) return 5;
    return 6;
  }
  /* 이유 낱말 — 화면은 이것을 이어 붙인다. 지어낸 글 없음 */
  function facts(it, today) {
    var f = [], d = dueIn(it, today);
    if (it.st === "doing") f.push("진행 중");
    if (d != null) f.push(d < 0 ? -d + "일 지남" : d === 0 ? "오늘까지" : d <= 3 ? d + "일 남음" : it.due.slice(5).replace("-", "/") + "까지");
    if (it.proj) f.push("🧭 " + it.proj);
    return f;
  }
  function cmp(today) {
    return function (a, b) {
      if (a.tier !== b.tier) return a.tier - b.tier;
      var A = a.it, B = b.it;
      if (a.tier === 2) return A.plan - B.plan;   /* 오늘 계획은 쓴 순서 그대로 */
      if (a.tier === 6) return (A.ord || 0) - (B.ord || 0);
      var da = A.st === "doing" ? 0 : 1, db = B.st === "doing" ? 0 : 1; if (da !== db) return da - db;
      var xa = dueIn(A, today), xb = dueIn(B, today); xa = xa == null ? 1e9 : xa; xb = xb == null ? 1e9 : xb; if (xa !== xb) return xa - xb;
      var na = String(A.next || "").trim() ? 0 : 1, nb = String(B.next || "").trim() ? 0 : 1; if (na !== nb) return na - nb;
      return (A.ord || 0) - (B.ord || 0);
    };
  }
  /* 고를 수 있는 것만, 고른 순서로 — [{ it, tier, label, facts }] */
  function rank(items, opt) {
    var today = (opt && opt.today) || "", out = [];
    (items || []).forEach(function (it, i) {
      var t = tierOf(it, today); if (t < 0) return;
      if (it.ord == null) it.ord = i;
      out.push({ it: it, tier: t, label: LAB[t], facts: facts(it, today) });
    });
    return out.sort(cmp(today));
  }
  /* 맨 앞 하나 — strong 이면 근거(0~5칸)가 있어 앱의 원래 순서보다 먼저 보여도 되는 것 */
  function pick(items, opt) { var r = rank(items, opt)[0] || null; if (r) r.strong = r.tier <= 5; return r; }
  /* marks/prio 열쇠 — 홈 home-map.js tkey 와 같은 꼴(태스크 노트 이름에서 T- 뗌 · 빈칸 하나로) */
  function key(title) { return String(title || "").replace(/^T-/, "").replace(/\s+/g, " ").trim(); }
  function prioOf(prio, title) { var v = ((prio && prio.p) || {})[key(title)]; return /^[ABCD]$/.test(v || "") ? v : ""; }
  /* 홈에서 정한 A~D 읽기 — 홈 말고 다른 앱(작업실 · 광고 실습 · 강의 실습)은 marks 를 늘 받지 않으므로 이 문서 하나만 BRAINY.fetch 로 읽는다(쓰지 않는다).
     같이 오늘 아침 계획(morning/main 의 live.plan — 홈 「오늘 계획」)에서 이미 체크한 줄의 태스크도 읽어 둔다(planDone) — 오늘 끝낸 줄이 다른 앱 추천에 다시 뜨지 않게.
     2분에 한 번까지, 앱으로 돌아올 때(홈에서 바꾸고 오면) 다시. 바뀌었을 때만 fn(값). 못 읽으면 null 그대로 — 앱은 원래 순서로 */
  function ymdNow() { var d = new Date(), p = function (n) { return (n < 10 ? "0" : "") + n; }; return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()); }
  /* 오늘 계획 줄 중 체크(done)한 것의 태스크 열쇠 — 날짜가 오늘인 live 만. 홈은 자기 사본(S.morning)을 그대로 넘긴다 */
  function planDoneKeys(mo, today) {
    var lv = mo && mo.live, out = {};
    if (!lv || lv.date !== (today || ymdNow())) return out;
    (lv.plan || []).forEach(function (x) { var k = x && x.done && key(x.task); if (k) out[k] = 1; });
    return out;
  }
  var M = { d: null, pd: {}, at: 0, busy: false, fns: [] };
  function marks(fn) {
    if (fn) M.fns.push(fn);
    var B = typeof window !== "undefined" && window.BRAINY;
    if (M.busy || !(B && B.fetch) || (M.at && Date.now() - M.at < 120000)) return M.d;
    M.busy = true;
    var mo = B.fetch("morning/main").then(function (x) { return x; }, function () { return null; });
    B.fetch("marks/prio").then(function (d) {
      return mo.then(function (m) {
        d = d || {}; var pd = m ? planDoneKeys(m) : M.pd;
        var ch = M.d === null || JSON.stringify(d) !== JSON.stringify(M.d) || JSON.stringify(pd) !== JSON.stringify(M.pd); M.d = d; M.pd = pd;
        if (ch) M.fns.forEach(function (f) { try { f(d); } catch (e) { if (window.console) console.error(e); } });
      });
    }, function () {}).then(function () { M.busy = false; M.at = Date.now(); });
    return M.d;
  }
  function planDone(title) { return !!M.pd[key(title)]; }
  /* 학습 앱(러닝 노트 · 체화 단어장)이 같은 칸 안에서만 쓰는 맨 뒤 순서 (2026-12-19 동욱 「나라는 사람의 우선순위대로」) — 이어진 태스크 이름들 중
     홈에서 A · B 로 정한 일이 있으면 그 칸(3 · 4), 없으면 9. 오늘 계획에서 이미 체크한 일은 뺀다. 복습 날짜 · 순위 · 직접 고른 것은 앱이 그대로 두고
     그게 같은 것끼리만 이 값으로 앞뒤를 정한다. A~D 를 아직 못 읽었으면(prio null) 모두 9 — 원래 순서 */
  function linkTier(prio, names) {
    var best = 9;
    (Array.isArray(names) ? names : names ? [String(names)] : []).forEach(function (n) { var t = tierOf({ st: "todo", prio: prioOf(prio, n), plan: -1, today: planDone(n) }, ""); if ((t === 3 || t === 4) && t < best) best = t; });
    return best;
  }
  /* 광고 실습 과가 아직 안 열렸나(선행 조건) — 광고 실습 앱 adLocked 와 같은 규칙: 채널 트랙 과가 「할일」이고 공통 기반(채널이 아닌 첫 트랙)에 안 끝난 과가 남았으면 잠김.
     작업실 · 홈은 ad.data/main 을 늘 받지 않으므로 광고 과와 이어진 일이 추천 후보일 때만 BRAINY.fetch 로 읽는다(5분에 한 번까지 · 읽기만). 아직 못 읽었으면 null(모름) — 화면은 막지 않고, 읽히면 fn 으로 다시 그린다 */
  function adLockIn(d, id) {
    var plan = d && d.plan, tasks = (d && d.tasks) || []; if (!plan || !id) return false;
    var ch = (plan.order && plan.order.channels) || Object.keys(plan.channels || {}), st = function (x) { return ["할일", "진행", "완료", "보류"].indexOf(x && x.status) >= 0 ? x.status : "할일"; };
    var base = (plan.tracks || []).filter(function (tr) { return ch.indexOf(tr.id) < 0; })[0] || {}, t = tasks.filter(function (x) { return x.id === id; })[0];
    return !!t && ch.indexOf(t.track) >= 0 && st(t) === "할일" && tasks.some(function (x) { return x.track === base.id && st(x) !== "완료"; });
  }
  var AD = { d: null, at: 0, busy: false, fns: [] };
  function adLocked(id, fn) {
    if (fn && AD.fns.indexOf(fn) < 0) AD.fns.push(fn);
    var B = typeof window !== "undefined" && window.BRAINY;
    if (!AD.busy && B && B.fetch && (!AD.at || Date.now() - AD.at > 300000)) {
      AD.busy = true;
      B.fetch("ad.data/main").then(function (d) { var ch = !AD.d || (AD.d.at || AD.d.updatedAt) !== (d && (d.at || d.updatedAt)); AD.d = d || {}; if (ch) AD.fns.forEach(function (f) { try { f(); } catch (e) { if (window.console) console.error(e); } }); }, function () {})
        .then(function () { AD.busy = false; AD.at = Date.now(); });
    }
    return AD.d ? adLockIn(AD.d, id) : null;
  }
  if (typeof document !== "undefined") document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible" && M.fns.length) { M.at = 0; marks(); } });
  return { rank: rank, pick: pick, tierOf: tierOf, facts: facts, key: key, prioOf: prioOf, marks: marks, planDone: planDone, linkTier: linkTier, planDoneKeys: planDoneKeys, adLocked: adLocked, adLockIn: adLockIn, LAB: LAB };
})();
if (typeof module !== "undefined" && module.exports) module.exports = NX;
