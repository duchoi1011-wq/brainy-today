#!/usr/bin/env node
/* Brainy 홈 업무 카드 안 「💬 이 일 대화」 회귀 시험 (2026-12-27 동욱 「여기서 대화창이 광고 실습 앱처럼 대화창을 펼치기 접기 해서 여기 자체에서 대화를 해서 진행하게 …
   이런 태스크를 직접 진행하는 거는 브레인이홈 프로젝에서 직접 진행할 수 있게 만들어」).
   조립한 home/ · pw/ 를 머리 없는 Chrome 으로 연다. 서버(Supabase)는 가짜(tests/px/fake-supabase.js) · 바깥 연결 막음 · 꾸민 자료만 · 맥 AI 대신 가짜 답(돈 드는 호출 없음).
   돌리기: python3 build.py && node tests/home/ops-talk.mjs   (한 가지만: node tests/home/ops-talk.mjs 3)
   1 펼친 업무 카드에 접힌 「💬 이 일 대화」(방 있는 일만 · 방 없는 일은 예전 묻기) · 펼치면 그 방 대화(pw.talk/<key>)가 카드 안에 · 홈 대화창 앞말 · 열기만으론 안 보냄 · 접기 · 새로고침해도 펼침 기억
   2 카드에서 보내기 — 작업실 규칙 + 업무 판 값 + 홈 앞말이 같이 · 방 문서(pw.talk/k3)에 이어 저장(앞말 그대로) · 프로젝트 탭 방에서도 같은 대화
   3 광고 실습 과와 이어진 일 — 「광고 실습 C1 과와 같은 대화」 · ad.talk/C1(광고 실습 앞말) · 광고 실습 규칙으로 보냄 · pw.talk 에 따로 안 생김
   4 대화를 아직 못 읽었으면 보내지 않음(느림 · 실패) — 쓴 말은 칸에 그대로 · 읽은 뒤엔 보냄 · 다른 기기에서 쓴 말이 실시간으로 옴
   5 쓰던 글 — 홈이 다시 그려져도 · 다른 탭 다녀와도 · 접었다 펴도 그대로 · 칸은 한 번에 하나
   6 폰 390 · 320 · PC 1280 — 가로 넘침 없음 · 보내기 단추 화면 안 · 누를 곳 44px · 펼침 단추 48px */
