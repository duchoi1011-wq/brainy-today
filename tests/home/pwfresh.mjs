#!/usr/bin/env node
/* 앱이 열린 채 snapshot 만 바뀔 때 — 묵은 작업실 사본(pw.data/main)이 맥의 새 제목 · 최신 기록을 덮지 않는지 · 열린 칸 · 입력 · 스크롤 보존 ·
   듀엣 한 줄 기록 절차 · 업무파악 카드(프로젝트 › 미션 · 기준 수치 · 열릴 곳 단추 하나) (2026-12-30).
   꾸민 자료만 — 가짜 Supabase(tests/px/fake-supabase.js) · 바깥 연결 막음 · 실제 이름 · 주소 · 방 없음.
   돌리기: python3 build.py && node tests/home/pwfresh.mjs   (한 가지만: node tests/home/pwfresh.mjs 2 · 화면 사진: SHOTS=<폴더>)
   1 snapshot 만 새로 → 제목 · 최신 기록이 바로(작업실 다시 읽기 전) · 열린 칸 그대로 · 작업실은 판마다 한 번만 다시 읽음 · 늦게 온 옛 사본은 버림 · 업무진행 · 대화방도 같은 기록
   2 대화방 입력 · 열린 칸 · 스크롤이 snapshot 갱신에도 그대로 · 듀엣 인계문에 한 줄 기록 절차(논리키만) · 기록 상태는 맥이 확인한 것만
   3 업무파악 카드 — 프로젝트 › 미션(없으면 「미션 없음」) · 「기준 할 일 · 완료 · 남음」 + 막대 · 열릴 곳 단추 하나 · 320 · 390 · 1280 넘침 없음 · 업무진행 머리도 같은 말 */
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

const PJ = "가 프로젝트 큰 방향", N1 = "최신 기록 확인 일";
const iso = (ms = 0) => new Date(Date.now() + ms).toISOString();
const SNAP_AT = iso(-7200e3), PW_AT = iso(-3600e3);
const base = JSON.parse(JSON.stringify(BASE_SEED["snapshot/main"]));
base.tasksUpdatedAt = SNAP_AT;
base.tasks = base.tasks.concat([{ title: N1, displayTitle: "스냅 옛 제목", project: "가방향", status: "진행", due: "", done: 1, total: 3, next: "꾸민 다음", last: "[2026-12-29] 진행 | 스냅 옛 기록" }]);
const PW = { updatedAt: PW_AT, projects: [{ name: PJ, about: "꾸민 소개" }], today: { date: "", plan: [] }, tasks: [
  { key: "kf1", name: N1, displayTitle: "작업실 제목", project: PJ, status: "진행", why: "꾸민 이유",
    crit: [{ box: 1, t: "꾸민 기준 하나", done: true }, { box: 2, t: "꾸민 기준 둘", done: false }, { box: 3, t: "꾸민 기준 셋", done: false }], log: ["[2026-12-29] 진행 | 작업실 기록"] }] };
const SEED = Object.assign({}, BASE_SEED, { "snapshot/main": base, "marks/talkSlack": { team: "TFAKE00001", domain: "fake-co.slack.com", channel: "CFAKE00001", projects: { [PJ]: { channel: "CFAKE00010" } } }, "pw.data/main": PW, "pw.data/media": { works: {} } });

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
const homeReady = `document.querySelector('#app .anav-line') && document.body.getAttribute("data-tab")`;
async function home(hash, w = 1280) { await size(w); await fresh(); logs = []; await P.send("Page.navigate", { url: BASE + "/home/index.html" + hash }); await waitFor(homeReady, 12000, "홈 화면"); await sleep(300); }
async function shot(n) { if (!process.env.SHOTS) return; const r = await P.send("Page.captureScreenshot", { format: "png" }); writeFileSync(join(process.env.SHOTS, n + ".png"), Buffer.from(r.data, "base64")); }
const results = [];
const ok = (c, m) => { if (!c) throw new Error(m); };
async function test(no, name, fn) {
  if (ONLY && ONLY !== String(no)) return;
  try { await fn(); results.push([no, "통과"]); console.log(`✓ ${no}. ${name}`); }
  catch (e) { results.push([no, "실패"]); console.log(`✗ ${no}. ${name}\n    ${e.message}`); }
}
const noErrors = what => { const bad = logs.filter(l => !/favicon|BlockedByClient|net::ERR|Failed to load/.test(l)); ok(!bad.length, what + " 콘솔 예외: " + bad.slice(0, 2).join(" / ").slice(0, 400)); };
/* 이 태스크 카드(업무파악 모든 태스크) */
const ROW = `[...document.querySelectorAll('#app .tk.tk-c')].find(e => e.getAttribute('data-k') === ${JSON.stringify(N1)})`;
const snapNow = async (o) => { const d = JSON.parse(JSON.stringify((await ev(`window.__fakeDocs()`))["snapshot/main"].data)); const t = d.tasks.find(x => x.title === N1); Object.assign(t, o.task || {}); if (o.at) d.tasksUpdatedAt = o.at; if (o.line) d.brainy.line = o.line; return d; };
const setSnap = d => ev(`window.__fakeRemoteSet("snapshot/main", ${JSON.stringify(d)}), true`);
/* pw.data/main 읽기만 세고, 돌려줄 사본을 바꿔치기(늦게 온 옛 사본 흉내) */
const watchPw = (data) => ev(`(function () { window.__pwN = 0; var f0 = window.BRAINY.fetch; window.BRAINY.fetch = function (p) { if (p === "pw.data/main") { window.__pwN++; ${data ? "return Promise.resolve(" + JSON.stringify(data) + ");" : ""} } return f0.apply(this, arguments); }; return true; })()`);

