#!/usr/bin/env node
/* Brainy 홈 프로젝트 탭 안 「🛠 작업실」 회귀 시험 (2026-12-24 동욱 「프로젝트 작업실과 브레이니홈을 그냥 합쳐도 되겠는데 그냥 브레이니홈의 탭에서 일할수 있게 합쳐」).
   조립한 home/ · pw/ 를 머리 없는 Chrome 으로 연다. 서버(Supabase)는 가짜(tests/px/fake-supabase.js — 이 창 localStorage, 홈과 틀 안 작업실이 같이 씀) · 바깥 연결 막음 · 꾸민 자료만.
   돌리기: python3 build.py && node tests/home/pwdock.mjs   (한 가지만: node tests/home/pwdock.mjs 3)
   1 「🛠 작업실」 칸 — 프로젝트 탭 보기 줄에서 바로 · 홈 탭 그대로 · 틀 안은 작업실 본문만(따로 쓰던 머리 링크 · 아래 탭 줄 · 동기화 · ✦ · 이동 단추 숨김) · 앱 모음 타일도 탭 안으로
   2 홈에서 태스크 고르면 그 태스크 작업실로(같은 홈 안 · 기록 한 칸) · 허브 자세히 → 그 프로젝트 · 광고 실습 과는 예외(광고 실습 그 과로)
   3 작업실 안에서 움직임 → 홈 주소가 따라감(기록 한 칸씩) · 뒤로 · 앞으로가 한 걸음씩 두 주소를 같이 되돌림
   4 다른 탭 · 보기 다녀와도 틀을 다시 불러오지 않음 — 쓰던 대화 초안 · 작업실 화면 그대로
   5 직접 주소 #work/pw/t · p · b 로 바로 · 옛 작업실 주소(../pw/#t/…)는 같은 자리의 홈 탭으로 넘김(기록 안 늘림) · ?solo=1 은 예전처럼 혼자
   6 틀 안 「오늘에 담기 →」 · 「홈에서 오늘 하루 보기 →」는 같은 홈 안 그 칸으로(새 창 아님) → 뒤로 오면 작업실 그대로 · 틀 안 광고 과도 이 방에서(대화는 광고 실습 그 과와 같은 ad.talk/C1 · 2026-12-27)
   7 폰 390×844 · 320 — 틀이 보기 줄 아래부터 아래 탭 줄 위까지 · 보내기 단추가 화면 안이고 아무것도 안 덮음 · 가로 넘침 없음 · 1280 도 넘침 없음
   8 화면의 홈 위 ← → 단추(실제 마우스 누름)로 왕복 — 첫 진입(#work → 🛠 작업실 → ▶ 이어서 하기) · 뒤로 뒤 「앞으로」가 살아 있음 · 다른 탭 다녀오기 ·
     #work/pw 로 바로 와서 작업실 안 이동 뒤 「뒤로」가 작업실 오늘로(#work 아님) · 쓰던 초안 그대로 · 틀은 기록을 따로 쌓지 않음(기록은 홈 한 곳)
     (2026-12-25 부모 검수 — 3 은 history.back/forward 만 써서 홈 「앞으로」가 aria-disabled 로 먹통인 것을 놓쳤다) */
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
    { id: "r-nf", title: NFC, project: "", kind: "task", state: "blocked", step: "꾸민 단계", reason: "꾸민 이유", href: "../pw/#t/" + encodeURIComponent(NFC), rev: "r1", summary: "", text: "", updatedAt: Date.now() - 60000 } ] },
  "chat/s92": { at: iso(-7100e3), updatedAt: iso(-6800e3), project: "다른 프로젝트", task: N, ops: "r-gone", title: "빠진 일 말", turns: [{ role: "assistant", content: "섞이면 안 되는 빠진 일 답" }] },
  "chat/s91": { at: iso(-7100e3), updatedAt: iso(-6900e3), project: null, task: null, ops: "r-twin", title: "옆 말", turns: [{ role: "user", content: "섞이면 안 되는 말" }, { role: "assistant", content: "섞이면 안 되는 답" }] },
  "chat/s90": { at: iso(-7200e3), updatedAt: iso(-7000e3), project: null, task: null, ops: "r-task", title: "옛 말", turns: [{ role: "user", content: "홈에서 물은 꾸민 말" }, { role: "assistant", content: "홈에서 답한 꾸민 말" }] },
  "pw.talk/k3": { at: iso(-3600e3), title: "", turns: [], past: [] }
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

await test(1, "「🛠 작업실」 칸 — 보기 줄에서 바로 · 홈 탭 그대로 · 틀 안은 작업실 본문만 · 앱 모음 타일도 탭 안으로", async () => {
  await home("#today/run");
  const tile = await ev(`(() => { const a = [...document.querySelectorAll("#my-apps a.appi")].find(a => /프로젝트 작업실/.test(a.textContent)); return a ? a.getAttribute("href") : ""; })()`);
  ok(tile === "#work/pw", "앱 모음 「프로젝트 작업실」 타일이 탭 안 작업실이 아님: " + tile);
  /* 2026-12-30 개편 — 업무 2단에서 🛠 작업실 칸은 뺐다(home-nav.js VIEWS). 주소와 앱 모음 타일은 그대로 */
  await ev(`location.hash = "#work", 1`); await waitFor(`document.querySelector("#sec-bar .sb-subs")`, 8000, "업무 보기 줄");
  ok(!(await ev(`!!document.querySelector('#sec-bar .sb-subs [data-h="#work/pw"]')`)), "뺀 작업실 칸이 보기 줄에 다시 생김");
  const h0 = await ev(`history.length`);
  await ev(`location.hash = "#work/pw", 1`);
  await waitFor(dockOn, 6000, "작업실 틀 보임");
  await waitF(`document.readyState === "complete" && !document.getElementById("view-today").hidden`, 12000, "작업실 오늘 화면");
  ok((await ev(`location.hash`)) === "#work/pw", "홈 주소: " + (await ev(`location.hash`)));
  ok((await ev(`history.length`)) === h0 + 1, "기록이 한 칸이 아님: " + h0 + " → " + (await ev(`history.length`)));
  ok(await ev(`document.getElementById("tab-run").getAttribute("aria-selected") === "true"`), "아래 탭 「업무」가 선택되지 않음");
  ok(await ev(`!document.getElementById("my-apps")`), "작업실 칸에 앱 모음이 같이 그려짐");
  ok(await F(`document.documentElement.classList.contains("embed")`), "틀 안 작업실이 embed 모양이 아님");
  for (const sel of ["#tabbar", ".top .links", "#bsync", "#bc-fab", "#bc-top", ".anav", "#anav-mini"]) ok(await F(hidden(sel)), "틀 안에 홈과 겹치는 " + sel + " 가 보임");
  ok(await F(`!!document.querySelector(".views a#tab-p") && document.querySelector(".views").getClientRects().length > 0`), "작업실 안 화면 전환(오늘 · 프로젝트)이 안 보임");
  ok((await ev(`document.documentElement.scrollWidth <= innerWidth + 1`)) && (await F(`document.documentElement.scrollWidth <= innerWidth + 1`)), "가로 넘침");
  noErrors("작업실 칸");
});

