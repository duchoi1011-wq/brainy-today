#!/usr/bin/env node
/* 🛰 업무 판 미션별 보기 · 자동 진행 스위치 — 꾸민 자료만, 브라우저 · 바깥 연결 없음 (2026-12-25 동욱 「프로젝트 미션별로 확인」 · 「미션과 태스크를 지정해서 끄고 킬수 있게 … 자동 진행」)
   순수: src/home-ops-mission.js OPSM · src/home-ops.js(미션 칸 · 미션 스위치 명령 · 자동 진행 대상)
   화면: home-ops-view.js + home-ops-board.js + home-ops-mis.js 를 가짜 받침(vm)으로 — 미션 고르기 · 요약 · 바로가기 · 비동기 · 범위 · 스위치 보내기.
   돌리기: node tests/home/ops-mission.cjs */
"use strict";
const path = require("path"), fs = require("fs"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const O = require(path.join(ROOT, "src", "home-ops.js"));
const OPSL = require(path.join(ROOT, "src", "home-ops-lane.js"));
const M = require(path.join(ROOT, "src", "home-ops-mission.js"));
const MISSION = require(path.join(ROOT, "src", "home-mission.js"));
const src = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
let pass = 0, fail = 0; const AQ = [];
function t(name, fn) { AQ.push([name, fn]); }
const ok = (c, m) => { if (!c) throw new Error(m); };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + " — " + JSON.stringify(a) + " ≠ " + JSON.stringify(b));
const BASE = "https://example.test/brainy/home/index.html#today/ops";
const NOW = 1767000000000;

/* 가상 홈 자료 — 프로젝트 둘(같은 이름 미션 「1단계」가 둘 다에) · 보관 미션 · 짧은 이름 */
const tkey = (s) => String(s || "").replace(/^T-/, "").replace(/\s+/g, " ").trim();
const BODY = {
  "가 프로젝트": "## 미션\n### 1단계\n- [[T-가 일1]]\n- [[T-가 일2]]\n### 2단계\n- [[T-가 일3]]\n- [[T-가 일1]]\n## 보관한 미션\n### 옛 미션 — 2026-12-20 보관\n- [[T-가 옛일]]\n",
  "나 프로젝트": "## 미션\n### 1단계\n- [[T-나 일1]]\n"
};
const HOME = {
  projOf: (raw) => ({ "가": "가 프로젝트", "가 프로젝트": "가 프로젝트", "나 프로젝트": "나 프로젝트" })[raw] || "",
  missions: (n) => MISSION.parse(BODY[n] || "", tkey),
  arch: (n) => MISSION.parseArch(BODY[n] || "", tkey),
  tkey
};
const it = (id, state, x) => Object.assign({ id, title: "가상 " + id, project: "가 프로젝트", kind: "task", state, step: "다음 " + id, reason: "", href: "", rev: "r1", summary: "", text: "", updatedAt: NOW - 60000 }, x || {});
const ITEMS = [
  it("t-a1", "review", { title: "가 일1", summary: "요약" }),
  it("t-a2", "running", { title: "가 일2", project: "가" }),          /* 짧은 이름 → 같은 프로젝트 */
  it("t-a3", "blocked", { title: "가 일3", reason: "바깥 단계" }),
  it("t-ao", "waiting", { title: "가 옛일" }),
  it("t-a4", "ready", { title: "가 미션밖" }),
  it("t-b1", "error", { title: "나 일1", project: "나 프로젝트" }),
  it("t-b2", "review", { title: "가 일1", project: "나 프로젝트", summary: "같은 이름 다른 프로젝트" }),   /* 같은 태스크 이름 — 나 프로젝트엔 미션에 없음 */
  it("p-c", "review", { title: "다 프로젝트", project: "다 프로젝트", kind: "project", summary: "현황" }),
  it("c-1", "review", { title: "강의 · 가상 강의", project: "가상 강의", kind: "course", summary: "실습" }),
  it("t-s", "ready", { title: "혼자 일", project: "" })
];
const DOC = (x) => Object.assign({ version: 1, updatedAt: NOW - 30000, paused: false, items: JSON.parse(JSON.stringify(ITEMS)), acks: {} }, x || {});
const laneOf = (x) => OPSL.lane(x).lane;

