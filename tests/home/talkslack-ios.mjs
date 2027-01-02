#!/usr/bin/env node
/* 📱 아이폰 · 아이패드에서 업무 대화 Slack 단추 (2026-12-29 — 아이폰에서 누르면 방이 안 열림) — 꾸민 자료 · 가짜 서버 · 모의 iPhone(사용자 표시 · 터치)만.
   실제 아이폰 입력 · Slack 앱 실행 · 실제 계정 전송은 하지 않는다(누름은 끝에서 기본 동작을 막고 그때의 href · target 만 본다). 돌리기: python3 build.py && node tests/home/talkslack-ios.mjs [번호]
   1 맥 · 웹(1280) — 예전 그대로: app.slack.com · 원글 주소 · 새 탭
   2 아이폰 390 — 채널 단추는 slack://channel?team=&id= 직접 앵커(새 창 · window.open 없음) · 옆 「웹」 · 원글은 검증된 원글 주소 그대로 새 창 없이(전역 새 탭 처리 뗌) · 「앱 채널」 · 「주소 복사」(실패하면 주소 보임)
   3 아이폰 390 · 320 — /client/ 방 링크가 여럿이어도 가로 넘침 없음 · 누를 곳 44 · 프로젝트 방 · 태스크 세부 길
   4 아이패드 데스크톱 모드(맥 사용자 표시 + 터치) — 아이폰과 같게
   5 홈 화면 설치형 모의 환경 — 채널과 원글을 각각 확인 */