await test(2, "홈에서 태스크 고르면 그 태스크 작업실로 · 허브 자세히 → 그 프로젝트 · 광고 과는 광고 실습 그 과로", async () => {
  await home("#work/tasks");
  await waitFor(`document.querySelector('#app .tk-h[aria-expanded="false"]')`, 8000, "태스크 줄");
  await ev(`(() => { for (let b; (b = document.querySelector('#app .tk-h[aria-expanded="false"]'));) { const k = b.dataset.k; b.click(); if ([...document.querySelectorAll('#app .tk-h[aria-expanded="false"]')].some(x => x.dataset.k === k)) break; } return 1; })()`);   /* 줄 속은 펼칠 때 그린다 */
  await waitFor(`[...document.querySelectorAll('#app a[href^="#work/pw/t/"]')].length`, 8000, "작업실로 가는 태스크 링크");
  const hrefs = await ev(`[...document.querySelectorAll('#app a[href]')].map(a => a.getAttribute("href")).filter(h => /pw/.test(h))`);
  ok(!hrefs.some(h => /\.\.\/pw\//.test(h)), "따로 여는 ../pw/ 링크가 남음: " + hrefs.filter(h => /\.\.\/pw\//.test(h)).slice(0, 3).join(" "));
  ok(hrefs.includes("#work/pw/t/" + encN), "「" + N + "」 작업실 링크 없음: " + hrefs.slice(0, 6).join(" "));
  const adHref = await ev(`(() => { const a = [...document.querySelectorAll('#app a[href]')].find(a => /\\.\\.\\/ad\\/#book\\/C1/.test(a.getAttribute("href"))); return a ? a.getAttribute("href") : ""; })()`);
  ok(adHref === "../ad/#book/C1", "광고 과 태스크가 광고 실습 그 과가 아님: " + adHref);
  const h0 = await ev(`history.length`);
  await ev(`(() => { const a = document.querySelector('#app a[href="#work/pw/t/${encN}"]'); if (a.target !== "_blank") throw new Error("새 탭 아님"); a.target = ""; a.click(); return 1; })()`);
  await waitFor(dockOn, 6000, "작업실 틀");
  await waitF(taskOpen, 12000, "그 태스크 작업실");
  ok(await F(`document.querySelector("#wt .wt-head .wt-t").textContent.includes(${JSON.stringify(N)})`), "다른 태스크가 열림: " + (await F(`document.querySelector("#wt .wt-head .wt-t").textContent`)));
  ok((await frameHash()) === "#t/" + encN && (await ev(`location.hash`)) === "#work/pw/t/" + encN, "주소 " + (await ev(`location.hash`)) + " · 틀 " + (await frameHash()));
  ok((await ev(`history.length`)) === h0 + 1, "기록 " + h0 + " → " + (await ev(`history.length`)));
  /* 허브 자세히 「프로젝트 작업실에서 진행 →」 — 그 프로젝트로 */
  await ev(`location.hash = "#work/p/${encodeURIComponent(PJ)}", 1`);
  await waitFor(`document.querySelector('#app .pj-go a[href^="#work/pw/p/"]')`, 8000, "허브 자세히 작업실 링크");
  ok(!(await ev(dockOn)), "다른 보기로 가도 틀이 보임");
  ok((await ev(`document.querySelector('#app .pj-go a[href^="#work/pw/p/"]').getAttribute("href")`)) === "#work/pw/p/" + encodeURIComponent(PJ), "허브 링크가 그 프로젝트가 아님");
  await ev(`document.querySelector('#app .pj-go a[href^="#work/pw/p/"]').click(), 1`);
  await waitF(`!document.getElementById("view-p").hidden && /${PJ}/.test(document.getElementById("pbox").textContent)`, 8000, "작업실 그 프로젝트");
  ok((await frameHash()) === "#p/" + encodeURIComponent(PJ), "틀 주소: " + (await frameHash()));
  noErrors("태스크 진입");
});

await test(3, "작업실 안에서 움직임 → 홈 주소가 따라감 · 뒤로 · 앞으로 한 걸음씩", async () => {
  await home("#work");
  await ev(`location.hash = "#work/pw/t/${encN}", 1`);
  await waitFor(dockOn, 6000); await waitF(taskOpen, 12000, "작업실 태스크");
  const h0 = await ev(`history.length`);
  /* 작업실 안 「오늘」 칸으로 — 틀이 기록 한 칸, 홈 주소는 바꿔 적기 */
  await F(`document.getElementById("tab-today").click(), 1`);
  await waitFor(`location.hash === "#work/pw"`, 4000, "홈 주소가 작업실 오늘로");
  ok((await ev(`history.length`)) === h0 + 1, "작업실 안 이동 기록 " + h0 + " → " + (await ev(`history.length`)));
  await F(`document.getElementById("tab-p").click(), 1`);
  await waitFor(`location.hash === "#work/pw/p"`, 4000, "홈 주소가 작업실 프로젝트로");
  ok((await ev(`history.length`)) === h0 + 2, "두 번째 이동 기록 " + (await ev(`history.length`)));
  /* 뒤로 — 한 걸음씩 두 주소가 같이 */
  await ev(`history.back(), 1`); await waitFor(`location.hash === "#work/pw"`, 4000, "뒤로 1 → 작업실 오늘");
  ok((await frameHash()) === "#today", "뒤로 1 틀: " + (await frameHash()));
  await ev(`history.back(), 1`); await waitFor(`location.hash === "#work/pw/t/${encN}"`, 4000, "뒤로 2 → 태스크");
  await waitF(taskOpen, 4000, "뒤로 2 틀 태스크");
  await ev(`history.back(), 1`); await waitFor(`location.hash === "#work"`, 4000, "뒤로 3 → 단계별 보기");
  ok(!(await ev(dockOn)), "단계별 보기인데 틀이 보임");
  await ev(`history.forward(), 1`); await waitFor(`location.hash === "#work/pw/t/${encN}"`, 4000, "앞으로 → 태스크");
  ok(await ev(dockOn), "앞으로 와도 틀이 안 보임");
  await waitF(taskOpen, 4000, "앞으로 틀 태스크");
  await ev(`history.forward(), 1`); await waitFor(`location.hash === "#work/pw"`, 4000, "앞으로 → 작업실 오늘");
  ok((await frameHash()) === "#today", "앞으로 틀: " + (await frameHash()));
  /* 늦은 알림 — 홈이 다른 자리로 가자마자 틀이 예전 자리 알림을 보내도 홈 주소가 되돌아가지 않는다 */
  await ev(`(() => { const w = document.querySelector("#pw-dock iframe").contentWindow; location.hash = "#work/pw/p"; w.eval('parent.postMessage({ type: "pw-embed", hash: "#today" }, location.origin)'); return 1; })()`);
  await waitF(`location.hash === "#p" && !document.getElementById("view-p").hidden`, 4000, "늦은 알림 뒤 틀이 프로젝트로");
  await ev(`(() => { const w = document.querySelector("#pw-dock iframe").contentWindow; w.eval('parent.postMessage({ type: "pw-embed", hash: "#today" }, location.origin)'); return 1; })()`);
  await sleep(300);
  ok((await ev(`location.hash`)) === "#work/pw/p", "늦은 알림에 홈 주소가 되돌아감: " + (await ev(`location.hash`)));
  noErrors("뒤로 · 앞으로");
});

await test(4, "다른 탭 · 보기 다녀와도 틀을 다시 불러오지 않음 — 쓰던 초안 그대로", async () => {
  await home("#work/pw/t/" + encN);
  await waitFor(dockOn, 6000); await waitF(taskOpen, 12000, "작업실 태스크");
  await F(`window.__mark = 7; const ta = document.getElementById("wt-in"); ta.focus(); ta.value = "쓰던 초안 한 줄"; ta.dispatchEvent(new Event("input", { bubbles: true })); 1`);
  await ev(`document.getElementById("tab-rec").click(), 1`); await waitFor(`document.body.getAttribute("data-tab") === "today"`, 4000, "오늘 탭");   /* 2026-12-29 — 「업무」 탭 첫 자리는 업무 대화(같은 작업 화면)라 다른 탭은 루틴·기록으로 */
  ok(!(await ev(dockOn)), "오늘 탭에서 틀이 보임");
  ok(await ev(`!!document.querySelector("#pw-dock iframe")`), "다른 탭으로 가며 틀을 지움(다시 불러오게 됨)");
  await ev(`location.hash = "#work/tasks", 1`); await waitFor(`location.hash === "#work/tasks" && document.querySelector("#sec-bar .sb-subs")`, 4000, "모든 태스크");
  ok(!(await ev(dockOn)), "모든 태스크에서 틀이 보임");
  await ev(`history.back(), 1`); await waitFor(`location.hash === "#today/routine"`, 5000, "뒤로 한 번 → 루틴·기록 탭");   /* 한 번씩 — 같은 순간 두 번 부르면 브라우저가 하나로 합칠 때가 있다 */
  await ev(`history.back(), 1`);
  await waitFor(`location.hash === "#work/pw/t/${encN}"`, 5000, "뒤로 두 번 → 작업실 태스크");
  ok(await ev(dockOn), "돌아와도 틀이 안 보임");
  ok((await F(`window.__mark`)) === 7, "틀을 다시 불러옴(쓰던 상태가 날아감)");
  ok((await F(`document.getElementById("wt-in").value`)) === "쓰던 초안 한 줄", "쓰던 초안이 사라짐");
  /* 다른 일이 와서 홈이 다시 그려도(같은 주소) 틀은 그대로 */
  await ev(`window.dispatchEvent(new Event("resize")), 1`); await sleep(200);
  ok((await F(`window.__mark`)) === 7, "다시 그리기 뒤 틀을 다시 불러옴");
  noErrors("탭 다녀오기");
});

await test(5, "직접 주소 #work/pw/t · p · b · 옛 작업실 주소 넘김 · ?solo=1 은 혼자", async () => {
  await home("#work/pw/p/" + encodeURIComponent(PJ));
  await waitFor(dockOn, 6000); await waitF(`!document.getElementById("view-p").hidden`, 12000, "작업실 프로젝트");
  ok((await frameHash()) === "#p/" + encodeURIComponent(PJ), "프로젝트 직접 주소 틀: " + (await frameHash()));
  await home("#work/pw/b/pw-tb-xyz");
  await waitFor(dockOn, 6000); await waitF(`!document.getElementById("view-b").hidden`, 12000, "교과서 읽기 칸");
  ok((await frameHash()) === "#b/pw-tb-xyz", "교과서 직접 주소 틀: " + (await frameHash()));
  /* 옛 주소 — 혼자 연 작업실은 홈 그 자리로(기록 안 늘림) */
  await size(1280); await fresh();
  const h0 = await ev(`history.length`);
  await P.send("Page.navigate", { url: BASE + "/pw/index.html#t/" + encN });
  await waitFor(`location.pathname === "/home/index.html" || location.pathname === "/home/"`, 8000, "옛 작업실 주소 → 홈");
  ok((await ev(`location.hash`)) === "#work/pw/t/" + encN, "넘긴 홈 주소: " + (await ev(`location.hash`)));
  await waitFor(homeReady, 12000); await waitFor(dockOn, 6000); await waitF(taskOpen, 12000, "넘긴 뒤 그 태스크");
  ok((await ev(`history.length`)) === h0 + 1, "넘김이 기록을 늘림 " + h0 + " → " + (await ev(`history.length`)));
  await P.send("Page.navigate", { url: BASE + "/pw/index.html" });
  await waitFor(`location.pathname.startsWith("/home/") && location.hash === "#work/pw"`, 8000, "옛 첫 화면 → 홈 작업실");
  await P.send("Page.navigate", { url: BASE + "/pw/index.html#today" });
  await waitFor(`location.pathname.startsWith("/home/") && location.hash === "#work/pw"`, 8000, "#today → 홈 작업실");
  await P.send("Page.navigate", { url: BASE + "/pw/index.html?solo=1#t/" + encN }); await sleep(600);
  await waitFor(`document.readyState === "complete" && !!document.querySelector("#wt #wt-msgs")`, 12000, "solo 작업실");
  ok((await ev(`location.pathname`)) === "/pw/index.html" && !(await ev(`document.documentElement.classList.contains("embed")`)), "?solo=1 인데 넘기거나 embed 모양");
  ok(await ev(`!!document.querySelector(".top .links") && document.querySelector(".top .links").getClientRects().length > 0 || innerWidth <= 760`), "혼자 연 작업실의 머리 링크(← 홈 · 로그아웃)가 사라짐");
  noErrors("직접 주소");
});

await test(6, "틀 안 「오늘에 담기 →」 · 「홈에서 오늘 하루 보기 →」는 홈 안 그 칸으로 · 광고 과도 이 방에서(대화 ad.talk/C1)", async () => {
  await home("#work/pw/t/" + encN);
  await waitFor(dockOn, 6000); await waitF(taskOpen + ` && document.querySelector("#tday-slot a.tday")`, 12000, "오늘에 담기 링크");
  await F(`window.__mark = 9; 1`);
  const h0 = await ev(`history.length`);
  await F(`document.querySelector("#tday-slot a.tday").click(), 1`);
  await waitFor(`location.hash === "#work/tasks/${encN}"`, 5000, "홈 오늘에 담기 칸");
  ok(!(await ev(dockOn)), "오늘에 담기 칸에서도 틀이 보임");
  ok((await ev(`history.length`)) === h0 + 1, "기록 " + h0 + " → " + (await ev(`history.length`)));
  ok((await ev(`location.pathname`)).startsWith("/home/"), "홈 밖으로 나감");
  await ev(`history.back(), 1`); await waitFor(`location.hash === "#work/pw/t/${encN}"`, 5000, "뒤로 → 작업실");
  ok((await F(`window.__mark`)) === 9, "돌아오니 틀을 다시 불러옴");
  await F(`document.querySelector('#tday-slot a.hl[href*="#today/run"]').click(), 1`);
  await waitFor(`location.hash === "#today/run" && document.body.getAttribute("data-tab") === "today"`, 5000, "홈 오늘 진행");
  /* 광고 과 — 2026-12-27부터 틀 안(홈)에서는 넘기지 않고 이 방에서 연다. 대화는 광고 실습 그 과 대화(ad.talk/C1) 그대로 · 혼자 연 작업실(?solo=1)만 예전처럼 광고 실습으로 */
  await ev(`location.hash = "#work/pw/t/${encodeURIComponent(AD)}", 1`);
  await waitFor(dockOn, 6000, "광고 과도 작업실 틀");
  await waitF(`window.WT && WT.cur() === "ad.talk/C1"`, 12000, "광고 과 방 대화 = ad.talk/C1");
  ok((await ev(`location.pathname`)).startsWith("/home/"), "광고 과가 홈 밖으로 나감: " + (await ev(`location.pathname`)));
  const adReqs = `Object.entries(JSON.parse(localStorage.getItem("__fakedb") || "{}")).filter(([p, r]) => /^ai\\//.test(p) && r.data && Array.isArray(r.data.input)).map(([p, r]) => r.data)`;
  await waitF(`(() => { const m = document.getElementById("wt-msgs"); return !!m && m.textContent.trim() && !/불러오는 중/.test(m.textContent); })()`, 8000, "광고 과 대화를 다 읽음");   /* 읽기 전 보내기는 막힌다(work-talk.js) */
  const n0 = (await ev(adReqs)).length;
  await F(`const ta = document.getElementById("wt-in"); ta.focus(); ta.value = "광고 과 이어서 해 줘"; ta.dispatchEvent(new Event("input", { bubbles: true })); document.getElementById("wt-go").click(); 1`);
  await waitFor(`${adReqs}.length === ${n0 + 1}`, 8000, "광고 과 방에서 보낸 요청 하나");
  const aq = JSON.stringify((await ev(adReqs)).slice(-1)[0].input);
  ok(/광고 실습 — 같이 하기 칸/.test(aq) && /4_Outputs\/광고 실습 앱\/결과\/C1 /.test(aq), "광고 과 방 규칙이 광고 실습 규칙이 아님: " + aq.slice(0, 300));
  await waitFor(`(() => { const d = JSON.parse(localStorage.getItem("__fakedb") || "{}")["ad.talk/C1"]; return !!(d && d.data && JSON.stringify(d.data.turns || []).indexOf("광고 과 이어서 해 줘") >= 0); })()`, 8000, "대화가 ad.talk/C1 에 저장");
  ok(!(await ev(`!!JSON.parse(localStorage.getItem("__fakedb") || "{}")["pw.talk/k1"]`)), "광고 과 대화가 pw.talk/k1 에도 생김");
  noErrors("홈으로 가는 링크");
});

await test(7, "폰 390×844 · 320 · 1280 — 틀이 보기 줄 아래 ~ 아래 탭 줄 위 · 보내기 단추 보이고 안 가림 · 넘침 없음", async () => {
  for (const w of [390, 320, 1280]) {
    await home("#work/pw/t/" + encN, w);
    await waitFor(dockOn, 6000); await waitF(taskOpen, 12000, w + " 작업실 태스크"); await sleep(500);
    const m = await ev(`(() => { const d = document.getElementById("pw-dock").getBoundingClientRect(), s = document.querySelector(innerWidth > 760 ? ".pw-head .sb-subs" : "#app .anav-line").getBoundingClientRect(), tb = document.querySelector("nav.tabs"), t = tb.getClientRects().length ? tb.getBoundingClientRect() : { top: innerHeight };
      const f = document.querySelector("#pw-dock iframe"), fr = f.getBoundingClientRect(), g = f.contentWindow.document.getElementById("wt-go").getBoundingClientRect();
      const cx = fr.left + g.left + g.width / 2, cy = fr.top + g.top + g.height / 2, hit = document.elementFromPoint(cx, cy);
      return { W: innerWidth, H: innerHeight, sw: document.documentElement.scrollWidth, fsw: f.contentWindow.document.documentElement.scrollWidth, fW: f.contentWindow.innerWidth,
        dTop: Math.round(d.top), dBot: Math.round(d.bottom), segBot: Math.round(s.bottom), tabTop: Math.round(t.top), goBot: Math.round(fr.top + g.bottom), goH: Math.round(g.height), hit: hit === f, fH: f.contentWindow.innerHeight, msgs: f.contentWindow.document.getElementById("wt-msgs").clientHeight }; })()`);
    console.log(`    ${w}: 틀 ${m.dTop}~${m.dBot} (위 줄 ${m.segBot} · 화면 ${m.H}) · 대화 목록 ${m.msgs}px · 보내기 아래 ${m.goBot}`);
    /* 태스크 작업 모드 — 아래 탭 줄 숨김(혼자 쓰던 작업실 작업 모드와 같게) · 폰은 보기 줄도 숨기고 위 ← → ⌂ 바로 아래부터 */
    ok(m.tabTop === m.H && (await ev(`document.body.classList.contains("pwwork")`)), `${w} 작업 모드인데 아래 탭 줄이 보임`);
    ok(m.dTop >= m.segBot && m.dTop - m.segBot <= 40, `${w} 틀이 위 줄 바로 아래가 아님 ${JSON.stringify(m)}`);
    ok(m.dBot <= m.H + 1 && m.H - m.dBot <= 2, `${w} 틀 아래가 화면 끝과 안 맞음 ${JSON.stringify(m)}`);
    ok(m.goBot <= m.tabTop && m.hit, `${w} 보내기 단추가 화면 밖이거나 가려짐 ${JSON.stringify(m)}`);
    if (w < 700) ok(m.goH >= 44, `${w} 보내기 단추 44px 미만`);
    ok(m.sw <= m.W + 1 && m.fsw <= m.fW + 1, `${w} 가로 넘침 ${JSON.stringify(m)}`);
    ok(m.msgs >= (w < 700 ? 330 : 280)   /* 컴퓨터는 머리에 「부서 스킬 키우기」 줄이 더 있다 */, `${w} 대화 목록이 너무 낮음 ${m.msgs}px`);
    noErrors(String(w));
  }
  /* 작업실 오늘 화면으로 — 작업 모드가 풀려 아래 탭 줄 · 보기 줄이 돌아오고 틀은 탭 줄 위까지 */
  await F(`document.getElementById("tab-today").click(), 1`);
  await waitFor(`location.hash === "#work/pw" && !document.body.classList.contains("pwwork")`, 4000, "작업 모드 풀림");
  await sleep(150);
  const n = await ev(`(() => { const t = document.querySelector("nav.tabs").getBoundingClientRect(), d = document.getElementById("pw-dock").getBoundingClientRect(); return { tab: Math.round(t.top), vis: getComputedStyle(document.querySelector("nav.tabs")).display !== "none", dBot: Math.round(d.bottom), seg: !!document.querySelector(".pw-head .sb-subs").getClientRects().length }; })()`);
  ok(n.vis && n.seg && n.dBot <= n.tab + 1 && n.tab - n.dBot <= 16, "오늘 화면인데 탭 줄 · 보기 줄 · 틀 높이가 안 돌아옴 " + JSON.stringify(n));
});

/* 실제 마우스 누름 — 화면에서 보이고 맨 위에 있는 그 단추 가운데를 누른다(가려졌으면 실패) */
async function clickAt(x, y) { for (const type of ["mousePressed", "mouseReleased"]) await P.send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 }); }
/* 자료가 오면서 단추가 교체되는 동안 마우스를 누르면 누른 곳과 뗀 곳이 달라진다.
   그리는 일을 잠깐 마친 뒤 새 위치를 재서 실제로 누른다. */
