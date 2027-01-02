#!/usr/bin/env node
/* 채널과 로그인 아이디 · 기다리는 일 전부 (2026-12-29) — 가짜 서버 · 꾸민 자료만.   돌리기: python3 build.py && node tests/cw/acct.mjs   너비만: node tests/cw/acct.mjs 390 · 캡처: SHOTS=<폴더> */
import http from "node:http";
import { readFileSync, existsSync, statSync, writeFileSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const iso = (ms = 0) => new Date(Date.now() + ms).toISOString();

const G = s => [1, 2, 3, 4].map(n => ({ n, s: s[n - 1] }));
const A = (id, x) => Object.assign({ site: "꾸민 사이트", id, how: "꾸민 로그인", url: "https://example.com/login", note: "", seen: "2026-12-29", as: "", post: "꾸민 방법", now: "꾸민 연결됨", need: false }, x);
const CH = (key, link, acct) => ({ name: key, key, what: "꾸민 글", link, addr: link.replace("https://", ""), ready: !!link, connected: !!link, ...(acct ? { acct } : {}) });
const WK = (key, title, x) => Object.assign({ key, title, date: "2026-12-20", at: iso(-3600000), new: true, gates: G(["done", "done", "done", "done"]), waits: [], matrix: [], steps: [], files: [], log: [] }, x);
const scr = n => ({ id: "s" + n, key: "s" + n, title: "꾸민 대본 " + n, status: "컨펌 대기", state: "컨펌 대기", concept: "", week: "", conf: "", at: iso(-3600000) });
const B1 = { id: "t1", name: "시험 채널", order: 1, team: { id: "t1", name: "시험", state: "진행", resume: [] }, plan: { at: iso(), scripts: [scr(1), scr(2)] },
  channels: [CH("블로그 — 네이버", "https://example.com/a", A("fake_blog_id_long_name", { need: true, now: "다른 아이디로 로그인돼 있어요" })), CH("X", "https://example.com/x", A("<img src=x onerror=window.__xss=1>", { in: "12/29" })), CH("인스타", "https://example.com/i"), CH("틱톡", "")],
  works: [WK("w1", "꾸민 막힌 편", { finished: true, matrix: [{ ch: "블로그 — 네이버", result: "막힘 — 로그인 풀림" }, { ch: "X", result: "막힘 — 로그인 안 됨" }, { ch: "인스타", url: "https://example.com/p", posted: true, approved: true, result: "공개" }] }),
    WK("w2", "꾸민 팀 편", { gates: G(["done", "making", "", ""]) }), WK("w3", "꾸민 보류 편", { paused: true, gates: G(["me", "", "", ""]) })] };
const B2 = { id: "t2", name: "둘째 채널", order: 2, team: { id: "t2", name: "둘째", state: "진행", resume: [] }, plan: { at: iso(), scripts: [] }, channels: [], works: [WK("v1", "꾸민 컨펌 편", { gates: G(["me", "", "", ""]) })] };
const B3 = { id: "t3", name: "끈 채널", order: 3, team: null, plan: { at: iso(), scripts: [scr(9)], inactive: true }, channels: [], works: [] };
const B4 = { id: "t4", name: "빈 채널", order: 4, team: null, plan: { at: iso(), scripts: [] }, channels: [], works: [] };
const SEED = { "cw.data/main": { at: iso(), updatedAt: iso(), home: "t1", brands: [B1, B2, B3, B4], checks: [], channels: ["유튜브", "블로그 — 네이버", "인스타", "X", "틱톡"], gates: [1, 2, 3, 4].map(n => ({ n, name: "단계" + n, mark: "①" })), plain: { stages: [1, 2, 3, 4].map(n => ({ n, name: "단계" + n, legacy: [] })), post: "게시", cell: { me: "내 차례", making: "만드는 중", done: "✓" } } }, "cw.data/alive": { at: iso() } };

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
const results = [];
const ok = (c, m) => { if (!c) throw new Error(m); };
async function test(name, fn) {
  try { await fn(); results.push([name, "통과"]); console.log(`✓ ${name}`); }
  catch (e) { results.push([name, "실패: " + e.message]); console.log(`✗ ${name}\n    ${e.message}`); }
}
const noErrors = () => { const bad = logs.filter(l => !/favicon|BlockedByClient|net::ERR|Failed to load/.test(l)); ok(!bad.length, "콘솔 예외: " + bad.slice(0, 2).join(" / ").slice(0, 400)); };


const SHOTS = process.env.SHOTS, shot = async n => { if (SHOTS) writeFileSync(join(SHOTS, n + ".png"), Buffer.from((await P.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true })).data, "base64")); };
const T = q => ev(`(document.querySelector(${JSON.stringify(q)}) || {}).innerText || ""`);
const fit = async w => { ok(await ev(`document.documentElement.scrollWidth <= document.documentElement.clientWidth`), w + " 가로 넘침");
  if (w < 700) { const s = await ev(`[...document.querySelectorAll("#n-open a,#n-open summary,#n-acct a,#n-acct summary,#n-acct button")].filter(e => e.offsetParent && e.getBoundingClientRect().height < 43.5).map(e => e.textContent.slice(0, 24))`); ok(!s.length, w + " 44px 아래: " + s); } };
