// node tests/ln/vocab.mjs — 실제 단어장 미리보기의 행과 기본 체크 상태, 서버 연결 없음
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const source = readFileSync(new URL("../../src/learn-note.js", import.meta.url), "utf8");
const box = {querySelectorAll() { return []; }};
const stub = {
  addEventListener() {}, createElement() { return { setAttribute() {}, addEventListener() {} }; },
  querySelector(sel) { return sel === ".ln-vsheet [data-lnvrows]" ? box : null; },
  body: { appendChild() {} }
};
const ctx = { window: stub, document: stub, setTimeout() {} };
vm.runInNewContext(source, ctx);
function rows(txt, opts = {}) {
  ctx.LN.vsheet({txt, ...opts});
  return Array.from(box.innerHTML.matchAll(/data-lnvon="\d+"( checked)?.*?data-lnvtt="\d+" value="([^"]*)".*?<textarea[^>]*>(.*?)<\/textarea>/g),
    ([, checked, term, meaning]) => [term, meaning, !!checked]);
}
const a = "연필은 글씨를 쓰거나 그림을 그릴 때 사용하는 도구예요.";
const b = "가위는 종이를 자르는 도구예요.";
const pair = [["연필", a.slice(4), true], ["가위", b.slice(4), true]];
for (const text of [a+"\n"+b, a+" "+b, "1. "+a+"\n2. "+b, "연필\n• "+a+"\n- "+b+"\n"+a, "**연필**은 "+a.slice(4)+"\n"+b]) {
  assert.deepEqual(rows(text), pair);
}
assert.deepEqual(rows("전환율이란 구매한 비율입니다. 클릭 비용은 클릭당 쓴 금액이다. CTR은 클릭률이에요."), [
  ["전환율", "구매한 비율입니다.", true], ["클릭 비용", "클릭당 쓴 금액이다.", true], ["CTR", "클릭률이에요.", true]
]);
assert.deepEqual(rows("도달 — 본 사람 수\n노출: 보인 횟수\n빈도\t평균 횟수\nCPA:전환 비용"), [
  ["도달", "본 사람 수", true], ["노출", "보인 횟수", true], ["빈도", "평균 횟수", true], ["CPA", "전환 비용", true]
]);
assert.deepEqual(rows(a+" 길이에 따라 달라집니다. "+b)[0], ["연필", a.slice(4)+" 길이에 따라 달라집니다.", true]);
assert.ok(rows("오늘은 확인하세요.\n좋은 소재를 골라 주세요.\n그것은 예시입니다.\n다음 단계\nhttps://example.org").every(r => !r[2]));
assert.deepEqual(rows("광고주는 광고를 의뢰한 사람이에요. 다음 단계는 소재 만들기예요. 오늘 할 일은 예산 정하기예요. 제 이름은 예시예요.").filter(r => r[2]),
  [["광고주", "광고를 의뢰한 사람이에요.", true]]);
assert.deepEqual(rows(b, {terms:[{t:"고정",d:a}]}), [["고정",a,true]]);
assert.equal(rows(Array.from({length:41},(_,i)=>"예시"+i+"는 도구예요.").join("\n")).filter(r=>r[2]).length,40);
console.log("고른 글 → 단어장 미리보기 통과");