async function stableButton(sel, frame) {
  const start = Date.now();
  const scope = frame ? 'document.querySelector("#pw-dock iframe")?.contentDocument' : 'document';
  while (Date.now() - start < 2000) {
    if (await ev(`(() => { const e = (${scope})?.querySelector(${JSON.stringify(sel)}); if (!e) return false;
      const r = e.getBoundingClientRect(); window.__pwTestPos = {e, x:r.x, y:r.y}; return true; })()`)) {
      await sleep(150);
      if (await ev(`(() => { const a=window.__pwTestPos; if(!a || !a.e.isConnected) return false;
        const r=a.e.getBoundingClientRect(); return a.x===r.x && a.y===r.y; })()`)) return;
    } else await sleep(50);
  }
}
async function press(sel, what = sel) {
  await stableButton(sel, false);
  const r = await ev(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].find(e => e.getClientRects().length && getComputedStyle(e).visibility !== "hidden"); if (!e) return null;
    const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, hit = document.elementFromPoint(x, y);
    return { x, y, ok: !!hit && (hit === e || e.contains(hit)), dis: e.getAttribute("aria-disabled") }; })()`);
  ok(r && r.ok, what + " 단추가 안 보이거나 가려짐 " + JSON.stringify(r));
  await clickAt(r.x, r.y); return r;
}
const NAV = go => `#app .anav [data-anav-go="${go}"], #anav-mini.on [data-anav-go="${go}"]`;
const navDis = go => ev(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(NAV(go))})].find(e => e.getClientRects().length); return e ? e.getAttribute("aria-disabled") : "없음"; })()`);
async function pressNav(go) {
  await sleep(150);   /* 이동 뒤 단추 표시(paint)가 맞춰질 틈 */
  const d = await navDis(go);
  ok(d === "false", `홈 위 ${go === "back" ? "뒤로" : "앞으로"} 단추가 먹통(aria-disabled=${d}) · 홈 ${await ev("location.hash")} · 홈 canGoBack/Forward ${await ev("window.navigation ? navigation.canGoBack + '/' + navigation.canGoForward : 'Navigation API 없음'")}`);
  await press(NAV(go), go === "back" ? "홈 뒤로" : "홈 앞으로");
}
/* 틀 안 요소 — 부모 화면 좌표로 바꿔 누른다 */
async function pressF(sel, what = sel) {
  await stableButton(sel, true);
  const r = await ev(`(() => { const f = document.querySelector("#pw-dock iframe"), d = f.contentWindow.document;
    const e = [...d.querySelectorAll(${JSON.stringify(sel)})].find(e => e.getClientRects().length); if (!e) return null;
    e.scrollIntoView({ block: "nearest" }); const fr = f.getBoundingClientRect(), r = e.getBoundingClientRect();
    const x = fr.left + f.clientLeft + r.left + r.width / 2, y = fr.top + f.clientTop + r.top + r.height / 2;
    return { x, y, ok: document.elementFromPoint(x, y) === f && (() => { const h = d.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!h && (h === e || e.contains(h)); })() }; })()`);
  ok(r && r.ok, "작업실 안 " + what + " 이 안 보이거나 가려짐 " + JSON.stringify(r));
  await clickAt(r.x, r.y);
}
const SUB = "하위 일 하나", encS = encodeURIComponent(SUB);
const frameOneEntry = async what => { const n = await F(`window.navigation ? navigation.entries().length : 1`); ok(n === 1, what + " — 틀이 기록을 따로 쌓음(" + n + "칸)"); };

await test(8, "홈 위 ← → 단추로 왕복 — 첫 진입 · 앞으로 살아 있음 · 다른 탭 · 직접 주소 · 초안 유지", async () => {
  /* ① 첫 진입: #work → 🛠 작업실 → ▶ 이어서 하기 */
  await home("#work");
  await ev(`location.hash = "#work/pw", 1`);
  await waitFor(dockOn, 6000, "작업실 틀"); await waitF(`document.readyState === "complete" && !document.getElementById("view-today").hidden && [...document.querySelectorAll("a.btn")].some(a => /이어서 하기/.test(a.textContent))`, 12000, "작업실 오늘 ▶ 이어서 하기");
  const h0 = await ev(`history.length`);
  await pressF(`a.btn[href="#t/${encS}"]`, "▶ 이어서 하기");
  await waitFor(`location.hash === "#work/pw/t/${encS}"`, 5000, "홈 주소가 그 태스크로"); await waitF(taskOpen, 8000, "그 태스크 작업실");
  ok((await ev(`history.length`)) === h0 + 1, "이어서 하기 기록 " + h0 + " → " + (await ev(`history.length`)));
  await frameOneEntry("이어서 하기 뒤");
  await F(`window.__mark = 8; const ta = document.getElementById("wt-in"); ta.focus(); ta.value = "왕복 초안"; ta.dispatchEvent(new Event("input", { bubbles: true })); 1`);
  await pressNav("back");
  await waitFor(`location.hash === "#work/pw"`, 5000, "뒤로 → 작업실 오늘");
  await waitF(`location.hash === "#today" && !document.getElementById("view-today").hidden`, 5000, "뒤로 틀 오늘");
  ok(await ev(`navigation.canGoForward`), "뒤로 뒤 홈 기록에 앞으로가 없음");
  await pressNav("fwd");   /* 부모 검수 재현 지점 — 전엔 aria-disabled=true */
  await waitFor(`location.hash === "#work/pw/t/${encS}"`, 5000, "앞으로 → 태스크"); await waitF(taskOpen, 5000, "앞으로 틀 태스크");
  ok((await F(`window.__mark`)) === 8 && (await F(`document.getElementById("wt-in").value`)) === "왕복 초안", "앞으로 와서 틀을 다시 불러오거나 초안이 사라짐");
  await pressNav("back"); await waitFor(`location.hash === "#work/pw"`, 5000, "뒤로 1");
  await pressNav("back"); await waitFor(`location.hash === "#work"`, 5000, "뒤로 2 → 단계별 보기");
  ok(!(await ev(dockOn)), "단계별 보기인데 틀이 보임");
  await pressNav("fwd"); await waitFor(`location.hash === "#work/pw" && ${dockOn}`, 5000, "앞으로 → 작업실 오늘");
  await pressNav("fwd"); await waitFor(`location.hash === "#work/pw/t/${encS}"`, 5000, "앞으로 → 태스크 다시"); await waitF(taskOpen, 5000);
  ok((await F(`document.getElementById("wt-in").value`)) === "왕복 초안", "두 번 왕복 뒤 초안이 사라짐");
  /* ② 다른 탭 다녀오기 — 아래 탭 「오늘」 → ← → → */
  await F(`document.getElementById("tab-today").click(), 1`); await waitFor(`location.hash === "#work/pw"`, 4000, "작업 모드 풀기");
  await press("#tab-rec", "아래 탭 루틴·기록"); await waitFor(`document.body.getAttribute("data-tab") === "today"`, 4000, "오늘 탭");
  ok(!(await ev(dockOn)), "오늘 탭에서 틀이 보임");
  await pressNav("back"); await waitFor(`location.hash === "#work/pw" && ${dockOn}`, 5000, "뒤로 → 작업실");
  await pressNav("back"); await waitFor(`location.hash === "#work/pw/t/${encS}"`, 5000, "뒤로 → 태스크"); await waitF(taskOpen, 5000);
  ok((await F(`window.__mark`)) === 8 && (await F(`document.getElementById("wt-in").value`)) === "왕복 초안", "다른 탭 다녀와 초안이 사라짐");
  await pressNav("fwd"); await waitFor(`location.hash === "#work/pw"`, 5000, "앞으로 → 작업실 오늘");
  await pressNav("fwd"); await waitFor(`document.body.getAttribute("data-tab") === "today" && !${dockOn}`, 5000, "앞으로 → 오늘 탭");
  await frameOneEntry("다른 탭 왕복 뒤");
  /* ③ 직접 주소 #work/pw → 작업실 안 「프로젝트」 → 뒤로는 작업실 오늘(#work 아님) → 앞으로 */
  await home("#work/pw");
  await waitFor(dockOn, 6000); await waitF(`document.readyState === "complete" && !document.getElementById("view-today").hidden`, 12000, "직접 주소 작업실 오늘");
  await pressF("#tab-p", "작업실 프로젝트 칸");
  await waitFor(`location.hash === "#work/pw/p"`, 5000, "홈 주소가 작업실 프로젝트로"); await waitF(`!document.getElementById("view-p").hidden`, 5000);
  await frameOneEntry("직접 주소 뒤 이동");
  await pressNav("back");
  await waitFor(`location.hash === "#work/pw"`, 5000, "직접 주소에서 뒤로 → 작업실 오늘(#work 아님) · 지금 " );
  await waitF(`location.hash === "#today" && !document.getElementById("view-today").hidden`, 5000, "직접 주소 뒤로 틀 오늘");
  ok(await ev(dockOn), "직접 주소 뒤로 뒤 틀이 안 보임");
  await pressNav("fwd"); await waitFor(`location.hash === "#work/pw/p"`, 5000, "직접 주소 앞으로 → 프로젝트"); await waitF(`!document.getElementById("view-p").hidden`, 5000);
  /* 프로젝트 → 그 태스크 → 틀 안 「←」(작업실 자체 돌아가기)도 홈 기록 한 칸씩 — 홈 뒤로로 한 걸음씩 되돌아온다 */
  const encP = encodeURIComponent(PJ);
  await pressF(`#pbox a.pcard[href="#p/${encP}"]`, "프로젝트 카드");
  await waitFor(`location.hash === "#work/pw/p/${encP}"`, 5000, "작업실 그 프로젝트"); await waitF(`/${PJ}/.test(document.getElementById("pbox").textContent) && document.querySelector('#pbox a[href="#t/${encS}"]')`, 5000);
  await pressF(`#pbox a[href="#t/${encS}"]`, "프로젝트 안 태스크");
  await waitFor(`location.hash === "#work/pw/t/${encS}"`, 5000, "프로젝트 → 태스크"); await waitF(taskOpen, 5000);
  await pressF("#back", "작업실 안 ←"); await waitFor(`location.hash === "#work/pw/p/${encP}"`, 5000, "작업실 ← → 그 프로젝트");
  await pressNav("back"); await waitFor(`location.hash === "#work/pw/t/${encS}"`, 5000, "홈 뒤로 → 태스크"); await waitF(taskOpen, 5000);
  await pressNav("back"); await waitFor(`location.hash === "#work/pw/p/${encP}"`, 5000, "홈 뒤로 → 그 프로젝트");
  await pressNav("back"); await waitFor(`location.hash === "#work/pw/p"`, 5000, "홈 뒤로 → 프로젝트 목록");
  await frameOneEntry("작업실 ← 뒤");
  /* 작업실 코드가 직접 바꾸는 주소(location.hash = — 대화 열기 · ✦ 「열기」)도 같은 길: 틀은 그 자리에 바로(뒤이어 채우는 코드가 그 칸을 찾게), 홈은 한 칸 */
  const i1 = await ev(`navigation.currentEntry.index`);
  const syncHash = await F(`location.hash = "#t/${encS}"; location.hash`);
  ok(syncHash === "#t/" + encS, "코드로 바꾼 주소가 틀에 바로 안 들어감: " + syncHash);
  await waitFor(`location.hash === "#work/pw/t/${encS}"`, 5000, "코드 이동 → 홈 주소"); await waitF(taskOpen, 5000);
  ok((await ev(`navigation.currentEntry.index`)) === i1 + 1 && !(await ev(`navigation.canGoForward`)), "코드 이동이 홈 기록 한 칸이 아님 " + i1 + " → " + (await ev(`navigation.currentEntry.index`)));
  await frameOneEntry("코드 이동 뒤");
  await pressNav("back"); await waitFor(`location.hash === "#work/pw/p"`, 5000, "코드 이동 뒤 홈 뒤로");
  noErrors("홈 위 단추 왕복");
});


