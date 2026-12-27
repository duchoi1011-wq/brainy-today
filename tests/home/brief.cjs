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

console.log("\n총", pass, "통과 /", fail, "실패");
process.exit(fail ? 1 : 0);
