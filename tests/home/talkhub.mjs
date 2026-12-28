#!/usr/bin/env node
/* 💬 업무 대화(#work/talk) · 🧭 실습 → 일로(광고 실습 진행 칸) 화면 시험 (2026-12-29) — 꾸민 자료만, 서버는 가짜. 돌리기: python3 build.py && node tests/home/talkhub.mjs [번호]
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
  await waitFor(`document.querySelector(".th-card") && /어디에도 없는 일/.test(document.getElementById("th-list").textContent) && /대화 이어가기/.test(document.getElementById("th-list").textContent)`, 12000, "업무 대화 화면");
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
const rowsShown = `[...document.querySelectorAll("#th-list .th-row")].filter(r => !r.classList.contains("th-also")).length`;
const openAll = async () => { for (let i = 0; i < 40; i++) { const n = await ev(`(() => { const b = document.querySelector("#th-list .fold:not(.open) > .fhead"); if (!b) return 0; b.click(); return 1; })()`); if (!n) return; await sleep(60); } };

await test(1, "모든 일 — 끝 · 보류 · 업무판에만까지, 전체 수와 칩 수가 보이는 수와 같다", async () => {
  await size(1280); await hub(); await openAll();
  const L = await text("#th-list"), sum = await text(".th-sum");
  for (const w of ["강의 실습 마치기 Part 3", "광고 세트 만들기", "하위 일 멈춤", "따로 콘텐츠 대본 쓰기", "어디에도 없는 일", "이름 틀린 프로젝트 일", "업무판에만 있는 꾸민 일"]) ok(L.includes(w), "빠짐: " + w);
  ok(/업무판에만 1/.test(sum), sum);
  const m = /모두 (\d+)개/.exec(sum); ok(m, sum); ok(+m[1] === await ev(rowsShown), "전체 수 " + m[1] + " ≠ 줄 " + await ev(rowsShown));
  for (const f of ["hold", "mine", "all"]) {
    await click(`.th-f[data-f="${f}"]`); await sleep(250); await openAll();
    const n = +(await text(`.th-f[data-f="${f}"] .num`)); ok(n === await ev(rowsShown), f + " 칩 " + n + " ≠ 보이는 " + await ev(rowsShown));
    if (f === "hold") ok(/하위 일 멈춤/.test(await text("#th-list")) && !/어디에도 없는 일/.test(await text("#th-list")), "보류만");
    if (f === "mine") ok(n === 1 && /어디에도 없는 일/.test(await text("#th-list")), "내 확인 = 업무판 보안 판단 1");
  }
  ok(/대본 · 기획/.test(L) && /그 밖의 일/.test(L), "전문방 이름");
});

await test(2, "찾기 — 한글 조합 중엔 그대로 · 끝나면 바뀜 · 빈 결과 풀기 · /log 제안은 글만", async () => {
  await size(1280); await hub(); const before = await docs();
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

await test(3, "줄 단추 — 원래 방으로 · 내 확인은 결재 한 장(승인 단추 없음) · 👀 보기", async () => {
  await size(1280); await hub(); await openAll();
  const row = n => `[...document.querySelectorAll("#th-list .th-row")].find(r => r.textContent.includes(${JSON.stringify(n)}))`;
  const room = await ev(`${row("어디에도 없는 일")}.querySelector("a.btn.primary").getAttribute("href")`);
  ok(room === "#work/pw/t/" + encodeURIComponent("어디에도 없는 일"), "원래 방: " + room);
  const mine = await ev(`${row("어디에도 없는 일")}.querySelector("a.pill.warn").getAttribute("href")`); ok(mine === "#today/ops/d1", "결재 한 장: " + mine);
  ok(!(await ev(`!!document.querySelector('#th-list [data-act^="opsok"], #th-list [data-act="ask"], #th-list [data-act*="accept"]')`)), "여기에 승인 단추가 있음");
  const ad = await ev(`[...(${row("광고 세트 만들기")}).querySelectorAll("a.btn")].map(a => a.textContent + "→" + a.getAttribute("href")).join(" | ")`);
  ok(/👀 .*보기→/.test(ad) || /대화 이어가기/.test(ad), "광고 줄 단추: " + ad);
  const ops = await ev(`${row("업무판에만 있는 꾸민 일")}.querySelector("a.btn").getAttribute("href")`); ok(ops === "#today/ops/o9", "업무판에만 → 업무 자세히: " + ops);
  await ev(`location.hash = "#work/talk/" + encodeURIComponent("다 프로젝트 따로")`); await sleep(500);
  await waitFor(`[...document.querySelectorAll('#th-list [id^="th-p-"]')].some(p => /다 프로젝트 따로/.test(p.querySelector(".fhead").textContent) && p.querySelector(".fold.open"))`, 4000, "주소의 프로젝트가 펼쳐짐");
});

await test(4, "T3 — 초안에 같은 일 번호 · 중복 실행 금지 · 요청/실행/결과 구분 · 보내지 않음", async () => {
  await size(1280); await hub(); await openAll(); const before = await docs();
  await ev(`[...document.querySelectorAll("#th-list .th-row")].find(r => r.textContent.includes("어디에도 없는 일")).querySelector('[data-act="t3open"]').click()`);
  await waitFor(`document.querySelector('#th-list a[href^="t3code://"]')`, 5000, "T3 초안 링크");
  const pr = await ev(`decodeURIComponent(new URL(document.querySelector('#th-list a[href^="t3code://"]').href).searchParams.get("prompt") || "")`);
  ok(/wk-[0-9a-z]{6,}/.test(pr), "열쇠 없음"); ok(/돌고 있으면|중복/.test(pr), "중복 실행 금지 줄"); ok(/요청/.test(pr) && /결과/.test(pr), "요청 · 결과 구분"); ok(/그 밖의 일|전문방|지금 상태/.test(pr), "분류 맥락");
  const after = await docs(); ok(!after.some(k => !before.includes(k) && /^ai\//.test(k)), "맥에 보냄");
});

await test(5, "폭 1280 · 390 · 320 — 넘침 없음 · 누를 곳 44", async () => {
  try {
    for (const w of [1280, 390, 320]) {
      await size(w); await hub(); await openAll(); await sleep(200);
      ok(await ev(`document.documentElement.scrollWidth <= innerWidth + 1`), w + " 넘침 " + await ev(`document.documentElement.scrollWidth`));
      const small = await ev(`[...document.querySelectorAll('.th-card button, .th-card a.btn, .th-card input')].filter(b => b.getClientRects().length && b.getBoundingClientRect().height < 43.5).map(b => (b.textContent || b.id).trim().slice(0, 20) + ":" + Math.round(b.getBoundingClientRect().height))`);
      ok(!small.length, w + " 작은 단추 " + small.join(", "));
      await shot("th-" + w);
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
const KDAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const withOps = (...more) => Object.assign({}, HOME["ops.board/main"], { items: HOME["ops.board/main"].items.concat(more) });
const pwWith = (fn) => { const d = JSON.parse(JSON.stringify(HOME["pw.data/main"])); fn(d); return d; };
const rowOf = n => `[...document.querySelectorAll("#th-list .th-row")].find(r => !r.classList.contains("th-also") && r.querySelector(".th-t").textContent.trim() === ${JSON.stringify(n)})`;

await test(8, "같은 이름 · 다른 프로젝트 — 줄 · 방 머리 · 방 규칙 · T3 어디에도 안 이어짐 · 보류 일 결재는 내 확인에 안 나옴", async () => {
  PATCH = { "ops.board/main": withOps(
    op("x7", "어디에도 없는 일", { t: "어디에도 없는 일", kind: "security", why: "다른 프로젝트의 꾸민 보안 판단", next: "" }, { project: "다른 꾸민 프로젝트", href: "../pw/#t/" + encodeURIComponent("어디에도 없는 일") }),
    op("h1", "하위 일 멈춤", { t: "하위 일 멈춤", kind: "security", why: "멈춘 일의 꾸민 판단", next: "" }, { project: "나 프로젝트 하위" })),
    /* 보류 일을 사람이 직접 맡은 표시(작업실 worker) — 보류는 내 확인 · 직접에 안 나와야 */
    "pw.data/main": pwWith(d => { d.tasks.push({ key: "k12", name: "하위 일 멈춤", project: "나하위", status: "보류", worker: "직접", next: "", log: [] }); }) };
  try {
    await size(1280); await hub(); await openAll();
    /* 태스크 줄 — 내 확인은 같은 프로젝트(없음 = 없음)의 d1 하나만 */
    const mine = await ev(`[...${rowOf("어디에도 없는 일")}.querySelectorAll("a")].map(a => a.getAttribute("href")).filter(h => h.indexOf("#today/ops/") >= 0)`);
    ok(JSON.stringify(mine) === JSON.stringify(["#today/ops/d1"]), "태스크 줄 결재 링크: " + mine);
    /* 다른 프로젝트 업무는 따로 「업무판에만」 줄 — 원래 방 단추 없이 업무 자세히로만 */
    const other = await ev(`[...document.querySelectorAll("#th-list .th-row")].filter(r => r.querySelector(".th-t").textContent.trim() === "어디에도 없는 일").map(r => [...r.querySelectorAll("a")].map(a => a.getAttribute("href")).join(" "))`);
    ok(other.length === 2 && other.some(h => /#today\/ops\/x7/.test(h) && !/#work\/pw\/t\//.test(h)), "다른 프로젝트 업무 줄: " + JSON.stringify(other));
    /* 방 머리 · 방 규칙(틀 안 작업실이 받는 값) — 실제 BR_ROOM */
    const hb = await ev(`JSON.stringify(window.BR_ROOM.hub("어디에도 없는 일"))`), cx = await ev(`window.BR_ROOM.ctx("어디에도 없는 일")`);
    ok(/"mine":1/.test(hb) && /#today\/ops\/d1/.test(hb) && !/x7/.test(hb), "방 머리: " + hb);
    ok(/꾸민 보안 판단/.test(cx) && !/다른 프로젝트의 꾸민|다른 꾸민 프로젝트/.test(cx), "방 규칙에 다른 프로젝트 업무: " + cx.slice(0, 300));
      /* T3 초안 */
    await ev(`${rowOf("어디에도 없는 일")}.querySelector('[data-act="t3open"]').click()`);
    await waitFor(`document.querySelector('#th-list a[href^="t3code://"]')`, 5000, "T3 초안 링크");
    const pr = await ev(`decodeURIComponent(new URL(document.querySelector('#th-list a[href^="t3code://"]').href).searchParams.get("prompt") || "")`);
    ok(!/다른 꾸민 프로젝트|다른 프로젝트의 꾸민/.test(pr), "T3 초안에 다른 프로젝트 업무");
    /* 보류 일 — 결재 칸이 붙어도(같은 프로젝트) 내 확인 · 직접에 안 나옴 */
    /* 보류 일의 결재 업무는 홈이 판에서 따로 빼 둔다(home-ops-view.js opsSync) — 방 규칙 · 방 머리에 안 붙음 */
    ok(!/홈 업무 판의 지금 값|멈춘 일의 꾸민 판단/.test(await ev(`window.BR_ROOM.ctx("하위 일 멈춤")`)), "보류 일 방 규칙에 결재 업무");
    ok(/"mine":0/.test(await ev(`JSON.stringify(window.BR_ROOM.hub("하위 일 멈춤"))`)), "보류 일 방 머리에 내 확인");
    ok(!(await ev(`!!${rowOf("하위 일 멈춤")}.querySelector("a.pill.warn")`)), "보류 줄에 ✋ 내 확인");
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
  await ev(`${rowOf("따로 콘텐츠 대본 쓰기")}.querySelector('[data-act="t3open"]').click()`);
  await waitFor(`document.querySelector('#th-list a[href^="t3code://"]')`, 5000, "T3 초안 링크");
  const pr = await ev(`decodeURIComponent(new URL(document.querySelector('#th-list a[href^="t3code://"]').href).searchParams.get("prompt") || "")`);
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
    const a = await ev(`${rowOf("어디에도 없는 일")}.textContent`), b = await ev(`${rowOf("따로 콘텐츠 대본 쓰기")}.textContent`);
    ok(/T3 초안 열기 요청 .* 결과 미확인/.test(a) && /최근 기록/.test(a) && !/T3 기록|요청 뒤/.test(a), "번호 없는 기록이 결과로: " + a.slice(0, 200));
    ok(new RegExp("🧵 T3 기록 · " + wk + ".*대본 초안 확인함").test(b) && !/결과 미확인|요청 뒤|그 뒤 다른 메모/.test(b), "번호 있는 기록: " + b.slice(0, 200));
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
    await waitFor(`/강의 실습 · 강의가/.test(${rowOf("따로 콘텐츠 대본 쓰기")}.textContent)`, 6000, "강의 자료 연결");
    const sec = await ev(`${rowOf("따로 콘텐츠 대본 쓰기")}.closest(".th-kind").querySelector(".th-k").textContent`);
    ok(/광고 · 강의 실습/.test(sec), "실습방이 아님: " + sec);
    const eye = await ev(`[...${rowOf("따로 콘텐츠 대본 쓰기")}.querySelectorAll("a.btn")].map(a => a.getAttribute("href")).join(" ")`); ok(/course\/.*#task\//.test(eye), "강의 실습 보기 링크: " + eye);
    const noMatch = await ev(`!!${rowOf("강의 실습 마치기 Part 3")}.querySelector('a[href*="course/"][href*="#task/"]')`);
    ok(!noMatch, "연결된 강의가 없는 일에 제목만 보고 강의 링크를 붙임");
  } finally { PATCH = null; await size(1280); }
});

P.close(); chrome.close(); server.close();
const bad = results.filter(r => !r[2].startsWith("통과")); console.log(`\n${results.length - bad.length}/${results.length} 통과`); process.exit(bad.length ? 1 : 0);
