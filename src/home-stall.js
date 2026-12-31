/* ---------- 멈춘 프로젝트 판정 (STALL, 2026-12-19 동욱 「제대로 진행이 안 되는 부분들을 여기서 볼 수 있으면」).
   화면은 그리지 않는다 — 홈 프로젝트 탭(home-map.js)이 쓴다. node 에서도 돈다(tests/home/stall.cjs).
   판정은 snapshot/main · proj 에 이미 있는 값만: 태스크 상태(st: doing · todo · hold · done) · 기한(due) · 끝낸 날(doneAt).
   judge(프로젝트들 [{ name, tasks: [{ st, due, doneAt }] }], 오늘 "YYYY-MM-DD", { days }) → [{ name, reasons: [글], line }]
     - 태스크가 하나도 없음 → 「태스크가 아직 없어요」
     - 끝 아닌 일이 없으면(다 끝냄) 멈춤 아님
     - 진행 0 · 다음 n → 「진행 중인 일이 없어요 · 다음 n개 대기」
     - 진행 0 · 다음 0 · 보류만 → 「보류만 n개 남았어요」
     - 기한 지난 열린 일(진행 · 다음) → 「기한 지난 일 n개」
     - 끝낸 날이 하나라도 있는데 마지막이 days(기본 14)일보다 오래 → 「14일 넘게 끝낸 일이 없어요 (마지막 MM-DD)」
   차례: 이유가 많은 것 먼저, 같으면 받은 차례(볼트 프로젝트 목록 순서) 그대로. ---------- */
var STALL = (function () {
  var YMD = /^\d{4}-\d\d-\d\d$/;
  function shift(ymd, n) {
    var p = ymd.split("-"), d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + n));
    return d.toISOString().slice(0, 10);
  }
  function judge(projects, today, o) {
    var days = (o && o.days) || 14, edge = YMD.test(today || "") ? shift(today, -days) : "";
    var out = [];
    (projects || []).forEach(function (p, i) {
      var ts = (p && p.tasks) || [], c = { doing: 0, todo: 0, wait: 0, hold: 0, done: 0 }, over = 0, last = "";
      ts.forEach(function (t) {
        var st = c[t.st] != null ? t.st : "todo"; c[st]++;
        if ((st === "doing" || st === "todo") && YMD.test(t.due || "") && today && t.due < today) over++;
        var d = String(t.doneAt || "").slice(0, 10);
        if (st === "done" && YMD.test(d) && d > last) last = d;
      });
      var r = [];
      if (!ts.length) r.push("태스크가 아직 없어요 · 다음 할 일을 정해요");
      else {
        if (!c.doing && !c.todo && !c.hold) return;   /* 다 끝냄 — 멈춤 아님 */
        if (!c.doing && c.todo) r.push("진행 중인 일이 없어요 · 다음 " + c.todo + "개 대기");
        else if (!c.doing && !c.todo && c.hold) r.push("보류만 " + c.hold + "개 남았어요");
        if (over) r.push("기한 지난 일 " + over + "개");
        if (last && edge && last < edge) r.push(days + "일 넘게 끝낸 일이 없어요 (마지막 " + last.slice(5) + ")");
      }
      if (r.length) out.push({ name: p.name, reasons: r, line: r.join(" · "), i: i });
    });
    out.sort(function (a, b) { return b.reasons.length - a.reasons.length || a.i - b.i; });
    return out.map(function (x) { return { name: x.name, reasons: x.reasons, line: x.line }; });
  }
  return { judge: judge };
})();
if (typeof module !== "undefined" && module.exports) module.exports = STALL;
