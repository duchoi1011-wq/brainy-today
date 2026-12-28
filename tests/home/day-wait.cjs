#!/usr/bin/env node
/* 오늘 추천(src/home-day.js dayRecs)에서 업무판 flow.kind=wait 인 일을 「추천에서 뺀 일」로 미루는 시험 — 가상 자료만, 브라우저 · 바깥 연결 없음.
   tests/day 는 이 사본에 없어 dayWaitOf · dayRecs 를 글에서 떼어 가짜 앱 도구와 함께 돈다.
   1 미룸 — 같은 태스크 · 같은 프로젝트로 분명한 조건 대기만, 사유(앞 일 기다림 · 이유 · 먼저 할 일)와 함께 「추천에서 뺀 일」로 · 개수(back)도 올라감
   2 옛 동작 — flow 없음 · 대기 아님(사람 몫 · 내부 진행) · 판 없음 · 못 읽은 판 · 오래된 판 · 대기여도 오류 · 처리 중 · 확정됨은 추천에 그대로
   3 분명하지 않으면 안 미룸 — 다른 프로젝트 같은 이름 · 같은 태스크로 읽히는 항목 중 하나라도 대기가 아님 · 강의 · 프로젝트 점검 항목은 태스크가 아님
   4 홈 프로젝트 이름으로도 같음 · 둘 다 프로젝트 없음도 같음 · 보류 일은 두 사유가 같이 · 판은 읽기만(얼려 둔 판에서도 돎)
   5 지금 한 걸음(home-map.js nxHome) — 같은 dayWaitOf 로 대기만 건너뛰고 바로 다음 가능한 일을 권함 · 오늘 추천과 같은 일을 뺌 · dayWaitOf 없는 환경은 옛 동작 · 우선순위 · 직접 지정 순서 · 오늘 체크 그대로
   돌리기: node tests/home/day-wait.cjs */
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const MAP_JS = fs.readFileSync(path.join(__dirname, "..", "..", "src", "home-map.js"), "utf8"), NX = require(path.join(__dirname, "..", "..", "src", "next-one.js"));
const DAY_JS = fs.readFileSync(path.join(__dirname, "..", "..", "src", "home-day.js"), "utf8");
let pass = 0, fail = 0;
function t(name, fn) { try { fn(); pass++; console.log("✓ " + name); } catch (e) { fail++; console.log("✗ " + name + "\n   " + e.message); } }
const ok = (c, m) => { if (!c) throw new Error(m); };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + " — " + JSON.stringify(a) + " ≠ " + JSON.stringify(b));

function fnSrc(src, name) {
  const i = src.indexOf("function " + name + "("); if (i < 0) throw new Error(name + " 없음");
  let d = 0, q = "";
  for (let k = src.indexOf("{", i); k < src.length; k++) {
    const c = src[k];
    if (q) { if (c === "\\") k++; else if (c === q) q = ""; continue; }
    if (c === '"' || c === "'") { q = c; continue; }
    if (c === "{") d++; else if (c === "}" && --d === 0) return src.slice(i, k + 1);
  }
  throw new Error(name + " 끝을 못 찾음");
}
const NOW = Date.UTC(2026, 11, 25, 3, 0, 0), H = 3600 * 1000;
const tk = (title, x) => Object.assign({ key: title, title, raw: "원본 가", proj: "홈 가", solo: false }, x || {});
const it = (id, title, state, flow, x) => Object.assign({ id, title: "T-" + title, project: "원본 가", kind: "task", state, updatedAt: NOW - H, flow }, x || {});
const W = (x) => Object.assign({ kind: "wait", why: "앞 일 확정을 기다려요", next: "앞 일 확정 뒤 시작", needs: ["앞 태스크", "다른 태스크", "셋째"] }, x || {});
const BOARD = (items, x) => Object.assign({ ok: true, updatedAt: NOW - H, items }, x || {});