t("1 자리 — 미션 · 보관 · 미션 없이 · 점검 · 미분류 · 강의 · 독립 · 받는 중 · 같은 이름 다른 프로젝트 · 중복", () => {
  const B = O.norm(DOC(), BASE), ctx = Object.assign({ ready: true }, HOME), s = (id) => M.slotOf(O.itemOf(B, id), ctx);
  ok(s("t-a1").kind === "mission" && s("t-a1").name === "1단계" && s("t-a1").total === 2, "처음 나온 미션 하나(2단계에도 적혔지만 1단계)");
  ok(s("t-a2").kind === "mission" && s("t-a2").group === "가 프로젝트" && s("t-a2").key === s("t-a1").key, "짧은 이름도 같은 프로젝트 · 같은 열쇠");
  ok(s("t-a3").name === "2단계" && s("t-ao").kind === "arch" && s("t-ao").name === "옛 미션" && s("t-ao").archived, "2단계 · 보관 미션(날짜 꼬리 뗌)");
  ok(s("t-a4").kind === "none" && s("t-b2").kind === "none" && s("t-b1").kind === "mission", "미션 밖 · 같은 태스크 이름이라도 나 프로젝트엔 미션 없음");
  ok(s("t-b1").key !== s("t-a1").key && s("t-b1").name === s("t-a1").name, "같은 미션 이름(1단계) — 프로젝트가 다르면 다른 열쇠");
  ok(s("p-c").kind === "loose" && s("c-1").kind === "course" && s("t-s").kind === "solo", "모르는 프로젝트 · 강의 · 독립");
  const w = M.slotOf(O.itemOf(B, "t-a1"), Object.assign({}, HOME, { ready: false }));
  ok(w.kind === "wait" && M.slotOf(O.itemOf(B, "c-1"), { ready: false }).kind === "course", "홈 자료 받기 전 — 받는 중(강의 · 독립은 그대로)");
  const boom = M.slotOf(O.itemOf(B, "t-a1"), { ready: true, projOf() { throw new Error("x"); } });
  ok(boom.kind === "loose", "재료 함수가 터져도 화면은 돎");
  eq(M.splitKey(s("t-a1").key), { group: "proj:가 프로젝트", slot: "m:1단계" }, "열쇠 풀기");
  ok(M.splitKey("a/b/c") === null && M.splitKey("%E0%A4%A/x") === null, "틀린 열쇠");
});
t("2 묶음 · 칸 수 · 찾기/거르기(OPS.filter mis · more)", () => {
  const B = O.norm(DOC(), BASE), all = O.sort(B.items), I = M.index(all, Object.assign({ ready: true }, HOME));
  const ids = []; I.list.forEach(e => e.ids.forEach(id => ids.push(id)));
  eq(ids.slice().sort(), all.map(x => x.id).sort(), "빠짐 · 중복 없음");
  const ga = I.groups.filter(g => g.group === "가 프로젝트")[0];
  eq(ga.entries.map(e => e.kind + ":" + e.name), ["mission:1단계", "mission:2단계", "arch:옛 미션", "none:"], "묶음 안 차례 — 미션(허브 차례) › 보관 › 미션 없이");
  ok(M.hasMissions(I) && !M.hasMissions(M.index(all, { ready: false })), "미션 있음 · 받기 전엔 없음");
  const k1 = I.of["t-a1"].key, f = O.filter(all, { mis: k1, misOf: (x) => M.keyOf(I, x) });
  eq(f.map(x => x.id).sort(), ["t-a1", "t-a2"], "미션 거르기");
  eq(O.filter(all, { q: "옛미션", more: (x) => M.textOf(I, x) }).map(x => x.id), ["t-ao"], "찾기 — 미션 이름(띄어쓰기 무시)");
  ok(O.filter(all, { mis: k1 }).length === all.length, "misOf 없으면 미션 거르기 안 함(예전 그대로)");
  const c = M.tally(f.map(x => O.itemOf(B, x.id)), laneOf);
  ok(c.all === 2 && c.run === 1 && c.running === 1 && c.decide + c.do + c.ai + c.ref === 2, "칸 수 " + JSON.stringify(c));
  ok(/^진행 1 · 내 결정 \d/.test(M.tallyText(c)) && !/보류/.test(M.tallyText(c)), "쉬운 한 줄 — 0 인 칸 뺌");
});
t("3 새 판(caps.missionPause) — 미션 칸 · 서버 소속 먼저 · 틀린 id 버림 · 미션 하나 · 자동 진행 대상", () => {
  const d = DOC({ caps: ["delegate", "itemPause", "missionPause"] });
  d.items.forEach(x => { x.missionId = ""; x.missionRev = ""; x.mission = ""; x.missionArchived = false; x.missionPaused = false; });
  Object.assign(d.items[0], { missionId: "m-1", missionRev: "mr1", mission: "서버 미션", missionPaused: true, paused: true });
  Object.assign(d.items[1], { missionId: "m-1", missionRev: "mr1", mission: "서버 미션", missionPaused: true });
  Object.assign(d.items[2], { missionId: "bad id", mission: "이름만" });
  Object.assign(d.items[5], { missionId: "m-2", missionRev: "x1", mission: "1단계" });
  const B = O.norm(d, BASE);
  ok(B.caps.missionPause && O.itemOf(B, "t-a1").missionId === "m-1" && O.itemOf(B, "t-a3").missionId === "" && O.itemOf(B, "t-a3").mission === "이름만", "칸 읽기 · 꼴 틀린 id 버림");
  const I = M.index(O.sort(B.items), Object.assign({ ready: false, server: true }, HOME));
  ok(I.ready && I.server && I.of["t-a1"].key === "mid/m-1" && I.of["t-a2"].key === "mid/m-1", "서버 미션 열쇠 — 홈 자료 없어도");
  ok(I.of["t-a4"].kind === "none" && I.of["t-ao"].kind === "none", "서버가 미션을 안 준 일은 미션 없이(홈 허브 보관 미션으로 덮지 않음)");
  ok(I.of["t-a3"].kind === "mission" && I.of["t-a3"].key !== "mid/m-1" && !I.of["t-a3"].mid, "id 없는 이름 — 묶긴 하되 스위치 없음");
  const m1 = O.missionOf(B, "m-1");
  ok(m1 && m1.paused && m1.rev === "mr1" && m1.ids.length === 2 && !m1.mixed && O.missionOf(B, "m-9") === null, "미션 하나");
  const a1 = O.autoOf(O.itemOf(B, "t-a1"), B), a2 = O.autoOf(O.itemOf(B, "t-a2"), B);
  ok(!a1.on && a1.mis && a1.own && /미션 「서버 미션」 꺼짐/.test(a1.why[0]) && /미션을 켜도 꺼진 채/.test(a1.why[1]), "미션 끔이 먼저 · 개별 끔도 따로 적음");
  ok(!a2.on && a2.why.length === 1, "미션만 꺼짐");
  const ac = O.autoCount(B.items); ok(ac.all === 10 && ac.on === 8 && ac.offMis === 2 && ac.offOwn === 0 && ac.own === 1, "켠 일 수 " + JSON.stringify(ac));
  ok(!O.autoOf(O.itemOf(B, "t-a4"), Object.assign({}, B, { paused: true })).on, "전체 일시정지면 빠짐");
});
t("4 미션 스위치 명령 — 계약 모양 · 옛 판 · id · 상태 · 기다림 · 중복 · 거절 · 판 바뀜", () => {
  const d = DOC({ caps: ["delegate", "itemPause", "missionPause"] });
  Object.assign(d.items[0], { missionId: "m-1", missionRev: "mr1", mission: "서버 미션" });
  Object.assign(d.items[1], { missionId: "m-1", missionRev: "mr1", mission: "서버 미션" });
  const B = O.norm(d, BASE), m1 = O.missionOf(B, "m-1");
  ok(O.can("pauseMission", m1, B, [], NOW).ok && /이미 켜져/.test(O.can("resumeMission", m1, B, [], NOW).why), "켜진 미션 — 끄기만");
  eq(O.newCmd("pauseMission", m1, "무시", NOW), { action: "pauseMission", itemId: "m-1", rev: "mr1", note: "", at: NOW }, "명령 모양(itemId = missionId · rev = missionRev · note 빈칸)");
  ok(O.newCmd("pauseMission", { id: "bad id", rev: "x" }, "", NOW) === null && !O.can("pauseMission", { id: "bad id" }, B, [], NOW).ok, "서버가 준 꼴의 id 만");
  const old = O.norm(DOC(), BASE);
  ok(/옛 판/.test(O.can("pauseMission", m1, old, [], NOW).why), "옛 실행기 — 미션 스위치 꺼짐");
  const mixed = JSON.parse(JSON.stringify(d)); mixed.items[1].missionRev = "mr2";
  ok(/믿기 어려워요/.test(O.can("pauseMission", O.missionOf(O.norm(mixed, BASE), "m-1"), O.norm(mixed, BASE), [], NOW).why), "항목마다 rev 가 다르면 막음(미확인)");
  const sent = O.cmdNorm([{ id: "cm1", action: "pauseMission", itemId: "m-1", rev: "mr1", note: "", at: NOW - 1000 }]);
  ok(/처리하는 중/.test(O.can("pauseMission", m1, B, sent, NOW).why) && O.can("pauseOne", O.itemOf(B, "t-a1"), B, sent, NOW).ok, "보낸 미션 명령 기다리는 동안 미션만 막음(이 일 스위치는 따로)");
  ok(O.cmdsFor(sent, "m-1", true).length === 1 && O.cmdsFor(sent, "m-1", false).length === 0, "미션 명령과 항목 명령 섞이지 않음");
  const acked = Object.assign({}, B, { acks: { cm1: { ok: true } } });
  ok(/미션 자동 진행을 껐어요/.test(O.cmdState(sent[0], acked, NOW).t) && /같은 명령을 이미/.test(O.can("pauseMission", m1, acked, sent, NOW).why), "접수 글 · 같은 판 같은 명령 두 번 막음");
  const rej = Object.assign({}, B, { acks: { cm1: { ok: false, message: "모르는 미션" } } });
  ok(/받지 않았어요 — 모르는 미션/.test(O.cmdState(sent[0], rej, NOW).t) && O.can("pauseMission", m1, rej, sent, NOW).ok, "거절 — 다시 보낼 수 있음");
  const moved = JSON.parse(JSON.stringify(d)); moved.items[0].missionRev = moved.items[1].missionRev = "mr2";
  ok(O.cmdState(sent[0], O.norm(moved, BASE), NOW).phase === "moved", "판이 바뀜(rev) — 옛 명령으로 기다리지 않음");
  const gone = DOC({ caps: ["missionPause"] });
  ok(/그 미션이 판에서 빠졌어요/.test(O.cmdState(sent[0], O.norm(gone, BASE), NOW).t), "미션이 빠짐");
  const off = JSON.parse(JSON.stringify(d)); off.items[0].missionPaused = off.items[1].missionPaused = true; off.items[0].paused = true;
  const Bo = O.norm(off, BASE), mo = O.missionOf(Bo, "m-1");
  ok(O.can("resumeMission", mo, Bo, [], NOW).ok && O.can("resumeOne", O.itemOf(Bo, "t-a1"), Bo, [], NOW).ok && O.can("pauseOne", O.itemOf(Bo, "t-a2"), Bo, [], NOW).ok, "미션이 꺼진 동안에도 이 일 스위치 가능");
  ok(/개별로 끈 일은 꺼진 채/.test(O.cmdState({ id: "k", action: "resumeMission", itemId: "m-1", rev: "mr1", at: NOW }, Object.assign({}, Bo, { acks: { k: { ok: true } } }), NOW).t), "다시 켜도 개별 끔 유지 안내");
  ok(O.actLabel({ action: "pauseMission" }) === "미션 자동 진행 끔" && O.actLabel({ action: "pause", itemId: "t-a1" }) === "이 일 자동 진행 끔", "명령 이름");
});