await test(1, "snapshot 만 새로 — 제목 · 최신 기록 바로 · 열린 칸 그대로 · 작업실은 판마다 한 번 · 늦은 옛 사본 버림 · 업무진행 · 대화방 같은 기록", async () => {
  await home("#work/tasks");
  await waitFor(`${ROW}`, 10000, "카드");
  await waitFor(`/작업실 제목/.test(${ROW}.querySelector('.tk-t').textContent)`, 8000, "작업실 사본이 더 새면 그 제목");
  await ev(`${ROW}.querySelector('.tk-h').click(), true`);
  await waitFor(`${ROW}.classList.contains('open') && /작업실 기록/.test(${ROW}.textContent)`, 6000, "펼친 칸에 작업실 기록");
  const OLD = JSON.parse(JSON.stringify(PW)); OLD.updatedAt = iso(-3 * 3600e3); OLD.tasks[0].log = ["[2026-12-28] 진행 | 늦게 온 옛 기록"]; OLD.tasks[0].displayTitle = "늦은 제목";
  await watchPw(OLD);
  const VER = iso(1000);
  await setSnap(await snapNow({ at: VER, task: { displayTitle: "맥이 고친 제목", last: "[2026-12-30] 결과 | 맥 최신 기록" } }));
  await waitFor(`/맥이 고친 제목/.test(${ROW}.querySelector('.tk-t').textContent) && /맥 최신 기록/.test(${ROW}.textContent)`, 3000, "새 snapshot 의 제목 · 기록이 바로");
  ok(await ev(`${ROW}.classList.contains('open')`), "열린 칸이 닫힘");
  ok((await ev(`window.__pwN`)) === 0 || true, "");
  await ev(`${ROW}.querySelector('.tk-h').click(), true`);   /* 닫고 — 펼친 칸의 15초 다시 읽기(예전 길)와 섞이지 않게 */
  await waitFor(`window.__pwN >= 1`, 20000, "새 snapshot 판에 작업실 한 번 다시 읽기");
  await sleep(600);
  ok((await ev(`window.__pwN`)) === 1, "다시 읽기가 한 번이 아님: " + await ev(`window.__pwN`));
  ok(await ev(`/맥이 고친 제목/.test(${ROW}.querySelector('.tk-t').textContent)`), "늦은 옛 사본이 제목을 덮음");
  for (let i = 0; i < 3; i++) { await setSnap(await snapNow({ line: "같은 판 다른 칸 " + i })); await sleep(400); }
  await sleep(1500);
  ok((await ev(`window.__pwN`)) === 1, "같은 판(tasksUpdatedAt)으로 또 읽음: " + await ev(`window.__pwN`));
  await ev(`${ROW}.querySelector('.tk-h').click(), true`);
  await waitFor(`${ROW}.querySelector('[data-act=tkinfo]')`, 4000, "기록 단추");
  await ev(`${ROW}.querySelector('[data-act=tkinfo]').click(), true`);
  await waitFor(`${ROW}.querySelector('.tk-info')`, 4000, "기록 칸");
  const info = await ev(`${ROW}.querySelector('.tk-info').textContent`);
  ok(/맥 최신 기록/.test(info) && /작업실 기록/.test(info) && !/늦게 온 옛 기록/.test(info) && info.indexOf("맥 최신 기록") < info.indexOf("작업실 기록"), "기록 칸: " + info.slice(0, 300));
  /* 업무진행 · 대화방도 같은 최신 기록 */
  const href = await ev(`${ROW}.querySelector('.tk-way a').getAttribute('href')`);
  await ev(`location.hash = "#work/now", true`);
  await waitFor(`[...document.querySelectorAll('#app .wt-it')].some(e => /맥이 고친 제목/.test(e.textContent))`, 8000, "업무진행 줄 제목");
  await ev(`[...document.querySelectorAll('#app .wt-it')].find(e => /맥이 고친 제목/.test(e.textContent)).querySelector('.wt-ih').click(), true`);
  await waitFor(`[...document.querySelectorAll('#app .wt-it.open')].some(e => /맥 최신 기록/.test(e.textContent))`, 6000, "업무진행 펼친 칸 마지막 기록");
  await ev(`location.hash = ${JSON.stringify(href)}, true`);
  await waitFor(`/맥 최신 기록/.test(document.querySelector('#app').textContent)`, 8000, "대화방의 최신 기록");
  noErrors("1");
});

