#!/usr/bin/env node
/* 대본 카드 머리(제목 · 날짜 · 회차 · 컨펌 상태 · 🔖) — 긴 제목이 폰(320~430)에서 1~2글자씩 세로로 찌그러지지 않고 가로로 읽히는지 (2026-12-25 동욱 「이오류고쳐」).
   조립본(../content-plan) 그대로 머리 없는 Chrome 으로 · 서버는 가짜 · 바깥 연결 막음 · 자료는 꾸민 글만(실제 원고 · 브랜드 아님).
   돌리기: python3 build.py && node tests/ct/scripthead.mjs
   1 폭 320 · 360 · 390 · 430 · 1280 — 제목이 한 줄 이상 폭을 받고(줄 수 ≤ 글자수/6 + 2) · 가로 넘침 없음 · 머리 안 단추/정보가 카드 밖으로 안 나감
   2 같은 폭에서 🔖 · ✅ 컨펌 · 컨펌 취소 · 대본 복사 단추 높이 44 이상 */
import http from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..", "..");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const iso = (ms = 0) => new Date(Date.now() + ms).toISOString();

const brand = (id, name, order) => ({ id, name, handle: "@" + id, order, one: "꾸민 한 줄", target: "꾸민 타깃",
  identity: { axes: ["축가"], pillars: [], needs: ["꾸민 욕구"] }, products: [{ name: "상품1", what: "꾸민 상품", share: 5 }],
  roles: [{ name: "풀링", what: "모으기" }], stages: [{ name: "궁금", what: "왜?" }], concepts: [{ id: "c1", title: "관찰 다큐", dir: "방향", shoot: "촬영", refs: [], on: true }], profileAt: iso(-86400000) });
const KW = { updatedAt: iso(-3600000), seeds: [{ word: "가단어", at: iso(-3600000) }], items: [{ kw: "가단어 연관", kind: "정체성", total: 500, seed: ["가단어"], comp: "낮음" }] };
const SCR = { updatedAt: iso(-3600000), weekly: { week: "2026-11-30", n: 3, at: "2026-11-30T08:00:00+09:00" },
  items: [{ id: "x1", rec: "x1", title: "꾸민 비활성 대본", status: "컨펌 대기", summary: "꾸민 요약", script: "꾸민 대본 줄" }] };
const SET1 = { seeds: [{ kind: "정체성", word: "가단어" }], pin: { "가단어 연관": 1 }, updatedAt: iso(-3600000) };
const SET2 = { seeds: [{ kind: "정체성", word: "가단어" }], pin: { "가단어 연관": 1 }, confirm: { x1: { at: "2026-12-01T00:00:00Z", title: "꾸민 비활성 대본" } }, autoOpt: { upto: "script", n: 2 }, updatedAt: iso(-3600000) };
const CT = { "ct.data/t1": brand("t1", "시험 활성", 2), "ct.data/t1.kw": KW, "ct.set/t1": SET1,
  "ct.data/t2": brand("t2", "시험 쉼", 1), "ct.data/t2.kw": KW, "ct.data/t2.script": SCR, "ct.set/t2": SET2 };

const LONG = "꾸민 긴 제목 — 아침마다 꼭 챙겨 먹는 습관을 처음부터 끝까지 바꿔 주는 가장 쉬운 방법 세 가지와 실제로 해 본 결과";
const SCR2 = { updatedAt: iso(-3600000), items: [{ id: "x1", rec: "P12", title: LONG, status: "컨펌 대기", summary: "꾸민 요약", script: "꾸민 대본 줄" },
  { id: "x2", rec: "W20261221-1", title: "짧은 제목", status: "컨펌 대기", summary: "꾸민 요약", script: "꾸민 대본 줄" }] };
