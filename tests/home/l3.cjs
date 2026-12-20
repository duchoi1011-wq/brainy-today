#!/usr/bin/env node
/* L3 태그(src/home-l3.js L3) 회귀 — 꾸민 자료만, 브라우저 · 바깥 연결 없음.
   1 재료가 없거나 모양이 틀리면 null(→ 홈은 L3 칸을 안 그림)
   2 허브 l3 › 위 프로젝트 › 빈 값, 고리여도 멈춤 · 옛 앵커는 「L3 밖」 칸
   3 합치기 — 정본 차례는 그대로, 목록 밖 허브는 뒤에(진행 › L3 차례 › 이름, 보관은 그 뒤), 보관은 태스크가 가리킬 때만, 같은 이름은 한 번
   5 줄임 이름 · 띄어쓰기 — 정본의 short 와 같은 허브는 두 번 안 붙음 · 보관 허브를 줄임 이름으로 가리켜도 붙음 · 정본에 먼저 맞으면 안 붙음 · pick 은 홈 projOf 규칙
   4 조립한 홈에 L3 칸 · 거르기 · 미션 대체 재료가 들어 있음(정적 확인)
   돌리기: python3 build.py && node tests/home/l3.cjs */
"use strict";
const path = require("path"), fs = require("fs");
const ROOT = path.join(__dirname, "..", "..");
const L3 = require(path.join(ROOT, "src", "home-l3.js"));
let pass = 0, fail = 0;
function t(name, fn) { try { fn(); pass++; console.log("✓ " + name); } catch (e) { fail++; console.log("✗ " + name + "\n   " + e.message); } }
const ok = (c, m) => { if (!c) throw new Error(m); };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + " — " + JSON.stringify(a) + " ≠ " + JSON.stringify(b));

const D = { period: "가상 분기", list: [{ key: "가목표", goal: "가 목표 글" }, { key: "나목표", goal: "" }, { key: "다목표", goal: "" }],
  hubs: { "큰 일": { l3: "나목표" }, "새 허브": { l3: "가목표", goal: "새 결과" }, "다른 새 허브": { l3: "가목표" }, "앵커 없는 허브": { l3: "" },
    "보관 허브": { l3: "다목표", arch: "2026-01-01" }, "태스크 남은 보관": { l3: "다목표", arch: "보관" }, "옛 앵커": { l3: "사라진목표" }, "밖 허브": { l3: "목록밖" } } };
const M = { l3: D };
const PS = [{ name: "큰 일", parent: "" }, { name: "작은 일", parent: "큰 일" }, { name: "손자 일", parent: "작은 일" }, { name: "고리 1", parent: "고리 2" }, { name: "고리 2", parent: "고리 1" }, { name: "옛 앵커", parent: "" }];