import http from "node:http";
import { readFileSync, existsSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";
import { SEED as HOME_SEED } from "./fixtures.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const ONLY = process.argv[2] || "", ONLYS = ONLY.split(","), SHOTS = process.env.SHOTS || "";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const server = http.createServer((q, s) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  if (p === "/__blank") { s.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" }); s.end("<!doctype html><title>blank</title>"); return; }
  const f = join(ROOT, p);
  if (!f.startsWith(ROOT + "/") || !existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream", "cache-control": "no-store" }); s.end(readFileSync(f));
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const HOME = Object.assign({}, HOME_SEED, {
  "ops.board/main": { version: 1, updatedAt: Date.now() - 30000, paused: false, acks: {}, caps: [], items: [
    { id: "d1", title: "어디에도 없는 일", project: "", kind: "task", state: "review", step: "꾸민 단계", reason: "", href: "", rev: "rd1", summary: "", text: "", updatedAt: Date.now() - 60000, flow: { t: "어디에도 없는 일", kind: "security", why: "꾸민 보안 판단", next: "" } }] }
});

const chrome = await launch({ width: 1280, height: 900 });
const P = await openPage(chrome.port);
let logs = [];
P.on("Runtime.consoleAPICalled", e => { if (e.type === "error") logs.push(e.args.map(a => a.value || a.description || "").join(" ")); });
P.on("Runtime.exceptionThrown", e => logs.push("예외: " + (e.exceptionDetails.exception && e.exceptionDetails.exception.description || e.exceptionDetails.text)));
P.on("Page.javascriptDialogOpening", () => P.send("Page.handleJavaScriptDialog", { accept: true }).catch(() => {}));
P.on("Fetch.requestPaused", e => {
  const u = e.request.url;
  if (/supabase(\.min)?\.js/.test(u)) P.send("Fetch.fulfillRequest", { requestId: e.requestId, responseCode: 200, responseHeaders: [{ name: "content-type", value: "text/javascript" }], body: Buffer.from(FAKE).toString("base64") }).catch(() => {});
  else if (u.startsWith(BASE)) P.send("Fetch.continueRequest", { requestId: e.requestId }).catch(() => {});
  else P.send("Fetch.failRequest", { requestId: e.requestId, errorReason: "BlockedByClient" }).catch(() => {});   /* Slack · 바깥 주소는 하나도 안 나감 */
});
await P.send("Page.enable"); await P.send("Runtime.enable");
await P.send("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
await P.send("Emulation.setFocusEmulationEnabled", { enabled: true }).catch(() => {});
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = ${JSON.stringify(HOME)}; window.confirm = function () { return true; };
  try { const pt = JSON.parse(sessionStorage.getItem("__seedPatch") || "null"); if (pt) Object.keys(pt).forEach(k => { window.__SEED[k] = pt[k]; }); } catch (e) {}` });
const DESK_UA = (await P.send("Browser.getVersion")).userAgent;
const IPHONE_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1";
const IPAD_DESK_UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15";
const ev = x => Promise.race([P.evaluate(x), sleep(15000).then(() => { throw new Error("페이지가 15초 넘게 멈춤"); })]);
async function waitFor(expr, ms = 10000, what = expr) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`)) return; } catch (e) {} await sleep(80); }
  throw new Error("기다려도 안 됨: " + what);
}
/* 기기 — desk(맥 · 웹) | iphone | ipad(맥 사용자 표시 + 터치 5) */
async function device(kind, w) {
  const ua = kind === "iphone" ? IPHONE_UA : kind === "ipad" ? IPAD_DESK_UA : DESK_UA, touch = kind !== "desk";
  await P.send("Emulation.setUserAgentOverride", { userAgent: ua, platform: kind === "iphone" ? "iPhone" : "MacIntel" });
  await P.send("Emulation.setDeviceMetricsOverride", { width: w, height: w < 700 ? 844 : 900, deviceScaleFactor: 1, mobile: kind === "iphone" });
  await P.send("Emulation.setTouchEmulationEnabled", touch ? { enabled: true, maxTouchPoints: 5 } : { enabled: false });
}
let PATCH = null;
async function fresh() { await P.send("Page.navigate", { url: BASE + "/__blank" }); await sleep(150); await ev(`localStorage.clear(), sessionStorage.clear(), indexedDB.deleteDatabase("brainy-cache"), ${PATCH ? `sessionStorage.setItem("__seedPatch", ${JSON.stringify(JSON.stringify(PATCH))}),` : ""} true`); await sleep(100); }
async function hub(hash = "#work/talk") {
  await fresh(); await P.send("Page.navigate", { url: BASE + "/home/index.html" + hash }); await sleep(200);
  await waitFor(`document.querySelector(".th-app") && document.getElementById("th-list") && /어디에도 없는 일/.test(document.getElementById("th-list").textContent) && document.getElementById("th-room") && !/찾는 중/.test(document.getElementById("th-room").textContent)`, 12000, "업무 대화 화면");
  await sleep(250);
}
const click = sel => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.scrollIntoView({ block: "center" }); e.click(); return true; })()`);
const ok = (c, m) => { if (!c) throw new Error(m); };
async function shot(name) { if (!SHOTS) return; mkdirSync(SHOTS, { recursive: true }); const r = await P.send("Page.captureScreenshot", { format: "png" }); writeFileSync(join(SHOTS, name + ".png"), Buffer.from(r.data, "base64")); }
const results = [];
async function test(no, name, fn) {
  if (ONLY && !ONLYS.includes(String(no))) return;
  const t0 = Date.now(); logs = [];
  try { await fn(); if (logs.length) throw new Error("콘솔 오류: " + logs.slice(0, 4).join(" / ")); results.push([no, name, "통과", Date.now() - t0]); console.log(`✓ ${no}. ${name}`); }
  catch (e) { results.push([no, name, "실패: " + e.message, Date.now() - t0]); console.log(`✗ ${no}. ${name}\n   ${e.message}${logs.length ? "\n   콘솔: " + logs.slice(0, 5).join(" / ") : ""}`); }
  finally { PATCH = null; }
}
const rowOf = n => `[...document.querySelectorAll("#th-list .th-row")].find(r => !r.classList.contains("th-also") && r.querySelector(".th-t").textContent.trim() === ${JSON.stringify(n)})`;
const wkOf = n => ev(`${rowOf(n)}.getAttribute("data-wk")`);
async function toList() { if (await ev(`document.querySelector(".th-app").getAttribute("data-pane") === "room" && !!document.querySelector(".th-tolist") && !!document.querySelector(".th-tolist").getClientRects().length`)) { await click(".th-tolist"); await sleep(200); } }
async function pick(n) {
  await toList();
  const ok1 = await ev(`(() => { const r = ${rowOf(n)}; if (!r) return false; r.scrollIntoView({ block: "center" }); r.click(); return true; })()`); ok(ok1, "줄 없음: " + n);
  await waitFor(`document.querySelector("#th-room .th-tt") && document.querySelector("#th-room .th-tt").textContent.trim() === ${JSON.stringify(n)} && /^#work[/]talk[/]id[/]wk-[0-9a-f]{8}$/.test(location.hash)`, 6000, "고른 일 방: " + n);
  await sleep(250);
}
/* 누름 — 끝(window 거품)에서 그때의 href · target · 앱이 막았는지만 적고 기본 동작은 막는다(실제로 Slack 을 열지 않음). window.open · 타이머 수도 센다 */
const probe = sel => ev(`(() => {
  const a = document.querySelector(${JSON.stringify(sel)}); if (!a) return null;
  let rec = null, opened = 0, timers = 0; const wo = window.open, st = window.setTimeout;
  window.open = function () { opened++; return null; }; window.setTimeout = function () { timers++; return st.apply(window, arguments); };
  const end = e => { rec = { href: a.getAttribute("href"), target: a.getAttribute("target"), appPrevented: e.defaultPrevented }; e.preventDefault(); };
  window.addEventListener("click", end, { once: true });
  a.scrollIntoView({ block: "center" }); a.click();
  window.open = wo; window.setTimeout = st;
  return Object.assign(rec || {}, { opened, timers });
})()`);
const PJ = "다 프로젝트 따로", PG = "가 프로젝트 큰 방향", enc = encodeURIComponent;
const LONG = "꾸민 아주 긴 이름의 글 채널 — 폰에서 줄이 넘치는지 보는 방 이름";
async function seed() {
  await device("desk", 1280); await hub();
  const wk = await wkOf("따로 콘텐츠 대본 쓰기"), wkA = await wkOf("광고 세트 만들기");
  return { wk, wkA, patch: { "marks/talkSlack": { team: "TFAKE00001", channel: "CFAKE00001", domain: "fake-co.slack.com", rooms: { script: "CFAKE00002" },
    projects: { [PJ]: { channel: "CFAKE00010", rooms: { script: "CFAKE00011" }, spaces: { video: { label: "꾸민 영상 채널", channel: "CFAKE00012" }, blog: { label: LONG, channel: "CFAKE00013" }, shorts: { label: "꾸민 짧은 영상", channel: "CFAKE00014" } } },
      [PG]: { channel: "CFAKE00020", spaces: { brand: { label: "꾸민 브랜드 방", channel: "CFAKE00021" } } } },
    bindings: { [wk]: { channel: "CFAKE00011", ts: "1234567890.000001", project: PJ, title: "T-따로 콘텐츠 대본 쓰기" } },
    routes: { [wkA]: { project: PG, title: "T-광고 세트 만들기", space: "brand", related: [{ project: PJ, space: "video" }, { project: PJ, space: "blog" }, { project: PJ, space: "shorts" }, { project: PJ, space: "" }] } } } } };
}
const POST = "https://fake-co.slack.com/archives/CFAKE00011/p1234567890000001", APP = ch => "slack://channel?team=TFAKE00001&id=" + ch, WEB = ch => "https://app.slack.com/client/TFAKE00001/" + ch;
const slackA = `[...document.querySelectorAll("#th-room a.th-slack")].map(a => [a.getAttribute("href"), a.getAttribute("target"), a.getAttribute("data-level")])`;

