#!/usr/bin/env node
/* 💬 업무 대화(#work/talk) · 🧭 실습 → 일로(광고 실습 진행 칸) 화면 시험 (2026-12-29) — 꾸민 자료만, 서버는 가짜. 돌리기: python3 build.py && node tests/home/talkhub.mjs [번호]
   (2026-12-29 개편 — Slack 처럼 왼쪽 목록(전문방 › 프로젝트 › 태스크) + 오른쪽 고른 일의 원래 대화. 줄을 누르면 오른쪽 방에 단추 · 대화가 뜬다)
   13 첫 화면 = 대화(주소 없이 · 아래 탭) · 마지막에 고른 일 · 최근 대화가 있는 열린 일  14 전문방 — 빈 방도 열림 · 입력→스킬→결과→검수 · /log 제안만 · 보내는 맥락에 방 · 범위
   15 ✋ 승인 · 막힘 — 보류 · 끝 빼고 결재 한 장으로만 · wk 번호 찾기  16 Slack — 꾸민 설정만 · 전문방 채널 · 업무 입구 · 틀린 값 버림 · 복사는 번호 · 주소만
   17 폰 — 대화 먼저 · ☰ 방 목록 한 번 · 일 번호 주소 · 쓰던 글 새로고침에도 · 칸마다 따로
   19 소속 방 · 지정 — 소속 방 링크 · 관련 방 바로가기만 · 프로젝트 방 소속 방 · 관련 일 같은 대화 · 새 일 소속 · 일 번호 제안 이어 가기
   18 프로젝트가 맨 위 — 목록 묶음 · 고른 일 소속 · 프로젝트 방(지난 대화 · Slack 기본방) · 원글 대조 · 빈 · 밖 묶음 · 태스크 세부 Slack · 390 · 320
   1 모든 일이 보임(끝 · 보류 · 업무판에만) · 전체 수 · 칩 수 = 보이는 수  2 찾기 · 한글 조합 중엔 안 바뀜 · 빈 결과 풀기 · /log 제안은 만들지 않음
   3 줄 단추 — 원래 방 · 내 확인은 결재 한 장(여기서 승인 없음) · 👀 보기  4 T3 초안에 같은 일 번호 · 중복 실행 금지 줄 · 보내지 않음
   5 폭 1280 · 390 · 320 — 넘침 없음 · 누를 곳 44
   6 광고 실습 과 — 세 갈래 · 근거 · 고치기는 이 기기에만 · /log 는 대화 칸에 넣기만(안 보냄) · 기존 일과 잇기 · 빼기/되돌리기 · 만듦/완료 글 없음
   7 광고 실습 폰 390 — 대화 아래 「확인하기」 → 진행 칸 · 넘침 없음 · 44
   8 같은 이름 · 다른 프로젝트 업무는 실제 화면 경로(줄 · 방 머리 · 방 규칙 · T3)에서 안 이어짐 · 보류 일의 결재 · 직접 칸은 내 확인 · 직접에 안 나옴
   9 T3 기록 — 같은 일 번호가 적힌 로그만 · 날짜만 같은 기록은 「최근 기록 · 결과 미확인」 · 초안은 /log 후보로만
   10 쓰던 글 보존 — /log 제안은 뒤에 붙임 · 연타 · 빈 글 · 다른 과에 안 섞임
   11 보통 말투 후보 · 직접 고르기 · 설계 칸 💡 · 기존 일 목록(같은 일 · 자기 자신 · 보류) · 원래 자리로
   12 강의 실습 칸 — 같은 🧭 · 붙이기 · 끝난 칸 다시 안 염 · 390 · 홈은 강의 자료 연결로 실습방
   돌리기 전 시험 사이 고친 자료는 sessionStorage __seedPatch 로만(꾸민 자료 · 서버 없음) */
import http from "node:http";
import { readFileSync, existsSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";
import { SEED as HOME_SEED } from "./fixtures.mjs";
import { SEED as PX_SEED } from "../px/fixtures.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const ONLY = process.argv[2] || "", ONLYS = ONLY.split(","), SHOTS = process.env.SHOTS || "";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const server = http.createServer((q, s) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  if (p === "/__blank") { s.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" }); s.end("<!doctype html><title>blank</title>"); return; }
  const f = join(ROOT, p);
  if (!f.startsWith(ROOT + "/") || !existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream", "cache-control": "no-store" }); s.end(readFileSync(f));
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}`;

/* ---------- 꾸민 자료 ---------- */
const iso = (ms = 0) => new Date(Date.now() + ms).toISOString();
const op = (id, title, flow, o) => Object.assign({ id, title, project: "", kind: "task", state: "review", step: "꾸민 단계", reason: "", href: "", rev: "r" + id, summary: "", text: "", updatedAt: Date.now() - 60000, flow }, o);
const HOME = Object.assign({}, HOME_SEED, {
  "ops.board/main": { version: 1, updatedAt: Date.now() - 30000, paused: false, acks: {}, caps: [], items: [
    op("d1", "어디에도 없는 일", { t: "어디에도 없는 일", kind: "security", why: "꾸민 보안 판단", next: "" }),
    op("o9", "업무판에만 있는 꾸민 일", { t: "업무판에만 있는 꾸민 일", kind: "work", why: "", next: "" }) ] }
});
const AD_TURNS = [
  { role: "user", content: "할 일: 꾸민 문의 기록표 칸 정하기", at: iso(-3600e3) },
  { role: "assistant", at: iso(-3590e3), content: "## 오늘 배운 것\n- 꾸민 전환은 목표 행동을 먼저 정한다\n## 실제 할 일\n- 꾸민 전환 이벤트 이름 확인하기\n## 반복할 업무 방식\n1. 새 캠페인 전 꾸민 체크리스트 확인\n```approve\n할 일: 승인 카드 안 줄\n```" }
];
const AD = Object.assign({}, PX_SEED, {
  "ad.talk/1-1": { at: iso(-3590e3), title: "대화", turns: AD_TURNS, past: [] },
  "pw.data/main": { updatedAt: iso(), projects: [], tasks: [{ key: "z1", name: "꾸민 문의 기록 체계", project: "꾸민 고객 응대", status: "할일", log: [] }] }
});

const chrome = await launch({ width: 1280, height: 900 });
const P = await openPage(chrome.port);
let logs = [];
P.on("Runtime.consoleAPICalled", e => { if (e.type === "error") logs.push(e.args.map(a => a.value || a.description || "").join(" ")); });
P.on("Runtime.exceptionThrown", e => logs.push("예외: " + (e.exceptionDetails.exception && e.exceptionDetails.exception.description || e.exceptionDetails.text)));
P.on("Page.javascriptDialogOpening", () => P.send("Page.handleJavaScriptDialog", { accept: true }).catch(() => {}));
P.on("Fetch.requestPaused", e => {
  const u = e.request.url;
  if (/supabase(\.min)?\.js/.test(u)) P.send("Fetch.fulfillRequest", { requestId: e.requestId, responseCode: 200, responseHeaders: [{ name: "content-type", value: "text/javascript" }], body: Buffer.from(FAKE).toString("base64") }).catch(() => {});
  else if (u.startsWith(BASE)) P.send("Fetch.continueRequest", { requestId: e.requestId }).catch(() => {});
  else P.send("Fetch.failRequest", { requestId: e.requestId, errorReason: "BlockedByClient" }).catch(() => {});
});
await P.send("Page.enable"); await P.send("Runtime.enable");
await P.send("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
await P.send("Emulation.setFocusEmulationEnabled", { enabled: true }).catch(() => {});
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = location.pathname.indexOf("/home/") === 0 ? ${JSON.stringify(HOME)} : ${JSON.stringify(AD)}; window.confirm = function () { return true; };
  try { const pt = JSON.parse(sessionStorage.getItem("__seedPatch") || "null"); if (pt) Object.keys(pt).forEach(k => { window.__SEED[k] = pt[k]; }); } catch (e) {}` });
const ev = x => Promise.race([P.evaluate(x), sleep(15000).then(() => { throw new Error("페이지가 15초 넘게 멈춤"); })]);
async function waitFor(expr, ms = 10000, what = expr) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`)) return; } catch (e) {} await sleep(80); }
  throw new Error("기다려도 안 됨: " + what);
}
async function size(w, h = w < 700 ? 844 : 900) { await P.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 }); await P.send("Emulation.setTouchEmulationEnabled", { enabled: w < 700 }); }
let PATCH = null;   /* 다음 fresh() 뒤 첫 열기에 덧씌울 자료 — 시험마다 */
async function fresh() { await P.send("Page.navigate", { url: BASE + "/__blank" }); await sleep(150); await ev(`localStorage.clear(), sessionStorage.clear(), indexedDB.deleteDatabase("brainy-cache"), ${PATCH ? `sessionStorage.setItem("__seedPatch", ${JSON.stringify(JSON.stringify(PATCH))}),` : ""} true`); await sleep(100); }
async function hub(hash = "#work/talk") {
  await fresh(); await P.send("Page.navigate", { url: BASE + "/home/index.html" + hash }); await sleep(200);
  await waitFor(`document.querySelector(".th-app") && document.getElementById("th-list") && /어디에도 없는 일/.test(document.getElementById("th-list").textContent) && document.getElementById("th-room") && !/찾는 중/.test(document.getElementById("th-room").textContent)`, 12000, "업무 대화 화면");
  await sleep(250);
}
async function adRoom(id = "1-1") {
  await fresh(); await P.send("Page.navigate", { url: BASE + "/ad/index.html#book/" + id });
  await waitFor(`document.querySelector("#wt .pwk") && WT.cur() === ${JSON.stringify(id)}`, 12000, "광고 실습 진행 칸의 🧭");
  await sleep(200);
}
const click = sel => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.scrollIntoView({ block: "center" }); e.click(); return true; })()`);
const text = sel => ev(`(document.querySelector(${JSON.stringify(sel)}) || {}).textContent || ""`);
const docs = () => ev(`Object.keys(window.__fakeDocs())`);
const ok = (c, m) => { if (!c) throw new Error(m); };
async function shot(name) { if (!SHOTS) return; mkdirSync(SHOTS, { recursive: true }); const r = await P.send("Page.captureScreenshot", { format: "png" }); writeFileSync(join(SHOTS, name + ".png"), Buffer.from(r.data, "base64")); }
const results = [];
async function test(no, name, fn) {
  if (ONLY && !ONLYS.includes(String(no))) return;
  const t0 = Date.now(); logs = [];
  try { await fn(); if (logs.length) throw new Error("콘솔 오류: " + logs.slice(0, 4).join(" / ")); results.push([no, name, "통과", Date.now() - t0]); console.log(`✓ ${no}. ${name}`); }
  catch (e) { results.push([no, name, "실패: " + e.message, Date.now() - t0]); console.log(`✗ ${no}. ${name}\n   ${e.message}${logs.length ? "\n   콘솔: " + logs.slice(0, 5).join(" / ") : ""}`); }
}
const rowsShown = `[...document.querySelectorAll("#th-list .th-row:not(.th-nowr)")].filter(r => !r.classList.contains("th-also")).length`;
const openAll = async () => { for (let i = 0; i < 40; i++) { const n = await ev(`(() => { const b = document.querySelector("#th-list .fold:not(.open) > .fhead"); if (!b) return 0; b.click(); return 1; })()`); if (!n) return; await sleep(60); } };

const KDAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const withOps = (...more) => Object.assign({}, HOME["ops.board/main"], { items: HOME["ops.board/main"].items.concat(more) });
const pwWith = (fn) => { const d = JSON.parse(JSON.stringify(HOME["pw.data/main"])); fn(d); return d; };
const rowOf = n => `[...document.querySelectorAll("#th-list .th-row:not(.th-nowr)")].find(r => !r.classList.contains("th-also") && r.querySelector(".th-t").textContent.trim() === ${JSON.stringify(n)})`;
/* 줄 고르기 → 오른쪽 방이 그 일로 · 대화가 열릴 때까지(작업실 방이 없는 일은 방 머리까지만) */
async function pick(n, sel) {
  const ok1 = await ev(`(() => { const r = ${sel || rowOf(n)}; if (!r) return false; r.scrollIntoView({ block: "center" }); r.click(); return true; })()`); ok(ok1, "줄 없음: " + n);
  await waitFor(`document.querySelector("#th-room .th-tt") && document.querySelector("#th-room .th-tt").textContent.trim() === ${JSON.stringify(n)} && /^#work[/]talk[/]id[/]wk-[0-9a-f]{8}$/.test(location.hash)`, 6000, "고른 일 방: " + n);
  await sleep(250);
}
const roomHrefs = () => ev(`[...document.querySelectorAll("#th-room .th-go a, #th-room .th-guide a.th-gbig")].map(a => a.getAttribute("href"))`);   /* 2026-12-29 — 주 행동(결재 · 검수)은 안내 카드의 큰 단추 */

await test(1, "모든 일 — 끝 · 보류 · 업무판에만까지, 전체 수와 칩 수가 보이는 수와 같다", async () => {
  await size(1280); await hub();
  ok(await ev(`document.querySelector('.th-f[data-f="open"]').getAttribute("aria-pressed")`) === "true", "처음 거르기는 열린 일");
  ok(!/하위 일 멈춤/.test(await text("#th-list")), "처음 목록에 보류 일");
  await click('.th-f[data-f="all"]'); await sleep(250); await openAll();
  const L = await text("#th-list"), sum = await text(".th-sum");
  for (const w of ["강의 실습 마치기 Part 3", "광고 세트 만들기", "하위 일 멈춤", "따로 콘텐츠 대본 쓰기", "어디에도 없는 일", "이름 틀린 프로젝트 일", "업무판에만 있는 꾸민 일"]) ok(L.includes(w), "빠짐: " + w);
  ok(/업무판에만 1/.test(sum), sum);
  const m = /모두 (\d+)개/.exec(sum); ok(m, sum); ok(+m[1] === await ev(rowsShown), "전체 수 " + m[1] + " ≠ 줄 " + await ev(rowsShown));
  for (const f of ["hold", "mine", "open", "all"]) {
    await click(`.th-f[data-f="${f}"]`); await sleep(250); await openAll();
    const n = +(await text(`.th-f[data-f="${f}"] .num`)); ok(n === await ev(rowsShown), f + " 칩 " + n + " ≠ 보이는 " + await ev(rowsShown));
    if (f === "hold") ok(/하위 일 멈춤/.test(await text("#th-list")) && !/어디에도 없는 일/.test(await text("#th-list")), "보류만");
    if (f === "mine") ok(n === 1 && /어디에도 없는 일/.test(await text("#th-list")), "내 확인 = 업무판 보안 판단 1");
    if (f === "open") ok(!/하위 일 멈춤/.test(await text("#th-list")) && /어디에도 없는 일/.test(await text("#th-list")), "열린 일 = 보류 · 끝 뺌");
  }
  ok(/대본 · 기획/.test(L) && /그 밖의 일/.test(L), "전문방 이름");
});

