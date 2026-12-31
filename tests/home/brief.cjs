#!/usr/bin/env node
/* 오늘 탭 상단 브리핑 · 결산 탭 (src/home-brief.js) 단위 + 정적 연결 확인 */
"use strict";
const fs = require("fs");
const path = require("path");
const ROOT = path.resolve(__dirname, "../..");
const BRIEF = require(path.join(ROOT, "src/home-brief.js"));

let pass = 0, fail = 0;
function ok(cond, msg) { if (!cond) throw new Error(msg); }
function eq(a, b, msg) {
  const sa = JSON.stringify(a), sb = JSON.stringify(b);
  if (sa !== sb) throw new Error((msg || "불일치") + "\n  실제: " + sa + "\n  기대: " + sb);
}
function t(name, fn) {
  try { fn(); pass++; console.log("✓", name); }
  catch (e) { fail++; console.error("✗", name, "—", e.message); }
}
const src = f => fs.readFileSync(path.join(ROOT, "src", f), "utf8");

t("1 해시 ↔ 탭 키 변환", () => {
  eq(BRIEF.KEYS, ["today", "ops", "confirm", "auto", "morning", "daily", "weekly", "monthly"]);
  eq(BRIEF.fromHash("#today/auto"), "auto"); eq(BRIEF.fromHash("#today/auto/launchd%3Ax"), "auto"); eq(BRIEF.hashFor("auto"), "#today/auto");
  ok(!("TOP" in BRIEF) && !("topOf" in BRIEF), "옛 위 2단 탭(TOP · topOf)은 2026-12-27 개편에서 지움 — 구역은 home-nav.js");
  eq(BRIEF.fromHash("#today/ops"), "ops");
  eq(BRIEF.fromHash("#today/ops/item-1"), "ops");
  eq(BRIEF.fromHash("#today/opsx"), "today");
  eq(BRIEF.hashFor("ops"), "#today/ops");
  eq(BRIEF.fromHash(""), "today");
  eq(BRIEF.fromHash("#today"), "today");
  eq(BRIEF.fromHash("#today/routine"), "today");
  eq(BRIEF.fromHash("#today/day"), "today");
  eq(BRIEF.fromHash("#today/unknown"), "today");
  eq(BRIEF.fromHash("#today/confirm"), "confirm");
  eq(BRIEF.fromHash("#today/confirm/launchd%3Ac"), "confirm");
  eq(BRIEF.fromHash("#confirm"), "confirm");
  eq(BRIEF.fromHash("#confirm/all"), "confirm");
  eq(BRIEF.fromHash("#today/alerts"), "confirm");
  eq(BRIEF.fromHash("#today/morning"), "morning");
  eq(BRIEF.fromHash("#today/daily"), "daily");
  eq(BRIEF.fromHash("#today/weekly"), "weekly");
  eq(BRIEF.fromHash("#today/monthly"), "monthly");
  eq(BRIEF.hashFor("today"), "#today");
  eq(BRIEF.hashFor("confirm"), "#today/confirm");
  eq(BRIEF.hashFor("morning"), "#today/morning");
  eq(BRIEF.hashFor("daily"), "#today/daily");
  eq(BRIEF.hashFor("weekly"), "#today/weekly");
  eq(BRIEF.hashFor("monthly"), "#today/monthly");
  eq(BRIEF.hashFor("invalid"), "#today");
});

