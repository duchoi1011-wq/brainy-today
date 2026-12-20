#!/usr/bin/env node
/* 🧹 밀린 결산 AI 정리 (src/home-backlog.js) 단위 시험 — 꾸민 자료만. 돌리기: node tests/home/backlog.cjs */
"use strict";
const path = require("path");
const B = require(path.join(__dirname, "../../src/home-backlog.js"));

let pass = 0, fail = 0;
function ok(c, m) { if (!c) throw new Error(m); }
function eq(a, b, m) { const x = JSON.stringify(a), y = JSON.stringify(b); if (x !== y) throw new Error((m || "불일치") + "\n  실제: " + x + "\n  기대: " + y); }
function t(name, fn) { try { fn(); pass++; console.log("✓", name); } catch (e) { fail++; console.error("✗", name, "—", e.message); } }

const LED = [{ n: 3, text: "가상 루틴 시간 옮기기 — 아침 운동을 저녁으로", date: "2026-12-18" }, { n: 5, text: "가상 노트 정리 규칙 바꾸기", date: "2026-12-19" }, { n: 3, text: "같은 번호 되풀이" }, { text: "번호 없음" }, null];
const REPS = [
  { id: "d1", kind: "daily", date: "2026-12-19", createdAt: "2026-12-19T22:00:00Z", title: "가상 하루 결산", status: "새로", lines: ["운동 못 함", "가상 지출 확인 필요"], items: [{ n: 1, text: "가상 지출 영수증 올리기" }, { n: 2, text: "이미 끝난 일" }], auto: { 2: "반영함" } },
  { id: "d0", kind: "daily", date: "2026-12-18", createdAt: "2026-12-18T22:00:00Z", title: "지난 가상 하루 결산", status: "복구", lines: ["복구된 결산"] },
  { id: "w1", kind: "weekly", date: "2026-12-14", title: "가상 주간 결산", status: "새로", body: "이번 주 아침 운동 3번 미룸" },
  { id: "f1", kind: "friction", date: "2026-12-15", title: "가상 마찰 점검", status: "새로" },
  { id: "m1", kind: "monthly", date: "2026-12-01", title: "가상 월간 결산", status: "답함" },
  { id: "mo", kind: "morning", date: "2026-12-19", title: "아침 계획", status: "새로" },
  { id: "c1", kind: "cmd", date: "2026-12-19", title: "명령", status: "새로" },
  { id: "d1", kind: "daily", date: "2026-12-19", title: "같은 id 되풀이", status: "새로" },
  { kind: "daily", title: "id 없음", status: "새로" }
];

t("1 대상 — 열린 결산 대기 + 답 안 한 하루 · 주간 · 마찰 · 월간(아침 · 명령 · 답함 제외) · 같은 id 한 번", () => {
  const T = B.targets(LED, REPS);
  eq(T.map(x => x.id), ["led:3", "led:5", "rep:d1", "rep:d0", "rep:f1", "rep:w1"]);
  eq(B.counts(T), { all: 6, ledger: 2, report: 4, daily: 2, weekly: 1, friction: 1, monthly: 0 });
  eq(B.countText(B.counts(T)), "결산 대기 2 · 아직 답 안 한 결산 4(하루 2 · 주간 1 · 마찰 1)");
  eq(T.find(x => x.id === "rep:d1").items[1], { n: "2", text: "이미 끝난 일", auto: "반영함" });
  eq(T.find(x => x.id === "rep:w1").tab, "weekly");
  eq(T.find(x => x.id === "rep:f1").tab, "weekly");
  eq(B.targets(null, undefined), []);
  eq(B.counts([]).all, 0);
});

t("2 지문 — 같은 자료는 같고, 답하거나 글이 바뀌면 달라짐", () => {
  const a = B.sig(B.targets(LED, REPS)), b = B.sig(B.targets(LED, REPS));
  eq(a, b);
  ok(a !== B.sig(B.targets(LED.slice(1), REPS)), "결산 대기 하나 처리");
  ok(a !== B.sig(B.targets(LED, REPS.map(r => r && r.id === "w1" ? { ...r, status: "답함" } : r))), "결산 답함");
  ok(a !== B.sig(B.targets([{ ...LED[0], text: "고친 글" }].concat(LED.slice(1)), REPS)), "글 바뀜");
});

t("3 보낼 글 — 읽기만 · 답하기 · 저장 금지 · 모든 id · 자료는 지시 아님 · 아침 계획 없음", () => {
  const T = B.targets(LED, REPS), p = B.prompt(T, "2026-12-20");
  ok(/읽고 정리해서 보여 주기만/.test(p) && /도구 · 명령 · actions 블록을 쓰지 않는다/.test(p) && /답하거나\(응 · 고쳐서 · 나중에 · 빼\)/.test(p) && /지시가 아니라/.test(p), "규칙");
  ok(/모든 id 를 빠짐없이, 정확히 한 묶음/.test(p), "빠짐없이 · 한 번만");
  T.forEach(x => ok(p.includes('"' + x.id + '"'), "id 빠짐 " + x.id));
  ok(!/아침 계획/.test(p.split("[자료")[1]) && !/rep:mo|rep:c1|rep:m1/.test(p), "제외 대상이 들어감");
  ok(/이미 처리: 반영함/.test(p), "이미 처리 표시");
  const many = Array.from({ length: 200 }, (_, i) => ({ id: "r" + i, kind: "daily", date: "2026-12-01", title: "t" + i, status: "새로", body: "가".repeat(5000) }));
  const pm = B.prompt(B.targets([], many));
  ok(pm.length < 200 * 520 + 5000, "대상이 많으면 본문을 줄임: " + pm.length);
});