import http from "node:http";
import { writeFileSync, readFileSync, existsSync, statSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";
import { SEED as BASE_SEED } from "./fixtures.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const ONLY = process.argv[2] || "";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };

/* ---------- 꾸민 자료 — 홈 fixtures 위에 작업실 문서(pw.data/main)만 바꿔 얹는다 ---------- */
const PJ = "가 프로젝트 큰 방향", N = "어디에도 없는 일", AD = "광고 세트 만들기";
const FIN = "기준을 다 채운 일", NF2 = "주소 없이 조합만 다른 일";
const NFC = "글자 조합이 다른 일", NFD = NFC.normalize("NFD");   /* 맥 파일명은 글자를 풀어 쓴다 */
const iso = (ms = 0) => new Date(Date.now() + ms).toISOString();
const SEED = Object.assign({}, BASE_SEED, {
  "pw.data/main": { updatedAt: iso(), projects: [{ name: PJ, tier: "핵심", about: "꾸민 소개" }], today: { date: "", plan: [] }, tasks: [
    { key: "k1", name: AD, project: PJ, status: "할일", ad: "C1", crit: [], log: [] },
    { key: "k3", name: N, project: "", status: "할일", crit: [{ box: 1, t: "꾸민 기준 하나", done: false }], log: ["꾸민 로그"], why: "꾸민 이유", next: "꾸민 다음" },
    { key: "k4", name: "하위 일 하나", project: PJ, status: "진행", crit: [{ box: 1, t: "꾸민 기준", done: false }], log: [], why: "꾸민 이유 둘" },
    { key: "k5", name: NFD, project: "", status: "할일", crit: [{ box: 1, t: "꾸민 기준", done: false }], log: [], why: "꾸민 이유 셋" },
    { key: "k6", name: FIN, project: PJ, status: "진행", crit: [{ box: 1, t: "꾸민 기준", done: true }], log: [], why: "꾸민 이유 넷" },
    { key: "k7", name: NF2.normalize("NFD"), project: "", status: "할일", crit: [{ box: 1, t: "꾸민 기준", done: false }], log: [], why: "꾸민 이유 다섯" }
  ] },
  "pw.data/media": { works: {} },
  /* 톡방(9 · 10) — 업무 판의 짝 태스크 하나 · 방 없는 결정 하나 · 홈 대화창에서 나눈 옛 말 */
  "ops.board/main": { version: 1, updatedAt: Date.now() - 30000, paused: false, acks: {}, caps: [], items: [
    { id: "r-twin", title: N, project: "다른 프로젝트", kind: "task", state: "blocked", step: "꾸민 단계", reason: "섞이면 안 되는 이유", href: "../pw/#t/" + encodeURIComponent(N), rev: "r1", summary: "", text: "", updatedAt: Date.now() - 60000 },
    { id: "r-task", title: N, project: "", kind: "task", state: "blocked", step: "꾸민 단계", reason: "꾸민 막힘 이유", next: "꾸민 다음 행동", href: "../pw/#t/" + encodeURIComponent(N), rev: "r1", summary: "", text: "", updatedAt: Date.now() - 60000 },
    { id: "r-none", title: "방 없는 꾸민 일", project: "", kind: "task", state: "blocked", step: "꾸민 단계", reason: "꾸민 이유", href: "../pw/#t/" + encodeURIComponent("방 없는 꾸민 일"), rev: "r1", summary: "", text: "", updatedAt: Date.now() - 60000 },
    { id: "r-nf2", title: NF2, project: "", kind: "task", state: "blocked", step: "꾸민 단계", reason: "꾸민 이유", href: "../cw/", rev: "r1", summary: "", text: "", updatedAt: Date.now() - 60000 },
    { id: "r-ad", title: AD, project: PJ, kind: "task", state: "blocked", step: "꾸민 광고 단계", reason: "꾸민 광고 막힘", href: "../ad/#book/C1", rev: "r1", summary: "", text: "", updatedAt: Date.now() - 60000 },
    { id: "r-nf", title: NFC, project: "", kind: "task", state: "blocked", step: "꾸민 단계", reason: "꾸민 이유", href: "../pw/#t/" + encodeURIComponent(NFC), rev: "r1", summary: "", text: "", updatedAt: Date.now() - 60000 } ] },
  "chat/s92": { at: iso(-7100e3), updatedAt: iso(-6800e3), project: "다른 프로젝트", task: N, ops: "r-gone", title: "빠진 일 말", turns: [{ role: "assistant", content: "섞이면 안 되는 빠진 일 답" }] },
  "chat/s91": { at: iso(-7100e3), updatedAt: iso(-6900e3), project: null, task: null, ops: "r-twin", title: "옆 말", turns: [{ role: "user", content: "섞이면 안 되는 말" }, { role: "assistant", content: "섞이면 안 되는 답" }] },
  "chat/s90": { at: iso(-7200e3), updatedAt: iso(-7000e3), project: null, task: null, ops: "r-task", title: "옛 말", turns: [{ role: "user", content: "홈에서 물은 꾸민 말" }, { role: "assistant", content: "홈에서 답한 꾸민 말" }] },
  "pw.talk/k3": { at: iso(-3600e3), title: "", turns: [{ role: "user", content: "방에서 먼저 한 꾸민 말", at: iso(-3600e3) }, { role: "assistant", content: "방에서 먼저 받은 꾸민 답", at: iso(-3590e3) }], past: [] },
  "ad.talk/C1": { at: iso(-3600e3), title: "", turns: [{ role: "user", content: "광고 실습에서 한 꾸민 말", at: iso(-3600e3) }, { role: "assistant", content: "광고 실습에서 받은 꾸민 답", at: iso(-3590e3) }], past: [] }
});
const encN = encodeURIComponent(N);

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
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = ${JSON.stringify(SEED)}; window.confirm = function () { return true; };` });

const ev = x => Promise.race([P.evaluate(x), sleep(15000).then(() => { throw new Error("페이지가 15초 넘게 멈춤"); })]);
/* 틀 안(작업실) 문서에서 — 같은 출처라 부모에서 바로 읽는다 */
const F = x => ev(`(() => { const f = document.querySelector("#pw-dock iframe"); if (!f || !f.contentWindow) return null; return f.contentWindow.eval(${JSON.stringify(x)}); })()`);
async function waitFor(expr, ms = 10000, what = expr) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`)) return; } catch (e) {} await sleep(100); }
  throw new Error("기다려도 안 됨: " + what);
}
async function waitF(expr, ms = 10000, what = expr) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { if (await F(`!!(${expr})`)) return; } catch (e) {} await sleep(100); }
  throw new Error("작업실 안에서 기다려도 안 됨: " + what);
}
async function size(w, h = w < 700 ? 844 : 900) {
  await P.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 });
  await P.send("Emulation.setTouchEmulationEnabled", { enabled: w < 700, maxTouchPoints: w < 700 ? 5 : 1 });
}
async function fresh() {
  await P.send("Page.navigate", { url: BASE + "/__blank" }); await sleep(150);
  await ev(`localStorage.clear(), sessionStorage.clear(), indexedDB.deleteDatabase("brainy-cache"), true`); await sleep(100);
}
const homeReady = `document.querySelector('#app .anav-line') && document.body.getAttribute("data-tab")`;
async function home(hash, w = 1280) { await size(w); await fresh(); logs = []; await P.send("Page.navigate", { url: BASE + "/home/index.html" + hash }); await waitFor(homeReady, 12000, "홈 화면"); await sleep(300); }
const dockOn = `(() => { const d = document.getElementById("pw-dock"); return !!(d && !d.hidden && d.getClientRects().length && document.body.classList.contains("pwdock")); })()`;
const frameHash = () => F(`location.hash`);
const taskOpen = `document.readyState === "complete" && !!document.querySelector("#wt #wt-msgs") && !document.getElementById("view-t").hidden`;
async function snap(n) { const r = await P.send("Page.captureScreenshot", { format: "png" }); writeFileSync(join(process.env.SHOTS, n + ".png"), Buffer.from(r.data, "base64")); }
const results = [];
const ok = (c, m) => { if (!c) throw new Error(m); };
async function test(no, name, fn) {
  if (ONLY && ONLY !== String(no)) return;
  try { await fn(); results.push([no, "통과"]); console.log(`✓ ${no}. ${name}`); }
  catch (e) { results.push([no, "실패"]); console.log(`✗ ${no}. ${name}\n    ${e.message}`); }
}
const noErrors = what => { const bad = logs.filter(l => !/favicon|BlockedByClient|net::ERR|Failed to load/.test(l)); ok(!bad.length, what + " 콘솔 예외: " + bad.slice(0, 2).join(" / ").slice(0, 400)); };
const hidden = sel => `(() => { const e = document.querySelector(${JSON.stringify(sel)}); return !e || !e.getClientRects().length || getComputedStyle(e).display === "none"; })()`;