await test(2, "찾기 — 한글 조합 중엔 그대로 · 끝나면 바뀜 · 빈 결과 풀기 · /log 제안은 글만", async () => {
  await size(1280); await hub(); const before = await docs();
  await click(".th-find > .fhead"); await sleep(150);   /* 2026-12-29 — 찾기는 「🔎 찾기」 접힘 안 */
  await ev(`(() => { const i = document.getElementById("th-q"); i.focus(); i.dispatchEvent(new CompositionEvent("compositionstart")); i.value = "대본"; i.dispatchEvent(new InputEvent("input", { isComposing: true, bubbles: true })); return 1; })()`);
  await sleep(150); ok(/어디에도 없는 일/.test(await text("#th-list")), "조합 중에 목록이 바뀜");
  await ev(`document.getElementById("th-q").dispatchEvent(new CompositionEvent("compositionend", { bubbles: true, data: "대본" }))`); await sleep(200);
  const L = await text("#th-list"); ok(/따로 콘텐츠 대본 쓰기/.test(L) && !/어디에도 없는 일/.test(L), "찾은 결과: " + L.slice(0, 200));
  ok(await ev(`document.activeElement && document.activeElement.id === "th-q"`), "찾기 칸에서 커서가 빠짐");
  await ev(`(() => { const i = document.getElementById("th-q"); i.value = "없는말꾸밈"; i.dispatchEvent(new InputEvent("input", { bubbles: true })); })()`); await sleep(200);
  ok(/없는말꾸밈」가 들어간 일이 없어요/.test(await text("#th-list")), "빈 결과 까닭");
  ok(/\/log/.test(await ev(`document.getElementById("th-log").value`)) && /만들거나 완료로 적지 말아/.test(await ev(`document.getElementById("th-log").value`)), "/log 제안 글");
  await click('#th-list [data-clear]'); await sleep(250); ok(/어디에도 없는 일/.test(await text("#th-list")) && !(await ev(`document.getElementById("th-q").value`)), "풀기");
  const after = await docs(); ok(after.filter(k => !before.includes(k) && !/^(marks|ui|seen|use\.)/.test(k)).length === 0, "찾기 · 제안만으로 문서가 생김: " + after.filter(k => !before.includes(k)));
});

await test(3, "줄 → 오른쪽 방 — 원래 방(작업실 화면) · 내 확인은 결재 한 장(승인 단추 없음) · 👀 보기 · 업무판에만은 업무 자세히 · 프로젝트 주소", async () => {
  await size(1280); await hub(); await openAll();
  await pick("어디에도 없는 일");
  const h = await roomHrefs();
  ok(h.includes("#work/pw/t/" + encodeURIComponent("어디에도 없는 일")), "원래 방: " + h);
  ok(h.includes("#today/ops/d1") && await ev(`document.querySelector("#th-room a.th-ok").getAttribute("href")`) === "#today/ops/d1", "결재 한 장: " + h);
  ok(await ev(`!!document.querySelector("#th-room .tt.on #wt-in")`) && await ev("WT.cur()") === "pw.talk/k9", "원래 대화가 이 자리에: " + await ev("WT.cur()"));
  ok(!(await ev(`!!document.querySelector('.th-app [data-act^="opsok"], .th-app [data-act="ask"], .th-app [data-act*="accept"]')`)), "여기에 승인 단추가 있음");
  await pick("광고 세트 만들기");
  const ad = await ev(`[...document.querySelectorAll("#th-room .th-go a.btn")].map(a => a.textContent + "→" + a.getAttribute("href")).join(" | ")`);
  ok(/👀 .*보기→/.test(ad), "광고 방 단추: " + ad); ok(await ev("WT.cur()") === "ad.talk/C1", "광고 과 대화: " + await ev("WT.cur()"));
  await pick("업무판에만 있는 꾸민 일");
  ok((await roomHrefs()).includes("#today/ops/o9"), "업무판에만 → 업무 자세히: " + await roomHrefs());
  ok(!(await ev(`!!document.querySelector("#th-room .tt")`)) && /업무 자세히의 「묻기 · 정하기」/.test(await text("#th-room")), "업무판에만 일에 없는 대화 방을 만듦");
  /* 프로젝트 주소 — 오른쪽은 프로젝트 방(태스크를 대신 고르지 않음) · 왼쪽은 그 프로젝트 묶음이 펼쳐짐(다른 프로젝트도 그대로 보임) */
  await ev(`location.hash = "#work/talk/" + encodeURIComponent("다 프로젝트 따로")`);
  await waitFor(`document.querySelector("#th-room.th-phome") && /다 프로젝트 따로/.test(document.querySelector("#th-room .th-tt").textContent) && [...document.querySelectorAll("#th-list .th-proj.open")].some(f => /다 프로젝트 따로/.test(f.querySelector(".th-k").textContent) && /따로 콘텐츠 대본 쓰기/.test(f.textContent))`, 4000, "프로젝트 방 · 묶음 펼침");
  const pt = await text("#th-room"); ok(/프로젝트 대화 · 전략 · 새 일/.test(pt) && /따로 콘텐츠 대본 쓰기/.test(pt) && /열린 일 · 1/.test(pt), "프로젝트 방: " + pt.slice(0, 300));
  ok(/어디에도 없는 일/.test(await text("#th-list")), "다른 프로젝트 · 프로젝트 밖 일도 목록에 그대로");
  await ev(`location.hash = "#work/talk/" + encodeURIComponent("다 프로젝트 따로") + "/script"`);
  await waitFor(`document.querySelector('#th-room.th-phome[data-kind="script"]')`, 4000, "프로젝트 › 방 주소");
  ok(/대본 · 기획/.test(await text("#th-room .th-tt")) && /이 방의 열린 일 · 1/.test(await text("#th-room")) && /다 프로젝트 따로/.test(await text("#th-room .th-crumb")), "프로젝트 › 방: " + (await text("#th-room")).slice(0, 200));
});

