/* 🏋 운동 담기 — 자세 카드를 보며 고르기(2026-12-28) 화면 시험. 꾸민 자료만, 서버는 가짜. 돌리기: python3 build.py && node tests/home/wopick.mjs [번호] */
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
const _sc = (key, o) => Object.assign({ key, title: key + " 제목", state: "컨펌 대기", week: TODAY, conf: "", work: "", concept: "가상 콘셉트" }, o);
const PNG = "data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=", F = (n, tag) => ({ "이름": n, tag, "사진": "a", scenes: [], how: [], srcs: [] });
SEED["ps.pref/main"] = { ffav: ["가상 당기기|넓게"], hidden: [] };
SEED["ps.data/main"] = { updatedAt: "2026-12-28", subs: {}, img: { a: PNG }, ex: [{ name: "가상 당기기", part: "등", sub: "", srcs: [], forms: [F("넓게", "꾸민 핵심 하나"), F("좁게", "꾸민 핵심 둘")] }] };
SEED["marks/woplans"] = { list: [{ id: "w1", name: "가상 루틴", fav: true, items: [{ ex: "가상 당기기 · 좁게", sets: 4, kg: 12, reps: 0 }, { ex: "당기기", sets: 2, reps: 0 }], updatedAt: "2026-12-27T00:00:00.000Z" }], updatedAt: "2026-12-27T00:00:00.000Z" };
await P.send("Page.enable"); await P.send("Runtime.enable");
await P.send("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = ${JSON.stringify(SEED)}; window.confirm = function () { return true; }; window.__AI_REPLY = function () { return JSON.stringify({ text: '가상 답: 첫 장면을 짧게' }); };` });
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
const open = async () => { await home("#today/routine"); await click('#row-workout [data-act="openrow"]'); await waitFor(`document.querySelector('#wo-count [data-act="wctab"]')`, 6000, "담기 칸"); };
const tab = v => click(`#wo-count [data-act="wctab"][data-v="${v}"]`), go1 = () => ev(`JSON.parse(localStorage.getItem("ps.go") || "{}").items || []`), K = (sel, t) => `[...document.querySelectorAll('${sel}')].find(e => e.querySelector('.wc-pn b')?.textContent === ${JSON.stringify(t)})`;
await test(1, "부위별 — 글이 아니라 자세 카드(사진 · 핵심 설명)를 보며 담고, 담은 줄에도 같은 자세", async () => {
  await open(); await tab("p"); await waitFor(`${K("#wc-hits .wc-pk", "넓게")}?.querySelector(".wpv-c img")`, 8000, "자세 사진"); ok((await ev(`${K("#wc-hits .wc-pk", "넓게")}.innerText`)).includes("꾸민 핵심 하나"), "핵심 설명");
  await ev(`${K("#wc-hits .wc-pk", "넓게")}.querySelector('[data-act="wcposeadd"]').click()`); await waitFor(`document.querySelector('.wc-row .wpv-c img')`); ok((await text(".wc-row")).includes("꾸민 핵심 하나"), "담은 줄도 같은 자세"); const L = await go1(); ok(L.length === 1 && L[0].form === "넓게", JSON.stringify(L));
});
await test(2, "내 루틴 — 펼쳐서 하나만 담기 · 루틴의 세트와 무게 · 원본 그대로 · 다시 누르면 뺌", async () => {
  await open(); await tab("r"); const was = JSON.stringify(await doc("marks/woplans")); await waitFor(`document.querySelector('[data-act="wcrpose"]')`); ok(!(await ev(`document.querySelector('.wc-rps')`)), "접힌 채 시작"); await click('[data-act="wcrpose"]');
  const R = K(".wc-rps .wc-pk", "가상 당기기 · 좁게"); await waitFor(`${R}?.querySelector(".wpv-c img")`); await ev(`${R}.querySelector('[data-act="wcrone"]').click()`); await sleep(300);
  let L = await go1(); ok(L.length === 1 && L[0].sets === 4 && L[0].kg === 12, JSON.stringify(L)); await ev(`${R}.querySelector('[data-act="wcrone"]').click()`); await sleep(300); ok((await go1()).length === 0, "뺌"); ok(JSON.stringify(await doc("marks/woplans")) === was, "루틴 원본");
});
await test(3, "예전 이름만 있는 운동 — 저절로 잇지 않고 사진 후보에서 고르면 담은 줄까지 이어짐", async () => {
  await open(); await tab("r"); await click('[data-act="wcrpose"]'); const R = K(".wc-rps .wc-pk", "당기기"); await waitFor(`${R}?.querySelector("[data-wpvcpick] img")`, 8000, "후보 사진"); ok(await ev(`localStorage.getItem("home.wpvpick") === null`), "고르기 전엔 안 이음");
  await ev(`${R}.querySelector('[data-wpvcpf="좁게"]').click()`); await waitFor(`${R}.innerText.includes("꾸민 핵심 둘")`); await ev(`${R}.querySelector('[data-act="wcrone"]').click()`); await waitFor(`document.querySelector('.wc-row .wpv-c img')`); ok((await text(".wc-row")).includes("꾸민 핵심 둘"), "담은 줄"); ok((await go1())[0].key === "당기기", "이름은 그대로");
});
await test(4, "폰 320 · 390 — 넘침 없음 · 단추 44px", async () => {
  try { for (const w of [320, 390]) { await size(w, 844, true); await open(); for (const t of ["p", "d", "r"]) { await tab(t); if (t === "r") await click('[data-act="wcrpose"]'); await sleep(700); const r = await ev(`({ o: document.documentElement.scrollWidth - innerWidth, s: [...document.querySelectorAll('#wc-tabp .wc-pk button, .wc-rtp')].filter(b => b.getClientRects().length && b.getBoundingClientRect().height < 43.5).map(b => b.textContent) })`); ok(r.o <= 0 && !r.s.length, w + t + JSON.stringify(r)); } } } finally { await size(1280, 900); }
});
P.close(); chrome.close(); server.close();
const bad = results.filter(r => !r[2].startsWith("통과")); console.log(`\n${results.length - bad.length}/${results.length} 통과`); process.exit(bad.length ? 1 : 0);
