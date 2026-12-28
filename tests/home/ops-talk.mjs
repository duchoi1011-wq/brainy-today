#!/usr/bin/env node
/* Brainy 홈 태스크 세부 안 대화 · 톡방 하나 회귀 시험 — 2026-12-28 동욱 「대화창은 그 태스크 세부 사항안에서 실습앱처럼 대화하게 바꿔줘」 · 「해당 앱화면을 새탭에서 열기」(8~10) (2026-12-27 동욱 「톡방에서 진행이 다른데? 들어가는 루트마다 달리되는데 통일성있게 해야지」).
   전엔 펼친 업무 카드 안에 접이식 「💬 이 일 대화」(대화만 되는 작은 칸)가 따로 있어, 「지금 할 일 · 💬 톡방에서 바로 진행 →」(프로젝트 탭 방 [대화 | 진행 | 노트])과 화면 · 진행 기능이 달랐다.
   이제 업무 진행 · 업무 상세 · 프로젝트 어디서 들어가도 같은 방(#work/pw/t/<태스크>) 하나로 간다. 대화 문서(pw.talk/<key> · ad.talk/<과>)는 그대로 이어진다.
   조립한 home/ · pw/ 를 머리 없는 Chrome 으로 연다. 서버(Supabase)는 가짜(tests/px/fake-supabase.js) · 바깥 연결 막음 · 꾸민 자료만 · 돈 드는 호출 없음.
   돌리기: python3 build.py && node tests/home/ops-talk.mjs   (한 가지만: node tests/home/ops-talk.mjs 3)
   1 펼친 업무 카드 — 카드 안 접이식 대화 칸 없음(예전에 펼쳐 둔 기억이 남아 있어도) · 맨 위 「💬 톡방에서 바로 진행 →」 하나 · 접힌 줄의 방 단추와 같은 주소 · 홈에 대화 칸(#wt) 없음
   2 그 단추 → 홈 안 프로젝트 탭 그 태스크 방(진행 탭이 있는 정식 방) · 방의 앞말 그대로 · 열기만으론 안 보냄 · 문서 안 바뀜
   3 프로젝트 탭 태스크의 톡방 단추와 업무 카드의 톡방 단추가 같은 방
   4 광고 실습 과와 이어진 일 — 같은 톡방 길 · 방 안 대화는 광고 실습 그 과(ad.talk/C1) 그대로 · pw.talk 에 따로 안 생김
   5 방 없는 일 — 예전 「이 업무 묻기 · 정하기」 그대로 · 톡방 단추 없음 · 쓰던 「✎ 수정 지시」 초안은 다시 그려도 그대로
   6 폰 390 · 320 · PC 1280 — 가로 넘침 없음 · 톡방 단추 누를 곳 44px · 화면 안
   7 오늘에 담기 옆 「🙋 직접 · 긴 설명」(동욱 「이 동그라미 표시지워」) — 주황 타원(둥근 테두리 · 바탕) 없이 글 한 줄 · 글 그대로 · 320 에서 제 줄을 다 쓰고 넘치지 않음 */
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
const ROOM = "#work/pw/t/" + encN;
const roomBtns = id => `[...document.querySelectorAll('${card(id)} a.ops-room')]`;
async function openCard(id, w = 1280, pre = "") {
  await size(w); await fresh(); logs = [];
  if (pre) { await P.send("Page.navigate", { url: BASE + "/__blank" }); await ev(pre); }
  await P.send("Page.navigate", { url: BASE + "/home/index.html#today/ops/" + id }); await waitFor(homeReady, 12000, "홈 화면");
  await waitFor(`document.querySelector('${card(id)}')`, 10000, "펼친 업무 카드");
}
/* 홈 안 프로젝트 탭 방이 열림 — 진행 탭이 있는 정식 방(작업실 그 태스크) */
const roomReady = (talk, said) => waitF(`${taskOpen} && WT.cur() === ${JSON.stringify(talk)} && /${said}/.test(document.getElementById("wt-msgs").textContent)`, 12000, "방 " + talk);