/* dayRecs 를 가짜 도구로 돈다 — 열린 태스크 목록 · 판(S.ops) · 홈 프로젝트 이름만 바꾼다 */
function run(tasks, ops, o) {
  o = o || {};
  const byKey = {}; tasks.forEach((x) => { byKey[x.key] = x; });
  const ctx = {
    S: { main: {}, ops }, TODAY: "2026-12-25", DAYP: { norm: (s) => String(s).replace(/\s+/g, "") },
    tkey: (s) => String(s || "").replace(/^T-/, "").replace(/\s+/g, " ").trim(), noT: (s) => String(s || "").replace(/^T-/, ""),
    dayHeldMap: () => ({}), dayItems: () => o.today || [], planDoneMap: () => ({}), nxHome: () => null, liveOf: () => null, dayMoRows: () => ({ mo: null, up: false, rows: [] }),
    daySettle: () => ({ byTask: {}, free: [] }), taskByName: (n) => byKey[String(n || "").replace(/^T-/, "")] || null, dayMoEx: () => ({}), dayOpenTasks: () => tasks,
    nxSkip: (x) => !!x.hold, prioOf: () => "B", stLive: (x) => (x.hold ? "hold" : "todo"), adBlock: () => "", nextOf: () => null, daysBetween: () => 99, md: (s) => s, tSort: () => 0,
    dayActOf: () => null, daySetBasis: () => "", daySetExtra: () => null, projOf: (raw) => (o.home && o.home[raw] ? { name: o.home[raw] } : null), Date: { now: () => NOW }
  };
  vm.createContext(ctx);
  vm.runInContext(["var DAY_WAIT_FRESH = 12 * 60 * 60 * 1000, DAY_WAIT_STATE = { review: 1, ready: 1, waiting: 1, blocked: 1 };", fnSrc(DAY_JS, "dayWaitOf"), fnSrc(DAY_JS, "dayRecs")].join("\n"), ctx);
  const R = vm.runInContext("dayRecs()", ctx);
  return { list: R.list.map((r) => r.t.key), back: R.back, skipped: R.skipped.map((s) => s.key + "|" + s.why), raw: R };
}
const deepFreeze = (o) => { Object.freeze(o); Object.keys(o).forEach((k) => { if (o[k] && typeof o[k] === "object") deepFreeze(o[k]); }); return o; };
const T = [tk("가 일"), tk("나 일"), tk("다 일")];

t("1 미룸 — 분명한 조건 대기만, 사유와 함께 「추천에서 뺀 일」", () => {
  const r = run(T, BOARD([it("a", "가 일", "waiting", W()), it("b", "나 일", "review", { kind: "human", why: "로그인" })]));
  eq(r.list, ["나 일", "다 일"], "대기만 추천에서 빠짐");
  eq([r.back, r.skipped], [1, ["가 일|앞 일 기다림 · 앞 일 확정을 기다려요 (먼저 앞 태스크 · 다른 태스크)"]], "개수 · 사유(이유 · 먼저 할 일 둘까지)");
  eq(run(T, BOARD([it("a", "가 일", "ready", W({ why: "", needs: [] }))])).skipped, ["가 일|앞 일 기다림 · 앞 일 확정 뒤 시작"], "이유가 없으면 재개 조건");
  eq(run(T, BOARD([it("a", "가 일", "blocked", W({ why: "", next: "", needs: ["앞 태스크"] }))])).skipped, ["가 일|앞 일 기다림 (먼저 앞 태스크)"], "이유 · 재개 조건이 없으면 먼저 할 일만");
  const cut = run(T, BOARD([it("a", "가 일", "review", W({ why: "가".repeat(100) }))])).skipped[0];
  ok(cut.indexOf("가".repeat(59) + "…") > 0 && cut.indexOf("가".repeat(60)) < 0, "사유는 60자에서 말줄임 — " + cut);
});