await test(4, "T3 — 초안에 같은 일 번호 · 중복 실행 금지 · 요청/실행/결과 구분 · 보내지 않음", async () => {
  await size(1280); await hub(); await openAll(); const before = await docs();
  await pick("어디에도 없는 일"); await click('#th-room [data-act="t3open"]');
  await waitFor(`document.querySelector('#th-room a[href^="t3code://"]')`, 5000, "T3 초안 링크");
  const pr = await ev(`decodeURIComponent(new URL(document.querySelector('#th-room a[href^="t3code://"]').href).searchParams.get("prompt") || "")`);
  ok(/wk-[0-9a-z]{6,}/.test(pr), "열쇠 없음"); ok(/돌고 있으면|중복/.test(pr), "중복 실행 금지 줄"); ok(/요청/.test(pr) && /결과/.test(pr), "요청 · 결과 구분"); ok(/그 밖의 일|전문방|지금 상태/.test(pr), "분류 맥락");
  const after = await docs(); ok(!after.some(k => !before.includes(k) && /^ai\//.test(k)), "맥에 보냄");
});

await test(5, "폭 1280 · 390 · 320 — 넘침 없음 · 누를 곳 44 · 쓰는 칸이 아래 탭 위에 보임 · 폰은 대화 먼저", async () => {
  const smallOf = `[...document.querySelectorAll('.th-app button, .th-app a.btn, .th-app a.pill, .th-app input, .th-empties a, .th-rlink')].filter(b => !b.closest("#wt") && b.getClientRects().length && b.getBoundingClientRect().height < 43.5).map(b => (b.textContent || b.id).trim().slice(0, 20) + ":" + Math.round(b.getBoundingClientRect().height))`;
  try {
    for (const w of [1280, 390, 320]) {
      await size(w); await hub(); await sleep(200);
      ok(await ev(`document.documentElement.scrollWidth <= innerWidth + 1`), w + " 넘침 " + await ev(`document.documentElement.scrollWidth`));
      if (w < 900) {   /* 2026-12-29 확정안 — 폰 첫 화면은 「내 일」(＋ 새 일 · 셈 · 지금 할 일 큰 단추가 아래 탭 위에) → 한 번 눌러 대화 */
        ok(await ev(`document.getElementById("th-side").getClientRects().length > 0 && !document.getElementById("th-room").getClientRects().length`), w + " 폰 첫 화면은 내 일");
        const nb = JSON.parse(await ev(`JSON.stringify((() => { const b = document.querySelector("#th-nowc .th-nowgo").getBoundingClientRect(), n = document.querySelector(".th-newb").getBoundingClientRect(), t = document.querySelector(".tabs").getBoundingClientRect(); return { b: b.bottom, n: n.top, tabs: t.top }; })())`));
        ok(nb.n > 0 && nb.b <= nb.tabs + 1, w + " 지금 할 일 큰 단추가 첫 화면에: " + JSON.stringify(nb));
        let small0 = await ev(smallOf); ok(!small0.length, w + " 내 일 작은 단추 " + small0.join(", "));
        await shot("th-" + w + "-home");
        await click('#th-nowc [data-act="thsel"]'); await waitFor(`document.getElementById("th-room").getClientRects().length > 0 && document.querySelector("#th-room #wt-in")`, 8000, w + " 한 번에 대화");
        await sleep(300);
      }
      const inp = await ev(`JSON.stringify((() => { const r = document.getElementById("wt-in").getBoundingClientRect(), t = document.querySelector(".tabs").getBoundingClientRect(); return { top: r.top, bottom: r.bottom, tabs: t.top }; })())`);
      const I = JSON.parse(inp); ok(I.top > 0 && I.bottom <= I.tabs + 1, w + " 쓰는 칸이 첫 화면에 안 보임: " + inp);
      ok(await ev(`!!document.querySelector(".tabs .tab[data-sec=run][aria-selected=true]") && document.querySelector("#sec-bar #sb-talk[aria-selected=true]")`), w + " 아래 탭 「업무」 · 윗줄 💬 대화 표시");
      let small = await ev(smallOf); ok(!small.length, w + " 작은 단추 " + small.join(", "));
      await shot("th-" + w);
      if (w < 900) {
        ok(!(await ev(`document.getElementById("th-side").getClientRects().length`)), w + " 고른 뒤 목록이 대화를 가림");
        await click('#th-room [data-act="thpane"][data-v="list"]'); await sleep(200);
        ok(await ev(`document.getElementById("th-side").getClientRects().length > 0 && !document.getElementById("th-room").getClientRects().length`), w + " ← 내 일 한 번");
        await openAll(); await sleep(100);
        ok(await ev(`document.documentElement.scrollWidth <= innerWidth + 1`), w + " 목록 넘침");
        small = await ev(smallOf); ok(!small.length, w + " 목록 작은 단추 " + small.join(", "));
        await shot("th-" + w + "-list");
      } else ok(await ev(`document.getElementById("th-side").getBoundingClientRect().right <= document.getElementById("th-room").getBoundingClientRect().left`), "넓은 화면 옆 칸");
    }
  } finally { await size(1280); }
});

const pwkCount = k => `+(document.querySelector("#wt .pwk-${k} h4 .pill") || {}).textContent`;
await test(6, "광고 실습 과 — 세 갈래 · 근거 · 고치기 · /log 넣기만 · 잇기 · 빼기 · 만듦/완료 글 없음", async () => {
  await size(1280); await adRoom(); const before = await docs();
  const pw = await text("#wt .pwk");
  ok(/지금 배우는 내용/.test(pw) && /한 번 할 일로 만들기/.test(pw) && /반복할 업무 방식으로 남기기/.test(pw), "세 갈래");
  ok(/꾸민 전환은 목표 행동/.test(pw), "배움 줄"); ok(await ev(pwkCount("do")) === 2 && await ev(pwkCount("way")) === 1, "후보 수 " + await ev(pwkCount("do")) + "/" + await ev(pwkCount("way")));
  ok(!/승인 카드 안 줄/.test(pw), "승인 블록 줄이 후보로"); ok(/근거 · Brainy 답/.test(pw) && /근거 · 내 말/.test(pw), "근거");
  ok(!/만들었|완료했|생성됨|만듦 ·|완료 ·/.test(pw), "만듦 · 완료 글: " + pw.match(/.{0,10}(만들었|완료했|생성됨).{0,10}/));
  ok(/할 일 후보 2 · 업무 방식 후보 1/.test(await text("#wt-msgs")), "대화 아래 안내 줄");
  const ta = `document.querySelector('#wt .pwk-do [data-pwk-edit]')`;
  await ev(`(() => { const t = ${ta}; t.focus(); t.value = "꾸민 전환 이벤트 이름 확인하고 표에 적기"; t.dispatchEvent(new Event("input", { bubbles: true })); })()`);
  await ev(`WT.paint()`); await sleep(100); ok(await ev(`document.activeElement === ${ta}`), "고치는 중 다시 그리면 커서가 빠짐");
  await ev(`document.activeElement.blur()`); await sleep(150);
  ok(/고침/.test(await text("#wt .pwk-do .pwk-st")), "상태 고침"); ok(/꾸민 전환 이벤트 이름 확인하고 표에 적기/.test(await ev(`localStorage.getItem("pwk:ad:1-1")`)), "이 기기에 저장");
  await ev(`document.querySelector('#wt .pwk-do [data-pwk="log"]').click()`); await sleep(300);
  const box = await ev(`document.getElementById("wt-in").value`); ok(/^\/log/.test(box) && /표에 적기/.test(box) && /광고 실습 1-1/.test(box), "대화 칸에 /log 제안: " + box.slice(0, 120));
  ok(/\/log 제안 넣음 · 확정 전/.test(await text("#wt .pwk-do")), "상태 확정 전");
  await ev(`document.querySelectorAll('#wt .pwk-do [data-pwk="pick"]')[1].click()`);
  await waitFor(`/꾸민 문의 기록 체계/.test(document.querySelector("#wt .pwk-pick")?.textContent || "")`, 5000, "작업실 태스크 목록");
  ok(/1-2/.test(await text("#wt .pwk-pick")), "같은 앱의 다른 과");
  await ev(`(() => { const i = document.querySelector("#wt [data-pwk-q]"); i.focus(); i.value = "문의"; i.dispatchEvent(new InputEvent("input", { bubbles: true })); })()`); await sleep(150);
  ok(!/1-2/.test(await text("#wt .pwk-pr")) && /꾸민 문의 기록 체계/.test(await text("#wt .pwk-pr")), "찾기 결과만 바뀜"); ok(await ev(`document.activeElement && document.activeElement.hasAttribute("data-pwk-q")`), "찾기 칸 커서");
  await ev(`[...document.querySelectorAll('#wt .pwk-pr [data-pwk="choose"]')].find(b => /꾸민 문의 기록 체계/.test(b.textContent)).click()`); await sleep(250);
  const ln = await ev(`[...document.querySelectorAll("#wt .pwk-ln a")].map(a => a.getAttribute("href")).join(" ")`); ok(ln === "../home/#work/pw/t/" + encodeURIComponent("꾸민 문의 기록 체계"), "원래 방 링크: " + ln);
  ok(/이을 일 고름 · 저장 안 함/.test(await text("#wt .pwk-do")), "고름 상태");
  await ev(`document.querySelector('#wt .pwk-way [data-pwk="drop"]').click()`); await sleep(200); ok(await ev(pwkCount("way")) === 0, "빼기");
  await ev(`document.querySelector('#wt .pwk-way [data-pwk="undrop"]').click()`); await sleep(200); ok(await ev(pwkCount("way")) === 1, "되돌리기");
  const after = await docs(), made = after.filter(k => !before.includes(k));
  ok(!made.some(k => /^(ai|cmd|vault|pw\.|ad\.data|ops|taskwork|vo\.in)/.test(k)), "볼트 · 맥 · 태스크 쪽 문서가 생김: " + made);
  ok(JSON.stringify((await ev(`window.__fakeDocs()["ad.talk/1-1"].data.turns.length`))) === "2", "대화 기록이 바뀜");
  /* 같은 제안 두 번 · 다시 들어오기 — 대화 칸은 한 벌만(덧붙지 않음) · 아무것도 안 보냄 · 고친 글 · 고른 일은 그대로 · 완료 기준 칸 그대로 */
  await ev(`document.querySelector('#wt .pwk-do [data-pwk="log"]').click()`); await sleep(200);
  const box2 = await ev(`document.getElementById("wt-in").value`); ok(box2 === box, "두 번 누르면 칸 글이 달라짐/덧붙음");
  ok(!(await docs()).some(k => !before.includes(k) && /^ai\//.test(k)), "보냄");
  await P.send("Page.reload"); await waitFor(`document.querySelector("#wt .pwk") && WT.cur() === "1-1"`, 12000, "다시 들어옴"); await sleep(200);
  ok(/표에 적기/.test(await ev(`document.querySelector('#wt .pwk-do [data-pwk-edit]').value`)), "고친 글이 사라짐");
  ok(/이을 일 고름 · 저장 안 함/.test(await text("#wt .pwk-do")), "고른 일이 사라짐");
  ok(await ev(`!!document.querySelector("#wt .ad-todo") && document.querySelector("#wt .ad-todo").compareDocumentPosition(document.querySelector("#wt .pwk")) & Node.DOCUMENT_POSITION_FOLLOWING`), "완료 기준 칸이 없거나 🧭 이 실습 흐름보다 위");
  ok(await ev(`window.__fakeDocs()["ad.talk/1-1"].data.turns.length`) === 2, "다시 들어온 뒤 대화 기록이 바뀜");
});

await test(7, "광고 실습 폰 390 — 대화 아래 「확인하기」 → 진행 칸 · 넘침 없음 · 44", async () => {
  try {
    await size(390); await adRoom();
    await waitFor(`document.querySelector("#wt-msgs [data-pwk-go]")`, 5000, "확인하기 줄"); await ev(`document.querySelector("#wt-msgs [data-pwk-go]").click()`); await sleep(400);
    ok(await ev(`document.getElementById("wt").dataset.tab === "side"`), "진행 칸으로 안 감");
    ok(await ev(`document.querySelector("#wt .pwk").getClientRects().length > 0`), "🧭 이 보이지 않음");
    ok(await ev(`document.documentElement.scrollWidth <= innerWidth + 1`), "넘침 " + await ev(`document.documentElement.scrollWidth`));
    const small = await ev(`[...document.querySelectorAll('#wt .pwk button, #wt .pwk a.btn, #wt .pwk input')].filter(b => b.getClientRects().length && b.getBoundingClientRect().height < 43.5).map(b => b.textContent.trim().slice(0, 16) + ":" + Math.round(b.getBoundingClientRect().height))`);
    ok(!small.length, "작은 단추 " + small.join(", ")); await shot("pwk-390");
    await ev(`document.querySelector('#wt .pwk [data-wt-tab="chat"]').click()`); await sleep(200); ok(await ev(`document.getElementById("wt").dataset.tab === "chat"`), "실습 대화로 돌아가기");
  } finally { await size(1280); }
});

/* ---------- 보완 시험 (8 ~ 12) ---------- */

await test(8, "같은 이름 · 다른 프로젝트 — 줄 · 방 머리 · 방 규칙 · T3 어디에도 안 이어짐 · 보류 일 결재는 내 확인에 안 나옴", async () => {
  PATCH = { "ops.board/main": withOps(
    op("x7", "어디에도 없는 일", { t: "어디에도 없는 일", kind: "security", why: "다른 프로젝트의 꾸민 보안 판단", next: "" }, { project: "다른 꾸민 프로젝트", href: "../pw/#t/" + encodeURIComponent("어디에도 없는 일") }),
    op("h1", "하위 일 멈춤", { t: "하위 일 멈춤", kind: "security", why: "멈춘 일의 꾸민 판단", next: "" }, { project: "나 프로젝트 하위" })),
    /* 보류 일을 사람이 직접 맡은 표시(작업실 worker) — 보류는 내 확인 · 직접에 안 나와야 */
    "pw.data/main": pwWith(d => { d.tasks.push({ key: "k12", name: "하위 일 멈춤", project: "나하위", status: "보류", worker: "직접", next: "", log: [] }); }) };
  try {
    await size(1280); await hub(); await openAll();
    /* 같은 제목 줄 둘 — 태스크(없음 프로젝트) · 다른 프로젝트 업무. 일 번호가 다르다 */
    const wks = await ev(`[...document.querySelectorAll("#th-list .th-row:not(.th-nowr)")].filter(r => r.querySelector(".th-t").textContent.trim() === "어디에도 없는 일").map(r => r.getAttribute("data-wk"))`);
    ok(wks.length === 2 && wks[0] !== wks[1], "같은 제목 줄: " + JSON.stringify(wks));
    const other = [];
    for (const w of wks) { await pick("어디에도 없는 일", `document.querySelector('#th-list .th-row:not(.th-nowr)[data-wk="${w}"]')`); other.push((await roomHrefs()).join(" ")); }
    /* 태스크 방 — 내 확인은 같은 프로젝트(없음 = 없음)의 d1 하나만 · 다른 프로젝트 업무는 원래 방 단추 없이 업무 자세히로만 */
    ok(other.some(h => /#today\/ops\/d1/.test(h) && !/x7/.test(h) && /#work\/pw\/t\//.test(h)), "태스크 방 결재 링크: " + JSON.stringify(other));
    ok(other.some(h => /#today\/ops\/x7/.test(h) && !/#work\/pw\/t\//.test(h) && !/d1/.test(h)), "다른 프로젝트 업무 방: " + JSON.stringify(other));
    /* 방 머리 · 방 규칙(틀 안 작업실이 받는 값) — 실제 BR_ROOM */
    const hb = await ev(`JSON.stringify(window.BR_ROOM.hub("어디에도 없는 일"))`), cx = await ev(`window.BR_ROOM.ctx("어디에도 없는 일")`);
    ok(/"mine":1/.test(hb) && /#today\/ops\/d1/.test(hb) && !/x7/.test(hb), "방 머리: " + hb);
    ok(/꾸민 보안 판단/.test(cx) && !/다른 프로젝트의 꾸민|다른 꾸민 프로젝트/.test(cx), "방 규칙에 다른 프로젝트 업무: " + cx.slice(0, 300));
      /* T3 초안 */
    await pick("어디에도 없는 일", `document.querySelector('#th-list .th-row[data-k="어디에도 없는 일"]')`); await click('#th-room [data-act="t3open"]');
    await waitFor(`document.querySelector('#th-room a[href^="t3code://"]')`, 5000, "T3 초안 링크");
    const pr = await ev(`decodeURIComponent(new URL(document.querySelector('#th-room a[href^="t3code://"]').href).searchParams.get("prompt") || "")`);
    ok(!/다른 꾸민 프로젝트|다른 프로젝트의 꾸민/.test(pr), "T3 초안에 다른 프로젝트 업무");
    /* 보류 일 — 결재 칸이 붙어도(같은 프로젝트) 내 확인 · 직접에 안 나옴 */
    /* 보류 일의 결재 업무는 홈이 판에서 따로 빼 둔다(home-ops-view.js opsSync) — 방 규칙 · 방 머리에 안 붙음 */
    ok(!/홈 업무 판의 지금 값|멈춘 일의 꾸민 판단/.test(await ev(`window.BR_ROOM.ctx("하위 일 멈춤")`)), "보류 일 방 규칙에 결재 업무");
    ok(/"mine":0/.test(await ev(`JSON.stringify(window.BR_ROOM.hub("하위 일 멈춤"))`)), "보류 일 방 머리에 내 확인");
    await click(`.th-f[data-f="hold"]`); await sleep(250); await openAll();
    ok(!(await ev(`!!${rowOf("하위 일 멈춤")}.querySelector(".th-b.warn")`)), "보류 줄에 ✋ 내 확인");
    await pick("하위 일 멈춤"); ok(!(await ev(`!!document.querySelector("#th-room a.pill.warn")`)), "보류 방에 ✋ 결재");
    for (const f of ["mine", "direct"]) {
      await click(`.th-f[data-f="${f}"]`); await sleep(250); await openAll();
      const L = await text("#th-list"), n = +(await text(`.th-f[data-f="${f}"] .num`));
      ok(!/하위 일 멈춤/.test(L), f + " 에 보류 일"); ok(n === await ev(rowsShown) || (n === 0 && /없어요/.test(L)), f + " 칩 수 " + n);
    }
    await click(`.th-f[data-f="hold"]`); await sleep(250); await openAll(); ok(/하위 일 멈춤/.test(await text("#th-list")), "보류에서는 보임");
  } finally { PATCH = null; }
});

await test(9, "T3 기록 — 같은 일 번호가 적힌 로그만 · 날짜만 맞는 기록은 「최근 기록 · 결과 미확인」 · 초안은 /log 후보로만", async () => {
  /* 먼저 번호를 실제 초안에서 읽는다 */
  await size(1280); await hub(); await openAll();
  await pick("따로 콘텐츠 대본 쓰기"); await click('#th-room [data-act="t3open"]');
  await waitFor(`document.querySelector('#th-room a[href^="t3code://"]')`, 5000, "T3 초안 링크");
  const pr = await ev(`decodeURIComponent(new URL(document.querySelector('#th-room a[href^="t3code://"]').href).searchParams.get("prompt") || "")`);
  const wk = (/같은 일 번호: (wk-[0-9a-f]{8})/.exec(pr) || [])[1]; ok(wk, "초안에 번호 없음");
  ok(/\/log 후보/.test(pr) && /확인 전에는 태스크 노트 · 로그를 직접 고치지 않아요/.test(pr) && !/태스크 노트 로그에 「T3/.test(pr), "초안이 노트 · 로그를 직접 쓰라고 함");
  ok(/자동으로 완료 처리하지/.test(pr) && /막힌 이유/.test(pr), "마감 검증 안내");
  PATCH = {
    "marks/prio": Object.assign({}, HOME["marks/prio"], { sent: { "어디에도 없는 일": new Date().toISOString(), "따로 콘텐츠 대본 쓰기": new Date(Date.now() - 86400e3).toISOString() } }),
    "pw.data/main": pwWith(d => {
      d.tasks.find(t => t.name === "어디에도 없는 일").log = [`[${KDAY}] 수정 | 같은 날 다른 일 기록 — wk-00000000 다른 번호`];
      d.tasks.find(t => t.name === "따로 콘텐츠 대본 쓰기").log = [`[${KDAY}] T3 | ${wk} 대본 초안 확인함`, `[${KDAY}] 수정 | 그 뒤 다른 메모`];
    }) };
  try {
    await hub(); await openAll();
    await pick("어디에도 없는 일"); const a = await text("#th-room");
    await pick("따로 콘텐츠 대본 쓰기"); const b = await text("#th-room");
    ok(/T3 초안 열기 요청 .* 결과 미확인/.test(a) && /최근 (기록|진행)/.test(await ev(`document.querySelector("#th-room").textContent + ([...document.querySelectorAll("#th-room [title]")].map(x => x.title).join(" "))`) || a) && !/T3 기록|요청 뒤/.test(a), "번호 없는 기록이 결과로: " + JSON.stringify([...a.matchAll(/.{0,40}(T3 기록|요청 뒤|최근 기록|결과 미확인).{0,40}/g)].map(x => x[0])));
    ok(new RegExp("🧵 T3 기록 · " + wk + ".*대본 초안 확인함").test(b) && !/결과 미확인|요청 뒤|T3 기록[^🧵]{0,60}그 뒤 다른 메모/.test(b) /* 「최근 진행」 칸은 그 일의 마지막 기록을 따로 보인다 */, "번호 있는 기록: " + JSON.stringify([...b.matchAll(/.{0,60}(T3 기록|요청 뒤|결과 미확인|그 뒤 다른 메모).{0,80}/g)].map(x => x[0])));
  } finally { PATCH = null; }
});

await test(10, "쓰던 글 보존 — /log 제안은 뒤에 붙임 · 연타 한 번 · 빈 글 막음 · 다른 과에 안 섞임", async () => {
  await size(1280); await adRoom();
  await ev(`(() => { const t = document.getElementById("wt-in"); t.value = "쓰던 말 그대로 두기"; t.dispatchEvent(new Event("input", { bubbles: true })); })()`);
  await ev(`document.querySelector('#wt .pwk-do [data-pwk="log"]').click(); document.querySelector('#wt .pwk-do [data-pwk="log"]').click()`); await sleep(300);
  const v = await ev(`document.getElementById("wt-in").value`);
  ok(/^쓰던 말 그대로 두기\n\n\/log/.test(v), "쓰던 글이 사라지거나 앞에 안 남음: " + v.slice(0, 80)); ok((v.match(/\/log/g) || []).length === 1, "연타로 두 번 붙음");
  await sleep(1600); await ev(`document.querySelector('#wt .pwk-do [data-pwk="log"]').click()`); await sleep(250);
  ok(await ev(`document.getElementById("wt-in").value`) === v, "같은 제안이 다시 붙음");
  /* 빈 글 */
  await ev(`(() => { const t = document.querySelectorAll('#wt .pwk-do [data-pwk-edit]')[1]; t.focus(); t.value = "   "; t.dispatchEvent(new Event("input", { bubbles: true })); t.blur(); })()`); await sleep(200);
  await ev(`document.querySelectorAll('#wt .pwk-do [data-pwk="log"]')[1].click()`); await sleep(250);
  ok(await ev(`document.getElementById("wt-in").value`) === v, "빈 글이 들어감");
  ok(!/\/log 제안 넣음/.test(await ev(`document.querySelectorAll('#wt .pwk-do .pwk-c')[1].textContent`)), "빈 글인데 넣음 표시");
  /* 다른 과 — 섞이지 않음 · 돌아오면 그대로 */
  await ev(`location.hash = "#book/1-2"`); await waitFor(`WT.cur() === "1-2"`, 6000, "1-2 과"); await sleep(250);
  ok(!/\/log|쓰던 말/.test(await ev(`document.getElementById("wt-in").value`)), "다른 과 칸에 섞임");
  await ev(`location.hash = "#book/1-1"`); await waitFor(`WT.cur() === "1-1"`, 6000, "1-1 과"); await sleep(250);
  ok(await ev(`document.getElementById("wt-in").value`) === v, "돌아오니 쓰던 글이 바뀜");
  ok(await ev(`window.__fakeDocs()["ad.talk/1-1"].data.turns.length`) === 2, "대화 기록이 바뀜(보냄)");
});

const AD_T2 = [
  { role: "user", content: "문의가 들어올 때마다 계약 결과를 남기자", at: iso(-1800e3) },
  { role: "assistant", content: "좋아요. 계약 결과 칸은 날짜와 금액으로 나눠요. 이건 어떻게 생각해요?", at: iso(-1790e3) }
];
await test(11, "보통 말투 · 직접 고르기 · 설계 💡 · 기존 일 목록(같은 일 · 자기 자신 · 보류) · 원래 자리로", async () => {
  const adData = JSON.parse(JSON.stringify(AD["ad.data/main"])); adData.tasks.find(t => t.id === "1-2").status = "보류";
  PATCH = { "ad.talk/1-2": { at: iso(-1790e3), title: "대화", turns: AD_T2, past: [] }, "ad.data/main": adData,
    "pw.data/main": { updatedAt: iso(), projects: [], tasks: [{ key: "z1", name: "꾸민 문의 기록 체계", project: "꾸민 고객 응대", status: "할일", log: [] },
      { key: "z2", name: "1-2와 이어 둔 작업실 일", project: "꾸민 실습", status: "보류", ad: "1-2", log: [] }, { key: "z3", name: "이 과와 이어 둔 작업실 일", project: "꾸민 실습", status: "할일", ad: "1-1", log: [] }] } };
  try {
    await size(1280); await adRoom("1-2"); const before = await docs();
    ok(await ev(pwkCount("way")) === 1 && /문의가 들어올 때마다 계약 결과를 남기자/.test(await text("#wt .pwk-way")) && /근거 · 내 말/.test(await text("#wt .pwk-way")), "보통 말투 반복 후보");
    ok(await ev(pwkCount("do")) === 0, "할 일 후보가 저절로 생김");
    /* 직접 고르기 — 실제 문장 · 묻는 문장도 고를 수는 있음 */
    await ev(`document.querySelector("#wt .pwk-pin").open = true`); await sleep(150);
    await ev(`[...document.querySelectorAll('#wt .pwk-sl li')].find(li => /계약 결과 칸은 날짜와 금액으로 나눠요/.test(li.textContent)).querySelector('[data-pwk="pin"][data-k="do"]').click()`); await sleep(250);
    ok(await ev(pwkCount("do")) === 1 && /직접 고름 · Brainy 답/.test(await text("#wt .pwk-do")), "직접 고른 문장이 할 일 후보로");
    ok(await ev(`document.querySelector("#wt .pwk-pin").open`), "고른 뒤 고르기 칸이 닫힘");
    /* 설계 💡 — 시작 조건 · 스킬 · 지킬 선은 글 · 분류표에서 */
    await ev(`document.querySelector('#wt .pwk-way .pwk-plan').open = true; document.querySelector('#wt .pwk-way [data-pwk="hint"]').click()`); await sleep(250);
    const f = await ev(`Object.fromEntries([...document.querySelectorAll('#wt .pwk-way [data-pwk-f]')].map(i => [i.dataset.k, i.value]))`);
    ok(f.in === "문의가 들어올 때마다" && /email-ops/.test(f.skill) && /사용자 검수/.test(f.who) && !f.steps, "💡 제안: " + JSON.stringify(f));
    await ev(`(() => { const i = document.querySelector('#wt .pwk-way [data-pwk-f][data-k="steps"]'); i.focus(); i.value = "1 기록표 → 2 계약 여부"; i.dispatchEvent(new Event("input", { bubbles: true })); i.blur(); })()`); await sleep(200);
    await ev(`document.querySelector('#wt .pwk-way [data-pwk="log"]').click()`); await sleep(300);
    const box = await ev(`document.getElementById("wt-in").value`);
    ok(/반복 설계\(정하고 나서 실행\)/.test(box) && /순서: 1 기록표 → 2 계약 여부/.test(box) && /email-ops/.test(box) && /새로 만들지 말고/.test(box), "/log 제안에 설계: " + box.slice(0, 300));
    /* 1-1 에서 기존 일 목록 — 1-2 한 줄(이어 둔 작업실 일은 같은 일) · 이 과와 이어 둔 일은 자기 자신 · 보류는 다시 안 염 */
    /* 사람이 목차를 누르면 대화 칸 커서가 먼저 빠진다 — 커서가 있으면 앱이 화면을 다시 그리지 않음(한글 조합 보호) */
    await ev(`document.activeElement.blur(), location.hash = "#book/1-1"`); await waitFor(`WT.cur() === "1-1"`, 6000, "1-1"); await sleep(400);
    ok(await ev(`!!document.querySelector("#wt .pwk")`), "1-1 🧭 없음 — " + (await ev(`location.hash + " " + (document.getElementById("wt") || {}).dataset?.tab`)));
    await ev(`document.querySelector('#wt .pwk-do [data-pwk="pick"]').click()`);
    await waitFor(`/꾸민 문의 기록 체계/.test(document.querySelector("#wt .pwk-pick")?.textContent || "")`, 5000, "작업실 목록");
    const pk = await text("#wt .pwk-pr");
    ok(!/이어 둔 작업실 일/.test(pk), "같은 일 · 자기 자신이 목록에: " + pk); const n12 = await ev(`[...document.querySelectorAll('#wt .pwk-pr [data-pwk="choose"]')].filter(b => /^1-2 /.test(b.textContent)).length`);
    ok(n12 === 1 && /보류 \(다시 열지 않음\)/.test(pk), "1-2 한 줄(" + n12 + ") · 보류 표시: " + pk);
    await ev(`[...document.querySelectorAll('#wt .pwk-pr [data-pwk="choose"]')].find(b => /^1-2 /.test(b.textContent)).click()`); await sleep(250);
    ok(/다시 열지 않아요/.test(await text("#wt .pwk-do .pwk-ln")), "보류 일 고름 안내");
    await ev(`document.activeElement.blur(), document.querySelector('#wt .pwk-do .pwk-ln a[data-pwk-back]').click()`); await waitFor(`WT.cur() === "1-2" && document.querySelector("#wt .pwk")`, 6000, "1-2 로 감"); await sleep(250);
    const bk = await ev(`[...document.querySelectorAll("#wt .pwk-back a")].map(a => a.getAttribute("href") + " " + a.textContent).join("|")`);
    ok(/^#book\/1-1 .*원래 자리/.test(bk), "원래 자리로 단추: " + bk);
    ok(/원래 자리/.test(await text("#wt-msgs")), "대화 아래에도 원래 자리로");
    await ev(`document.activeElement.blur(), document.querySelector("#wt .pwk-back a").click()`); await waitFor(`WT.cur() === "1-1"`, 6000, "1-1 로 돌아옴"); await sleep(200);
    ok(!(await ev(`!!document.querySelector("#wt .pwk-back")`)), "돌아온 뒤에도 돌아가기 단추");
    ok(await ev(`(window.__fakeDocs()["ad.data/main"].data.tasks.find(t => t.id === "1-2") || {}).status`) === "보류", "보류 과가 다시 열림");
    const made = (await docs()).filter(k => !before.includes(k)); ok(!made.some(k => /^(ai|cmd|vault|pw\.|ad\.data|ops|taskwork|vo\.in)/.test(k)), "문서가 생김: " + made);
  } finally { PATCH = null; }
});

const hidJs = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); };
await test(12, "강의 실습 칸 — 같은 🧭 · 붙이기 · 끝난 칸 다시 안 염 · 390 · 홈은 강의 자료 연결로 실습방", async () => {
  const cr = JSON.parse(JSON.stringify(AD["cr.data/main"]));
  cr.courses[0].map = "꾸민 폴더/꾸민 지도.md"; cr.courses[0].parts = [{ name: "Part 1", cells: [
    { key: "c1", title: "꾸민 칸 하나", st: "todo", line: 1, req: [{ id: "r1", t: "꾸민 요구 하나" }], chk: [], out: ["꾸민 결과 하나"] },
    { key: "c2", title: "꾸민 칸 둘", st: "done", line: 2, req: [{ id: "r2", t: "꾸민 요구 둘", ok: true }], chk: [], out: [] }] }];
  cr.courses[0].tasks = [{ name: "따로 콘텐츠 대본 쓰기", crit: [] }];
  PATCH = { "cr.data/main": cr, ["cr.talk/cA-c" + hidJs("c1")]: { at: iso(-600e3), title: "대화", turns: [{ role: "user", content: "매주 결과를 정리해서 올리자", at: iso(-600e3) }], past: [] } };
  try {
    for (const w of [1280, 390]) {
      await size(w); await fresh(); await P.send("Page.navigate", { url: BASE + "/course/index.html#cell/cA/c1" });
      await waitFor(`document.querySelector("#wt .pwk") || document.querySelector("#wt-msgs [data-pwk-go]")`, 12000, "강의 실습 칸의 🧭");
      if (w < 700) { await ev(`document.querySelector("#wt-msgs [data-pwk-go]").click()`); await sleep(400); }
      await sleep(200);
      ok(await ev(pwkCount("way")) === 1 && /매주 결과를 정리해서 올리자/.test(await text("#wt .pwk-way")), w + " 강의 칸 반복 후보");
      ok(await ev(`document.documentElement.scrollWidth <= innerWidth + 1`), w + " 넘침");
      const small = await ev(`[...document.querySelectorAll('#wt .pwk button, #wt .pwk a.btn, #wt .pwk input, #wt .pwk summary')].filter(b => b.getClientRects().length && b.getBoundingClientRect().height < 43.5).map(b => b.textContent.trim().slice(0, 16) + ":" + Math.round(b.getBoundingClientRect().height))`);
      ok(!small.length, w + " 작은 단추 " + small.join(", ")); await shot("pwk-course-" + w);
    }
    await size(1280);
    await ev(`(() => { const t = document.getElementById("wt-in"); t.value = "강의 칸 쓰던 말"; t.dispatchEvent(new Event("input", { bubbles: true })); })()`);
    await ev(`document.querySelector('#wt .pwk-way [data-pwk="log"]').click()`); await sleep(300);
    const v = await ev(`document.getElementById("wt-in").value`); ok(/^강의 칸 쓰던 말\n\n\/log/.test(v) && /강의 실습 강의가 · 꾸민 칸 하나/.test(v), "강의 칸 /log: " + v.slice(0, 160));
    await ev(`document.querySelector('#wt .pwk-way [data-pwk="pick"]').click()`); await waitFor(`/꾸민 칸 둘/.test(document.querySelector("#wt .pwk-pick")?.textContent || "")`, 5000, "같은 강의 칸 목록");
    const pk = await text("#wt .pwk-pr"); ok(!/꾸민 칸 하나/.test(pk) && /꾸민 칸 둘.*완료 \(다시 열지 않음\)/.test(pk), "자기 칸 · 끝난 칸: " + pk);
    /* 홈 — 강의 자료(tasks[].name)에 이름이 그대로 있는 일은 낱말(대본)보다 먼저 실습방 · 👀 강의 실습 */
    PATCH = { "cr.data/main": cr };
    await hub(); await openAll();
    await waitFor(`${rowOf("따로 콘텐츠 대본 쓰기")} && /광고 · 강의 실습/.test(${rowOf("따로 콘텐츠 대본 쓰기")}.closest(".th-pk").querySelector(".th-pkn").textContent)`, 6000, "강의 자료 연결");
    const sec = await ev(`${rowOf("따로 콘텐츠 대본 쓰기")}.closest(".th-pk").querySelector(".th-pkn").textContent`);
    ok(/광고 · 강의 실습/.test(sec), "실습방이 아님: " + sec);
    await pick("따로 콘텐츠 대본 쓰기"); ok(/강의 실습 · 강의가/.test(await text("#th-room")), "방에 강의 실습 보기");
    const eye = (await roomHrefs()).join(" "); ok(/course\/.*#task\//.test(eye), "강의 실습 보기 링크: " + eye);
    await pick("강의 실습 마치기 Part 3");
    const noMatch = await ev(`!!document.querySelector('#th-room a[href*="course/"][href*="#task/"]')`);
    ok(!noMatch, "연결된 강의가 없는 일에 제목만 보고 강의 링크를 붙임");
  } finally { PATCH = null; await size(1280); }
});

const clipStub = `(Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: t => { window.__clip = t; return Promise.resolve(); } } }), 1)`;
const aiReqs = `Object.entries(JSON.parse(localStorage.getItem("__fakedb") || "{}")).filter(([p, r]) => /^ai\\//.test(p) && r.data && Array.isArray(r.data.input)).map(([p, r]) => r.data)`;
const wkOf = n => ev(`${rowOf(n)}.getAttribute("data-wk")`);

await test(13, "첫 화면 = 업무 대화 — 주소 없이 열면 · 아래 탭 한 번 · 마지막에 고른 일 · 최근 대화가 있는 열린 일 · 옛 주소 그대로", async () => {
  await size(1280); await fresh(); await P.send("Page.navigate", { url: BASE + "/home/index.html" });
  await waitFor(`location.hash === "#work/now" && document.getElementById("wt-now")`, 12000, "주소 없이 열면 업무진행(2026-12-30 세 탭)");
  await ev(`location.hash = "#work/talk", true`);   /* 업무 대화는 업무진행 「세부」 · 주소 그대로 */
  await waitFor(`location.hash === "#work/talk" && document.querySelector("#th-room .tt.on #wt-in")`, 12000, "업무 대화");
  ok(await ev(`!!document.querySelector('.tabs .tab[data-sec="run"][aria-selected="true"]') && !!document.querySelector('#sb-talk[aria-selected="true"]')`), "아래 탭 「업무」 · 💬 대화 칸 표시");
  ok(!(await ev(`!!document.querySelector("#app > .foot")`)), "대화 화면에 앱 모음 · 꼬리 글");
  await pick("광고 세트 만들기");
  await P.send("Page.navigate", { url: BASE + "/home/index.html#today" }); await waitFor(`document.querySelector(".tabs .tab[data-sec=run][aria-selected=true]")`, 12000, "#today 그대로 업무진행");
  await ev(`location.hash = "#work/talk", true`); await waitFor(`location.hash === "#work/talk" && document.querySelector("#th-room .th-tt")`, 8000, "업무 탭 윗줄 💬 대화 한 번");   /* 2026-12-29 — 업무 대화는 「업무」 탭 윗줄 첫 칸 */
  ok((await text("#th-room .th-tt")).trim() === "광고 세트 만들기", "아래 탭으로 오면 고른 일");
  await P.send("Page.navigate", { url: BASE + "/home/index.html?re=1#work/talk" }); await waitFor(`document.querySelector("#th-room .th-tt")`, 12000, "다시 열기");
  ok((await text("#th-room .th-tt")).trim() === "광고 세트 만들기" && /마지막에 고른 일/.test(await text("#th-room .th-why")), "다시 열면 마지막에 고른 일: " + await text("#th-room .th-th"));
  for (const h of ["#work", "#work/pw", "#today/ops", "#wiki"]) { await ev(`location.hash = ${JSON.stringify(h)}`); await sleep(400); ok(!(await ev(`!!document.querySelector(".th-app")`)), h + " 가 업무 대화로 감"); }
  /* 고른 적 없으면 — 실제 대화 문서의 마지막 말 시각으로(열린 일 중) */
  PATCH = { "pw.talk/k10": { at: iso(-60e3), title: "", past: [], turns: [{ role: "user", content: "꾸민 말", at: iso(-120e3) }, { role: "assistant", content: "꾸민 답", at: iso(-60e3) }] },
    "pw.talk/k8": { at: iso(-86400e3), title: "", past: [], turns: [{ role: "user", content: "오래된 꾸민 말", at: iso(-86400e3) }] } };
  try {
    await hub();
    ok((await text("#th-room .th-tt")).trim() === "따로 콘텐츠 대본 쓰기" && /가장 최근 대화가 있는 열린 일/.test(await text("#th-room .th-why")), "최근 대화 일: " + await text("#th-room .th-th"));
    ok(await ev("WT.cur()") === "pw.talk/k10" && /꾸민 답/.test(await text("#wt-msgs")), "그 일의 원래 대화가 보임");
  } finally { PATCH = null; }
});

await test(14, "전문방 — 빈 방도 열림 · 입력 재료 → 스킬 → 결과 → 검수 · 새 일은 /log 제안만 · 방 바로가기 · 보내는 맥락에 방 흐름과 이번 일 범위", async () => {
  await size(1280); await hub(); const before = await docs();
  const em = await ev(`[...document.querySelectorAll(".th-empties a")].map(a => a.textContent.trim() + "→" + a.getAttribute("href"))`);
  for (const [k, l] of [["subtitle", "자막"], ["voice", "음성 · 소리 검수"], ["shorts", "쇼츠 초안"]]) ok(em.some(x => x.includes(l) && x.endsWith("#work/talk/skill/" + k)), "빈 방 링크 " + l + ": " + em);
  const room = async (k) => { await ev(`location.hash = "#work/talk/skill/${k}"`); await waitFor(`document.querySelector("#th-room.th-rhome")`, 5000, "전문방 " + k); await sleep(150); return text("#th-room"); };
  let t = await room("subtitle");
  ok(/입력 재료/.test(t) && /스킬/.test(t) && /결과/.test(t) && /사람이 검수/.test(t) && /subtitle-review/.test(t), "흐름: " + t.slice(0, 300));
  ok(/아직 이 방에 열린 일이 없어요/.test(t), "빈 방 안내");
  const lg = await ev(`document.getElementById("th-rlog").value`); ok(/^\/log/.test(lg) && /쓸 스킬: .*subtitle-review/.test(lg) && /자막/.test(lg), "/log 제안: " + lg.slice(0, 200));
  await ev(clipStub); await click('[data-act="throomlog"]'); await sleep(150);
  ok(await ev("window.__clip") === lg && /아직 아무것도 만들지 않았어요/.test(await text("#th-rlog-msg")), "복사만");
  t = await room("voice"); ok(/음성 · 소리 검수/.test(t) && /mixer/.test(t) && /video-editing/.test(t) && /음성 복제 · 새 음성 자동 생성은 하지 않는다/.test(t), "음성 = 소리 검수만: " + t.slice(0, 300));
  t = await room("shorts"); ok(/shorts-draft/.test(t) && /content-check/.test(t), "쇼츠 스킬");
  t = await room("script"); ok(/따로 콘텐츠 대본 쓰기/.test(t) && /이 방의 열린 일 · 1/.test(t), "방 안 열린 일");
  await pick("따로 콘텐츠 대본 쓰기", `document.querySelector("#th-room .th-big")`);
  const crumb = await ev(`[...document.querySelectorAll("#th-room .th-crumb")].map(a => a.textContent + "→" + (a.getAttribute("href") || "")).join(" ")`);
  ok(/다 프로젝트 따로→#work\/talk\/%EB/.test(crumb) && /대본 · 기획→#work\/talk\/.*\/script/.test(crumb), "프로젝트 › 방 › 일 길: " + crumb);
  await ev(`location.hash = "#work/talk/skill/zzz"`); await sleep(400); ok(/찾지 못했어요/.test(await text("#th-room")), "모르는 방");
  const after = await docs(); ok(after.filter(k => !before.includes(k) && !/^(marks|ui|seen|use\.)/.test(k)).length === 0, "방 보기 · 제안만으로 문서가 생김");
  /* 실제로 보내는 맥락 — 이 방 흐름 · 스킬 · 이번 일 범위(한 건으로 전체 규칙을 바꾸지 않음) */
  await ev(`location.hash = "#work/talk/id/" + ${JSON.stringify(await wkOf("따로 콘텐츠 대본 쓰기"))}`); await waitFor(`WT.cur() === "pw.talk/k10"`, 6000, "그 일 대화");
  await ev(`(() => { const ta = document.getElementById("wt-in"); ta.focus(); ta.value = "이어서 해 줘"; ta.dispatchEvent(new Event("input", { bubbles: true })); document.getElementById("wt-go").click(); return 1; })()`);
  await waitFor(`${aiReqs}.length === 1`, 8000, "요청 하나");
  const q = JSON.stringify((await ev(aiReqs))[0].input);
  ok(/전문방 흐름: 입력 재료/.test(q) && /스킬/.test(q) && /이번 일 범위: 이 태스크 「따로 콘텐츠 대본 쓰기」 하나/.test(q) && /한 건으로 전체 규칙을 바꾸지 않음/.test(q), "보낸 맥락: " + q.slice(0, 600));
});

await test(15, "✋ 승인 · 막힘 — 보류 · 끝 뺌 · 결재 한 장으로만 · 실습에서 온 일은 /log 제안 · 일 번호(wk-)로 찾기", async () => {
  PATCH = { "ops.board/main": withOps(
    op("b1", "하위 일 하나", { t: "하위 일 하나", kind: "work", why: "", next: "" }, { project: "나 프로젝트 하위", state: "blocked" }),
    op("p1", "광고 세트 만들기", { t: "광고 세트 만들기", kind: "security", why: "꾸민 실습 판단", next: "" }, { project: "가 프로젝트 큰 방향" }),
    op("h2", "하위 일 멈춤", { t: "하위 일 멈춤", kind: "security", why: "멈춘 일 판단", next: "" }, { project: "나 프로젝트 하위" })),
    "pw.data/main": pwWith(d => { d.tasks.push({ key: "k12", name: "하위 일 멈춤", project: "나하위", status: "보류", next: "", log: [] }); }) };
  try {
    await size(1280); await hub(); const before = await docs();
    await click(".th-boxb"); await waitFor(`!document.getElementById("th-box").hidden && document.querySelector("#th-box .th-bi")`, 4000, "승인 · 막힘");
    const B = await text("#th-box");
    ok(/어디에도 없는 일/.test(B) && /광고 세트 만들기/.test(B) && !/하위 일 멈춤/.test(B), "보류 뺌 · 열린 일: " + B.slice(0, 300));
    const go = await ev(`[...document.querySelectorAll("#th-box a.btn")].map(a => a.getAttribute("href"))`);
    ok(go.includes("#today/ops/d1") && go.includes("#today/ops/p1") && !go.some(h => /h2/.test(h)), "결재 한 장 링크: " + go);
    ok(!(await ev(`!!document.querySelector('#th-box [data-act^="opsok"], #th-box [data-act*="accept"], #th-box [data-act="ask"]')`)), "승인 단추");
    const blk = await ev(`[...document.querySelectorAll("#th-box .th-bi")].map(x => x.textContent).find(x => /하위 일 하나/.test(x)) || ""`);
    ok(/⛔ 막힘 1/.test(blk), "막힘: " + blk.slice(0, 200));
    ok(await ev(`[...document.querySelectorAll("#th-box .th-bi")].filter(x => /광고 세트 만들기/.test(x.textContent)).every(x => x.querySelector('[data-act="thboxlog"]'))`), "실습 일에 /log 제안 단추");
    ok(!(await ev(`[...document.querySelectorAll("#th-box .th-bi")].some(x => /어디에도 없는 일/.test(x.textContent) && x.querySelector('[data-act="thboxlog"]'))`)), "실습 아닌 일에 /log 단추");
    await ev(clipStub); await click('#th-box [data-act="thboxlog"]'); await sleep(150);
    const lg = await ev("window.__clip"); ok(/^\/log/.test(lg) && /광고 세트 만들기/.test(lg) && /만들거나 완료로 적지 말아/.test(lg), "/log 제안: " + String(lg).slice(0, 200));
    await click('.th-boxb'); await sleep(200);
    const wk = await wkOf("하위 일 하나");
    await ev(`(() => { const i = document.getElementById("th-q"); i.focus(); i.value = ${JSON.stringify(wk)}; i.dispatchEvent(new InputEvent("input", { bubbles: true })); })()`); await sleep(250);
    const L = await ev(`[...document.querySelectorAll("#th-list .th-row:not(.th-nowr)")].map(r => r.querySelector(".th-t").textContent.trim())`);
    ok(L.length === 1 && L[0] === "하위 일 하나", "번호로 찾기: " + L); ok(!(await ev(`!!document.getElementById("th-log")`)), "번호 찾기에 새 일 제안");
    const after = await docs(); ok(after.filter(k => !before.includes(k) && !/^(marks|ui|seen|use\.)/.test(k)).length === 0, "보기만으로 문서가 생김");
  } finally { PATCH = null; }
});

await test(16, "Slack — 꾸민 설정만 · 전문방 채널 · 스레드 · 업무 입구 · 틀린 값 버림 · 없으면 그대로 · 복사는 번호와 이 일 주소만", async () => {
  await size(1280); await hub();
  ok(!(await ev(`!!document.querySelector(".th-slack")`)), "설정 없는데 Slack 단추");
  const wk = await wkOf("따로 콘텐츠 대본 쓰기");
  PATCH = { "marks/talkSlack": { team: "TFAKE00001", channel: "CFAKE00001", domain: "fake-co.slack.com", threads: { [wk]: "1234567890.123456", "wk-zz": "1" }, rooms: { script: "CFAKE00002", practice: "GFAKE00003", subtitle: "not-a-channel", zzz: "CFAKE00009" } } };
  try {
    await hub(); await openAll();
    await pick("따로 콘텐츠 대본 쓰기"); await waitFor(`document.querySelector("#th-room a.th-slack")`, 5000, "Slack 단추");
    const a = await ev(`JSON.stringify([...document.querySelectorAll("#th-room a.th-slack")].map(a => [a.getAttribute("href"), a.target, a.rel, a.textContent]))`);
    ok(a === JSON.stringify([["https://app.slack.com/client/TFAKE00001/CFAKE00002", "_blank", "noopener", "💬 Slack 「대본 · 기획」 전문방"]]), "스레드: " + a);
    await pick("광고 세트 만들기");
    ok(await ev(`document.querySelector("#th-room a.th-slack").getAttribute("href")`) === "https://app.slack.com/client/TFAKE00001/GFAKE00003" && /광고 · 강의 실습/.test(await text("#th-room a.th-slack")), "실습 방 채널");
    await pick("어디에도 없는 일");
    ok(await ev(`document.querySelector("#th-room a.th-slack").getAttribute("href")`) === "https://app.slack.com/client/TFAKE00001/CFAKE00001" && /업무 입구/.test(await text("#th-room a.th-slack")), "다른 일은 업무 입구");
    await ev(`location.hash = "#work/talk/skill/subtitle"`); await waitFor(`document.querySelector("#th-room.th-rhome a.th-slack")`, 4000, "방 Slack");
    ok(/업무 입구/.test(await text("#th-room a.th-slack")) && await ev(`document.querySelector("#th-room a.th-slack").getAttribute("href")`) === "https://app.slack.com/client/TFAKE00001/CFAKE00001", "틀린 방 채널 값은 버리고 업무 입구");
    /* 번호 · 주소 복사 — 제목 · 대화 없이 */
    await ev(`location.hash = "#work/talk/id/${wk}"`); await waitFor(`document.querySelector('#th-room [data-act="thcopy"]')`, 4000);
    await ev(clipStub); await click('#th-room [data-act="thcopy"]'); await sleep(150);
    const c = await ev("window.__clip"); ok(c === wk + " " + BASE + "/home/index.html#work/talk/id/" + wk, "복사 글: " + c);
    ok(!/대본|콘텐츠|따로/.test(c), "복사 글에 제목");
    ok(JSON.stringify((await ev(`window.__fakeDocs()["marks/talkSlack"]`)).data) === JSON.stringify(PATCH["marks/talkSlack"]), "설정 문서를 고침");
    ok((await ev(`Object.keys(window.__fakeDocs())`)).every(k => !/slack/i.test(k) || k === "marks/talkSlack"), "Slack 쪽 문서가 생김");
    /* 복사한 주소로 다시 열면 그 일 */
    await fresh(); await P.send("Page.navigate", { url: c.split(" ")[1] }); await waitFor(`document.querySelector("#th-room .th-tt")`, 12000, "주소로 열기");
    ok((await text("#th-room .th-tt")).trim() === "따로 콘텐츠 대본 쓰기", "주소로 그 일");
    /* 틀린 설정 — 팀 · 채널이 틀리면 Slack 없이 그대로 */
    PATCH = { "marks/talkSlack": { team: "nope", channel: "CFAKE00001", threads: {}, rooms: { script: "CFAKE00002" } } };
    await hub(); await pick("따로 콘텐츠 대본 쓰기"); await sleep(300);
    ok(!(await ev(`!!document.querySelector(".th-slack")`)), "틀린 설정인데 Slack 단추");
    PATCH = { "marks/talkSlack": { team: "TFAKE00001", channel: "CFAKE00001", threads: { [wk]: "1234567890.123456" }, rooms: {} } };
    await hub(); await pick("따로 콘텐츠 대본 쓰기"); await waitFor(`document.querySelector("#th-room a.th-slack")`, 5000);
    ok(await ev(`document.querySelector("#th-room a.th-slack").getAttribute("href")`) === "https://app.slack.com/client/TFAKE00001/CFAKE00001", "회사 주소 없으면 채널로(스레드 주소 안 만듦)");
  } finally { PATCH = null; }
});

await test(17, "폰 390 — 대화 먼저 · ☰ 방 목록 한 번 · 일 번호 주소 · 쓰던 글이 새로고침 · 다른 일 다녀와도 칸마다 · 보내면 지움 · 틀린 번호", async () => {
  try {
    await size(390); await hub();
    const wk = await ev(`document.querySelector('#th-list .th-row[data-k="광고 세트 만들기"]').getAttribute("data-wk")`);
    await P.send("Page.navigate", { url: BASE + "/home/index.html#work/talk/id/" + wk }); await waitFor(`document.querySelector("#th-room .th-tt") && WT.cur() === "ad.talk/C1"`, 12000, "일 번호 주소");
    ok(await ev(`document.getElementById("th-room").getClientRects().length > 0 && !document.getElementById("th-side").getClientRects().length`), "폰은 대화 먼저");
    await ev(`document.getElementById("wt-in").focus()`); await P.send("Input.insertText", { text: "쓰던 꾸민 말 한글" }); await sleep(200);
    ok(/쓰던 꾸민 말 한글/.test(await ev(`localStorage.getItem("brainy-th-draft")`)), "이 기기에 저장");
    await P.send("Page.reload"); await waitFor(`document.querySelector("#th-room .th-tt") && WT.cur() === "ad.talk/C1"`, 12000, "새로고침"); await sleep(300);
    ok(await ev(`document.getElementById("wt-in").value`) === "쓰던 꾸민 말 한글", "새로고침 뒤 쓰던 글: " + await ev(`document.getElementById("wt-in").value`));
    await click('#th-room [data-act="thpane"][data-v="list"]'); await sleep(150); await openAll();
    ok(await ev(`document.getElementById("th-side").getClientRects().length > 0`), "☰ 방 목록");
    await pick("어디에도 없는 일"); await waitFor(`WT.cur() === "pw.talk/k9"`, 5000);
    ok(await ev(`document.getElementById("th-room").getClientRects().length > 0 && !document.getElementById("th-side").getClientRects().length`), "고르면 바로 대화");
    ok(await ev(`document.getElementById("wt-in").value`) === "", "다른 일 칸에 쓰던 글이 섞임");
    await ev(`history.back()`); await waitFor(`WT.cur() === "ad.talk/C1"`, 6000, "뒤로"); await sleep(300);
    ok(await ev(`document.getElementById("wt-in").value`) === "쓰던 꾸민 말 한글", "돌아오면 쓰던 글");
    await ev(`(() => { document.getElementById("wt-go").click(); return 1; })()`); await waitFor(`${aiReqs}.length === 1`, 8000, "보냄"); await sleep(400);
    ok(!/쓰던 꾸민 말 한글/.test(await ev(`localStorage.getItem("brainy-th-draft") || ""`)), "보낸 뒤에도 쓰던 글이 남음: " + await ev(`JSON.stringify([document.getElementById("wt-in").value, (WT.turns() || []).slice(-2).map(x => [x.role, x.at, (x.content || "").slice(0, 20)])])`));
    ok(await ev(`document.documentElement.scrollWidth <= innerWidth + 1`), "넘침");
    await ev(`location.hash = "#work/talk/id/wk-zzzz"`); await sleep(400); ok(/찾지 못했어요/.test(await text("#th-room")), "틀린 번호");
    await shot("th-390-id");
  } finally { await size(1280); }
});

await test(18, "프로젝트가 맨 위 — 목록 묶음(프로젝트 방 › 방 › 일 · 고른 일 소속) · 프로젝트 방(지난 대화 이어 열기 · 없으면 Slack 프로젝트 방) · 원글은 번호 · 프로젝트 · 제목이 맞을 때만 · 빈 · 끝 · 밖 묶음 길 · 다른 길(태스크 세부) · 1280 · 390 · 320", async () => {
  const PJ = "다 프로젝트 따로", PG = "가 프로젝트 큰 방향", EMPTY = "라 빈 꾸민 프로젝트", enc = encodeURIComponent;
  await size(1280); await hub();
  const wk = await wkOf("따로 콘텐츠 대본 쓰기"), wk2 = await wkOf("강의 실습 마치기 Part 3");
  const snap = HOME["snapshot/main"];
  PATCH = {
    "snapshot/main": Object.assign({}, snap, { projects: snap.projects.concat([{ name: EMPTY, short: "", parent: "", deliverable: "", note: "", metrics: [], milestones: [] }]) }),
    "marks/talkSlack": { team: "TFAKE00001", channel: "CFAKE00001", domain: "fake-co.slack.com", rooms: { script: "CFAKE00002" },
      projects: { [PJ]: { channel: "CFAKE00010", rooms: { script: "CFAKE00011" } }, [PG]: { channel: "CFAKE00020" } },
      bindings: { [wk]: { channel: "CFAKE00011", ts: "1234567890.000001", project: PJ, title: "T-따로 콘텐츠 대본 쓰기" },
        [wk2]: { channel: "CFAKE00020", ts: "1234567890.000002", project: PG, title: "다른 제목으로 적힌 꾸민 일" } } },
    "chat/p1": { at: iso(-7200e3), updatedAt: iso(-3600e3), project: PG, title: "꾸민 프로젝트 대화", turns: [{ role: "user", content: "꾸민 전략 질문" }, { role: "assistant", content: "꾸민 전략 답" }] }
  };
  try {
    await hub(); const before = await docs();
    /* 목록 — 「프로젝트」가 맨 위 묶음 · 프로젝트마다 프로젝트 방 링크 › 방 이름 › 일 */
    const secs = await ev(`[...document.querySelectorAll("#th-list .th-sec")].map(x => x.textContent.trim())`);
    const sx = secs;   /* 2026-12-29 확정안 — 지금 할 일 · 최근은 「내 일」 첫 화면(#th-home), 「📁 프로젝트 · 전문방」 접힘 안은 프로젝트가 맨 위 */
    ok(sx[0] === "프로젝트" || (sx[0] === "🕘 최근 이은 일" && sx[1] === "프로젝트"), "첫 묶음: " + secs);
    ok(secs.some(x => /전문방 바로가기/.test(x)) && secs.some(x => x === "아직 일이 없는 프로젝트 · 1"), "바로가기 · 빈 프로젝트: " + secs);
    const order = await ev(`[...document.querySelectorAll("#th-list .th-proj > .fhead .th-k")].map(x => x.textContent.trim())`);
    ok(order.indexOf("📁 " + PG) >= 0 && order.indexOf("📁 " + PG) < order.indexOf("📁 " + PJ) && order.findIndex(x => /^(📎|❓)/.test(x)) > order.indexOf("📁 " + PJ) && order.slice(order.findIndex(x => /^(📎|❓)/.test(x))).every(x => /^(📎|❓)/.test(x)), "정본 차례 · 밖 묶음 뒤: " + order);
    const fold = `[...document.querySelectorAll("#th-list .th-pg")].find(g => g.querySelector(".th-k").textContent.trim() === "📁 ${PJ}")`;
    ok(await ev(`${fold}.querySelector(".th-plink").getAttribute("href")`) === "#work/talk/" + enc(PJ) && await ev(`${fold}.querySelector(".th-pkn").getAttribute("href")`) === "#work/talk/" + enc(PJ) + "/script"
      && await ev(`!!${fold}.querySelector('.th-row[data-wk="${wk}"]')`), "묶음 안 프로젝트 방 › 방 › 일");
    ok(await ev(`[...document.querySelectorAll("#th-list .th-empties a")].some(a => a.getAttribute("href") === "#work/talk/" + ${JSON.stringify(enc(EMPTY))})`), "빈 프로젝트 길");
    /* 고른 일 — 소속 프로젝트 묶음이 펼쳐지고 「고른 일」 표시 · 방 머리에 프로젝트 › 방 · 원글은 이 일 링크 */
    await pick("따로 콘텐츠 대본 쓰기");
    ok(await ev(`${fold}.classList.contains("th-pg-on") && ${fold}.querySelector(".fold").classList.contains("open") && /고른 일/.test(${fold}.querySelector(".th-here").textContent)`), "고른 일 소속 보임");
    let sl = await ev(`JSON.stringify([...document.querySelectorAll("#th-room .th-more a.th-slack")].map(a => [a.getAttribute("href"), a.getAttribute("data-level"), a.textContent]))`);
    ok(sl === JSON.stringify([["https://fake-co.slack.com/archives/CFAKE00011/p1234567890000001", "post", "💬 Slack 원글(이 일)"]]), "원글: " + sl);
    /* 제목이 다르게 적힌 원글 — 원글 안 열고 프로젝트 기본방(공통 방이 앞서지 않음) */
    await pick("강의 실습 마치기 Part 3");
    sl = await ev(`JSON.stringify([...document.querySelectorAll("#th-room a.th-slack")].map(a => [a.getAttribute("href"), a.getAttribute("data-level"), a.textContent, /원글은 열지 않아요/.test(a.title)]))`);
    ok(sl === JSON.stringify([["https://app.slack.com/client/TFAKE00001/CFAKE00020", "proj", "💬 Slack 프로젝트 방", true]]), "제목 다른 원글: " + sl);
    await pick("어디에도 없는 일");
    ok(await ev(`document.querySelector("#th-room a.th-slack").getAttribute("data-level")`) === "entry", "프로젝트 밖 일은 업무 입구");
    /* 프로젝트 방 — 지난 프로젝트 대화가 있으면 이어 열기(새 문서 없음) */
    await ev(`location.hash = "#work/talk/" + ${JSON.stringify(enc(PG))}`); await waitFor(`document.querySelector("#th-room.th-phome .th-pchat")`, 5000, "가 프로젝트 방");
    ok(/프로젝트 대화 이어 가기/.test(await text("#th-room .th-pchat.primary")) && await ev(`document.querySelector("#th-room .th-pchat").getAttribute("data-name")`) === PG, "이어 가기: " + await text("#th-room .th-pc"));
    ok(await ev(`document.querySelector("#th-room .th-pc a.th-slack").getAttribute("data-level")`) === "proj", "프로젝트 Slack 방도 옆에");
    ok(/광고 세트 만들기|강의 실습 마치기/.test(await text("#th-room .th-rlist")), "프로젝트 안 일");
    await click("#th-room .th-pchat"); await waitFor(`!document.getElementById("sheet").hidden && /꾸민 전략 답/.test(document.getElementById("sheet").textContent)`, 5000, "지난 프로젝트 대화가 열림");
    await ev(`(() => { const b = document.querySelector('#sheet [data-act="chatclose"]'); if (b) b.click(); return 1; })()`); await sleep(200);
    /* Brainy 프로젝트 대화가 없는 프로젝트 — Slack 프로젝트 기본방이 입구 · Brainy 쪽은 보조 */
    await ev(`location.hash = "#work/talk/" + ${JSON.stringify(enc(PJ))}`); await waitFor(`document.querySelector('#th-room.th-phome[data-proj="${PJ}"]:not([data-kind])')`, 5000, "다 프로젝트 방");
    ok(await ev(`document.querySelector("#th-room .th-pc a.th-slack.primary").getAttribute("href")`) === "https://app.slack.com/client/TFAKE00001/CFAKE00010" && /Brainy 에서 새 프로젝트 대화/.test(await text("#th-room .th-pchat")), "Slack 기본방이 입구: " + await text("#th-room .th-pc"));
    ok(await ev(`[...document.querySelectorAll("#th-room .th-empties a")].some(a => a.getAttribute("href") === "#work/talk/" + ${JSON.stringify(enc(PJ))} + "/subtitle")`), "아직 없는 방에서 시작");
    await shot("pf-1280-proj");
    /* 프로젝트 안 빈 방 — 프로젝트 기본방(공통 방 아님) · /log 제안에 프로젝트 · 방 */
    await ev(`location.hash = "#work/talk/" + ${JSON.stringify(enc(PJ))} + "/subtitle"`); await waitFor(`document.querySelector('#th-room.th-phome[data-kind="subtitle"]')`, 5000, "프로젝트 › 자막 방");
    ok(await ev(`document.querySelector("#th-room a.th-slack").getAttribute("data-level")`) === "proj" && /열린 일이 없어요/.test(await text("#th-room")), "빈 방");
    const lg = await ev(`document.getElementById("th-plog").value`); ok(/프로젝트: 다 프로젝트 따로/.test(lg) && /전문방: 자막/.test(lg) && /subtitle-review/.test(lg), "/log 제안: " + lg.slice(0, 200));
    await ev(clipStub); await click('[data-act="thplog"]'); await sleep(150); ok(await ev("window.__clip") === lg, "복사만");
    /* 빈 프로젝트 · 끝 · 밖 묶음 · 모르는 프로젝트 */
    await ev(`location.hash = "#work/talk/" + ${JSON.stringify(enc(EMPTY))}`); await waitFor(`document.querySelector("#th-room.th-phome")`, 5000, "빈 프로젝트 방");
    ok(/일 없음/.test(await text("#th-room .th-th")) && /열린 일이 없어요/.test(await text("#th-room")), "빈 프로젝트");
    await ev(`location.hash = "#work/talk/" + ${JSON.stringify(enc("다 프로젝트 따로 "))}`); await sleep(400);
    ok(/찾지 못했어요/.test(await text("#th-room")), "비슷한 이름은 다른 프로젝트(고르지 않음)");
    const outs = await ev(`[...document.querySelectorAll("#th-list .th-proj .th-plink")].filter(a => /이 묶음/.test(a.textContent)).map(a => a.getAttribute("href"))`);
    ok(outs.length >= 1, "밖 묶음 길: " + outs);
    await ev(`location.hash = ${JSON.stringify("#")} + ${JSON.stringify("")} + ${JSON.stringify(outs[0].slice(1))}`); await waitFor(`document.querySelector("#th-room.th-phome")`, 5000, "밖 묶음 방");
    ok(/프로젝트 밖 묶음/.test(await text("#th-room")) && !(await ev(`!!document.querySelector("#th-room .th-pchat")`)), "밖 묶음엔 프로젝트 대화 없음");
    /* 다른 길 — 태스크 세부 대화 칸에도 같은 Slack 링크 · 번호 복사 */
    await ev(`location.hash = "#work/tasks"`);
    await waitFor(`[...document.querySelectorAll('.tk.tk-c')].some(t => /따로 콘텐츠 대본 쓰기/.test(t.textContent))`, 6000, "태스크 목록");
    await ev(`(() => { const t = [...document.querySelectorAll('.tk.tk-c')].find(t => /따로 콘텐츠 대본 쓰기/.test(t.textContent)); if (!t.classList.contains("open")) t.querySelector(".tk-h").click(); return 1; })()`);
    await waitFor(`document.querySelector('.tk.tk-c.open .tt-sl a.th-slack')`, 6000, "태스크 세부 Slack");
    ok(await ev(`document.querySelector('.tk.tk-c.open .tt-sl a.th-slack').getAttribute("href")`) === "https://fake-co.slack.com/archives/CFAKE00011/p1234567890000001", "세부에도 같은 원글");
    await ev(clipStub); await click('.tk.tk-c.open .tt-sl [data-act="thcopy"]'); await sleep(150);
    ok(await ev("window.__clip") === wk + " " + BASE + "/home/index.html#work/talk/id/" + wk, "세부 복사 글: " + await ev("window.__clip"));
    const after = await docs(); ok(after.filter(k => !before.includes(k) && !/^(marks|ui|seen|use\.)/.test(k)).length === 0, "보기 · 열기만으로 문서가 생김: " + after.filter(k => !before.includes(k)));
    ok(JSON.stringify((await ev(`window.__fakeDocs()["marks/talkSlack"]`)).data) === JSON.stringify(PATCH["marks/talkSlack"]), "설정 문서를 고침");
    /* 폭 — 390 · 320 프로젝트 방 · 목록 넘침 없음 · 누를 곳 44 */
    for (const w of [390, 320]) {
      await size(w); await ev(`location.hash = "#work/talk/" + ${JSON.stringify(enc(PJ))}`); await waitFor(`document.querySelector('#th-room.th-phome[data-proj="${PJ}"]:not([data-kind])')`, 5000); await sleep(250);
      if (await ev(`document.querySelector(".th-app").getAttribute("data-pane") === "list"`)) { await click(".th-toroom"); await sleep(200); }
      ok(await ev(`!!document.querySelector("#th-room .th-pc").getClientRects().length`), w + " 프로젝트 방이 보임");
      ok(await ev(`document.documentElement.scrollWidth <= innerWidth + 1`), w + " 넘침");
      const small = await ev(`[...document.querySelectorAll('#th-room button, #th-room a.btn, #th-room .th-empties a, #th-room .th-pkn, #th-room .th-crumb[href]')].filter(b => b.getClientRects().length && b.getBoundingClientRect().height < 43.5).map(b => b.textContent.trim().slice(0, 16) + ":" + Math.round(b.getBoundingClientRect().height))`);
      ok(!small.length, w + " 작은 누를 곳: " + small);
      await shot("pf-" + w + "-proj");
      await click('.th-tolist'); await sleep(250);
      ok(await ev(`document.documentElement.scrollWidth <= innerWidth + 1`), w + " 목록 넘침");
      const small2 = await ev(`[...document.querySelectorAll('#th-list .th-plink, #th-list .th-pkn, #th-list .th-empties a, #th-list .fhead')].filter(b => b.getClientRects().length && b.getBoundingClientRect().height < 43.5).map(b => b.textContent.trim().slice(0, 16) + ":" + Math.round(b.getBoundingClientRect().height))`);
      ok(!small2.length, w + " 목록 작은 누를 곳: " + small2);
      await shot("pf-" + w + "-list");
    }
  } finally { PATCH = null; await size(1280); }
});

await test(19, "소속 방(spaces) · 지정(routes) — 한 일은 한 건 · 소속 방 링크 · 관련 방은 바로가기만 · 프로젝트 방에서 소속 방 · 관련 일로 같은 대화 · 새 일 소속 고르기 · 일 번호 있는 제안은 이어 가기 · 390", async () => {
  const PJ = "다 프로젝트 따로", PG = "가 프로젝트 큰 방향", enc = encodeURIComponent;
  await size(1280); await hub();
  const wkA = await wkOf("광고 세트 만들기"), wkB = await wkOf("강의 실습 마치기 Part 3");
  PATCH = { "marks/talkSlack": { team: "TFAKE00001", channel: "CFAKE00001", domain: "fake-co.slack.com",
    projects: { [PG]: { channel: "CFAKE00020", spaces: { brand: { label: "꾸민 브랜드 방", channel: "CFAKE00021" } } }, [PJ]: { channel: "CFAKE00010", spaces: { video: { label: "꾸민 영상 채널", channel: "CFAKE00012" } } } },
    routes: { [wkA]: { project: PG, title: "T-광고 세트 만들기", space: "brand", related: [{ project: PJ, space: "video" }] },
      [wkB]: { project: PG, title: "다르게 적힌 꾸민 제목", space: "brand" } } } };
  try {
    await hub(); const before = await docs();
    await pick("광고 세트 만들기");
    const a = await ev(`JSON.stringify([...document.querySelectorAll("#th-room a.th-slack")].map(a => [a.getAttribute("href"), a.getAttribute("data-level"), a.textContent]))`);
    ok(a === JSON.stringify([["https://app.slack.com/client/TFAKE00001/CFAKE00021", "space", "💬 Slack 소속 방 「꾸민 브랜드 방」"], ["https://app.slack.com/client/TFAKE00001/CFAKE00012", "related", "↗ 관련 · " + PJ + " · 꾸민 영상 채널"]]), "소속 · 관련: " + a);
    ok(/📍 소속 · 가 프로젝트 큰 방향 › 꾸민 브랜드 방/.test(await text("#th-room .th-bits")), "소속 표시");
    await pick("강의 실습 마치기 Part 3");
    ok(await ev(`document.querySelector("#th-room a.th-slack").getAttribute("data-level")`) === "proj" && /소속 방은 열지 않아요/.test(await ev(`document.querySelector("#th-room a.th-slack").title`)), "제목 다른 지정은 소속 방 안 염");
    /* 프로젝트 방 — 소속 방과 그 방 일 */
    await ev(`location.hash = "#work/talk/" + ${JSON.stringify(enc(PG))}`); await waitFor(`document.querySelector("#th-room .th-sps")`, 5000, "소속 방");
    ok(await ev(`!!document.querySelector('#th-room .th-sp1[data-space="brand"] .th-row[data-wk="${wkA}"]')`) && !(await ev(`!!document.querySelector('#th-room .th-sps .th-row[data-wk="${wkB}"]')`)), "소속 방 일 · 맞지 않는 일은 안 넣음");
    ok(await ev(`document.querySelector('#th-room .th-sp1[data-space="brand"] a.th-slack').getAttribute("href")`) === "https://app.slack.com/client/TFAKE00001/CFAKE00021", "소속 방 열기");
    await ev(`(() => { const s = document.getElementById("th-pspace"); s.value = "brand"; s.dispatchEvent(new Event("change", { bubbles: true })); return 1; })()`);
    ok(/^- 소속 방: 꾸민 브랜드 방 \(brand\)/m.test(await ev(`document.getElementById("th-plog").value`)), "새 일 소속 고르기: " + await ev(`document.getElementById("th-plog").value`));
    ok(await ev(`document.querySelector('.th-related[data-own="brand"]').disabled`), "주 소속 중복 차단");
    await ev(`(() => { const t = document.getElementById("th-plog"); t.value += "\\n직접 쓴 줄"; document.querySelector('.th-related[data-own=""]').click(); return 1; })()`);
    const proposed = await ev(`document.getElementById("th-plog").value`);
    ok(proposed.includes("직접 쓴 줄") && proposed.includes("- 관련 방: 다 프로젝트 따로 › 꾸민 영상 채널 (video)"), "관련 방과 작성 중인 글 보존");
    await ev(`document.querySelector('.th-related[data-own=""]').click()`);
    ok(!(await ev(`document.getElementById("th-plog").value.includes("- 관련 방:")`)), "관련 방 선택 해제");
    /* 관련 프로젝트 방 — 같은 일 한 건으로(새 대화 없음) */
    await ev(`location.hash = "#work/talk/" + ${JSON.stringify(enc(PJ))}`); await waitFor(`document.querySelector('#th-room .th-rel1 .th-row[data-wk="${wkA}"]')`, 5000, "관련 일");
    ok(/↗ 관련 일 · 1/.test(await text("#th-room .th-sps")) && /가 프로젝트 큰 방향 소속 · 여기 꾸민 영상 채널/.test(await text("#th-room .th-rel1")), "관련 일 안내");
    await click(`#th-room .th-rel1 .th-row[data-wk="${wkA}"]`); await waitFor(`location.hash === "#work/talk/id/${wkA}" && WT.cur() === "ad.talk/C1"`, 6000, "같은 일 · 같은 대화");
    /* 일 번호가 있는 제안 — 새 일 대신 그 일로 */
    await ev(`(() => { const q = document.getElementById("th-q"); q.value = "${wkA} 관련 꾸민 제안"; q.dispatchEvent(new Event("input", { bubbles: true })); return 1; })()`); await sleep(200);
    ok(await ev(`document.querySelector('#th-new .th-cont [data-act="thsel"]').getAttribute("data-wk")`) === wkA, "이어 가기 단추");
    const after = await docs(); ok(after.filter(k => !before.includes(k) && !/^(marks|ui|seen|use\.)/.test(k)).length === 0, "문서가 생김");
    ok(JSON.stringify((await ev(`window.__fakeDocs()["marks/talkSlack"]`)).data) === JSON.stringify(PATCH["marks/talkSlack"]), "설정 문서를 고침");
    await size(390); await ev(`location.hash = "#work/talk/" + ${JSON.stringify(enc(PG))}`); await waitFor(`document.querySelector("#th-room .th-sps")`, 5000); await sleep(200);
    if (await ev(`document.querySelector(".th-app").getAttribute("data-pane") === "list"`)) { await click(".th-toroom"); await sleep(200); }
    ok(await ev(`document.documentElement.scrollWidth <= innerWidth + 1`), "390 넘침");
    const small = await ev(`[...document.querySelectorAll('#th-room .th-sps a.btn, #th-room .th-sps button, #th-room select')].filter(b => b.getClientRects().length && b.getBoundingClientRect().height < 43.5).map(b => b.textContent.trim().slice(0, 16) + ":" + Math.round(b.getBoundingClientRect().height))`);
    ok(!small.length, "390 작은 누를 곳: " + small);
    await shot("sp-390-proj");
    await ev(`(() => { document.querySelector(".th-rnew").open = true; document.querySelector(".th-joint").open = true; document.querySelector(".th-joint").scrollIntoView({block:"center"}); return 1; })()`);
    for (const width of [390, 320]) {
      await size(width); await sleep(180);
      ok(await ev(`document.documentElement.scrollWidth <= innerWidth + 1 && [...document.querySelectorAll(".th-joint label")].every(x => x.getBoundingClientRect().height >= 43.5)`), "관련방 선택 폭과 누를 곳 " + width);
    }
    await shot("joint-320");
  } finally { PATCH = null; await size(1280); }
});

await test(20, "검수 — 업무 대화에서 쓰던 글을 태스크 세부에서 보낸 뒤 돌아오면 빈 칸 유지", async () => {
  await size(1280); await hub();
  await pick("어디에도 없는 일"); await waitFor(`WT.cur() === "pw.talk/k9"`, 6000, "k9");
  const wk = await ev(`location.hash.split("/").pop()`);
  await ev(`document.getElementById("wt-in").focus()`); await P.send("Input.insertText", { text: "검수 꾸민 말" }); await sleep(250);
  ok(/검수 꾸민 말/.test(await ev(`localStorage.getItem("brainy-th-draft") || ""`)), "저장 안 됨");
  await ev(`location.hash = "#work/tasks"`);
  await waitFor(`[...document.querySelectorAll('.tk.tk-c')].some(t => /어디에도 없는 일/.test(t.textContent))`, 6000, "태스크 목록");
  await ev(`(() => { const t = [...document.querySelectorAll('.tk.tk-c')].find(t => /어디에도 없는 일/.test(t.textContent)); if (!t.classList.contains("open")) t.querySelector(".tk-h").click(); return 1; })()`);
  await sleep(500);
  await ev(`(() => { const b = document.querySelector('.tk.tk-c.open .tt-h'); if (b && b.getAttribute("aria-expanded") !== "true") b.click(); return 1; })()`);
  await waitFor(`document.querySelector(".tk.tk-c.open #wt-in") && WT.cur() === "pw.talk/k9"`, 6000, "세부 대화 칸");
  await ev(`(() => { const t = document.getElementById("wt-in"); if (!t.value) { t.value = "검수 꾸민 말"; t.dispatchEvent(new Event("input", { bubbles: true })); } document.getElementById("wt-go").click(); return 1; })()`);
  await waitFor(`${aiReqs}.length >= 1`, 8000, "보냄"); await sleep(500);
  await ev(`location.hash = "#work/talk/id/${wk}"`);
  await waitFor(`document.querySelector("#th-room #wt-in") && WT.cur() === "pw.talk/k9"`, 6000, "업무 대화 복귀");
  ok(!(await ev(`JSON.parse(localStorage.getItem("brainy-th-draft") || "{}")["pw.talk/k9"]`)), "보낸 글의 저장 사본이 남음");
  ok(await ev(`document.querySelector("#th-room #wt-in").value === ""`), "보낸 글이 다시 나타남");
});

await test(21, "내 일 — 셈 기준 · 지금 할 일 한 건(검수는 결재로 바로) · 다음 급한 일 · 접힘 · 담기 한 번만 · 오늘 할 일/맡긴 업무 → 💬 같은 대화 → ↩ 돌아가기 · 윗줄 칸", async () => {
  await size(1280); await hub(); const before = await docs();
  const cnt = c => ev(`+((document.querySelector("#th-cnt .${c} .num") || {}).textContent || -1)`);
  ok(/내 일/.test(await text("#th-side .th-h")) && await ev(`!!document.querySelector("#th-side .th-newb")`), "머리 「내 일」 · ＋ 새 일");
  ok(await cnt("th-cm") === 1 && await cnt("th-cd") === 1, "셈(내 확인 1 · 진행 중 1): " + [await cnt("th-cm"), await cnt("th-cd")]);
  ok(/결재를 기다리는 일/.test(await text("#th-cnt .th-rule")) && /「진행」인 일/.test(await text("#th-cnt .th-rule")), "세는 기준 글");
  ok(!(await ev(`!!document.getElementById("th-now")`)), "옛 🎯 세 칸이 남음");
  /* 지금 할 일 한 건 — 내 확인이 먼저 · 큰 단추 하나 = 결재 한 장(누르면 바로 · 두 번 안) */
  ok(/어디에도 없는 일/.test(await text("#th-nowc .th-nowt")) && /확인 1개가 기다려요/.test(await text("#th-nowc .th-nowy")), "지금 할 일 · 이유: " + await text("#th-nowc"));
  ok(await ev(`document.querySelectorAll("#th-nowc .btn.primary").length`) === 1 && await ev(`document.querySelector("#th-nowc a.th-nowgo").getAttribute("href")`) === "#today/ops/d1" && /검수하기/.test(await text("#th-nowc a.th-nowgo")), "큰 단추 하나 = ✋ 검수하기 → 결재 한 장");
  ok(/강의 실습 마치기 Part 3/.test(await text("#th-next")), "다음 급한 일");
  ok(await ev(`[...document.querySelectorAll("#th-side .th-f1 > .fhead")].map(b => b.getAttribute("aria-expanded")).every(x => x === "false")`) && await ev(`document.querySelector(".th-find > .fhead").getAttribute("aria-expanded") === "false" && document.querySelector(".th-projf > .fhead").getAttribute("aria-expanded") === "false"`), "최근 · 보류 · 끝 · 찾기 · 프로젝트는 접힘");
  ok(await ev(`(() => { const b = document.querySelector(".th-app > #sec-bar"); if (!b) return false; const r = b.getBoundingClientRect(), sd = document.getElementById("th-side").getBoundingClientRect(), mn = document.querySelector(".th-app > .th-main").getBoundingClientRect(); return r.right > sd.right + 100 && r.bottom <= sd.top + 1 && r.bottom <= mn.top + 1; })()`), "컴퓨터 — 윗줄이 목록 · 대화 두 칸 위 한 줄(다른 업무 보기와 같은 자리 · 2026-12-30)");
  /* 대화 먼저 보기 → 같은 일 방 · 주 행동도 결재 한 장(승인 단추 없음) */
  await click("#th-nowc .th-nowc2"); await waitFor(`/^#work[/]talk[/]id[/]wk-/.test(location.hash) && document.querySelector("#th-room .th-guide a.th-gbig.th-ok")`, 6000, "검수할 일 방");
  ok(await ev(`document.querySelector("#th-room a.th-gbig.th-ok").getAttribute("href")`) === "#today/ops/d1", "주 행동 = 결재 한 장");
  ok(!(await ev(`!!document.querySelector('.th-app [data-act^="opsok"], .th-app [data-act*="accept"]')`)), "승인 단추가 생김");
  /* 담기 — 방에서 「＋ 오늘 할 일에 담기」 한 번 → 다음 급한 일에 「오늘 담은 일」로 · 두 번 눌러도 한 줄 */
  await pick("광고 세트 만들기");
  ok(await ev(`!!document.querySelector('#th-room .th-guide button.th-gbig[data-act="thfill"]')`), "보통 일의 주 행동 = 재료 · 요청 쓰기");
  const key = await ev(`document.querySelector('#th-room [data-act="daytk"]').getAttribute("data-k")`); ok(key, "담기 단추");
  await click('#th-room [data-act="daytk"]');
  const dayN = `((window.__fakeDocs()["day/${KDAY}"] || {}).data || { items: [] }).items.filter(x => x.task === ${JSON.stringify(key)}).length`;
  await waitFor(`${dayN} === 1 && /📌 오늘/.test(document.querySelector("#th-room .th-guide").textContent)`, 5000, "담김 · 방에 📌 오늘");
  await ev(`(() => { const b = document.createElement("button"); b.setAttribute("data-act", "daytk"); b.setAttribute("data-k", ${JSON.stringify(key)}); document.body.appendChild(b); b.click(); b.remove(); return 1; })()`); await sleep(600);
  ok(await ev(dayN) === 1, "같은 일이 두 번 담김: " + await ev(dayN));
  const nx = await ev(`[...document.querySelectorAll("#th-next .th-row .th-t")].map(x => x.textContent.trim())`);
  ok(nx[0] === "광고 세트 만들기" && nx.indexOf("강의 실습 마치기 Part 3") > 0, "오늘 담은 일이 진행 중보다 먼저: " + nx);
  /* 오늘 할 일 칸 → 💬 → 같은 일 대화 · ↩ 오늘 할 일로 */
  await ev(`location.hash = "#today/run"`); await waitFor(`document.querySelector("#today-run .th-talkgo")`, 5000, "오늘 할 일 줄의 💬");
  const wk = await ev(`location.hash, (document.querySelector("#today-run .th-talkgo").getAttribute("href").match(/wk-[0-9a-f]{8}/) || [""])[0]`);
  await click("#today-run .th-talkgo"); await waitFor(`location.hash === "#work/talk/id/${wk}" && /광고 세트 만들기/.test(document.querySelector("#th-room .th-tt").textContent) && document.querySelector("#th-room .th-back")`, 6000, "같은 일 대화 · 돌아가기");
  ok(await ev(`document.querySelector("#th-room .th-back").getAttribute("href")`) === "#today/run" && /오늘 할 일로/.test(await text("#th-room .th-back")), "↩ 오늘 할 일로");
  await click("#th-room .th-back"); await waitFor(`location.hash === "#today/run" && document.getElementById("today-run")`, 4000, "돌아옴");
  /* 맡긴 업무 자세히 → 💬 업무 대화에서 이어 가기 → ↩ 맡긴 업무로 */
  await ev(`location.hash = "#today/ops/d1"`); await waitFor(`document.querySelector('a.th-talkgo[data-from="#today/ops/d1"]')`, 6000, "맡긴 업무의 💬");
  await click('a.th-talkgo[data-from="#today/ops/d1"]'); await waitFor(`/^#work[/]talk[/]id[/]wk-/.test(location.hash) && /어디에도 없는 일/.test(document.querySelector("#th-room .th-tt").textContent) && /맡긴 업무로/.test((document.querySelector("#th-room .th-back") || {}).textContent || "")`, 6000, "맡긴 업무 → 같은 일");
  /* 세부 — 한눈에 · 제안 담기 · 말로 추가 · 맡긴 업무 · 업무 대화가 모두 「업무」 탭 안 */
  for (const h of ["#today", "#today/pick", "#today/day", "#today/ops", "#work/talk"]) {
    /* 2026-12-30 세 탭 — 옛 칸은 업무진행 · 제안의 「세부」에서. 주소로 가도 아래 탭은 「업무」 */
    await ev(`location.hash = ${JSON.stringify(h)}, true`); await waitFor(`location.hash === "${h}" && document.querySelector('.tabs .tab[data-sec="run"][aria-selected="true"]')`, 5000, "세부 " + h); }
  const after = await docs(); const extra = after.filter(k => !before.includes(k) && !/^(marks|ui|seen|use\.|day\/)/.test(k));
  ok(!extra.length, "담기 말고 생긴 문서: " + extra); ok(!(await ev(`${aiReqs}.length`)), "맥 · AI 로 보냄");
});

await test(22, "태스크 방 안내 — 주 행동 하나 · 넣기는 쓰던 글 뒤에(한 번만 · 안 보냄) · 진행은 기록 기준 · 도움말(접힘 · 영상 시각 · 자료) · 390 · 320", async () => {
  await size(1280); await hub(); await pick("광고 세트 만들기");
  await waitFor(`document.querySelector("#th-room #wt-in") && WT.cur()`, 6000, "대화 칸");
  const val = `document.querySelector("#th-room #wt-in").value`;
  await ev(`(() => { const t = document.querySelector("#th-room #wt-in"); t.value = "꾸민 쓰던 글"; t.dispatchEvent(new Event("input", { bubbles: true })); return 1; })()`);
  await click('#th-room .th-guide [data-act="thfill"][data-v="example"]'); await waitFor(`/만들어 줘/.test(${val})`, 3000, "예문 넣음");
  ok(await ev(`${val}.startsWith("꾸민 쓰던 글")`), "쓰던 글이 지워짐: " + await ev(val));
  const v1 = await ev(val); await click('#th-room .th-guide [data-act="thfill"][data-v="example"]'); await sleep(300);
  ok(await ev(val) === v1, "같은 예문이 두 번 붙음");
  await click('#th-room .th-guide button.th-gbig'); await waitFor(`/[[]재료/.test(${val})`, 3000, "재료 틀 넣음");
  ok(/뒤에 붙였어요/.test(await text("#th-msg")), "넣었다는 안내: " + await text("#th-msg"));
  ok(!(await ev(`${aiReqs}.length`)), "넣기만으로 보냄");
  /* 진행 — 이 일 번호가 적힌 기록이 없으면 「아직 없음」(꾸민 로그가 있어도 번호가 없으면 결과로 안 봄) */
  ok(/결과 기록 아직 없음/.test(await text("#th-room .th-prog summary")), "진행 머리: " + await text("#th-room .th-prog summary"));
  ok(await ev(`!document.querySelector("#th-room .th-help").open`), "도움말은 접힘");
  const vids = await ev(`[...document.querySelectorAll("#th-room .th-help a")].map(a => a.getAttribute("href") + "|" + (a.getAttribute("target") || ""))`);
  ok(["t=458s", "t=551s", "t=581s", "t=622s", "#grow", "#apply"].every(x => vids.some(v => v.includes(x) && /\|_blank$/.test(v) || (v.includes(x) && !/^https/.test(v)))), "영상 · 자료 링크: " + vids);
  ok(/Brainy 기능 아님/.test(await text("#th-room .th-help")) && /연습 한 건/.test(await text("#th-room .th-help")) && /도움말이에요/.test(await text("#th-room .th-help")), "도움말 구분 · 연습");
  for (const w of [390, 320]) {
    await size(w); await hub(); await pick("광고 세트 만들기"); await waitFor(`document.querySelector("#th-room #wt-in") && WT.cur()`, 6000, w + " 대화 칸");
    ok(await ev(`document.documentElement.scrollWidth <= innerWidth + 1`), w + " 넘침");
    const bad = await ev(`[...document.querySelectorAll("#th-room .th-guide button, #th-room .th-guide a.btn, #th-room .th-guide summary")].filter(b => b.getClientRects().length && (b.tagName === "SUMMARY" || !b.closest("details:not([open])")) && (b.getBoundingClientRect().height < 43.5 || b.getBoundingClientRect().right > innerWidth + 1)).map(b => b.textContent.trim().slice(0, 12))`);
    ok(!bad.length, w + " 작거나 넘친 단추: " + bad);
    ok(await ev(`(() => { scrollTo(0, 0); const r = document.querySelector("#th-room #wt-in").getBoundingClientRect(), t = document.querySelector(".tabs").getBoundingClientRect(); return r.top > 0 && r.top + 24 <= t.top; })()`), w + " 쓰는 칸 머리가 첫 화면에: " + await ev(`JSON.stringify([...document.querySelectorAll("#th-room > *, #th-room .th-col > *, #th-room .th-guide > *, #th-room .th-grow2 > *, #wt-in, .tabs")].map(e => (e.className || e.id).toString().slice(0, 14) + ":" + Math.round(e.getBoundingClientRect().top) + "-" + Math.round(e.getBoundingClientRect().bottom)))`));
    await click('#th-room .th-guide [data-act="thfill"][data-v="revise"]'); await waitFor(`/고칠 점/.test(${val})`, 3000, w + " 수정 예문 넣음"); await sleep(400);
    ok(await ev(`(() => { const r = document.querySelector("#th-room #wt-in").getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight - 60; })()`), w + " 넣은 뒤 쓰는 칸이 보이는 자리로");
    await shot("th-guide-" + w);
  }
  await size(1280);
});

await test(23, "내 일 확정안 — 컴퓨터 3단 · 고치기 세 갈래(이번 결과 · 기준 제안 · 스킬 제안) · ⋯ 더보기 Slack 글 연결(검증 요청 초안만) · ＋ 새 일(비슷한 일 먼저 · 합치지 않음 · 대화에 안 씀) · 보류 재개 조건 · T3 요청≠실행≠완료", async () => {
  PATCH = { "pw.data/main": pwWith(d => { d.tasks.push({ key: "k12", name: "멈춘 꾸민 일", project: "가 프로젝트 큰 방향", status: "보류 — 꾸민 자료 기다림", next: "", log: [] }); }),
    "marks/talkSlack": { team: "TFAKE00001", channel: "CFAKE00001", domain: "fake-co.slack.com", rooms: { script: "CFAKE00002" } } };
  try {
    await size(1280); await hub(); await ev(clipStub); const before = await docs();
    await pick("광고 세트 만들기"); await waitFor(`document.querySelector("#th-room #wt-in") && WT.cur()`, 6000, "대화 칸");
    const L3 = JSON.parse(await ev(`JSON.stringify((() => { const s = document.getElementById("th-side").getBoundingClientRect(), c = document.querySelector("#th-room .th-conv").getBoundingClientRect(), g = document.querySelector("#th-room .th-guide").getBoundingClientRect(), i = document.querySelector("#th-room #wt-in").getBoundingClientRect(); return { s: s.right, cl: c.left, cr: c.right, gl: g.left, gr: g.right, w: innerWidth, it: i.top, ib: i.bottom, h: innerHeight }; })())`));
    ok(L3.s <= L3.cl && L3.cr <= L3.gl + 1 && L3.gr <= L3.w, "3단(목록 · 대화 · 안내): " + JSON.stringify(L3));
    ok(await ev(`document.querySelector("#th-room .th-crit").open && document.querySelector("#th-room .th-prog").open`), "오른쪽 — 검수 기준 · 진행이 펼쳐짐");
    ok(/재료/.test(await text("#th-room .th-crit")) && /보기만/.test(await text("#th-room .th-crit")), "검수 기준 · 결과 보는 곳: " + await text("#th-room .th-crit"));
    ok(/T3\s*아직 요청 없음/.test(await text("#th-room .th-prog")), "T3 단계 — 요청 없음: " + await text("#th-room .th-prog"));
    /* 고치기 세 갈래 — 이번 결과 수정이 기본 · 기준 · 스킬은 「제안」으로 따로 · 쓰던 글 뒤에 · 안 보냄 */
    const val = `document.querySelector("#th-room #wt-in").value`;
    ok(await ev(`[...document.querySelectorAll('#th-room .th-fix')].map(b => b.getAttribute("data-v")).join()`) === "revise,rule,skill", "세 갈래 단추");
    await ev(`(() => { const t = document.querySelector("#th-room #wt-in"); t.value = "꾸민 쓰던 글"; t.dispatchEvent(new Event("input", { bubbles: true })); return 1; })()`);
    await click('#th-room .th-fix-rule'); await waitFor(`/프로젝트 기준 제안/.test(${val})`, 3000, "기준 제안 넣음");
    await click('#th-room .th-fix-skill'); await waitFor(`/스킬 개선 제안/.test(${val})`, 3000, "스킬 제안 넣음");
    ok(await ev(`${val}.startsWith("꾸민 쓰던 글") && /이번 결과 수정과 따로/.test(${val}) && /제안 글로만|제안으로만/.test(${val})`), "쓰던 글 보존 · 따로 · 제안만: " + await ev(val));
    ok(!(await ev(`${aiReqs}.length`)), "넣기만으로 보냄");
    /* ⋯ 더보기 — Slack · T3 · 작업실 · 주소 + Slack 글 연결(검증 전 · 읽기 · 저장 · 보내기 없음) */
    ok(await ev(`!document.querySelector("#th-room .th-more").open && !!document.querySelector('#th-room .th-more [data-act="t3open"]') && !!document.querySelector('#th-room .th-more [data-act="thcopy"]') && !!document.querySelector('#th-room .th-more a.th-full')`), "더보기 안에 T3 · 복사 · 작업실");
    await click("#th-room .th-more > summary"); await sleep(150);
    ok(/연결 검증 전/.test(await text("#th-room .th-linkreq")) && /자동으로 읽거나/.test(await text("#th-room .th-linkreq")) && /보내지 않아요/.test(await text("#th-room .th-linkreq")), "연결 전 · 자동 없음 표시");
    const tryUrl = async u => { await ev(`(() => { const i = document.getElementById("th-slu"); i.value = ${JSON.stringify(u)}; return 1; })()`); await click('#th-room [data-act="thslk"]'); await sleep(150); return text("#th-slo"); };
    ok(/회사 Slack 주소가 아니에요/.test(await tryUrl("https://example.slack.com/archives/CFAKE00002/p1234567890123456")) && !(await ev(`!!document.getElementById("th-sld")`)), "다른 회사 주소는 안 받음");
    ok(/팀 · 채널 밖/.test(await tryUrl("https://fake-co.slack.com/archives/CFAKE00099/p1234567890123456")), "설정 밖 채널은 안 받음");
    ok(/채널 주소예요/.test(await tryUrl("https://app.slack.com/client/TFAKE00001/CFAKE00002")), "채널 주소만은 안 받음");
    await tryUrl("https://fake-co.slack.com/archives/CFAKE00002/p1234567890123456?thread_ts=1234567890.000100&cid=CFAKE00002");
    const dr = await ev(`document.getElementById("th-sld").value`), wk = await ev(`document.querySelector("#th-room .th-wk").textContent`);
    ok(/아직 연결 아님/.test(dr) && dr.includes(wk) && /댓글\(원글 번호 1234567890\.000100/.test(dr) && /읽거나 연결을 저장하거나 보내지 않았어요/.test(dr) && !/광고 세트/.test(dr), "검증 요청 초안: " + dr);
    await click('#th-room [data-act="thslcopy"]'); await sleep(150); ok(await ev("window.__clip") === dr, "복사만");
    ok(!(await ev(`(window.__fakeDocs()["marks/talkSlack"] || {}).data.bindings`)), "연결을 저장함");
    /* ＋ 새 일 — 비슷한 기존 일 먼저 · 합치지 않음 · 제안 글은 따로(대화 칸에 안 씀) */
    const typed = await ev(val);
    await click("#th-side .th-newb"); await waitFor(`document.getElementById("th-newp") && document.activeElement && document.activeElement.id === "th-nq"`, 3000, "새 일 칸");
    await ev(`(() => { const i = document.getElementById("th-nq"); i.value = "광고 세트 고치기"; i.dispatchEvent(new InputEvent("input", { bubbles: true })); return 1; })()`); await sleep(200);
    ok(/광고 세트 만들기/.test(await text("#th-nsim")) && /합치지 않아요/.test(await text("#th-nsim")) && !/강의 실습/.test(await text("#th-nsim .th-t")), "비슷한 일 먼저: " + await text("#th-nsim"));
    const nd = await ev(`document.getElementById("th-nd").value`);
    ok(/^\/log/.test(nd) && /광고 세트 고치기/.test(nd) && /독립 제안/.test(nd), "새 일 제안 글: " + nd);
    ok(await ev(val) === typed, "새 일이 대화 칸에 섞임");
    await click('#th-newp [data-act="thncopy"]'); await sleep(150); ok(await ev("window.__clip") === nd, "제안 복사만");
    await ev(`document.querySelector("#th-nsim .th-row").click(), 1`); await waitFor(`!document.getElementById("th-newp") && /광고 세트 만들기/.test(document.querySelector("#th-room .th-tt").textContent)`, 5000, "비슷한 일로 이어 가기");
    /* 보류 — 사유 · 다시 시작 조건 · 바꾸는 곳은 작업실 */
    await click('#th-home .th-f1 .fhead'); await sleep(100);
    await pick("멈춘 꾸민 일", `[...document.querySelectorAll("#th-home .th-row")].find(r => r.querySelector(".th-t").textContent.trim() === "멈춘 꾸민 일")`);
    const hb = await text("#th-room .th-stb-hold");
    ok(/꾸민 자료 기다림/.test(hb) && /다시 시작 조건/.test(hb) && /작업실 그 태스크/.test(hb) && await ev(`/^#work[/]pw[/]t[/]/.test(document.querySelector("#th-room .th-stb-hold a").getAttribute("href"))`), "보류 안내: " + hb);
    const after = await docs(); const extra = after.filter(k => !before.includes(k) && !/^(marks|ui|seen|use\.)/.test(k));
    ok(!extra.length, "보기 · 넣기 · 초안만으로 생긴 문서: " + extra); ok(!(await ev(`${aiReqs}.length`)), "맥 · AI 로 보냄");
  } finally { PATCH = null; await size(1280); }
});

await test(24, "반복 검수는 한곳에서, 각 일은 원래 대화에서", async () => {
  const name = "매주 대본 검수";
  PATCH = { "pw.data/main": pwWith(d => {
    d.tasks.push({ key: "loop1", name, project: "가 프로젝트 큰 방향", status: "진행", next: "다음 영상 확인", log: [] },
      { key: "loop2", name: "매주 보류 대본 검수", project: "가 프로젝트 큰 방향", status: "보류", next: "", log: [] });
  }) };
  try {
    for (const w of [320,390,1280]) {
      await size(w); await hub();
      await waitFor('document.querySelector("#th-loop .th-lpgo")',5000,"검수 대화");
      const box = await text("#th-loop");
      ok(box.includes(name) && !box.includes("매주 보류 대본 검수"), "보류 제외 " + box.slice(0,120));
      ok(await ev('document.documentElement.scrollWidth<=innerWidth+1 && document.querySelector("#th-loop .th-lpgo").getBoundingClientRect().height>=44'), "화면 폭과 검수 버튼 "+w);
      const chats = () => ev('Object.keys(__fakeDocs()).filter(k=>k.includes(".talk/")).sort().join("|")');
      const before = await chats();
      await click("#th-loop .th-lpgo"); await waitFor('WT.cur()==="pw.talk/loop1" && document.querySelector("#th-room #wt-in")',6000,"같은 업무 대화");
      ok((await chats())===before, "열기만으로 문서가 생겼어요");
    }
  } finally { PATCH=null; await size(1280); }
});

P.close(); chrome.close(); server.close();
const bad = results.filter(r => !r[2].startsWith("통과")); console.log(`\n${results.length - bad.length}/${results.length} 통과`); process.exit(bad.length ? 1 : 0);