/* 9 · 10 톡방 — 홈 어디서든 그 일의 방 하나로 (2026-12-27 동욱 「그냥 브레이니홈에서 바로진행하게 통합 제대로해 … 자체 톡방에서 진행되고」) */
await test(9, "업무 카드 · 자세히 → 그 일의 톡방(대화 칸) · 새로 불러오지 않음 · 뒤로 오면 업무 그 자리 · 방 없는 일은 홈 대화창 · 폰 넘침 없음", async () => {
  for (const w of [390, 320, 1280]) {
    await home("#today/ops", w); await ev(`window.__stay = 1`);
    const card = `document.querySelector('#ops-i-r-task .ops-rgo')`;
    await waitFor(card, 8000, "카드의 진행 단추");
    const c = await ev(`(() => { const r = ${card}.getBoundingClientRect(); return { h: r.height, right: r.right, href: ${card}.getAttribute("href"), doc: document.documentElement.scrollWidth, W: innerWidth }; })()`);
    ok(c.href === "#work/pw/t/" + encN && c.h >= 44 && c.right <= c.W && c.doc <= c.W, w + " 카드 단추: " + JSON.stringify(c));
    ok(!(await ev(`!!document.querySelector('#ops-i-r-none .ops-rgo')`)), "방 없는 일에 진행 단추");
    if (process.env.SHOTS) { await ev(`${card}.scrollIntoView({ block: "center" }), 1`); await sleep(200); await snap("room-card-" + w); }
    await ev(`${card}.click(), 1`);
    await waitFor(dockOn, 6000, "방"); await waitF(taskOpen, 12000, "방 안 대화 칸");
    ok((await frameHash()) === "#t/" + encN && (await ev(`window.__stay`)) === 1, "다른 태스크 · 홈을 다시 불러옴");
    await waitF(`document.querySelector("#wt-msgs .pw-home")`, 8000, "앞서 홈에서 나눈 대화");
    if (process.env.SHOTS) await snap("room-in-" + w);
    await ev(`history.back(), 1`); await waitFor(`location.hash === "#today/ops"`, 5000, "뒤로 → 업무");
  }
  await ev(`location.hash = "#today/ops/r-task", 1`); await waitFor(`document.querySelector("#ops-d-r-task .ops-go .ops-room")`, 5000, "자세히 톡방 단추");
  const d = await ev(`({ n: document.querySelectorAll('#ops-d-r-task a[href*="/pw/"]').length, first: document.querySelector("#ops-d-r-task .ops-go").firstElementChild.className, chat: !!document.querySelector('#ops-d-r-task [data-act="opschat"]') })`);
  ok(d.n === 1 && /ops-room/.test(d.first) && !d.chat, "같은 곳 단추가 겹침: " + JSON.stringify(d));
  await ev(`location.hash = "#today/ops/r-none", 1`); await waitFor(`document.querySelector('#ops-d-r-none [data-act="opschat"]')`, 5000, "방 없는 일 — 홈 대화창 단추");
  ok((await ev(`document.querySelectorAll('#ops-d-r-none a[href*="/pw/"]').length`)) === 0, "방 없는 일에 못 찾는 작업실 링크");
  await ev(`location.hash = "#today/ops/r-twin", 1`); await waitFor(`document.querySelector('#ops-d-r-twin [data-act="opschat"]')`, 5000, "제목만 같은 일 — 홈 대화창 단추");
  ok((await ev(`document.querySelectorAll('#ops-d-r-twin a[href*="/pw/"]').length`)) === 0, "제목만 같은 다른 프로젝트 일에 남의 방 링크");
  noErrors("업무 → 톡방");
});