t("2 날짜·생성시각 역순 정렬과 12건 초과 리포트에서 주간·월간 추출", () => {
  const reps = [];
  for (let d = 5; d <= 20; d++) {
    const ds = "2026-12-" + String(d).padStart(2, "0");
    reps.push({ id: ds + "-morning", kind: "morning", date: ds, createdAt: ds + "T06:30:00Z", title: "아침 제안", status: "새로" });
    if (d < 20) reps.push({ id: ds + "-daily", kind: "daily", date: ds, createdAt: ds + "T22:00:00Z", title: "하루 결산", status: d === 19 ? "복구" : "새로" });
  }
  reps.push({ id: "2026-12-13-weekly", kind: "weekly", date: "2026-12-13", createdAt: "2026-12-13T11:00:00Z", title: "주간 점검", status: "새로" });
  reps.push({ id: "2026-12-06-weekly", kind: "weekly", date: "2026-12-06", createdAt: "2026-12-06T11:00:00Z", title: "주간 점검", status: "답함" });
  reps.push({ id: "2026-12-14-friction", kind: "friction", date: "2026-12-14", createdAt: "2026-12-13T17:00:00Z", title: "주간 마찰 점검", status: "새로" });
  reps.push({ id: "2026-12-01-monthly", kind: "monthly", date: "2026-12-01", createdAt: "2026-12-01T00:15:00Z", title: "월간 점검", status: "새로" });

  const mo = BRIEF.byTab(reps, "morning", "2026-12-20");
  eq(mo.latest, null);
  ok(mo.past.length === 14 && mo.past[0].id === "2026-12-19-morning", "오늘 아침 제외 + 어제부터 최대 14개");

  const da = BRIEF.byTab(reps, "daily", "2026-12-20");
  eq(da.latest.id, "2026-12-19-daily");
  ok(da.past.length === 14 && da.past[0].id === "2026-12-18-daily", "최신 1 + 지난 14");

  const wk = BRIEF.byTab(reps, "weekly", "2026-12-20");
  eq(wk.latest.id, "2026-12-13-weekly");
  eq(wk.extra.id, "2026-12-14-friction");
  eq(wk.past.map(x => x.id), ["2026-12-06-weekly"]);

  const mn = BRIEF.byTab(reps, "monthly", "2026-12-20");
  eq(mn.latest.id, "2026-12-01-monthly");
  eq(mn.past, []);
});

t("3 탭 상태 배지 (확인 수 · 아침 대기/올림 · 결산 새로/복구/답함)", () => {
  const reps = [
    { id: "2026-12-19-daily", kind: "daily", date: "2026-12-19", status: "복구" },
    { id: "2026-12-13-weekly", kind: "weekly", date: "2026-12-13", status: "새로" },
    { id: "2026-12-01-monthly", kind: "monthly", date: "2026-12-01", status: "답함" }
  ];
  const st1 = BRIEF.tabState(reps, { date: "2026-12-20", status: "대기" }, "2026-12-20", 5);
  eq(st1.confirm.badge, "5");
  eq(st1.confirm.tone, "warn");
  eq(st1.morning.badge, "대기");
  eq(st1.daily.badge, "", "복구 상태는 새로 배지 안 붙임");
  eq(st1.weekly.badge, "새로");
  eq(st1.monthly.badge, "✓");

  const st2 = BRIEF.tabState([], { date: "2026-12-20", status: "올림" }, "2026-12-20", 0);
  eq(st2.confirm.badge, "");
  eq(st2.morning.badge, "✓");
  eq(st2.daily.badge, "");
  eq(st2.weekly.badge, "");
  eq(st2.monthly.badge, "");

  eq(BRIEF.tabState([], null, "2026-12-20", 120).confirm.badge, "99+");
});

t("4 원본 연결 정적 확인", () => {
  const home = src("brainy-home.html"), today = src("home-today.js"), day = src("home-day.js"), css = src("home-brief.css");
  ok(/\/\*@include home-brief\.css\*\//.test(home) && /\/\*@include home-brief\.js\*\//.test(home), "include 누락");
  ok(home.indexOf("/*@include home-brief.js*/") < home.indexOf("/*@include home-today.js*/"), "home-brief.js 가 home-today.js 보다 앞에 있어야 함");
  ok(/db\.collection\("reports"\)\.orderBy\("createdAt", "desc"\)\.onSnapshot/.test(home), "reports limit(12) 제거 확인");
  ok(/id="sec-bar"/.test(today) && /data-act="secsub"/.test(today) && !/id="today-tabs"/.test(today), "구역 칸 줄 마크업(옛 위 2단 탭 없음)");
  ok(/if \(act === "secsub"\)/.test(home) && /if \(act === "sec"\)/.test(home) && !/act === "tdtab"/.test(home), "구역 · 칸 클릭 처리");
  ok(/tdCur\(\) === "today" && tdPane\(\) === "day"\)\) tdPaneGo\("day", null, \{ noFocus: true \}\)/.test(day), "음성 버튼이 결산 탭 · 다른 안쪽 탭에서도 오늘 실행 ✍ 기록으로 복귀");
  ok(/min-height: 44px/.test(css), "모바일 44px 터치 영역");
});