t("1 재료 없음 · 틀린 모양 → null", () => {
  eq([L3.data(null), L3.data({}), L3.data({ l3: { list: [], hubs: {} } }), L3.data({ l3: { list: [{ key: "x" }] } })], [null, null, null, null], "null");
  ok(L3.data(M) === D, "맞는 재료");
  eq(L3.keys(D), ["가목표", "나목표", "다목표"], "차례");
});
t("2 허브 › 위 프로젝트 › 빈 값 · 고리", () => {
  eq(["큰 일", "작은 일", "손자 일", "고리 1", "없는 일"].map(n => L3.of(D, n, PS)), ["나목표", "나목표", "나목표", "", ""], "of");
  eq(L3.of(null, "큰 일", PS), "", "재료 없음");
});
t("2 옛 앵커 · 빈 값은 L3 밖 칸", () => {
  eq([L3.slot(D, "나목표"), L3.slot(D, "사라진목표"), L3.slot(D, ""), L3.slot(D, "constructor")], ["나목표", L3.OUT, L3.OUT, L3.OUT], "slot");
  ok(L3.hub(D, "constructor") === null && L3.hub(D, "hasOwnProperty") === null, "물려받은 이름은 허브가 아님");
});
t("3 합치기 — 정본 차례 그대로 + 목록 밖 허브 뒤", () => {
  const R = L3.merge(PS, D, ["태스크 남은 보관", "", null]);
  eq(R.slice(0, PS.length).map(p => p.name), PS.map(p => p.name), "앞은 그대로");
  eq(R.slice(PS.length).map(p => p.name), ["다른 새 허브", "새 허브", "밖 허브", "앵커 없는 허브", "태스크 남은 보관"], "L3 차례 › 이름 (가 → 목록 밖), 보관은 맨 뒤");
  ok(R.slice(PS.length).every(p => p.fromHub && p.parent === "" && Array.isArray(p.metrics)), "붙인 것 표시 · 모양");
  ok(!R.some(p => p.name === "보관 허브"), "가리키지 않는 보관 허브는 안 붙음");
  eq(R.filter(p => p.name === "새 허브")[0].deliverable, "새 결과", "결과 글");
  ok(L3.merge(PS, null, []) === PS && L3.merge(PS, { list: [{ key: "a" }], hubs: { "큰 일": {} } }, []) === PS, "더할 게 없으면 같은 배열");
});
t("3 진행 허브가 차례 미정 중 앞", () => {
  const D2 = { list: [{ key: "가" }, { key: "나" }], hubs: { "가 구상": { l3: "가", st: "구상" }, "나 진행": { l3: "나", st: "진행" }, "가 진행": { l3: "가", st: "진행" } } };
  eq(L3.merge([], D2, []).map(p => p.name), ["가 진행", "나 진행", "가 구상"], "진행 › L3 차례");
});
t("5 줄임 이름 · 띄어쓰기 — 두 번 안 붙음 · 보관 허브 가리킴", () => {
  const P = [{ name: "학습앱·루틴 최적화", short: "학습앱·루틴", parent: "" }, { name: "큰 일", short: "큰", parent: "" }];
  const D3 = { list: [{ key: "가" }], hubs: { "학습앱·루틴": { l3: "가" }, "큰일": { l3: "가" }, "정육 도매 시작": { l3: "가", arch: "2026-01-01" }, "옛 광고": { l3: "가", arch: "보관" }, "새 일": { l3: "가" } } };
  eq(L3.merge(P, D3, []).map(p => p.name), ["학습앱·루틴 최적화", "큰 일", "새 일"], "short · 띄어쓰기만 다른 허브는 안 붙음, 가리키지 않는 보관도 안 붙음");
  eq(L3.merge(P, D3, ["정육 도매"]).slice(2).map(p => p.name), ["새 일", "정육 도매 시작"], "줄여 쓴 이름이 보관 허브를 가리키면 붙음");
  eq(L3.merge(P, D3, ["정육도매시작"]).slice(2).map(p => p.name), ["새 일", "정육 도매 시작"], "띄어쓰기 없이 써도 붙음");
  eq(L3.merge(P, D3, ["큰", "학습앱·루틴"]).slice(2).map(p => p.name), ["새 일"], "정본에 맞는 이름은 보관 허브를 안 끌어옴");
  const R = L3.merge(P, D3, ["정육 도매"]);
  eq(["학습앱·루틴", "큰", "큰일", "정육 도매", "없는 것", ""].map(r => (L3.pick(R, r) || {}).name || ""), ["학습앱·루틴 최적화", "큰 일", "큰 일", "정육 도매 시작", "", ""], "pick — 이름 · 줄임 › 띄어쓰기 없이 품기");
});
t("4 조립한 홈에 L3 칸이 들어 있음", () => {
  const f = path.join(ROOT, "home", "index.html");
  if (!fs.existsSync(f)) throw new Error("home/index.html 없음 — python3 build.py 먼저");
  const h = fs.readFileSync(f, "utf8");
  ["var L3 = (function", "function l3Bar(", "function l3Cards(", 'data-act="l3f"', "l3.hubs.mis", '"l3sel"'].forEach(s => ok(h.includes(s), "없음: " + s));
});
console.log(`\n${pass}/${pass + fail} 통과`);
process.exit(fail ? 1 : 0);