await test(10, "톡방 — 홈에서 나눈 말이 맨 위 · 보낼 말에 업무 판 값 · 앞 대화가 같이 · 열기만으로 안 보냄 · 프로젝트 탭 줄도 같은 방", async () => {
  await home("#work/pw/t/" + encN); await waitFor(dockOn, 6000); await waitF(taskOpen, 12000, "방");
  await waitF(`document.querySelector("#wt-msgs .pw-home")`, 8000, "앞 대화");
  const tx = await F(`document.querySelector("#wt-msgs").firstElementChild.textContent`);
  ok(/앞서 홈에서 나눈 대화 · 2마디/.test(tx) && tx.indexOf("홈에서 물은 꾸민 말") < tx.indexOf("홈에서 답한 꾸민 말"), "앞 대화: " + tx);
  const reqs = `Object.entries(JSON.parse(localStorage.getItem("__fakedb") || "{}")).filter(([p, r]) => /^ai\\//.test(p) && r.data && Array.isArray(r.data.input)).map(([p, r]) => r.data)`;
  ok((await ev(reqs)).length === 0, "열기만 했는데 보냄");
  await F(`const ta = document.getElementById("wt-in"); ta.focus(); ta.value = "이어서 해 줘"; ta.dispatchEvent(new Event("input", { bubbles: true })); document.getElementById("wt-go").click(); 1`);
  await waitFor(`${reqs}.length === 1`, 8000, "요청 하나");
  const q = JSON.stringify((await ev(reqs))[0].input);
  ok(/꾸민 막힘 이유/.test(q) && /홈에서 물은 꾸민 말/.test(q) && !/업무로 넘기기/.test(q), "보낸 맥락: " + q.slice(-900));
  await home("#work/tasks"); await waitFor(`document.querySelector('.tk-h[data-k="${N}"]')`, 6000);
  await ev(`document.querySelector('.tk-h[data-k="${N}"]').click(), 1`);
  await waitFor(`document.querySelector('.tk.open .tk-chatb[href="#work/pw/t/${encN}"]')`, 6000, "프로젝트 탭 줄 톡방 단추");
  ok((await ev(`document.querySelectorAll('.tk.open a[href="#work/pw/t/${encN}"]').length`)) === 1, "프로젝트 탭 줄에 같은 방 단추가 둘");
  noErrors("톡방 안");
});