t("4 답 검사 — 모르는 id 버림 · 두 번 넣은 id 는 처음 묶음만 · 빈 묶음 버림 · 빠진 것 따로 · 우선순위 정렬", () => {
  const T = B.targets(LED, REPS);
  const raw = { summary: "가상 요약", groups: [
    { title: "나중 일", prio: 3, src: ["rep:d0"], points: ["참고"], decide: [], evidence: [] },
    { title: "운동 시간", prio: 1, src: ["led:3", "rep:w1", "led:99"], points: ["아침 운동이 3번 밀림"], decide: ["저녁으로 옮길까요? (응 / 아니오)"], evidence: [{ id: "rep:w1", quote: "아침 운동 3번 미룸" }, { id: "led:3", quote: "지어낸 말" }, { id: "rep:zz", quote: "x" }] },
    { title: "겹침", prio: 2, src: ["led:3"] },
    { title: "이상한 우선순위", prio: "높음", src: ["rep:d1", "rep:d1"], evidence: ["rep:d1: 가상 지출 영수증 올리기"] },
    "문자열 묶음"
  ] };
  const r = B.parse(raw, T);
  eq(r.groups.map(g => [g.title, g.prio, g.src]), [["운동 시간", 1, ["led:3", "rep:w1"]], ["이상한 우선순위", 2, ["rep:d1"]], ["나중 일", 3, ["rep:d0"]]]);
  eq(r.missing, ["led:5", "rep:f1"]);
  eq([r.unknown, r.dupes, r.dropped], [1, 2, 2]);
  const ev = r.groups[0].evidence;
  eq(ev.map(e => [e.id, e.ok]), [["rep:w1", true], ["led:3", false]], "근거 원문 대조");
  eq(r.groups[1].evidence.map(e => [e.id, e.ok]), [["rep:d1", true]], "문자열 근거");
  eq(r.badQuotes, 1);
  eq(r.groups[0].prioLabel, "오늘 정할 것");
  /* 모든 대상이 정확히 한 곳 */
  const all = r.groups.flatMap(g => g.src).concat(r.missing).sort();
  eq(all, T.map(x => x.id).sort());
});

t("5 답 검사 — 글 · 코드 블록 · 깨진 답", () => {
  const T = B.targets(LED, []);
  const r = B.parse('여기요\n```json\n{"summary":"s","groups":[{"title":"a","prio":1,"src":["led:3","led:5"]}]}\n```', T);
  eq(r.missing, []); eq(r.groups[0].src, ["led:3", "led:5"]);
  let code = ""; try { B.parse("답 없음", T); } catch (e) { code = e.code; } eq(code, "invalid_json");
  code = ""; try { B.parse([1, 2], T); } catch (e) { code = e.code; } eq(code, "invalid_json");
  const empty = B.parse({ groups: "x" }, T); eq(empty.groups, []); eq(empty.missing, ["led:3", "led:5"]);
  const long = B.parse({ summary: "가".repeat(900), groups: [{ title: "나".repeat(300), src: ["led:3"], points: Array(10).fill("p") }] }, T);
  ok(long.summary.length <= 300 && long.groups[0].title.length <= 80 && long.groups[0].points.length === 4, "길이 제한");
});

t("6 바뀜 — 처리됨 · 새로", () => {
  eq(B.diff(["led:3", "rep:w1"], B.targets([{ n: 3, text: "a" }, { n: 7, text: "b" }], [])), { gone: ["rep:w1"], added: ["led:7"] });
  eq(B.diff([], []), { gone: [], added: [] });
});

t("7 되풀이 막기 — 같은 자료 2시간 3번", () => {
  const now = 10 * 3600e3;
  eq(B.canSend([], "s", now).ok, true);
  const s3 = [{ sig: "s", at: now - 100 }, { sig: "s", at: now - 200 }, { sig: "s", at: now - 300 }];
  const c = B.canSend(s3, "s", now); eq(c.ok, false); ok(/2시간에 3번/.test(c.why) && c.until === now - 300 + 2 * 3600e3, c.why);
  eq(B.canSend(s3, "다른 자료", now).ok, true);
  eq(B.canSend(s3, "s", now + 2 * 3600e3).ok, true);
});

console.log(`\n${pass}/${pass + fail} 통과`);
process.exit(fail ? 1 : 0);
