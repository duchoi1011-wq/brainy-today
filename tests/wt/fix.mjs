#!/usr/bin/env node
/* 막힌 것 카드(보고 블록 fix) 화면 시험 (2026-12-29) — 조립한 ad/ 를 머리 없는 Chrome 으로, 가짜 서버 · 꾸민 대화만. 돌리기: python3 build.py && node tests/wt/fix.mjs */
import http from "node:http";
import { writeFileSync, readFileSync, existsSync, statSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";
import { SEED as PX_SEED } from "../px/fixtures.mjs";
const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json" };
const iso = ms => new Date(Date.now() + ms).toISOString();
const FIX = { stuck: "인스타에서 온 방문이 통계에 따로 안 보여요", cause: "링크가 스토어 홈으로 가서, 상품을 누르는 순간 「스토어 내부」 방문으로 적혀요", sure: true, did: "방문 리포트와 네이버 안내를 직접 열어 대조했어요", solved: false, you: "폰에서 아래 상품 링크를 한 번 열기", then: "다음 날 오전 9시 30분 뒤 통계에서 확인해요" };
const mk = fix => ({ at: iso(-60e3), title: "", past: [], turns: [{ role: "user", content: "왜 안 되는거야?", at: iso(-60e3) }, { role: "assistant", content: "상품으로 바로 가는 링크로 바꿨어요.\n```report\n" + JSON.stringify({ say: "", done: [], review: [], next: "", decide: [], fix }) + "\n```", at: iso(-50e3) }] });
const HELP = "", HOME = {};
const SEED = f => Object.assign({}, PX_SEED, { "ad.talk/1-1": mk(f) });
/* ---------- 서버 · Chrome ---------- */
const server = http.createServer((q, s) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  if (p === "/__blank") { s.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" }); s.end("<!doctype html><title>blank</title>"); return; }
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
await P.send("Page.enable"); await P.send("Runtime.enable");
await P.send("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
await P.send("Emulation.setFocusEmulationEnabled", { enabled: true }).catch(() => {});
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = location.pathname.indexOf("/home/") === 0 || location.pathname.indexOf("/pw/") === 0 ? ${JSON.stringify(HOME)} : ${JSON.stringify(SEED(FIX))}; window.confirm = function () { return true; };${HELP}` });

const ev = x => Promise.race([P.evaluate(x), sleep(15000).then(() => { throw new Error("페이지가 15초 넘게 멈춤"); })]);
async function waitFor(expr, ms = 10000, what = expr) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`)) return; } catch (e) {} await sleep(100); }
  throw new Error("기다려도 안 됨: " + what);
}
async function size(w, h = w < 700 ? 844 : 900) {
  await P.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 });
  await P.send("Emulation.setTouchEmulationEnabled", { enabled: w < 700, maxTouchPoints: w < 700 ? 5 : 1 });
}
async function fresh() {
  await P.send("Page.navigate", { url: BASE + "/__blank" }); await sleep(150);
  await ev(`localStorage.clear(), sessionStorage.clear(), indexedDB.deleteDatabase("brainy-cache"), true`); await sleep(100);
}
const ok = (c, m) => { if (!c) throw new Error(m); };
let bad = 0;
for (const w of [320, 390, 1280]) {
  try {
    await size(w); await fresh(); logs = [];
    await P.send("Page.navigate", { url: BASE + "/ad/index.html#book/1-1" });
    await waitFor(`document.querySelector("#wt .wt-fix")`, 12000, "막힌 것 카드");
    await sleep(500);
    const r = JSON.parse(await ev(`(() => { const c = document.querySelector("#wt .wt-fix"), b = c.querySelector("button"), t = c.parentNode, q = c.getBoundingClientRect(); return JSON.stringify({ tx: c.innerText, h: b.getBoundingClientRect().height, fill: b.dataset.wtFill, first: t.querySelector(".tl").nextElementSibling === c, over: document.documentElement.scrollWidth - innerWidth, inn: c.scrollWidth - c.clientWidth }); })()`));
    if (process.env.SHOTS) { await ev(`document.querySelector("#wt .wt-fix").scrollIntoView({ block: "center" }), 1`); await sleep(200); const s = await P.send("Page.captureScreenshot", { format: "png" }); writeFileSync(join(process.env.SHOTS, "fix-" + w + ".png"), Buffer.from(s.data, "base64")); }
    ok(r.first, "답 맨 위가 아님"); ok(/원인 · 확인함/.test(r.tx) && /지금 내가 할 것/.test(r.tx), r.tx); ok(r.h >= 44, "단추 " + r.h); ok(r.over <= 0 && r.inn <= 0, "가로 넘침 " + r.over + "/" + r.inn);
    ok(r.fill === FIX.you + " — 했어, 이어서 풀어 줘", r.fill); ok(!logs.length, logs.join());
    console.log("✓ " + w);
  } catch (e) { bad++; console.log("✗ " + w + " " + e.message); }
}
server.close(); try { chrome.kill ? chrome.kill() : chrome.close && await chrome.close(); } catch (e) {}
console.log(bad ? "실패 " + bad : "모두 통과 3/3"); process.exit(bad ? 1 : 0);