await test(11, "제목만 같은 다른 프로젝트 일은 안 섞임 · 글자 조합이 다른 이름도 그 방 · 방을 연 뒤 온 앞 대화 · 앞 쪽으로 옮긴 말도 보임", async () => {
  await home("#today/ops"); await waitFor(`document.querySelector('#ops-i-r-task .ops-rgo')`, 8000, "카드");
  ok(!(await ev(`!!document.querySelector('#ops-i-r-twin .ops-rgo')`)), "다른 프로젝트 일이 이 방으로 이어짐");
  ok((await ev(`document.querySelector('#ops-i-r-nf .ops-rgo').getAttribute("href")`)) === "#work/pw/t/" + encodeURIComponent(NFD), "글자 조합: 작업실 이름 그대로가 아님");
  ok((await ev(`document.querySelector('#ops-i-r-nf2 .ops-rgo').getAttribute("href")`)) === "#work/pw/t/" + encodeURIComponent(NF2.normalize("NFD")), "작업실 주소 없이 글자 조합만 다른 일");
  await ev(`document.querySelector('#ops-i-r-nf .ops-rgo').click(), 1`); await waitFor(dockOn, 6000); await waitF(taskOpen, 12000, "글자 조합이 다른 방");
  await ev(`location.hash = "#work/pw/t/${encN}", 1`); await waitF(`document.querySelector("#wt-msgs .pw-home")`, 8000, "앞 대화");
  const cx = await ev(`BR_ROOM.ctx(${JSON.stringify(N)}) + JSON.stringify(BR_ROOM.past(${JSON.stringify(N)}))`);
  ok(/꾸민 막힘 이유/.test(cx) && !/섞이면 안 되는/.test(cx), "섞임: " + cx.slice(0, 600));
  await ev(`__fakeRemoteSet("chatold/p1", { chat: "s90", at: "", turns: [{ role: "user", content: "옮겨 둔 맨 앞말" }] }), __fakeRemoteSet("chat/s90", Object.assign({}, __SEED["chat/s90"], { updatedAt: new Date().toISOString(), old: ["p1"], oldT: 1, turns: __SEED["chat/s90"].turns.concat([{ role: "user", content: "늦게 온 꾸민 말" }]) })), 1`);
  await waitF(`(() => { const x = document.querySelector("#wt-msgs .pw-home"), t = x ? x.textContent : ""; return /늦게 온 꾸민 말/.test(t) && /옮겨 둔 맨 앞말/.test(t) && t.indexOf("옮겨 둔") < t.indexOf("홈에서 물은"); })()`, 8000, "연 뒤에 온 앞 대화");
  noErrors("앞 대화");
});

