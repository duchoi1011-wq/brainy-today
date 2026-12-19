// 💰 예산안 요약 계산(BUDGET) 시험 — 가상 값만
const assert = require("assert"), B = require("../../src/home-budget.js");
const doc = { month: "2026-01", books: {
  가계: { items: [{ cls: "의무", item: "식비", budget: 100000, spent: 120000 }, { cls: "의무", item: "교통비", budget: null, spent: 5000 }, { cls: "필요", item: "옷", budget: null, spent: 0 }], spent: 125000, budget: 100000, q: 2 },
  기업: { items: [{ cls: "의무", item: "구독료", budget: null, spent: 0 }], spent: 0, budget: null, q: 0 } } };
assert.strictEqual(B.line(null), "");
assert.strictEqual(B.line(doc), "💰 이번 달 가계 쓴 돈 125,000원 / 예산 100,000원 ⚠ 넘음 · 기업 쓴 돈 0원 / 예산 아직 안 정함");
const bars = B.bars(doc, "가계");
assert.strictEqual(bars.length, 2);                       // 쓴 돈도 예산도 없는 「옷」은 뺌
assert.deepStrictEqual([bars[0].label, bars[0].pct, bars[0].over], ["의무 · 식비", 100, true]);
assert.deepStrictEqual([bars[1].pct, bars[1].budget, bars[1].over], [null, null, false]);
assert.deepStrictEqual(B.bars(doc, "기업"), []);
assert.deepStrictEqual(B.cats(doc, "기업"), ["의무|구독료"]);
assert.deepStrictEqual(B.cats(null, "가계"), []);
assert.strictEqual(B.catLabel("의무|식비"), "의무 · 식비");
assert.strictEqual(B.ym(new Date(2026, 0, 5)), "2026-01");
console.log("budget.cjs ✓ 9");
