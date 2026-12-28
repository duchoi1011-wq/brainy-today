#!/usr/bin/env node
/* 홈 첫 화면(#today · 2026-12-28) 화면 시험 — 꾸민 자료만, 서버는 가짜. 돌리기: python3 build.py && node tests/home/first.mjs
   1 차례(정할 것 → 내 프로젝트 → 접힌 나머지) · 수가 다른 화면과 같음  2 다음 · 고르기 · 줄거리 · 정하면 줄어듦
   3 못 읽으면 수를 단정하지 않음  4 나머지에서 예전 화면으로  5 폰 390 · 320 · 컴퓨터 넘침 · 44px · 저장 안 함 */
import http from "node:http";
import { readFileSync, existsSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { launch, openPage, sleep } from "../px/cdp.mjs";
import { SEED, TODAY } from "./fixtures.mjs";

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
const sc = (key, o) => Object.assign({ key, title: key + " 제목", state: "컨펌 대기", week: TODAY, conf: "", work: "", concept: "가상 콘셉트" }, o);
SEED["cw.data/main"] = { brands: [
  { id: "ga", name: "가상 채널 가", works: [], plan: { scripts: [sc("하나"), sc("둘"), sc("초안", { state: "초안" })] } },
  { id: "na", name: "가상 채널 나", works: [], plan: { scripts: [sc("셋")] } },
  { id: "da", name: "쉬는 채널", works: [], plan: { inactive: true, scripts: [sc("넷")] } } ] };
SEED["ct.set/ga"] = { confirm: {}, pick: { K1: 1 }, scriptRec: { key: "하나", why: "가상 추천 까닭" } }; SEED["ct.set/na"] = {};
SEED["ct.data/ga.script"] = { items: [{ rec: "하나", summary: "- **한 줄:** 가상 한 줄 소개\n- **흐름**\n  1. 처음\n  2. 끝" }] };
SEED["snapshot/main"].l3 = { period: "2026 가상", list: [{ key: "가상 목표", goal: "가상 결과" }], hubs: { "가 프로젝트 큰 방향": { l3: "가상 목표" } } };
SEED["ops.board/main"] = { version: 1, updatedAt: Date.now(), paused: true, items: [{ id: "t-dir", rev: "a.1", kind: "task", title: "가상 방향 정하기", project: "", state: "review", step: "방향 정하기", text: "", updatedAt: Date.now(), flow: { kind: "direction", why: "가상 까닭", next: "가상 다음 일", needs: [] } }] };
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


const N = () => ev(`Number(document.querySelector('#hf-n')?.textContent)`);
const openFirst = async () => { await home("#today"); await waitFor(`document.querySelector('#hf-n')`, 6000, "정할 것 수"); await sleep(300); };
await test(1, "차례 · 수가 어디서나 같음", async () => {
  await openFirst();
  ok(await ev(`[...document.querySelectorAll('#today-first > *')].map(e => e.id).join() === ",hf-pj,hf-rest" && [...document.querySelectorAll('.hf-main > *')].map(e => e.id).join() === "hf-now,pr-card,hf-ops" && document.querySelector('#sec-bar .tj[aria-selected="true"]')?.id === "sb-first" && /멈춤 3/.test(document.querySelector('#sb-ops').textContent) && !document.querySelector('#hf-rest .fold.open')`), "차례 · 접힘");
  ok(await N() === 3, "업무 1 + 채널 2 (비활성 뺌): " + await N());
  ok(/가상 방향 정하기/.test(await text("#hf-now .hf-q")) && /가상 까닭/.test(await text("#hf-now")) && /가상 다음 일/.test(await text("#hf-now")) && /멈춰 둔/.test(await text("#hf-now")), "업무 카드");
  ok(/3개 중 0개 끝|개 중 \d+개 끝/.test(await text('#hf-pj [data-l3="가상 목표"]')) && /(지금|다음):/.test(await text('#hf-pj')), "프로젝트 줄: " + await text("#hf-pj"));
  await ev(`location.hash = "#today/run", true`); await waitFor(`document.querySelector('#ops-strip')`, 4000); ok(/내 결정 3/.test(await text("#ops-strip")), "업무 한 줄: " + await text("#ops-strip"));
  await ev(`location.hash = "#today/ops", true`); await waitFor(`document.querySelector('.ops-lc.l-decide')`, 4000); ok(await text(".ops-lc.l-decide .ops-lc-n") === "3" && /이 목록 1 · 대본 고를 채널 2/.test(await text(".ops-lc.l-decide")), "네 칸: " + await text(".ops-lc.l-decide"));
  ok(await ev(`document.querySelectorAll('#ops-decide .hf-it').length === 3 && /3/.test(document.querySelector('#ops-decide h3').textContent) && document.querySelectorAll('#ops-decide .ch-top').length === 1 && [...document.querySelectorAll('#ops-decide .hf-it')].filter(e => /이번에 찍을 대본 정하기/.test(e.textContent)).length === 2`), "내가 정할 것 카드: " + await text("#ops-decide"));
  await click('#ops-decide .hf-it [data-act="dcopen"]'); await waitFor(`document.querySelector('#ops-decide .dc-p') && location.hash === "#today/ops"`, 4000, "여기서 보고 정하기 → 그 자리에 펼침");
  ok(await ev(`(() => { const a = document.querySelector('#ops-decide a.btn[href^="#today/ops/"]'), t = a.target; a.target = ""; a.click(); return t; })()`) === "_blank", "업무 화면은 새 탭"); await waitFor(`!!document.querySelector('#ops-i-t-dir.open') || !!document.querySelector('#ops-side .ops-doc')`, 4000, "업무 화면에서 열기 → 그 일 자세히");
  await ev(`location.hash = "#today", true`); await waitFor(`document.querySelector('#hf-ops')`, 4000); ok(/멈춤/.test(await text("#hf-ops")) && /내가 정할 것\s*3/.test(await text("#hf-ops")), "맡긴 업무 한 줄: " + await text("#hf-ops"));
  await click("#hf-ops"); await waitFor(`location.hash === "#today/ops" && document.querySelector('#ops-decide')`, 4000, "한 줄 → 맡긴 업무");
});
await test(2, "다음 · 줄거리 · 고르기 · 정하고 돌아오면 줄어듦", async () => {
  await openFirst(); await click("#hf-next"); await waitFor(`/가상 한 줄 소개/.test(document.querySelector('#hf-now').textContent)`, 4000, "대본 한 줄");
  const T = await text("#hf-now"); ok(/이번에 찍을 대본 정하기/.test(T) && /추천/.test(T) && /아직 정한 것은 아니에요/.test(T) && /가상 추천 까닭/.test(T) && /대본에 안 적혀 있어요/.test(T) && /다른 후보 1개/.test(T), "채널 카드: " + T);
  ok(await ev(`!document.querySelector('#hf-now .ch-l').closest('.fold').classList.contains('open')`), "다른 후보는 접힘");
  await click('#hf-now .ch-top [data-act="dcopen"]'); await waitFor(`document.querySelector('#hf-now .dc-p')`, 3000, "대본 펼침");
  ok((await ev(`document.querySelector('#hf-now .ch-top .hf-acts a').getAttribute('href')`)) === "/content-plan/?b=ga&sc=" + encodeURIComponent("하나") + "#script", "대본 주소");
  await click('[data-act="hfsum"]'); ok((await ev(`document.querySelectorAll('#hf-now ol.hf-sum li').length`)) === 2, "줄거리");
  await click('[data-act="hfpick"][data-id="c:na"]'); ok(/가상 채널 나/.test(await text("#hf-now .hf-from")) && /셋 제목/.test(await text("#hf-now .ch-c")) && !/추천/.test(await text("#hf-now .hf-from")) && /3번째/.test(await text(".hf-top")), "고르기");
  await ev(`(() => { const d = JSON.parse(localStorage.getItem("__fakedb")); const r = Array.isArray(d) ? d.find(x => x.path === "ct.set/na") : d["ct.set/na"]; (r.data || r).confirm = { "셋": { at: "x" } }; localStorage.setItem("__fakedb", JSON.stringify(d)); return true; })()`);
  await P.send("Page.reload"); await waitFor(`document.querySelector('#hf-n')?.textContent === "2" && /정한 채널/.test(document.querySelector('.ch-ok')?.textContent || "") && /셋 제목/.test(document.querySelector('.ch-ok').textContent)`, 8000, "정한 채널이 빠지고 아래에 보임");
});
await test(3, "대본을 못 읽으면 수를 단정하지 않음", async () => {
  await home("#today"); await ev(`(() => { const f = window.BRAINY.fetch; window.__f = f; return true; })()`);
  await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `if (sessionStorage.__nocw) { let B; Object.defineProperty(window, "BRAINY", { configurable: true, get: () => B, set: v => { const f = v.fetch; v.fetch = p => p === "cw.data/main" ? Promise.reject(new Error("x")) : f(p); B = v; } }); }` });
  await ev(`sessionStorage.__nocw = "1", true`); await P.send("Page.reload"); await waitFor(`/못 읽어서/.test(document.querySelector('#hf-now')?.textContent || "")`, 8000, "못 읽음 안내");
  ok(await ev(`!document.querySelector('#hf-n')`) && /가상 방향 정하기/.test(await text("#hf-now")), "수 없이 아는 일만"); await ev(`sessionStorage.removeItem("__nocw"), true`);
});
await test(4, "나머지에서 예전 화면으로", async () => {
  await openFirst(); const hs = await ev(`[...document.querySelectorAll('.hf-rest a')].map(a => a.getAttribute('href') + (a.dataset.v ? ":" + a.dataset.v : "")).join()`);
  ok(hs === "#today/run,#today/routine,#today/day,#today/pick,#today/ops:do,#today/ops:ai,#today/ops:ref,#today/confirm,#today/ops:all,#today/auto", "나머지 자리: " + hs);
  ok(await ev(`!!document.querySelector('#hf-rest #my-apps')`), "앱 모음");
  await click('.hf-rest [data-v="ref"]'); await waitFor(`location.hash === "#today/ops" && document.querySelector('.ops-lc.l-ref')?.getAttribute('aria-selected') === "true"`, 4000, "참고자료 칸");
  await ev(`history.back(), true`); await waitFor(`document.querySelector('#hf-now')`, 4000, "뒤로 → 첫 화면");
});
await test(5, "폰 · 컴퓨터 넘침 · 44px · 저장 안 함", async () => {
  for (const [w, h, m] of [[390, 844, true], [320, 640, true], [1280, 900, false]]) {
    await size(w, h, m); await openFirst(); const b = await ev(`JSON.stringify(Object.keys(window.__fakeDocs()).sort())`);
    await click("#hf-next"); await ev(`(() => { document.querySelectorAll('#today-first [data-act="fold"]').forEach(x => x.click()); return true; })()`); await sleep(500);
    ok(await ev(`document.documentElement.scrollWidth <= innerWidth + 1`), w + " 가로 넘침");
    const s = await ev(`[...document.querySelectorAll('#today-first a, #today-first button')].filter(e => { const r = e.getBoundingClientRect(); return r.height > 0 && r.height < 43.5; }).map(e => e.textContent.slice(0, 20)).join("|")`); ok(!s, w + " 작은 단추: " + s);
    ok(b === await ev(`JSON.stringify(Object.keys(window.__fakeDocs()).sort())`), "보기만 했는데 저장함"); await shot("first-" + w);
  }
});
await test(6, "자동 진행 켜짐 · 꺼짐 표시", async () => {
  await size(390, 844, true);
  for (const [paused, on, w] of [[false, true, "켜짐"], [false, false, "꺼짐"], [true, true, "멈춤"]]) {
    await openFirst();
    await ev(`(() => { const d = JSON.parse(localStorage.getItem("__fakedb")); const r = Array.isArray(d) ? d.find(x => x.path === "ops.board/main") : d["ops.board/main"]; const b = r.data || r; b.paused = ${paused}; b.delegate = { id: "d1", on: ${on}, at: Date.now() }; localStorage.setItem("__fakedb", JSON.stringify(d)); return true; })()`);
    await P.send("Page.reload"); await waitFor(`new RegExp("${w} 3").test(document.querySelector('#sb-ops')?.textContent || "") && /자동 진행 ${w}/.test(document.querySelector('#hf-ops')?.textContent || "")`, 8000, w + " 표시");
  }
});

P.close(); chrome.close(); server.close();
const bad = results.filter(r => !r[2].startsWith("통과"));
console.log(`\n${results.length - bad.length}/${results.length} 통과`);
process.exit(bad.length ? 1 : 0);
