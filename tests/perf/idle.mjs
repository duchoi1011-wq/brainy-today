#!/usr/bin/env node
/* 가만히 둔 화면 · 안 보이는 창 성능 회귀 시험 (2026-12-28 동욱 「1번 성능은 그대로 유지하면서 가능해?」「그래해봐」 — 앱 규칙 「만들 때」 38)
   조립한 작업실(pw/) 톡방을 머리 없는 Chrome 으로 연다. 서버(Supabase)는 가짜(tests/px/fake-supabase.js) · 바깥 연결 막음 · 꾸민 자료만 · 맥 AI 는 부르지 않음(가짜 요청만 쌓임).
   돌리기: python3 build.py && node tests/perf/idle.mjs        (전후 비교: PERF_ROOT=<옛 조립본 brainy-today 폴더> node tests/perf/idle.mjs — 숫자만 찍고 판정은 새 판 기준)
   재는 것(창마다 6초): 레이아웃 · 스타일 계산 수 · 스크립트 시간 · getComputedStyle 호출 · 공통 대화창 --bc-lift 쓰기 · innerHTML 쓰기 · JS 메모리
   1 가만히(보이는 창 · 톡방 pw 1280/390) — 공통 대화창이 탭 막대 자리를 주기적으로 다시 재지 않음(getComputedStyle · --bc-lift 쓰기 0)
   2 답 기다리는 중 — 「하는 중 · n초」 머리 줄을 매초 통째로 다시 그리지 않음(#wt-head innerHTML ≤ 1) · 시계 글은 매초 바뀜
   3 안 보이는 창 — 매초 · 1.5초 갱신이 멈춤(innerHTML · --bc-lift 쓰기 0) · 돌아오면 바로(≤ 150ms) 시계가 맞음
   4 탭 막대(전체 현황 hub 390) — 숨김 · 다시 보임 · 늦게 생김(지웠다 새로) · 위치 옮김 · 창 크기를 바꾸면 대화창 올림(--bc-lift)이 바로(≤ 300ms) 따라감 · 안 보일 때 바뀐 것도 돌아오면 바로
   6 업무진행(pw) 「지금 하는 것」 — 칸은 바뀐 때만 · 시계 글만 매초 · 안 보일 땐 쉬고 돌아오면 바로
   5 보낸 사진 미리보기 주소 — 지금 대화에 있는 동안은 그대로, ↺ 새 대화로 안 보이게 되면 놓아줌(revoke) · 보내기 전 고른 사진은 그대로 */
import http from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";
import { SEED as HOME_SEED } from "../home/fixtures.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = process.env.PERF_ROOT || join(HERE, "..", "..");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const OLD = !!process.env.PERF_ROOT, WIN = +(process.env.PERF_WIN || 6000);
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const iso = (ms = 0) => new Date(Date.now() + ms).toISOString();
const N = "어디에도 없는 일";
const SEED = Object.assign({}, HOME_SEED, {
  "pw.data/main": { updatedAt: iso(), projects: [], today: { date: "", plan: [] }, tasks: [{ key: "k3", name: N, project: "", status: "할일", crit: [{ box: 1, t: "꾸민 기준", done: false }], log: [] }] },
  "pw.data/media": { works: {} },
  "pw.talk/k3": { at: iso(-3600e3), title: "", turns: [{ role: "user", content: "꾸민 말", at: iso(-3600e3) }, { role: "assistant", content: "꾸민 답", at: iso(-3590e3) }], past: [] }
});
/* 재는 도구 — 페이지 코드보다 먼저. 안 보이는 창은 visibilityState 를 바꿔 흉내 낸다(머리 없는 Chrome 은 늘 보임) */
const PROBE = `(() => {
  const C = window.__pc = { gcs: 0, lift: 0, html: {}, mk: 0, rev: 0, revoked: [] };
  const gcs = window.getComputedStyle; window.getComputedStyle = function () { C.gcs++; return gcs.apply(this, arguments); };
  const sp = CSSStyleDeclaration.prototype.setProperty; CSSStyleDeclaration.prototype.setProperty = function (k) { if (k === "--bc-lift") C.lift++; return sp.apply(this, arguments); };
  const d = Object.getOwnPropertyDescriptor(Element.prototype, "innerHTML");
  Object.defineProperty(Element.prototype, "innerHTML", { configurable: true, get: d.get, set(v) { const k = this.id || this.className || this.tagName; C.html[k] = (C.html[k] || 0) + 1; return d.set.call(this, v); } });
  const cu = URL.createObjectURL, ru = URL.revokeObjectURL;
  URL.createObjectURL = function () { C.mk++; return cu.apply(URL, arguments); }; URL.revokeObjectURL = function (u) { C.rev++; C.revoked.push(u); return ru.apply(URL, arguments); };
  let vis = "visible";
  Object.defineProperty(Document.prototype, "visibilityState", { configurable: true, get() { return vis; } });
  Object.defineProperty(Document.prototype, "hidden", { configurable: true, get() { return vis === "hidden"; } });
  window.__vis = v => { vis = v; document.dispatchEvent(new Event("visibilitychange")); return 1; };
  window.__png = name => new Promise(r => { const c = document.createElement("canvas"); c.width = 48; c.height = 32; const g = c.getContext("2d"); g.fillStyle = "#2a7"; g.fillRect(0, 0, 48, 32); c.toBlob(b => r(new File([b], name, { type: "image/png" })), "image/png"); });
  window.__liftAt = (want, ms) => new Promise(r => { const t0 = performance.now(); (function f() { const v = getComputedStyle.call(window, document.documentElement).getPropertyValue("--bc-lift").trim(); if (v === want) return r(Math.round(performance.now() - t0)); if (performance.now() - t0 > ms) return r(-1); setTimeout(f, 10); })(); });
})();`;

