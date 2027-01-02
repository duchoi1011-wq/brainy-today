#!/usr/bin/env node
/* 지금 할 한 가지(src/next-one.js NX) 회귀 확인 — 꾸민 자료만(실제 볼트 · 기록 없음), 바깥 연결 · 돈 드는 호출 없음.
   1 규칙만(브라우저 없이) — A 가 먼저 · B · 진행 프로젝트의 다음 일 · 근거 없음은 원래 순서 · C·D·보류·끝·선행 조건 빠짐 · 내 차례 · 하는 중 · 오늘 계획 순서 · 분야 이름으로 더 얹지 않음
   2 프로젝트 작업실 「오늘 할 태스크」 — A → 진행 → 프로젝트 다음 걸음, C · 보류 · 근거 없는 일 빠짐
   3 광고 실습 「오늘 할 과」 — A 로 정한 과가 먼저 + 커리큘럼 순서 링크, 안 열린 과는 A 여도 건너뜀, C 로 정한 과 건너뜀, 다 C 면 원래 순서
   4 강의 실습 — A 로 정한 태스크가 「지금 태스크」 · #task/<이름> 은 그 칸으로 · 없는 이름은 「지금」 + 알림
   5 검수 재현 ① — A 보류(오늘 계획에도) · B 할일 · D 진행 → 작업실 · 광고 · 강의 모두 B, 오늘 계획에서 체크한 일은 다시 안 뜸
   6 검수 재현 ③ — 칸 없는 A 과제가 관련 없는 D 과제 칸과 묶이지 않음 · #task 직접 열기 · 끝난 칸 · 깨진 열쇠 · 연결 없는 강의 원래 순서
   돌리기: python3 build.py && node tests/nx/run.mjs        (한 가지만: node tests/nx/run.mjs 3) */
import http from "node:http";
import vm from "node:vm";
import { readFileSync, existsSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const ONLY = process.argv[2] || "";
const results = [];
const ok = (c, m) => { if (!c) throw new Error(m); };
const pad = n => String(n).padStart(2, "0"), ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const NOW = new Date(), TODAY = ymd(NOW), dayAt = n => ymd(new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate() + n));
let logs = [];
async function test(no, name, fn) {
  if (ONLY && ONLY !== String(no)) return;
  logs.length = 0;
  try { await fn(); if (logs.length) throw new Error("콘솔 오류: " + logs.slice(0, 4).join(" / ")); results.push([no, "통과"]); console.log(`✓ ${no}. ${name}`); }
  catch (e) { results.push([no, "실패"]); console.log(`✗ ${no}. ${name}\n   ${e.message}${logs.length ? "\n   콘솔: " + logs.slice(0, 5).join(" / ") : ""}`); }
}

