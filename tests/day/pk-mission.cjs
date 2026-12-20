/* 미션 일괄선택(dayPkBulk · dayPkMis · daypkmis) 단위 확인 — 브라우저 없이 home-day.js 에서 함수만 뽑아 꾸민 자료로 */
const fs = require("fs"), path = require("path"), vm = require("vm");
const src = fs.readFileSync(path.join(__dirname, "..", "..", "src", "home-day.js"), "utf8");
const grab = (name) => { const i = src.indexOf("  function " + name + "("); if (i < 0) throw new Error(name + " 없음"); let d = 0, j = src.indexOf("{", i); for (let k = j; k < src.length; k++) { if (src[k] === "{") d++; else if (src[k] === "}" && --d === 0) return src.slice(i, k + 1); } };
const T = (key, st, extra) => Object.assign({ key, st, group: "P" }, extra || {});
const tasks = [T("a1", "doing"), T("a2", "todo"), T("a3", "hold"), T("a4", "done"), T("a5", "todo", { block: 1 }), T("a6", "todo"), T("b1", "todo"), T("c1", "todo"), T("n1", "todo"), T("o1", "todo")];
const amis = { o1: "옛" };   /* 보관한 미션 — 「미션 없이」와 따로 묶음(2026-12-20) */
const mis = { a1: "A", a2: "A", a3: "A", a4: "A", a5: "A", a6: "A", b1: "B", c1: "C" };
const inToday = { a6: { state: "todo" } };
let rendered = 0;
const ctx = { S: { dpk: { proj: "P", sel: {}, busy: false, err: "" } }, DPK_IN: { todo: "오늘에 있음" }, stLive: (t) => t.st, adBlock: (t) => !!t.block, dayPkIn: () => inToday,
  tasksAll: () => tasks, missionsOf: () => ["A", "B", "C"], misOrder: (a) => a, missionOf: (t) => mis[t.key] || "", NO_MIS: "미션 없이 하는 일",
  ARCH_M: "__arch:", misSlot: (t) => mis[t.key] || (amis[t.key] ? "__arch:" + amis[t.key] : ""),
  archSplit: (p, ts) => ({ groups: ["옛"].map((n) => ({ name: n, tasks: ts.filter((t) => amis[t.key] === n) })).filter((g) => g.tasks.length), none: ts.filter((t) => !amis[t.key]) }),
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
/* 보관한 미션: 프로젝트 고르기 묶음이 따로 · 「미션 없이」 범위엔 안 섞임 · 보관 미션 범위는 그 일만 */
ctx.S.dpk = { proj: "P", sel: {}, busy: false, err: "" };
const gs = ctx.dayPkGroups(ctx.S.dpk, ctx.dayPkCand(ctx.dayPkList("P")));
eq(gs.map((g) => g.id + "=" + g.tasks.map((t) => t.key).join(",")), [M("A") + "=a1,a2,a5,a6", M("B") + "=b1", M("C") + "=c1", M("__arch:옛") + "=o1", M("") + "=n1"], "프로젝트 고르기 묶음");
eq(gs[3].head, "🗄 보관한 미션 · 옛", "보관 미션 묶음 이름");
eq(ctx.dayPkList({ kind: "m", p: "P", m: "" }).map((t) => t.key), ["n1"], "「미션 없이」 범위");
eq(ctx.dayPkList({ kind: "m", p: "P", m: "__arch:옛" }).map((t) => t.key), ["o1"], "보관 미션 범위");
if (!rendered) throw new Error("render 안 불림");
console.log("pk-mission OK");
