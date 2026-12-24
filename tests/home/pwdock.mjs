#!/usr/bin/env node
/* Brainy 홈 프로젝트 탭 안 「🛠 작업실」 회귀 시험 (2026-12-24 동욱 「프로젝트 작업실과 브레이니홈을 그냥 합쳐도 되겠는데 그냥 브레이니홈의 탭에서 일할수 있게 합쳐」).
   조립한 home/ · pw/ 를 머리 없는 Chrome 으로 연다. 서버(Supabase)는 가짜(tests/px/fake-supabase.js — 이 창 localStorage, 홈과 틀 안 작업실이 같이 씀) · 바깥 연결 막음 · 꾸민 자료만.
   돌리기: python3 build.py && node tests/home/pwdock.mjs   (한 가지만: node tests/home/pwdock.mjs 3)
   1 「🛠 작업실」 칸 — 프로젝트 탭 보기 줄에서 바로 · 홈 탭 그대로 · 틀 안은 작업실 본문만(따로 쓰던 머리 링크 · 아래 탭 줄 · 동기화 · ✦ · 이동 단추 숨김) · 앱 모음 타일도 탭 안으로
   2 홈에서 태스크 고르면 그 태스크 작업실로(같은 홈 안 · 기록 한 칸) · 허브 자세히 → 그 프로젝트 · 광고 실습 과는 예외(광고 실습 그 과로)
   3 작업실 안에서 움직임 → 홈 주소가 따라감(기록 한 칸씩) · 뒤로 · 앞으로가 한 걸음씩 두 주소를 같이 되돌림
   4 다른 탭 · 보기 다녀와도 틀을 다시 불러오지 않음 — 쓰던 대화 초안 · 작업실 화면 그대로
   5 직접 주소 #work/pw/t · p · b 로 바로 · 옛 작업실 주소(../pw/#t/…)는 같은 자리의 홈 탭으로 넘김(기록 안 늘림) · ?solo=1 은 예전처럼 혼자
   6 틀 안 「오늘에 담기 →」 · 「홈에서 오늘 하루 보기 →」는 같은 홈 안 그 칸으로(새 창 아님) → 뒤로 오면 작업실 그대로 · 틀 안 광고 과 주소는 홈 창째 광고 실습으로
   7 폰 390×844 · 320 — 틀이 보기 줄 아래부터 아래 탭 줄 위까지 · 보내기 단추가 화면 안이고 아무것도 안 덮음 · 가로 넘침 없음 · 1280 도 넘침 없음 */
import http from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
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
const iso = (ms = 0) => new Date(Date.now() + ms).toISOString();
const SEED = Object.assign({}, BASE_SEED, {
  "pw.data/main": { updatedAt: iso(), projects: [{ name: PJ, tier: "핵심", about: "꾸민 소개" }], today: { date: "", plan: [] }, tasks: [
    { key: "k1", name: AD, project: PJ, status: "할일", ad: "C1", crit: [], log: [] },
    { key: "k3", name: N, project: "", status: "할일", crit: [{ box: 1, t: "꾸민 기준 하나", done: false }], log: ["꾸민 로그"], why: "꾸민 이유", next: "꾸민 다음" },
    { key: "k4", name: "하위 일 하나", project: PJ, status: "진행", crit: [{ box: 1, t: "꾸민 기준", done: false }], log: [], why: "꾸민 이유 둘" }
  ] },
  "pw.data/media": { works: {} },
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
  await home("#today");
  const tile = await ev(`(() => { const a = [...document.querySelectorAll("#my-apps a.appi")].find(a => /프로젝트 작업실/.test(a.textContent)); return a ? a.getAttribute("href") : ""; })()`);
  ok(tile === "#work/pw", "앱 모음 「프로젝트 작업실」 타일이 탭 안 작업실이 아님: " + tile);
  await ev(`location.hash = "#work", 1`); await waitFor(`document.querySelector('.wseg [data-v="#work/pw"]')`, 8000, "보기 줄 🛠 작업실 단추");
  const h0 = await ev(`history.length`);
  await ev(`document.querySelector('.wseg [data-v="#work/pw"]').click(), 1`);
  await waitFor(dockOn, 6000, "작업실 틀 보임");
  await waitF(`document.readyState === "complete" && !document.getElementById("view-today").hidden`, 12000, "작업실 오늘 화면");
  ok((await ev(`location.hash`)) === "#work/pw", "홈 주소: " + (await ev(`location.hash`)));
  ok((await ev(`history.length`)) === h0 + 1, "기록이 한 칸이 아님: " + h0 + " → " + (await ev(`history.length`)));
  ok(await ev(`document.getElementById("tab-work").getAttribute("aria-selected") === "true"`), "아래 탭 「프로젝트」가 선택되지 않음");
  ok(await ev(`document.querySelector('.wseg [data-v="#work/pw"]').getAttribute("aria-pressed") === "true"`), "보기 줄 🛠 작업실이 눌린 표시 아님");
  ok(await ev(`!document.getElementById("my-apps")`), "작업실 칸에 앱 모음이 같이 그려짐");
  ok(await F(`document.documentElement.classList.contains("embed")`), "틀 안 작업실이 embed 모양이 아님");
  for (const sel of ["#tabbar", ".top .links", "#bsync", "#bc-fab", "#bc-top", ".anav", "#anav-mini"]) ok(await F(hidden(sel)), "틀 안에 홈과 겹치는 " + sel + " 가 보임");
  ok(await F(`!!document.querySelector(".views a#tab-p") && document.querySelector(".views").getClientRects().length > 0`), "작업실 안 화면 전환(오늘 · 프로젝트)이 안 보임");
  ok((await ev(`document.documentElement.scrollWidth <= innerWidth + 1`)) && (await F(`document.documentElement.scrollWidth <= innerWidth + 1`)), "가로 넘침");
  noErrors("작업실 칸");
});