await test(12, "작업실 자료가 늦거나 실패하면 없는 방으로 보내지 않음 — 예전 대화 단추 · 읽으면 방 단추로 바뀜", async () => {
  for (const how of ["fail", "slow"]) {
    const s = await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `(() => { let B; Object.defineProperty(window, "BRAINY", { configurable: true, get: () => B, set: v => { B = v; const f = v.fetch; v.fetch = p => p !== "pw.data/main" ? f(p) : ${how === "fail" ? `Promise.reject(new Error("꾸민 실패"))` : `new Promise(r => { window.__pwGo = () => f(p).then(r); })`}; } }); })()` });
    try {
      await home("#today/ops/r-task"); await waitFor(`document.querySelector("#ops-d-r-task .ops-go, #ops-d-r-task [data-act='opschat']")`, 8000, "자세히"); await sleep(600);
      const d = await ev(`({ room: !!document.querySelector("#ops-d-r-task .ops-room"), chat: !!document.querySelector('#ops-d-r-task [data-act="opschat"]') })`);
      ok(!d.room && d.chat, how + ": " + JSON.stringify(d));
      if (how === "slow") { await ev(`__pwGo(), 1`); await waitFor(`document.querySelector("#ops-d-r-task .ops-room") && !document.querySelector('#ops-d-r-task [data-act="opschat"]')`, 6000, "읽은 뒤 방 단추"); }
    } finally { await P.send("Page.removeScriptToEvaluateOnNewDocument", { identifier: s.identifier }); }
  }
});

