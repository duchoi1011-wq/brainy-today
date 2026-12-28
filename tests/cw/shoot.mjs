#!/usr/bin/env node
/* 콘텐츠 관제 — 촬영실 진행 · 업로드 완료가 편 · 채널 · 대본 줄에 뜨나 (2026-12-28). 서버는 가짜 · 자료는 꾸민 글만.   돌리기: python3 build.py && node tests/cw/shoot.mjs */
import http from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..", "..");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const iso = (ms = 0) => new Date(Date.now() + ms).toISOString();
/* 촬영실에서 온 것 셋 — 주소 있는 완료 · 주소 없는 완료 · 촬영 중 (맥 cw_app.shoot_apply 가 붙이는 모양) */
const YT = (posted, url) => [{ ch: "유튜브", approved: false, prep: "", posted, result: posted ? "촬영실에서 업로드 완료" : "", url, at: posted ? "2026-12-27" : "", n: posted ? 1 : 0 }];
const WK = (key, state, date, url) => ({ key, title: key, date: "2026-12-20", new: false, finished: !!date, legacy: [], gates: [], steps: [], files: [], log: [], waits: [], shoot: "p1", at: iso(-3600000),
  matrix: YT(!!date, url), shootNow: { piece: "p1", state, scenes: 12, date, url, at: iso(-3600000) } });
const BR = { id: "t1", name: "시험 채널", team: { id: "t1", name: "시험", state: "쉼" }, channels: [{ name: "유튜브", key: "유튜브", ready: true, link: "https://www.youtube.com/@t", addr: "youtube.com/@t" }],
  works: [{ ...WK("주소 있는 편", "업로드 완료", "2026-12-20", "https://youtu.be/abcdefghijk"), matrix: [{ ...YT(true, "https://youtu.be/abcdefghijk")[0], at: "2026-12-20" }] }, WK("주소 없는 편", "업로드 완료", "2026-12-27", ""), { ...WK("남은 편", "업로드 완료", "2026-12-20", ""), new: true, finished: false, gates: [1, 2, 3, 4].map(n => ({ n, s: "done" })), matrix: [{ ...YT(true, "")[0], at: "2026-12-20" }, { ch: "인스타", approved: true, posted: false, result: "", url: "", at: "", n: 0 }] }, WK("찍는 편", "촬영 중", "", "")],
  plan: { at: iso(-60000), scripts: [{ id: "s1", key: "s1", title: "꾸민 대본", status: "컨펌 대기", state: "컨펌 대기", conf: "2026-12-20T00:00:00Z", at: iso(-3600000), shoot: { piece: "p2", state: "촬영 중", scenes: 9, date: "", url: "" } }] } };
const SEED = { "cw.data/main": { at: iso(-5000), plain: { post: "게시", cell: { done: "✓", part: "일부" }, stages: ["주제", "대본·글", "완성", "게시 준비"].map((name, i) => ({ n: i + 1, name, legacy: [] })) }, channels: ["유튜브"], brands: [BR], checks: [] }, "cw.data/alive": { at: iso(-5000) } };

