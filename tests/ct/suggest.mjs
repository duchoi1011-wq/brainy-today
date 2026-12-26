#!/usr/bin/env node
/* 💬 제안 모드 채널(weekly.suggest — 2026-12-24 동욱 「키우고 고르는 생활만 월요일 대본 대신 제안 + 질문」) — 콘텐츠 기획 + 콘텐츠 관제를 조립본 그대로 머리 없는 Chrome 으로.
   서버는 가짜(tests/px/fake-supabase.js) · 바깥 연결 막음 · 자료는 꾸민 글만.   돌리기: python3 build.py && node tests/ct/suggest.mjs
   기획 1 답 대기 — 제안 3개 · 레퍼런스 링크(새 창 · http 만) · 질문 목록 · 「답 대기」, 실패 경고(못 만들었어요 · 편만 · ⚠) 없음 · 글 이스케이프
        2 답 받음 — 「답 받음」 · 받은 답 · 초안 n편
        3 다른 채널의 진짜 건너뜀(suggest 없음)은 그대로 「못 만들었어요 — 이유」
   관제 4 #now/<제안 채널> — 제안 카드 · 링크 · 질문 · ⚠ 없음 / #now/<다른 채널> — ⚠ 월요일 초안 못 만듦 그대로
        5 #b/<제안 채널> 대본이 하나도 없어도 제안 카드 · 답 받음이면 「답 받음」 · 초안 n편 */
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
const WK = iso(-2 * 864e5).slice(0, 10), AT = iso(-2 * 864e5);
const XSS = "<img src=x onerror=window.__x=1>";
const PICKS = [
  { title: "꾸민 제안 하나 " + XSS, concept: "관찰 다큐", ref: "https://www.youtube.com/watch?v=aaaaaaaaaaa", refName: "꾸민 레퍼런스 가", why: "꾸민 빌려 올 것 가", needs: "꾸민 여건 가" },
  { title: "꾸민 제안 둘", concept: "관찰 다큐", ref: "https://youtu.be/bbbbbbbbbbb", refName: "꾸민 레퍼런스 나", why: "꾸민 빌려 올 것 나", needs: "꾸민 여건 나" },
  { title: "꾸민 제안 셋", concept: "관찰 다큐", ref: "javascript:window.__x=2", refName: "꾸민 레퍼런스 다", why: "꾸민 빌려 올 것 다", needs: "꾸민 여건 다" }];
const QS = ["꾸민 질문 하나는 무엇인가요?", "꾸민 질문 둘은 언제인가요?"];
const SKIPTXT = "대본 대신 이번 주 영상 제안 3개를 보냈어요(답 대기) — ① 꾸민 제안 하나 · 물어본 것: " + QS.join(" / ");
const wkWait = () => ({ week: WK, at: AT, mode: "suggest", n: 0, concepts: [], suggest: { status: "답 대기", at: AT, picks: PICKS, questions: QS }, skipped: SKIPTXT });
const wkAns = () => ({ week: WK, at: AT, mode: "suggest", n: 1, concepts: ["관찰 다큐"], suggest: { status: "답 받음", at: AT, picks: PICKS, questions: QS, answer: { text: "꾸민 답 글", at: iso(-864e5) } } });
const wkSkip = () => ({ week: WK, at: AT, n: 0, skipped: "꾸민 진짜 이유" });
const ITEM = { id: "W1", rec: "W-1", title: "꾸민 답 뒤 대본", status: "컨펌 대기", summary: "꾸민 요약", script: "꾸민 대본 줄" };
const ctSeed = ans => ({ "ct.data/t1": brand("t1", "시험 제안", 1), "ct.data/t1.kw": KW, "ct.set/t1": { updatedAt: AT },
  "ct.data/t1.script": { updatedAt: AT, weekly: ans ? wkAns() : wkWait(), items: ans ? [ITEM] : [] },
  "ct.data/t2": brand("t2", "시험 보통", 2), "ct.data/t2.kw": KW, "ct.set/t2": { updatedAt: AT },
  "ct.data/t2.script": { updatedAt: AT, weekly: wkSkip(), items: [{ id: "x1", rec: "x1", title: "꾸민 보통 대본", status: "컨펌 대기", summary: "꾸민", script: "꾸민" }] } });