await test(2, "홈에서 태스크 고르면 그 태스크 작업실로 · 허브 자세히 → 그 프로젝트 · 광고 과는 광고 실습 그 과로", async () => {
  await home("#work/tasks");
  await waitFor(`[...document.querySelectorAll('#app a[href^="#work/pw/t/"]')].length`, 8000, "작업실로 가는 태스크 링크");
  const hrefs = await ev(`[...document.querySelectorAll('#app a[href]')].map(a => a.getAttribute("href")).filter(h => /pw/.test(h))`);
  ok(!hrefs.some(h => /\.\.\/pw\//.test(h)), "따로 여는 ../pw/ 링크가 남음: " + hrefs.filter(h => /\.\.\/pw\//.test(h)).slice(0, 3).join(" "));
  ok(hrefs.includes("#work/pw/t/" + encN), "「" + N + "」 작업실 링크 없음: " + hrefs.slice(0, 6).join(" "));
  const adHref = await ev(`(() => { const a = [...document.querySelectorAll('#app a[href]')].find(a => /\\.\\.\\/ad\\/#book\\/C1/.test(a.getAttribute("href"))); return a ? a.getAttribute("href") : ""; })()`);
  ok(adHref === "../ad/#book/C1", "광고 과 태스크가 광고 실습 그 과가 아님: " + adHref);
  const h0 = await ev(`history.length`);
  await ev(`[...document.querySelectorAll('#app a[href="#work/pw/t/${encN}"]')][0].click(), 1`);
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
  await ev(`document.getElementById("tab-today").click(), 1`); await waitFor(`document.body.getAttribute("data-tab") === "today"`, 4000, "오늘 탭");
  ok(!(await ev(dockOn)), "오늘 탭에서 틀이 보임");
  ok(await ev(`!!document.querySelector("#pw-dock iframe")`), "다른 탭으로 가며 틀을 지움(다시 불러오게 됨)");
  await ev(`location.hash = "#work/tasks", 1`); await waitFor(`location.hash === "#work/tasks" && document.querySelector(".wseg")`, 4000, "모든 태스크");
  ok(!(await ev(dockOn)), "모든 태스크에서 틀이 보임");
  await ev(`history.back(), 1`); await ev(`history.back(), 1`);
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

await test(6, "틀 안 「오늘에 담기 →」 · 「홈에서 오늘 하루 보기 →」는 홈 안 그 칸으로 · 광고 과 주소는 광고 실습으로", async () => {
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
  /* 광고 과 — 틀 안 주소로 와도 홈 창째 광고 실습 그 과로(혼자 연 작업실과 같은 뜻) */
  await ev(`location.hash = "#work/pw/t/${encodeURIComponent(AD)}", 1`);
  await waitFor(`location.pathname.startsWith("/ad/")`, 10000, "광고 실습으로 넘어감");
  ok((await ev(`location.hash`)) === "#book/C1", "광고 실습 과 주소: " + (await ev(`location.hash`)));
  noErrors("홈으로 가는 링크");
});

await test(7, "폰 390×844 · 320 · 1280 — 틀이 보기 줄 아래 ~ 아래 탭 줄 위 · 보내기 단추 보이고 안 가림 · 넘침 없음", async () => {
  for (const w of [390, 320, 1280]) {
    await home("#work/pw/t/" + encN, w);
    await waitFor(dockOn, 6000); await waitF(taskOpen, 12000, w + " 작업실 태스크"); await sleep(500);
    const m = await ev(`(() => { const d = document.getElementById("pw-dock").getBoundingClientRect(), s = document.querySelector(innerWidth > 760 ? ".pw-head .wseg" : "#app .anav-line").getBoundingClientRect(), tb = document.querySelector("nav.tabs"), t = tb.getClientRects().length ? tb.getBoundingClientRect() : { top: innerHeight };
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
    ok(m.msgs >= (w < 700 ? 330 : 320), `${w} 대화 목록이 너무 낮음 ${m.msgs}px`);
    noErrors(String(w));
  }
  /* 작업실 오늘 화면으로 — 작업 모드가 풀려 아래 탭 줄 · 보기 줄이 돌아오고 틀은 탭 줄 위까지 */
  await F(`document.getElementById("tab-today").click(), 1`);
  await waitFor(`location.hash === "#work/pw" && !document.body.classList.contains("pwwork")`, 4000, "작업 모드 풀림");
  await sleep(150);
  const n = await ev(`(() => { const t = document.querySelector("nav.tabs").getBoundingClientRect(), d = document.getElementById("pw-dock").getBoundingClientRect(); return { tab: Math.round(t.top), vis: getComputedStyle(document.querySelector("nav.tabs")).display !== "none", dBot: Math.round(d.bottom), seg: !!document.querySelector(".pw-head .wseg").getClientRects().length }; })()`);
  ok(n.vis && n.seg && n.dBot <= n.tab + 1 && n.tab - n.dBot <= 16, "오늘 화면인데 탭 줄 · 보기 줄 · 틀 높이가 안 돌아옴 " + JSON.stringify(n));
});

const bad = results.filter(r => r[1] !== "통과");
console.log(bad.length ? `\n실패 ${bad.length} / ${results.length}` : `\n모두 통과 ${results.length}/${results.length}`);
chrome.close(); server.close();
process.exit(bad.length ? 1 : 0);