/* ---------- 1 규칙만 ---------- */
const box = { module: { exports: {} } }; vm.createContext(box);
vm.runInContext(readFileSync(join(ROOT, "src", "next-one.js"), "utf8"), box);
const NX = box.module.exports;
await test(1, "규칙 — 순서 · 빼는 것 · 근거 없으면 원래 순서", async () => {
  const keys = r => r.map(x => x.it.key).join(",");
  const items = [
    { key: "none", st: "todo", ord: 0 },                                         // 근거 없음 → 6
    { key: "projNext", st: "todo", proj: "P", next: "다음 걸음", ord: 1 },          // 5
    { key: "projDoing", st: "doing", proj: "P", ord: 2 },                        // 5, 진행이 먼저
    { key: "B", st: "todo", prio: "B", ord: 3 },                                 // 4
    { key: "Atodo", st: "todo", prio: "A", ord: 4 },                             // 3
    { key: "Adoing", st: "doing", prio: "A", ord: 5 },                           // 3, 진행이 먼저
    { key: "C", st: "doing", prio: "C", proj: "P", ord: 6 },                     // 빠짐
    { key: "D", st: "todo", prio: "D", ord: 7 },                                 // 빠짐
    { key: "hold", st: "hold", prio: "A", ord: 8 },                              // 빠짐
    { key: "done", st: "done", prio: "A", ord: 9 },                              // 빠짐
    { key: "block", st: "todo", prio: "A", block: "선행", ord: 10 },               // 빠짐
    { key: "projDue", st: "todo", proj: "P", due: dayAt(-1), ord: 11 },          // 5, 기한 지남이 다음 걸음보다 먼저
    { key: "projFar", st: "todo", proj: "P", due: dayAt(20), ord: 12 }           // 근거 약함(먼 기한 · 다음 걸음 없음) → 6
  ];
  const r = NX.rank(items, { today: TODAY });
  ok(keys(r) === "Adoing,Atodo,B,projDoing,projDue,projNext,none,projFar", "순서: " + keys(r));
  ok(r.find(x => x.it.key === "projDue").facts.includes("1일 지남"), "기한 글: " + JSON.stringify(r.find(x => x.it.key === "projDue").facts));
  /* 근거 있는 일이 없으면 strong 아님 → 화면은 원래 순서 */
  const weak = NX.pick([{ key: "x", st: "todo", ord: 0 }, { key: "y", st: "todo", proj: "P", ord: 1 }], { today: TODAY });
  ok(weak && !weak.strong && weak.it.key === "x", "근거 없음: " + JSON.stringify(weak));
  /* 내 차례 · 하는 중 · 오늘 계획(쓴 순서) — C 여도 내 차례는 남고, 보류 · C · D · 선행 조건 · 오늘 체크한 일은 계획 줄이어도 빠짐(검수 ①②) */
  const r2 = NX.rank([{ key: "A", st: "todo", prio: "A" }, { key: "plan2", st: "todo", plan: 1 }, { key: "plan1", st: "todo", plan: 0, prio: "D" }, { key: "planHold", st: "hold", plan: 2 },
    { key: "planLock", st: "todo", plan: 3, block: "lock" }, { key: "planDay", st: "todo", plan: 4, today: true },
    { key: "run", st: "todo", run: true }, { key: "mineC", st: "todo", mine: true, prio: "C" }, { key: "runHold", st: "hold", run: true }], { today: TODAY });
  ok(keys(r2) === "mineC,run,runHold,plan2,A", "앞 칸 순서: " + keys(r2));
  /* 검수 재현 ① — A 보류(오늘 계획에도 남음) · B 할일 · D 진행 → B */
  const r4 = NX.pick([{ key: "Ahold", st: "hold", prio: "A", plan: 0 }, { key: "Btodo", st: "todo", prio: "B" }, { key: "Ddoing", st: "doing", prio: "D", proj: "P" }], { today: TODAY });
  ok(r4 && r4.it.key === "Btodo" && r4.strong, "A 보류 · B · D 진행: " + JSON.stringify(r4 && r4.it));
  ok(NX.pick([{ key: "Aday", st: "todo", prio: "A", today: true }, { key: "B", st: "todo", prio: "B" }], { today: TODAY }).it.key === "B", "오늘 체크한 A 가 다시 뜸");
  /* 오늘 계획에서 체크한 줄 → 태스크 열쇠 (날짜가 오늘인 live 만 · T- 뗌) */
  const pd = NX.planDoneKeys({ live: { date: TODAY, plan: [{ text: "x", task: "T-한 일", done: true }, { text: "y", task: "T-안 한 일", done: false }, { text: "z", done: true }] } }, TODAY);
  ok(JSON.stringify(pd) === JSON.stringify({ "한 일": 1 }), "오늘 체크: " + JSON.stringify(pd));
  ok(!Object.keys(NX.planDoneKeys({ live: { date: dayAt(-1), plan: [{ task: "T-어제", done: true }] } }, TODAY)).length, "어제 체크가 오늘에 섞임");
  /* 광고 과 선행 조건 — 광고 실습 adLocked 와 같은 규칙(채널 과 · 할일 · 공통 기반에 안 끝난 과) */
  const ad = (b1, ch1) => ({ plan: { channels: { nv: {} }, order: { channels: ["nv"] }, tracks: [{ id: "base" }, { id: "nv" }] }, tasks: [{ id: "1-1", track: "base", status: b1 }, { id: "1-3", track: "nv", status: ch1 }] });
  ok(NX.adLockIn(ad("할일", "할일"), "1-3") && !NX.adLockIn(ad("완료", "할일"), "1-3") && !NX.adLockIn(ad("할일", "진행"), "1-3") && !NX.adLockIn(ad("할일", "할일"), "1-1") && !NX.adLockIn(ad("할일", "할일"), "없음"), "광고 잠김 규칙");
  /* 학습 앱 같은 순위 안 순서(linkTier, 2026-12-19) — 이어진 태스크 중 A → 3 · B → 4, C · D · 없음 · A~D 못 읽음 → 9 */
  const P = { p: { "앱 만들기": "A", "광고 점검": "B", "뒤로 둔 일": "D" } };
  ok(NX.linkTier(P, ["T-광고 점검", "T-앱 만들기"]) === 3 && NX.linkTier(P, ["T-광고 점검"]) === 4, "linkTier A · B");
  ok(NX.linkTier(P, ["T-뒤로 둔 일"]) === 9 && NX.linkTier(P, []) === 9 && NX.linkTier(P, undefined) === 9 && NX.linkTier(null, ["T-앱 만들기"]) === 9, "linkTier 근거 없음 → 9");
  ok(NX.linkTier(P, "T-앱 만들기") === 3 && NX.linkTier(P, null) === 9 && NX.linkTier(P, { x: 1 }) === 9, "linkTier 옛 자료(글자 하나 · null · 다른 모양)도 안 깨짐");
  /* 분야 이름으로 더 얹지 않음 — 프로젝트 이름만 다른 두 일은 원래 순서 그대로 */
  const r3 = NX.rank([{ key: "health", st: "todo", proj: "건강", next: "n", ord: 0 }, { key: "biz", st: "todo", proj: "사업 매출", next: "n", ord: 1 }], { today: TODAY });
  ok(keys(r3) === "health,biz", "이름 우대: " + keys(r3));
  ok(NX.key("T-이름  두 칸 ") === "이름 두 칸" && NX.prioOf({ p: { "이름 두 칸": "B" } }, "T-이름 두 칸") === "B" && NX.prioOf({ p: { x: "Z" } }, "x") === "", "열쇠 · 중요도 읽기");
});