await test(1, "펼친 업무 카드 — 앱 화면은 새 탭 하나 · 접힌 대화 칸 하나 · 접힌 줄과 같은 주소", async () => {
  /* 예전에 카드 안 대화를 펼쳐 둔 기억(brainy-ops-talk)이 남아 있어도 칸을 그리지 않는다 */
  await openCard("r-task", 1280, `localStorage.setItem("brainy-ops-talk", JSON.stringify("r-task")), 1`);
  await waitFor(`${roomBtns("r-task")}.length === 1`, 10000, "「💬 톡방에서 바로 진행 →」 단추");
  const m = await ev(`(() => { const b = ${roomBtns("r-task")}[0]; return { href: b.getAttribute("href"), tx: b.textContent.trim(), tab: b.target, box: document.querySelectorAll('${card("r-task")} .tt').length, talk: !!document.querySelector('#wt'), chat: !!document.querySelector('${card("r-task")} [data-act="opschat"]') }; })()`);
  ok(m.href === ROOM, "톡방 주소가 프로젝트 탭 방이 아님: " + m.href);
  ok(/작업실 전체 화면 새 탭에서 열기/.test(m.tx) && m.tab === "_blank", "단추 글 · 새 탭: " + m.tx + m.tab);
  ok(m.box === 1 && !m.talk, "접힌 대화 칸이 하나가 아님 · 누르기 전에 펼쳐짐");
  ok(!m.chat, "방 있는 일에 홈 대화창 「이 업무 묻기」가 또 있음 — 길이 둘");
  ok((await ev(opsReqs)).length === 0, "열기만 했는데 보냄");
  noErrors("업무 카드");
  /* 접힌 줄(업무 진행 목록 · 아무 줄도 안 펼침)의 「💬 진행」도 같은 방 */
  await size(390); await fresh(); logs = [];
  await P.send("Page.navigate", { url: BASE + "/home/index.html#today/ops" }); await waitFor(homeReady, 12000, "홈 화면");
  await waitFor(`document.querySelector('#ops-i-r-task.has-room a.ops-rgo[href="${ROOM}"]')`, 10000, "접힌 줄의 같은 방 단추");
  noErrors("접힌 줄");
});

await test(2, "톡방 단추 → 홈 안 정식 방(진행 탭) · 앞말 그대로 · 안 보냄 · 문서 안 바뀜", async () => {
  await openCard("r-task");
  await waitFor(`${roomBtns("r-task")}.length === 1`, 10000, "톡방 단추");
  const before = await ev(`JSON.stringify(${docOf("pw.talk/k3")})`);
  await ev(`(() => { const b = ${roomBtns("r-task")}[0]; b.target = ""; b.click(); return 1; })()`);
  await waitFor(dockOn, 8000, "홈 안 작업실 틀");
  ok(await ev(`location.hash`) === ROOM, "홈 주소: " + (await ev(`location.hash`)));
  await roomReady("k3", "방에서 먼저 받은 꾸민 답");
  const tabs = await F(`[...document.querySelectorAll("#wt .wt-tabs button, #wt .wt-tabs [role=tab]")].map(b => b.textContent.trim()).join("|")`);
  ok(/진행/.test(tabs) && /대화/.test(tabs), "정식 방의 [대화 | 진행 | 노트] 탭이 없음: " + tabs);
  ok(await ev(`JSON.stringify(${docOf("pw.talk/k3")})`) === before, "열기만 했는데 대화 문서가 바뀜");
  ok((await ev(opsReqs)).length === 0, "열기만 했는데 보냄");
  noErrors("톡방 열기");
});

await test(3, "프로젝트 탭 태스크의 톡방 단추와 업무 카드의 톡방 단추가 같은 방", async () => {
  await openCard("r-ad");
  await waitFor(`${roomBtns("r-ad")}.length === 1`, 10000, "업무 카드 톡방 단추");
  const a = await ev(`${roomBtns("r-ad")}[0].getAttribute("href")`);
  await ev(`location.hash = "#work/tasks", 1`);
  const row = `[...document.querySelectorAll('.tk.tk-c')].find(t => t.getAttribute('data-k') === ${JSON.stringify(AD)})`;
  await waitFor(row, 10000, "프로젝트 탭 태스크 줄");
  if (!(await ev(`${row}.classList.contains('open')`))) await ev(`(() => { const b = document.querySelector('.tk-h[data-k=${JSON.stringify(AD)}]'); b.scrollIntoView({ block: "center" }); b.click(); return 1; })()`);
  await waitFor(`${row}.querySelector('a.tk-chatb')`, 8000, "프로젝트 탭 「💬 톡방에서 바로 진행 →」");
  const h = await ev(`${row}.querySelector('a.tk-chatb').getAttribute("href")`);
  ok(h === a && a === "#work/pw/t/" + encodeURIComponent(AD), "프로젝트 탭 톡방과 업무 카드 톡방이 다름: " + h + " ≠ " + a);
  noErrors("프로젝트 탭");
});