const opsReqs = `Object.entries(JSON.parse(localStorage.getItem("__fakedb") || "{}")).filter(([p, r]) => /^ai\\//.test(p) && r.data && Array.isArray(r.data.input)).map(([p, r]) => r.data)`;
const docOf = p => `(JSON.parse(localStorage.getItem("__fakedb") || "{}")[${JSON.stringify(p)}] || {}).data`;
const card = id => `#ops-d-${id}`;
async function openCard(id, w = 1280) {
  await home("#today/ops/" + id, w);
  await waitFor(`document.querySelector('${card(id)} [data-act="opstalk"]')`, 10000, "「💬 이 일 대화」 단추");
}
async function unfold(id) {
  await ev(`document.querySelector('${card(id)} [data-act="opstalk"]').click(), 1`);
  await waitFor(`document.querySelector('${card(id)} .ops-talk.on #wt.ops-talkbox #wt-msgs')`, 6000, "카드 안 대화 칸");
}
async function say(text) {
  await ev(`(() => { const ta = document.getElementById("wt-in"); ta.focus(); ta.value = ${JSON.stringify(text)}; ta.dispatchEvent(new Event("input", { bubbles: true })); document.getElementById("wt-go").click(); return 1; })()`);
}

await test(1, "펼친 업무 카드에 접힌 「💬 이 일 대화」 · 펼치면 그 방 대화 · 홈 앞말 · 열기만으론 안 보냄 · 접기 · 펼침 기억", async () => {
  await openCard("r-task");
  ok(await ev(`document.querySelector('${card("r-task")} [data-act="opstalk"]').getAttribute("aria-expanded") === "false"`), "처음부터 펼쳐져 있음");
  ok(await ev(`/프로젝트 탭 방과 같은 대화/.test(document.querySelector('${card("r-task")} .ops-talk').textContent)`), "같은 대화 안내 없음");
  ok(await ev(`!document.getElementById("wt")`), "접혀 있는데 대화 칸이 그려짐");
  await unfold("r-task");
  ok(await ev(`WT.cur() === "pw.talk/k3"`), "카드 대화가 그 방 대화가 아님: " + (await ev(`WT.cur()`)));
  await waitFor(`/방에서 먼저 받은 꾸민 답/.test(document.getElementById("wt-msgs").textContent)`, 6000, "방 앞말");
  const tx = await ev(`document.getElementById("wt-msgs").textContent`);
  ok(/앞서 홈 대화창에서 나눈 말 · 2마디/.test(tx) && /홈에서 물은 꾸민 말/.test(tx), "홈 대화창 앞말: " + tx.slice(0, 300));
  ok(!/섞이면 안 되는/.test(tx), "옆 일 대화가 섞임");
  ok((await ev(opsReqs)).length === 0, "열기만 했는데 보냄");
  ok(await ev(`localStorage.getItem("brainy-ops-talk") === JSON.stringify("r-task")`), "펼침 기억 안 함");
  /* 방 없는 일 — 예전 「이 업무 묻기」 그대로, 이 일 대화 없음 */
  await ev(`location.hash = "#today/ops/r-none", 1`);
  await waitFor(`document.querySelector('${card("r-none")} [data-act="opschat"]')`, 6000, "방 없는 일의 예전 「이 업무 묻기」");
  ok(await ev(`!document.querySelector('${card("r-none")} .ops-talk')`), "방 없는 일에 이 일 대화가 생김");
  await ev(`location.hash = "#today/ops/r-task", 1`);
  await waitFor(`document.querySelector('${card("r-task")} .ops-talk.on #wt #wt-msgs') && WT.cur() === "pw.talk/k3"`, 6000, "돌아오니 펼침 그대로");
  /* 새로고침해도 펼친 그대로 */
  await P.send("Page.reload"); await waitFor(homeReady, 12000, "다시 연 홈");
  await waitFor(`document.querySelector('${card("r-task")} .ops-talk.on #wt #wt-msgs') && WT.cur() === "pw.talk/k3"`, 10000, "다시 열어도 펼침");
  await ev(`document.querySelector('${card("r-task")} [data-act="opstalk"]').click(), 1`);
  await waitFor(`!document.querySelector('.ops-talk.on') && !(document.getElementById("wt") || {}).isConnected`, 5000, "접기");
  ok(await ev(`localStorage.getItem("brainy-ops-talk") === JSON.stringify("")`), "접음을 기억 안 함");
  noErrors("이 일 대화 펼치기");
});