/* ---------- 화면(vm) ---------- */
function rig(opt) {
  opt = opt || {};
  const DB = {}, log = [];
  const store = {
    put(p, data, at) { log.push(["put", p]); if (at !== null && at !== undefined) return Promise.reject(new Error("must insert")); DB[p] = JSON.parse(JSON.stringify(data)); return Promise.resolve("t1"); },
    read(p) { log.push(["read", p]); return Promise.resolve(DB[p] ? { data: DB[p] } : { data: null }); },
    fetch() { return Promise.resolve(null); }
  };
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const LS = {}, loc = { href: BASE, hash: opt.hash || "#today/ops", pathname: "/brainy/home/index.html", search: "" };
  const S = { tab: "today", db: {}, readOnly: false, thOpen: {}, loaded: { main: !opt.notReady }, projLoaded: !opt.notReady, main: {}, proj: {} };
  const ctx = { OPS: O, OPSL, OPSM: M, S, esc, console, Date, Math, JSON, String, Object, Array, Promise, encodeURIComponent, decodeURIComponent,
    lsGet: (k, d) => (k in LS ? JSON.parse(LS[k]) : d === undefined ? null : d), lsPut: (k, v) => { LS[k] = JSON.stringify(v); }, tdCur: () => "ops", render() {}, softRender() {}, grow() {}, lastHash: "",
    foldHtml: (k, h, b, o) => '<div class="fold' + ((o && o.open) ? " open" : "") + '" data-k="' + k + '"><button class="fhead">' + h + "</button><div class=\"fbody\">" + b + "</div></div>",
    location: loc, history: { replaceState(a, b, u) { loc.hash = u.slice(u.indexOf("#")); } },
    navigator: { onLine: true }, setInterval() {}, setTimeout() { return 0; }, clearTimeout() {},
    document: { getElementById: () => null, querySelectorAll: () => [], addEventListener() {}, visibilityState: "visible" },
    window: { BRAINY: store, addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }) }, matchMedia: () => ({ matches: false, addEventListener() {} }),
    tasksAll: () => opt.tasks || [], stLive: t => t.status, twLive: () => null,
    missionsOf: (opt.home || HOME).missions, archMissionsOf: (opt.home || HOME).arch, tkey, projOf: (raw) => { const n = (opt.home || HOME).projOf(raw); return n ? { name: n } : null; }, isRealProj: (n) => !!BODY[n] };
  if (opt.ls) LS["brainy-ops-f"] = JSON.stringify(opt.ls);
  vm.createContext(ctx);
  vm.runInContext(src("src/home-ops-view.js") + "\n" + src("src/home-ops-board.js") + "\n" + src("src/home-ops-mis.js") +
    "\n;this.__v = { viewOpsBoard, opsStrip, opsDetail, opsSetBoard, opsAct, opsChange, opsFromHash, opsVisible, opsSend, opsMisIdx, opsListOnly }; this.homeMisResolve = homeMisResolve;", ctx);
  const V = ctx.__v;
  V.opsSetBoard(opt.doc || DOC()); S.opsRead = true; S.opsCmdRead = true; S.opsCmds = [];
  const el = (a) => ({ getAttribute: (k) => (k in a ? a[k] : null), classList: { contains: () => false } });
  const flush = async () => { for (let i = 0; i < 6; i++) await new Promise(r => setImmediate(r)); };
  return { V, S, LS, DB, log, loc, el, flush, ctx };
}
const rows = (h) => (h.match(/id="ops-i-([^"]+)"/g) || []).map(s => s.slice(10, -1)).sort();

t("닫힌 업무 — 새 카드와 미션 집계에서 제외하고 기존 주소에는 이유만 표시", () => {
  const r = rig({ hash: "#today/ops/t-a3", tasks: [{ key: tkey("가 일3"), status: "done" }] });
  const h = r.V.viewOpsBoard();
  ok(!rows(h).includes("t-a3") && rows(h).includes("t-a2"), "완료한 일만 제외");
  ok(/가 일3.*이미 닫힌 일/.test(h) && !r.V.opsMisIdx().of["t-a3"], "닫힌 일 주소와 미션 소속");
  ok(!r.log.length, "닫힌 일 열람 중 명령 전송 없음");
});

