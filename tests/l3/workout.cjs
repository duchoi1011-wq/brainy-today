#!/usr/bin/env node
/* L3 관제 · 관계 성장 「운동 실제 수행」 셈 시험 — src/l3-workout.js(WODESK). 자료는 모두 꾸민 값(실제 기록 없음).
   돌리기: node tests/l3/workout.cjs */
const path = require("path"), fs = require("fs");
const ROOT = path.join(__dirname, "..", "..");
global.WOLOG = new Function(fs.readFileSync(path.join(ROOT, "src", "workout-log.js"), "utf8") + "\nreturn WOLOG;")();
global.RTN = require(path.join(ROOT, "src", "home-routine.js"));
global.WOPLAN = require(path.join(ROOT, "src", "workout-plan.js"));
const DESK = require(path.join(ROOT, "src", "l3-desk.js"));
const W = require(path.join(ROOT, "src", "l3-workout.js"));
let pass = 0, fail = 0;
function t(name, fn) { try { fn(); pass++; console.log("✓ " + name); } catch (e) { fail++; console.log("✗ " + name + "\n   " + e.message); } }
const ok = (c, m) => { if (!c) throw new Error(m); };

const NOW = new Date(2026, 11, 24, 21, 0);   // 12/24(목) 저녁
const D = W.lastDays(NOW);                     // [12-24, 12-23, … 12-18]
const log = (...xs) => ({ sets: WOLOG.text(xs), log: xs });
const ent = (ex, kg, rep, at = "07:00") => ({ ex, kg, rep, at });
function docs(over = {}) {
  const o = {};
  D.forEach(d => { o["checks/" + d] = { ok: true, doc: null }; });
  o["ps.plan/" + D[0]] = { ok: true, doc: null };
  o["marks/routines"] = { ok: true, doc: { list: [], recSeeded: true } };
  return Object.assign(o, over);
}
const day = (i, doc) => ({ ["checks/" + D[i]]: { ok: true, doc } });
const MAIN = { projects: [{ name: "가상 몸 허브", metrics: [{ label: "가상 턱걸이 최대 (1세트)", now: 7, goal: 15, unit: "회", asOf: "2026-12-20" }, { label: "가상 체중", now: 70, unit: "kg", asOf: "2026-12-20" }] }] };