await test(1, "맥 · 웹 1280 — 예전 그대로(app.slack.com · 원글 주소 · 새 탭) · 아이폰 묶음 없음", async () => {
  const S0 = await seed(); PATCH = S0.patch; await device("desk", 1280); await hub();
  await pick("따로 콘텐츠 대본 쓰기");
  const post = await ev(slackA); ok(post.length >= 1 && post.every(x => JSON.stringify(x) === JSON.stringify([POST, "_blank", "post"])), "원글(이어갈 곳 · 더보기 모두 같은 글): " + JSON.stringify(post));
  await pick("광고 세트 만들기");
  const a = await ev(slackA);
  ok(JSON.stringify(a) === JSON.stringify([[WEB("CFAKE00021"), "_blank", "space"], [WEB("CFAKE00012"), "_blank", "related"], [WEB("CFAKE00013"), "_blank", "related"], [WEB("CFAKE00014"), "_blank", "related"], [WEB("CFAKE00010"), "_blank", "related"]]), "방 링크: " + JSON.stringify(a));
  ok(!(await ev(`document.querySelector(".th-slk, [data-thsl], [href^='slack:']")`)), "맥 · 웹에 앱 링크가 생김");
});

await test(2, "아이폰 390 — 채널은 slack:// 직접 앵커(새 창 · window.open · 타이머 없음) · 웹 대체 · 원글은 그 주소 그대로 새 창 없이 · 앱 채널 · 주소 복사", async () => {
  const S0 = await seed(); PATCH = S0.patch; await device("iphone", 390); await hub();
  ok(await ev(`TSLACK.isIOS(navigator)`), "모의 아이폰 판별");
  await pick("광고 세트 만들기");
  const a = await ev(slackA);
  ok(JSON.stringify(a) === JSON.stringify([[APP("CFAKE00021"), null, "space"], [APP("CFAKE00012"), null, "related"], [APP("CFAKE00013"), null, "related"], [APP("CFAKE00014"), null, "related"], [APP("CFAKE00010"), null, "related"]]), "앱 링크: " + JSON.stringify(a));
  const webs = await ev(`[...document.querySelectorAll("#th-room .th-slk a[data-thsl=web]")].map(a => [a.getAttribute("href"), a.getAttribute("target"), a.textContent])`);
  ok(JSON.stringify(webs) === JSON.stringify(["CFAKE00021", "CFAKE00012", "CFAKE00013", "CFAKE00014", "CFAKE00010"].map(c => [WEB(c), "_blank", "웹"])), "웹 대체: " + JSON.stringify(webs));
  let r = await probe("#th-room .th-slk a.th-slack");
  ok(r && r.href === APP("CFAKE00021") && r.target === null && !r.appPrevented && r.opened === 0 && r.timers === 0, "채널 누름: " + JSON.stringify(r));
  r = await probe('#th-room .th-slk a.th-slack[data-level="related"]');
  ok(r && r.href === APP("CFAKE00012") && r.target === null && !r.appPrevented && r.opened === 0, "관련 방 누름: " + JSON.stringify(r));
  /* 원글 — 검증된 원글 주소 그대로 · 전역 새 탭 처리(home-tabs.js)가 붙인 target 을 뗌 */
  await pick("따로 콘텐츠 대본 쓰기");
  const g = await ev(`[...document.querySelectorAll("#th-room .th-slk")].map(s => [...s.querySelectorAll("a, button")].map(x => [x.tagName, x.getAttribute("href") || x.getAttribute("data-thsl-copy"), x.getAttribute("target"), x.textContent]))`);
  ok(JSON.stringify(g) === JSON.stringify([[["A", POST, null, "💬 Slack 원글(이 일)"], ["A", APP("CFAKE00011"), null, "앱 채널"], ["BUTTON", POST, null, "주소 복사"]]]), "원글 묶음: " + JSON.stringify(g));
  const tabsGlobal = await ev(`(() => { const a = document.createElement("a"); a.href = "https://example.invalid/x"; document.body.appendChild(a); let t = null; const end = e => { t = a.getAttribute("target"); e.preventDefault(); }; window.addEventListener("click", end, { once: true }); a.click(); a.remove(); return t; })()`);
  ok(tabsGlobal === "_blank", "전역 새 탭 처리 확인(바깥 https 에 _blank): " + tabsGlobal);
  r = await probe('#th-room .th-slk a[data-thsl="post"]');
  ok(r && r.href === POST && r.target === null && !r.appPrevented && r.opened === 0 && r.timers === 0, "원글 누름은 새 창 없이: " + JSON.stringify(r));
  r = await probe('#th-room .th-slk a[data-thsl="app"]');
  ok(r && r.href === APP("CFAKE00011") && r.target === null && !r.appPrevented, "앱 채널 누름: " + JSON.stringify(r));
  /* 주소 복사 — 원글 주소만 · 실패하면 길게 눌러 복사할 주소 */
  await ev(`(Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: t => { window.__clip = t; return Promise.resolve(); } } }), 1)`);
  await click('#th-room [data-thsl-copy]'); await sleep(150);
  ok(await ev("window.__clip") === POST && /원글 주소를 복사했어요/.test(await ev(`document.querySelector("#th-room .th-slk-msg").textContent`)), "복사: " + await ev("window.__clip"));
  await ev(`(Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: t => Promise.reject(new Error("막힘")) } }), 1)`);
  await click('#th-room [data-thsl-copy]'); await sleep(150);
  ok(await ev(`(document.querySelector("#th-room .th-slk-msg code") || {}).textContent`) === POST, "실패 시 주소 보임");
  await ev(`(Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: () => new Promise(() => {}) } }), 1)`);
  await click('#th-room [data-thsl-copy]');
  ok(await ev(`document.querySelector("#th-room .th-slk-msg code").textContent`) === POST, "복사 응답이 없어도 원글 주소 표시");
  /* 꾸민 주소로 바꿔 놓은 단추 — 확인 안 된 주소는 복사하지 않음 */
  await ev(`document.querySelector('#th-room [data-thsl-copy]').setAttribute("data-thsl-copy", "https://fake-co.slack.com/archives/CFAKE00011/p1234567890000009")`);
  await ev(`(Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: t => { window.__clip2 = t; return Promise.resolve(); } } }), 1)`);
  await click('#th-room [data-thsl-copy]'); await sleep(150);
  ok(!(await ev("window.__clip2")) && /복사하지 않았어요/.test(await ev(`document.querySelector("#th-room .th-slk-msg").textContent`)), "확인 안 된 주소 복사함");
  ok(await ev(`Object.keys(window.__fakeDocs()).every(k => !/slack/i.test(k) || k === "marks/talkSlack")`), "Slack 쪽 문서가 생김");
  await shot("ios-390-post");
});

