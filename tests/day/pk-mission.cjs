/* 미션 일괄선택(dayPkBulk · dayPkMis · daypkmis) 단위 확인 — 브라우저 없이 home-day.js 에서 함수만 뽑아 꾸민 자료로 */
const fs = require("fs"), path = require("path"), vm = require("vm");
const src = fs.readFileSync(path.join(__dirname, "..", "..", "src", "home-day.js"), "utf8");
const grab = (name) => { const i = src.indexOf("  function " + name + "("); if (i < 0) throw new Error(name + " 없음"); let d = 0, j = src.indexOf("{", i); for (let k = j; k < src.length; k++) { if (src[k] === "{") d++; else if (src[k] === "}" && --d === 0) return src.slice(i, k + 1); } };
const T = (key, st, extra) => Object.assign({ key, st, group: "P" }, extra || {});
const tasks = [T("a1", "doing"), T("a2", "todo"), T("a3", "hold"), T("a4", "done"), T("a5", "todo", { block: 1 }), T("a6", "todo"), T("b1", "todo"), T("c1", "todo"), T("n1", "todo")];
const mis = { a1: "A", a2: "A", a3: "A", a4: "A", a5: "A", a6: "A", b1: "B", c1: "C" };
const inToday = { a6: { state: "todo" } };
let rendered = 0;
const ctx = { S: { dpk: { proj: "P", sel: {}, busy: false, err: "" } }, DPK_IN: { todo: "오늘에 있음" }, stLive: (t) => t.st, adBlock: (t) => !!t.block, dayPkIn: () => inToday,
  tasksAll: () => tasks, missionsOf: () => ["A", "B", "C"], misOrder: (a) => a, missionOf: (t) => mis[t.key] || "", NO_MIS: "미션 없이 하는 일",
  archOf: () => "", l3SlotG: () => "", projTree: () => [], isSoloG: () => false, isRealProj: () => true, grpLabel: (n) => n,
  MISSION: { group: (ms, cand) => ({ groups: ms.map((n) => ({ name: n, tasks: cand.filter((t) => mis[t.key] === n) })), none: cand.filter((t) => !mis[t.key]) }) },
  render: () => { rendered++; }, window: {}, document: { querySelector: () => null } };
vm.createContext(ctx);
vm.runInContext(["dayPkWhy", "dayPkFOn", "dayPkShown", "dayPkScope", "dayPkIs", "dayPkList", "dayPkCand", "dayPkGroups", "dayPkBulk", "dayPkMis", "dayPkAct"].map(grab).join("\n"), ctx);
/* 2026-12-20 단계별 보기: 묶음 열쇠는 「프로젝트␟미션」(미션 미지정은 「프로젝트␟」) */
const M = (m) => "P\u241F" + m;
const btn = (v) => ({ getAttribute: () => v, disabled: false });
const eq = (a, b, m) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(m + " → " + JSON.stringify(a)); };
const K = ctx.S.dpk, keys = () => Object.keys(K.sel).sort();
ctx.dayPkAct("daypksel", Object.assign(btn("b1"), { getAttribute: (n) => (n === "data-k" ? "b1" : "") })); eq(keys(), ["b1"], "수동 선택");
ctx.dayPkAct("daypkmis", btn(M("A"))); eq(keys(), ["a1", "a2", "b1"], "A 고르기 — 보류 · 끝 · 이미 오늘 · 앞 과 먼저 제외, 다른 미션(b1) 유지");
ctx.dayPkAct("daypkmis", btn(M("A"))); eq(keys(), ["b1"], "A 풀기 — 다른 미션 유지");
K.sel.a5 = true; ctx.dayPkAct("daypkmis", btn(M("A"))); eq(keys(), ["a1", "a2", "a5", "b1"], "수동으로 고른 앞 과 먼저는 그대로 두고 나머지 고름");
ctx.dayPkAct("daypkmis", btn(M("A"))); eq(keys(), ["b1"], "풀기 — 그 미션 선택 전부 풀림");
ctx.dayPkAct("daypkmis", btn(M(""))); eq(keys(), ["b1", "n1"], "미션 미지정 고르기");
K.busy = true; ctx.dayPkAct("daypkmis", btn(M("A"))); eq(keys(), ["b1", "n1"], "저장 중엔 변하지 않음");
if (!rendered) throw new Error("render 안 불림");
console.log("pk-mission OK");