for (const w of (process.argv[2] || "320,390,1280").split(",").map(Number)) {
  await test(`${w} 1 기다리는 일 전부 — 모든 채널 · 접지 않음 · 막힌 채널의 아이디`, async () => {
    await open("/cw/index.html#now/t1", w); await waitFor(`document.querySelector("#n-open .owb")`);
    const t = await T("#n-open");
    ok(/꾸민 막힌 편/.test(t) && /게시가 막힘 — 네이버 \(fake_blog_id_long_name\)/.test(t), "막힌 편: " + t);
    ok(/꾸민 팀 편/.test(t) && /대본 2편/.test(t) && /둘째 채널/.test(t) && /꾸민 컨펌 편/.test(t) && /컨펌할 차례/.test(t), "빠진 일: " + t);
    ok(!/꾸민 보류 편|끈 채널/.test(t) && /열린 일 없음: 빈 채널/.test(t), "보류 · 비활성: " + t);
    const n = await ev(`[...document.querySelectorAll("#n-open .allsum b")].map(x => x.textContent).join()`); ok(n === "2,2,1,4", "숫자 " + n);
    await fit(w); noErrors(); await shot("관제-기다림-" + w);
    ok(await ev(`!!document.querySelector("#n-open [data-goto=n-scr]") && !!document.querySelector("#n-scr .card")`), "대본 칸으로 가는 단추");
    /* 2027-01-02 — 줄글 링크가 아니라 줄 전체가 눌리는 카드 */
    ok(await ev(`(() => { const c = [...document.querySelectorAll("#n-open .owb li > .ow")].filter(e => e.offsetParent); return c.length >= 4 && c.every(e => e.getBoundingClientRect().height >= 56 && getComputedStyle(e).textDecorationLine === "none" && e.querySelector(".ow-go")); })()`), "카드 모양");
    await ev(`document.querySelector("#n-open a[data-scrgo]")?.click(), 1`); if (await ev(`location.hash !== "#now/t1"`)) { await sleep(500); ok(await ev(`(r => r.top >= 0 && r.top < innerHeight)(document.getElementById("n-scr").getBoundingClientRect())`), "다른 채널 대본 정하기 → 그 대본 칸"); await open("/cw/index.html#now/t1", w); await waitFor(`document.querySelector("#n-open .owb")`); }
  });
  await test(`${w} 2 채널과 로그인 아이디 — 누르면 펼침 · 복사 · 기록 없음 · 이스케이프`, async () => {
    let t = await T("#n-acct"); ok(/fake_blog_id_long_name/.test(t) && /✋ 로그인/.test(t) && /아이디 기록 없음/.test(t) && /아직 계정 없음: 틱톡/.test(t), t);
    await ev(`document.querySelectorAll("#n-acct summary").forEach(x => x.click()); true`); await sleep(200);
    t = await T("#n-acct"); ok(/꾸민 로그인/.test(t) && /다른 아이디로 로그인돼 있어요/.test(t) && /아직 기록되지 않았어요/.test(t), t);
    ok(!await ev(`window.__xss || document.querySelectorAll("#n-acct img").length`), "이스케이프");
    await fit(w); await shot("관제-아이디-" + w);
    await ev(`safeRender(); true`); ok(await ev(`document.querySelectorAll("#n-acct details[open]").length === 3`), "다시 그리니 접힘");
    await ev(`window.__cp = ""; Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: x => { window.__cp = x; return Promise.resolve(); } } }); document.querySelector("#n-acct [data-copy]").click(); true`); await sleep(100);
    ok(await ev(`window.__cp`) === "fake_blog_id_long_name", "복사"); noErrors();
  });
  await test(`${w} 1-2 정할 것이 있는 채널은 결정 카드가 첫 화면에 · 전체 목록은 바로 아래`, async () => {
    await open("/cw/index.html#now/t2", w); await waitFor(`document.querySelector(".ostrip")`);
    const y = await ev(`(() => { const f = x => x.getBoundingClientRect().top + scrollY, h = [...document.querySelectorAll(".mainc > .bh")].find(x => /내가 확인할 것/.test(x.innerText)); return { d: f(h), c: f(h.nextElementSibling), o: f(document.getElementById("n-open")), h: innerHeight }; })()`);
    ok(y.c < y.h * .75 && y.d < y.o, "자리 " + JSON.stringify(y)); ok(/내 차례 2/.test(await T(".ostrip")), await T(".ostrip")); await fit(w); await shot("관제-결정-" + w);
    await ev(`document.querySelector(".ostrip").click(); true`); await sleep(900); ok(await ev(`(r => r.top >= 0 && r.top < innerHeight / 2)(document.getElementById("n-open").getBoundingClientRect())`), "목록으로 안 감"); noErrors();
  });
  await test(`${w} 3 편 화면 · 전체 채널에도 아이디`, async () => {
    await open("/cw/index.html#w/t1/w1", w); await waitFor(`document.querySelector(".todo2")`);
    let t = await T("#view"); ok(/「fake_blog_id_long_name」 아이디로 로그인해 주세요/.test(t), "내가 할 것에 아이디 없음"); ok(/로그인은 돼 있어요\(12\/29 확인\)/.test(t), "이미 로그인된 채널"); ok(await ev(`!!document.querySelector(".chb .acct")`), "채널 칸에 아이디 없음"); noErrors(); await shot("관제-편-" + w);
    await open("/cw/index.html#ch", w, false); await waitFor(`document.querySelector("#all-ch-0 .acct")`);
    ok(await ev(`document.documentElement.scrollWidth <= document.documentElement.clientWidth`), "가로 넘침"); noErrors();
  });
}
server.close(); chrome.close && chrome.close();
const bad = results.filter(r => r[1] !== "통과"); console.log(`\n${results.length - bad.length}/${results.length} 통과`); process.exit(bad.length ? 1 : 0);