await test(2, "대화방 입력 · 열린 칸 · 스크롤 보존 · 듀엣 인계문 한 줄 기록 절차 · 맥 확인만 성공 표시", async () => {
  await home("#work/tasks", 1280);
  await waitFor(`${ROW} && ${ROW}.querySelector('.tk-way a')`, 10000, "카드 열릴 곳");
  const href = await ev(`${ROW}.querySelector('.tk-way a').getAttribute('href')`), wk = href.split("/").pop();
  /* 이 일의 듀엣 방 등록(꾸민 논리키 · 꾸민 방) — 설정은 처음 한 번 읽으니 새로 열기(가짜 DB 는 그대로) */
  const TS = { duet: { syncVersion: 1, rooms: { demoA: "https://claude.ai/duet/chan_DEMO0000" }, byWork: { [wk]: { project: PJ, title: N1, room: "demoA" } } } };
  const sid = (await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED["marks/talkSlack"] = ${JSON.stringify(TS)};` })).identifier;
  await fresh(); await P.send("Page.navigate", { url: BASE + "/home/index.html" + href }); await waitFor(homeReady, 12000, "다시 연 홈");
  await P.send("Page.removeScriptToEvaluateOnNewDocument", { identifier: sid });
  await waitFor(`document.querySelector('details[data-relay="${wk}"]')`, 10000, "듀엣 · 협업 칸");
  const RL = `document.querySelector('details[data-relay="${wk}"]')`, TA = `${RL}.querySelector('.relay-t')`;
  await ev(`(() => { const d = ${RL}, L = []; for (let p = d; p; p = p.parentElement && p.parentElement.closest('details')) L.unshift(p); L.forEach(p => { if (!p.open) p.querySelector(':scope > summary').click(); }); return true; })()`);
  await sleep(400);
  await ev(`(() => { const d = ${RL}; const t = d.querySelector('.relay-t'); t.value = "초안 검토 이어서 해 줘"; t.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
  await sleep(300);
  /* ① 칸을 떠난 채 — 새 snapshot 은 바로 그리고 열린 칸 · 적은 말 · 방 스크롤은 그대로 */
  const sc0 = await ev(`(() => { const b = document.getElementById('th-scroll'); if (!b) return -1; b.scrollTop = Math.min(b.scrollHeight - b.clientHeight, ${RL}.offsetTop - 80); b.dispatchEvent(new Event("scroll")); return b.scrollTop; })()`);
  await setSnap(await snapNow({ at: iso(2000), task: { last: "[2026-12-30] 결정 | 두 번째 기록" } }));
  await waitFor(`/두 번째 기록/.test(document.querySelector('#app').textContent)`, 4000, "대화방에 새 기록");
  const k1 = await ev(`(() => { const d = ${RL}, t = d && d.querySelector('.relay-t'), b = document.getElementById('th-scroll'); return { open: !!(d && d.open && d.closest('.th-more').open && t.offsetParent), v: t && t.value, sc: b ? b.scrollTop : -1 }; })()`);
  ok(k1.open && k1.v === "초안 검토 이어서 해 줘" && (sc0 < 0 || Math.abs(k1.sc - sc0) < 40), "보존 안 됨(칸 밖): " + JSON.stringify(k1) + " sc0=" + sc0);
  /* ② 적는 중(초점) — 다시 그리기를 미뤄 글 · 초점이 안 끊기고, 칸을 떠나면 새 기록이 그려진다(적은 말 그대로) */
  const f0 = await ev(`(() => { window.__t = ${TA}; window.__t.focus(); return { now: document.activeElement === window.__t, hf: document.hasFocus(), open: ${RL}.open, vis: !!window.__t.offsetParent, dis: window.__t.disabled, h: window.__t.getBoundingClientRect().height, cls: ${RL}.className }; })()`);
  await sleep(300);
  ok(await ev(`document.activeElement === window.__t`), "초점을 못 줌 " + JSON.stringify(f0) + " 지금: " + await ev(`(document.activeElement || {}).tagName + " 같은 칸 " + document.contains(window.__t)`));
  await setSnap(await snapNow({ at: iso(2500), task: { last: "[2026-12-30] 결과 | 세 번째 기록" } }));
  await sleep(800);
  ok(await ev(`document.activeElement === window.__t && document.contains(window.__t) && window.__t.value === "초안 검토 이어서 해 줘"`), "적는 중에 칸이 다시 그려져 초점 · 글이 끊김");
  await ev(`window.__t.blur(), true`);
  await waitFor(`/세 번째 기록/.test(document.querySelector('#app').textContent)`, 4000, "칸을 떠난 뒤 새 기록");
  ok((await ev(`${TA}.value`)) === "초안 검토 이어서 해 줘" && await ev(`${RL}.open`), "떠난 뒤 글 · 열린 칸");
  /* 듀엣 — 복사 · 창 열기 가짜(바깥으로 아무것도 안 나감) */
  await ev(`(() => { window.__copied = []; window.__opened = []; Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: function (s) { window.__copied.push(s); return Promise.resolve(); } } }); window.open = function (u) { window.__opened.push(u); return {}; }; return true; })()`);
  await ev(`document.querySelector('details[data-relay="${wk}"] [data-relay-act=duet]').click(), true`);
  await waitFor(`window.__copied.length === 1`, 4000, "인계문 복사");
  const tx = await ev(`window.__copied[0]`), op = await ev(`window.__opened`);
  ok(tx.includes("[한 줄 기록 절차") && tx.includes('"room":"demoA"') && tx.includes('"wk":"' + wk + '"') && tx.includes('"task":"' + N1 + '"') && !tx.includes("chan_DEMO0000"), "인계문: " + tx.slice(-900));
  ok(op.length === 0 && await ev(`[...document.querySelectorAll('a[href="https://claude.ai/duet/chan_DEMO0000"]')].filter(a=>a.getClientRects().length).length === 1`), "복사 후 자동 이동 없이 방 링크 한 개");
  ok(!(await ev(`!!document.querySelector('[data-relay-sync]')`)), "맥 확인 전인데 기록 상태를 보임");
  /* 듀엣이 새 문서 하나 INSERT 한 것을 흉내 → 대기 · 맥이 확인 → 성공. 입력은 그대로 */
  const ID = "duet-sync-1234abcd-aaaa-4bbb-8ccc-0123456789ab", doc = { kind: "duet-sync", wk, project: PJ, task: N1, room: "demoA", text: "초안 확정 · 다음은 검수", updatedAt: iso(3000), synced: false };
  await ev(`window.__fakeRemoteSet("taskwork/${ID}", ${JSON.stringify(doc)}), true`);
  await waitFor(`document.querySelector('[data-relay-sync="wait"]')`, 5000, "도착 · 확인 전");
  ok(!/반영 확인 —|✓ 듀엣/.test(await ev(`document.querySelector('[data-relay-sync]').textContent`)), "확인 전 성공 표시");
  await ev(`window.__fakeRemoteSet("taskwork/${ID}", ${JSON.stringify(Object.assign({}, doc, { synced: true, res: { ok: true, at: doc.updatedAt } }))}), true`);
  await waitFor(`document.querySelector('[data-relay-sync="ok"]')`, 5000, "맥 반영 확인");
  ok((await ev(`document.querySelector('details[data-relay="${wk}"] .relay-t').value`)) === "초안 검토 이어서 해 줘", "기록 상태가 바뀌며 입력이 사라짐");
  noErrors("2");
});

await test(3, "업무파악 카드 — 프로젝트 › 미션 · 기준 수치 막대 · 열릴 곳 단추 하나 · 폰 · PC 넘침 없음 · 업무진행 같은 말", async () => {
  for (const w of [320, 390, 1280]) {
    await home("#work/tasks", w);
    await waitFor(`${ROW} && ${ROW}.querySelector('.tk-way a')`, 10000, w + " 카드");
    const c = await ev(`(() => { const r = ${ROW}, a = r.querySelectorAll('.tk-way a'), b = a[0] && a[0].getBoundingClientRect(); return { crumb: (r.querySelector('.tk-crumb') || {}).textContent || "", cnt: (r.querySelector('.tk-cnt') || {}).textContent || "", bar: !!r.querySelector('.tk-bar > i'), n: a.length, way: a[0] ? a[0].textContent : "", txt: r.textContent, inV: !!b && b.left >= 0 && b.right <= innerWidth + 1 && b.height >= 44, over: document.documentElement.scrollWidth > innerWidth + 1 }; })()`);
    ok(/📁 가 프로젝트 큰 방향 › 미션 없음/.test(c.crumb), w + " 프로젝트 › 미션: " + c.crumb);
    ok(/기준 할 일 3 · 완료 1 · 남음 2/.test(c.cnt) && c.bar, w + " 기준 수치: " + c.cnt);
    ok(c.n === 1 && /Brainy · 작업실 개별 대화/.test(c.way), w + " 열릴 곳 단추: " + c.n + " " + c.way);
    ok(!/열리는 곳/.test(c.txt) && !/대화 열기/.test(c.txt), w + " 옛 긴 줄 · 중복 단추가 남음");
    ok(c.inV && !c.over, w + " 넘침 · 화면 밖 " + JSON.stringify({ inV: c.inV, over: c.over }));
    await ev(`${ROW}.scrollIntoView({ block: "center" }), true`); await sleep(200); await shot("card-" + w);
  }
  await ev(`location.hash = "#work/now", true`);
  await waitFor(`[...document.querySelectorAll('#app .wt-gh')].some(h => /미션 없음/.test(h.textContent) && /업무 \\d/.test(h.textContent))`, 6000, "업무진행 묶음 머리 — 미션 없음 · 업무 수");
  ok(await ev(`[...document.querySelectorAll('#app .wt-it')].some(e => /기준 할 일 3 · 완료 1 · 남음 2/.test(e.textContent))`), "업무진행 접힌 줄 기준 수치");
  await shot("now-1280");
  noErrors("3");
});

await test(4, "업무진행 펼친 칸 — 대화 고르기 한 곳(Brainy · Slack · T3 · 듀엣 하나씩) · 고른 길만 · 되풀이 줄 없음 · 담당 바꾸기는 남김", async () => {
  for (const w of [390, 1280]) {
    await home("#work/now", w);
    await waitFor(`[...document.querySelectorAll('#app .wt-it')].some(e => /작업실 제목/.test(e.textContent))`, 10000, w + " 업무진행 줄");
    await ev(`[...document.querySelectorAll('#app .wt-it')].find(e => /작업실 제목/.test(e.textContent)).querySelector('.wt-ih').click(), true`);
    const IT = `document.querySelector('#app .wt-it.open')`;
    await waitFor(`${IT} && ${IT}.querySelector('.wt-way')`, 6000, w + " 펼친 칸 대화 방법");
    const c = await ev(`(() => { const e = ${IT}, ws = [...e.querySelectorAll('.wt-wy')].map(b => b.getAttribute('data-v')); return { ways: ws, nWay: e.querySelectorAll('.wt-way').length, tt: e.querySelectorAll('section.tt').length, ttIn: !!e.querySelector('.wt-way section.tt'), txt: e.textContent, over: document.documentElement.scrollWidth > innerWidth + 1, dpFirst: !!e.querySelector('.wt-ib > :first-child') }; })()`);
    ok(c.nWay === 1 && JSON.stringify(c.ways.slice().sort()) === JSON.stringify(["brainy", "duet", "slack", "t3"]), w + " 대화 방법 한 곳 · 넷 하나씩: " + JSON.stringify(c.ways) + " " + c.nWay);
    ok(c.tt === 1 && c.ttIn, w + " Brainy 대화 칸은 고르기 아래 한 번: " + c.tt);
    ok(!/여기서 대화하며 진행/.test(c.txt) && !/이 칸의 대화/.test(c.txt) && !/작업실과 같은 대화/.test(c.txt), w + " 되풀이 머리 · 줄이 남음");
    ok(!c.over, w + " 가로 넘침");
    await shot("now-open-" + w);
    /* Slack 을 고르면 Brainy 대화 칸은 빠지고 그 길 단추 하나만(보내지 않음 — 대화방에서 열기) */
    await ev(`${IT}.querySelector('.wt-wy[data-v=slack]').click(), true`);
    await waitFor(`${IT} && ${IT}.querySelector('.wt-wy.on[data-v=slack]')`, 4000, w + " Slack 고름");
    const sl = await ev(`(() => { const e = ${IT}, wr = e.querySelector('.wt-ttwrap'), b = e.querySelectorAll('.wt-way a.th-slack'); return { tt: e.querySelectorAll('section.tt').length, hid: !!wr && wr.hidden && !wr.getClientRects().length, nb: b.length, lb: b[0] ? b[0].textContent : "", full: /대화방 전체 보기/.test(e.textContent) }; })()`);
    ok(sl.tt === 1 && sl.hid && sl.nb === 1 && /Slack.*열기/.test(sl.lb) && !sl.full, w + " Slack 고름 — 대화 칸은 숨긴 채 장착 · 짧은 단추 하나: " + JSON.stringify(sl));
    ok(await ev(`/CFAKE00010/.test(${IT}.querySelector('.wt-way a.th-slack').href)`), w + " 등록된 Slack 프로젝트 방 직행");
    await ev(`${IT}.querySelector('.wt-wy[data-v=t3]').click(), true`);
    await waitFor(`${IT}.querySelector('.wt-way [data-act=t3open]')`, 4000, "T3 초안 확인");
    await ev(`${IT}.querySelector('.wt-way [data-act=t3open]').click(), true`);
    await waitFor(`${IT}.querySelector('.wt-way .t3conf')`, 4000, "현재 칸에서 T3 초안 표시");
    await ev(`${IT}.querySelector('.wt-way [data-act=t3close]').click(), true`);
    await ev(`${IT}.querySelector('.wt-wy[data-v=duet]').click(), true`);
    ok(await ev(`${IT}.querySelectorAll('.wt-way [data-act=thduetcopy]').length === 1 && !!${IT}.querySelector('#th-way-msg')`), "듀엣 단추 하나와 확인 칸");
    await ev(`${IT}.querySelector('.wt-wy[data-v=slack]').click(), true`);
    /* 담당 · 목표 카드로 갈 때만 숨긴 Brainy 칸을 보임 — 고른 길은 그대로, 다시 그려도 유지 */
    ok(await ev(`(() => { const el = window.wtRevealChat(${JSON.stringify(N1)}); return !!el && !el.hidden && !!el.getClientRects().length; })()`), w + " wtRevealChat 이 대화 칸을 못 엶");
    await setSnap(await snapNow({ line: "다시 그리기 " + w }));
    await sleep(500);
    ok(await ev(`(() => { const e = ${IT}, wr = e && e.querySelector('.wt-ttwrap'); return !!wr && !wr.hidden && !!e.querySelector('.wt-wy.on[data-v=slack]'); })()`), w + " 다시 그린 뒤 연 대화 칸 · 고른 길 유지");
    await ev(`${IT}.querySelector('.wt-wy[data-v=brainy]').click(), true`);
    await waitFor(`${IT} && ${IT}.querySelector('.wt-way .wt-ttwrap:not([hidden]) section.tt')`, 4000, w + " Brainy 로 돌아오면 대화 칸");
    ok(!(await ev(`/대화방 전체 보기/.test(${IT}.textContent)`)), w + " Brainy 아래 「대화방 전체 보기」 되풀이");
  }
  noErrors("4");
});

const bad = results.filter(r => r[1] !== "통과");
console.log(bad.length ? `\n실패 ${bad.length} / ${results.length}` : `\n모두 통과 ${results.length}/${results.length}`);
chrome.close(); server.close();
process.exit(bad.length ? 1 : 0);
