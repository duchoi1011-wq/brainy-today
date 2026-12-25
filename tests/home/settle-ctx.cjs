#!/usr/bin/env node
/* 🔗 결산 「주요 일 — 이어진 맥락」 프로젝트 → 미션 고르기 — 꾸민 자료만 (2026-12-25 동욱 「프로젝트 미션별로 확인하게 해줘」)
   순수: src/home-settle-ctx.js SCTX · 화면: brainy-home.html 의 reportCard · rpCtxHtml · rpCtxItem 을 떼어 가짜 받침(vm)으로.
   돌리기: node tests/home/settle-ctx.cjs */
"use strict";
const path = require("path"), fs = require("fs"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const X = require(path.join(ROOT, "src", "home-settle-ctx.js"));
const HTML = fs.readFileSync(path.join(ROOT, "src", "brainy-home.html"), "utf8");
let pass = 0, fail = 0;
function t(name, fn) { try { fn(); pass++; console.log("✓ " + name); } catch (e) { fail++; console.log("✗ " + name + "\n   " + e.message); } }
const ok = (c, m) => { if (!c) throw new Error(m); };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + " — " + JSON.stringify(a) + " ≠ " + JSON.stringify(b));

const CTX = [
  { work: "가상 일 하나", task: "T-가상 일 하나", project: "가 프로젝트", mission: "1단계", missionArchived: false, why: "막힌 단계 풀기", goal: "가상 목표", result: "초안 완료", next: "검수 받기",
    src: ["3_Action/31_프로젝트/가/T-가상 일 하나.md:12", "3_Action/31_프로젝트/가/T-가상 일 하나.md:12", "0_Calendar/2026-12-24.md:3"],
    prev: { task: "T-가상 앞일", rel: "앞 단계", status: "완료", result: "자료 모음", left: "표 하나", more: 2 } },
  { work: "가상 일 둘", task: "T-가상 일 둘", project: "가 프로젝트", mission: "1단계", missionArchived: false, next: "", history: { date: "2026-12-20", text: "처음 시도", src: "0_Calendar/2026-12-20.md:8" } },
  { work: "가상 일 셋", task: "T-가상 일 셋", project: "가 프로젝트", mission: "", missionArchived: false, prev: { task: "T-가상 옆일", rel: "모르는 값" } },
  { work: "옛 미션 일", task: "T-옛 미션 일", project: "가 프로젝트", mission: "옛 미션", missionArchived: true },
  { work: "같은 이름 미션", task: "T-나 일", project: "나 프로젝트", mission: "1단계", missionArchived: false },
  { work: "프로젝트 기록", task: "", project: "나 프로젝트", mission: "" },
  { work: "옛 생성기 항목", task: "T-가 옛 항목", project: "가 프로젝트" },          /* mission 칸 없음 → 홈 자료로만 */
  { work: "", task: "" }, "틀린 칸", null, [1]
];

