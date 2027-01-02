#!/usr/bin/env node
/* 막힌 것 카드(보고 블록 fix) 화면 시험 (2026-12-29) — 조립한 ad/ 를 머리 없는 Chrome 으로, 가짜 서버 · 꾸민 대화만. 돌리기: python3 build.py && node tests/wt/fix.mjs */
import http from "node:http";
import { writeFileSync, readFileSync, existsSync, statSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";
import { SEED as HOME_SEED } from "../home/fixtures.mjs";
import { SEED as PX_SEED } from "../px/fixtures.mjs";
const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json" };
const iso = ms => new Date(Date.now() + ms).toISOString();
const FIX = { stuck: "인스타에서 온 방문이 통계에 따로 안 보여요", cause: "링크가 스토어 홈으로 가서, 상품을 누르는 순간 「스토어 내부」 방문으로 적혀요", sure: true, did: "방문 리포트와 네이버 안내를 직접 열어 대조했어요", solved: false, you: "폰에서 아래 상품 링크를 한 번 열기", then: "다음 날 오전 9시 30분 뒤 통계에서 확인해요" };
const mk = fix => ({ at: iso(-60e3), title: "", past: [], turns: [{ role: "user", content: "왜 안 되는거야?", at: iso(-60e3) }, { role: "assistant", content: "상품으로 바로 가는 링크로 바꿨어요.\n```report\n" + JSON.stringify({ say: "", done: [], review: [], next: "", decide: [], fix }) + "\n```", at: iso(-50e3) }] });
const AP = v => { v = JSON.parse(JSON.stringify(v)); v.turns[1].content = "```approve\n제목: 꾸민 승인\n가 · 나 · 다 · 라\n```\n" + v.turns[1].content; return v; };
const rp = (r, pre = "") => ({ at: iso(-60e3), title: "", past: [], turns: [{ role: "user", content: "진행해 줘", at: iso(-60e3) }, { role: "assistant", content: pre + "꾸민 답이에요.\n```report\n" + JSON.stringify(Object.assign({ say: "꾸민 상황", done: [{ part: "꾸민 단계", what: "꾸민 한 일", files: ["1 꾸민.md"] }], review: [], next: "", decide: [] }, r)) + "\n```", at: iso(-50e3) }] });
const WAYS = { ways: [{ go: "꾸민 길 하나 — 오늘 기록으로 먼저 대조하기", gain: "내일까지 안 기다려도 돼요" }, { go: "꾸민 길 둘", gain: "다른 근거" }] }, APB = "```approve\n제목: 꾸민 승인\n가 · 나 · 다 · 라\n```\n";
const HELP = "", ROOM = "어디에도 없는 일", HOME = Object.assign({}, HOME_SEED, { "pw.data/main": { updatedAt: iso(0), projects: [], today: { date: "", plan: [] }, tasks: [{ key: "k3", name: ROOM, project: "", status: "할일", crit: [], log: [] }, { key: "k4", name: "승인도 있는 일", project: "", status: "할일", crit: [], log: [] }] }, "pw.data/media": { works: {} }, "pw.talk/k3": mk(FIX), "pw.talk/k4": AP(mk(FIX)) });
const SEED = f => Object.assign({}, PX_SEED, { "ad.talk/1-1": mk(f), "ad.talk/1-2": AP(mk(f)), "cr.talk/cA-b0": mk(f) });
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
const SAY = FIX.you + " — 했어, 이어서 풀어 줘";
async function t2(name, url, wait, expr, chk) { try { await size(1280); await fresh(); logs = []; await P.send("Page.navigate", { url: BASE + url }); await waitFor(wait, 12000, name); await sleep(400); const r = JSON.parse(await ev(`JSON.stringify(${expr})`)); chk(r); ok(!logs.length, logs.join()); console.log("✓ " + name); } catch (e) { bad++; console.log("✗ " + name + " " + String(e.message).slice(0, 500)); } }
const btn = `!!document.querySelector("#wt .wt-fix button")`;
/* 바로 갈 길 — 주소의 대화를 바꿔 끼운다 */
async function t3(name, w, doc, chk) {
  const id = (await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `if (window.__SEED && window.__SEED["ad.talk/1-1"]) window.__SEED["ad.talk/1-1"] = ${JSON.stringify(doc)};` })).identifier;
  try { await size(w); await fresh(); logs = []; await P.send("Page.navigate", { url: BASE + "/ad/index.html#book/1-1" }); await waitFor(`/꾸민 답이에요/.test((document.querySelector("#wt") || {}).innerText || "")`, 12000, name); await sleep(400);
    if (process.env.SHOTS) { await ev(`document.querySelector("#wt .tm.ai").scrollIntoView({ block: "center" }), 1`); await sleep(200); const s = await P.send("Page.captureScreenshot", { format: "png" }); writeFileSync(join(process.env.SHOTS, "ways-" + name.replace(/\W+/g, "") + w + "-" + (n3++) + ".png"), Buffer.from(s.data, "base64")); }
    chk(JSON.parse(await ev(`(() => { const a = [...document.querySelectorAll("#wt .tm.ai")].pop(), q = s => [...a.querySelectorAll(s)]; return JSON.stringify({ tx: a.innerText, ways: q("button.wy").map(b => [b.dataset.wtFill, b.dataset.wtSend, b.getBoundingClientRect().height]), plain: q("div.wy").length, find: q("button.wt-pick").filter(b => /뚫을 길 찾기/.test(b.textContent)).length, log: q("details.wt-log, details.ae-proof").map(d => [d.open, d.querySelector("summary").textContent]), over: document.documentElement.scrollWidth - innerWidth, inn: Math.max(0, ...q(".wy").map(e => e.scrollWidth - e.clientWidth)) }); })()`)));
    ok(!logs.length, logs.join()); console.log("✓ " + name + " " + w); } catch (e) { bad++; console.log("✗ " + name + " " + w + " " + String(e.message).slice(0, 500)); }
  await P.send("Page.removeScriptToEvaluateOnNewDocument", { identifier: id });
}
let n3 = 0;
for (const w of [320, 390, 1280]) await t3("바로 갈 길 단추 · 한 일은 접힘", w, rp(WAYS), r => { ok(r.ways.length === 2 && r.ways[0][0] === "이 길로 바로 진행해 줘 — " + WAYS.ways[0].go && r.ways[0][1] === "1" && r.ways.every(b => b[2] >= 44), JSON.stringify(r.ways)); ok(r.log.length === 1 && !r.log[0][0] && /기록 · 한 일 1|짧은 설명/.test(r.log[0][1]) /* 광고 실습은 「짧은 설명」 접힘 */, JSON.stringify(r.log)); ok(!/꾸민 한 일|답변 필요 없음/.test(r.tx), r.tx); ok(r.over <= 0 && r.inn <= 0, "넘침"); });
await t3("막힌 것과 같이면 그 사이 길 · 추천 표시 없음", 390, rp(Object.assign({ fix: FIX }, WAYS)), r => ok(r.ways.length === 2 && /그 사이 바로 갈 길/.test(r.tx) && !/추천/.test(r.tx), r.tx));
await t3("쓰던 글이 있으면 지우지 않고 뒤에 붙임", 1280, rp(WAYS), r => ok(true, ""));
try { await ev(`(() => { const i = document.querySelector("#wt #wt-in"); i.value = "쓰던 글"; i.dispatchEvent(new Event("input")); document.querySelector("#wt button.wy").click(); return 1; })()`); await sleep(300);
  const v = await ev(`document.querySelector("#wt #wt-in").value`), n = await ev(`document.querySelectorAll("#wt .tm").length`); ok(/^쓰던 글\n\n이 길로 바로 진행해 줘/.test(v) && n === 2, v + "/" + n); console.log("✓ 쓰던 글 보존"); } catch (e) { bad++; console.log("✗ 쓰던 글 보존 " + e.message); }