await test(3, "아이폰 390 · 320 — 방 링크 다섯 묶음도 가로 넘침 없음 · 누를 곳 44 · 프로젝트 방 · 태스크 세부", async () => {
  const S0 = await seed(); PATCH = S0.patch;
  for (const w of [390, 320]) {
    await device("iphone", w); await hub();
    await pick("광고 세트 만들기");
    await ev('document.querySelector("#th-room .th-more").open = true'); await sleep(150);
    ok(await ev(`document.querySelectorAll("#th-room .th-slk").length`) === 5, w + " 묶음 수");
    ok(await ev(`document.documentElement.scrollWidth <= innerWidth + 1`), w + " 화면 넘침: " + await ev(`document.documentElement.scrollWidth`));
    const out = await ev(`[...document.querySelectorAll("#th-room .th-slk, #th-room .th-slk > *")].filter(x => x.getClientRects().length).map(x => x.getBoundingClientRect()).filter(r => r.left < -1 || r.right > innerWidth + 1).length`);
    ok(out === 0, w + " 화면 밖 단추 " + out);
    const rows = await ev(`[...document.querySelectorAll("#th-room .th-go")].filter(g => g.querySelector(".th-slk")).map(g => g.scrollWidth - g.clientWidth)`);
    ok(rows.every(d => d <= 1), w + " 줄 안 옆 밀림: " + rows);
    const small = await ev(`[...document.querySelectorAll("#th-room .th-slk > a, #th-room .th-slk > button")].filter(b => b.getClientRects().length).map(b => b.getBoundingClientRect()).filter(r => r.height < 43.5 || r.width < 43.5).length`);
    ok(small === 0, w + " 작은 누를 곳 " + small);
    ok(await ev(`[...document.querySelectorAll('#th-room .th-slk[data-kind="channel"]')].every(g => {
      const a = g.querySelector('a.th-slack').getBoundingClientRect(), b = g.querySelector('a[data-thsl="web"]').getBoundingClientRect();
      return a.right <= b.left && a.top < b.bottom && b.top < a.bottom;
    })`), w + " 채널과 웹 단추를 한 줄로");
    await shot("ios-" + w + "-rooms");
    /* 프로젝트 방 — 입구 큰 단추도 앱 링크(primary 유지) */
    await ev(`location.hash = "#work/talk/" + ${JSON.stringify(enc(PJ))}`); await waitFor(`document.querySelector('#th-room.th-phome[data-proj="${PJ}"]:not([data-kind])')`, 5000, "프로젝트 방"); await sleep(250);
    if (await ev(`document.querySelector(".th-app").getAttribute("data-pane") === "list"`)) { await click(".th-toroom"); await sleep(200); }
    ok(await ev(`document.querySelector("#th-room .th-pc a.th-slack.primary").getAttribute("href")`) === APP("CFAKE00010"), w + " 프로젝트 방 입구");
    ok(await ev(`[...document.querySelectorAll('#th-room .th-sp1 a.th-slack')].map(a => a.getAttribute("href")).join(" ")`) === [APP("CFAKE00012"), APP("CFAKE00013"), APP("CFAKE00014")].join(" "), w + " 소속 방 링크");
    ok(await ev(`document.documentElement.scrollWidth <= innerWidth + 1`), w + " 프로젝트 방 넘침");
    const small2 = await ev(`[...document.querySelectorAll("#th-room .th-slk > a, #th-room .th-slk > button")].filter(b => b.getClientRects().length).map(b => b.getBoundingClientRect()).filter(r => r.height < 43.5 || r.width < 43.5).length`);
    ok(small2 === 0, w + " 프로젝트 방 작은 누를 곳 " + small2);
    await shot("ios-" + w + "-proj");
  }
  /* 다른 길 — 태스크 세부 대화 칸(.tt-sl)도 같은 원글 묶음 */
  await ev(`location.hash = "#work/tasks"`);
  await waitFor(`[...document.querySelectorAll('.tk.tk-c')].some(t => /따로 콘텐츠 대본 쓰기/.test(t.textContent))`, 6000, "태스크 목록");
  await ev(`(() => { const t = [...document.querySelectorAll('.tk.tk-c')].find(t => /따로 콘텐츠 대본 쓰기/.test(t.textContent)); if (!t.classList.contains("open")) t.querySelector(".tk-h").click(); return 1; })()`);
  await waitFor(`document.querySelector('.tk.tk-c.open .tt-sl .th-slk a.th-slack')`, 6000, "태스크 세부 Slack");
  ok(await ev(`document.querySelector('.tk.tk-c.open .tt-sl a.th-slack').getAttribute("href")`) === POST && await ev(`document.querySelector('.tk.tk-c.open .tt-sl a[data-thsl=app]').getAttribute("href")`) === APP("CFAKE00011"), "세부 원글 · 앱 채널");
  ok(await ev(`document.documentElement.scrollWidth <= innerWidth + 1`), "세부 넘침");
});