t("2 옛 동작 — flow 없음 · 대기 아님 · 판 없음 · 못 읽은 판 · 오래된 판 · 대기여도 상태가 먼저인 일", () => {
  const base = run(T, null);
  eq([base.list, base.back, base.skipped], [["가 일", "나 일", "다 일"], 0, []], "판 없음 = 모두 추천");
  const same = (ops, m) => { const r = run(T, ops); eq([r.list, r.back, r.skipped], [base.list, 0, []], m); };
  same(BOARD([it("a", "가 일", "waiting", undefined)]), "flow 없음");
  same(BOARD([it("a", "가 일", "waiting", null)]), "flow null");
  same(BOARD([it("a", "가 일", "waiting", { kind: "human", why: "x" })]), "사람 몫");
  same(BOARD([it("a", "가 일", "waiting", { kind: "ready", why: "x" })]), "내부 진행");
  same(BOARD([it("a", "가 일", "waiting", { kind: "security", why: "x" })]), "보안 결정은 이 추천에서 미루지 않음(결정 칸에서)");
  same(Object.assign(BOARD([it("a", "가 일", "waiting", W())]), { ok: false }), "못 읽은 판");
  same({ ok: true, updatedAt: NOW - H }, "items 없음");
  same(BOARD([it("a", "가 일", "waiting", W())], { updatedAt: NOW - 13 * H }), "오래된 판(12시간 넘게 그대로)");
  same(BOARD([it("a", "가 일", "waiting", W())], { updatedAt: 0 }), "시각 없는 판");
  eq(run(T, BOARD([it("a", "가 일", "waiting", W())], { updatedAt: NOW - 11 * H })).list, ["나 일", "다 일"], "12시간 안이면 최신");
  for (const st of ["error", "running", "accepted"]) same(BOARD([it("a", "가 일", st, W())]), "대기 flow 여도 상태 " + st + " 는 대기가 아님");
});

t("3 분명하지 않으면 안 미룸 — 다른 프로젝트 · 항목 중 하나라도 대기 아님 · 태스크가 아닌 항목", () => {
  const keep = (ops, m) => { const r = run(T, ops); eq([r.list.length, r.back], [3, 0], m); };
  keep(BOARD([it("a", "가 일", "waiting", W(), { project: "다른 프로젝트" })]), "프로젝트가 다름");
  keep(BOARD([it("a", "가 일", "waiting", W()), it("a2", "가 일", "waiting", W(), { project: "다른 프로젝트" })]), "같은 이름이 다른 프로젝트에도 있음 — 어느 쪽인지 모름");
  keep(BOARD([it("a", "가 일", "waiting", W()), it("a2", "가 일", "review", { kind: "human", why: "x" })]), "같은 태스크 항목 중 하나가 대기 아님");
  keep(BOARD([it("a", "가 일", "waiting", W(), { kind: "course" })]), "강의 항목은 태스크가 아님");
  keep(BOARD([it("a", "가 일", "waiting", W(), { kind: "project" })]), "프로젝트 점검 항목은 태스크가 아님");
  keep(BOARD([it("a", "가 일", "waiting", W(), { project: "" })]), "판은 프로젝트 없음 · 태스크는 프로젝트 있음");
  keep(BOARD([it("a", "가 일 비슷", "waiting", W())]), "비슷한 이름으로 잇지 않음");
  eq(run(T, BOARD([it("a", "가 일", "waiting", W()), it("a2", "가 일", "ready", W({ why: "또 대기" }), { updatedAt: NOW - 1000 })])).skipped[0], "가 일|앞 일 기다림 · 또 대기 (먼저 앞 태스크 · 다른 태스크)", "같은 태스크 항목이 모두 대기면 미루고 가장 최근 사유");
});

