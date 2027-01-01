#!/usr/bin/env node
/* 📖 제안 줄의 태스크 맥락 접기(taskCtxFold) — 조립한 홈을 머리 없는 Chrome 으로 (서버는 가짜 tests/px/fake-supabase.js). 바깥 연결 없음.
   돌리기: python3 build.py && node tests/home/ctx-fold.mjs
   1 아침 제안 답하기 43줄 — 이름이 같은 줄만 접기 · 처음엔 접힘 · 펼치면 목표 · 목적 · 할 일 · 남은 기준 · 고르고 적어도 열린 채 · 저장 없음
   2 폰 390 — 가로 넘침 없음 · 누를 곳 44px
   3 오늘 아침 제안 고르기 · 제안 첫 화면 카드에도 같은 접기 */
import http from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const ONLY = process.argv[2] || "";
const ok = (c, m) => { if (!c) throw new Error(m); };
const results = [], logs = [];
async function test(no, name, fn) {
  if (ONLY && ONLY !== String(no)) return;
  logs.length = 0;
  try { await fn(); if (logs.length) throw new Error("콘솔 오류: " + logs.slice(0, 4).join(" / ")); results.push([no, "통과"]); console.log(`✓ ${no}. ${name}`); }
  catch (e) { results.push([no, "실패"]); console.log(`✗ ${no}. ${name}\n   ${e.message}${logs.length ? "\n   콘솔: " + logs.slice(0, 5).join(" / ") : ""}`); }
}

const { launch, openPage, sleep } = await import("../px/cdp.mjs");
const { SEED: BASE, TODAY } = await import("./fixtures.mjs");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const A = "따로 콘텐츠 대본 쓰기", B = "하위 일 하나";
const SEED = JSON.parse(JSON.stringify(BASE));
const pw = SEED["pw.data/main"], byName = n => pw.tasks.find(x => x.name === n);
Object.assign(byName(A), { why: "목표: 첫 대본 완성 왜: 촬영 전에 말할 순서를 정해야 헤매지 않는다", next: "첫 문장 쓰기", crit: [{ t: "대본 초안 쓰기", done: true, box: 0, sub: false }, { t: "소리 내어 읽고 고치기", done: false, box: 1, sub: false }] });
Object.assign(byName("광고 세트 만들기"), { origin: `[${TODAY}] 생성 | 할일 — [[T-광고 기본]]에서 쪼갬 (동욱 요청)` });
const items = [{ n: 1, text: A + " — 밤 시간 부족 → 01-04" }, { n: 2, text: "T-" + B + " — 앞일 다음 → 01-05 (🚶 연락하기)" }, { n: 3, text: A + " 비슷한 다른 일 — 이름이 다름 → 01-05" }];
for (let i = 4; i <= 43; i++) items.push({ n: i, text: (i % 2 ? A : B) + " — 줄 " + i + " → 01-06" });
SEED["reports/r1"] = { id: "r1", kind: "daily", title: "하루 결산", date: TODAY, createdAt: TODAY + "T01:00:00Z", status: "새로", lines: [], body: "", items, updatedAt: new Date().toISOString() };
SEED["morning/main"] = { date: TODAY, status: "대기", rows: [{ what: A, task: "T-" + A }, { what: "이름 없는 새 일" }], skipped: [{ what: B, task: "T-" + B, why: "시간 부족" }] };