const cwB = (id, name, weekly, scripts) => ({ id, name, team: { id, name, state: "쉼" }, works: [], channels: [], plan: { at: iso(-60000), scripts, weekly } });
const cwSeed = ans => ({ "cw.data/main": { at: iso(-5000), home: "t1", checks: [], gates: [{ n: 1, name: "기획" }], brands: [
    cwB("t1", "시험 제안", ans ? wkAns() : wkWait(), ans ? [{ id: "W-1", key: "W-1", title: "꾸민 답 뒤 대본", status: "컨펌 대기", state: "컨펌 대기", conf: "", at: iso(-3600000) }] : []),
    cwB("t2", "시험 보통", wkSkip(), [{ id: "x1", key: "x1", title: "꾸민 보통 대본", status: "컨펌 대기", state: "컨펌 대기", conf: "", at: iso(-3600000) }])] },
  "cw.data/alive": { at: iso(-5000) }, "ct.data/t1": brand("t1", "시험 제안", 1), "ct.data/t2": brand("t2", "시험 보통", 2), "ct.set/t1": { updatedAt: AT }, "ct.set/t2": { updatedAt: AT } });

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
const sugInfo = root => `(() => { const c = ${root}; if (!c) return null; const a = [...c.querySelectorAll("a")];
  return { txt: c.textContent.replace(/\\s+/g, " "), links: a.map(x => [x.getAttribute("href"), x.target, x.rel]), q: c.querySelectorAll("ol li").length,
    x: window.__x || 0, img: !!c.querySelector("img"), sw: document.documentElement.scrollWidth, W: document.documentElement.clientWidth }; })()`;