t("5 첫 진입 — 「미션별로 보기」 단추 줄 · 미션 고르기(프로젝트 묶음) · 줄 · 자세히에 미션", () => {
  const R = rig(), h = R.V.viewOpsBoard();
  ok(/🎯 미션별로 보기/.test(h) && /data-act="opsmis"/.test(h), "첫 화면에서 미션 보기를 찾을 수 있음");
  ok(/<select id="ops-m" data-opsm="1">/.test(h) && /<optgroup label="가 프로젝트">/.test(h) && /<optgroup label="나 프로젝트">/.test(h), "프로젝트 묶음별 미션");
  const k1 = R.V.opsMisIdx().of["t-a1"].key, kb = R.V.opsMisIdx().of["t-b1"].key;
  ok(h.indexOf('value="' + k1 + '"') > 0 && h.indexOf('value="' + kb + '"') > 0 && k1 !== kb, "같은 이름 미션(1단계) 둘 — 따로");
  ok(/🗄 보관한 미션 · 옛 미션/.test(h) && /미션 없이 하는 일/.test(h) && /독립 일/.test(h) && /강의 실습/.test(h), "보관 · 미션 없이 · 독립 · 강의도 고를 수 있음");
  ok(/<span class="ops-pl">프로젝트<\/span><span class="ops-pv">가 프로젝트<\/span>[\s\S]*?<span class="ops-pl">미션<\/span><span class="ops-pv">🎯 1단계<\/span>/.test(h), "목록 줄에 프로젝트 · 미션 표지");
  const d = R.V.opsDetail(R.S.ops.items.filter(x => x.id === "t-a3")[0], NOW);
  ok(/class="small ops-dmis"><span class="muted">미션<\/span> 🎯 2단계/.test(d) && /data-act="opsmis" data-v="[^"]+">이 미션 업무만 보기/.test(d), "자세히에 미션 · 그 미션만 보기");
  ok(!/맡기기|맡긴 뒤|맡겨 진행|전체 멈춤/.test(h + d), "옛 이름 없음");
});
t("6 미션 고르기 — 목록 · 네 칸 · 요약 수 · 주소 · 명령 없음 · 찾기 · 풀기", () => {
  const R = rig(), I = R.V.opsMisIdx(), k1 = I.of["t-a1"].key;
  R.V.opsAct("opsmis", R.el({ "data-v": k1 }));
  ok(R.S.opsF.mis === k1 && JSON.parse(R.LS["brainy-ops-f"]).mis === k1 && R.loc.hash === "#today/ops/m/" + k1, "거르기 저장 · 바로가기 주소");
  const h = R.V.viewOpsBoard();
  eq(rows(h), ["t-a1", "t-a2"], "그 미션 업무만");
  ok(/고른 미션 요약/.test(h) && /🎯 미션 「1단계」/.test(h) && /진행 <span class="num">1<\/span>/.test(h) && !/<span class="num">0<\/span>/.test(h) && /내 결정/.test(h) && /AI 처리/.test(h) && /참고/.test(h), "요약 수(0 인 알약은 뺌)");
  ok(/허브에 적힌 이 미션 태스크 2개 중 업무 판에 2개/.test(h) && /href="#work\/p\/%EA%B0%80%20%ED%94%84%EB%A1%9C%EC%A0%9D%ED%8A%B8"/.test(h), "허브 태스크 수 · 프로젝트로");
  ok(/판 전체 10개<\/b> 기준/.test(h) && /켠 일 10개/.test(h) && /보는 것만으로는 아무것도 보내지 않아요/.test(h), "판 전체 명령 안내");
  ok(!R.log.length, "고르기 · 보기만으로 서버에 아무것도 안 씀");
  R.V.opsAct("opsclear", R.el({})); ok(!R.S.opsF.mis && R.loc.hash === "#today/ops" && rows(R.V.viewOpsBoard()).length === 10, "거르기 풀기 — 미션 · 주소까지");
  R.S.opsF.q = "옛 미션"; eq(rows(R.V.viewOpsBoard()), ["t-ao"], "찾기 — 미션 이름");
  R.S.opsF.q = "";
  R.V.opsAct("opsmis", R.el({ "data-v": k1 })); R.V.opsChange({ getAttribute: (k) => (k === "data-opsp" ? "1" : null), value: "나 프로젝트" });
  ok(!R.S.opsF.mis && /업무가 없어 미션 거르기를 풀었어요/.test(R.S.opsMisMsg), "프로젝트를 바꿔 그 미션 업무가 없으면 풀고 알림");
  R.V.opsChange({ getAttribute: (k) => (k === "data-opsm" ? "1" : null), value: I.of["t-b1"].key });
  eq(rows(R.V.viewOpsBoard()), ["t-b1"], "미션 고르기 상자");
});
t("7 바로가기 · 비동기 · 없는 미션 · 다른 항목 주소", () => {
  const k1 = M.key("proj:가 프로젝트", "m:1단계");
  const R = rig({ hash: "#today/ops/m/" + k1, notReady: true });
  R.V.opsFromHash();
  ok(R.S.opsF.mis === k1, "주소의 미션을 거르기에");
  let h = R.V.viewOpsBoard();
  ok(rows(h).length === 10 && /받는 중이라 아직 거르지 않고 모두 보여요/.test(h) && /<select id="ops-m" data-opsm="1" disabled/.test(h), "홈 자료 받기 전 — 거르지 않고 안내");
  R.S.loaded.main = true; R.S.projLoaded = true; R.S.main = {};   /* 자료 도착(재료 새것) */
  h = R.V.viewOpsBoard(); eq(rows(h), ["t-a1", "t-a2"], "받은 뒤 걸림");
  const R2 = rig({ hash: "#today/ops/m/" + M.key("proj:가 프로젝트", "m:없는 미션") });
  R2.V.opsFromHash(); h = R2.V.viewOpsBoard();
  ok(!R2.S.opsF.mis && /「없는 미션 · 가 프로젝트」의 업무가 지금 판에 없어/.test(h) && R2.loc.hash === "#today/ops" && rows(h).length === 10, "없는 미션 — 풀고 알림 · 주소 정리");
  const R3 = rig({ ls: { st: "all", proj: "*", mis: k1 }, hash: "#today/ops/t-b1" });
  ok(R3.S.opsF.mis === k1, "저장된 미션 거르기");
  R3.V.opsFromHash(); ok(!R3.S.opsF.mis && R3.S.opsOpen === "t-b1", "바로 연 항목이 미션 밖이면 거르기를 풀고 연다");
  const R4 = rig({ ls: { mis: "틀린/열쇠/모양" } }); ok(R4.S.opsF.mis === "", "틀린 저장값 버림");
});
t("8 자동 진행 칸 — 범위 안 넘긴 일 · 한 일 · 전체 수 · 단추 「판 전체」", () => {
  const d = DOC({ caps: ["delegate", "itemPause"], delegate: { on: true, made: 2 } });
  d.items[0].delegate = { kind: "decide", handoff: "가상 결정", did: "초안" }; d.items[5].delegate = { kind: "error", handoff: "가상 오류" }; d.items[6].delegate = { did: "가상 한 일" };
  const R = rig({ doc: d }), k1 = R.V.opsMisIdx().of["t-a1"].key;
  let h = R.V.viewOpsBoard();
  ok(/자동 진행 현황/.test(h) && /넘긴 일 2 /.test(h) && /■ 자동 진행 종료</.test(h) && !/판 전체\)/.test(h), "거르기 없음 — 전체 그대로");
  R.V.opsAct("opsmis", R.el({ "data-v": k1 })); h = R.V.viewOpsBoard();
  ok(/🔎 고른 미션 2개만 보는 중/.test(h) && /🔎 미션 「1단계」 · 가 프로젝트: 넘긴 일 1 \/ 전체 2 · 자동 진행으로 한 일 1 \/ 전체 2/.test(h), "범위 줄(위 짧게 · 자세한 수는 접기 안)");
  ok(/넘긴 일 이 범위 1 \/ 전체 2/.test(h) && /<span class="ops-tag t-none">판 전체<\/span> 초안 2/.test(h) && /■ 자동 진행 종료 \(판 전체\)</.test(h), "목록 · 숫자 줄은 판 전체 · 단추에 「판 전체」");
  ok(h.indexOf('href="#today/ops/t-b1"') < 0 && h.indexOf('href="#today/ops/t-a1"') > 0, "범위 밖 넘긴 일은 안 보임");
});
t("9 미션 · 이 일 스위치 — ⚙ 자동 진행 설정 · 요약 칸 · 보내기 한 번 · 옛 판 꺼짐 · 빠지는 까닭", async () => {
  const d = DOC({ caps: ["delegate", "itemPause", "missionPause"] });
  d.items.forEach(x => { x.missionId = ""; x.missionRev = ""; x.mission = ""; });
  Object.assign(d.items[0], { missionId: "m-1", missionRev: "mr1", mission: "서버 미션", paused: true });
  Object.assign(d.items[1], { missionId: "m-1", missionRev: "mr1", mission: "서버 미션" });
  const R = rig({ doc: d });
  let h = R.V.viewOpsBoard();
  ok(/⚙ 자동 진행 설정 <span class="small muted">켠 일 9 \/ 전체 10 · 따로 끈 일 1/.test(h) && /미션 끔이 먼저/.test(h), "설정 칸 머리 · 규칙");
  ok(/role="switch" aria-checked="true" data-act="opscmd" data-a="pauseMission" data-id="m-1"/.test(h) && /미션 자동 진행 <b>켬<\/b>/.test(h), "미션 스위치(켬)");
  ok(/data-a="resumeOne" data-id="t-a1"/.test(h), "따로 끈 일 — 켜기 스위치");
  R.V.opsAct("opsmis", R.el({ "data-v": "mid/m-1" })); h = R.V.viewOpsBoard();
  eq(rows(h), ["t-a1", "t-a2"], "서버 미션으로 거르기");
  ok(/이 미션 전체 2개 중 <b>켠 일 1개<\/b> · 따로 끈 일 1개/.test(h) && /거르기 · 찾기와 상관없이 이 미션 전체 기준/.test(h), "요약 — 미션 전체 · 켠 일");
  R.V.opsSend("pauseMission", "m-1"); R.V.opsSend("pauseMission", "m-1"); await R.flush();
  const puts = R.log.filter(x => x[0] === "put");
  ok(puts.length === 1, "두 번 눌러도 한 번 " + JSON.stringify(R.log));
  const doc = R.DB[puts[0][1]];
  ok(doc.action === "pauseMission" && doc.itemId === "m-1" && doc.rev === "mr1" && doc.note === "" && typeof doc.at === "number", "계약 모양 " + JSON.stringify(doc));
  /* 맥이 받아 미션을 끔 — 개별 끔은 그대로 */
  const d2 = JSON.parse(JSON.stringify(d)); d2.items[0].missionPaused = d2.items[1].missionPaused = true; d2.items[0].missionRev = d2.items[1].missionRev = "mr2";
  R.V.opsSetBoard(d2); h = R.V.viewOpsBoard();
  ok(/data-a="resumeMission" data-id="m-1"/.test(h) && /미션이 꺼져 있어 모두 빠져요\(그중 따로 끈 일 1개는 미션을 켜도 꺼진 채\)/.test(h), "꺼진 미션 — 켜기 · 개별 끔 유지 안내");
  const a2 = R.V.opsDetail(R.S.ops.items.filter(x => x.id === "t-a2")[0], NOW);
  ok(/⏸ 미션 꺼짐/.test(a2) && /자동 진행에서 빠짐 — 미션 「서버 미션」 꺼짐 — 이 일 스위치는 켜 둔 채라 미션을 켜면 다시 들어가요/.test(a2) && /data-a="pauseOne"[^>]*>/.test(a2) && !/data-a="pauseOne"[^>]*disabled/.test(a2), "미션 꺼진 동안 — 까닭 · 이 일 스위치는 그대로 씀");
  /* 옛 실행기 판 — 미션 스위치 없음, 이 일 스위치만 */
  const R2 = rig({ doc: DOC({ caps: ["delegate", "itemPause"] }) }), h2 = R2.V.viewOpsBoard();
  ok(!/pauseMission/.test(h2) && /옛 판이라 미션째 끄고 켜기는 못 해요/.test(h2), "옛 실행기 — 미션 스위치 없음 · 까닭");
  const R3 = rig({ doc: DOC() }), h3 = R3.V.viewOpsBoard();
  ok(!/⚙ 자동 진행 설정/.test(h3), "더 옛 판(caps 없음) — 설정 칸 없음");
  ok(!/맡기기|맡긴 뒤|맡겨 진행|전체 멈춤/.test(h + h2 + h3 + a2), "옛 이름 없음");
});