await test(4, "아이패드 데스크톱 모드(맥 사용자 표시 + 터치) — 아이폰과 같은 앱 링크", async () => {
  const S0 = await seed(); PATCH = S0.patch; await device("ipad", 1024); await hub();
  ok(await ev(`TSLACK.isIOS(navigator)`), "터치 맥 판별");
  await pick("광고 세트 만들기");
  const r = await probe("#th-room .th-slk a.th-slack");
  ok(r && r.href === APP("CFAKE00021") && r.target === null && r.opened === 0, "아이패드 누름: " + JSON.stringify(r));
});

await test(5, "홈 화면 설치형 모의 환경 — 채널은 앱으로, 원글은 글 주소로", async () => {
  const S0 = await seed(); PATCH = S0.patch;
  const { identifier } = await P.send("Page.addScriptToEvaluateOnNewDocument", {
    source: 'Object.defineProperty(navigator, "standalone", { configurable: true, value: true });'
  });
  try {
    await device("iphone", 390); await hub();
    ok(await ev("navigator.standalone === true"), "홈 화면 모의 조건");
    await pick("광고 세트 만들기");
    const app = await probe('#th-room .th-slk a.th-slack');
    ok(app && app.href === APP("CFAKE00021") && !app.target && !app.appPrevented && !app.opened, "앱 채널 직접 열기");
    const web = await probe('#th-room .th-slk a[data-thsl="web"]');
    ok(web && web.href === WEB("CFAKE00021") && !web.appPrevented, "웹 대체 경로");
    await pick("따로 콘텐츠 대본 쓰기");
    const post = await probe('#th-room .th-slk a[data-thsl="post"]');
    ok(post && post.href === POST && !post.target && !post.appPrevented && !post.opened, "원글 직접 열기");
  } finally {
    await P.send("Page.removeScriptToEvaluateOnNewDocument", { identifier });
  }
});