const server = http.createServer((q, s) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  const f = join(ROOT, p);
  if (!f.startsWith(ROOT) || !existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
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
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = JSON.parse(localStorage.getItem("__seed") || "{}"); window.confirm = function () { return true; };` });
const ev = x => Promise.race([P.evaluate(x), sleep(15000).then(() => { throw new Error("페이지가 15초 넘게 멈춤"); })]);
async function waitFor(expr, ms = 10000, what = expr) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`)) return; } catch (e) {} await sleep(100); }
  throw new Error("기다려도 안 됨: " + what);
}
async function size(w) {
  await P.send("Emulation.setDeviceMetricsOverride", { width: w, height: w < 700 ? 844 : 900, deviceScaleFactor: 1, mobile: w < 700 });
  await P.send("Emulation.setTouchEmulationEnabled", { enabled: w < 700, maxTouchPoints: w < 700 ? 5 : 1 });
}
async function open(path, w, reset = true) {
  await size(w);
  if (reset) {
    await P.send("Page.navigate", { url: BASE + path.replace(/[?#].*$/, "").replace(/[^/]*$/, "version.txt") }); await sleep(120);
    await ev(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem("__seed", ${JSON.stringify(JSON.stringify(SEED))}); true`);
  }
  logs = [];
  await P.send("Page.navigate", { url: BASE + path });
  await sleep(400);
}
const set = () => ev(`(window.__fakeDocs()["ct.set/t1"] || {}).data`);
const results = [];
const ok = (c, m) => { if (!c) throw new Error(m); };
async function test(name, fn) {
  try { await fn(); results.push([name, "통과"]); console.log(`✓ ${name}`); }
  catch (e) { results.push([name, "실패: " + e.message]); console.log(`✗ ${name}\n    ${e.message}`); }
}
const noErrors = () => { const bad = logs.filter(l => !/favicon|BlockedByClient|net::ERR|Failed to load/.test(l)); ok(!bad.length, "콘솔 예외: " + bad.slice(0, 2).join(" / ").slice(0, 400)); };
const txt = () => ev(`document.body.innerText`);
const goWork = async (k, w) => { await open("/brainy-today/cw/index.html#w/t1/" + encodeURIComponent(k), w); await waitFor(`/촬영실:/.test(document.body.innerText)`, 10000, "촬영실 줄"); return txt(); };
for (const w of [1280, 390]) {
  await test(`${w} 1 주소 없는 완료 — 올라감 · 「아직 올라간 곳이 없어요」 안 뜸`, async () => {
    const t = await goWork("주소 없는 편", w);
    ok(/촬영실: 업로드 완료 12\/27 · 장면 12개/.test(t), "촬영실 줄"); ok(/✓ 올라감/.test(t) && !/안 고름/.test(t), "채널 칸"); ok(/1곳 중 1곳 올림/.test(t), "올린 곳 수");
    ok(!/아직 올라간 곳이 없어요/.test(t) && /영상 주소는 아직 안 적혀 있어요/.test(t), "맨 아래 말"); noErrors();
  });
  await test(`${w} 2 주소 있는 완료 — 글 보기 링크`, async () => { const t = await goWork("주소 있는 편", w); ok(/게시까지 끝/.test(t) && /유튜브에서 보기|올라간 글 보기/.test(t), "링크"); noErrors(); });
  await test(`${w} 3 찍는 중 — 게시로 안 셈`, async () => { const t = await goWork("찍는 편", w); ok(/촬영실: 촬영 중/.test(t) && !/✓ 올라감/.test(t) && !/게시까지 끝/.test(t), "상태"); noErrors(); });
  await test(`${w} 4 채널 화면 — 마지막 게시에 없는 시각이 안 붙음 · 대본 줄에 촬영실 · 옆으로 안 넘침`, async () => {
    await open("/brainy-today/cw/index.html#b/t1", w); await waitFor(`/마지막 게시/.test(document.body.innerText)`); await ev(`document.querySelectorAll("details").forEach(d => d.open = true)`);
    const t = await txt(); ok(/업로드 완료 · 12\/27(?! \d)/.test(t), "날짜만"); ok(/마지막 게시[\s\S]{0,60}「주소 없는 편」/.test(t), "주소 없는 게시가 가장 늦음"); ok(/촬영실: 촬영 중 · 장면 9개/.test(t), "대본 줄"); ok((await ev(`document.documentElement.scrollWidth - innerWidth`)) <= 0, "넘침"); noErrors();
  });
  await test(`${w} 5 올리기로 한 채널이 남으면 게시 맡기기가 내 차례`, async () => { const t = await goWork("남은 편", w); ok(/게시 맡기기/.test(t) && !/게시까지 끝/.test(t), "내 차례"); noErrors(); });
}

server.close(); chrome.close && chrome.close();
const bad = results.filter(r => r[1] !== "통과");
console.log(`\n${results.length - bad.length}/${results.length} 통과`);
process.exit(bad.length ? 1 : 0);