const server = http.createServer((q, s) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  if (p === "/__blank") { s.writeHead(200, { "content-type": "text/html; charset=utf-8" }); s.end("<!doctype html><title>blank</title>"); return; }
  const f = join(ROOT, p);
  if (!f.startsWith(ROOT + "/") || !existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream", "cache-control": "no-store" }); s.end(readFileSync(f));
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const chrome = await launch({ width: 1280, height: 900 });
const P = await openPage(chrome.port);
let logs = [];
P.on("Runtime.exceptionThrown", e => logs.push("예외: " + (e.exceptionDetails.exception && e.exceptionDetails.exception.description || e.exceptionDetails.text)));
P.on("Page.javascriptDialogOpening", () => P.send("Page.handleJavaScriptDialog", { accept: true }).catch(() => {}));
P.on("Fetch.requestPaused", e => {
  const u = e.request.url;
  if (/supabase(\.min)?\.js/.test(u)) P.send("Fetch.fulfillRequest", { requestId: e.requestId, responseCode: 200, responseHeaders: [{ name: "content-type", value: "text/javascript" }], body: Buffer.from(FAKE).toString("base64") }).catch(() => {});
  else if (u.startsWith(BASE)) P.send("Fetch.continueRequest", { requestId: e.requestId }).catch(() => {});
  else P.send("Fetch.failRequest", { requestId: e.requestId, errorReason: "BlockedByClient" }).catch(() => {});
});
await P.send("Page.enable"); await P.send("Runtime.enable"); await P.send("Performance.enable");
await P.send("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = ${JSON.stringify(SEED)}; window.confirm = function () { return true; };` + PROBE });
const ev = x => Promise.race([P.evaluate(x), sleep(15000).then(() => { throw new Error("페이지가 15초 넘게 멈춤"); })]);
async function waitFor(expr, ms = 10000, what = expr) { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`)) return; } catch (e) {} await sleep(100); } throw new Error("기다려도 안 됨: " + what); }
async function size(w, h = w < 700 ? 844 : 900) {
  await P.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 });
  await P.send("Emulation.setTouchEmulationEnabled", { enabled: w < 700, maxTouchPoints: w < 700 ? 5 : 1 });
}
async function go(w, path, ready, what) {
  await size(w); await P.send("Page.navigate", { url: BASE + "/__blank" }); await sleep(150);
  await ev(`localStorage.clear(), sessionStorage.clear(), indexedDB.deleteDatabase("brainy-cache"), localStorage.setItem("__ai_delay", "600000"), true`); await sleep(100); logs = [];   /* 가짜 맥 답은 10분 뒤 — 기다리는 중을 잰다 */
  await P.send("Page.navigate", { url: BASE + path });
  await waitFor(ready + ` && document.getElementById("bc-fab")`, 15000, what);
  await sleep(1500);
}
const room = w => go(w, "/pw/index.html?solo=1#t/" + encodeURIComponent(N), `document.querySelector("#wt #wt-msgs") && WT.cur() === "k3" && !/불러오는 중/.test(document.getElementById("wt-msgs").textContent)`, "톡방");
const secs = `(() => { const m = /(?:(\\d+)분\\s*)?(\\d+)초/.exec(document.getElementById("wt-head").textContent); return m ? (+(m[1] || 0)) * 60 + (+m[2]) : -1; })()`;
const M = async () => Object.fromEntries((await P.send("Performance.getMetrics")).metrics.map(m => [m.name, m.value]));
const pc = () => ev(`JSON.parse(JSON.stringify(window.__pc))`);
/* 한 창(ms) 동안 무엇이 얼마나 돌았나 */
async function win(label, ms = WIN) {
  const a = await M(), c0 = await pc(); await sleep(ms); const b = await M(), c1 = await pc();
  const html = {}; for (const k of Object.keys(c1.html)) { const n = c1.html[k] - (c0.html[k] || 0); if (n) html[k] = n; }
  const r = { label, layout: b.LayoutCount - a.LayoutCount, style: b.RecalcStyleCount - a.RecalcStyleCount, scriptMs: Math.round((b.ScriptDuration - a.ScriptDuration) * 1000), taskMs: Math.round((b.TaskDuration - a.TaskDuration) * 1000),
    gcs: c1.gcs - c0.gcs, lift: c1.lift - c0.lift, html, heapKB: Math.round(b.JSHeapUsedSize / 1024) };
  console.log("  · " + JSON.stringify(r)); return r;
}
const results = [];
const ok = (c, m) => { if (!c) throw new Error(m); };
async function test(no, name, fn) {
  try { await fn(); results.push([no, "통과"]); console.log(`✓ ${no}. ${name}`); }
  catch (e) { results.push([no, "실패"]); console.log(`✗ ${no}. ${name}\n    ${e.message}`); }
}
const check = (c, m) => { if (!OLD) ok(c, m); };   /* 옛 판은 숫자만 찍는다 */
async function say(text) { await ev(`(() => { const ta = document.getElementById("wt-in"); ta.focus(); ta.value = ${JSON.stringify(text)}; ta.dispatchEvent(new Event("input", { bubbles: true })); document.getElementById("wt-go").click(); return 1; })()`); }
console.log(OLD ? "옛 판 숫자: " + ROOT : "새 판: " + ROOT);

for (const w of [1280, 390]) {
  await test(`1-${w}`, `가만히(보이는 창 ${w}) — 탭 막대 자리를 주기적으로 다시 재지 않음`, async () => {
    await room(w); const r = await win("가만히 " + w);
    check(r.lift === 0, "가만히 있는데 --bc-lift 를 " + r.lift + "번 씀");
    check(r.gcs <= 1, "가만히 있는데 getComputedStyle " + r.gcs + "번");
    ok(!logs.length, "콘솔 예외: " + logs.slice(0, 2).join(" / "));
  });
}
await test(2, "답 기다리는 중 — 머리 줄을 매초 통째로 다시 그리지 않음 · 시계는 감", async () => {
  await room(1280); await say("꾸민 부탁 하나"); await waitFor(`/하는 중/.test(document.getElementById("wt-head").textContent)`, 5000, "하는 중 표시");
  const t1 = await ev(`document.getElementById("wt-head").textContent`); const r = await win("기다리는 중 1280"); const t2 = await ev(`document.getElementById("wt-head").textContent`);
  ok(t1 !== t2 && /하는 중/.test(t2), "시계가 안 감: " + t1 + " → " + t2);
  check((r.html["wt-head"] || 0) <= 1, "#wt-head 를 " + r.html["wt-head"] + "번 통째로 다시 그림");
});
await test(3, "안 보이는 창 — 매초 · 1.5초 갱신이 멈추고 돌아오면 바로 맞음", async () => {
  await ev(`__vis("hidden")`); await sleep(1200); const r = await win("안 보임 1280");
  const tot = Object.values(r.html).reduce((a, b) => a + b, 0);
  check(tot === 0 && r.lift === 0 && r.gcs === 0, "안 보이는데 일함: " + JSON.stringify(r));
  const back = await ev(`(() => { const s0 = ${secs}; __vis("visible"); return { s0, s1: ${secs} }; })()`);
  console.log("  · 안 보이기 전 마지막 시계 → 돌아온 순간: " + JSON.stringify(back));
  ok(back.s1 >= 0, "머리 줄 시계 없음");
  check(back.s1 - back.s0 >= Math.floor(WIN / 1000), "돌아온 순간 시계가 옛 값(다음 틱까지 늦음): " + JSON.stringify(back));
});
await test(4, "탭 막대 — 숨김 · 보임 · 늦게 생김 · 옮김 · 창 크기 · 안 보일 때 바뀜 → 바로 따라감", async () => {
  await go(390, "/hub/", `document.getElementById("tabbar")`, "전체 현황(아래 탭 막대)");
  const hpx = await ev(`(() => { const b = document.getElementById("tabbar"); return b ? Math.round(b.getBoundingClientRect().height) + "px" : ""; })()`);
  ok(hpx && hpx !== "0px", "390 에 아래 탭 막대가 없음");
  const T = {};
  T.start = await ev(`__liftAt(${JSON.stringify(hpx)}, 3000)`);
  await ev(`document.getElementById("tabbar").style.display = "none", 1`); T.hide = await ev(`__liftAt("0px", 3000)`);
  await ev(`document.getElementById("tabbar").style.display = "", 1`); T.show = await ev(`__liftAt(${JSON.stringify(hpx)}, 3000)`);
  await ev(`(() => { const b = document.getElementById("tabbar"); window.__tb = b; b.remove(); return 1; })()`); T.remove = await ev(`__liftAt("0px", 3000)`);
  await ev(`document.body.appendChild(window.__tb), 1`); T.late = await ev(`__liftAt(${JSON.stringify(hpx)}, 3000)`);
  await ev(`document.getElementById("tabbar").style.bottom = "120px", 1`); T.move = await ev(`__liftAt("0px", 3000)`);
  await ev(`document.getElementById("tabbar").style.bottom = "", 1`); T.moveBack = await ev(`__liftAt(${JSON.stringify(hpx)}, 3000)`);
  await size(1280); await sleep(50);
  const wpx = await ev(`(() => { const b = document.getElementById("tabbar"), r = b.getBoundingClientRect(); return r.height > 0 && Math.abs(r.bottom - innerHeight) <= 2 && r.top > innerHeight * 0.3 ? Math.round(r.height) + "px" : "0px"; })()`);
  T.wide = await ev(`__liftAt(${JSON.stringify(wpx)}, 3000)`); T.widePx = wpx;
  await size(390); T.narrow = await ev(`__liftAt(${JSON.stringify(hpx)}, 3000)`);
  await ev(`__vis("hidden")`); await sleep(300); await ev(`document.getElementById("tabbar").style.display = "none", 1`); await sleep(2000);
  T.hiddenStill = await ev(`getComputedStyle(document.documentElement).getPropertyValue("--bc-lift").trim()`);
  await ev(`__vis("visible")`); T.back = await ev(`__liftAt("0px", 3000)`);
  await ev(`document.getElementById("tabbar").style.display = "", 1`); T.back2 = await ev(`__liftAt(${JSON.stringify(hpx)}, 3000)`);
  /* 열고 닫기 — 창을 열면 막대 위에, 닫아도 단추 그대로 */
  await ev(`document.getElementById("bc-fab").click(), 1`); await sleep(200);
  const box = await ev(`(() => { const b = document.getElementById("bc").getBoundingClientRect(), t = document.getElementById("tabbar").getBoundingClientRect(); return { open: !document.getElementById("bc").hidden, bb: Math.round(b.bottom), tt: Math.round(t.top) }; })()`);
  await ev(`document.getElementById("bc-fab").click(), 1`); await sleep(100);
  T.box = box; console.log("  · ms(-1=안 따라감) " + JSON.stringify(T));
  for (const k of ["start", "hide", "show", "remove", "late", "move", "moveBack", "wide", "narrow", "back", "back2"]) check(T[k] >= 0 && T[k] <= 300, k + " 에 대화창 올림이 늦거나 안 따라감: " + T[k] + "ms");
  ok(box.open && box.bb <= box.tt, "연 대화창이 아래 탭 막대를 가림: " + JSON.stringify(box));
  ok(!logs.length, "콘솔 예외: " + logs.slice(0, 2).join(" / "));
});
await test(5, "보낸 사진 미리보기 — 대화에 있는 동안 그대로 · 새 대화로 안 보이면 놓아줌 · 고른 사진은 그대로", async () => {
  await room(1280);
  await ev(`document.getElementById("bc-fab").click(), 1`); await sleep(200);
  const pick = async tag => ev(`(async () => { const dt = new DataTransfer(); dt.items.add(await __png(${JSON.stringify(tag)} + ".png")); const i = document.getElementById("bc-file"); i.files = dt.files; i.dispatchEvent(new Event("change", { bubbles: true })); return document.querySelectorAll("#bc-pics img").length; })()`);
  ok(await pick("a") === 1, "대화창에 사진이 안 들어감");
  await ev(`(() => { const t = document.getElementById("bc-text"); t.value = "이 사진 봐 줘"; t.dispatchEvent(new Event("input")); document.getElementById("bc-send").click(); return 1; })()`);
  await waitFor(`document.querySelector("#bc .bc-shots img")`, 5000, "보낸 말 사진");
  const url = await ev(`document.querySelector("#bc .bc-shots img").getAttribute("src")`);
  await ev(`document.getElementById("bc-send").click(), 1`); await waitFor(`!BRAINY_CHAT.busy()`, 5000, "멈춤");
  const alive = await ev(`fetch(${JSON.stringify(url)}).then(r => r.ok, () => false)`);
  ok(alive, "대화에 보이는 사진 주소를 먼저 놓아 버림");
  ok(await pick("b") === 1, "새로 고른 사진이 안 들어감");
  const kept = await ev(`document.querySelector("#bc-pics img").getAttribute("src")`);
  /* 새 대화 — 단추(↺)로 */
  await ev(`document.querySelector('#bc [data-bc="new"]').click(), 1`); await sleep(200);
  const gone = await ev(`fetch(${JSON.stringify(url)}).then(r => r.ok, () => false)`), keptOk = await ev(`fetch(${JSON.stringify(kept)}).then(r => r.ok, () => false)`);
  console.log("  · 새 대화 뒤 보낸 사진 주소 살아 있음: " + gone + " · 고른 사진 살아 있음: " + keptOk);
  check(!gone, "새 대화로 안 보이는 보낸 사진 주소가 그대로 남음(메모리)");
  ok(keptOk, "보내기 전 고른 사진 주소를 놓아 버림");
  ok(!logs.length, "콘솔 예외: " + logs.slice(0, 2).join(" / "));
});

await test(6, "업무진행 「지금 하는 것」 — 칸을 매초 통째로 다시 그리지 않음 · 시계는 감 · 안 보일 땐 쉼", async () => {
  await room(1280); await say("꾸민 부탁 둘"); await waitFor(`WT.busy()`, 5000, "기다리는 중");
  await ev(`location.hash = "#today", 1`); await waitFor(`document.querySelector("#pw-doing .clk")`, 8000, "지금 하는 것 시계");
  await sleep(1200);
  const c1 = await ev(`document.querySelector("#pw-doing .clk").textContent`); const r = await win("지금 하는 것 1280"); const c2 = await ev(`document.querySelector("#pw-doing .clk").textContent`);
  ok(c1 && c1 !== c2, "시계가 안 감: " + c1 + " → " + c2);
  check((r.html["pw-doing"] || 0) <= 1 && (r.html["pw-top"] || 0) <= 1, "칸을 통째로 다시 그림: " + JSON.stringify(r.html));
  await ev(`__vis("hidden")`); await sleep(1200); const h = await win("지금 하는 것 · 안 보임"); const tot = Object.values(h.html).reduce((a, b) => a + b, 0);
  check(tot === 0, "안 보이는데 다시 그림: " + JSON.stringify(h.html));
  const back = await ev(`(() => { const a = document.querySelector("#pw-doing .clk").textContent; __vis("visible"); return [a, document.querySelector("#pw-doing .clk").textContent]; })()`);
  console.log("  · 돌아온 순간 시계: " + back.join(" → "));
  check(back[0] !== back[1], "돌아온 순간 시계가 옛 값");
  ok(!logs.length, "콘솔 예외: " + logs.slice(0, 2).join(" / "));
});

const bad = results.filter(r => r[1] !== "통과");
console.log(`\n${results.length - bad.length}/${results.length} 통과` + (OLD ? " (옛 판 — 판정 아님)" : ""));
chrome.close(); server.close();
process.exit(bad.length && !OLD ? 1 : 0);
