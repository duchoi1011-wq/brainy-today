#!/usr/bin/env node
/* L3 관제 모델(src/l3-desk.js DESK) 회귀 — 꾸민 자료만(가상 이름 · 가상 숫자), 브라우저 · 바깥 연결 없음.
   1 재료가 없으면 null — 화면은 「아직 못 받음」
   2 허브 고르기 — 그 L3 허브(위 프로젝트로 이어진 것 포함)만, 보관은 따로 · 진행 허브 먼저
   3 미션 묶기 — 열린 태스크는 처음 미션 하나에, 목록에 없는 링크는 완료(mc.d) · 보관(mc.a) · 나머지 미확인
   4 다음 행동 — 진행 › 할일, 기한 빠른 것, 보류는 빼고 3개까지, 미션 이름을 같이
   5 근거 · 미확인 — 목표 수(관제 자리의 measure)는 늘 미확인, 끝낸 태스크 · 체크 · 값 있는 지표만 근거, 빈 지표는 미확인, 미션 없는 진행 허브는 참고(단정 안 함)
   8 지표 근거 — 지금 값이 실제 숫자(0 포함)이고 날짜가 달력 날짜일 때만. 「미확인」 · 「-」 · 빈칸 · 틀린 날짜는 날짜가 있어도 미확인
   9 지표 꼴 — 숫자 전체 · 세 자리 쉼표 · 소수 + 정해 둔 단위만. 「3곳(추정)」 · 「3미확인」 · 「3 추정」 · 「1,,2」 같은 꼬리말 · 틀린 쉼표는 거부, asOf 는 날짜나 바른 ISO 시각만
   6 한눈에 — L3 차례 그대로, 기존 관제가 있는 L3 는 그 앱 주소, 이 앱 자리는 #id, 나머지는 #l3/<이름>
   돌리기: node tests/l3/desk.cjs */
"use strict";
const path = require("path");
const DESK = require(path.join(__dirname, "..", "..", "src", "l3-desk.js"));
let pass = 0, fail = 0;
function t(name, fn) { try { fn(); pass++; console.log("✓ " + name); } catch (e) { fail++; console.log("✗ " + name + "\n   " + e.message); } }
const ok = (c, m) => { if (!c) throw new Error(m); };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + " — " + JSON.stringify(a) + " ≠ " + JSON.stringify(b));

const MAIN = {
  tasksUpdatedAt: "2026-01-02T09:00:00+09:00",
  l3: { period: "가상 분기", at: "2026-01-02T09:00:00+09:00",
    list: [{ key: "채널운영", goal: "가상 구독 목표" }, { key: "사업운영", goal: "가상 거래처 목표", role: "③ 가상 역할" }, { key: "학습", goal: "가상 모임 목표" }, { key: "새목표", goal: "" }],
    hubs: {
      "가 허브": { l3: "사업운영", st: "진행", mis: "## 미션\n### 첫 미션\n- [[T-가 할 일]]\n- [[T-나 할 일]]\n- [[T-끝난 일]]\n- [[T-모르는 일]]\n### 둘째 미션\n- [[T-가 할 일]]\n- [[T-다 할 일]]", mc: { "첫 미션": { d: 1 } } },
      "나 허브": { l3: "사업운영", st: "구상", mis: "" },
      "빈 진행 허브": { l3: "사업운영", st: "진행", mis: "## 미션\n" },   // 절은 있고 일부러 비움
      "옛 허브": { l3: "사업운영", st: "보류", arch: "2026-01-01" },
      "배움 허브": { l3: "학습", st: "진행", mis: "## 미션\n### 모임 열기\n- [[T-모임 준비]]" },
      "채널 허브": { l3: "채널운영", st: "진행" }
    } },
  projects: [{ name: "가 허브", short: "가", metrics: [{ label: "가상 지표", now: 3, goal: 10, unit: "곳", asOf: "2026-01-01" }, { label: "빈 지표", now: null, goal: 5, unit: "원", asOf: "" }] },
    { name: "작은 일", parent: "나 허브" }],
  tasks: [
    { title: "가 할 일", project: "가", status: "할일", due: "2026-01-05", done: 1, total: 3, next: "가 다음" },
    { title: "나 할 일", project: "가 허브", status: "진행", due: "", done: 0, total: 2, next: "나 다음" },
    { title: "다 할 일", project: "가 허브", status: "보류", due: "", next: "다 다음" },
    { title: "미션 밖 일", project: "가 허브", status: "할일", due: "2026-01-09", next: "밖 다음" },
    { title: "작은 일 태스크", project: "작은 일", status: "할일", due: "", next: "작은 다음" },
    { title: "모임 준비", project: "배움 허브", status: "진행", next: "모임 다음" }
  ]
};