/* ---------- 2~4 실제 조립한 앱 ---------- */
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const server = http.createServer((q, s) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  const f = join(ROOT, p);
  if (!f.startsWith(ROOT) || !existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream", "cache-control": "no-store" }); s.end(readFileSync(f));
});
const crit = (t, box, done = false) => ({ t, box, done });
const SEED = {
  "marks/prio": { p: { "A로 정한 일": "A", "C로 정한 진행 일": "C", "과 1-2": "A", "과 1-3": "A", "강의가 태스크 둘": "A" }, app: {}, at: {} },
  "pw.data/main": { updatedAt: TODAY + "T06:00:00+09:00", today: { date: TODAY, plan: [] },
    projects: [{ name: "가 프로젝트", tier: "핵심", status: "진행", deliverable: "산출물" }],
    tasks: [
      { key: "a1", name: "진행 일", project: "가 프로젝트", status: "진행", due: "", crit: [crit("첫 기준", 0)], log: [], archived: false },
      { key: "a2", name: "A로 정한 일", project: "", status: "할일", due: "", crit: [], log: [], archived: false },
      { key: "a3", name: "C로 정한 진행 일", project: "가 프로젝트", status: "진행", due: "", crit: [], log: [], archived: false },
      { key: "a4", name: "다음 걸음 있는 일", project: "가 프로젝트", status: "할일", due: "", crit: [crit("자료 모으기", 0)], log: [], archived: false },
      { key: "a5", name: "근거 없는 일", project: "", status: "할일", due: "", crit: [], log: [], archived: false },
      { key: "a6", name: "보류 일", project: "가 프로젝트", status: "보류", due: TODAY, crit: [], log: [], archived: false }
    ] },
  "ad.data/main": {
    plan: { title: "광고 실습", subtitle: "테스트", channels: { nv: { short: "검색", name: "검색 광고" } }, order: { products: ["p1"], channels: ["nv"] },
      products: { p1: { name: "상품1", full: "상품 하나", goal: "목표", metric: "지표" } }, weeks: [{ week: 1, label: "첫 주" }, { week: 2, label: "둘째 주" }],
      tracks: [{ id: "base", name: "공통 기반" }, { id: "nv", name: "검색" }], principles: [], budgetShare: { note: "", p1: {} }, glossary: [], metrics: [], metricSlots: [], learningLinks: [], boards: [], tools: [] },
    tasks: [
      { id: "1-1", title: "T-과 1-1", week: 1, track: "base", products: ["p1"], status: "할일", crit: [], exists: true, estimate: "1시간" },
      { id: "1-3", title: "T-과 1-3", week: 1, track: "nv", products: ["p1"], status: "할일", crit: [], exists: true, estimate: "1시간" },
      { id: "1-2", title: "T-과 1-2", week: 2, track: "base", products: ["p1"], status: "할일", crit: [], exists: true, estimate: "1시간" }
    ], at: TODAY + "T00:00:00Z" },
  "cr.data/main": { at: TODAY + "T00:00:00Z", courses: [{ id: "cA", name: "강의가", full: "", map: "3_Action/33_카드/C-강의가 수강·실습 분류.md", note: "", study: [], listen: [],
    parts: [{ name: "Part 1", no: 1, note: "", cells: [{ key: "s1", title: "1-1 첫 칸", code: "1-1", part: 1, desc: "첫 칸 설명", st: "todo", line: 1 }, { key: "s2", title: "1-2 둘째 칸", code: "1-2", part: 1, desc: "둘째 칸 설명", st: "todo", line: 2 }] }],
    tasks: [
      { name: "T-강의가 태스크 하나", status: "진행", due: "", estimate: "", updated: "", ask: [], crit: [{ text: "1-1 첫 칸 하기", done: false, cell: "s1", box: 0 }] },
      { name: "T-강의가 태스크 둘", status: "할일", due: "", estimate: "", updated: "", ask: [], crit: [{ text: "1-2 둘째 칸 하기", done: false, cell: "s2", box: 0 }] }
    ] }] }
};
let P, chrome, BASE;
const ev = (x) => P.evaluate(x);
async function waitFor(expr, ms = 8000, what = expr) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`)) return; } catch (e) {} await sleep(100); }
  throw new Error("기다려도 안 됨: " + what);
}
async function open(path, { fresh = true } = {}) {
  if (fresh) { await P.send("Page.navigate", { url: BASE + path }); await sleep(250); await ev("localStorage.clear(), sessionStorage.clear(), indexedDB.deleteDatabase('brainy-cache'), true"); }
  await P.send("Page.navigate", { url: "about:blank" }); await sleep(80);   /* 주소 # 만 바뀌면 다시 불러오지 않으므로 늘 빈 화면을 거친다 */
  await P.send("Page.navigate", { url: BASE + path }); await sleep(300);
}
const setMarks = (p) => ev(`(window.__fakeRemoteSet("marks/prio", ${JSON.stringify({ p, app: {}, at: {} })}), true)`);
const SHOTS = process.env.SHOTS || "";
async function shot(name) { if (!SHOTS) return; mkdirSync(SHOTS, { recursive: true }); const r = await P.send("Page.captureScreenshot", { format: "png" }); writeFileSync(join(SHOTS, name + ".png"), Buffer.from(r.data, "base64")); }
const txt = (sel) => ev(`(document.querySelector(${JSON.stringify(sel)}) || {}).textContent || ""`);

if (!ONLY || ONLY !== "1") {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  BASE = `http://127.0.0.1:${server.address().port}`;
  chrome = await launch(); P = await openPage(chrome.port);
  P.on("Runtime.consoleAPICalled", e => { if (e.type === "error") logs.push(e.args.map(a => a.value || a.description || "").join(" ")); });
  P.on("Runtime.exceptionThrown", e => logs.push("예외: " + (e.exceptionDetails.exception && e.exceptionDetails.exception.description || e.exceptionDetails.text)));
  P.on("Fetch.requestPaused", e => {
    const u = e.request.url;
    if (/supabase(\.min)?\.js/.test(u)) P.send("Fetch.fulfillRequest", { requestId: e.requestId, responseCode: 200, responseHeaders: [{ name: "content-type", value: "text/javascript" }], body: Buffer.from(FAKE).toString("base64") }).catch(() => {});
    else if (u.startsWith(BASE)) P.send("Fetch.continueRequest", { requestId: e.requestId }).catch(() => {});
    else P.send("Fetch.failRequest", { requestId: e.requestId, errorReason: "BlockedByClient" }).catch(() => {});
  });
  await P.send("Page.enable"); await P.send("Runtime.enable");
  await P.send("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
  await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = ${JSON.stringify(SEED)}; window.confirm = function () { return true; };` });
  await P.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });

  await test(2, "프로젝트 작업실 오늘 할 태스크 — A → 진행 → 프로젝트 다음 걸음, C · 보류 · 근거 없음 빠짐", async () => {
    await open("/pw/index.html?solo=1#today");
    await waitFor(`/A로 정한 일/.test((document.querySelector('#todays') || {}).textContent || "")`, 10000, "A 로 정한 일이 뜸");
    const cards = await ev(`[...document.querySelectorAll('#todays .today.first h3, #todays .r2 .rl > a:not([data-act]):not(.btn)')].filter(a => !/오늘에 담기/.test(a.textContent)).map(a => a.textContent)`);
    ok(cards.join("|") === "A로 정한 일|진행 일|다음 걸음 있는 일", "순서: " + cards.join("|"));
    const t = await txt("#todays");
    ok(/A 중요 · 급함/.test(t) && /홈에서 A\(중요 · 급함\)로 정한 일/.test(t) && /이어서 할 태스크/.test(t) && /프로젝트 다음 걸음/.test(t), "이유 글: " + t.slice(0, 300));
    ok(!/C로 정한 진행 일|근거 없는 일|보류 일/.test(t), "빠질 일이 뜸: " + t);
    await shot("nx-pw-today");
    ok(await ev(`window.__FAKELOG.some(x => x[0] === "get" && x[1] === "marks/prio")`) && !Object.keys(await ev(`window.__fakeDocs()`)).some(k => k.startsWith("taskwork/")), "marks 를 읽기만 해야 함");
  });

  await test(3, "광고 실습 오늘 할 과 — A 과 먼저 + 커리큘럼 링크 · 안 열린 과 건너뜀 · C 건너뜀 · 다 C 면 원래 순서", async () => {
    await open("/ad/index.html#run");
    await waitFor(`/1-2/.test((document.querySelector('#today') || {}).textContent || "") && /A · /.test(document.querySelector('#today').textContent)`, 10000, "A 로 정한 1-2");
    let t = await txt("#today");
    ok(/홈에서 A\(중요 · 급함\)로 정한 과/.test(t) && /커리큘럼 순서로는/.test(t) && await ev(`!!document.querySelector('#today a[href="#book/1-1"]')`), "커리큘럼 링크: " + t);
    ok(/1-3: A · B 로 정했지만 공통 기반 뒤에 열려요/.test(t), "안 열린 A 과 알림: " + t);
    await ev(`document.querySelector('#today').scrollIntoView(), true`); await shot("nx-ad-today");
    /* 1-1 을 C 로 내리면 A 가 없어도 1-1 을 건너뛰고 계획 순서상 다음(안 열린 1-3 은 원래 순서 규칙 그대로) */
    await setMarks({ "과 1-1": "C" });
    await open("/ad/index.html#run", { fresh: false });
    await waitFor(`/계획 순서상 다음 과|트랙이 열려요/.test((document.querySelector('#today') || {}).textContent || "") && !/홈에서 A/.test(document.querySelector('#today').textContent)`, 10000, "A 없이 원래 순서");
    /* 1-3 은 공통 기반(1-1 · 1-2) 뒤라 아직 안 열림 — 1-1 을 건너뛰어도 1-3 을 「시작」으로 올리면 안 된다(검수 ②) → 공통 기반 1-2 */
    t = await txt("#today"); ok(/^오늘 할 과1-2 · 2주차/.test(t), "공통 기반 1-2 가 아님: " + t.slice(0, 120));
    ok(await ev(`!document.querySelector('#today [data-run="1-3"]') && !document.querySelector('#today [data-run="1-1"]') && !!document.querySelector('#today [data-run="1-2"]')`), "잠긴 1-3 · C 1-1 에 시작 단추");
    /* 검수 재현 ② — 공통 기반 할일이 C, 채널 할일이 A: 채널 과는 잠겨 있고 기반은 C → 시작 추천 없이 같은 칸에서 이유 · 커리큘럼 링크 · 목차 */
    await setMarks({ "과 1-1": "C", "과 1-2": "C", "과 1-3": "A" });
    await open("/ad/index.html#run", { fresh: false });
    await waitFor(`/지금 바로 올릴 과가 없어요/.test((document.querySelector('#today') || {}).textContent || "")`, 10000, "잠김 · C 만 남음 알림");
    t = await txt("#today");
    ok(/C · D 로 뒤로 둔 과 2개/.test(t) && /공통 기반 뒤에 열리는 과 1개/.test(t) && !/모든 과를 끝냈어요/.test(t), "잠김 · C 이유: " + t.slice(0, 200));
    ok(await ev(`!document.querySelector('#today [data-run]') && !!document.querySelector('#today a[href="#book/1-1"]')`), "시작 단추가 있거나 목차 링크가 없음");
    ok(await ev(`!document.querySelector('#path .pc.today')`), "4주 길에 오늘 할 과 표시가 남음");
    /* 남은 과가 다 C · D 면 「다 끝냈어요」도, 그중 하나를 시작으로 올리지도 않는다 — 목차에서 직접 */
    await setMarks({ "과 1-1": "C", "과 1-2": "D", "과 1-3": "C" });
    await open("/ad/index.html#run", { fresh: false });
    await waitFor(`/지금 바로 올릴 과가 없어요/.test((document.querySelector('#today') || {}).textContent || "")`, 10000, "모두 C·D 알림");
    t = await txt("#today"); ok(/C · D 로 뒤로 둔 과 3개/.test(t) && !/모든 과를 끝냈어요/.test(t) && await ev(`!document.querySelector('#today [data-run]')`), "다 C 일 때: " + t.slice(0, 160));
    /* 수동 접근 — 목차 링크를 누르면 그 과 작업실(C 여도 열린다) */
    await ev(`document.querySelector('#today a[href="#book/1-1"]').click(), true`);
    await waitFor(`location.hash === "#book/1-1"`, 4000, "목차 링크로 과 열기");
  });

  await test(4, "강의 실습 — A 태스크가 지금 태스크 · #task/<이름> 은 그 칸 · 없는 이름은 지금 + 알림", async () => {
    await open("/course/index.html#now");
    await waitFor(`/1-2 둘째 칸/.test((document.querySelector('.nowcell') || {}).textContent || "")`, 10000, "A 로 정한 태스크 둘의 칸");
    ok(/강의가 태스크 둘/.test(await ev(`document.getElementById("view").textContent`)), "지금 태스크가 둘이 아님");
    await open("/course/index.html#task/" + encodeURIComponent("강의가 태스크 하나"), { fresh: false });
    await waitFor(`location.hash === "#cell/cA/s1"`, 8000, "그 태스크의 첫 빈 칸으로");
    await open("/course/index.html#task/" + encodeURIComponent("없는 태스크"), { fresh: false });
    await waitFor(`location.hash === "#now" && /못 찾았어요/.test((document.getElementById("toast") || {}).textContent || "")`, 8000, "못 찾음 알림");
  });
  /* 강의 = 미션 (2026-12-25) — 홈 프로젝트 미션 · 업무 판 강의 줄이 강의 이름으로 건다. 옛 제목 앞머리 · 띄어쓰기 무시, 비슷한 이름 짐작 없음 */
  await test(41, "강의 실습 — #course/<강의 이름> 은 그 강의 지도 · 옛 「강의 · 」 앞머리 · 없는 이름은 지금 + 알림", async () => {
    await ev(`localStorage.setItem("cr.cid", JSON.stringify("cX")), true`);
    await open("/course/index.html#course/" + encodeURIComponent("강의 · 강의 가"), { fresh: false });
    await waitFor(`location.hash === "#map" && JSON.parse(localStorage.getItem("cr.cid")) === "cA"`, 8000, "그 강의 지도로");
    await open("/course/index.html#course/" + encodeURIComponent("강의"), { fresh: false });
    await waitFor(`location.hash === "#now" && /강의를 못 찾았어요/.test((document.getElementById("toast") || {}).textContent || "")`, 8000, "비슷한 이름 짐작 없이 못 찾음 알림");
  });

  /* 검수 재현 ① — A 보류(오늘 계획에도 남음) · B 할일 · D 진행이면 작업실 · 광고 실습 · 강의 실습 모두 B. 오늘 계획에서 체크한 일은 다시 안 뜸 */
  await test(5, "검수 재현 ① — A 보류(오늘 계획) · B 할일 · D 진행 → 작업실 · 광고 · 강의 모두 B, 오늘 체크한 일 다시 안 뜸", async () => {
    const M = { "보류 A 일": "A", "할 일 B 일": "B", "진행 D 일": "D", "과 1-1": "A", "과 1-2": "B", "과 1-3": "D", "강의 보류 A": "A", "강의 할 일 B": "B", "강의 진행 D": "D" };
    await open("/pw/index.html?solo=1#today");
    await ev(`(() => { const f = (p, d) => window.__fakeRemoteSet(p, d);
      f("marks/prio", ${JSON.stringify({ p: M, app: {}, at: {} })});
      f("pw.data/main", ${JSON.stringify({ ...SEED["pw.data/main"], today: { date: TODAY, plan: ["보류 A 일"] }, tasks: [
        { key: "b1", name: "보류 A 일", project: "가 프로젝트", status: "보류", due: TODAY, crit: [crit("x", 0)], log: [], archived: false },
        { key: "b2", name: "할 일 B 일", project: "", status: "할일", due: "", crit: [crit("y", 0)], log: [], archived: false },
        { key: "b3", name: "진행 D 일", project: "가 프로젝트", status: "진행", due: dayAt(-1), crit: [crit("z", 0)], log: [], archived: false }] })});
      f("ad.data/main", ${JSON.stringify({ ...SEED["ad.data/main"], tasks: SEED["ad.data/main"].tasks.map(t => ({ ...t, status: { "1-1": "보류", "1-2": "할일", "1-3": "진행" }[t.id] })) })});
      f("cr.data/main", ${JSON.stringify({ at: TODAY + "T00:00:00Z", courses: [{ ...SEED["cr.data/main"].courses[0], tasks: [
        { name: "T-강의 보류 A", status: "보류", due: "", estimate: "", updated: "", ask: [], crit: [{ text: "1-1 첫 칸 하기", done: false, cell: "s1", box: 0 }] },
        { name: "T-강의 진행 D", status: "진행", due: "", estimate: "", updated: "", ask: [], crit: [{ text: "1-1 첫 칸 같이", done: false, cell: "s1", box: 0 }] },
        { name: "T-강의 할 일 B", status: "할일", due: "", estimate: "", updated: "", ask: [], crit: [{ text: "1-2 둘째 칸 하기", done: false, cell: "s2", box: 0 }] }] }] })});
      return true; })()`);
    /* 작업실 */
    await open("/pw/index.html?solo=1#today", { fresh: false });
    await waitFor(`/할 일 B 일/.test((document.querySelector('#todays') || {}).textContent || "")`, 10000, "작업실 B");
    let names = await ev(`[...document.querySelectorAll('#todays .today.first h3, #todays .r2 .rl > a:not([data-act]):not(.btn)')].filter(a => !/오늘에 담기/.test(a.textContent)).map(a => a.textContent)`);
    ok(names.join("|") === "할 일 B 일", "작업실 추천: " + names.join("|"));
    /* 광고 실습 */
    await open("/ad/index.html#run", { fresh: false });
    await waitFor(`/^오늘 할 과|^B · /.test((document.querySelector('#today') || {}).textContent || "") && /1-2/.test(document.querySelector('#today').textContent.slice(0, 60))`, 10000, "광고 B 과");
    let t = await txt("#today"); ok(/^B · 오늘 할 과1-2/.test(t), "광고 추천: " + t.slice(0, 80));
    /* 강의 실습 */
    await open("/course/index.html#now", { fresh: false });
    await waitFor(`/1-2 둘째 칸/.test((document.querySelector('.nowcell') || {}).textContent || "")`, 10000, "강의 B 칸");
    ok(/강의 할 일 B/.test(await ev(`[...document.querySelectorAll('#view .card h2')].find(h => /^지금 태스크/.test(h.textContent)).parentElement.textContent`)), "강의 지금 태스크가 B 아님");
    /* 오늘 계획에서 B 를 체크하면 — 오늘은 다시 안 뜬다(작업실 · 강의). 내 차례 · 하는 중은 그대로 */
    await ev(`(window.__fakeRemoteSet("morning/main", ${JSON.stringify({ date: TODAY, live: { date: TODAY, plan: [{ text: "B 끝", task: "T-할 일 B 일", done: true }, { text: "강의 B 끝", task: "T-강의 할 일 B", done: true }] } })}), true)`);
    await open("/pw/index.html?solo=1#today", { fresh: false });
    await waitFor(`window.__FAKELOG.some(x => x[0] === "get" && x[1] === "morning/main") && document.querySelector('#todays') && !/읽는 중/.test(document.querySelector('#todays').textContent)`, 10000, "작업실 다시");
    await sleep(400);
    t = await txt("#todays"); ok(!/할 일 B 일|보류 A 일|진행 D 일/.test(t), "체크한 B · 보류 A · D 가 뜸: " + t.slice(0, 200));
    await open("/course/index.html#now", { fresh: false });
    await waitFor(`window.__FAKELOG.some(x => x[0] === "get" && x[1] === "morning/main") && document.querySelector('#view .card')`, 10000, "강의 다시");
    await sleep(400);
    t = await ev(`document.getElementById("view").textContent`);
    ok(/지금 올릴 태스크가 없어요/.test(t) && !/1-2 둘째 칸 하기[\s\S]*지금 태스크/.test(t), "강의: " + t.slice(0, 300));
    await ev(`(window.__fakeRemoteSet("morning/main", { date: "", live: null }), true)`);
  });

  /* 검수 재현 ③ — 강의 A 과제에 지도 칸이 없음: 관련 없는 D 과제 칸을 묶지 않고 그 과제의 다음 행동 · 작업실. #task/<이름> 도 같은 과제. 끝난 칸 · 깨진 열쇠 추천 안 함. 연결 없는 강의는 원래 순서 */
  await test(6, "검수 재현 ③ — 칸 없는 A 과제 · D 과제 칸 안 묶음 · #task 직접 열기 · 끝난 칸 · 깨진 열쇠 · 연결 없는 강의 원래 순서", async () => {
    const cells = [["s1", "1-1 끝난 칸", "done"], ["s2", "1-2 D 과제 칸", "todo"], ["s3", "1-3 묶이지 않은 칸", "todo"]].map(([key, title, st], i) => ({ key, title, code: title.slice(0, 3), part: 1, desc: title + " 설명", st, line: i + 1 }));
    const C3 = { id: "cC", name: "강의다", full: "", map: "3_Action/33_카드/C-강의다 수강·실습 분류.md", note: "", study: [], listen: [], parts: [{ name: "Part 1", no: 1, note: "", cells }],
      tasks: [
        { name: "T-D 과제", status: "진행", due: "", estimate: "", updated: "", ask: [], crit: [{ text: "1-2 하기", done: false, cell: "s2", box: 0 }] },
        { name: "T-칸 없는 A 과제", status: "할일", due: "", estimate: "", updated: "", ask: [], crit: [{ text: "기획서 초안 쓰기 — 한 장", done: false, cell: "", box: 0 }, { text: "검토 받기", done: false, cell: "", box: 1 }] },
        { name: "T-깨진 B 과제", status: "할일", due: "", estimate: "", updated: "", ask: [], crit: [{ text: "없는 칸", done: false, cell: "zz", box: 0 }, { text: "끝난 칸 다시", done: false, cell: "s1", box: 1 }] }] };
    const C4 = { ...C3, id: "cD", name: "연결 없는 강의", map: "3_Action/33_카드/C-연결 없는 강의 수강·실습 분류.md", tasks: [] };
    const setM = setMarks;
    await open("/course/index.html#now");
    await ev(`(window.__fakeRemoteSet("cr.data/main", ${JSON.stringify({ at: TODAY + "T00:00:00Z", courses: [C3, C4] })}), localStorage.setItem("cr.cid", JSON.stringify("cC")), true)`);
    await setM({ "D 과제": "D", "칸 없는 A 과제": "A", "깨진 B 과제": "B" });
    await open("/course/index.html#now", { fresh: false });
    const now = () => ev(`(() => { const v = document.getElementById("view"), cards = [...v.querySelectorAll('.card')], nc = v.querySelector('.nowcell'), tk = cards.find(c => /^지금 태스크/.test((c.querySelector('h2') || {}).textContent || ""));
      return { cell: nc ? nc.textContent.replace(/\\s+/g, " ") : "", pw: (nc && nc.querySelector('a[href*="pw/#t/"]') || {}).getAttribute ? nc.querySelector('a[href*="pw/#t/"]').getAttribute("href") : "", task: tk ? tk.textContent.replace(/\\s+/g, " ") : "", run: !!(nc && nc.querySelector('[data-do]')) }; })()`);
    await waitFor(`/칸 없는 A 과제/.test(document.getElementById("view").textContent)`, 10000, "A 과제가 지금 태스크");
    let n = await now();
    ok(/지금 할 일/.test(n.cell) && /기획서 초안 쓰기/.test(n.cell) && !/1-2 D 과제 칸|1-3|1-1/.test(n.cell) && !n.run, "칸 없는 A 과제 카드: " + n.cell);
    ok(n.pw === "../pw/#t/" + encodeURIComponent("칸 없는 A 과제"), "작업실 링크: " + n.pw);
    ok(/칸 없는 A 과제/.test(n.task) && /홈에서 A 로 정한 일/.test(n.task), "지금 태스크: " + n.task);
    /* #task/<이름> 직접 열기 — 칸 없는 과제는 「지금」에서 그 과제(추천과 같음) */
    await open("/course/index.html#task/" + encodeURIComponent("칸 없는 A 과제"), { fresh: false });
    await waitFor(`location.hash === "#now" && /직접 연 태스크/.test(document.getElementById("view").textContent)`, 8000, "#task → 지금 · 그 과제");
    n = await now(); ok(/칸 없는 A 과제/.test(n.task) && /기획서 초안 쓰기/.test(n.cell), "직접 연 A: " + n.task.slice(0, 80));
    /* 깨진 열쇠 · 끝난 칸만 있는 B 과제를 직접 열기 — 칸으로 가지 않고 「지금」에서 그 과제의 다음 행동 */
    await open("/course/index.html#task/" + encodeURIComponent("깨진 B 과제"), { fresh: false });
    await waitFor(`location.hash === "#now" && /깨진 B 과제/.test(document.getElementById("view").textContent)`, 8000, "#task 깨진 B");
    n = await now(); ok(/없는 칸/.test(n.cell) && !/1-1 끝난 칸|1-2 D/.test(n.cell) && /깨진 B 과제/.test(n.task) && /직접 연 태스크/.test(n.task), "깨진 B: " + n.cell + " / " + n.task.slice(0, 60));
    /* 「추천 순서로」 → 다시 A */
    await ev(`document.querySelector('[data-unfocus]').click(), true`);
    await waitFor(`/홈에서 A 로 정한 일/.test(document.getElementById("view").textContent)`, 4000, "추천 순서로");
    /* A 를 C 로 → B(깨진 열쇠 · 끝난 칸만) — 끝난 칸 · 깨진 열쇠를 칸으로 올리지 않음 */
    await setM({ "D 과제": "D", "칸 없는 A 과제": "C", "깨진 B 과제": "B" });
    await open("/course/index.html#now", { fresh: false });
    await waitFor(`/홈에서 B 로 정한 일/.test(document.getElementById("view").textContent)`, 10000, "B 가 지금 태스크");
    n = await now(); ok(/없는 칸/.test(n.cell) && !/1-1 끝난 칸|1-2 D/.test(n.cell), "B 칸: " + n.cell);
    /* 모두 C · D — 태스크 추천 없음. D 과제 칸(1-2)은 건너뛰고 묶이지 않은 다음 칸(1-3)만 교안 순서로 */
    await setM({ "D 과제": "D", "칸 없는 A 과제": "C", "깨진 B 과제": "D" });
    await open("/course/index.html#now", { fresh: false });
    await waitFor(`/지금 올릴 태스크가 없어요/.test(document.getElementById("view").textContent)`, 10000, "모두 C·D");
    n = await now(); ok(/1-3 묶이지 않은 칸/.test(n.cell) && !/1-2 D|1-1 끝난/.test(n.cell), "모두 C·D 일 때 칸: " + n.cell);
    ok(await ev(`[...document.querySelectorAll('#view a[href^="#task/"]')].length === 3`), "다른 태스크 직접 열기 링크");
    /* 연결 없는 강의 — 원래 순서(교안 순서 첫 끝 아닌 칸) */
    await ev(`localStorage.setItem("cr.cid", JSON.stringify("cD")), true`);
    await open("/course/index.html#now", { fresh: false });
    await waitFor(`/1-2 D 과제 칸/.test((document.querySelector('.nowcell') || {}).textContent || "")`, 10000, "연결 없는 강의 원래 순서");
    ok(await ev(`!!document.querySelector('.nowcell [data-do="s2"]')`), "연결 없는 강의 ▶ 단추");
    await shot("nx-course-nocell");
  });

  P.close(); chrome.close(); server.close();
}
const bad = results.filter(r => r[1] !== "통과");
console.log(`\n${results.length - bad.length}/${results.length} 통과`);
process.exit(bad.length ? 1 : 0);