t("1 norm — 모양 · 빈 일 · 출처 중복 · 이전(rel 기본값) · 지난 기록 날짜 · 최대 8", () => {
  const n = X.norm(CTX);
  eq(n.map(x => x.n), [1, 2, 3, 4, 5, 6, 7], "빈 일 · 틀린 칸 뺌, 번호 다시");
  ok(n[0].src.length === 2 && n[0].prev.rel === "앞 단계" && n[0].prev.more === 2, "출처 중복 뺌 · 이전");
  ok(n[2].prev.rel === "관련" && n[1].history.date === "2026-12-20", "모르는 rel → 관련 · 지난 기록");
  ok(X.norm([{ work: "a", history: { date: "12/20", text: "x" } }])[0].history === null, "날짜 꼴 틀리면 지난 기록 버림");
  ok(n[0].hasMission && n[0].misFrom === "report" && n[2].hasMission && n[2].mission === "" && !n[6].hasMission && n[6].misFrom === "", "mission 칸 — 빈 문자열도 답");
  ok(X.norm(Array.from({ length: 12 }, (_, i) => ({ work: "w" + i }))).length === 8, "최대 8");
  ok(X.norm(null).length === 0 && X.norm("x").length === 0 && X.norm({}).length === 0, "옛 보고서(context 없음 · 틀림) → 빈 칸");
  ok(X.norm([{ work: "a\u0000b\n  c" }])[0].work === "a b c", "제어 문자 · 줄바꿈 정리");
});
t("2 enrich — 보고서 값은 덮지 않음 · 칸 없는 것만 홈 자료 · 받기 전엔 확인 중", () => {
  const n = X.norm(CTX), calls = [];
  const r = X.enrich(n, (p, tk) => { calls.push(p + "|" + tk); return { mission: "홈 미션", archived: true }; });
  eq(calls, ["가 프로젝트|T-가 옛 항목"], "mission 칸 없는 것만 물음");
  ok(r[0].mission === "1단계" && r[2].mission === "" && r[6].mission === "홈 미션" && r[6].missionArchived && r[6].misFrom === "home", "덮지 않음 · 홈으로 채움");
  const w = X.enrich(n, () => null);
  ok(w[6].misFrom === "wait" && w[6].mission === "", "홈 자료 받는 중");
  ok(X.enrich(n, () => { throw new Error("x"); })[6].misFrom === "wait", "터져도 확인 중");
  ok(X.enrich(n, null)[6].misFrom === "", "resolve 없음 — 그대로");
  ok(n[6].misFrom === "" && !n[6].mission, "원본 바꾸지 않음");
});
t("3 groups · pick — 프로젝트 → 미션 · 같은 이름 다른 프로젝트 · 보관 · 미션 없이 · 프로젝트 기록 · 없는 열쇠", () => {
  const n = X.enrich(X.norm(CTX), () => ({ mission: "", archived: false })), G = X.groups(n);
  eq(G.map(g => g.label + ":" + g.items.length), ["가 프로젝트:5", "나 프로젝트:2"], "프로젝트 차례");
  eq(G[0].missions.map(m => m.icon + m.label + ":" + m.items.length), ["🎯1단계:2", "◌미션 없이 하는 일:2", "🗄보관한 미션 · 옛 미션:1"], "가 프로젝트 미션");
  eq(G[1].missions.map(m => m.label), ["1단계", "프로젝트 전체 기록"], "나 프로젝트");
  ok(G[0].missions[0].key !== G[1].missions[0].key, "같은 미션 이름 — 프로젝트 다르면 다른 열쇠");
  const P = X.pick(G, { p: G[0].key, m: G[0].missions[2].key });
  ok(P.groups.length === 1 && P.groups[0].items.length === 1 && P.groups[0].items[0].work === "옛 미션 일" && P.m === G[0].missions[2].key, "미션 고름");
  ok(X.pick(G, { p: G[1].key }).groups[0].items.length === 2 && X.pick(G, { p: "없음" }).groups.length === 2 && X.pick(G, { p: G[0].key, m: "없음" }).m === "", "프로젝트만 · 없는 열쇠는 풀림");
  ok(X.groups(X.norm([{ work: "a" }]))[0].label === "프로젝트 없음", "프로젝트 없음");
});
t("4 strip — 그 절만 빼고 다른 절 · 옛 본문은 그대로", () => {
  const body = "## 오늘\n- 한 일\n\n### 🔗 주요 일 — 이어진 맥락\n1. 가상\n   - 이전: x\n#### 작은 머리\n- 안쪽\n\n### 내일\n- 할 일\n";
  const r = X.strip(body);
  ok(r.cut && !/이어진 맥락|가상|안쪽/.test(r.body) && /## 오늘/.test(r.body) && /### 내일\n- 할 일/.test(r.body), "절만 뺌 " + JSON.stringify(r.body));
  const end = X.strip("## A\n- a\n## 🔗 이어진 맥락\n- x\n- y");
  ok(end.cut && end.body === "## A\n- a", "끝 절");
  const none = X.strip("## A\n- 🔗 이어진 맥락 은 말뿐\n");
  ok(!none.cut && none.body === "## A\n- 🔗 이어진 맥락 은 말뿐", "머리가 아니면 그대로");
  ok(X.strip("").body === "" && X.strip(null).body === "", "빈 본문");
});
t("5 이전 · 왜 · 출처 쉬운 줄", () => {
  const n = X.norm(CTX);
  eq(X.prevLines(n[0]).map(x => x.t), ["직전 태스크: 가상 앞일 (완료) — 결과: 자료 모음 · 남은 문제: 표 하나 · 앞 단계 2개 더"], "앞 단계");
  eq(X.prevLines(n[1]).map(x => x.t), ["이 일의 지난 기록(전 태스크 아님): 12/20 처음 시도 [2026-12-20:8]"], "지난 기록은 전 태스크라 부르지 않음");
  eq(X.prevLines(n[2]).map(x => x.k), ["rel"], "관련(선후 불명)");
  ok(X.whyLine(n[0]) === "막힌 단계 풀기 (프로젝트 목표: 가상 목표)" && X.whyLine({ goal: "g" }) === "따로 적힌 이유 없음 · 프로젝트 목표 — g" && X.whyLine({}) === "", "왜");
  ok(X.shortSrc("3_Action/31_프로젝트/가/T-가상 일 하나.md:12") === "T-가상 일 하나:12" && X.shortSrc("a/b.md") === "b" && X.shortSrc("a/b:c") === "b:c", "출처 짧게");
});

/* ---------- 화면: reportCard 떼어 돌리기 ---------- */
function grab(name) {
  const i = HTML.indexOf("  function " + name + "(");
  ok(i > 0, name + " 없음");
  const j = HTML.indexOf("\n  }\n", i);
  return HTML.slice(i, j + 4);
}
function rig(resolve) {
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const ctx = { SCTX: X, S: {}, esc, REPORT_ICON: { daily: "🌙" }, console, JSON, Object, String,
    mdHtml: (s) => "<md>" + esc(s) + "</md>", threadHtml: () => "", cmdsWhere: () => [], ansBox: (sc, items) => "<ans " + sc + " " + items.length + ">", md: (d) => d,
    foldHtml: (k, h, b, o) => '<div class="fold' + (o && o.cls ? " " + o.cls : "") + ((o && o.open) ? " open" : "") + '" data-k="' + k + '"><b class="ft">' + h + "</b>" + b + "</div>" };
  if (resolve !== undefined) ctx.homeMisResolve = resolve;
  vm.createContext(ctx);
  vm.runInContext("S.rpCx = {};\n" + grab("reportCard") + grab("rpCtxHtml") + grab("rpCtxItem") + "\n;this.__r = { reportCard, rpCtxHtml };", ctx);
  return ctx;
}
const REP = { id: "r1", kind: "daily", title: "하루 결산", date: "2026-12-24", status: "새로", lines: [],
  body: "## 오늘\n- 한 일\n\n### 🔗 주요 일 — 이어진 맥락\n1. 가상 일 하나\n\n### 내일\n- 할 일", items: [{ n: 1, text: "질문" }], context: CTX };

t("6 결산 카드 — context 있으면 절 빼고 고르기 칸 · 없으면 옛 본문 그대로 · 답변 칸 유지", () => {
  const c = rig(() => ({ mission: "홈 미션", archived: false })), h = c.__r.reportCard(REP, true);
  const md = (h.match(/<md>[\s\S]*?<\/md>/) || [""])[0];
  ok(/<section class="rp-cx"/.test(h) && !/이어진 맥락|1\. 가상 일 하나/.test(md) && /## 오늘/.test(md), "본문에서 그 절을 빼고 고르기 칸으로 한 번만 " + md);
  ok(/## 내일/.test(h) && /<ans rp:r1 1>/.test(h), "다른 본문 · 답변 칸 그대로");
  ok(/data-act="rpcx" data-r="r1" data-p="" data-m="" aria-pressed="true"[^>]*>전체 <span class="num">7/.test(h) && />📁 가 프로젝트 <span class="num">5/.test(h), "프로젝트 칩");
  ok(/⬅️ 이전<\/dt><dd>직전 태스크: 가상 앞일/.test(h) && /❓ 왜<\/dt><dd>막힌 단계 풀기/.test(h) && /✅ 결과<\/dt><dd>초안 완료/.test(h) && /➡️ 다음<\/dt><dd>검수 받기/.test(h) && /📎 출처<\/dt><dd>T-가상 일 하나:12 · 2026-12-24:3/.test(h), "자세히");
  ok(/🎯 홈 미션 <span class="small muted">· 홈 프로젝트 자료로 채움/.test(h) && /🗄 보관한 미션 · 옛 미션/.test(h) && /미션 없이 하는 일/.test(h), "미션 줄 · 홈 보완 표시");
  const old = Object.assign({}, REP, { context: undefined }), ho = c.__r.reportCard(old, true);
  ok(!/rp-cx/.test(ho) && /<md>[^<]*1\. 가상 일 하나/.test(ho) && /<ans rp:r1 1>/.test(ho), "옛 보고서 — 본문 그대로");
  const bad = c.__r.reportCard(Object.assign({}, REP, { context: [{}, "x"] }), true);
  ok(!/rp-cx/.test(bad) && /<md>[^<]*이어진 맥락/.test(bad), "모양 틀린 context — 옛 본문 그대로");
});
t("7 고르기 — 프로젝트 → 미션 칩 · 확인 중 · 홈 자료 없이", () => {
  const c = rig(() => null);
  c.S.rpCx.r1 = { p: X.pkey("가 프로젝트"), m: "" };
  let h = c.__r.reportCard(REP, true);
  ok(/aria-label="미션 고르기"/.test(h) && /이 프로젝트 전체 <span class="num">5/.test(h) && /⏳ 미션 확인 중/.test(h) && /확인 중\(홈 미션 자료 받는 중\)/.test(h), "미션 칩 · 받는 중");
  ok(!/같은 이름 미션/.test(h), "다른 프로젝트 일 안 보임");
  c.S.rpCx.r1 = { p: X.pkey("가 프로젝트"), m: X.mkey("가 프로젝트", "m:1단계") };
  h = c.__r.reportCard(REP, true);
  ok(/가상 일 하나/.test(h) && /가상 일 둘/.test(h) && !/가상 일 셋/.test(h) && !/옛 미션 일/.test(h), "미션 하나만");
  const n = rig(undefined), hn = n.__r.reportCard(REP, true);
  ok(/rp-cx/.test(hn) && !/홈 프로젝트 자료로 채움/.test(hn), "홈 자료 함수 없어도 그려짐");
  const one = rig(null).__r.reportCard(Object.assign({}, REP, { context: [CTX[0]] }), true);
  ok(!/프로젝트 고르기|미션 고르기/.test(one) && /class="fold rp-cx-i open"/.test(one), "하나면 칩 없이 펼침");
});
t("8 연결 — 포함 · 클릭 · 스타일", () => {
  ok(/\/\*@include home-settle-ctx\.js\*\//.test(HTML) && /\/\*@include home-ops-mission\.js\*\//.test(HTML) && /\/\*@include home-ops-mis\.js\*\//.test(HTML), "포함");
  ok(/act === "rpcx"\) \{[^}]*S\.rpCx\[/.test(HTML), "칩 클릭");
  const css = fs.readFileSync(path.join(ROOT, "src", "home-brief.css"), "utf8");
  ok(/\.rp-cx \{/.test(css) && /\.rp-cx-dl \{/.test(css) && /\.rp-cx-c\[aria-pressed="true"\]/.test(css), "스타일");
});

console.log(`\n${pass}/${pass + fail} 통과`);
process.exit(fail ? 1 : 0);
