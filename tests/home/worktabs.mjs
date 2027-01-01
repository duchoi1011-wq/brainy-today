#!/usr/bin/env node
/* 업무 세 탭 「제안 | 업무진행 | 업무파악」 화면 시험 (2026-12-30) — 조립한 home/index.html 을 머리 없는 Chrome 으로, 서버만 가짜. 바깥 연결 없음.
   돌리기: python3 build.py && node tests/home/worktabs.mjs   (화면 사진: SHOTS=폴더)
   1 세 탭 순서 · 같은 자리(320 · 390 · 1280) · 첫 화면에 2단 칩 · 열린 입력칸 · 반복 제목 · 줄글 없음 · 가로 넘침 없음
   2 제안 — 근거 있는 일만(요청 · 끝난 일 다음) · 근거 없는 추천은 수만 · 보이는 제목은 displayTitle · 조직·스킬 다듬기 켬/끔 · 담기 → day 항목 task 열쇠 · 같은 일 막기 · 업무진행에 뜸
   3 업무진행 — 프로젝트 › 미션 묶음 · 펼치면 대화 칸 · 맥락 · 진행 · 대화 방법(고르기만) · 접기
   4 업무파악 — 2단 단계별 보기 · 모든 태스크, 작업실 칩 없음 · #work/pw 옛 주소는 그대로 열림 · 세부 칸에서 첫 화면으로 */