await test(4, "광고 실습 과와 이어진 일 — 같은 톡방 길 · 대화는 ad.talk/C1 그대로", async () => {
  await openCard("r-ad");
  await waitFor(`${roomBtns("r-ad")}.length === 1`, 10000, "광고 일 톡방 단추");
  const href = await ev(`${roomBtns("r-ad")}[0].getAttribute("href")`);
  ok(href === "#work/pw/t/" + encodeURIComponent(AD), "광고 일 톡방 주소: " + href);
  ok(/광고 실습 C1과 같은 대화/.test(await ev(`document.querySelector('${card("r-ad")} .tt').textContent`)), "광고 실습과 같은 대화 안내 없음");
  const before = await ev(`JSON.stringify(${docOf("ad.talk/C1")})`);
  await ev(`(() => { const b = ${roomBtns("r-ad")}[0]; b.target = ""; b.click(); return 1; })()`);
  await waitFor(dockOn, 8000, "홈 안 작업실 틀");
  await roomReady("ad.talk/C1", "광고 실습에서 받은 꾸민 답");
  ok(await ev(`JSON.stringify(${docOf("ad.talk/C1")})`) === before, "광고 실습 과 대화가 바뀜");
  ok(!(await ev(`!!${docOf("pw.talk/k1")}`)), "pw.talk 에 따로 대화가 생김");
  noErrors("광고 일 톡방");
});

await test(5, "방 없는 일 — 예전 「이 업무 묻기」 그대로 · 톡방 단추 없음 · 쓰던 초안 그대로", async () => {
  await openCard("r-none");
  await waitFor(`document.querySelector('${card("r-none")} [data-act="opschat"]')`, 10000, "방 없는 일의 「이 업무 묻기」");
  ok(await ev(`${roomBtns("r-none")}.length === 0`), "방 없는 일에 톡방 단추가 생김");
  ok(!(await ev(`!!document.querySelector('.tt, #wt')`)), "방 없는 일에 접이식 대화가 생김");
  /* ✎ 수정 지시 초안 — 쓰던 글은 화면을 다시 그려도 남는다(이번 정리로 지우지 않음) */
  const fx = `document.querySelector('${card("r-none")} [data-act="opsfix"]')`;
  if (await ev(`!!${fx}`)) await ev(`${fx}.click(), 1`);
  await waitFor(`document.getElementById("ops-n-r-none")`, 5000, "수정 지시 칸");
  await ev(`(() => { const ta = document.getElementById("ops-n-r-none"); ta.value = "꾸민 초안 그대로"; ta.dispatchEvent(new Event("input", { bubbles: true })); return 1; })()`);
  await ev(`window.dispatchEvent(new HashChangeEvent("hashchange")), 1`); await sleep(400);
  ok(await ev(`(document.getElementById("ops-n-r-none") || {}).value === "꾸민 초안 그대로"`), "다시 그리니 쓰던 초안이 사라짐");
  ok((await ev(opsReqs)).length === 0, "쓰기만 했는데 보냄");
  noErrors("방 없는 일");
});

await test(6, "폰 390 · 320 · PC 1280 — 넘침 없음 · 톡방 단추 44px · 화면 안", async () => {
  for (const w of [390, 320, 1280]) {
    await openCard("r-task", w);
    await waitFor(`${roomBtns("r-task")}.length === 1`, 10000, w + " 톡방 단추");
    await ev(`${roomBtns("r-task")}[0].scrollIntoView({ block: "center" }), 1`); await sleep(200);
    const m = await ev(`(() => { const r = ${roomBtns("r-task")}[0].getBoundingClientRect(); return { over: document.documentElement.scrollWidth - innerWidth, h: r.height, l: r.left, r: r.right, vw: innerWidth }; })()`);
    ok(m.over <= 1, w + ": 가로 넘침 " + JSON.stringify(m));
    ok(m.h >= 44 && m.l >= 0 && m.r <= m.vw + 1, w + ": 톡방 단추 크기 · 자리 " + JSON.stringify(m));
    if (process.env.SHOTS) await snap("ops-room-" + w);
    noErrors(w + " 화면");
  }
});