await test(13, "방의 「📤 정한 답 업무로 넘기기」 — 수정 지시 칸에 채우고 그 칸으로 · 쓰던 글 지킴 · 보내지 않음 · 지금 판 확인을 거침", async () => {
  for (const w of [390, 1280]) {
    await home("#today/ops/r-task", w); await waitFor(`document.getElementById("ops-n-r-task")`, 8000, "수정 지시 칸");
    await ev(`(() => { const t = document.getElementById("ops-n-r-task"); t.value = "먼저 쓰던 글"; t.dispatchEvent(new Event("input", { bubbles: true })); t.blur(); return 1; })()`);
    await waitFor(`document.querySelector("#ops-d-r-task .ops-room")`, 6000); await ev(`(() => { const a = document.querySelector("#ops-d-r-task .ops-room"); if (a.target !== "_blank") throw new Error("새 탭 아님"); a.target = ""; a.click(); return 1; })()`);
    await waitF(`document.querySelector("[data-pw-hand]")`, 12000, "넘기기 단추");
    const b = await F(`(() => { const r = document.querySelector("[data-pw-hand]").getBoundingClientRect(); return { h: r.height, r: r.right, W: innerWidth }; })()`); ok(b.h >= 44 && b.r <= b.W, "단추 크기: " + JSON.stringify(b));
    if (process.env.SHOTS) await snap("room-hand-" + w);
    await F(`document.querySelector("[data-pw-hand]").click(), 1`);
    await waitFor(`location.hash === "#today/ops/r-task" && document.activeElement && document.activeElement.id === "ops-n-r-task"`, 6000, "수정 지시 칸으로");
    const v = await ev(`({ v: document.getElementById("ops-n-r-task").value, d: JSON.parse(localStorage.getItem("brainy-ops-draft") || "{}"), off: [...document.querySelectorAll('#ops-d-r-task .ops-rev [data-act="opscmd"]')].map(x => x.disabled), cmd: Object.keys(__fakeDocs()).filter(p => /^ops\\.cmd/.test(p)).length })`);
    ok(v.v === "먼저 쓰던 글\nBrainy와 정한 것: 홈에서 답한 꾸민 말", "채운 글: " + v.v);
    ok(v.cmd === 0 && v.off.length && v.off.every(Boolean), "확인 없이 보낼 수 있음: " + JSON.stringify(v));
  }
  noErrors("넘기기");
});

await test(14, "보고 블록에만 있는 답도 넘기기 · 넘길 업무가 둘이면 고르지 않음 · 기준을 다 채운 일에 같은 방 링크 하나", async () => {
  await home("#work/pw/t/" + encN); await waitFor(dockOn, 6000); await waitF(`document.querySelector("[data-pw-hand]")`, 12000, "넘기기 단추");
  const rep = "\x60\x60\x60report\n" + JSON.stringify({ say: "블록 안에만 있는 답" }) + "\n\x60\x60\x60";
  await ev(`__fakeRemoteSet("chat/s90", Object.assign({}, __SEED["chat/s90"], { updatedAt: new Date().toISOString(), turns: [{ role: "user", content: "물음" }, { role: "assistant", content: ${JSON.stringify(rep)} }] })), 1`);
  await waitF(`/1마디|2마디/.test(document.querySelector("#wt-msgs .pw-home").textContent) && !/홈에서 답한/.test(document.querySelector("#wt-msgs .pw-home").textContent)`, 8000, "바뀐 앞 대화");
  await waitF(`document.querySelector("[data-pw-hand]")`, 4000, "블록 답 넘기기"); await F(`document.querySelector("[data-pw-hand]").click(), 1`);
  await waitFor(`(document.getElementById("ops-n-r-task") || {}).value === "Brainy와 정한 것: 블록 안에만 있는 답"`, 6000, "블록 답이 r-task 칸에");
  await ev(`(() => { const b = JSON.parse(JSON.stringify(__SEED["ops.board/main"])); b.items.push(Object.assign({}, b.items.find(x => x.id === "r-task"), { id: "r-task2" })); b.updatedAt = Date.now(); __fakeRemoteSet("ops.board/main", b); return 1; })()`);
  await waitFor(`BR_ROOM.canHand(${JSON.stringify(N)}) === false`, 6000, "업무가 둘이면 넘기기 없음");
  await home("#work/tasks"); await waitFor(`document.querySelector('.tk-h[data-k="${FIN}"]')`, 6000); await ev(`document.querySelector('.tk-h[data-k="${FIN}"]').click(), 1`);
  await waitFor(`document.querySelector(".tk.open .tb-fin") && document.querySelector(".tk.open .tk-chatb")`, 6000, "다 채운 일");
  ok((await ev(`document.querySelectorAll('.tk.open a[href="#work/pw/t/${encodeURIComponent(FIN)}"]').length`)) === 1, "같은 방 링크가 둘");
  noErrors("넘기기 둘째");
});

const bad = results.filter(r => r[1] !== "통과");
console.log(bad.length ? `\n실패 ${bad.length} / ${results.length}` : `\n모두 통과 ${results.length}/${results.length}`);
chrome.close(); server.close();
process.exit(bad.length ? 1 : 0);