async function shot(name) {   /* SHOT=폴더 — 눈으로 보기 */
  if (!process.env.SHOT) return;
  await ev(`document.querySelector(".wk-sg").scrollIntoView(); true`); await sleep(200);
  (await import("node:fs")).writeFileSync(join(process.env.SHOT, name + ".png"), Buffer.from((await P.send("Page.captureScreenshot", {})).data, "base64"));
}
function checkSug(r, ans) {
  ok(r, "제안 카드 없음");
  ok(/꾸민 제안 하나/.test(r.txt) && /꾸민 제안 둘/.test(r.txt) && /꾸민 제안 셋/.test(r.txt), "제안 3개: " + r.txt.slice(0, 200));
  ok(/꾸민 여건 가/.test(r.txt) && /꾸민 빌려 올 것 나/.test(r.txt) && /관찰 다큐/.test(r.txt), "여건 · 빌려 올 것 · 콘셉트");
  ok(r.links.length === 2 && r.links.every(l => /^https:\/\//.test(l[0]) && l[1] === "_blank" && /noopener/.test(l[2])), "링크: " + JSON.stringify(r.links));
  ok(/꾸민 레퍼런스 다/.test(r.txt), "http 아닌 링크는 이름만");
  ok(r.q === 2 && /꾸민 질문 하나는 무엇인가요\?/.test(r.txt), "질문 " + r.q);
  ok(!r.x && !r.img && /<img src=x/.test(r.txt), "이스케이프 안 됨");
  ok(!/못 만들었어요|편만 있어요|못 만듦|⚠/.test(r.txt), "실패 경고가 보임: " + r.txt.slice(0, 300));
  ok(ans ? /답 받음/.test(r.txt) && /꾸민 답 글/.test(r.txt) && /초안 1편/.test(r.txt) : /답 대기/.test(r.txt) && !/받은 답/.test(r.txt), "상태: " + r.txt.slice(0, 300));
  ok(r.sw <= r.W, `가로 넘침 ${r.sw}>${r.W}`);
}

for (const w of [390, 1280]) {
  await test(`${w} 기획 1 답 대기 — 제안 · 링크 · 질문, 실패 경고 없음`, async () => {
    await open("/content-plan/index.html?b=t1#script", { w, seed: ctSeed(false) });
    await waitFor(ctReady + ` && document.querySelector("#view .wk-sg")`, 10000, "제안 카드");
    checkSug(await ev(sugInfo(`document.querySelector("#view .wk-sg")`)), false);
    await shot("ct-wait-" + w);
    noErrors();
  });
}
await test("기획 2 답 받음 — 받은 답 · 초안 n편", async () => {
  await open("/content-plan/index.html?b=t1#script", { w: 390, seed: ctSeed(true) });
  await waitFor(ctReady + ` && document.querySelector("#view .wk-sg") && /꾸민 답 뒤 대본/.test(document.getElementById("view").textContent)`, 10000, "제안 카드 + 대본");
  checkSug(await ev(sugInfo(`document.querySelector("#view .wk-sg")`)), true);
  noErrors();
});
await test("기획 3 다른 채널 진짜 건너뜀은 그대로 경고", async () => {
  await open("/content-plan/index.html?b=t2#script", { w: 1280, seed: ctSeed(false) });
  await waitFor(ctReady + ` && /꾸민 보통 대본/.test(document.getElementById("view").textContent)`, 10000, "보통 채널 대본");
  const t = await ev(`document.getElementById("view").textContent.replace(/\\s+/g, " ")`);
  ok(/못 만들었어요 — 꾸민 진짜 이유/.test(t), "진짜 실패가 안 보임: " + t.slice(0, 300));
  ok(!(await ev(`!!document.querySelector("#view .wk-sg")`)), "보통 채널에 제안 카드");
  noErrors();
});
await test("관제 6 기획 앱에서 보관 · 지운 대본은 컨펌 안 됨 · 보통 대본은 컨펌되고 그 사이 바뀐 값도 남음", async () => {
  for (const [f, v] of [["scArch", { x1: "2026-12-26T00:00:00Z" }], ["gone", { "script:x1": "2026-12-26T00:00:00Z" }], ["", 0]]) {
    const seed = cwSeed(false); seed["ct.set/t2"] = Object.assign({ updatedAt: AT, topic: "그대로" }, f ? { [f]: v } : {});
    await open("/brainy-today/cw/index.html#b/t2", { w: 390, seed }); await waitFor(`typeof D !== "undefined" && D && brandOf("t2") && reqDb`, 10000, "대본 줄"); await sleep(300); ok((await ev(`scrSplit(brandOf("t2")).wait.length`)) === (f ? 0 : 1), "처음 목록 " + f);
    const db = () => ev(`JSON.parse(JSON.stringify(window.__fakeDocs()["ct.set/t2"].data))`);
    if (!f) await ev(`(() => { const p = BRAINY.put; BRAINY.put = function () { BRAINY.put = p; const d = JSON.parse(JSON.stringify(window.__fakeDocs()["ct.set/t2"].data)); d.pin = { "새말": 1 }; window.__fakeRemoteSet("ct.set/t2", d); return p.apply(BRAINY, arguments); }; return true; })()`);
    await ev(`Promise.resolve(scriptConfirm("t2", true, "x1")).then(() => true)`); await sleep(200); const d = await db();
    if (f) { ok(!(d.confirm || {}).x1 && d[f], f + " 인데 컨펌됨 " + JSON.stringify(d)); ok(/대본이라 컨펌하지 않았어요/.test(await ev(`document.body.textContent`)), "안내 없음"); ok(!(await ev(`scrSplit(brandOf("t2")).wait.length`)), "목록에 남음"); }
    else ok(d.confirm.x1 && d.topic === "그대로" && d.pin["새말"], "보통 컨펌 " + JSON.stringify(d));
  }
  noErrors();
});
await test("관제 7 옛 맥 목록이 다시 와도 숨김 · 기획에서 꺼내면 다시 보임 · 자세히 표 · 성공 뒤 반대 저장 실패는 앞 값으로", async () => {
  const list = `scrSplit(brandOf("t2")).wait.length`, main = () => ev(`(() => { const d = JSON.parse(JSON.stringify(window.__fakeDocs()["cw.data/main"].data)); d.brands[1].plan.at = new Date().toISOString(); window.__fakeRemoteSet("cw.data/main", d); return true; })()`);
  const put = js => ev(`(() => { const d = JSON.parse(JSON.stringify(window.__fakeDocs()["ct.set/t2"].data)); ${js}; window.__fakeRemoteSet("ct.set/t2", d); return true; })()`);
  await open("/brainy-today/cw/index.html#b/t2", { w: 390, seed: cwSeed(false) }); await waitFor(`typeof D !== "undefined" && D && reqDb && ${list} === 1`, 10000, "대본 줄"); await sleep(300);
  for (const js of [`d.scArch = { x1: "a" }`, `d.scArch = {}; d.gone = { "script:x1": "a" }`]) {
    await put(js); await ev(`scriptConfirm("t2", true, "x1").then(() => true)`); await sleep(200); ok((await ev(list)) === 0, "숨김");
    ok(!(await ev(`/꾸민 보통 대본/.test(document.getElementById("view").textContent)`)), "표에 남음");
    await main(); await sleep(400); ok((await ev(list)) === 0, "옛 맥 목록이 오면 다시 나타남");
    await put(`d.scArch = {}; d.gone = {}`); await ev(`document.dispatchEvent(new Event("visibilitychange")); true`); await waitFor(`${list} === 1`, 4000, "꺼낸 뒤 안 보임");
  }
  await ev(`scriptConfirm("t2", true, "x1").then(() => true)`); await ev(`localStorage.setItem("__fail", JSON.stringify({ update: "ct.set/" }))`);
  await ev(`scriptConfirm("t2", false, "x1").then(() => true)`); ok(await ev(`!!sConf(brandOf("t2"), { key: "x1", conf: "" })`), "취소 실패인데 대기로 보임"); await ev(`localStorage.setItem("__fail", "{}")`);
  await ev(`scriptConfirm("t2", false, "x1").then(() => true)`); await ev(`localStorage.setItem("__fail", JSON.stringify({ update: "ct.set/" }))`); await ev(`scriptConfirm("t2", true, "x1").then(() => true)`); await ev(`localStorage.setItem("__fail", "{}")`);
  ok(!(await ev(`sConf(brandOf("t2"), { key: "x1", conf: "" })`)), "컨펌 실패인데 컨펌으로 보임");
  noErrors();
});
await test("관제 8 설정 읽기 실패 뒤 다시 읽음 · 늦게 온 옛 응답은 버림 · 한 편씩 맞바꿔도 화면이 맞음 · 맥 자료가 바뀌면 다시 읽음 · 실패 뒤 기획에서 바꾼 컨펌", async () => {
  const seed = cwSeed(false), two = seed["cw.data/main"].brands[1].plan.scripts; two.push(Object.assign({}, two[0], { id: "x2", key: "x2", title: "꾸민 둘째 대본" })); seed["ct.set/t2"] = { updatedAt: AT, scArch: { x1: "a" } };
  const put = js => ev(`(() => { const d = JSON.parse(JSON.stringify(window.__fakeDocs()["ct.set/t2"].data)); ${js}; window.__fakeRemoteSet("ct.set/t2", d); return true; })()`);
  const main = (js = "") => ev(`(() => { const d = JSON.parse(JSON.stringify(window.__fakeDocs()["cw.data/main"].data)), b = d.brands[1]; b.plan.at = new Date().toISOString(); ${js}; window.__fakeRemoteSet("cw.data/main", d); return true; })()`);
  const view = `(() => { const t = document.getElementById("view").textContent; return [/꾸민 보통 대본/.test(t) ? "x1" : "", /꾸민 둘째 대본/.test(t) ? "x2" : ""].filter(Boolean).join(); })()`, back = () => ev(`document.dispatchEvent(new Event("visibilitychange")); true`);
  const go = async () => { await open("/brainy-today/cw/index.html#b/t2", { w: 390, seed }); await waitFor(`typeof D !== "undefined" && D && reqDb && ${view} === "x2"`, 10000, "처음 x2 만"); await sleep(200); };
  await go(); await put(`d.scArch = {}`); await main(); await waitFor(`${view} === "x1,x2"`, 2500, "맥 자료가 바뀌면 다시 읽기");
  await go(); await put(`d.scArch = {}`); await ev(`(() => { const f = BRAINY.fetch; BRAINY.fetch = function (p) { if (p !== "ct.set/t2") return f.apply(BRAINY, arguments); BRAINY.fetch = f; return Promise.reject(new Error("끊김")); }; return true; })()`);
  await main(); await sleep(300); ok((await ev(view)) === "x2", "실패한 동안 알던 값"); await waitFor(`${view} === "x1,x2"`, 6000, "실패 뒤 다시 읽기");
  await go(); await ev(`(() => { const f = BRAINY.fetch, old = JSON.parse(JSON.stringify(window.__fakeDocs()["ct.set/t2"].data)); BRAINY.fetch = function (p) { if (p !== "ct.set/t2") return f.apply(BRAINY, arguments); BRAINY.fetch = f; return new Promise(r => setTimeout(() => r(old), 700)); }; return true; })()`);
  await back(); await put(`d.scArch = {}`); await back(); await waitFor(`${view} === "x1,x2"`, 2500, "새 응답"); await sleep(900); ok((await ev(view)) === "x1,x2", "늦은 옛 응답이 덮음");
  await go(); await put(`d.scArch = { x2: "b" }`); await back(); await waitFor(`${view} === "x1"`, 3000, "맞바꾼 편");
  await ev(`scriptConfirm("t2", true, "x1").then(() => true)`); await ev(`localStorage.setItem("__fail", JSON.stringify({ update: "ct.set/" }))`); await ev(`scriptConfirm("t2", false, "x1").then(() => true)`); await ev(`localStorage.setItem("__fail", "{}")`);
  await put(`d.confirm = {}`); await main(); await waitFor(`!sConf(brandOf("t2"), brandOf("t2").plan.scripts[0]) && !/컨펌한 대본/.test(document.getElementById("view").textContent)`, 3000, "기획에서 취소한 것");
  /* 컨펌 읽기가 실패해도 앞선 읽기 · 다시 읽기가 이어짐 */
  const readFail = n => ev(`(() => { const r = window.__rd = window.__rd || BRAINY.read; let n = ${n}; BRAINY.read = function () { if (n-- > 0) return Promise.reject(new Error("끊김")); return r.apply(BRAINY, arguments); }; return true; })()`);
  await go(); await put(`d.scArch = {}`); await ev(`(() => { const f = BRAINY.fetch; BRAINY.fetch = function (p) { if (p !== "ct.set/t2") return f.apply(BRAINY, arguments); BRAINY.fetch = f; return new Promise(r => setTimeout(() => f.call(BRAINY, p).then(r), 500)); }; return true; })()`);
  await main(); await readFail(1); await ev(`scriptConfirm("t2", true, "x2").then(() => true)`); await waitFor(`${view} === "x1,x2"`, 3000, "조회 중 컨펌 읽기 실패");
  await go(); await put(`d.scArch = {}`); await ev(`(() => { const f = BRAINY.fetch; let n = 2; BRAINY.fetch = function (p) { if (p !== "ct.set/t2" || n-- <= 0) return f.apply(BRAINY, arguments); return Promise.reject(new Error("끊김")); }; return true; })()`);
  await main(); await ev(`delete window.__rd; true`); await readFail(1); await ev(`scriptConfirm("t2", true, "x2").then(() => true)`); await waitFor(`${view} === "x1,x2"`, 6000, "둘 다 실패한 뒤 다시 읽기");
  /* 취소 저장을 기다리는 사이 기획에서도 취소 → 관제 저장 실패 → 서버 값(취소)으로 */
  await go(); await ev(`scriptConfirm("t2", true, "x2").then(() => true)`); await ev(`(() => { const p = BRAINY.put; BRAINY.put = function () { BRAINY.put = p; return new Promise((_, no) => setTimeout(() => no({ code: "unavailable" }), 600)); }; window.__c = scriptConfirm("t2", false, "x2"); return true; })()`);
  await sleep(150); await put(`d.confirm = {}`); await main(); await ev(`window.__c.then(() => true)`); await waitFor(`!sConf(brandOf("t2"), { key: "x2", conf: "" })`, 3000, "실패 뒤 서버 값으로");
  noErrors();
});
for (const w of [1280, 390]) {
  await test(`${w} 관제 4 #now 제안 채널은 제안 카드 · 다른 채널은 ⚠ 그대로`, async () => {
    await open("/brainy-today/cw/index.html#now/t1", { w, seed: cwSeed(false) });
    await waitFor(`document.querySelector("#view .wk-sg") || document.querySelector(".wk-sg")`, 10000, "관제 제안 카드");
    checkSug(await ev(sugInfo(`document.querySelector(".wk-sg")`)), false);
    await shot("cw-wait-" + w);
    ok(!/월요일 초안 못 만듦/.test(await ev(`document.body.textContent`)), "제안 채널에 ⚠ 월요일 초안");
    noErrors();
    await open("/brainy-today/cw/index.html#now/t2", { w, seed: cwSeed(false) });
    await waitFor(`/꾸민 보통 대본/.test(document.body.textContent)`, 10000, "보통 채널");
    const t = await ev(`document.body.textContent.replace(/\\s+/g, " ")`);
    ok(/⚠ \d\d\/\d\d 주 월요일 초안 못 만듦 — 꾸민 진짜 이유/.test(t), "진짜 실패 경고가 안 보임");
    ok(!(await ev(`!!document.querySelector(".wk-sg")`)), "보통 채널에 제안 카드");
    noErrors();
  });
}
await test("관제 5 #b 대본 없어도 제안 카드 · 답 받음", async () => {
  await open("/brainy-today/cw/index.html#b/t1", { w: 1280, seed: cwSeed(false) });
  await waitFor(`document.querySelector(".wk-sg")`, 10000, "편 목록 탭 제안 카드");
  checkSug(await ev(sugInfo(`document.querySelector(".wk-sg")`)), false);
  await open("/brainy-today/cw/index.html#b/t1", { w: 390, seed: cwSeed(true) });
  await waitFor(`document.querySelector(".wk-sg") && /꾸민 답 뒤 대본/.test(document.body.textContent)`, 10000, "답 받음 + 대본");
  checkSug(await ev(sugInfo(`document.querySelector(".wk-sg")`)), true);
  ok(/제안에 답을 받은 뒤 Claude가 쓴 초안/.test(await ev(`document.body.textContent`)), "초안 안내 글");
  noErrors();
});

console.log(`\n${results.filter(r => r[1] === "통과").length}/${results.length} 통과`);
server.close(); chrome.close && chrome.close();
process.exit(results.every(r => r[1] === "통과") ? 0 : 1);
