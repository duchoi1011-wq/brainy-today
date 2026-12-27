/* 🗣 큰바위 직접 훈련 하루 10개 — 세기만 (2026-12-27 동욱 확인: 큰바위 훈련기 직접 훈련 하루 10개 · 홈 오늘 루틴에서 시작 · 진행 · 즐겨찾기, 직접 답한 완료 기준으로 집계).
   큰바위(bigrock.html)와 Brainy 홈이 같이 끼운다 · node 에서도 돈다. 화면은 큰바위 br-d10.js · 홈 home-brday.js.
   · 센다: br.play 의 한 턴에 내가 쓴 답(say 또는 body)이 그날(이 기기 시간대) 들어간 것 — 한 턴은 하루에 한 번.
   · 안 센다: 두 답 비교(judge — 고르기만) · 따라 하기(learn — 예문을 보고 씀) · 💡 예문을 펼쳐 보고 낸 답(tu.sawAnswer · help 「답 봄」 — 따로 peeked 로 셈).
     예문만 열어 본 것 · 채점 「다시 보내기」(새 답이 안 생김) · 같은 턴 다시 해 보기 · 새로고침으로 같은 상황에 같은 답이 두 번 생긴 것은 한 번.
   · 요약 한 장 br.day/main = { day, n, goal, peeked, last, favs: [{ s, w, t, c, done }], at } — 큰바위가 서버 기록을 읽은 뒤 바뀔 때만 쓰고, 홈은 읽기만.
     다른 날 요약은 홈에서 0 으로 본다(날짜 전환). 기록이 지워지면 다음 계산에서 빠진다(요약은 늘 기록에서 다시 셈). */
var BRDAY = (function () {
  var GOAL = 10, PEEK = "답 봄", SKIP = { judge: 1, learn: 1 }, MAX_FAV = 6;
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function dayOf(t) { var d = t instanceof Date ? t : t ? new Date(t) : null; if (!d || isNaN(d)) return ""; return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function norm(s) { return String(s == null ? "" : s).replace(/\s+/g, " ").trim().toLowerCase(); }
  function vals(o) { return Array.isArray(o) ? o : o && typeof o === "object" ? Object.keys(o).map(function (k) { return o[k]; }) : []; }
  /* 그날 센 것 — { day, n, goal, peeked, last, sits: [상황 id …(센 순서)] } */
  function count(plays, day) {
    var L = vals(plays).filter(function (p) { return p && typeof p === "object" && p.id && !SKIP[p.mode]; })
      .sort(function (a, b) { return String(a.startedAt || "").localeCompare(String(b.startedAt || "")) || String(a.id).localeCompare(String(b.id)); });
    var seenT = {}, seenX = {}, n = 0, peeked = 0, last = "", sits = [];
    L.forEach(function (p) {
      (Array.isArray(p.turns) ? p.turns : []).forEach(function (tu, i) {
        if (!tu || typeof tu !== "object") return;
        var tr = (Array.isArray(tu.tries) ? tu.tries : []).filter(function (x) { return x && (norm(x.say) || norm(x.body)) && dayOf(x.at) === day; })[0];
        if (!tr) return;
        var tk = p.id + ":" + i; if (seenT[tk]) return; seenT[tk] = 1;
        var xk = (p.sit || p.id) + "|" + i + "|" + norm(tr.say) + "|" + norm(tr.body); if (seenX[xk]) return; seenX[xk] = 1;   /* 새로고침 · 두 번 눌러 같은 상황에 같은 답 */
        if (tu.sawAnswer || (i === 0 && (Array.isArray(p.help) ? p.help : []).indexOf(PEEK) >= 0)) { peeked++; return; }
        n++; if (p.sit) sits.push(p.sit); if (String(tr.at) > last) last = String(tr.at);
      });
    });
    return { day: day, n: n, goal: GOAL, peeked: peeked, last: last, sits: sits };
  }
  /* 큰바위 ★ 상황(br.fav/main ids 「sit:<상황>/<기술>」) — 최근에 넣은 것 먼저 · 이름은 sitOf 로(못 찾은 상황은 뺌) */
  function favSits(ids, sitOf, doneSits) {
    var done = {}; (doneSits || []).forEach(function (s) { done[s] = 1; });
    return Object.keys(ids || {}).filter(function (k) { return k.indexOf("sit:") === 0; })
      .sort(function (a, b) { return String(ids[b]).localeCompare(String(ids[a])); })
      .map(function (k) { var sw = k.slice(4).split("/"), x = sitOf(sw[0]); return x && x.opening ? { s: x.id, w: sw[1] || "", t: String(x.title || "").slice(0, 60), c: String(x.category || "").slice(0, 10), done: !!done[x.id] } : null; })
      .filter(Boolean).slice(0, MAX_FAV);
  }
  function summary(c, favs) { return { day: c.day, n: c.n, goal: GOAL, peeked: c.peeked, last: c.last, favs: favs || [] }; }
  function same(a, b) { var f = function (x) { return JSON.stringify(x ? { day: x.day, n: x.n, goal: x.goal, peeked: x.peeked, last: x.last, favs: x.favs || [] } : null); }; return f(a) === f(b); }
  /* 홈이 보는 값 — 요약이 없거나 다른 날이면 0(그날 기록이 아직 없다) */
  function view(doc, today) {
    var d = doc && typeof doc === "object" ? doc : null, td = !!d && d.day === today;
    var n = td ? Math.max(0, Math.floor(+d.n) || 0) : 0, goal = d && +d.goal >= 1 ? Math.floor(+d.goal) : GOAL;
    var favs = d && Array.isArray(d.favs) ? d.favs.filter(function (f) { return f && f.s; }).slice(0, MAX_FAV).map(function (f) { return { s: String(f.s), w: String(f.w || ""), t: String(f.t || "상황"), c: String(f.c || ""), done: td && !!f.done }; }) : [];
    return { has: !!d, today: td, n: n, goal: goal, peeked: td ? Math.max(0, Math.floor(+d.peeked) || 0) : 0, last: td ? String(d.last || "") : "", done: n >= goal, favs: favs };
  }
  return { GOAL: GOAL, PEEK: PEEK, dayOf: dayOf, count: count, favSits: favSits, summary: summary, same: same, view: view };
})();
if (typeof module !== "undefined" && module.exports) module.exports = BRDAY;