t("4 홈 프로젝트 이름으로도 같음 · 프로젝트 없음끼리 · 보류 일은 두 사유 · 오늘 목록은 그대로 · 판은 읽기만", () => {
  eq(run([tk("가 일", { raw: "다른 표기", proj: "홈 가" })], BOARD([it("a", "가 일", "waiting", W())]), { home: { "원본 가": "홈 가" } }).back, 1, "원래 이름은 달라도 홈 프로젝트 이름이 같음");
  eq(run([tk("가 일", { raw: "다른 표기", proj: "홈 가" })], BOARD([it("a", "가 일", "waiting", W())])).back, 0, "홈 이름도 모르면 분명하지 않음");
  eq(run([tk("가 일", { raw: "", proj: "", solo: true })], BOARD([it("a", "가 일", "waiting", W(), { project: "" })])).back, 1, "둘 다 프로젝트 없음");
  eq(run([tk("가 일", { hold: true })], BOARD([it("a", "가 일", "waiting", W())])).skipped, ["가 일|보류 · 앞 일 기다림 · 앞 일 확정을 기다려요 (먼저 앞 태스크 · 다른 태스크)"], "보류 일은 두 사유가 같이");
  eq(run([tk("가 일", { hold: true })], null).skipped, ["가 일|보류"], "판이 없으면 옛 사유 그대로");
  /* 이미 오늘 목록에 있는 일은 추천에 원래 안 나옴 — 미룸 목록에도 새로 안 얹는다 */
  const r = run(T, BOARD([it("a", "가 일", "waiting", W())]), { today: [{ id: "i1", task: "가 일", text: "가 일", state: "todo" }] });
  eq([r.list, r.back], [["나 일", "다 일"], 0], "오늘 목록에 있는 일은 그대로(미룸 목록에도 안 올림)");
  const deep = (o) => { Object.freeze(o); Object.keys(o).forEach((k) => { if (o[k] && typeof o[k] === "object") deep(o[k]); }); return o; };
  eq(run(T, deep(BOARD([it("a", "가 일", "waiting", W())]))).back, 1, "얼린 판에서도 돎 — 판을 고치지 않음");
  ok(!/\bS\.ops\s*=[^=]|\bops\.(?:cmd|learn)\b/.test(fnSrc(DAY_JS, "dayWaitOf")), "판에 쓰기 · 명령 보내기 없음");
});

/* nxHome — 실제 next-one.js(NX) · home-map.js nxWait/nxHome · home-day.js dayWaitOf 를 가짜 앱 도구와 함께 돈다. withDay=false 면 dayWaitOf 가 없는 분리 환경 */
function runNx(tasks, ops, o) {
  o = o || {};
  const ctx = {
    S: { main: {}, ops, prioReady: true, prio: { p: {} } }, TODAY: "2026-12-25", NX, Date: { now: () => NOW },
    tkey: (s) => String(s || "").replace(/^T-/, "").replace(/\s+/g, " ").trim(), pwLoad: () => {}, planDoneMap: () => o.pd || {},
    tasksAll: () => tasks, stLive: (x) => (x.hold ? "hold" : "todo"), tSort: (a, b) => a.ord - b.ord,
    prioOf: (x) => (o.prio && o.prio[x.key]) || "A", prioManual: (x) => !!(o.man && o.man[x.key]), prioAuto: () => ({ why: [] }), topTier: () => 0,
    nextOf: () => null, adBlock: () => "", projOf: (raw) => (o.home && o.home[raw] ? { name: o.home[raw] } : null)
  };
  vm.createContext(ctx);
  const src = [o.withDay === false ? "" : ["var DAY_WAIT_FRESH = 12 * 60 * 60 * 1000, DAY_WAIT_STATE = { review: 1, ready: 1, waiting: 1, blocked: 1 };", fnSrc(DAY_JS, "dayWaitOf")].join("\n"), fnSrc(MAP_JS, "nxWait"), fnSrc(MAP_JS, "nxHome")].join("\n");
  vm.runInContext(src, ctx);
  const r = vm.runInContext("nxHome()", ctx);
  return r && r.it ? r.it.t.key : null;
}
const NT = [tk("가 일", { ord: 0 }), tk("나 일", { ord: 1 }), tk("다 일", { ord: 2 })];