import http from "node:http";
import { readFileSync, existsSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { launch, openPage, sleep } from "../px/cdp.mjs";
import { SEED as SEED0, TODAY } from "./fixtures.mjs";
const SEED = JSON.parse(JSON.stringify(SEED0));
{ const T = SEED["pw.data/main"].tasks, by = n => T.find(x => x.name === n);
  by("하위 일 하나").log = [`[${TODAY}] 생성 | 할일 — 자료 모으기 (동욱 요청)`]; by("하위 일 하나").displayTitle = "하위 일 하나 — 본문 새 제목";
  by("따로 콘텐츠 대본 쓰기").log = [`[${TODAY}] 생성 | 할일 — Brainy 추천`];
  by("어디에도 없는 일").log = [`[${TODAY}] 생성 | 할일 — 대화에서 이어받음`];
  by("광고 세트 만들기").log = [`[${TODAY}] 진행 | 꾸민 진행`]; by("광고 세트 만들기").origin = `[${TODAY}] 생성 | 할일 — [[T-광고 기본]]에서 쪼갬 (동욱 요청)`; }
/* 맥 업무 판 — 진행 중 태스크 하나에 걸린 항목(자동 진행 스위치 시험용) */
const T1 = "강의 실습 마치기 Part 3";
SEED["ops.board/main"] = { version: 1, updatedAt: Date.now(), paused: false, delegate: { on: false }, caps: ["delegate", "itemPause", "context", "refresh", "missionPause", "ask"], items: [{ id: "t-run", rev: "a.1", kind: "task", title: T1, project: "가 프로젝트 큰 방향", state: "running", step: "가상 단계", text: "가상 자료", updatedAt: Date.now(), context: { why: "가상", before: [], done: [], log: [], accepted: [] } }] };

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const ONLY = process.argv[2] || "", ONLYS = ONLY.split(","), SHOTS = process.env.SHOTS || "";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const server = http.createServer((q, s) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  if (p === "/__blank") { s.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" }); s.end("<!doctype html><title>blank</title>"); return; }   /* 저장소 지우기용 빈 쪽 */
  const CPR = join(ROOT, "..", "content-plan"), cp = p.startsWith("/content-plan/");
  const f = cp ? join(CPR, p.slice("/content-plan".length)) : join(ROOT, p);
  if (!f.startsWith((cp ? CPR : ROOT) + "/") || !existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream", "cache-control": "no-store" }); s.end(readFileSync(f));
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const chrome = await launch();
const P = await openPage(chrome.port);
const logs = [];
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
async function size(width, height, mobile = false) { await P.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile }); await P.send("Emulation.setTouchEmulationEnabled", { enabled: mobile }); }
await size(1280, 900);

const ev = (x) => P.evaluate(x);
async function waitFor(expr, ms = 8000, what = expr) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`)) return; } catch (e) {} await sleep(80); }
  throw new Error("기다려도 안 됨: " + what);
}
async function go(path, { fresh = false } = {}) {
  if (fresh) {
    await P.send("Page.navigate", { url: BASE + "/home/index.html#today" }); await sleep(250);
    /* 앱이 없는 같은 주소의 빈 쪽에서 지운다 — 앱 화면에서 지우면 떠날 때(pagehide) 앱이 펼침 · 연 줄을 다시 써서 앞 시험의 상태가 남는다 */
    await P.send("Page.navigate", { url: BASE + "/__blank" }); await sleep(150);
    await ev(`localStorage.clear(), sessionStorage.clear(), indexedDB.deleteDatabase("brainy-cache"), true`); await sleep(100);
  }
  await P.send("Page.navigate", { url: BASE + path }); await sleep(200);
}
const homeReady = `document.querySelector('#app .head') && !/불러오는 중/.test(document.querySelector('#app').textContent.slice(0, 600))`;
async function home(hash, fresh = true) { await go("/home/index.html" + hash, { fresh }); await waitFor(homeReady, 12000, "홈 화면"); await sleep(300); }
const click = (sel) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.scrollIntoView({ block: "center" }); e.click(); return true; })()`);
/* 2026-12-23 오늘 실행 안쪽 탭 — 고른 칸 하나만 그린다. 루틴 · 기록 칸(QnA · 운동 · 식단)은 #today/routine, A·B 태스크 · 지금 한 걸음은 #today/pick 으로 들어간다 */
const doc = (p) => ev(`(window.__fakeDocs()[${JSON.stringify(p)}] || {}).data || null`);
const text = (sel) => ev(`(document.querySelector(${JSON.stringify(sel)}) || {}).textContent || ""`);
async function shot(name) {
  if (!SHOTS) return;
  mkdirSync(SHOTS, { recursive: true });
  const r = await P.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
  writeFileSync(join(SHOTS, name + ".png"), Buffer.from(r.data, "base64"));
}
const results = [];
async function test(no, name, fn) {
  if (ONLY && !ONLYS.includes(String(no))) return;
  const t0 = Date.now(); logs.length = 0;
  try { await fn(); if (logs.length) throw new Error("콘솔 오류: " + logs.slice(0, 4).join(" / ")); results.push([no, name, "통과", Date.now() - t0]); console.log(`✓ ${no}. ${name}`); }
  catch (e) { results.push([no, name, "실패: " + e.message, Date.now() - t0]); console.log(`✗ ${no}. ${name}\n   ${e.message}${logs.length ? "\n   콘솔: " + logs.slice(0, 5).join(" / ") : ""}`); }
}
const ok = (c, m) => { if (!c) throw new Error(m); };

const tabSel = () => ev(`[...document.querySelectorAll('.tabs .tab')].filter(b => b.getAttribute('aria-selected') === 'true').map(b => b.getAttribute('data-sec')).join()`);
const W = (sel) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const r = e.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top + scrollY), w: Math.round(r.width), h: Math.round(r.height) }; })()`);
const noOverflow = () => ev(`document.documentElement.scrollWidth <= innerWidth + 1`);

await test(1, "세 탭 순서 · 같은 자리 · 첫 화면 단순", async () => {
  for (const [w, h, m] of [[320, 640, true], [390, 844, true], [1280, 860, false]]) {
    await size(w, h, m); await home("#work/now");
    const lab = await ev(`[...document.querySelectorAll('#sec-bar .sb-v')].map(a => a.textContent.replace(/\\d+/g, '').trim()).join('|')`);
    ok(lab === "제안|업무진행|업무파악", w + " 탭 이름 · 순서 " + lab);
    const pos = {};
    for (const h2 of ["#work/sug", "#work/now", "#work"]) {
      await home(h2, false); await waitFor(`document.querySelector('#sec-bar .sb-v[aria-selected="true"]')`);
      pos[h2] = await W("#sec-bar .sb-v");
      ok(await ev(`new Set([...document.querySelectorAll('#sec-bar .sb-v .tj-l')].map(el=>el.getBoundingClientRect().top)).size === 1`), w + " 탭 이름 기준선");
      ok(await noOverflow(), w + " " + h2 + " 가로 넘침");
      const tabs = await ev(`[...document.querySelectorAll('#sec-bar .sb-v')].map(a => a.getBoundingClientRect().height)`);
      ok(tabs.every(x => x >= 44), w + " 탭 높이 44 미만 " + tabs);
      if (h2 === "#work/sug") {
        const links = await ev(`[...document.querySelectorAll('#wt-sug a')].filter(a => /^#today\\/(morning|daily|weekly|monthly)$/.test(a.hash)).map(a => [a.hash, !!a.closest('.wt-briefs'), a.getBoundingClientRect().height])`);
        ok(links.map(a => a[0]).join("|") === "#today/morning|#today/daily|#today/weekly|#today/monthly" && links.every(a => a[1] && a[2] >= 44), w + " 제안 첫 화면의 결산 네 칸은 각각 한 번 " + JSON.stringify(links));
      }
      await shot(`tabs-${w}-${h2.replace(/[#/]/g, "_")}`);
    }
    ok(JSON.stringify(pos["#work/sug"]) === JSON.stringify(pos["#work/now"]) && JSON.stringify(pos["#work/now"]) === JSON.stringify(pos["#work"]), w + " 세 탭 위치 다름 " + JSON.stringify(pos));
    await home("#work/now", false);
    /* 2027-01-01 — 업무진행 ↔ 오늘 할 일을 오가도 2단 탭이 사라지거나 움직이지 않는다 */
    const row = () => ev(`[...document.querySelectorAll('#sec-bar .sb-subs > .sb-s, #sec-bar .sb-more > summary')].map(e => { const r = e.getBoundingClientRect(); return [e.id || "more", Math.round(r.left), Math.round(r.top + scrollY), Math.round(r.width), Math.round(r.height)].join(":"); }).join("|")`);
    const r0 = await row(); ok(/^sb-now:.*\|sb-run:.*\|more:/.test(r0), w + " 업무진행 첫 화면 2단 " + r0);
    ok(await noOverflow(), w + " 업무진행 가로 넘침");
    await click("#sb-run"); await waitFor(`location.hash === "#today/run" && document.querySelector('#sb-run[aria-selected="true"]')`, 4000, "오늘 할 일 탭"); await sleep(200);
    const r1 = await row(); ok(r0 === r1, w + " 2단 자리가 바뀜 " + r0 + " → " + r1); await shot(`run-${w}`);
    await click("#sb-now"); await waitFor(`location.hash === "#work/now" && document.querySelector('#sb-now[aria-selected="true"]')`, 4000, "업무진행 탭"); await sleep(200);
    ok(r0 === await row(), w + " 돌아온 뒤 2단");
    ok(!(await ev(`!![...document.querySelectorAll('#app input, #app textarea')].find(e => e.offsetParent && !e.closest('.tt, #sheet'))`)), w + " 첫 화면에 열린 입력칸");
    ok(!(await ev(`!!document.querySelector('#th-home .th-rule, .dq-topacts')`)), w + " 옛 줄글 · 머리 단추");
  }
});
await test(2, "제안 — 근거 · 제목 · 다듬기 · 담기", async () => {
  await size(390, 844, true); await home("#work/sug");
  await waitFor(`document.querySelector('.wt-sug')`, 8000, "제안 카드");
  const keys = await ev(`[...document.querySelectorAll('.wt-sug')].map(e => e.getAttribute('data-k'))`);
  ok(keys.includes("하위 일 하나") && keys.includes("광고 세트 만들기"), "요청(로그 · origin 한 줄) " + keys);
  ok(!keys.includes("어디에도 없는 일"), "대화에서 이어받음만으론 제안 안 함 " + keys);
  ok(!keys.includes("따로 콘텐츠 대본 쓰기"), "근거 없는 AI 추천이 들어감");
  ok(/다른 업무 \d+개/.test(await text("#wt-sug")), "뺀 수");
  ok(/본문 새 제목/.test(await text('.wt-sug[data-k="하위 일 하나"]')), "displayTitle 안 보임");
  ok(!/결산|훅/.test(await text(".wt-list")), "결산 · 훅이 제안에 섞임");
  await shot("sug-390");
  if (await ev(`!!document.querySelector('.wt-sug[data-k="하위 일 하나"] .wt-ref')`)) {
    await click('.wt-sug[data-k="하위 일 하나"] .wt-ref'); await sleep(200);
    const on = await ev(`document.querySelector('.wt-sug[data-k="하위 일 하나"] .wt-ref').getAttribute('aria-pressed')`);
    const dis = await ev(`document.querySelector('.wt-sug[data-k="하위 일 하나"] .wt-ref').getAttribute('aria-disabled')`);
    ok(on === "true" || dis === "true", "다듬기 켬이 안 됨");
  }
  const add = '.wt-sug[data-k="하위 일 하나"] .wt-add';
  await ev(`localStorage.setItem('__fail',JSON.stringify({upsert:'day/'})),true`);
  await click(add);
  await waitFor(`document.querySelector('#wt-sug .wt-msg.err')`, 4000, "담기 실패 알림");
  ok(await ev(`!!document.querySelector('${add}') && !document.querySelector('.wt-msg [data-act=wtundo]')`), "저장 실패 때 원래 목록 복구");
  await ev(`localStorage.removeItem('__fail'),true`);
  await click(add);
  await waitFor(`document.querySelector('.wt-msg [data-act=wtundo]')`,4000,"저장 성공 뒤 되돌리기");
  await click('.wt-msg [data-act=wtundo]');
  await waitFor(`document.querySelector('${add}')`,4000,"되돌린 뒤 다시 담기");
  await click('.wt-sug[data-k="하위 일 하나"] .wt-add'); await sleep(600);
  const d = await doc("day/" + TODAY);
  ok(d && d.items.some(x => x.task === "하위 일 하나" && x.state === "todo"), "day 항목에 task 열쇠 " + JSON.stringify(d && d.items));
  ok(!(await ev(`!!document.querySelector('.wt-sug[data-k="하위 일 하나"]')`)), "담은 일이 제안에 남음");
  await home("#work/now", false); await waitFor(`document.querySelector('.wt-it')`);
  ok(/본문 새 제목/.test(await text("#wt-now")), "업무진행에 안 뜸");
  const n0 = (await doc("day/" + TODAY)).items.length;
  await home("#work/sug", false); await sleep(300);
  ok((await doc("day/" + TODAY)).items.length === n0, "같은 일 두 번 담김");
});
await test(3, "업무진행 — 묶음 · 펼치기 · 대화 방법", async () => {
  for (const [w, h, m] of [[390, 844, true], [320, 640, true], [1280, 860, false]]) {
    await size(w, h, m); await home("#work/now");
    await waitFor(`document.querySelector('.wt-it')`, 8000, "업무진행 줄");
    ok(await ev(`!!document.querySelector('.wt-gh')`), "프로젝트 › 미션 머리");
    await shot(`now-${w}`);
    await click(".wt-ih"); await sleep(400);
    ok(await ev(`document.querySelector('.wt-ih').getAttribute('aria-expanded') === 'true'`), "펼침");
    ok(await ev(`!!document.querySelector('.wt-ib .wt-prog')`), "진행 · 결과 칸");
    ok(await noOverflow(), w + " 펼친 뒤 가로 넘침");
    const way = await ev(`!!document.querySelector('.wt-ib .wt-ways')`);
    if (way) { await click('.wt-ib .wt-wy[data-v="t3"]'); await sleep(200); ok(await ev(`document.querySelector('.wt-ib .wt-wy[data-v="t3"]').getAttribute('aria-checked') === 'true' || document.querySelector('.wt-ib .wt-wy[data-v="t3"]').getAttribute('aria-disabled') === 'true'`), "대화 방법 고르기"); }
    await shot(`now-open-${w}`);
    await click(".wt-ih"); await sleep(200);
    ok(await ev(`document.querySelector('.wt-ih').getAttribute('aria-expanded') === 'false'`), "접힘");
  }
});
await test(4, "업무파악 · 세부 · 옛 주소", async () => {
  await size(390, 844, true); await home("#work");
  const subs = await ev(`[...document.querySelectorAll('#sec-bar .sb-subs .sb-s')].map(a => a.getAttribute('href'))`);
  ok(JSON.stringify(subs) === JSON.stringify(["#work", "#work/tasks"]), "업무파악 2단 " + subs);
  await go("/home/index.html#work/pw"); await waitFor(`document.querySelector("#sv-proj")`, 12000, "작업실 화면"); await sleep(400);
  ok(await ev(`document.querySelector('#sv-proj').getAttribute('aria-selected') === 'true'`), "#work/pw 가 업무파악으로");
  await home("#today/morning", false); await sleep(300);
  ok(await ev(`document.querySelector('#sv-sug').getAttribute('aria-selected') === 'true' && !!document.querySelector('#sec-bar .sb-subs a[href="#work/sug"]')`), "세부에서 제안 첫 화면 길");
  await shot("detail-morning-390");
  await home("#work/now", false); await click("#sec-bar .sb-more summary"); await sleep(150);
  ok(await ev(`!!document.querySelector('.sb-more-in a[href="#work/talk"]') && !!document.querySelector('.sb-more-in a[href="#today/day"]') && !document.querySelector('.wt-more')`), "업무진행 세부 길");
  /* 메뉴를 연 사이 자료가 와 다시 그려도 열린 채 */
  await ev(`(document.querySelector("#sec-bar").__old = true, window.__fakeRemoteSet("day/" + "%T", { date: "%T", items: [{ id: "zz1", text: "새로 온 일", state: "todo" }], updatedAt: new Date().toISOString() }), true)`.replaceAll("%T", TODAY));
  await waitFor(`!document.querySelector("#sec-bar").__old`, 6000, "자료가 와서 다시 그림"); ok(await ev(`!!document.querySelector('#sec-bar .sb-more[open]')`), "다시 그리며 세부가 닫힘");
  /* 세부 메뉴 — 고른 뒤 뒤로 와도, 메뉴를 연 채 뒤로 가도 저절로 안 열림 · 바깥 · Esc 로 닫힘 · 넓은 화면은 단추 바로 아래 */
  const open = () => ev(`!!document.querySelector('#sec-bar .sb-more[open]')`);
  await click('.sb-more-in a[href="#today/ops"]'); await waitFor(`location.hash === "#today/ops"`, 4000, "세부 → 맡긴 업무");
  await ev(`history.back(), true`); await waitFor(`location.hash === "#work/now"`, 4000, "뒤로"); await sleep(900); ok(!(await open()), "뒤로 온 뒤 세부가 열려 있음");
  await click("#sec-bar .sb-more summary"); await sleep(100); ok(await open(), "세부 다시 열기");
  await ev(`history.forward(), true`); await waitFor(`location.hash === "#today/ops"`, 4000, "앞으로"); await ev(`history.back(), true`); await waitFor(`location.hash === "#work/now"`, 4000, "다시 뒤로"); await sleep(900); ok(!(await open()), "연 채 옮긴 뒤 세부가 열려 있음");
  await click("#sec-bar .sb-more summary"); await sleep(100); await click("#app h3, .wt-ab p"); await sleep(100); ok(!(await open()), "바깥을 눌러도 안 닫힘");
  await click("#sec-bar .sb-more summary"); await sleep(100); await ev(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })), true`); ok(!(await open()), "Esc 로 안 닫힘");
  for (const w of [1280, 1050]) for (const hs of ["#work/now", "#work/talk"]) {
    await size(w, 860, false); await ev(`location.hash = ${JSON.stringify(hs)}, true`); await sleep(400); await waitFor(`document.querySelector("#sec-bar .sb-more summary")`, 6000, hs); await click("#sec-bar .sb-more summary"); await sleep(150);
    const g = await ev(`(() => { const a = document.querySelector("#sec-bar .sb-more summary").getBoundingClientRect(), b = document.querySelector("#sec-bar .sb-more-in").getBoundingClientRect(); return { gap: Math.round(b.top - a.bottom), under: b.left <= a.left + 1 && b.right >= a.right - 1, left: Math.round(b.left), over: document.documentElement.scrollWidth - innerWidth }; })()`);
    ok(g.gap >= 0 && g.gap <= 8 && g.under && g.left >= 0 && g.over <= 1, w + hs + " 세부 메뉴 자리 " + JSON.stringify(g)); await shot(`more-${w}-${hs.slice(6)}`);
  }
});
const cmds = () => ev(`Object.entries(window.__fakeDocs()).filter(([p]) => p.indexOf("ops.cmd/") === 0).map(([p, r]) => Object.assign({ id: p.slice(8) }, r.data))`);
const setDoc = (path, data) => ev(`(() => { const d = ${JSON.stringify(data)}; d.updatedAt = new Date().toISOString(); window.__fakeRemoteSet(${JSON.stringify(path)}, d); return true; })()`);
await test(5, "업무진행 — 자동 진행 전체 · 일별 스위치 · 안 담은 진행 일 담기 · 미룬 열쇠 뺌 · 제안 말로 일 내기 · 업무파악 내가/AI 할 일", async () => {
  await size(390, 844, true); await home("#work/now");
  await waitFor(`document.querySelector('.wt-ab [data-act="opscmd"][data-a="delegate"]:not([disabled])')`, 8000, "자동 진행 시작 단추(켜짐)");
  ok(await ev(`!!document.querySelector('.wt-ab [data-act="opscmd"][data-a="pause"]')`), "전체 일시정지 단추");
  const row = `[...document.querySelectorAll('.wt-it')].find(l => l.querySelector('.wt-ih').getAttribute('data-k') === "t:${T1}")`;
  await waitFor(`${row}`, 6000, "진행 중 일 줄");
  ok(await ev(`!!${row}.querySelector('.wt-nd [data-act="daytk"]')`), "안 담은 진행 일에 담기 단추");
  await shot("now-auto-390");
  await ev(`(${row}).querySelector('.wt-ih').click(), true`);
  await waitFor(`${row}.querySelector('.wt-ib')`);
  ok(await ev(`!${row}.querySelector('.wt-auto .ops-sw')`), "안 담은 일의 자동 진행 스위치 숨김");
  await ev(`(${row}).querySelector('.wt-ih').click(), true`);
  await ev(`(${row}).querySelector('.wt-nd [data-act="daytk"]').click(), true`);
  await waitFor(`(window.__fakeDocs()["day/${TODAY}"]?.data?.items || []).filter(x => x.task === ${JSON.stringify(T1)}).length === 1`, 4000, "담기 → day task 열쇠");
  await waitFor(`!${row}.querySelector('.wt-nd')`, 4000, "담은 뒤 담기 단추 사라짐");
  await ev(`(${row}).querySelector('.wt-ih').click(), true`); await sleep(400);
  await waitFor(`${row}.querySelector('.wt-auto [data-act="opscmd"][data-a="pauseOne"][data-id="t-run"]:not([disabled])')`, 4000, "이 일 자동 진행 스위치");
  await shot("now-auto-open-390");
  await ev(`(${row}).querySelector('.wt-auto [data-a="pauseOne"]').click(), true`);
  await sleep(500);
  let C = await cmds(); ok(C.some(c => c.action === "pause" && c.itemId === "t-run"), "이 일 끄기 명령 " + JSON.stringify(C));
  await click('.wt-ab [data-a="delegate"]'); await sleep(500);
  C = await cmds(); ok(C.some(c => c.action === "delegate"), "자동 진행 시작 명령 " + JSON.stringify(C));
  ok(await noOverflow(), "가로 넘침");
  /* 같은 열쇠가 오늘 목록에 미룸으로 남으면 진행 중이어도 업무진행에서 뺀다 */
  const d0 = await doc("day/" + TODAY);
  await setDoc("day/" + TODAY, Object.assign({}, d0, { items: d0.items.map(x => x.task === T1 ? Object.assign({}, x, { state: "later" }) : x) }));
  await waitFor(`!${row}`, 4000, "미룬 열쇠가 업무진행에 남음");
  await home("#work/sug", false); await waitFor(`document.querySelector('.wt-sayb')`, 4000, "말로 일 내기");
  ok(await ev(`document.querySelector('.wt-sayb').getAttribute('href') === "#today/day" && document.querySelector('.wt-sayb').getBoundingClientRect().height >= 44`), "말로 일 내기 → #today/day · 44px");
  await home("#work/tasks", false); await waitFor(`document.querySelector('.wt-whoc')`, 6000, "누구 차례 칸");
  ok(/내가 할 일|AI 할 일/.test(await text(".wt-whoc")), "내가 / AI 할 일");
  ok(await ev(`!!document.querySelector('.wt-whoc [data-act="daytk"], .wt-whoc .tkday')`), "한 번에 담기");
  await shot("tasks-who-390");
});
console.log("\n" + results.filter(r => r[2] === "통과").length + " 통과 · " + results.filter(r => r[2] !== "통과").length + " 실패");
process.exit(results.some(r => r[2] !== "통과") ? 1 : 0);