await test(6, "팀 후보 → 기존 일 검토 · 음성으로 적은 내용의 팀 / 개인 인계 구분", async () => {
  const S0=await seed(), cfg=S0.patch["marks/talkSlack"], room="https://claude.ai/duet/chan_FAKEROOM1234";
  cfg.duet={rooms:{script:room},byWork:{[S0.wk]:{title:"따로 콘텐츠 대본 쓰기",project:PJ,room:"script"}}};
  cfg.intake={channel:"CFAKE00999",name:"업무-요청",items:[{ts:"1234567890.100000",title:"따로 콘텐츠 대본 쓰기"}]};
  PATCH=S0.patch;
  await device("iphone",320);await hub();
  await waitFor('document.querySelector(".intake-go")');
  await ev('document.querySelector(".intake").open=true');
  ok(await ev('document.querySelector(".intake-ch").href')===APP("CFAKE00999") && !await ev('document.querySelector(".intake-ch").target'),"팀방 앱 주소");
  await ev('document.querySelector(".intake-go").click()');
  await waitFor('document.querySelector("#th-nsim .th-simr")');
  ok(await ev('document.getElementById("th-nq").value')==="따로 콘텐츠 대본 쓰기","요청 제목만");
  await ev('document.querySelector("#th-nsim .th-simr").click()');
  await waitFor('document.querySelector("#th-room .relay") && document.querySelector("#wt-in")');
  await ev(`(()=>{let d=document.querySelector(".relay");d.closest(".th-more").open=true;d.open=true;
    window.__relayOpen=[]; window.open=u=>__relayOpen.push(u);
    Object.defineProperty(navigator,"clipboard",{configurable:true,value:{writeText:t=>{window.__relayCopy=t;return Promise.resolve()}}});
    let a=d.querySelector("textarea");a.value="내일 비교해 줘";a.dispatchEvent(new Event("input",{bubbles:true}));
    d.querySelector('[data-relay-act="team"]').click()})()`);
  await sleep(200);
  ok(await ev("window.__relayCopy")==="[진행] 일 "+S0.wk+"\n내일 비교해 줘", "팀용 내용 최소화");
  ok(await ev("document.documentElement.scrollWidth<=innerWidth+1"),"320에서 협업 칸 넘침");
  await ev(`(()=>{let d=document.querySelector(".relay"); for(let k of ["ctx","rec"]) d.querySelector('[data-relay-f="'+k+'"]').click(); d.querySelector('[data-relay-act="team"]').click()})()`);await sleep(150);
  const shared = await ev("window.__relayCopy");ok(shared.includes(PJ)&&shared.includes("추천")&&!shared.includes("따로 콘텐츠 대본 쓰기"),"선택한 프로젝트와 추천만 공유");
  for (let [action,url] of [["dot","https://chatgpt.com/"],["duet","https://chatgpt.com/"]])   /* 듀엣은 복사만 하고 창을 열지 않는다 — 마지막에 연 곳은 그대로 닷 */ {
    await ev(`document.querySelector('[data-relay-act="${action}"]').click()`);await sleep(150);
    ok((await ev("window.__relayOpen.at(-1)"))===url,action+" 목적지 "+await ev("JSON.stringify(window.__relayOpen)"));
    const tx=await ev("window.__relayCopy");ok(tx.includes(PJ)&&tx.includes(S0.wk)&&tx.includes("내일 비교해 줘")&&tx.includes("검수"),"개인용 기준");
  }
  ok(!await ev('document.querySelector("#wt-in").value'),"대화 입력칸을 건드림");
});
await test(7, "대화와 내 일에서 세부 조직도 · 같은 대화·초안 유지 · 검색 후 이동", async () => {
  const {wk, wkA, patch} = await seed();
  for (const [w,h] of [[430,850],[320,640],[390,844],[1280,860]]) {
    PATCH = patch;
    await device(w<700?"iphone":"desk",w);
    await P.send("Emulation.setDeviceMetricsOverride",{width:w,height:h,deviceScaleFactor:1,mobile:w<700});
    await hub("#work/talk/id/"+wkA);
    await waitFor('document.querySelector("#th-room #wt-in") && document.querySelector("#hm-org")');
    const snap = () => ev('Object.keys(__fakeDocs()).filter(k=>k.includes(".talk/")||k.startsWith("ai/")).sort().join("|")');
    const before = await snap();
    await shot("where-"+w);
    const action = '#hm-org';
    ok(await ev(`document.querySelector(".th-who").innerText.includes("광고 실습 C1 대화") && WT.cur()==="ad.talk/C1"`),"실제 과 대화");
    ok(await ev(`[...document.querySelectorAll("#th-room .th-wv,#th-room .th-who a,#th-room .th-tt")].every(el=>el.clientWidth>0 && el.scrollWidth<=el.clientWidth+1 && el.scrollHeight<=el.clientHeight+3)`),"잘리지 않는 대화 이름과 담당 "+w+await ev(`JSON.stringify([...document.querySelectorAll("#th-room .th-wv,#th-room .th-who a,#th-room .th-tt")].map(el=>[el.className,el.textContent.slice(0,20),el.clientWidth,el.scrollWidth,el.clientHeight,el.scrollHeight,getComputedStyle(el).display]))`));
    const check=await ev(`(()=>{const org=document.querySelector('#hm-org'),go=document.getElementById('wt-go');
      const hit=e=>{const b=e.getBoundingClientRect(); return e.contains(document.elementFromPoint(b.left+b.width/2,b.top+b.height/2))};
      return {width:innerWidth,overflow:document.documentElement.scrollWidth>innerWidth,org:hit(org),go:hit(go),orgH:org.getBoundingClientRect().height,goY:go.getBoundingClientRect().bottom}
    })()`);
    ok(!check.overflow && check.org && check.orgH>=(w<700?44:32) && check.go, "대화 첫 화면 "+JSON.stringify(check));
    await ev(`(()=>{const a=document.getElementById("wt-in");a.value="검수하던 초안";a.dispatchEvent(new Event("input",{bubbles:true}));document.querySelector("#hm-org").click()})()`);
    await waitFor('document.querySelector(".tho-dlg[open] .tho-row.on")',3000,"현재 위치");
    await sleep(260); await shot("org-"+w);
    const status=await ev(`(()=>{const d=document.querySelector(".tho-dlg"),s=d.querySelector(".tho-scroll");
      return {here:d.querySelector(".tho-here").innerText,current:d.querySelector('[aria-current="true"]').dataset.wk,n:d.querySelectorAll(".tho-room").length,over:s.scrollWidth>s.clientWidth+1,top:s.scrollTop}})()`);
    const geo=await ev(`(()=>{const d=document.querySelector(".tho-dlg"),r=d.getBoundingClientRect(),s=d.querySelector(".tho-scroll");
      return {top:Math.round(r.top),bottom:Math.round(r.bottom),left:Math.round(r.left),right:Math.round(innerWidth-r.right),vh:innerHeight,scrolls:s.scrollHeight>s.clientHeight,inView:r.bottom<=innerHeight}})()`);
    ok(geo.top>=12 && geo.top<=40 && geo.bottom<=geo.vh-12 && geo.inView && geo.left>=8 && geo.right>=8 && Math.abs(geo.left-geo.right)<=1, "조직도 위쪽 여백을 두고 뜸 "+w+JSON.stringify(geo));
    ok(await ev(`getComputedStyle(document.querySelector(".tho-cur .tho-pn")).color!==getComputedStyle(document.querySelector(".tho-dlg")).backgroundColor`),"현재 프로젝트 글자색");
    ok(status.here.includes("광고 세트 만들기") && status.here.includes(PG) && status.here.includes("현재 담당") && status.current===wkA && status.n===15 && !status.over && status.top===0, "조직도 "+w+JSON.stringify(status));
    await ev('document.querySelector(".tho-row.on").click()');
    await waitFor('!document.querySelector(".tho-dlg[open]")');
    ok(await ev('document.getElementById("wt-in").value')==="검수하던 초안" && await snap()===before,"같은 일 대화·초안");
    await toList();
    await click("#hm-org");
    await waitFor('document.querySelector(".tho-dlg[open] #tho-q")');
    await ev(`(()=>{const a=document.getElementById("tho-q");a.value="따로 콘텐츠 대본";a.dispatchEvent(new Event("input",{bubbles:true}))})()`);
    ok(await ev('document.querySelectorAll(".tho-row").length')===1,"검색");
    await click(".tho-row");
    await waitFor('WT.cur()==="pw.talk/k10" && !document.querySelector(".tho-dlg[open]")',5000,"다른 원래 대화");
    ok(await ev("location.hash")==="#work/talk/id/"+wk && !await ev("document.getElementById('wt-in').value") && await snap()===before, "이동 때 혼동 또는 전송");
    await click(action); await click('[data-tho="close"]');
    ok(!await ev('document.querySelector(".tho-dlg").open'),"닫기");
    await click(action);
    await ev(`document.querySelector('.tho-row[data-wk="${wkA}"]').click()`);
    await waitFor('WT.cur()==="ad.talk/C1" && document.getElementById("wt-in").value==="검수하던 초안"',5000,"왕복 뒤 원래 대화의 초안");
    ok(await snap()===before,"조직도에서 왕복할 때 문서 변경");
  }
});
await test(8, "업무에서 프로젝트·제안 전환, 윗줄 조직도, 열기 전 도착 대화와 실제 문서 일치", async () => {
  const {wk,wkA,patch}=await seed();
  const orgBtn = '[data-act=thorg]';
  const footer = label => ev(`(()=>{const b=[...document.querySelectorAll('.tabs button')].find(b=>b.innerText.includes(${JSON.stringify(label)}));if(!b)return false;b.click();return true})()`);
  const tap = label => ev(`(()=>{const b=[...document.querySelectorAll('#sec-bar a,#sec-bar button')].find(b=>b.innerText.includes(${JSON.stringify(label)})&&b.getClientRects().length);if(!b)return false;b.click();return true})()`);
  const org = async w => {
    await click('#hm-org');
    await waitFor('document.querySelector(".tho-dlg[open] .tho-room")',3500,"윗줄 조직도");
    ok(await ev('document.querySelectorAll(".tho-room").length')===15,"조직도 전문방");
  };
  for(const [w,h] of [[390,844],[320,640],[430,932],[1280,880]]){
    PATCH=patch;await device(w<700?"iphone":"desk",w);
    await P.send("Emulation.setDeviceMetricsOverride",{width:w,height:h,deviceScaleFactor:1,mobile:w<700});
    await hub();
    const tab=await ev(`[...document.querySelectorAll(".tabs button")].map(b=>{const r=b.getBoundingClientRect();return {txt:b.innerText,h:r.height,hit:b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}})`);
    await shot("flow-list-"+w);
    ok(await ev(`(()=>{const b=document.querySelector("#sb-ops .sb-b");if(!b)return false;const before=b.outerHTML;b.hidden=false;b.textContent="⏸ 99+";const box=b.getBoundingClientRect(),a=b.parentElement.getBoundingClientRect();b.outerHTML=before;return box.width>0&&box.height>0&&box.left>=a.left&&box.right<=a.right+1})()`),w+" 맡긴 업무 멈춤·확인 수 표시");
    ok(tab.length===4 && tab.every(b=>b.h>=44&&b.hit)&&tab[0].txt.includes("업무")&&!tab.some(x=>/프로젝트|조직도/.test(x.txt)),JSON.stringify(tab));
    const origin=await ev(`document.querySelector('#th-next [data-wk="${wkA}"]')?.innerText||document.querySelector('#th-side .th-row[data-wk="${wkA}"]')?.textContent`);
    ok(origin?.includes(PG)&&origin.includes("C1")&&origin.includes("대화"),"누르기 전 실습 목적지 "+origin);
    ok(await tap("업무파악"),"업무파악(프로젝트) 바로가기");await waitFor('location.hash==="#work"',4000,"프로젝트 열림");await sleep(350);await shot('flow-proj-'+w);
    ok(await ev('document.documentElement.scrollWidth<=innerWidth+1'),"프로젝트 가로 넘침");
    await org(w);
    ok(!await ev('document.querySelector(".tho-row.on")'),"프로젝트 목록에 다른 화면에서 고른 일이 남음");
    await click('.tho-x');
    await ev('location.hash="#work/pw"',true);await waitFor('document.body.classList.contains("pwdock") && document.querySelector(".pw-head #sv-go")',5000,"작업실 목록에도 윗줄 조직도");await sleep(300);await shot("flow-pw-"+w);
    ok(await ev('(()=>{const b=document.getElementById("hm-org"),r=b.getBoundingClientRect();return r.height>=(innerWidth<700?44:32)&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))&&document.documentElement.scrollWidth<=innerWidth+1})()'),w+" 작업실 조직도 단추");
    await org(w);await click('.tho-x');
    await click('#sec-bar .sb-subs [data-h="#work/tasks"]');
    await waitFor(`document.querySelector('.tk-dest a[href="#work/talk/id/${wkA}"]')`,5000,"프로젝트의 태스크 목록에서 대화 열기");
    const dest = '.tk-dest a[href="#work/talk/id/'+wkA+'"]';
    ok(await ev(`document.querySelector('${dest}').parentElement.textContent.includes("광고 실습 C1 대화")`),"프로젝트 줄의 목적지");
    await click(dest);
    await waitFor('WT.cur()==="ad.talk/C1" && location.hash==="#work/talk/id/'+wkA+'"',5000,"프로젝트에서도 같은 대화");
    await click("#tab-run"); await waitFor('location.hash==="#work/now" && document.getElementById("sv-sug")');

    ok(await tap("제안"),"제안 바로가기");await waitFor('location.hash!=="#work"',4000,"제안 열림");await sleep(300);
    ok(await tap("진행"),"업무 진행 복귀");await waitFor('location.hash==="#work/now"',4000,"업무진행 첫 화면");await ev('location.hash="#work/talk"');await waitFor('document.getElementById("th-side")',4000,"업무 대화");
    await org(w);
    const a=await ev(`document.querySelector('.tho-row[data-wk="${wkA}"]').textContent`);
    ok(a.includes("C1"),"조직도 실습 대화 표시 "+a);
    await ev(`document.querySelector('.tho-row[data-wk="${wkA}"]').click()`);
    await waitFor('WT.cur()==="ad.talk/C1" && document.querySelector("#th-room #wt-in")',5000,"실습 대화가 맞음");
    await sleep(250);await shot("flow-room-"+w); await org(w); await waitFor('document.querySelector(".tho-dlg[open] .tho-row.on")');
    ok(await ev(`document.querySelector('.tho-row.on').dataset.wk==="${wkA}"`),"대화와 조직도 일치");
    await ev(`document.querySelector('.tho-row[data-wk="${wk}"]').click()`);
    await waitFor('WT.cur()==="pw.talk/k10"',5000,"개별 태스크 대화");
    await sleep(300);await shot("flow-own-"+w);
    ok(await ev('document.documentElement.scrollWidth<=innerWidth+1'),"업무 대화 가로 넘침");
    ok(await footer("업무"),"업무 입구");
    await waitFor('location.hash==="#work/now"',4000,"업무 입구 복귀");
  }
});
await test(9, "대화와 태스크의 목적 · 프로젝트 목표 · 긴 맥락 · 초안 유지", async () => {
  const {wkA,patch}=await seed(), pw=structuredClone(HOME["pw.data/main"]);
  const why="목표: 하나의 비교표로 정리. 왜: "+"같은 항목이 반복돼서 ".repeat(16)+"누락된 점까지 고르기";
  Object.assign(pw.tasks[0],{why,crit:[{t:"확인한 자료",done:true,box:0},{t:"표 정리하기",done:false,box:1}]});
  for(const [w,h] of [[320,640],[390,844],[430,932],[1280,880]]){
    PATCH={...patch,"pw.data/main":pw};
    await device(w<700?"iphone":"desk",w);
    await P.send("Emulation.setDeviceMetricsOverride",{width:w,height:h,deviceScaleFactor:1,mobile:w<700});
    await hub("#work/talk/id/"+wkA);
    await waitFor('document.querySelector("#th-room .th-brief")?.innerText.includes("비교표") && WT.cur()==="ad.talk/C1"',5000,"목적 첫 화면");
    const snap=()=>ev('JSON.stringify(Object.entries(__fakeDocs()).filter(([k])=>k.includes(".talk/")||k.startsWith("ai/")||k==="pw.data/main"))');
    const before=await snap();
    await shot("purpose-"+w);
    const status=await ev(`[...document.querySelectorAll('#th-room .th-brief, #th-room #wt-in, #th-room #wt-go')].map(e=>{const r=e.getBoundingClientRect();return [e.className, Math.round(r.bottom), e.contains(document.elementFromPoint(r.x+r.width/2, r.y+r.height/2))]})`);
    ok(status.length===3 && status.every(x=>x[2]),w+" 목적과 대화 입력 가림 "+JSON.stringify(status));
    await ev(`(()=>{const e=document.querySelector("#wt-in");e.value="쓰던 초안";e.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector(".th-brief summary").click();return true})()`);
    await waitFor('document.querySelector(".th-brief details[open]")',3000,"맥락 열기");
    const s=await ev('document.querySelector(".th-brief").innerText');
    for(const x of ["큰 방향 산출물","누락된 점까지 고르기","표 정리하기","확인한 자료","꾸민 결과 로그"])ok(s.includes(x),w+" 빠진 맥락 "+x+" "+s.slice(-250));
    await shot("context-"+w);
    ok(await ev('document.documentElement.scrollWidth<=innerWidth+1 && document.querySelector("#wt-in").value==="쓰던 초안" && !document.querySelector(".th-brief input")')&&before===await snap(),"가로 넘침 · 대화 · 쓰기");
    if(w===390){
      await click('.th-brief [data-act="daydetail"],.th-brief a[href^="#work/tasks/"]');
      await waitFor('location.hash.startsWith("#work/tasks") && [...document.querySelectorAll(".tb-goals-top")].some(x=>x.offsetWidth>0 && x.innerText.includes("누락된 점까지 고르기"))',5000,"원래 상세에서 목적 전체");
      ok(await ev('document.querySelector("#tk-one .tb-why")?.innerText.includes("누락된 점까지 고르기")'),"직접 열리는 카드에도 이유 전체 표시");
      await shot("detail-"+w);
    }
  }
});
await device("desk", 1280);
P.close(); chrome.close(); server.close();
const bad = results.filter(r => !r[2].startsWith("통과")); console.log(`\n${results.length - bad.length}/${results.length} 통과`); process.exit(bad.length ? 1 : 0);