t("5 지금 한 걸음 — 대기만 건너뛰고 바로 다음 가능한 일 · 오늘 추천과 같은 규칙", () => {
  const board = BOARD([it("a", "가 일", "waiting", W())]);
  eq(runNx(NT, null), "가 일", "판 없음 = 옛 동작(맨 앞 일)");
  eq(runNx(NT, board), "나 일", "맨 앞 일이 앞 일 기다림면 건너뛰고 다음 가능한 일");
  eq(runNx(NT, BOARD([it("a", "가 일", "waiting", W()), it("b", "나 일", "ready", W())])), "다 일", "둘 다 대기면 그다음");
  eq(runNx(NT, BOARD(NT.map((x, i) => it("w" + i, x.title, "waiting", W())))), null, "모두 대기면 추천 없음(대기를 억지로 권하지 않음)");
  eq(runNx(NT, BOARD([it("a", "가 일", "waiting", W())], { updatedAt: NOW - 13 * H })), "가 일", "오래된 판은 옛 동작");
  eq(runNx(NT, Object.assign(BOARD([it("a", "가 일", "waiting", W())]), { ok: false })), "가 일", "못 읽은 판은 옛 동작");
  eq(runNx(NT, BOARD([it("a", "가 일", "waiting", W(), { project: "다른 프로젝트" })])), "가 일", "프로젝트가 달라 분명하지 않으면 안 건너뜀");
  eq(runNx(NT, BOARD([it("a", "가 일", "review", { kind: "human", why: "로그인" })])), "가 일", "사람 몫 · 내부 진행은 건너뛰지 않음");
  eq(runNx(NT, BOARD([it("a", "가 일", "waiting", W())]), { home: { "원본 가": "홈 가" } }), "나 일", "홈 프로젝트 이름 변환(projOf)을 넘김");
  eq(runNx([tk("가 일", { ord: 0, raw: "다른 표기", proj: "홈 가" }), NT[1]], BOARD([it("a", "가 일", "waiting", W())]), { home: { "원본 가": "홈 가" } }), "나 일", "원래 이름이 달라도 홈 프로젝트 이름이 같으면 건너뜀");
  eq(runNx([tk("가 일", { ord: 0, raw: "다른 표기", proj: "홈 가" }), NT[1]], BOARD([it("a", "가 일", "waiting", W())])), "가 일", "홈 이름을 모르면 분명하지 않아 옛 동작");
  eq(runNx(NT, deepFreeze(BOARD([it("a", "가 일", "waiting", W())]))), "나 일", "얼린 판에서도 돎 — 판을 고치지 않음");
});

t("5-1 dayWaitOf 없는 분리 환경은 옛 동작 · 우선순위 · 직접 지정 · 오늘 체크 · 보류는 그대로", () => {
  const board = BOARD([it("a", "가 일", "waiting", W())]);
  eq(runNx(NT, board, { withDay: false }), "가 일", "dayWaitOf 없으면 던지지 않고 옛 동작");
  eq(runNx(NT, board, { prio: { "나 일": "B" } }), "다 일", "A 가 B 보다 먼저 — 대기 일을 빼고 남은 A 가 먼저");
  eq(runNx(NT, BOARD([it("a", "가 일", "waiting", W())]), { prio: { "다 일": "C", "나 일": "C" } }), null, "C 는 대기가 아니어도 안 권함 · 대기는 안 권함");
  eq(runNx([NT[0], tk("나 일", { ord: 1, hold: true }), NT[2]], board), "다 일", "보류는 옛대로 건너뜀");
  eq(runNx(NT, board, { pd: { "나 일": 1 } }), "다 일", "오늘 체크한 일은 옛대로 건너뜀");
  /* 수동 지정(prioManual)도 대기 일은 권하지 않는다 — 대기가 풀리면(판이 바뀌면) 그대로 돌아옴 */
  eq(runNx(NT, board, { man: { "가 일": 1 } }), "나 일", "직접 정한 일이어도 앞 일 기다림면 지금은 건너뜀");
  eq(runNx(NT, BOARD([it("a", "가 일", "ready", { kind: "ready", why: "x" })]), { man: { "가 일": 1 } }), "가 일", "대기가 풀리면 직접 정한 일이 그대로 돌아옴");
});

