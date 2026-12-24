#!/usr/bin/env node
/* L3 관제 · 관계 성장 「실전 만남」 셈 · 변환 시험 — src/l3-meet.js(MEETDESK) + 관제 근거 줄(l3-desk.js). 자료는 모두 꾸민 값(실제 기록 없음).
   돌리기: node tests/l3/meet.cjs */
const path = require("path");
const ROOT = path.join(__dirname, "..", "..");
const M = require(path.join(ROOT, "src", "l3-meet.js"));
const DESK = require(path.join(ROOT, "src", "l3-desk.js"));
let pass = 0, fail = 0;
function t(name, fn) { try { fn(); pass++; console.log("✓ " + name); } catch (e) { fail++; console.log("✗ " + name + "\n   " + e.message); } }
const ok = (c, m) => { if (!c) throw new Error(m); };
const AT = "2026-12-24T12:00:00.000Z";
const THU = "2026-12-24", MON = "2026-12-21", SUN = "2026-12-27", LMON = "2026-12-14";

t("1 주 셈 — 월요일 시작 · 일요일 끝 · 해 넘김 · 남은 날", () => {
  ok(M.weekStart(THU) === MON && M.weekStart(MON) === MON && M.weekStart(SUN) === MON, "12/24 주 " + M.weekStart(THU));
  ok(M.weekStart("2026-12-28") === "2026-12-28" && M.weekStart("2027-01-01") === "2026-12-28", "해 넘김");
  const v = M.view(null, THU); ok(v.week.start === MON && v.week.end === SUN && v.week.daysLeft === 4, JSON.stringify(v.week));
  ok(M.view(null, SUN).week.daysLeft === 1, "일요일은 1일 남음");
});
t("2 처음 — 문서 없음은 시작 전(쓰지 않음) · 목표 0 · 근거 줄은 「아직 안 정함」 미확인", () => {
  const v = M.view(null, THU);
  ok(v.ok && !v.started && v.goal === 0 && v.count === 0, JSON.stringify(v));
  const gi = M.goalItem("ok", v); ok(gi && !gi.yes && /아직 정하지 않았어요/.test(gi.why), JSON.stringify(gi));
  ok(M.DEFAULT_GOAL === 1, "처음 제안은 주 1회");
});
t("3 목표 정하기 · 바꾸기 — 이번 주부터, 지난 주 목표는 그대로 · 1~7 밖은 거절", () => {
  let d = M.setGoal(null, 1, LMON, AT).doc;          // 지난주 월요일에 주 1회로 시작
  d = M.setGoal(d, 2, THU, AT).doc;                   // 이번 주에 2회로
  const N = M.norm(d);
  ok(M.goalFor(N, LMON) === 1 && M.goalFor(N, MON) === 2 && M.goalFor(N, "2026-12-07") === 0, JSON.stringify(d.goals));
  d = M.setGoal(d, 3, MON, AT).doc;                   // 같은 주에 다시 바꾸면 덮음(줄 안 늘림)
  ok(d.goals.length === 2 && M.goalFor(M.norm(d), MON) === 3, JSON.stringify(d.goals));
  [0, 8, 1.5, "2", null].forEach(n => ok(M.setGoal(d, n, THU, AT).err, "거절 안 함 " + n));
});
t("4 걸음 — 넣기 · 했어요 · 고치기 · 걸음 체크는 만남 횟수가 아님", () => {
  let d = M.setGoal(null, 1, THU, AT).doc;
  d = M.addStep(d, { kind: "find", text: "가상 토요일 모임 찾기" }, THU, AT, "s1").doc;
  d = M.addStep(d, { kind: "meet", text: "" }, THU, AT, "s2").doc;
  ok(M.addStep(d, { kind: "other", text: "  " }, THU, AT).err, "직접 쓰기는 글이 있어야");
  ok(M.addStep(d, { kind: "nope", text: "x" }, THU, AT).err, "모르는 종류");
  d = M.setStep(d, "s2", { done: true }, AT).doc;
  let v = M.view(d, THU);
  ok(v.steps.length === 2 && v.steps[1].id === "s2" && v.steps[1].done && v.next.id === "s1", "차례 · 다음 " + JSON.stringify(v.steps));
  ok(v.count === 0 && v.remain === 1 && !v.achieved, "만나서 대화 걸음을 했어도 횟수 0");
  d = M.setStep(d, "s1", { text: "가상 고친 걸음" }, AT).doc;
  ok(M.view(d, THU).next.text === "가상 고친 걸음", "고치기");
  ok(M.setStep(d, "없음", { done: true }, AT).err, "없는 걸음");
});
t("5 실제 만남 — 기록만 센다 · 미래 날짜 거절 · 지난 날짜 받음 · 주 밖은 이번 주에 안 셈", () => {
  let d = M.setGoal(null, 2, LMON, AT).doc;
  ok(M.addMeet(d, { date: "2026-12-25" }, THU, AT).err, "내일 날짜를 받음");
  ok(M.addMeet(d, { date: "2026-02-30" }, THU, AT).err, "없는 날");
  d = M.addMeet(d, { date: THU, kind: "group", note: "가상 모임에서 처음 본 분과 대화" }, THU, AT, "a").doc;
  d = M.addMeet(d, { date: MON }, THU, AT, "b").doc;
  d = M.addMeet(d, { date: "2026-12-19", kind: "date" }, THU, AT, "c").doc;   // 지난주 토요일
  const v = M.view(d, THU);
  ok(v.count === 2 && v.goal === 2 && v.achieved && v.remain === 0 && v.meets[0].id === "a", JSON.stringify(v.meets.map(x => x.id)));
  ok(v.total === 3 && v.last && v.last.count === 1 && v.last.goal === 2 && !v.last.achieved, "지난주 " + JSON.stringify(v.last));
  ok(M.goalItem("ok", v).yes && /2 \/ 2회 — 달성/.test(M.goalItem("ok", v).t), M.goalItem("ok", v).t);
});
t("6 고치기 · 실수 취소(지우기) · 되돌리기 — 지운 자리 그대로, 두 번 되돌려도 하나", () => {
  let d = M.setGoal(null, 1, THU, AT).doc;
  d = M.addMeet(d, { date: THU }, THU, AT, "a").doc; d = M.addMeet(d, { date: MON }, THU, AT, "b").doc;
  d = M.editMeet(d, "a", { date: "2026-12-23", kind: "intro", note: "가상 고침" }, THU, AT).doc;
  ok(d.meets[0].date === "2026-12-23" && d.meets[0].kind === "intro" && d.meets[0].editedAt === AT, "고치기");
  ok(M.editMeet(d, "a", { date: "2026-12-30" }, THU, AT).err, "고칠 때도 미래 거절");
  const r = M.del(d, "meets", "a"); ok(r.doc.meets.length === 1 && r.removed.index === 0, "지우기");
  ok(M.view(r.doc, THU).count === 1, "지우면 횟수에서 빠짐");
  let back = M.restore(r.doc, r.removed).doc; back = M.restore(back, r.removed).doc;
  ok(back.meets.length === 2 && back.meets[0].id === "a", "되돌리기 " + JSON.stringify(back.meets.map(x => x.id)));
  ok(M.del(back, "meets", "zz").err && M.restore(back, null).err, "없는 것");
  const s = M.del(M.addStep(back, { kind: "book", text: "가상" }, THU, AT, "s").doc, "steps", "s");
  ok(!s.doc.steps.length && M.restore(s.doc, s.removed).doc.steps.length === 1, "걸음 지우기 · 되돌리기");
});
t("7 주 바뀜 — 이번 주 0부터 · 지난주 한 줄 · 못 한 걸음은 누를 때만 옮김", () => {
  let d = M.setGoal(null, 1, LMON, AT).doc;
  d = M.addStep(d, { kind: "find", text: "가상 지난주 걸음" }, "2026-12-16", AT, "o1").doc;
  d = M.addStep(d, { kind: "book", text: "가상 한 걸음" }, "2026-12-16", AT, "o2").doc;
  d = M.setStep(d, "o2", { done: true }, AT).doc;
  d = M.addMeet(d, { date: "2026-12-17" }, "2026-12-17", AT, "x").doc;
  let v = M.view(d, THU);
  ok(v.count === 0 && v.remain === 1 && v.goal === 1 && !v.steps.length && !v.next, "이번 주는 0 · 걸음 없음");
  ok(v.last.count === 1 && v.last.achieved && v.last.undone.length === 1 && v.last.undone[0].id === "o1", "지난주 " + JSON.stringify(v.last));
  const c = M.carry(d, LMON, THU); ok(c.n === 1, "옮김 수");
  v = M.view(c.doc, THU); ok(v.steps.length === 1 && v.steps[0].carried === LMON && !v.last.undone.length, "옮긴 뒤");
  ok(M.carry(c.doc, LMON, THU).err, "두 번 옮기기");
});
t("8 문서 지키기 — 모르는 판 · 이상한 모양은 덮지 않음 · 모르는 칸 · 줄은 그대로", () => {
  [{ v: 2, goals: [] }, [1, 2], "글", 5].forEach(raw => {
    ok(!M.norm(raw).ok && M.setGoal(raw, 1, THU, AT).err && M.addMeet(raw, { date: THU }, THU, AT).err, "덮음 " + JSON.stringify(raw));
    ok(M.goalItem("ok", M.view(raw, THU)).why.includes("모양"), "근거 줄");
  });
  const raw = { v: 1, extra: { keep: 1 }, goals: [{ n: 1, from: MON }], meets: [{ id: "odd", date: "날짜 아님" }, { id: "a", date: THU }], steps: [{ id: "z", week: MON, kind: "새종류", text: "가상" }] };
  const d = M.addMeet(raw, { date: MON }, THU, AT, "b").doc;
  ok(d.extra.keep === 1 && d.meets.some(x => x.id === "odd") && d.steps.some(x => x.id === "z"), "모르는 것 지움");
  ok(M.view(d, THU).count === 2 && M.view(d, THU).steps.length === 0, "판정엔 맞는 것만");
  ok(raw.meets.length === 2, "받은 문서를 바꾸지 않음(새 문서로)");
});
t("9 연락처 꼴 지우기 · 길이 자르기", () => {
  const d = M.addMeet(null, { date: THU, note: "가상 031-000-0000 a@b.co https://x.y @someone 메모" }, THU, AT, "a").doc;
  const n = d.meets[0].note;
  ok(!/031-000|a@b|https|@some/.test(n) && /전화 지움/.test(n) && /메일 지움/.test(n) && /주소 지움/.test(n) && /계정 지움/.test(n), n);
  ok(M.addMeet(null, { date: THU, note: "가".repeat(300) }, THU, AT).doc.meets[0].note.length === 120, "120자");
  ok(M.addStep(null, { kind: "other", text: "나".repeat(200) }, THU, AT).doc.steps[0].text.length === 80, "80자");
});
t("10 관제 근거 줄 — 읽기 전 · 못 읽음 · 로그인 없음 · 시작 전 · 기록 있음이 서로 다르게, 숫자는 직접 기록일 때만", () => {
  ok(M.goalItem("", null) === null && M.goalItem("loading", null) === null, "읽기 전은 기본 문구");
  ok(/0과 달라요/.test(M.goalItem("off", null).why) && /로그인/.test(M.goalItem("nologin", null).why), "못 읽음 · 로그인");
  const MAIN = { l3: { period: "가상", list: [{ key: "여자친구 사귀기", goal: "가상 목표" }], hubs: { "가상 허브": { l3: "여자친구 사귀기", st: "진행", mis: "" } } }, tasks: [], projects: [] };
  const base = DESK.model(MAIN, "여자친구 사귀기");
  ok(base.no.some(x => x.goal && x.t === "이번 주 실제 만남 횟수" && /읽는 중/.test(x.why)), "기본 문구 " + JSON.stringify(base.no));
  ok(!base.no.some(x => /읽는 곳이 아직 없어요/.test(x.why || "")), "옛 문구(읽는 곳이 없음)가 남음");
  const v = M.view(M.addMeet(M.setGoal(null, 1, THU, AT).doc, { date: THU }, THU, AT).doc, THU);
  const m = DESK.model(MAIN, "여자친구 사귀기", { goal: M.goalItem("ok", v) });
  ok(m.yes[0].goal && /이번 주 실제 만남 1 \/ 1회 — 달성/.test(m.yes[0].t) && /계획 · 걸음 · 큰바위 연습은 안 셈/.test(m.yes[0].src) && !m.no.some(x => x.goal), "기록 있음 " + JSON.stringify(m.yes[0]));
  const off = DESK.model(MAIN, "여자친구 사귀기", { goal: M.goalItem("off", null) });
  ok(!off.yes.some(x => x.goal) && off.no.some(x => x.goal && /0과 달라요/.test(x.why)), "못 읽음은 미확인");
  const o = DESK.overview(MAIN, k => k === "여자친구 사귀기" ? { goal: M.goalItem("ok", v) } : null);
  ok(o[0].unconfirmed === DESK.model(MAIN, "여자친구 사귀기", { goal: M.goalItem("ok", v) }).no.length, "한눈에 미확인 수가 자리와 같음");
  ok(DESK.page("biz").meet !== true && DESK.page("learn").meet !== true && DESK.page("rel").meet === true, "관계 자리에만");
});
t("11 문서 판 · 목록 모양 — 목록이 배열이 아니거나 판이 없거나 다르면 덮지 않음 · null 목록은 빈 것 · 모르는 칸은 그대로", () => {
  const bad = [{ v: 1, meets: { a: "old" } }, { v: 1, goals: "주 1회" }, { v: 1, steps: 3 }, { v: 1, meets: "x" }, { meets: [] }, { v: "1", goals: [] }, { v: 1.5 }, { v: 1, goals: {} }];
  bad.forEach(raw => {
    const snap = JSON.stringify(raw);
    ok(!M.norm(raw).ok && !M.shapeOk(raw), "모양 통과 " + snap);
    [M.setGoal(raw, 1, THU, AT), M.addMeet(raw, { date: THU }, THU, AT), M.addStep(raw, { kind: "find", text: "가상" }, THU, AT), M.editMeet(raw, "a", { date: THU }, THU, AT),
      M.del(raw, "meets", "a"), M.restore(raw, { key: "meets", item: { id: "z", date: THU }, index: 0 }), M.carry(raw, LMON, THU), M.setStep(raw, "a", { done: true }, AT)]
      .forEach((r, i) => ok(r.err && !r.doc, "쓰기 통과 " + i + " " + snap));
    ok(JSON.stringify(raw) === snap, "받은 문서가 바뀜");
    ok(/모양/.test(M.goalItem("ok", M.view(raw, THU)).why), "근거 줄");
  });
  const nul = { v: 1, goals: null, steps: null, meets: null, keep: { x: [1] } };
  ok(M.norm(nul).ok, "null 목록은 빈 것");
  const d = M.addMeet(nul, { date: THU }, THU, AT, "a").doc;
  ok(d.meets.length === 1 && Array.isArray(d.goals) && d.keep.x[0] === 1, JSON.stringify(d));
  // 꼴 모를 줄 — 같은 id 라도 고치기 · 지우기 · 목표 바꾸기 · 옮기기가 건드리지 않음
  const raw = { v: 1, future: "새 판 칸", goals: [{ n: "여럿", from: "2026-12-28", why: "모름" }, { n: 1, from: LMON }],
    steps: [{ id: "x", week: LMON, kind: "새종류", text: "가상", done: false }, { id: 7, week: LMON, kind: "find", text: "숫자 id" }],
    meets: [{ id: "a", date: "날짜 아님", extra: 1 }, { id: "a2", date: THU, mood: "좋음" }, 5, null] };
  ok(M.editMeet(raw, "a", { date: THU }, THU, AT).err && M.del(raw, "meets", "a").err && M.setStep(raw, "x", { done: true }, AT).err && M.carry(raw, LMON, THU).err, "꼴 모를 줄을 고침");
  const g = M.setGoal(raw, 2, THU, AT).doc;
  ok(g.goals.some(x => x.n === "여럿") && g.future === "새 판 칸" && g.meets.length === 4 && g.meets[2] === 5 && g.meets[3] === null, "꼴 모를 줄 · 칸 지움 " + JSON.stringify(g));
  const e = M.editMeet(raw, "a2", { date: MON }, THU, AT).doc;
  ok(e.meets[1].mood === "좋음" && e.meets[1].date === MON && e.meets[0].extra === 1, "고친 줄의 모르는 칸 · 다른 줄 그대로");
  ok(M.del(raw, "goals", "a2").err, "목표 줄은 지우기 대상 아님");
});
t("12 이번 주 밖 기록 — 지난 날짜 · 날짜 고침은 older 로, 이번 주는 안 셈 · 고치기 · 지우기 · 되돌리기 · inWeek", () => {
  let d = M.setGoal(null, 1, LMON, AT).doc;
  d = M.addMeet(d, { date: "2026-12-18" }, THU, AT, "p").doc;          // 지난주에 늦게 적음
  d = M.addMeet(d, { date: "2026-11-02", kind: "intro" }, THU, AT, "q").doc;   // 한참 전
  d = M.addMeet(d, { date: THU }, THU, AT, "c").doc;
  let v = M.view(d, THU);
  ok(v.count === 1 && v.meets.map(x => x.id).join() === "c" && v.older.map(x => x.id).join() === "p,q" && v.total === 3, "older " + JSON.stringify(v.older.map(x => x.id)));
  d = M.editMeet(d, "c", { date: "2026-12-20" }, THU, AT).doc;          // 이번 주 → 지난 일요일로 고침
  v = M.view(d, THU);
  ok(v.count === 0 && v.older.map(x => x.id).join() === "c,p,q", "고쳐서 밖으로 " + JSON.stringify(v.older.map(x => x.id)));
  ok(M.editMeet(d, "q", { date: MON, kind: "group" }, THU, AT).doc, "older 고치기");
  v = M.view(M.editMeet(d, "q", { date: MON }, THU, AT).doc, THU);
  ok(v.count === 1 && v.meets[0].id === "q" && v.older.length === 2, "older → 이번 주로 고치면 셈");
  const r = M.del(d, "meets", "p"); ok(r.removed.item.id === "p" && M.view(r.doc, THU).older.length === 2 && M.view(r.doc, THU).count === 0, "older 지우기 · 이번 주 그대로");
  const back = M.restore(r.doc, r.removed).doc; ok(M.view(back, THU).older.map(x => x.id).join() === "c,p,q", "older 되돌리기");
  ok(M.inWeek(MON, THU) && M.inWeek(SUN, THU) && !M.inWeek("2026-12-20", THU) && !M.inWeek("2026-12-28", THU) && !M.inWeek("아님", THU), "inWeek");
  ok(M.inWeek("2026-12-28", "2026-12-28") && !M.inWeek(SUN, "2026-12-28"), "월요일 넘김 — 지난 일요일은 이번 주 밖");
});
t("13 날짜 전환 — 같은 문서도 오늘이 월요일로 넘어가면 이번 주 0부터 · 지난주 줄로", () => {
  let d = M.setGoal(null, 1, LMON, AT).doc;
  d = M.addMeet(d, { date: THU }, THU, AT, "a").doc;
  const sun = M.view(d, SUN), mon = M.view(d, "2026-12-28");
  ok(sun.count === 1 && sun.achieved && sun.week.daysLeft === 1, "일요일 " + JSON.stringify(sun.week));
  ok(mon.count === 0 && mon.remain === 1 && mon.week.start === "2026-12-28" && mon.week.daysLeft === 7 && mon.last.count === 1 && mon.last.achieved && mon.older.length === 1, "월요일 " + JSON.stringify(mon.last));
});
console.log(`\n${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