const CT2 = { "ct.data/t1": brand("t1", "시험 활성", 1), "ct.data/t1.kw": KW, "ct.data/t1.script": SCR2, "ct.set/t1": SET1 };
const server = http.createServer((q, s) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  const f = join(ROOT, p);
  if (!f.startsWith(ROOT) || !existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream", "cache-control": "no-store" }); s.end(readFileSync(f));
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const BASE = process.env.CT_LIVE ? "https://duchoi1011-wq.github.io" : `http://127.0.0.1:${server.address().port}`;   /* CT_LIVE=1 — 배포된 판을 가짜 서버로 (실제 자료 안 건드림) */
const chrome = await launch({ width: 390, height: 844 });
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
async function open(path, { w = 390, seed = CT, local = {}, reset = true } = {}) {
  await size(w);
  if (reset) {
    await P.send("Page.navigate", { url: BASE + path.replace(/[?#].*$/, "").replace(/[^/]*$/, "version.txt") }); await sleep(120);
    await ev(`localStorage.clear(); sessionStorage.clear(); indexedDB.deleteDatabase("brainy-cache"); localStorage.setItem("__seed", ${JSON.stringify(JSON.stringify(seed))});
      Object.entries(${JSON.stringify(local)}).forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v))); true`);
  }
  logs = [];
  await P.send("Page.navigate", { url: BASE + path });
  await sleep(300);
}
const ctReady = `typeof RAW !== "undefined" && RAW.t1 && RAW.t2 && SETS_LIVE && DB && document.querySelector("#view .card")`;
const srv = p => ev(`(window.__fakeDocs()[${JSON.stringify(p)}] || {}).data || null`);
const results = [];
const ok = (c, m) => { if (!c) throw new Error(m); };
async function test(name, fn) {
  try { await fn(); results.push([name, "통과"]); console.log(`✓ ${name}`); }
  catch (e) { results.push([name, "실패: " + e.message]); console.log(`✗ ${name}\n    ${e.message}`); }
}
const noErrors = () => { const bad = logs.filter(l => !/favicon|BlockedByClient|net::ERR|Failed to load/.test(l)); ok(!bad.length, "콘솔 예외: " + bad.slice(0, 2).join(" / ").slice(0, 400)); };

const ctReady2 = `typeof RAW !== "undefined" && RAW.t1 && SETS_LIVE && DB && document.querySelector('#view .sc-card')`;
for (const w of [320, 360, 390, 430, 1280]) {
  await test(`${w} 대본 카드 머리 — 긴 제목이 가로로 읽힘 · 넘침 없음 · 단추 44`, async () => {
    await open("/content-plan/index.html?b=t1#script", { w, seed: CT2 });
    await waitFor(ctReady2, 10000, "대본 카드");
    const r = await ev(`(() => { const c = document.querySelector('#view .sc-card'), h = c.querySelector('.card-h h3'), n = c.querySelector('.card-h .n'), cr = c.getBoundingClientRect();
      const lh = parseFloat(getComputedStyle(h).lineHeight), hr = h.getBoundingClientRect(), nr = n.getBoundingClientRect();
      const btns = [...c.querySelectorAll('.card-h .mk, .acts .btn')].map(b => ({ t: b.textContent.trim().slice(0, 8), h: b.getBoundingClientRect().height }));
      const out = [...c.querySelectorAll('.card-h *, .acts *')].filter(e => { const q = e.getBoundingClientRect(); return q.width && (q.right > cr.right + 1 || q.left < cr.left - 1) }).length;
      return { lines: Math.round(hr.height / lh), len: h.textContent.length, hw: hr.width, nw: nr.width, cw: cr.width, btns, out, sw: document.documentElement.scrollWidth, W: document.documentElement.clientWidth }; })()`);
    ok(r.hw >= Math.min(r.cw - 44, 200), "제목 폭이 좁음 " + r.hw + " / 카드 " + r.cw);
    ok(r.lines <= Math.ceil(r.len / 8) + 1, "제목 줄 수 " + r.lines + " (글자 " + r.len + ") — 세로로 찌그러짐");
    ok(r.out === 0, "카드 밖으로 나간 것 " + r.out);
    ok(r.sw <= r.W, "가로 넘침 " + r.sw + ">" + r.W);
    ok(r.btns.length >= 3 && r.btns.every(b => b.h >= 44), "단추 높이 44 미만: " + JSON.stringify(r.btns));
    noErrors();
  });
}

console.log(`\n${results.filter(r => r[1] === "통과").length}/${results.length} 통과`);
server.close(); chrome.close && chrome.close();
process.exit(results.every(r => r[1] === "통과") ? 0 : 1);