/* ---------- 2026-12-28 태스크 세부 안 대화(home-talk.js) ---------- */
const reqN = async () => (await ev(opsReqs)).length;
const typeIn = t => ev(`(() => { const a = document.getElementById("wt-in"); a.focus(); a.value = ${JSON.stringify(t)}; a.dispatchEvent(new Event("input", { bubbles: true })); return 1; })()`);
await test(8, "태스크를 열면 그 안에 대화 · 앞말 그대로 · 열기만으론 안 보냄 · 다시 그려도 쓰던 글 그대로 · 보내면 같은 방에 저장", async () => {
  await home("#work/tasks"); await waitFor(`document.querySelector('.tk-h[data-k="${N}"]')`, 8000, "줄");
  await ev(`document.querySelector('.tk-h[data-k="${N}"]').click(), 1`);
  await waitFor(`document.querySelector('.tk.open .tt.on #wt') && /방에서 먼저 받은 꾸민 답/.test(document.getElementById("wt-msgs").textContent)`, 8000, "태스크 안 대화");
  ok(await ev(`WT.cur() === "pw.talk/k3" && !location.hash.includes("/pw/") && document.getElementById("sheet").hidden`), "그 자리 · 같은 방이 아님");
  ok(/꾸민 기준 하나/.test(await ev(`document.querySelector("#wt-side").textContent`)), "진행 칸에 완료 기준 없음");
  const before = await ev(`JSON.stringify(${docOf("pw.talk/k3")})`); ok((await reqN()) === 0, "열기만 했는데 보냄");
  await typeIn("쓰던 꾸민 말"); await ev(`(document.activeElement.blur(), document.querySelector('.tk.open [data-act="tkinfo"]').click(), 1)`); await sleep(400);
  ok(await ev(`document.querySelector('.tk.open .tt.on #wt-in').value === "쓰던 꾸민 말"`), "다시 그리니 쓰던 글이 사라짐");
  const h = '.tk.open .tt-h'; await ev(`document.querySelector('${h}').click(), 1`); ok(await ev(`!document.getElementById("wt")`), "접히지 않음");
  await ev(`document.querySelector('${h}').click(), 1`); ok(await ev(`document.getElementById("wt-in").value === "쓰던 꾸민 말"`), "접었다 펴니 사라짐"); ok(await ev(`JSON.stringify(${docOf("pw.talk/k3")})`) === before, "보내기 전에 문서가 바뀜");
  await ev(`document.getElementById("wt-go").click(), 1`); await waitFor(`${opsReqs}.length === 1`, 8000, "요청 하나");
  const q = JSON.stringify((await ev(opsReqs))[0].input); ok(/꾸민 막힘 이유/.test(q) && /홈에서 물은 꾸민 말/.test(q) && /```approve/.test(q) && !/섞이면 안 되는/.test(q), "보낸 맥락");
  const d = await ev(docOf("pw.talk/k3")); ok(/방에서 먼저 한 꾸민 말/.test(d.turns[0].content) && d.turns.some(x => x.content === "쓰던 꾸민 말"), "앞말 뒤에 이어 저장 안 됨");
  ok(await ev(`Object.keys(JSON.parse(localStorage.getItem("__fakedb"))).filter(k => /^ops\\.cmd\\//.test(k)).length === 0`), "대화만으로 업무가 확정 · 전송됨");
  noErrors("태스크 안 대화");
});
await test(9, "광고 실습 과와 이어진 일 — 태스크 안 대화가 그 과 대화 · 앱 화면은 광고 실습 그 과(새 탭)", async () => {
  await home("#work/tasks"); await waitFor(`document.querySelector('.tk-h[data-k="${AD}"]')`, 8000, "줄"); await ev(`document.querySelector('.tk-h[data-k="${AD}"]').click(), 1`);
  await waitFor(`document.querySelector('.tk.open .tt.on #wt') && WT.cur() === "ad.talk/C1" && /광고 실습에서 받은 꾸민 답/.test(document.getElementById("wt-msgs").textContent)`, 8000, "광고 실습 대화");
  const a = await ev(`(() => { const e = document.querySelector('.tk.open .tk-chat a'); return e.getAttribute("href") + "|" + e.target + "|" + e.textContent; })()`); ok(/\/ad\/#book\/C1\|_blank\|.*새 탭에서 열기/.test(a), "앱 화면 링크: " + a);
  noErrors("광고 태스크");
});
await test(10, "폰 390 · 320 — 태스크 안 대화 넘침 없음 · 대화 | 진행 탭 · 44px · 한 번에 한 곳", async () => {
  for (const w of [390, 320]) {
    await home("#work/tasks", w); await waitFor(`document.querySelector('.tk-h[data-k="${N}"]')`, 8000, "줄"); await ev(`(() => { const b = document.querySelector('[data-act="tkfoldall"][data-v="open"]'); if (b) b.click(); return 1; })()`); await sleep(300); await ev(`document.querySelector('.tk-h[data-k="${N}"]').click(), 1`); await waitFor(`document.querySelector('.tk.open .tt.on #wt')`, 8000, "대화"); await ev(`document.getElementById("wt-go").scrollIntoView({ block: "center" }), 1`); await sleep(400);
    const m = await ev(`(() => { const r = document.getElementById("wt-go").getBoundingClientRect(); return { over: document.documentElement.scrollWidth - innerWidth, h: r.height, right: r.right, W: innerWidth, tabs: document.querySelector("#wt .wt-tabs").getClientRects().length }; })()`); ok(m.over <= 1 && m.h >= 44 && m.right <= m.W && m.tabs, w + ": " + JSON.stringify(m));
    await ev(`document.querySelector('.tk-h[data-k="${AD}"]').click(), 1`); await waitFor(`WT.cur() === "ad.talk/C1"`, 5000, "새로 연 일로 옮김"); ok(await ev(`document.querySelectorAll("#wt").length === 1 && document.querySelectorAll(".tt.on").length === 1`), "칸이 둘");
    if (process.env.SHOTS) await snap("task-talk-" + w);
  }
  noErrors("폰");
});

await test(7, "🙋 직접 · 긴 설명 — 주황 타원 없이 글 그대로 · 좁은 폰 줄바꿈", async () => {
  const LONG = "🙋 직접 · 업무지시패턴 정리해서 거래처 담당자에게 전화로 납품 일정과 수량 다시 확인하기";
  for (const w of [320, 390, 1280]) {
    await size(w); await fresh(); logs = [];
    await P.send("Page.navigate", { url: BASE + "/home/index.html#today" }); await waitFor(homeReady, 12000, "홈 화면");
    /* 실제 조립본 css 로 오늘 추천 줄 하나를 그려 본다(home-day.js dayRecRow 와 같은 꼴) */
    const m = await ev(`(() => { const ul = document.createElement("ul"); ul.className = "dq-list"; ul.style.cssText = "list-style:none;padding:0;margin:0";
      ul.innerHTML = '<li class="dq-r dq-rec"><button type="button" class="dq-ck dq-rk">＋</button><div class="dq-tx"><b>꾸민 일</b><span class="dq-meta"><span class="dq-why">B 중요</span> <span class="small muted">가 가게</span><span class="dq-act off self" title="t">${LONG}</span></span></div><div class="dq-rb"><button type="button" class="btn quiet">오늘에 담기</button><button type="button" class="btn quiet">▶</button></div></li>';
      (document.querySelector("#app main") || document.getElementById("app") || document.body).prepend(ul);
      const a = ul.querySelector(".dq-act.off"), c = getComputedStyle(a), r = a.getBoundingClientRect(), meta = ul.querySelector(".dq-meta").getBoundingClientRect();
      const out = { tx: a.textContent, rad: c.borderTopLeftRadius, bw: c.borderTopWidth, bg: c.backgroundColor, disp: c.display, w: r.width, mw: meta.width, l: r.left, r: r.right, vw: innerWidth, over: document.documentElement.scrollWidth - innerWidth };
      ul.remove(); return out; })()`);
    ok(m.tx === LONG, w + ": 글이 바뀜 " + m.tx);
    ok(m.rad === "0px" && m.bw === "0px" && /rgba\(0, 0, 0, 0\)|transparent/.test(m.bg), w + ": 주황 타원(둥근 테두리 · 바탕)이 남음 " + JSON.stringify(m));
    ok(m.disp === "block" && m.w >= m.mw - 1, w + ": 제 줄을 다 쓰지 않음 " + JSON.stringify(m));
    ok(m.over <= 1 && m.l >= 0 && m.r <= m.vw + 1, w + ": 넘침 " + JSON.stringify(m));
  }
  noErrors("🙋 직접 줄");
});

const bad = results.filter(r => r[1] !== "통과");
console.log(bad.length ? `\n실패 ${bad.length} / ${results.length}` : `\n모두 통과 ${results.length}/${results.length}`);
chrome.close(); server.close();
process.exit(bad.length ? 1 : 0);