t("오늘 아침과 지난 제안 구별, 확정한 뒤에는 최종 줄과 실제 계획 우선", () => {
  const mo = { date: "2026-12-30", rows: [{ what: "처음" }], final: [{ what: "확정" }] };
  const read = () => BRIEF.preview("morning", [], mo, "2026-12-31");
  eq(read(), null);
  eq(BRIEF.preview("morning", [{ kind: "morning", date: mo.date, lines: ["어제 제안"] }], mo, "2026-12-31"), { date: mo.date, line: "어제 제안" });
  mo.date = "2026-12-31";
  eq(read().line, "처음");
  mo.status = "올림";
  eq(read().line, "확정");
  mo.live = { date: mo.date, plan: [{ done: true, text: "끝" }, { text: "다음" }] };
  eq(read().line, "다음");
});
t("제안의 결산 날짜와 한 줄은 상세와 같은 자료에서, 없는 기간은 빈 상태", () => {
  const reports = [
    { kind: "daily", date: "2026-12-30", lines: ["어제"] },
    { kind: "daily", date: "2026-12-31", lines: ["최신"] },
    { kind: "friction", date: "2026-12-27", body: "## 제목\n점검" }
  ];
  eq(BRIEF.preview("daily", reports), { date: "2026-12-31", line: "최신" });
  eq(BRIEF.preview("weekly", reports).line, "점검");
  eq(BRIEF.preview("monthly", reports), null);
  const cloud = { "2026-12-31": { date: "2026-12-31", status: "끝", summary: "기록" } };
  eq(BRIEF.preview("daily", reports, null, null, cloud).line, "최신");
  eq(BRIEF.preview("daily", reports.slice(0, 1), null, null, cloud).line, "기록");
  cloud["2026-12-31"].status = "정리하는 중";
  eq(BRIEF.preview("daily", reports.slice(0, 1), null, null, cloud).line, "어제");
});

t("첫 화면에서 세부와 겹치지 않고 각 자료를 한 번씩 연다", () => {
  const code = src("home-worktabs.js");
  const render = new Function("S", "TODAY", "BRIEF", "md", "esc", "noT", "clip",
    code.slice(code.indexOf("  function wtBriefs("), code.indexOf("  /* ③ 업무파악")) + 'return wtBriefs() + wtMore("sug");');
  const state = { repRead: true, reports: [
    { kind: "morning", date: "2026-12-30", lines: ["회의 준비"] },
    { kind: "daily", date: "2026-12-29", lines: ["이전 결산"] },
    { kind: "weekly", date: "2026-12-27", lines: ["주간 정리"] }
  ], dayend: { "2026-12-30": { date: "2026-12-30", status: "끝", summary: "최신 결산" } } };
  const html = render(state, "2026-12-31", BRIEF, String, String, String, String);
  for (const tab of BRIEF.SUBS) eq(html.split('href="' + BRIEF.hashFor(tab.id) + '"').length, 2, tab.id);
  ok(html.includes("지난 제안 · 회의 준비") && html.includes("최신 결산") && !html.includes("이전 결산") && html.includes("주간 정리") && html.includes("표시할 결산이 없어요"), "최신 결과와 빈 상태");
});

t("표가 먼저인 결산과 본문을 감싼 자료에서 내용만 읽는다", () => {
  const report = { kind: "weekly", date: "2026-12-27", body: "## 주간\n| 항목 | 값 |\n|:---|---:|\n| 진행 | 2 |" };
  eq(BRIEF.preview("weekly", [report]).line, "진행 · 2");
  const cloud = { "2026-12-31": { date: "2026-12-31", status: "끝", summary: JSON.stringify({ text: "하루 정리" }) } };
  eq(BRIEF.preview("daily", [], null, null, cloud).line, "하루 정리");
});

t("아침과 하루 자료가 도착하기 전, 비어 있을 때, 읽기 실패를 구별한다", () => {
  const code = src("home-worktabs.js");
  const render = new Function("S", "TODAY", "BRIEF", "md", "esc", "noT", "clip",
    code.slice(code.indexOf("  function wtBriefs("), code.indexOf("  /* ③ 업무파악")) + "return wtBriefs();");
  const state = { repRead: true, reports: [] };
  const count = text => render(state, "2026-12-31", BRIEF, String, String, String, String).split(text).length - 1;
  eq(count("자료 확인 중"), 2);
  state.moRead = state.deLive = true;
  eq(count("오늘 제안이 아직 없어요"), 1);
  eq(count("표시할 결산이 없어요"), 3);
  state.moError = state.deReadError = true;
  eq(count("읽기 실패"), 2);
  state.repError = true;
  eq(count("읽기 실패"), 4);
});

console.log("\n총", pass, "통과 /", fail, "실패");
process.exit(fail ? 1 : 0);