t("1 재료 없음 → null", () => { eq([DESK.model(null, "사업운영"), DESK.model({}, "사업운영"), DESK.overview({ l3: { list: [] } })], [null, null, null], "null"); });
t("2 허브 — 그 L3 만 · 보관 따로 · 진행 먼저 · 위 프로젝트로 이어진 것", () => {
  const m = DESK.model(MAIN, "사업운영");
  eq(m.hubs.map(h => h.name), ["가 허브", "빈 진행 허브", "나 허브", "작은 일"], "살아 있는 허브 차례");
  eq(m.archived.map(h => h.name), ["옛 허브"], "보관");
  eq(m.hubs.find(h => h.name === "작은 일").none.map(x => x.title), ["작은 일 태스크"], "위 프로젝트 L3 로");
});
t("3 미션 — 처음 미션 하나에 · 완료 · 미확인", () => {
  const h = DESK.model(MAIN, "사업운영").hubs[0];
  eq(h.missions.map(x => [x.name, x.tasks.map(y => y.title), x.closed, x.unknown]), [["첫 미션", ["나 할 일", "가 할 일"], 1, 1], ["둘째 미션", ["다 할 일"], 0, 0]], "미션");
  eq(h.none.map(x => x.title), ["미션 밖 일"], "미션 밖");
});
t("4 다음 행동 — 진행 › 할일 · 기한 · 보류 빼기 · 3개", () => {
  const m = DESK.model(MAIN, "사업운영");
  eq(m.next.map(x => [x.title, x.mission]), [["나 할 일", "첫 미션"], ["가 할 일", "첫 미션"], ["미션 밖 일", ""]], "다음");
  eq(m.stats, { hubs: 4, missions: 2, open: 5, doing: 1 }, "숫자");
});
t("5 근거 · 미확인", () => {
  const m = DESK.model(MAIN, "사업운영");
  ok(m.no[0].goal && m.no[0].t === DESK.page("biz").measure, "목표 수는 맨 앞 미확인");
  ok(m.yes.some(x => /첫 미션.*1개/.test(x.t)), "끝낸 태스크 근거");
  ok(m.yes.some(x => /가상 지표 3 \/ 10 곳/.test(x.t)), "값 있는 지표 근거");
  ok(m.yes.some(x => /가 할 일.*1\/3/.test(x.t)) && !m.yes.some(x => /나 할 일/.test(x.t)), "체크 1개 이상만 근거");
  ok(m.no.some(x => x.t === "빈 지표"), "빈 지표 미확인");
  ok(m.note.some(x => /빈 진행 허브/.test(x.t)) && !m.note.some(x => /「나 허브」 미션/.test(x.t)), "미션 없는 진행 허브만 참고");
  ok(!m.no.some(x => /빈 진행 허브/.test(x.t)), "미션 없는 허브는 미확인으로 세지 않음");
  ok(m.note.every(x => !/정해지지 않았|절이 없/.test(x.why)), "비워 둔 허브를 단정하지 않음");
  ok(m.note.every(x => x.why.startsWith("현재 연결된 미션이 없어요.")), "안내는 「현재 연결된 미션이 없어요.」");
  ok(m.no.some(x => /첫 미션.*1개 상태/.test(x.t)), "상태 모르는 링크");
  ok(!m.yes.some(x => /거래처/.test(x.t)), "목표 수를 근거로 지어내지 않음");
});
t("6 한눈에 — 차례 · 주소", () => {
  const o = DESK.overview(MAIN);
  eq(o.map(x => [x.key, x.href]), [["채널운영", "../cw/"], ["사업운영", "#biz"], ["학습", "#learn"], ["새목표", "#l3/" + encodeURIComponent("새목표")]], "주소");
  eq(o[2].next && o[2].next.title, "모임 준비", "학습 다음 행동");
});
t("7 L3 목표 미션(focus) — 허브 안 맨 앞 · 다음 행동도 그 태스크부터", () => {
  const M2 = JSON.parse(JSON.stringify(MAIN));
  M2.l3.hubs["배움 허브"].mis = "## 미션\n### 강의 마치기\n- [[T-강의 듣기]]\n### 첫 워크숍 열기\n- [[T-모임 준비]]";
  M2.tasks.push({ title: "강의 듣기", project: "배움 허브", status: "진행", next: "강의 다음" });
  M2.tasks.find(x => x.title === "모임 준비").status = "할일";
  const m = DESK.model(M2, "학습");
  eq(m.hubs[0].missions.map(x => [x.name, x.focus]), [["첫 워크숍 열기", true], ["강의 마치기", false]], "미션 차례");
  eq(m.next.map(x => [x.title, x.focus]), [["모임 준비", true], ["강의 듣기", false]], "다음 행동");
});
t("8 지표 근거 — 실제 숫자 0 은 근거 · 미확인/대시/빈칸/틀린 날짜는 날짜가 있어도 미확인", () => {
  const M3 = JSON.parse(JSON.stringify(MAIN));
  M3.projects[0].metrics = [
    { label: "영 지표", now: 0, goal: 5, unit: "곳", asOf: "2026-01-01" },
    { label: "영 글 지표", now: "0", goal: 5, asOf: "2026-01-01T08:00:00+09:00" },
    { label: "미확인 지표", now: "미확인", goal: 5, asOf: "2026-01-01" },
    { label: "대시 지표", now: "-", goal: 5, asOf: "2026-01-01" },
    { label: "긴 대시 지표", now: "—", goal: 5, asOf: "2026-01-01" },
    { label: "공백 지표", now: "   ", goal: 5, asOf: "2026-01-01" },
    { label: "날짜 틀림", now: 4, goal: 5, asOf: "2026-02-30" },
    { label: "날짜 글", now: 4, goal: 5, asOf: "미확인" },
    { label: "날짜 공백", now: 4, goal: 5, asOf: "  " }
  ];
  const m = DESK.model(M3, "사업운영");
  const yes = m.yes.filter(x => /^프로젝트 지표/.test(x.src)).map(x => x.t), no = m.no.map(x => x.t);
  eq(yes, ["영 지표 0 / 5 곳", "영 글 지표 0 / 5"], "근거는 0 두 개만");
  ["미확인 지표", "대시 지표", "긴 대시 지표", "공백 지표", "날짜 틀림", "날짜 글", "날짜 공백"].forEach(k => ok(no.includes(k), k + " 미확인에 없음"));
  ok(m.no.find(x => x.t === "날짜 틀림").why.includes("날짜"), "날짜 이유");
  ok(m.no.find(x => x.t === "대시 지표").why.includes("지금 값"), "값 이유");
  eq([0, "0", "12곳", "1,200"].map(v => DESK.metricHas({ now: v, asOf: "2026-01-01" })), [true, true, true, true], "숫자 꼴");
  eq([null, undefined, "", "미확인", "-", "—", "  ", NaN, "3?"].map(v => DESK.metricHas({ now: v, asOf: "2026-01-01" })), Array(9).fill(false), "숫자 아님");
});
t("9 지표 꼴 — 꼬리말 · 틀린 쉼표 · 틀린 시각 거부, 정상값 · 0 · 단위 유지", () => {
  const now = v => DESK.metricHas({ now: v, asOf: "2026-12-23" }), at = v => DESK.metricHas({ now: 3, asOf: v });
  const bad = ["3곳(추정)", "3미확인", "3 추정", "1,,2", "1,20", "12,34,567", "3?", "3.", ".5", "3곳곳", "3 곳 추정", "약 3", "3~5", "3/10", "3개?", "3kg!", "Infinity", "1e3"];
  eq(bad.map(now), Array(bad.length).fill(false), "거부할 값");
  const good = [0, "0", "0곳", 3, -2, 2.5, "3", "12곳", "3 곳", "1,200", "1,234,567원", "2.5kg", "+1.5", "-3", "50%", "4회", "7명", " 3곳 "];
  eq(good.map(now), Array(good.length).fill(true), "받을 값");
  eq(DESK.UNITS.filter(u => ["곳", "명", "원", "회", "kg", "%"].includes(u)).length, 6, "단위 목록에 기본 단위");
  const badAt = ["2026-12-23 쯤", "2026-12-23 08:00", "2026-12-23T", "2026-12-23T25:00", "2026-12-23T08:60", "2026-12-23T08:00:61Z", "2026-12-23T08:00+15:00", "2026-12-23Tx", "20261223", "2026-13-01", 20261223, null];
  eq(badAt.map(at), Array(badAt.length).fill(false), "거부할 asOf");
  const goodAt = ["2026-12-23", " 2026-12-23 ", "2026-12-23T08:00", "2026-12-23T08:00Z", "2026-12-23T08:00:00+09:00", "2026-12-23T08:00:00.123Z", "2024-02-29"];
  eq(goodAt.map(at), Array(goodAt.length).fill(true), "받을 asOf");
  const M4 = JSON.parse(JSON.stringify(MAIN));
  M4.projects[0].metrics = [{ label: "추정 지표", now: "3곳(추정)", goal: 10, asOf: "2026-12-23" }, { label: "바른 지표", now: "3곳", goal: 10, asOf: "2026-12-23T08:00:00+09:00" }];
  const m = DESK.model(M4, "사업운영");
  ok(m.no.some(x => x.t === "추정 지표" && /확정된 숫자 꼴이 아니에요/.test(x.why)) && !m.yes.some(x => /추정 지표/.test(x.t)), "추정 값은 미확인 · 값이 「없다」고 하지 않음");
  ok(m.yes.some(x => /^바른 지표 3곳 \/ 10$/.test(x.t)), "바른 값은 근거");
});
console.log(`\n${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