t("10 검수 보완 — 새 판 허브 수(맞을 때만) · 옛 결산 미션 찾기 · 설정 안내 · 위치 중립 말", () => {
  /* ① 새 판 — 서버 미션 「1단계」 = 허브 「1단계」(가 일1 · 가 일2 둘 다 적힘) → 「허브 2개 중 판에 2개」 */
  const d = DOC({ caps: ["delegate", "itemPause", "missionPause"] });
  d.items.forEach(x => { x.missionId = ""; x.missionRev = ""; x.mission = ""; });
  Object.assign(d.items[0], { missionId: "m-1", missionRev: "mr1", mission: "1단계" });
  Object.assign(d.items[1], { missionId: "m-1", missionRev: "mr1", mission: "1단계" });
  Object.assign(d.items[2], { missionId: "m-3", missionRev: "mr1", mission: "서버만 미션" });
  const R = rig({ doc: d });
  const I = R.V.opsMisIdx();
  ok(I.byKey["mid/m-1"].total === 2 && I.of["t-a1"].key === "mid/m-1", "서버 소속 그대로 · 허브 수 2 " + JSON.stringify(I.byKey["mid/m-1"]));
  R.V.opsAct("opsmis", R.el({ "data-v": "mid/m-1" })); let h = R.V.viewOpsBoard();
  ok(/허브에 적힌 이 미션 태스크 2개 중 업무 판에 2개/.test(h) && !/태스크 0개/.test(h), "허브 두 건 다 있음 — 전체 대비 수");
  /* 허브에 없는 서버 미션 → 판 수만 */
  R.V.opsAct("opsmis", R.el({ "data-v": "mid/m-3" })); h = R.V.viewOpsBoard();
  ok(/이 미션 업무 판에 1개/.test(h) && !/허브에 적힌 이 미션 태스크/.test(h), "허브에 없는 미션 — 판 수만");
  /* 홈 자료 받기 전(불명) → 판 수만 */
  const Rw = rig({ doc: d, notReady: true });
  ok(Rw.V.opsMisIdx().byKey["mid/m-1"].total === 0, "홈 자료 전 — 허브 수 모름");
  Rw.V.opsAct("opsmis", Rw.el({ "data-v": "mid/m-1" })); h = Rw.V.viewOpsBoard();
  ok(/이 미션 업무 판에 2개/.test(h) && !/태스크 0개 중/.test(h), "불명 — 0개 중 안 씀");
  /* 오래된 허브 — 서버가 허브에 없는 일까지 그 미션에 넣음(하나라도 허브 밖) → 판 수만 */
  const d2 = JSON.parse(JSON.stringify(d)); Object.assign(d2.items[4], { missionId: "m-1", missionRev: "mr1", mission: "1단계" });
  const R2 = rig({ doc: d2 });
  ok(R2.V.opsMisIdx().byKey["mid/m-1"].total === 0 && R2.V.opsMisIdx().byKey["mid/m-1"].ids.length === 3, "허브 밖 일이 섞이면 모름");
  R2.V.opsAct("opsmis", R2.el({ "data-v": "mid/m-1" })); ok(/이 미션 업무 판에 3개/.test(R2.V.viewOpsBoard()), "오래된 허브 — 판 수만");
  /* 보관 여부가 서버 · 허브 다르면 모름 · 같은 허브 수라도 판이 더 많으면 모름(순수) */
  const ctx = Object.assign({ ready: true, server: true }, HOME);
  ok(M.slotOf({ id: "x", kind: "task", project: "가 프로젝트", title: "가 일1", missionId: "m-1", mission: "1단계", missionArchived: true }, ctx).total === 0, "보관 쪽이 다르면 0");
  ok(M.slotOf({ id: "x", kind: "task", project: "가 프로젝트", title: "가 옛일", missionId: "m-9", mission: "옛 미션", missionArchived: true }, ctx).total === 1, "보관 미션도 맞으면 수");
  const many = M.index([1, 2, 3].map(i => ({ id: "q" + i, kind: "task", project: "나 프로젝트", title: "나 일1", missionId: "m-5", mission: "1단계" })), ctx);
  ok(many.byKey["mid/m-5"].total === 0, "허브 1개인데 판에 3개 — 오래된 허브로 보고 0");
  /* ② 새 판이어도 옛 결산(미션 칸 없음)은 홈 허브로 미션을 찾는다 */
  const res = R.ctx.homeMisResolve;
  eq(res("가 프로젝트", "가 일3"), { mission: "2단계", archived: false }, "옛 결산 — 홈 허브 미션");
  eq(res("가", "가 옛일"), { mission: "옛 미션", archived: true }, "옛 결산 — 보관 미션");
  eq(res("가 프로젝트", "가 미션밖"), { mission: "", archived: false }, "미션 밖");
  ok(Rw.ctx.homeMisResolve("가 프로젝트", "가 일3") === null, "홈 자료 전 — 확인 중(null)");
  /* ③ 설정 안내 — 간결 · 평소 예약에서도 빠짐 · 5분 · 미션 우선 · 개별 끔 유지 */
  h = R.V.viewOpsBoard();
  ok(/<ul class="small ops-auto-rule">/.test(h) && /맥의 평소 예약 실행에서도 빠져요/.test(h) && /맥이 5분마다 확인해 반영해요/.test(h), "평소 예약 · 5분");
  ok(/<b>미션 끔이 먼저<\/b>/.test(h) && /다시 켜도 따로 끈 일은 꺼진 채예요/.test(h), "미션 우선 · 개별 끔 유지");
  /* 「나머지는 위 …」 — 위치 중립 */
  const R5 = rig(), I5 = R5.V.opsMisIdx();
  const src5 = src("src/home-ops-mis.js");
  ok(!/나머지는 위/.test(src5) && /나머지는 「미션」 고르기에서/.test(src5), "위치 중립 말 " + I5.list.length);
});

t("11 다른 프로젝트 미션을 바로 누름 — 프로젝트 거르기만 전체로 · 같은 프로젝트는 그대로 · 같은 이름 미션", () => {
  const R = rig(), I = R.V.opsMisIdx(), k1 = I.of["t-a1"].key, k2 = I.of["t-a3"].key, kb = I.of["t-b1"].key;
  const proj = (v) => R.V.opsChange({ getAttribute: (k) => (k === "data-opsp" ? "1" : null), value: v });
  proj("가 프로젝트");
  R.V.opsAct("opsmis", R.el({ "data-v": k1 }));
  ok(R.S.opsF.proj === "가 프로젝트" && R.S.opsF.mis === k1, "같은 프로젝트 미션 — 프로젝트 거르기 유지");
  eq(rows(R.V.viewOpsBoard()), ["t-a1"], "같은 프로젝트 미션 목록(프로젝트 거르기는 원래 값 그대로 — 짧은 이름 「가」 t-a2 는 예전처럼 빠짐)");
  R.V.opsChange({ getAttribute: (k) => (k === "data-opsm" ? "1" : null), value: k2 });
  ok(R.S.opsF.proj === "가 프로젝트" && R.S.opsF.mis === k2, "같은 프로젝트 안 다른 미션 고르기 — 유지");
  R.V.opsAct("opsmisclear", R.el({}));
  ok(R.S.opsF.proj === "가 프로젝트" && !R.S.opsF.mis && R.loc.hash === "#today/ops", "미션 풀기 — 프로젝트 거르기는 그대로");
  /* 위 미션 바로가기에서 나 프로젝트 「1단계」(같은 이름) — 예전엔 proj=가 가 남아 목록 0개 */
  R.V.opsAct("opsmis", R.el({ "data-v": kb }));
  ok(R.S.opsF.proj === "*" && R.S.opsF.mis === kb, "다른 프로젝트 미션 — 프로젝트 거르기만 전체로 " + JSON.stringify(R.S.opsF));
  const h = R.V.viewOpsBoard();
  eq(rows(h), ["t-b1"], "그 미션 업무가 보임");
  ok(h.indexOf('value="' + kb + '" selected') > 0, "미션 고르기 상자에 그 미션이 골라짐");
  ok(/허브에 적힌 이 미션 태스크 1개 중 업무 판에 1개/.test(h) && /나 프로젝트/.test(h), "요약도 그 미션");
  const sv = JSON.parse(R.LS["brainy-ops-f"]);
  ok(sv.proj === "*" && sv.mis === kb && R.loc.hash === "#today/ops/m/" + kb, "저장값 · 주소 " + JSON.stringify(sv) + " " + R.loc.hash);
  ok(!R.log.length, "명령 없음");
  /* 자동 진행 설정의 미션 단추(서버 미션 열쇠)도 같은 규칙 */
  const d = DOC({ caps: ["delegate", "itemPause", "missionPause"] });
  d.items.forEach(x => { x.missionId = ""; x.missionRev = ""; x.mission = ""; });
  Object.assign(d.items[0], { missionId: "m-1", missionRev: "mr1", mission: "1단계" });
  Object.assign(d.items[5], { missionId: "m-2", missionRev: "mr1", mission: "1단계" });
  const R2 = rig({ doc: d });
  R2.V.opsChange({ getAttribute: (k) => (k === "data-opsp" ? "1" : null), value: "가 프로젝트" });
  let h2 = R2.V.viewOpsBoard();
  ok(/data-act="opsmis" data-v="mid\/m-2"/.test(h2), "설정 칸에 다른 프로젝트 미션 단추");
  R2.V.opsAct("opsmis", R2.el({ "data-v": "mid/m-2" }));
  h2 = R2.V.viewOpsBoard();
  ok(R2.S.opsF.proj === "*" && R2.S.opsF.mis === "mid/m-2", "설정 칸 — 프로젝트 거르기 전체로");
  eq(rows(h2), ["t-b1"], "설정 칸 — 그 미션 업무");
  R2.V.opsAct("opsmis", R2.el({ "data-v": "mid/m-1" }));
  ok(R2.S.opsF.proj === "*" && R2.S.opsF.mis === "mid/m-1", "전체일 땐 그대로 전체");
});