await test(2, "카드에서 보내기 — 규칙 + 업무 판 값 + 홈 앞말 · 방 문서에 이어 저장 · 프로젝트 탭 방에서도 같은 대화", async () => {
  await openCard("r-task"); await unfold("r-task");
  await waitFor(`/방에서 먼저 받은 꾸민 답/.test(document.getElementById("wt-msgs").textContent)`, 6000, "방 앞말");
  await say("홈 카드에서 이어서 해 줘");
  await waitFor(`${opsReqs}.length === 1`, 8000, "요청 하나");
  const q = JSON.stringify((await ev(opsReqs))[0].input);
  ok(/프로젝트 작업실 — 같이 하기 칸/.test(q) && /업무」 카드 안 접이식 대화 칸/.test(q), "작업실 규칙 · 자리: " + q.slice(0, 400));
  ok(/꾸민 막힘 이유/.test(q) && /홈에서 물은 꾸민 말/.test(q) && /방에서 먼저 한 꾸민 말/.test(q), "업무 판 값 · 홈 앞말 · 방 앞말이 같이 가지 않음: " + q.slice(-900));
  ok(/4_Outputs\/프로젝트 작업실\/결과\/어디에도 없는 일\//.test(q), "결과 폴더");
  await waitFor(`(() => { const d = ${docOf("pw.talk/k3")}; return !!(d && JSON.stringify(d.turns).indexOf("홈 카드에서 이어서 해 줘") >= 0 && JSON.stringify(d.turns).indexOf("방에서 먼저 한 꾸민 말") >= 0); })()`, 8000, "방 문서에 앞말 그대로 + 이어 저장");
  await waitFor(`/쉬운 말 답/.test(document.getElementById("wt-msgs").textContent)`, 8000, "가짜 답이 카드에");
  /* 프로젝트 탭 그 방 — 같은 대화 */
  await ev(`location.hash = "#work/pw/t/${encN}", 1`); await waitFor(dockOn, 6000);
  await waitF(`/홈 카드에서 이어서 해 줘/.test((document.getElementById("wt-msgs") || {}).textContent || "")`, 12000, "프로젝트 탭 방에도 같은 말");
  noErrors("카드에서 보내기");
});

await test(3, "광고 실습 과와 이어진 일 — 같은 과 대화 ad.talk/C1 · 광고 실습 규칙 · pw.talk 에 안 생김", async () => {
  await openCard("r-ad");
  ok(await ev(`/광고 실습 C1 과와 같은 대화/.test(document.querySelector('${card("r-ad")} .ops-talk').textContent)`), "광고 실습 과 안내 없음");
  await unfold("r-ad");
  ok(await ev(`WT.cur() === "ad.talk/C1"`), "광고 과 대화가 아님: " + (await ev(`WT.cur()`)));
  await waitFor(`/광고 실습에서 받은 꾸민 답/.test(document.getElementById("wt-msgs").textContent)`, 6000, "광고 실습 앞말");
  await say("광고 과 카드에서 이어서");
  await waitFor(`${opsReqs}.length === 1`, 8000, "요청 하나");
  const q = JSON.stringify((await ev(opsReqs))[0].input);
  ok(/광고 실습 — 같이 하기 칸/.test(q) && /4_Outputs\/광고 실습 앱\/결과\/C1 광고 세트 만들기\//.test(q), "광고 실습 규칙 · 결과 폴더: " + q.slice(0, 400));
  ok(/승인 블록/.test(q), "승인 블록 규칙 없음");
  await waitFor(`(() => { const d = ${docOf("ad.talk/C1")}; return !!(d && JSON.stringify(d.turns).indexOf("광고 과 카드에서 이어서") >= 0 && JSON.stringify(d.turns).indexOf("광고 실습에서 한 꾸민 말") >= 0); })()`, 8000, "ad.talk/C1 에 이어 저장");
  ok(await ev(`!${docOf("pw.talk/k1")}`), "광고 과 대화가 pw.talk/k1 에도 생김");
  /* 승인 카드 — 마지막 답의 approve 블록은 카드 안에서도 노란 승인 카드 · 단추 */
  await waitFor(`!WT.busy() && /쉬운 말 답/.test(document.getElementById("wt-msgs").textContent)`, 8000, "가짜 답 끝"); await sleep(400);
  await ev(`__fakeRemoteSet("ad.talk/C1", Object.assign({}, ${docOf("ad.talk/C1")}, { at: new Date().toISOString(), turns: ${docOf("ad.talk/C1")}.turns.filter(x => !x.wait).concat([{ role: "assistant", content: "바꿀게요\\n\\u0060\\u0060\\u0060approve\\n제목: 입찰 바꾸기\\n키워드 · 300원 · 400원 · 꾸민 이유\\n\\u0060\\u0060\\u0060", at: new Date().toISOString() }]) })), 1`);
  await waitFor(`document.querySelector("#wt .ad-ok [data-wt-send='1']")`, 8000, "승인 카드");
  ok(await ev(`/입찰 바꾸기/.test(document.querySelector("#wt .ad-ok").textContent)`), "승인 카드 제목");
  noErrors("광고 과 카드 대화");
});

await test(4, "대화를 아직 못 읽었으면 보내지 않음 — 느림 · 실패 · 다른 기기 말 실시간", async () => {
  await size(1280); await fresh(); logs = [];
  await ev(`localStorage.setItem("__latp", JSON.stringify({ "pw.talk/": 4000 })), 1`);
  await P.send("Page.navigate", { url: BASE + "/home/index.html#today/ops/r-task" }); await waitFor(homeReady, 12000, "홈");
  await waitFor(`document.querySelector('${card("r-task")} [data-act="opstalk"]')`, 10000, "단추");
  await ev(`document.querySelector('${card("r-task")} [data-act="opstalk"]').click(), 1`);
  await waitFor(`document.getElementById("wt-in")`, 5000, "칸");
  await say("읽기 전에 보낸 말");
  await sleep(400);
  ok((await ev(opsReqs)).length === 0, "못 읽은 대화 위에 보냄");
  ok(await ev(`/불러오는 중/.test((document.getElementById("ops-talk-toast") || {}).textContent || "")`), "불러오는 중 알림 없음");
  ok(await ev(`document.getElementById("wt-in").value === "읽기 전에 보낸 말"`), "쓴 말이 사라짐");
  await waitFor(`/방에서 먼저 받은 꾸민 답/.test(document.getElementById("wt-msgs").textContent)`, 8000, "늦게 읽힘");
  await ev(`localStorage.setItem("__latp", JSON.stringify({ "pw.talk/": 1500 })), 1`);   /* 저장도 느림 — 내 저장 중에 온 다른 기기 말도 놓치지 않는지 */
  await ev(`document.getElementById("wt-go").click(), 1`);
  await waitFor(`${opsReqs}.length === 1`, 8000, "읽은 뒤엔 보냄");
  const d = await ev(docOf("pw.talk/k3"));
  ok(JSON.stringify(d.turns).indexOf("방에서 먼저 한 꾸민 말") >= 0, "앞말을 덮어씀");
  /* 다른 기기에서 쓴 말 — 이 문서 하나만 실시간으로(답이 끝나고 내 저장이 서버에 닿은 뒤) */
  await waitFor(`!WT.busy() && /쉬운 말 답/.test(document.getElementById("wt-msgs").textContent)`, 8000, "가짜 답 끝");
  await waitFor(`JSON.stringify(${docOf("pw.talk/k3")}.turns).indexOf("쉬운 말 답") >= 0`, 8000, "답 저장"); await sleep(1800);
  await ev(`__fakeRemoteSet("pw.talk/k3", Object.assign({}, ${docOf("pw.talk/k3")}, { at: new Date().toISOString(), turns: ${docOf("pw.talk/k3")}.turns.concat([{ role: "user", content: "다른 기기에서 쓴 말", at: new Date().toISOString() }]) })), 1`);
  await waitFor(`/다른 기기에서 쓴 말/.test(document.getElementById("wt-msgs").textContent)`, 8000, "다른 기기에서 쓴 말이 실시간으로");
  /* 다른 묶음의 같은 이름 문서(id 같음)는 섞이지 않음 */
  await ev(`__fakeRemoteSet("ad.talk/k3", { at: new Date().toISOString(), turns: [{ role: "user", content: "다른 묶음 같은 이름 말" }] }), 1`); await sleep(600);
  ok(!(await ev(`/다른 묶음 같은 이름 말/.test(document.getElementById("wt-msgs").textContent)`)), "다른 묶음 문서가 섞임");
  /* 실패 — 못 읽으면 보내지 않고 알림 */
  await fresh(); logs = [];
  await ev(`localStorage.setItem("__fail", JSON.stringify({ get: "pw.talk/" })), 1`);
  await P.send("Page.navigate", { url: BASE + "/home/index.html#today/ops/r-task" }); await waitFor(homeReady, 12000, "홈");
  await waitFor(`document.querySelector('${card("r-task")} [data-act="opstalk"]')`, 10000, "단추");
  await ev(`document.querySelector('${card("r-task")} [data-act="opstalk"]').click(), 1`);
  await waitFor(`/못 불러/.test((document.getElementById("wt-msgs") || {}).textContent || "")`, 8000, "못 불러온 안내");
  await say("실패 뒤 보낸 말");
  await sleep(400);
  ok((await ev(opsReqs)).length === 0, "못 읽은 대화 위에 보냄(실패)");
  ok(await ev(`!${docOf("pw.talk/k3")} || JSON.stringify(${docOf("pw.talk/k3")}.turns).indexOf("실패 뒤 보낸 말") < 0`), "못 읽은 대화 위에 저장");
  ok(await ev(`/못 불러와서 보내지 않았어요/.test((document.getElementById("ops-talk-toast") || {}).textContent || "")`), "실패 알림 없음");
  await ev(`localStorage.removeItem("__fail"), localStorage.removeItem("__latp"), 1`);
});

await test(5, "쓰던 글 — 다시 그려도 · 다른 탭 다녀와도 · 접었다 펴도 그대로 · 칸은 하나", async () => {
  await openCard("r-task"); await unfold("r-task");
  await ev(`(() => { const ta = document.getElementById("wt-in"); ta.value = "쓰다 만 꾸민 글"; ta.dispatchEvent(new Event("input", { bubbles: true })); return 1; })()`);
  await ev(`window.dispatchEvent(new HashChangeEvent("hashchange")), 1`); await sleep(300);   /* 홈이 화면을 다시 그림 */
  ok(await ev(`document.getElementById("wt-in").value === "쓰다 만 꾸민 글" && document.querySelectorAll("#wt").length === 1`), "다시 그린 뒤 쓰던 글 · 칸 하나");
  await ev(`location.hash = "#work", 1`); await waitFor(`document.body.getAttribute("data-tab") === "work"`, 5000, "프로젝트 탭");
  await ev(`location.hash = "#today/ops/r-task", 1`);
  await waitFor(`document.querySelector('${card("r-task")} .ops-talk.on #wt #wt-in')`, 8000, "돌아오니 펼침");
  ok(await ev(`document.getElementById("wt-in").value === "쓰다 만 꾸민 글"`), "다른 탭 다녀오니 쓰던 글이 사라짐");
  await ev(`document.querySelector('${card("r-task")} [data-act="opstalk"]').click(), 1`); await sleep(200);
  await unfold("r-task");
  ok(await ev(`document.getElementById("wt-in").value === "쓰다 만 꾸민 글"`), "접었다 펴니 쓰던 글이 사라짐");
  ok((await ev(opsReqs)).length === 0, "쓰기만 했는데 보냄");
  noErrors("쓰던 글");
});

await test(6, "폰 390 · 320 · PC 1280 — 넘침 없음 · 보내기 단추 화면 안 · 누를 곳 크기", async () => {
  for (const w of [390, 320, 1280]) {
    await openCard("r-task", w); await unfold("r-task");
    await ev(`document.querySelector(".ops-talk.on").scrollIntoView({ block: "start" }), 1`); await sleep(300);
    ok(await ev(`document.documentElement.scrollWidth <= innerWidth + 1`), w + ": 가로 넘침 " + (await ev(`document.documentElement.scrollWidth`)));
    const m = await ev(`(() => { const r = e => e.getBoundingClientRect(), go = r(document.getElementById("wt-go")), h = r(document.querySelector(".ops-talk-h")), box = r(document.getElementById("wt")); return { goH: go.height, goR: go.right, hH: h.height, boxR: box.right, boxL: box.left, chips: [...document.querySelectorAll("#wt .wt-chips button")].map(b => r(b).height) }; })()`);
    ok(m.goH >= 44 && m.goR <= (w + 1), w + ": 보내기 단추 " + JSON.stringify(m));
    ok(m.hH >= 48, w + ": 펼침 단추 높이 " + m.hH);
    ok(m.boxL >= 0 && m.boxR <= w + 1, w + ": 칸이 화면 밖 " + JSON.stringify(m));
    ok(m.chips.every(h => h >= 44), w + ": 빠른 말 단추 " + m.chips.join(","));
    if (process.env.SHOTS) await snap("ops-talk-" + w);
  }
  noErrors("폰 · PC");
});

const bad = results.filter(r => r[1] !== "통과");
console.log(bad.length ? `\n실패 ${bad.length} / ${results.length}` : `\n모두 통과 ${results.length}/${results.length}`);
chrome.close(); server.close();
process.exit(bad.length ? 1 : 0);