await t3("옛 답 — 다음만 있으면 길 찾기 단추", 390, rp({ next: "내일 확인" }), r => ok(r.find === 1 && !r.ways.length && /내일 확인/.test(r.tx), JSON.stringify(r)));
await t3("승인 카드가 있으면 길 단추 없음", 1280, rp(Object.assign({ next: "내일" }, WAYS), APB), r => ok(!r.ways.length && !r.plain && !r.find, JSON.stringify(r)));
await t3("정할 것이 있으면 길 없음", 1280, rp(Object.assign({ decide: [{ kind: "work", q: "꾸민 질문?", pick: ["가"] }] }, WAYS)), r => ok(!r.ways.length && !r.plain && /꾸민 질문/.test(r.tx), JSON.stringify(r)));
await t2("광고 — 승인 카드와 같이면 했어 단추 없음", "/ad/index.html#book/1-2", `document.querySelector("#wt .wt-fix") && document.querySelector("#wt .ad-ok")`, btn, r => ok(!r, "단추 있음"));
await t2("광고 첫 화면 — 할 것으로 뜸", "/ad/index.html#run", `/막힌 것을 풀려면/.test(document.body.innerText)`, `document.body.innerText`, r => ok(/할 것 보기/.test(r), r));
await t2("강의 — 카드", "/course/index.html#book/0", `document.querySelector("#wt .wt-fix")`, btn, r => ok(r, "단추 없음"));
await t2("강의 첫 화면 — 내 차례에 뜸", "/course/index.html#now", `document.querySelector(".mi .mk")`, `[...document.querySelectorAll(".mi")].map(e => e.innerText).join("|")`, r => ok(/할 것/.test(r) && r.includes(FIX.you), r));
await t2("작업실 첫 화면 — 할 것 · 승인 있으면 단추 없음", "/pw/index.html?solo=1", `document.querySelector("[data-pwpick]")`, `[[...document.querySelectorAll("[data-pwpick]")].map(e => e.dataset.pwpick), document.body.innerText]`, r => ok(r[0].length === 1 && r[0][0] === "k3|" + SAY && /할 것 — /.test(r[1]), JSON.stringify(r[0])));
server.close(); try { chrome.kill ? chrome.kill() : chrome.close && await chrome.close(); } catch (e) {}
console.log(bad ? "실패 " + bad : "모두 통과 17/17"); process.exit(bad ? 1 : 0);