t("1 날짜 — 오늘부터 거꾸로 7일 · 읽을 문서 9개만(checks 7 · ps.plan 오늘 · marks/routines)", () => {
  ok(D.length === 7 && D[0] === "2026-12-24" && D[6] === "2026-12-18", D.join(","));
  ok(W.lastDays(new Date(2027, 0, 2))[3] === "2026-12-30", "해 넘김");
  const p = W.paths(NOW);
  ok(p.length === 9 && p[0] === "checks/2026-12-24" && p.includes("ps.plan/2026-12-24") && p.includes("marks/routines"), p.join(","));
});
t("2 미연결 · 기록 없음 구분 — 하나도 못 읽으면 off, 읽었는데 비면 ok + 0", () => {
  const off = {}; W.paths(NOW).forEach(p => { off[p] = { ok: false }; });
  ok(W.model({ now: NOW, docs: off }).state === "off", "off");
  ok(W.model(null) === null && W.model({ now: NOW }) === null, "재료 없음 null");
  const m = W.model({ now: NOW, docs: docs(), main: {}, has: DESK.metricHas });
  ok(m.state === "ok" && m.week.worked === 0 && m.week.read === 7 && m.today.ex.length === 0 && m.pull.sets === 0, "빈 기록");
  ok(m.pull.metrics.length === 0 && m.pull.routines.length === 0, "목표 근거 없음");
});
t("3 오늘 실행 — 종목 · 세트 · 횟수 · 무게(sets 글 · log 둘 다), 읽지 못한 줄은 따로", () => {
  const doc = { notes: { workout: { sets: "풀업 8 6 5\n벤치프레스 40kg 10·8\n이상한 줄 abc", log: [] } }, items: { workout: true } };
  const m = W.model({ now: NOW, docs: docs(day(0, doc)) });
  const ex = m.today.ex;
  ok(ex.length === 2 && ex[0].ex === "풀업" && ex[0].sets === 3 && ex[0].reps === 19 && ex[0].list.join() === "8,6,5", JSON.stringify(ex[0]));
  ok(ex[1].ex === "벤치프레스" && ex[1].kgs.join() === "40" && ex[1].reps === 18, JSON.stringify(ex[1]));
  ok(m.today.raw === 1 && m.today.sets === 5, "raw " + m.today.raw);
  const m2 = W.model({ now: NOW, docs: docs(day(0, { notes: { workout: log(ent("풀업", 0, 5), ent("풀업", 0, 4)) } })) });
  ok(m2.today.ex[0].sets === 2 && m2.today.ex[0].reps === 9, "log 모양 그대로 읽음");
});
t("4 계획/실행 — 홈 계획 · 운동 자세 오늘이 같은 운동이면 한 줄, 실행은 한 번만 · 계획 밖 실행 따로", () => {
  const c = { notes: { workout: log(ent("풀업", 0, 6), ent("풀업", 0, 5), ent("스쿼트", 60, 10)) }, woPlan: { items: [{ ex: "풀업", sets: 3 }, { ex: "런지", sets: 2 }], name: "가상 상체", startedAt: "2026-12-24T07:00:00Z" } };
  const pl = { date: D[0], items: [{ id: "a", ex: "맨몸 풀업", form: "가상 자세", sets: 3, reps: 8, done: [{ n: 6 }] }] };
  const m = W.model({ now: NOW, docs: docs(Object.assign(day(0, c), { ["ps.plan/" + D[0]]: { ok: true, doc: pl } })) });
  const r = m.plan.rows;
  ok(r.length === 2, "두 줄 " + r.map(x => x.ex));
  ok(r[0].ex === "풀업" && r[0].aims.length === 2 && r[0].doneSets === 2 && r[0].doneReps === 11, JSON.stringify(r[0]));
  ok(r[0].aims[1].aim === "3세트 × 8회 · 가상 자세" && r[0].aims[0].src === "홈 운동 계획", JSON.stringify(r[0].aims));
  ok(r[1].ex === "런지" && r[1].doneSets === 0, "계획만");
  ok(m.plan.extra.length === 1 && m.plan.extra[0].ex === "스쿼트", "계획 밖");
  ok(m.plan.name === "가상 상체" && m.plan.started, "계획 이름 · 시작");
  const tot = r.reduce((a, x) => a + x.doneSets, 0) + m.plan.extra.reduce((a, x) => a + x.sets, 0);
  ok(tot === m.today.sets, "계획 줄 + 계획 밖 = 오늘 세트(중복 없음) " + tot);
});
t("5 루틴 카운트 — 오늘 할 카운팅 루틴만 · 세트 기록과 더하지 않음 · 쉬는 루틴 · 기록 루틴 뺌", () => {
  const rt = { recSeeded: true, list: [
    { id: "r1", title: "가상 턱걸이 루틴", goal: 20, unit: "회", poseEx: "풀업" },
    { id: "r2", title: "가상 스트레칭", goal: 0 },
    { id: "r3", title: "가상 쉬는 루틴", goal: 10, paused: "2026-12-01" },
    { id: "r4", title: "가상 운동 체크", rec: "workout" },
    { id: "r5", title: "가상 푸시업", goal: 30, unit: "회" }] };
  const c = { notes: { workout: log(ent("풀업", 0, 8)) }, routineCount: { r1: 8, r5: 30 } };
  const m = W.model({ now: NOW, docs: docs(Object.assign(day(0, c), { "marks/routines": { ok: true, doc: rt } })) });
  ok(m.routines.map(r => r.title).join() === "가상 턱걸이 루틴,가상 푸시업", m.routines.map(r => r.title).join());
  ok(m.routines[0].count === 8 && !m.routines[0].done && m.routines[1].done, "수 · 목표");
  ok(m.today.reps === 8 && m.pull.reps === 8, "루틴 카운트 8 을 실행에 더하지 않음");
  ok(m.pull.routines.length === 1 && m.pull.routines[0].goal === 20, "턱걸이 루틴 목표");
  const m2 = W.model({ now: NOW, docs: docs({ "marks/routines": { ok: false } }) });
  ok(m2.routines === null && !m2.routinesOk && m2.state === "ok", "루틴 못 읽어도 나머지는 보임");
});
t("6 최근 7일 — 운동한 날 · 체크만인 날 · 못 읽은 날을 섞지 않음", () => {
  const o = docs(Object.assign(day(0, { notes: { workout: log(ent("풀업", 0, 5)) } }), day(2, { notes: { workout: { sets: "스쿼트 60kg 10" } } }),
    day(3, { items: { workout: true } }), { ["checks/" + D[5]]: { ok: false } }));
  const m = W.model({ now: NOW, docs: o });
  ok(m.week.worked === 2 && m.week.checkOnly === 1 && m.week.read === 6 && m.week.missing === 1, JSON.stringify([m.week.worked, m.week.checkOnly, m.week.read, m.week.missing]));
  ok(m.week.days[5].ok === false && m.week.days[3].checkOnly && !m.week.days[3].worked, "날마다 상태");
  const off0 = W.model({ now: NOW, docs: docs({ ["checks/" + D[0]]: { ok: false } }) });
  ok(off0.state === "ok" && !off0.today.ok && off0.plan === null, "오늘만 못 읽음 — 오늘은 미확인, 계획 셈 안 함");
});
t("7 턱걸이 실적 — 이름 맞추기(풀업 · 친업 · 뉴트럴 그립 풀업 · 턱걸이, 풀다운은 아님) · 7일 합 · 1세트 최대 · 종류별", () => {
  ["풀업", "뉴트럴 그립 풀업", "친업", "턱걸이", "Pull-up", "chin up"].forEach(x => ok(W.isPull(x), x));
  ["랫 풀다운", "푸시업", "풀오버"].forEach(x => ok(!W.isPull(x), x));
  const o = docs(Object.assign(day(0, { notes: { workout: log(ent("풀업", 0, 6), ent("풀업", 0, 5)) } }),
    day(1, { notes: { workout: log(ent("뉴트럴 그립 풀업", 0, 9), ent("랫 풀다운", 40, 12)) } }),
    day(4, { notes: { workout: log(ent("풀업", 5, 4)) } })));
  const m = W.model({ now: NOW, docs: o });
  const P = m.pull;
  ok(P.sets === 4 && P.reps === 24 && P.days.length === 3, JSON.stringify([P.sets, P.reps, P.days.length]));
  ok(P.best.rep === 9 && P.best.date === D[1] && P.best.ex === "뉴트럴 그립 풀업", JSON.stringify(P.best));
  ok(P.kinds.map(k => k.ex + k.sets).join() === "풀업3,뉴트럴 그립 풀업1", P.kinds.map(k => k.ex + k.sets).join());
});
t("8 턱걸이 목표 근거 — 지표 판정은 DESK.metricHas 그대로(날짜 · 숫자 꼴), 추정값은 미확인", () => {
  const m = W.model({ now: NOW, docs: docs(), main: MAIN, has: DESK.metricHas });
  ok(m.pull.metrics.length === 1 && m.pull.metrics[0].has && m.pull.metrics[0].goal === 15, JSON.stringify(m.pull.metrics));
  const bad = { projects: [{ name: "가상", metrics: [{ label: "가상 턱걸이", now: "7회(추정)", goal: 15, asOf: "2026-12-20" }, { label: "가상 풀업", now: 5, asOf: "" }] }] };
  const m2 = W.model({ now: NOW, docs: docs(), main: bad, has: DESK.metricHas });
  ok(m2.pull.metrics.length === 2 && m2.pull.metrics.every(x => !x.has), "둘 다 미확인");
});
t("9 정적 — 이 셈은 아무것도 쓰지 않음(쓰기 함수 · set( 없음) · 실명 · 개인 수치 없음", () => {
  const s = fs.readFileSync(path.join(ROOT, "src", "l3-workout.js"), "utf8");
  ok(!/\.set\(|upsert|\.update\(|insert\(|\.delete\(/.test(s), "쓰기 흔적");
  const chat = fs.readFileSync(path.join(ROOT, "src", "brainy-chat.js"), "utf8"), mm = /"([^"\s]+) 님, 무엇을 도와드릴까요/.exec(chat);
  ok(mm && !s.includes(mm[1]), "실명");
  ok(!/\d+\s*(kg|회)\s*(목표|최대)/.test(s.replace(/\/\*[\s\S]*?\*\//g, "")), "코드에 개인 수치");
});
console.log(`\n${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
