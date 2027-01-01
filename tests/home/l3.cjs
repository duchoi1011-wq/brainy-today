#!/usr/bin/env node
/* L3 태그(src/home-l3.js L3) 회귀 — 꾸민 자료만, 브라우저 · 바깥 연결 없음.
   1 재료가 없거나 모양이 틀리면 null(→ 홈은 L3 칸을 안 그림)
   2 허브 l3 › 위 프로젝트 › 빈 값, 고리여도 멈춤 · 옛 앵커는 「L3 밖」 칸
   3 합치기 — 정본 차례는 그대로, 목록 밖 허브는 뒤에(진행 › L3 차례 › 이름, 보관은 그 뒤), 보관은 태스크가 가리킬 때만, 같은 이름은 한 번
   5 줄임 이름 · 띄어쓰기 — 정본의 short 와 같은 허브는 두 번 안 붙음 · 보관 허브를 줄임 이름으로 가리켜도 붙음 · 정본에 먼저 맞으면 안 붙음 · pick 은 홈 projOf 규칙
   6 허브 찾기 한 규칙(재검수) — 정본 「큰 일」 · 허브 「큰일」(보관), 줄임 이름으로 열쇠 단 보관 허브도 hub · of 가 찾음 = merge 가 같은 허브로 보는 셈
   7 pick(재검수) — 정확명 우선 · 부분 일치는 더 길게 맞은 진행 허브가 목록 앞 보관 프로젝트의 짧은 줄임 이름에 밀리지 않음 · 같은 길이면 보관 아닌 것
   8 stamp(재검수) — 「12/20 13:45」를 2001년이 아닌 올해 한국 시각으로 · 해 넘김 · 틀린 날 0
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
t("6 허브 찾기 — 띄어쓰기 · 줄임 이름만 달라도 같은 보관 허브", () => {
  const P = [{ name: "큰 일", short: "", parent: "" }, { name: "정육 도매 사업", short: "정육", parent: "" }, { name: "하위", parent: "큰 일" }];
  const D6 = { list: [{ key: "가" }], hubs: { "큰일": { l3: "가", arch: "2026-01-01" }, "정육": { l3: "가", arch: "보관" }, "다른 일": { l3: "가" } } };
  ok(L3.hub(D6, "큰 일", P) && L3.hub(D6, "큰 일", P).arch, "띄어쓰기만 다른 보관 허브");
  ok(L3.hub(D6, "정육 도매 사업", P) && L3.hub(D6, "정육 도매 사업", P).arch === "보관", "줄임 이름으로 단 보관 허브");
  ok(L3.hub(D6, "정육 도매 사업") === null, "목록 없이 부르면 줄임 이름은 안 봄(예전 그대로)");
  eq(["큰 일", "하위", "정육 도매 사업"].map(n => L3.of(D6, n, P)), ["가", "가", "가"], "of 도 같은 규칙");
  eq(L3.merge(P, D6, ["큰일", "정육"]).map(p => p.name), ["큰 일", "정육 도매 사업", "하위", "다른 일"], "merge 는 같은 허브를 다시 안 붙임");
  ok(L3.hub(D6, "constructor", P) === null && L3.hub(D6, "", P) === null, "빈 이름 · 물려받은 이름");
});
t("7 pick — 정확명 우선 · 구체적 진행 허브가 보관 줄임 이름에 안 밀림", () => {
  const P = [{ name: "정육 도매", short: "정육", parent: "" }, { name: "학습", short: "", parent: "" }, { name: "정육", short: "", parent: "" }];
  const D7 = { list: [{ key: "가" }], hubs: { "정육 도매": { l3: "가", arch: "2026-01-01" }, "정육 도매 2기": { l3: "가", st: "진행" }, "정육 도매 2기 옛판": { l3: "가", arch: "보관" } } };
  const R = L3.merge(P, D7, []);
  eq(R.map(p => p.name), ["정육 도매", "학습", "정육", "정육 도매 2기"], "합친 목록 — 정본 차례 그대로 · 진행 허브 뒤");
  const at = r => (L3.pick(R, r, D7) || {}).name || "";
  eq(at("정육"), "정육", "앞 프로젝트 줄임 이름보다 뒤 프로젝트 정확명");
  eq(at("정육 도매 2기 준비"), "정육 도매 2기", "원래 이름이 진행 허브 이름을 품으면 보관 줄임 이름(정육)보다 그것");
  eq(at("정육도매2기"), "정육 도매 2기", "띄어쓰기 없이 같은 이름");
  eq(at("정육 도매 2"), "정육 도매 2기", "같은 길이로 맞으면 보관 아닌 것");
  eq(at("정육 도매"), "정육 도매", "정확명은 보관이어도 그것");
  eq(at("학습 정리"), "학습", "부분 일치 — 이름을 품음");
  eq(at("없는 이름") + at(""), "", "못 찾음");
  const RA = L3.merge(P, D7, ["정육 도매 2기 준비"]);
  ok(!RA.some(p => p.name === "정육 도매 2기 옛판"), "진행 허브에 맞은 이름이 보관 허브를 끌어오지 않음");
  ok(L3.merge(P, D7, ["정육 도매 2기 옛"]).some(p => p.name === "정육 도매 2기 옛판"), "보관 허브를 더 길게 가리키면 붙음");
});
t("8 stamp — 연도 없는 「월/일 시:분」은 올해 한국 시각", () => {
  const ref = Date.parse("2026-12-20T14:00:00+09:00");
  eq(L3.stamp("12/20 13:45", ref), Date.parse("2026-12-20T13:45:00+09:00"), "오늘");
  ok(L3.stamp("12/20 13:45", ref) > Date.parse("2026-12-20T06:00:00+09:00"), "아침 목록 시각보다 새것");
  eq(L3.stamp("12/31 23:50", Date.parse("2027-01-01T08:00:00+09:00")), Date.parse("2026-12-31T23:50:00+09:00"), "해 넘김 — 지난해");
  eq(L3.stamp("1/2 09:05", ref), Date.parse("2026-01-02T09:05:00+09:00"), "올해 지난 날");
  eq(L3.stamp("12/21", ref), Date.parse("2026-12-21T00:00:00+09:00"), "시각 없는 내일은 올해");
  eq(L3.stamp("2026-12-20T13:45:00+09:00", ref), Date.parse("2026-12-20T13:45:00+09:00"), "ISO 그대로");
  eq(["2/30 10:00", "13/1 10:00", "12/20 25:00", "어제", "", null, "Dec 20"].map(v => L3.stamp(v, ref)), [0, 0, 0, 0, 0, 0, 0], "틀린 날 · 모르는 꼴은 0");
  ok(new Date(L3.stamp("12/20 13:45", ref)).getUTCFullYear() === 2026, "2001년 아님");
});
t("4 조립한 홈에 L3 칸이 들어 있음", () => {
  const f = path.join(ROOT, "_dev", "plain", "home", "index.html");
  if (!fs.existsSync(f)) throw new Error("home/index.html 없음 — python3 build.py 먼저");
  const h = fs.readFileSync(f, "utf8");
  ["var L3 = (function", "function l3Bar(", "function olView(", 'data-act="l3f"', "l3.hubs.mis", '"l3sel"', "L3.stamp(P.exportedAt", "function hubOf("].forEach(s => ok(h.includes(s), "없음: " + s));
});
console.log(`\n${pass}/${pass + fail} 통과`);
process.exit(fail ? 1 : 0);