/* stepNow — 이미 담은 오늘 계획 줄도 앞 일 기다림인 동안은 지금 한 걸음으로 안 권하고 다음 가능한 줄을 권함. 계획 배열 원본은 그대로 */
const HT_JS = fs.readFileSync(path.join(__dirname, "..", "..", "src", "home-today.js"), "utf8");
function runStep(plan, tasks, ops, o) {
  o = o || {};
  const byKey = {}; tasks.forEach((x) => { byKey[x.key] = x; });
  const ctx = {
    S: { morning: null }, TODAY: "2026-12-25", liveOf: () => ({ plan }), planDoneMap: () => ({}), nxHome: () => null,
    taskByName: (n) => byKey[String(n || "").replace(/^T-/, "")] || null, nxSkip: (x) => !!x.hold, Date: { now: () => NOW },
    tkey: (x) => String(x || "").replace(/^T-/, "").replace(/\s+/g, " ").trim()
  };
  ctx.OPS = ops;
  vm.createContext(ctx);
  vm.runInContext(["var DAY_WAIT_FRESH = 12 * 60 * 60 * 1000, DAY_WAIT_STATE = { review: 1, ready: 1, waiting: 1, blocked: 1 };", fnSrc(DAY_JS, "dayWaitOf"), 'function nxWait(x) { return dayWaitOf(x, OPS, Date.now(), function () { return ""; }) || ""; }', fnSrc(HT_JS, "stepNow")].join("\n"), ctx);
  return vm.runInContext("stepNow(null)", ctx);
}
t("6 지금 한 걸음(stepNow) — 이미 담은 계획 줄도 대기인 동안 건너뛰고 다음 가능한 줄 · 계획 원본 유지", () => {
  const mk = () => [{ text: "가 일", task: "가 일" }, { text: "나 일", task: "나 일" }, { text: "직접 쓴 일" }];
  const board = BOARD([it("a", "가 일", "waiting", W())]);
  const plan = mk(), before = JSON.stringify(plan);
  eq(runStep(plan, T, board).text, "나 일", "맨 앞 계획 줄이 대기면 다음 가능한 줄");
  eq(JSON.stringify(plan), before, "오늘 계획 배열 원본 그대로");
  eq(runStep(mk(), T, null).text, "가 일", "판 없음 = 옛 동작");
  eq(runStep(mk(), T, BOARD([it("a", "가 일", "waiting", W())], { updatedAt: NOW - 13 * H })).text, "가 일", "오래된 판은 옛 동작");
  eq(runStep(mk(), T, BOARD([it("a", "가 일", "waiting", W()), it("b", "나 일", "ready", W())])).text, "직접 쓴 일", "둘 다 대기면 태스크 없는 직접 쓴 줄");
  const all = runStep([{ text: "가 일", task: "가 일" }], T, board);
  ok(all.all && /앞 일 기다림/.test(all.text), "모두 대기면 안내에 앞 일 기다림도 — " + all.text);
  eq(runStep(mk(), T, deepFreeze(BOARD([it("a", "가 일", "waiting", W())]))).text, "나 일", "얼린 판에서도 돎");
  eq(runStep(mk(), T, BOARD([it("a", "가 일", "review", { kind: "human", why: "x" })])).text, "가 일", "사람 몫은 건너뛰지 않음");
});

console.log("\n" + pass + "/" + (pass + fail) + " 통과"); process.exit(fail ? 1 : 0);