/* 접힌 카드 소속 — 프로젝트 · 미션 · 태스크를 한글 표지로 따로, 오표시 없이 (2026-12-25 동욱 「어느 프로젝트 미션의 어느 태스크인지 구분이 안가」) */
t("12 카드 소속 표지 — 태스크 · 프로젝트 · 미션 한글 표지 · 전체 이름 · 허브/원래 이름 · 단독 · 보관 · 강의 · 점검 · 받는 중", () => {
  const B = O.norm(DOC(), BASE), ctx = Object.assign({ ready: true }, HOME), P = (id, c) => M.pathOf(O.itemOf(B, id), M.slotOf(O.itemOf(B, id), c || ctx));
  const row = (p, lb) => p.rows.filter(r => r.lb === lb)[0];
  let p = P("t-a1");
  ok(p.unit === "태스크" && row(p, "프로젝트").text === "가 프로젝트" && row(p, "프로젝트").note === "" && row(p, "미션").text === "🎯 1단계", "미션 안 태스크");
  p = P("t-a2"); ok(row(p, "프로젝트").text === "가 프로젝트" && row(p, "프로젝트").note === "업무 거르기 이름 「가」", "짧은 이름 — 프로젝트 탭 이름 + 업무 거르기 이름 같이");
  p = P("t-ao"); ok(/^🗄 옛 미션$/.test(row(p, "미션").text) && /보관한 미션/.test(row(p, "미션").note) && row(p, "미션").tone === "arch", "보관 미션");
  p = P("t-a4"); ok(row(p, "미션").text === "없음" && /안 적힌/.test(row(p, "미션").note) && !/미분류|독립/.test(JSON.stringify(p)), "프로젝트 안 미션 없음 — 독립 · 미분류로 안 적음");
  p = P("t-s"); ok(row(p, "프로젝트").text === "없음" && /독립 일/.test(row(p, "프로젝트").note) && row(p, "미션").text === "없음", "독립 일");
  p = P("c-1"); ok(p.unit === "강의" && !p.rows.length, "프로젝트 모르는 강의(옛 판) — 「강의」 표지 한 번 · 같은 이름 줄 없음(2026-12-25 첨부 중복)");
  p = P("p-c"); ok(p.unit === "프로젝트 점검" && /미분류/.test(row(p, "프로젝트").note) && row(p, "프로젝트").text === "다 프로젝트", "홈에 없는 프로젝트 — 미분류 + 원래 이름");
  const hub = Object.assign({}, HOME, { projOf: (r) => r === "다 프로젝트" ? "다 프로젝트" : HOME.projOf(r) });
  p = P("p-c", Object.assign({ ready: true }, hub)); ok(p.unit === "프로젝트 점검" && row(p, "미션").text === "해당 없음" && /점검/.test(row(p, "미션").note), "프로젝트 점검 — 미션 밖");
  p = P("t-a1", Object.assign({}, HOME, { ready: false })); ok(row(p, "미션").text === "확인 중" && row(p, "미션").tone === "wait" && !/없음/.test(row(p, "미션").text), "받는 중 — 없다고 단정 안 함");
  p = M.pathOf({ kind: "task", project: "가", title: "x" }, null); ok(row(p, "프로젝트").text === "가" && row(p, "미션").text === "확인 중", "자리 없음");
  /* 새 판(서버 소속) — 홈 자료 늦게 와도 서버 소속 그대로, 거르기 이름 덧말은 홈 이름과 다를 때만 */
  const sv = Object.assign({ ready: false, server: true }, HOME), x = { id: "s1", kind: "task", project: "가", title: "가 일1", missionId: "m-1", mission: "서버 미션" };
  p = M.pathOf(x, M.slotOf(x, sv)); ok(row(p, "프로젝트").text === "가" && row(p, "미션").text === "🎯 서버 미션", "새 판 받는 중 — 원래 이름 그대로");
  p = M.pathOf(x, M.slotOf(x, Object.assign({}, sv, { ready: true }))); ok(row(p, "프로젝트").text === "가 프로젝트" && /「가」/.test(row(p, "프로젝트").note), "새 판 홈 자료 받은 뒤 — 프로젝트 탭 이름 + 원래 이름");
});
t("13 카드 그리기 — 접힌 줄에 한글 표지 · 전체 이름(자르지 않음) · 긴 이름 · 이스케이프 · 열어도 그대로", () => {
  const long = "아주 긴 프로젝트 이름 " + "가".repeat(60), lt = "긴 태스크 이름 " + "다".repeat(50) + " <i>y</i>", lm = "아주 긴 미션 이름 <b>x</b> " + "나".repeat(60);
  const BODYL = Object.assign({}, BODY); BODYL[long] = "## 미션\n### " + lm + "\n- [[T-" + lt + "]]\n";
  const HL = Object.assign({}, HOME, { projOf: (r) => r === long ? long : HOME.projOf(r), missions: (n) => MISSION.parse(BODYL[n] || "", tkey) });
  const doc = DOC(); doc.items.push(it("t-long", "review", { title: lt, project: long }));
  const R = rig({ doc, home: HL });
  const h = R.V.viewOpsBoard(), li = (id) => { const m = new RegExp('<li class="ops-row[^"]*" id="ops-i-' + id + '">[\\s\\S]*?</li>').exec(h); return m ? m[0] : ""; };
  const L = li("t-long");
  ok(L && /<span class="ops-ul">태스크<\/span><b>긴 태스크 이름 /.test(L) && L.indexOf(long) > 0 && L.indexOf("나".repeat(60)) > 0 && L.indexOf("다".repeat(50)) > 0, "태스크 · 프로젝트 · 미션 이름 전체가 줄에 들어 있음(…로 자르지 않음)");
  ok(!/<b>x<\/b>|<i>y<\/i>/.test(L) && /&lt;b&gt;x&lt;\/b&gt;/.test(L), "이름 속 태그는 글자로");
  const a1 = li("t-a1");
  ok(/ops-pl">프로젝트<\/span><span class="ops-pv">가 프로젝트/.test(a1) && /ops-pl">미션<\/span><span class="ops-pv">🎯 1단계/.test(a1) && !/ops-sub">[^<]*가 프로젝트/.test(a1), "한 줄 이어 붙이기 대신 표지 줄");
  const cs = li("c-1"), so = li("t-s"), no = li("t-a4");
  ok(/<span class="ops-ul">강의<\/span><b>가상 강의<\/b>/.test(cs) && !/강의 실습|강의 · 가상/.test(cs) && !/ops-pl">/.test(cs), "옛 판 강의 줄 — 「강의」 표지 한 번 + 강의 이름만(「강의 실습 / 강의 · 이름 / 강의 이름」 중복 없음)");
  ok(/ops-pv">없음<span class="ops-pn"> · 프로젝트에 속하지 않은 독립 일/.test(so), "독립 일 줄");
  ok(/ops-pr t-none"><span class="ops-pl">미션<\/span><span class="ops-pv">없음<span class="ops-pn"> · 이 프로젝트의 어느 미션에도 안 적힌 일/.test(no), "미션 없음 줄");
  R.V.opsAct("opsopen", R.el({ "data-id": "t-a1" }));
  ok(/ops-pl">미션<\/span><span class="ops-pv">🎯 1단계/.test(li("t-a1")), "줄을 열어도 소속 줄 그대로");
  const css = fs.readFileSync(path.join(ROOT, "src", "home-ops.css"), "utf8"), pv = /\.ops-pv\s*\{[^}]*\}/.exec(css);
  ok(pv && /overflow-wrap:\s*anywhere/.test(pv[0]) && !/nowrap|ellipsis/.test(pv[0]), "소속 이름 칸은 줄바꿈(말줄임 없음)");
});

/* 카드 소속 — 실제 상위 프로젝트(L3)가 확인될 때만 「상위 › 허브」 한 줄 (2026-12-25 검수 보완: 허브명만 보여 상위 프로젝트가 빠짐) */
t("14 카드 소속 상위 프로젝트 — 상위 › 허브 · 같은 이름 한 번 · 옛 L3 · 자료 없음 · 단독 · 강의 · 미분류에는 안 붙임", () => {
  const B = O.norm(DOC(), BASE), ctx = Object.assign({ ready: true }, HOME), P = (id, up) => M.pathOf(O.itemOf(B, id), M.slotOf(O.itemOf(B, id), ctx), up);
  const row = (p, lb) => p.rows.filter(r => r.lb === lb)[0];
  const UP = (n) => ({ "가 프로젝트": "프로젝트 학습", "나 프로젝트": "나 프로젝트" })[n] || "";
  ok(row(P("t-a1", UP), "프로젝트").text === "프로젝트 학습 › 가 프로젝트", "상위 › 허브 둘 다 읽힘");
  ok(row(P("t-ao", UP), "프로젝트").text === "프로젝트 학습 › 가 프로젝트" && row(P("t-a4", UP), "프로젝트").text === "프로젝트 학습 › 가 프로젝트", "보관 미션 · 미션 없음도 같은 소속");
  ok(row(P("t-b1", UP), "프로젝트").text === "나 프로젝트", "상위 이름이 허브와 같으면 한 번만");
  ok(row(P("t-a1"), "프로젝트").text === "가 프로젝트" && row(P("t-a1", () => ""), "프로젝트").text === "가 프로젝트", "자료 없음 — 현재처럼");
  ok(row(P("t-s", () => "허위"), "프로젝트").text === "없음" && !row(P("c-1", () => "허위"), "프로젝트") && row(P("p-c", () => "허위"), "프로젝트").text === "다 프로젝트", "독립 · 강의 · 미분류에 허위 소속 없음");
  /* 화면 — 홈 l3Name + L3.info(지금 목록에 있는 앵커만) */
  const R = rig(), D = { list: [{ key: "프로젝트 학습" }], hubs: { "가 프로젝트": "프로젝트 학습" } };
  let cur = "프로젝트 학습";
  R.ctx.S.main.l3 = D; R.ctx.l3Name = (n) => n === "가 프로젝트" ? cur : "";
  R.ctx.L3 = { data: (m) => m && m.l3 || null, info: (d, k) => d.list.filter(x => x.key === k)[0] || null };
  const li = (id) => { const m = new RegExp('<li class="ops-row[^"]*" id="ops-i-' + id + '">[\\s\\S]*?</li>').exec(R.V.viewOpsBoard()); return m ? m[0] : ""; };
  ok(/ops-pv">프로젝트 학습 › 가 프로젝트/.test(li("t-a1")), "줄에 상위 › 허브");
  cur = "옛 L3"; ok(/ops-pv">가 프로젝트/.test(li("t-a1")) && !/옛 L3/.test(li("t-a1")), "옛 L3(목록에 없음)는 안 붙임");
});

/* 강의 = 미션 (2026-12-25)
   실행기 새 판: kind course · project = 실제 프로젝트 · 미션 칸 · title = 강의 이름 → 태스크와 같이 프로젝트 → 미션. 홈 허브만 있으면 강의 지도 링크로 미션을 찾는다. */
t("15 강의 미션 — 허브 강의 지도 링크로 미션 · 서버 미션 그대로 · 「강의」 표지 한 번 · 이름 짐작 없음", () => {
  const BODYC = Object.assign({}, BODY); BODYC["가 프로젝트"] = (BODY["가 프로젝트"] || "") + "\n## 미션\n### 가상 강의 마스터하기\n[[C-가상 강의 수강·실습 분류|강의 지도]]\n### 빈 강의 마스터하기\n[[C-빈 강의 수강·실습 분류|강의 지도]]\n";
  const MS = (n) => MISSION.parse(BODYC[n] || "", tkey);
  ok(MS("가 프로젝트").filter(m => m.course === "가상 강의").length === 1 && MS("가 프로젝트").filter(m => m.course === "빈 강의").length === 1, "허브 미션 읽기 — course 칸");
  const H = Object.assign({ ready: true }, HOME, { missions: MS });
  const c = { id: "c-n", kind: "course", project: "가 프로젝트", title: "가상 강의" }, s = M.slotOf(c, H);
  ok(s.cat === "proj" && s.kind === "mission" && s.name === "가상 강의 마스터하기" && s.groupLabel === "가 프로젝트", "새 판(허브) — 강의 지도 링크가 그 강의인 미션");
  const old = M.slotOf(Object.assign({}, c, { title: "강의 · 가상  강의" }), H);
  ok(old.kind === "mission" && old.name === "가상 강의 마스터하기", "옛 제목 앞머리 · 띄어쓰기 달라도 같은 강의");
  ok(M.slotOf(Object.assign({}, c, { title: "가상" }), H).kind === "none", "비슷한 이름으로 짐작하지 않음 — 미션 없이");
  ok(M.slotOf(c, Object.assign({}, H, { ready: false })).kind === "course", "홈 자료 받기 전 — 강의 묶음(받는 중으로 미션을 단정하지 않음)");
  const sv = Object.assign({}, H, { server: true }), cs = Object.assign({}, c, { missionId: "m-c1", mission: "서버 강의 미션", missionRev: "r1" });
  const ss = M.slotOf(cs, sv);
  ok(ss.kind === "mission" && ss.name === "서버 강의 미션" && ss.key === M.key("mid", "m-c1"), "새 판(서버) — 서버 미션 그대로");
  ok(M.slotOf(cs, Object.assign({}, sv, { ready: false })).kind === "mission", "서버 미션은 홈 자료 전에도");
  ok(M.slotOf(c, sv).kind === "none", "서버 판인데 미션 칸 없는 강의 — 프로젝트 안 미션 없이(짐작 없음)");
  const P = M.pathOf(c, s), row = (lb) => P.rows.filter(r => r.lb === lb)[0];
  ok(P.unit === "강의" && row("프로젝트").text === "가 프로젝트" && row("미션").text === "🎯 가상 강의 마스터하기" && !row("강의"), "표지 — 「강의」 한 번 · 프로젝트 · 미션 줄");
  ok(M.courseName({ kind: "course", title: "강의 · 편집자동화" }) === "편집자동화" && M.courseName({ kind: "task", title: "강의 · 그대로" }) === "강의 · 그대로", "옛 제목 앞머리만 뗌(태스크 제목은 그대로)");
  /* 그리기 — 같은 판에 강의 · 태스크가 같은 미션 고르기에 함께 */
  const doc = DOC(); doc.items.push(it("c-n", "review", { title: "강의 · 가상 강의", project: "가 프로젝트", kind: "course", summary: "실습 결과" }));
  const R = rig({ doc, home: Object.assign({}, HOME, { missions: MS }) });
  const h = R.V.viewOpsBoard(), m = new RegExp('<li class="ops-row[^"]*" id="ops-i-c-n">[\\s\\S]*?</li>').exec(h), L = m ? m[0] : "";
  ok(/<span class="ops-ul">강의<\/span><b>가상 강의<\/b>/.test(L) && (L.match(/강의/g) || []).length === 3 && /ops-pl">미션<\/span><span class="ops-pv">🎯 가상 강의 마스터하기/.test(L), "줄 — 「강의」 표지 · 강의 이름 · 미션 이름(강의 세 번은 표지 · 이름 · 미션 이름 안)");
  ok(/🎯 가상 강의 마스터하기 \(1\)/.test(h), "미션 고르기에 강의 미션");
});

t("16 위 머리 짧게(2026-12-27) — 지금 상태 한 칸 · 경고만 보임 · ⚙ 설정 · 기록 · 안내 한 줄 접기(폰은 목록 아래 · 넓은 화면은 위) · 범위 · 명령", () => {
  const d = DOC({ caps: ["delegate", "itemPause"], paused: true, delegate: { on: false, end: "", made: 1, status: "가상 끝난 상태 글" }, acks: { "c-old": { ok: true, message: "" } } });
  d.items[0].delegate = { kind: "decide", handoff: "가상 결정", did: "가상 한 일" };
  const R = rig({ doc: d });
  R.S.opsCmds = [{ id: "c-old", action: "pause", itemId: "", rev: "", note: "", at: Date.now() - 600000 }, { id: "c-new", action: "delegate", itemId: "", rev: "", note: "", at: Date.now() - 1000 }];
  const cut = (h) => { const i = [h.indexOf('<section class="ops-mis'), h.indexOf('id="ops-lanes"')].filter(n => n >= 0); return h.slice(0, Math.min.apply(null, i)); };
  let h = R.V.viewOpsBoard(), top = cut(h), L = h.indexOf('id="ops-list"');
  ok(/<section class="ops-dg ops-now paused" aria-label="자동 진행 현황">/.test(top) && /⏸ 전체 일시정지<\/b> <span class="small muted">새 일 시작 안 함/.test(top) && /■ 자동 진행 끝/.test(top) && /넘긴 일 1 /.test(top), "지금 상태 한 칸 — 일시정지 · 자동 진행 · 넘긴 일 접기");
  const nowSec = /<section class="ops-dg ops-now[\s\S]*?<\/section>/.exec(top)[0], nowTxt = nowSec.replace(/<div class="fbody">[\s\S]*?<\/div><\/div>/g, "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
  ok(nowTxt.length <= 100 && !/초안 1|멈췄어요|전 시작/.test(nowTxt), "지금 상태 글 100자 안 · 끝난 자동 진행 수 · 까닭 · 시각은 위에 없음 (" + nowTxt.length + ") " + nowTxt);
  ok(!/⚙ 설정 · 기록 · 안내/.test(top) && !/가상 끝난 상태 글/.test(top) && !/자동 진행으로 한 일/.test(top) && !/⚙ 자동 진행 설정/.test(top), "폰 위 머리엔 설정 · 한 일 · 끝난 상태 글 없음");
  ok(/맥이 받기를 기다리는 중/.test(top) && !/맥이 접수해 반영했어요/.test(top), "처리 중 명령은 위 · 끝난 명령은 위에 없음");
  const M = h.indexOf("⚙ 설정 · 기록 · 안내");
  ok(L > 0 && M > L && h.indexOf("■ 끝났어요") > L && h.indexOf("초안 1") > L && h.indexOf("가상 끝난 상태 글") > L && h.indexOf("자동 진행으로 한 일 1") > L && h.indexOf("맥이 접수해 반영했어요") > L && h.indexOf("⚙ 자동 진행 설정") > L, "폰 — 접기는 목록 아래, 안에 끝난 상태 글 · 한 일 · 끝난 명령 · 설정");
  ok(/⚙ 설정 · 기록 · 안내 <span class="small muted">켠 일 10 \/ 10 · 한 일 1 · 명령 1 · 안내 2<\/span>/.test(h) && h.indexOf("맥은 바뀐 게 있을 때만") > L, "접힌 머리에 수(안내 = 끝난 상태 글 · 오래된 판 안내) " + (/⚙ 설정 · 기록 · 안내 <span[^>]*>[^<]*/.exec(h) || [""])[0]);
  R.ctx.matchMedia = () => ({ matches: true, addEventListener() {} });
  h = R.V.viewOpsBoard(); top = cut(h);
  ok(/⚙ 설정 · 기록 · 안내/.test(top) && (h.match(/⚙ 설정 · 기록 · 안내/g) || []).length === 1, "넓은 화면 — 접기는 위 머리에 한 번");
  R.ctx.matchMedia = () => ({ matches: false, addEventListener() {} });
  R.S.readOnly = true; top = cut(R.V.viewOpsBoard()); R.S.readOnly = false;
  ok(/<ul class="ops-warns" role="status"><li>이 계정은 보기만 할 수 있어요\.<\/li>/.test(top), "단추가 꺼진 까닭은 접지 않고 위에");
  const k1 = R.V.opsMisIdx().of["t-a1"].key; R.V.opsAct("opsmis", R.el({ "data-v": k1 })); top = cut(R.V.viewOpsBoard());
  ok(/🔎 고른 미션 2개만 보는 중/.test(top) && !/미션 「1단계」/.test(/<section class="ops-dg ops-now[\s\S]*?<\/section>/.exec(top)[0]) && /위 단추는 판 전체/.test(top), "고른 범위 · 판 전체 단추 기준을 위에 한 줄로 · 미션 이름은 상태 칸에 다시 안 씀");
  R.V.opsAct("opsmisclear", R.el({})); R.S.opsF.q = "가 일"; top = cut(R.V.viewOpsBoard()); R.S.opsF.q = "";
  ok(/🔎 <b>[^<]+<\/b> \d+개만 보는 중/.test(top), "미션 아닌 범위(찾기)는 이름을 위에");
  /* 실패 · 거절 명령은 오래돼도 숨기지 않음 — 가장 최근 실패는 위(24시간 · 3일이 지나도), 더 오래된 실패는 접기 안 */
  const d2 = DOC({ caps: ["delegate", "itemPause"], acks: { "c-f1": { ok: false, message: "가상 거절 하나" }, "c-f2": { ok: false, message: "가상 거절 둘" }, "c-ok": { ok: true, message: "" } } });
  const F = rig({ doc: d2 }), DAY = 24 * 3600000;
  F.S.opsCmds = [{ id: "c-f1", action: "pause", itemId: "", rev: "", note: "", at: Date.now() - 5 * DAY }, { id: "c-f2", action: "resume", itemId: "", rev: "", note: "", at: Date.now() - 2 * DAY }, { id: "c-ok", action: "pause", itemId: "", rev: "", note: "", at: Date.now() - DAY - 1000 }];
  const fh = F.V.viewOpsBoard(), ftop = cut(fh), fL = fh.indexOf('id="ops-list"');
  ok(/가상 거절 둘/.test(ftop) && !/가상 거절 하나/.test(ftop), "가장 최근 실패(이틀 전)는 위에 " + (ftop.match(/<ul class="ops-cmds"[\s\S]*?<\/ul>/) || [""])[0].slice(0, 300));
  ok(fh.indexOf("가상 거절 하나") > fL, "닷새 전 실패도 접기 안에 남음");
  /* 고른 미션 요약 — 이름 · 프로젝트 · 풀기만 보이고 수 · 허브 · 자동 진행은 「미션 상세 · 설정」 접기 안, 오류 · 미션 꺼짐은 접지 않음 */
  const d3 = DOC({ caps: ["delegate", "itemPause", "missionPause"] });
  d3.items.forEach(x => { x.missionId = ""; x.missionRev = ""; x.mission = ""; });
  Object.assign(d3.items[0], { missionId: "m-1", missionRev: "mr1", mission: "1단계", missionPaused: true, state: "error" }); Object.assign(d3.items[1], { missionId: "m-1", missionRev: "mr1", mission: "1단계", missionPaused: true });
  const Q = rig({ doc: d3 }); Q.V.opsAct("opsmis", Q.el({ "data-v": "mid/m-1" }));
  const qh = Q.V.viewOpsBoard(), mis = /<section class="ops-mis on"[\s\S]*?<\/section>/.exec(qh)[0], vis = mis.replace(/<div class="fbody">[\s\S]*<\/div><\/div><\/div>/, "");
  ok(/미션 거르기 풀기/.test(vis) && /🎯 미션 「1단계」/.test(vis) && /미션 상세 · 설정/.test(vis) && /data-k="opsMisMore:mid\/m-1"/.test(vis) && !/class="fold[^"]* open"[^>]*><button[^>]*data-k="opsMisMore/.test(mis), "이름 · 프로젝트 · 풀기 · 접힌 상세");
  ok(!/허브에 적힌|이 미션 전체 \d+개 중|아래 네 칸/.test(vis) && /허브에 적힌|이 미션 업무 판에/.test(mis) && /이 미션 전체 2개 중/.test(mis), "허브 수 · 자동 진행 · 안내는 접기 안 " + vis.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").slice(0, 200));
  ok(/⚠ 오류 <span class="num">1/.test(vis) && /⏸ 미션 자동 진행 꺼짐/.test(vis), "오류 · 미션 꺼짐은 접지 않음");
  const P = rig({}), ph = P.V.viewOpsBoard();
  ok(!/class="ops-dg/.test(ph) && /⚙ 설정 · 기록 · 안내/.test(ph), "멈춤 · 자동 진행 · 거르기 없으면 상태 칸 없음 · 접기는 남음");
});

(async () => {
  for (const [name, fn] of AQ) { try { await fn(); pass++; console.log("✓ " + name); } catch (e) { fail++; console.log("✗ " + name + "\n   " + e.message); } }
  console.log(`\n${pass}/${pass + fail} 통과`);
  process.exit(fail ? 1 : 0);
})();
