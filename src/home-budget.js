/* ---------- 💰 믿음의 예산안 요약 — 계산만 (BUDGET, 2026-12-19 동욱 「지출은 믿음이 예산안을 짜야 되니까 그거랑도 연결」).
   맥 `budget_app.py` 가 예산 월 노트(가계 · 기업)의 예산표를 숫자 · 항목 이름만 `fin/<YYYY-MM>` 에 올린다:
     { month, updatedAt, books: { 가계: { items: [{ cls, item, budget(null=안 정함), spent }], spent, budget(null), q }, 기업: … } }
   홈 지출 칸 · 지출 루틴 줄이 이 글을 쓰고, 지출 줄의 예산 항목 고르기(spend[].cat = "분류|항목")도 여기 목록을 쓴다.
   node 에서도 돈다(tests/home/budget.cjs). */
var BUDGET = (function () {
  var BOOKS = ["가계", "기업"];
  function won(n) { return (Math.round(+n || 0)).toLocaleString("ko-KR") + "원"; }
  function ym(d) { d = d || new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"); }
  function book(doc, b) { return doc && doc.books && doc.books[b] ? doc.books[b] : null; }
  // 장부 한 줄 글: 「가계 쓴 돈 12,000원 / 예산 50,000원」 · 예산 없으면 「예산 아직 안 정함」
  function bookLine(doc, b) {
    var x = book(doc, b); if (!x) return "";
    return b + " 쓴 돈 " + won(x.spent) + " / " + (typeof x.budget === "number" ? "예산 " + won(x.budget) + (x.spent > x.budget ? " ⚠ 넘음" : "") : "예산 아직 안 정함");
  }
  function line(doc) {
    if (!doc || !doc.books) return "";
    var parts = BOOKS.map(function (b) { return bookLine(doc, b); }).filter(Boolean);
    return parts.length ? "💰 이번 달 " + parts.join(" · ") : "";
  }
  // 항목별 막대 — 쓴 돈이 있거나 예산이 정해진 것만. pct = 예산 대비(예산 없으면 null), over = 넘음
  function bars(doc, b) {
    var x = book(doc, b); if (!x) return [];
    return (x.items || []).filter(function (i) { return (+i.spent || 0) !== 0 || typeof i.budget === "number"; }).map(function (i) {
      var has = typeof i.budget === "number" && i.budget > 0;
      return { key: i.cls + "|" + i.item, label: i.cls + " · " + i.item, spent: +i.spent || 0, budget: typeof i.budget === "number" ? i.budget : null,
        pct: has ? Math.min(100, Math.round((+i.spent || 0) / i.budget * 100)) : null, over: has && (+i.spent || 0) > i.budget };
    }).sort(function (a, c) { return c.spent - a.spent; });
  }
  // 지출 줄에서 고를 항목 — 그 장부의 "분류|항목" 목록 (요약이 없으면 빈 목록 → 고르기 칸을 안 보임)
  function cats(doc, b) { var x = book(doc, b); return x ? (x.items || []).map(function (i) { return i.cls + "|" + i.item; }) : []; }
  function catLabel(c) { return String(c || "").replace("|", " · "); }
  return { BOOKS: BOOKS, ym: ym, line: line, bookLine: bookLine, bars: bars, cats: cats, catLabel: catLabel, won: won };
})();
if (typeof module !== "undefined" && module.exports) module.exports = BUDGET;