const server = http.createServer((q, s) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  if (p === "/__blank") { s.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" }); s.end("<!doctype html><title>blank</title>"); return; }
  const f = join(ROOT, p);
  if (!f.startsWith(ROOT + "/") || !existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream", "cache-control": "no-store" }); s.end(readFileSync(f));
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const BASEU = `http://127.0.0.1:${server.address().port}`;
const chrome = await launch();
const P = await openPage(chrome.port);
P.on("Runtime.consoleAPICalled", e => { if (e.type === "error") logs.push(e.args.map(a => a.value || a.description || "").join(" ")); });
P.on("Runtime.exceptionThrown", e => logs.push("예외: " + (e.exceptionDetails.exception && e.exceptionDetails.exception.description || e.exceptionDetails.text)));
P.on("Fetch.requestPaused", e => {
  const u = e.request.url;
  if (/supabase(\.min)?\.js/.test(u)) P.send("Fetch.fulfillRequest", { requestId: e.requestId, responseCode: 200, responseHeaders: [{ name: "content-type", value: "text/javascript" }], body: Buffer.from(FAKE).toString("base64") }).catch(() => {});
  else if (u.startsWith(BASEU)) P.send("Fetch.continueRequest", { requestId: e.requestId }).catch(() => {});
  else P.send("Fetch.failRequest", { requestId: e.requestId, errorReason: "BlockedByClient" }).catch(() => {});
});
await P.send("Page.enable"); await P.send("Runtime.enable");
await P.send("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = ${JSON.stringify(SEED)}; window.confirm = function () { return true; };` });
async function size(width, height, mobile = false) { await P.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile }); await P.send("Emulation.setTouchEmulationEnabled", { enabled: mobile }); }
await size(1280, 900);
const ev = x => P.evaluate(x);
async function waitFor(expr, ms = 8000, what = expr) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`)) return; } catch (e) {} await sleep(80); }
  throw new Error("기다려도 안 됨: " + what);
}
async function home(hash) {
  await P.send("Page.navigate", { url: BASEU + "/home/index.html#today" }); await sleep(250);
  await P.send("Page.navigate", { url: BASEU + "/__blank" }); await sleep(150);
  await ev(`localStorage.clear(), sessionStorage.clear(), indexedDB.deleteDatabase("brainy-cache"), true`); await sleep(100);
  await P.send("Page.navigate", { url: BASEU + "/home/index.html" + hash }); await sleep(200);
  await waitFor(`document.querySelector('#app .head') && !/불러오는 중/.test(document.querySelector('#app').textContent.slice(0, 600))`, 12000, "홈 화면");
  await sleep(300);
}
const docs = () => ev(`window.__fakeDocs()`);
const shot = async n => { if (!process.env.SHOT) return; const r = await P.send("Page.captureScreenshot", { format: "png" }); (await import("node:fs")).writeFileSync(process.env.SHOT + "/" + n + ".png", Buffer.from(r.data, "base64")); };
const ROW = n => `[...document.querySelectorAll('#app .task')].find(r => r.querySelector('[data-ansn="${n}"]'))`;
const openRep = async () => { await waitFor(`document.querySelector('#app [data-k="rpf:r1"]')`, 8000, "보고서"); if (!(await ev(`document.querySelector('#app [data-k="rpf:r1"]').getAttribute("aria-expanded") === "true"`))) await ev(`document.querySelector('#app [data-k="rpf:r1"]').click()`); await waitFor(`${ROW(1)} && /완료 기준 1\\/2/.test(${ROW(1)}.textContent)`, 8000, "맥락 머리줄"); };
const vis = (n, sel) => ev(`(() => { const e = ${ROW(n)}.querySelector(${JSON.stringify(sel)}); return !!e && e.getBoundingClientRect().height > 0; })()`);
const HASH = "#today/daily";

await test(1, "답하기 43줄 — 같은 이름만 접기 · 펼치면 맥락 · 고르고 적어도 열린 채 · 저장 없음", async () => {
  await home(HASH); await openRep();
  const before = JSON.stringify(Object.keys(await docs()).sort());
  ok(await ev(`!!${ROW(2)}.querySelector(".tcx-f")`), "T- 머리글 줄");
  ok(!(await ev(`!!${ROW(3)}.querySelector(".tcx-f")`)), "비슷한 이름을 짐작해 이음");
  ok(!(await vis(1, ".tcx")), "처음부터 펼쳐짐");
  await ev(`${ROW(1)}.querySelector(".tcx-f > .fhead").click()`);
  ok(await vis(1, ".tcx"), "안 펼쳐짐"); ok(!(await vis(5, ".tcx")), "같은 태스크 다른 줄까지 펼쳐짐");
  const t = await ev(`${ROW(1)}.querySelector(".tcx").textContent`);
  for (const w of ["따로 산출물", "촬영 전에 말할 순서", "소리 내어 읽고 고치기", "대본 초안 쓰기"]) ok(t.includes(w), "빠짐: " + w + " / " + t.slice(0, 300));
  await ev(`${ROW(1)}.querySelector('[data-act=anspick]').click()`); await sleep(200);
  ok(await vis(1, ".tcx"), "고르니 접힘"); ok(!(await vis(5, ".tcx")) && !(await vis(7, ".tcx")), "다시 그리니 같은 태스크 다른 줄까지 펼쳐짐"); ok(await ev(`${ROW(1)}.querySelector('[data-act=anspick]').getAttribute("aria-pressed") === "true"`), "고르기");
  await ev(`${ROW(1)}.scrollIntoView({ block: "center" })`); await shot("pc");
  await ev(`${ROW(1)}.querySelector(".tcx-f > .fhead").click()`); ok(!(await vis(1, ".tcx")), "다시 안 접힘");
  ok(JSON.stringify(Object.keys(await docs()).sort()) === before, "펼치기가 문서를 만듦");
  const ms = await ev(`(() => { const b = ${ROW(2)}.querySelector('[data-act=anspick]'), t0 = performance.now(); b.click(); return performance.now() - t0; })()`);
  console.log("   43줄 다시 그리기 " + Math.round(ms) + "ms");
});
await test(2, "폰 390 — 넘침 없음 · 44px", async () => {
  await size(390, 800, true); await home(HASH); await openRep();
  await ev(`${ROW(1)}.querySelector(".tcx-f > .fhead").click()`);
  ok(await ev(`document.documentElement.scrollWidth <= 391`), "가로 넘침");
  const H = await ev(`Math.round(${ROW(1)}.querySelector(".tcx-f > .fhead").getBoundingClientRect().height)`); ok(H >= 44, "높이 " + H);
  await ev(`${ROW(1)}.scrollIntoView({ block: "start" }); window.scrollBy(0, -120)`); await sleep(200); await shot("phone");
  await size(1280, 900);
});
await test(3, "아침 제안 고르기 · 제안 첫 화면 카드", async () => {
  await home("#today/morning"); await waitFor(`document.querySelector(".mopk-list .tcx-f")`, 8000, "고르기 줄 맥락");
  ok((await ev(`document.querySelectorAll(".mopk-r").length`)) > (await ev(`document.querySelectorAll(".mopk-r .tcx-f").length`)), "태스크 없는 줄에도 맥락");
  await ev(`document.querySelector(".mopk-list .tcx-f > .fhead").click()`);
  ok(await ev(`document.querySelector(".mopk-list .tcx").getBoundingClientRect().height > 0 && document.querySelector(".mopk-i").getAttribute("aria-pressed") === "false"`), "펼치기가 고르기를 누름");
  await shot("pick");
  await home("#work/sug"); await waitFor(`document.querySelector(".wt-sug .tcx-f")`, 8000, "제안 카드 맥락");
  await ev(`document.querySelector(".wt-sug .tcx-f > .fhead").click()`); await shot("sug");
  ok(await ev(`document.querySelector(".wt-sug .tcx").getBoundingClientRect().height > 0`), "제안 카드 펼침");
});

function summary() {
  const f = results.filter(r => r[1] !== "통과").length;
  console.log(`\n${results.length - f} 통과 · ${f} 실패`);
  try { chrome.kill(); } catch (e) {}
  server.close();
  process.exit(f ? 1 : 0);
}
summary();
