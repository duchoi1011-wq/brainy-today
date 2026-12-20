#!/usr/bin/env node
/* 🧹 밀린 결산 AI 정리 — 화면 시험 (2026-12-20 동욱 「밀린 결산도 정리하는 버튼 만들어 ai에 넘겨서 만들어」)
   조립한 home/index.html 을 머리 없는 Chrome 으로, 서버 · 맥 AI 는 가짜(tests/px/fake-supabase.js). 꾸민 자료만 · 바깥 연결 · 돈 드는 호출 없음.
   돌리기: python3 build.py && node tests/home/backlog.mjs        (한 가지만: node tests/home/backlog.mjs 3)
   1 0건 — 확인 탭에 비활성 단추, 나머지는 카드 없음 · 안 보냄
   2 세 자리(브리핑·결산 네 칸 · #notes/led · #today/confirm)에 같은 카드 한 장씩 · 대상 건수(보낸 지 6시간 안 · 답함 · 아침 계획 빼고)
   3 누르면 — 맥 AI 에 한 번 · 앱 도구 없음 · JSON · 대상 id 전부 · 서버에는 ai/ 요청만(결산 원장 · 결산 · 명령 안 건드림) · 묶음 · 우선순위 · 내가 정할 것 · 근거(원문 대조) · 빠뜨린 것 · 다른 자리에도 같은 결과
   4 정리 뒤 결산이 바뀌면 — 바뀌었어요(처리됨 · 새로) · 처리된 출처 칩 · 다시 정리하기
   5 멈추기 — 요청 거둠(취소) · 결과 없음 · 다시 누를 수 있음 · 실패(못 읽는 답) — 지난 결과 그대로 · 오류 한 줄
   6 같은 자료 2시간 3번 — 네 번째는 단추가 꺼지고 이유
   7 폰 390 · 320(터치) — 세 자리 가로 넘침 없음 · 단추 · 출처 칩 44px */
import http from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";
import { SEED as BASE_SEED, TODAY } from "./fixtures.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const ONLY = process.argv[2] || "";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const pad = n => String(n).padStart(2, "0");
const ago = n => { const d = new Date(); d.setDate(d.getDate() - n); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };

/* 꾸민 결산 — 열린 결산 대기 2(+ 방금 보낸 것 1) · 새 하루 · 새 주간 · 답한 월간 · 오늘 아침 계획 */
const LG = { updatedAt: new Date().toISOString(), items: [
  { n: 1, text: "가상 루틴 시간 옮기기 — 아침 운동을 저녁으로", date: ago(2) },
  { n: 2, text: "가상 노트 정리 규칙 바꾸기", date: ago(1) },
  { n: 4, text: "가상 방금 보낸 항목", date: ago(1) }], sent: { 4: new Date().toISOString() } };
const REPS = {
  "reports/old": { kind: "daily", date: ago(3), createdAt: ago(3) + "T22:00:00Z", archivedAt: TODAY, status: "새로", title: "처분한 가상 보고서" },
  "reports/d-1": { kind: "daily", date: ago(1), createdAt: ago(1) + "T22:00:00Z", title: "가상 하루 결산", status: "새로", lines: ["가상 지출 확인 필요"], items: [{ n: 1, text: "가상 영수증 올리기" }] },
  "reports/w-1": { kind: "weekly", date: ago(6), createdAt: ago(6) + "T11:00:00Z", title: "가상 주간 결산", status: "새로", lines: ["주간 요약"], body: "이번 주 아침 운동 3번 미룸", items: [] },
  "reports/m-1": { kind: "monthly", date: ago(19), createdAt: ago(19) + "T01:00:00Z", title: "가상 월간 결산", status: "답함", lines: ["월간 요약"], items: [] },
  ["reports/mo-" + TODAY]: { kind: "morning", date: TODAY, createdAt: TODAY + "T06:30:00Z", title: "가상 아침 계획", status: "새로", lines: ["아침"], items: [] }
};
const SEED = JSON.parse(JSON.stringify(BASE_SEED));
SEED["ledger/main"] = LG; Object.assign(SEED, REPS);
const IDS = ["led:1", "led:2", "rep:d-1", "rep:w-1"];

/* 가짜 맥 AI — 받은 글에서 id 를 읽어 묶는다. rep:w-1 은 일부러 빠뜨리고(빠뜨린 것 칸) · 모르는 id · 지어낸 인용을 섞는다. __blg_mode=bad 면 못 읽는 답 */
const REPLY = `window.__AI_REPLY = function (req) {
  var p = typeof req.input === "string" ? req.input : JSON.stringify(req.input);
  if (!/밀린 결산/.test(p)) return "가상 다른 답";
  var n = +(localStorage.getItem("__blg_n") || 0) + 1; localStorage.setItem("__blg_n", String(n));
  if (localStorage.getItem("__blg_mode") === "bad") return "답 없음";
  var ids = (p.match(/"id": "(?:led|rep):[^"]+"/g) || []).map(function (s) { return s.slice(7, -1); });
  var led = ids.filter(function (x) { return /^led:/.test(x); });
  return JSON.stringify({ summary: "가상 정리 " + n + "회 — 밀린 결산 " + ids.length + "건", groups: [
    { title: "가상 하루 결산 따로", prio: 3, src: ["rep:d-1"], points: ["참고만"], decide: [], evidence: [{ id: "rep:d-1", quote: "가상 영수증 올리기" }] },
    { title: "가상 루틴 · 노트 묶음", prio: 1, src: led.concat(["led:99"]), points: ["아침 운동이 계속 밀려요"], decide: ["운동을 저녁으로 옮길까요? (응 / 아니오)"], evidence: [{ id: led[0], quote: "루틴 시간 옮기기" }, { id: led[0], quote: "지어낸 말입니다" }] }
  ] });
};`;

const server = http.createServer((q, s) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  if (p === "/__blank") { s.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" }); s.end("<!doctype html><title>blank</title>"); return; }
  const f = join(ROOT, p);
  if (!f.startsWith(ROOT + "/") || !existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream", "cache-control": "no-store" }); s.end(readFileSync(f));
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const chrome = await launch();
const P = await openPage(chrome.port);
const logs = [];
P.on("Runtime.consoleAPICalled", e => { if (e.type === "error") logs.push(e.args.map(a => a.value || a.description || "").join(" ")); });
P.on("Runtime.exceptionThrown", e => logs.push("예외: " + (e.exceptionDetails.exception && e.exceptionDetails.exception.description || e.exceptionDetails.text)));
P.on("Fetch.requestPaused", e => {
  const u = e.request.url;
  if (/supabase(\.min)?\.js/.test(u)) P.send("Fetch.fulfillRequest", { requestId: e.requestId, responseCode: 200, responseHeaders: [{ name: "content-type", value: "text/javascript" }], body: Buffer.from(FAKE).toString("base64") }).catch(() => {});
  else if (u.startsWith(BASE)) P.send("Fetch.continueRequest", { requestId: e.requestId }).catch(() => {});
  else P.send("Fetch.failRequest", { requestId: e.requestId, errorReason: "BlockedByClient" }).catch(() => {});
});
await P.send("Page.enable"); await P.send("Runtime.enable");
await P.send("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
let initId = (await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = ${JSON.stringify(SEED)}; window.confirm = function () { return true; }; ${REPLY}` })).identifier;
async function reseed(seed) {
  await P.send("Page.removeScriptToEvaluateOnNewDocument", { identifier: initId }).catch(() => {});
  initId = (await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = ${JSON.stringify(seed)}; window.confirm = function () { return true; }; ${REPLY}` })).identifier;
}
async function size(width, height, mobile = false) { await P.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile }); await P.send("Emulation.setTouchEmulationEnabled", { enabled: mobile }); }
await size(1280, 900);

const ev = (x) => P.evaluate(x);
async function waitFor(expr, ms = 8000, what = expr) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`)) return; } catch (e) {} await sleep(80); }
  throw new Error("기다려도 안 됨: " + what);
}
async function go(path, { fresh = false } = {}) {
  if (fresh) {
    await P.send("Page.navigate", { url: BASE + "/home/index.html#today" }); await sleep(250);
    await P.send("Page.navigate", { url: BASE + "/__blank" }); await sleep(150);
    await ev(`localStorage.clear(), sessionStorage.clear(), indexedDB.deleteDatabase("brainy-cache"), true`); await sleep(100);
  }
  await P.send("Page.navigate", { url: BASE + path }); await sleep(200);
}
const homeReady = `document.querySelector('#app .head') && !/불러오는 중/.test(document.querySelector('#app').textContent.slice(0, 600))`;
async function home(hash, fresh = true) { await go("/home/index.html" + hash, { fresh }); await waitFor(homeReady, 12000, "홈 화면"); await sleep(300); }
/* 같은 페이지 안에서 자리 옮기기 — 화면 메모리(정리 결과)가 남는지 보려고 주소만 바꾼다 */
async function hop(hash) { await ev(`(location.hash = ${JSON.stringify(hash)}, true)`); await sleep(350); }
const ok = (c, m) => { if (!c) throw new Error(m); };
const results = [];
async function test(no, name, fn) {
  if (ONLY && ONLY !== String(no)) return;
  logs.length = 0;
  try { await fn(); if (logs.length) throw new Error("콘솔 오류: " + logs.slice(0, 4).join(" / ")); results.push([no, "통과"]); console.log(`✓ ${no}. ${name}`); }
  catch (e) { results.push([no, "실패"]); console.log(`✗ ${no}. ${name}\n   ${e.message}${logs.length ? "\n   콘솔: " + logs.slice(0, 5).join(" / ") : ""}`); }
}
const cards = () => ev(`document.querySelectorAll('.blg').length`);
const cardText = () => ev(`(document.querySelector('.blg') || {}).textContent || ""`);
/* 이 기능이 보낸 맥 AI 요청만(앱을 열면 저절로 도는 클라우드 하루 결산 같은 다른 요청은 빼고) */
const aiReqs = () => ev(`Object.entries(JSON.parse(localStorage.getItem("__fakedb") || "{}")).filter(([p, r]) => /^ai\\//.test(p) && r.data && /밀린 결산/.test(String(r.data.input))).map(([p, r]) => r.data)`);
const writes = () => ev(`window.__FAKELOG.filter(x => x[0] !== "get" && x[0] !== "ai_out").map(x => x[0] + " " + x[1])`);
const run = () => ev(`(document.querySelector('.blg [data-act="blgrun"]').click(), true)`);
const PLACES = ["#today/morning", "#today/daily", "#today/weekly", "#today/monthly", "#notes/led", "#today/confirm"];

await test(1, "0건 — 확인에서만 꺼진 단추 · 안 보냄", async () => {
  const z = JSON.parse(JSON.stringify(SEED));
  z["ledger/main"] = { updatedAt: new Date().toISOString(), items: [{ n: 4, text: "가상 방금 보낸 항목" }], sent: { 4: new Date().toISOString() } };
  Object.keys(REPS).forEach(k => { z[k] = { ...REPS[k], status: k.includes("mo-") ? "새로" : "답함" }; });
  await reseed(z);
  try {
    await home("#today/daily"); await sleep(1500);
    for (const h of PLACES) { await hop(h); ok(await ev(`!!document.querySelector('#app .head')`), "화면 " + h); if (h === "#today/confirm") ok(await ev(`document.querySelector('.blg [data-act=blgrun]')?.disabled`), "0건인데 활성화");
      else ok((await cards()) === 0, "0건인데 카드: " + h); }
    ok((await aiReqs()).length === 0, "보냄");
  } finally { await reseed(SEED); }
});

await test(2, "세 자리 · 같은 카드 한 장씩 · 대상 건수", async () => {
  await home("#today/daily");
  await waitFor(`document.querySelector('.blg [data-act="blgrun"]') && !document.querySelector('.blg [data-act="blgrun"]').disabled`, 6000, "정리 단추 켜짐");
  for (const h of PLACES) {
    await hop(h);
    ok((await cards()) === 1, "카드 수 " + h + ": " + (await cards()));
    const t = await cardText();
    ok(/밀린 결산 AI 정리\s*4건/.test(t) && t.includes("결산 대기 2 · 아직 답 안 한 결산 2(하루 1 · 주간 1)") && /AI로 정리하기 \(4건\)/.test(t), "건수 " + h + ": " + t.slice(0, 200));
    ok(/읽기만 해요/.test(t), "읽기만 안내 " + h);
  }
  /* 브리핑·결산 · 확인에서는 첫 화면에 보이는 자리(탭 바로 아래 · 🗳 결산 바로 아래) */
  await hop("#today/weekly");
  ok(await ev(`document.querySelector('#today-settle').firstElementChild.classList.contains('blg')`), "브리핑·결산 칸 맨 위");
  await hop("#today/confirm");
  ok(await ev(`document.getElementById('cf-settle').nextElementSibling.classList.contains('blg')`), "확인 탭 🗳 결산 바로 아래");
  await hop("#notes/led");
  const lst = await ev(`(document.querySelector('.blg details summary').click(), [...document.querySelectorAll('.blg details li')].map(l => l.textContent))`);
  ok(lst.length === 4 && /결산 대기 1번/.test(lst[0]) && !lst.some(x => /가상 아침 계획|가상 월간|방금 보낸/.test(x)), "보낼 목록: " + JSON.stringify(lst));
  ok((await aiReqs()).length === 0, "열기만 했는데 보냄");
});

await test(3, "누르면 — 한 번 · 도구 없음 · 읽기만 · 묶음 · 우선순위 · 정할 것 · 근거 · 빠뜨린 것 · 다른 자리에도", async () => {
  await home("#today/confirm");
  await waitFor(`document.querySelector('.blg [data-act="blgrun"]') && !document.querySelector('.blg [data-act="blgrun"]').disabled`, 6000, "정리 단추 켜짐");
  const w0 = (await writes()).length;
  await run();
  await waitFor(`/가상 정리 1회/.test((document.querySelector('.blg-res') || {}).textContent || "")`, 8000, "정리 결과");
  const rq = await aiReqs();
  ok(rq.length === 1, "보낸 수 " + rq.length);
  ok(rq[0].json === true && Array.isArray(rq[0].tools) && rq[0].tools.length === 0, "JSON · 도구 없음: " + JSON.stringify({ json: rq[0].json, tools: rq[0].tools }));
  const pr = String(rq[0].input);
  IDS.forEach(id => ok(pr.includes('"' + id + '"'), "id 빠짐 " + id));
  ok(!/rep:m-1|rep:mo-|led:4"/.test(pr) && !/처분한 가상 보고서|가상 아침 계획|가상 방금 보낸/.test(pr), "빼야 할 것이 들어감");
  const wr = (await writes()).slice(w0);
  ok(wr.every(x => /^upsert (ai|dayend)\//.test(x) || /^delete ai_out\//.test(x)), "ai 요청 말고 서버에 씀: " + JSON.stringify(wr));
  const R = await ev(`(() => { const r = document.querySelector('.blg-res'); return { gs: [...r.querySelectorAll('.blg-g')].map(g => ({ cls: g.className, t: g.textContent, src: [...g.querySelectorAll('.blg-srcs a, .blg-srcs .pill')].map(a => [a.textContent.trim(), a.getAttribute('href')]) })), t: r.textContent }; })()`);
  ok(R.gs.length === 3, "묶음 3(정리 2 + 빠뜨림 1): " + R.gs.length);
  ok(/p1/.test(R.gs[0].cls) && /오늘 정할 것\s*가상 루틴 · 노트 묶음/.test(R.gs[0].t) && /p3/.test(R.gs[1].cls), "우선순위 순서: " + R.gs.map(g => g.cls).join(","));
  ok(/내가 정할 것.*운동을 저녁으로 옮길까요\? \(응 \/ 아니오\)/.test(R.gs[0].t), "정할 것: " + R.gs[0].t);
  ok(/근거.*결산 대기 1번\s*「루틴 시간 옮기기」/.test(R.gs[0].t) && /「지어낸 말입니다」\s*원문에서 못 찾음/.test(R.gs[0].t), "근거 · 원문 대조: " + R.gs[0].t);
  ok(JSON.stringify(R.gs[0].src) === JSON.stringify([["결산 대기 1번 →", "#notes/led"], ["결산 대기 2번 →", "#notes/led"]]), "출처 칩: " + JSON.stringify(R.gs[0].src));
  ok(/blg-miss/.test(R.gs[2].cls) && /AI가 빠뜨림 1/.test(R.gs[2].t) && /가상 주간 결산/.test(R.gs[2].t) && R.gs[2].src[0][1] === "#today/weekly", "빠뜨린 것: " + JSON.stringify(R.gs[2]));
  ok(/모르는 번호 1개를 빼고/.test(R.t), "모르는 번호 알림");
  ok(/4건 기준 · 묶음 2/.test(R.t), "기준 줄");
  /* 결산 대기 · 결산은 그대로 */
  ok(await ev(`(() => { const d = JSON.parse(localStorage.getItem("__fakedb")); return !d["ledger/main"].data.sent[1] && d["reports/d-1"].data.status === "새로"; })()`), "결산 원장 · 결산 상태가 바뀜");
  /* 다른 자리에도 같은 결과(다시 안 보냄) · 지금 칸으로 가는 칩은 글만 */
  await hop("#notes/led");
  ok(/가상 정리 1회/.test(await cardText()) && /다시 정리하기 \(4건\)/.test(await cardText()), "기록 탭 결산에 같은 결과");
  ok(await ev(`![...document.querySelectorAll('.blg-srcs a')].some(a => a.getAttribute('href') === "#notes/led")`), "지금 칸으로 가는 칩");
  await hop("#today/monthly");
  ok(/가상 정리 1회/.test(await cardText()), "브리핑·결산 칸에 같은 결과");
  await ev(`([...document.querySelectorAll('.blg-srcs a')].find(a => a.getAttribute('href') === "#today/weekly").click(), true)`); await sleep(400);
  ok(await ev(`location.hash === "#today/weekly" && /가상 주간 결산/.test(document.getElementById('today-settle').textContent)`), "출처 칩 → 그 결산 칸");
  ok((await aiReqs()).length === 1, "옮겨 다니며 다시 보냄");
});

await test(4, "정리 뒤 결산이 바뀌면 — 바뀌었어요 · 처리됨 칩 · 다시 정리", async () => {
  await home("#notes/led");
  await waitFor(`document.querySelector('.blg [data-act="blgrun"]') && !document.querySelector('.blg [data-act="blgrun"]').disabled`, 6000, "정리 단추 켜짐");
  await run();
  await waitFor(`document.querySelector('.blg-res')`, 8000, "정리 결과");
  await ev(`window.__fakeRemoteSet("ledger/main", ${JSON.stringify({ ...LG, items: [LG.items[1], { n: 7, text: "가상 새 항목", date: TODAY }] })}), true`);
  await waitFor(`/바뀌었어요/.test(document.querySelector('.blg').textContent)`, 5000, "바뀜 알림");
  const t = await cardText();
  ok(/정리한 뒤 결산이 바뀌었어요 — 처리됨 1 · 새로 1/.test(t), "바뀜 수: " + t);
  ok(await ev(`[...document.querySelectorAll('.blg-srcs .pill')].some(p => p.textContent === "결산 대기 1번 · 처리됨")`), "처리됨 칩");
  ok(/AI로 정리하기 \(4건\)/.test(t), "새 자료로 정리 단추: " + t);
  await run();
  await waitFor(`/가상 정리 2회/.test(document.querySelector('.blg').textContent) && !/바뀌었어요/.test(document.querySelector('.blg').textContent)`, 8000, "다시 정리");
  const pr = String((await aiReqs()).filter(r => /가상 새 항목/.test(String(r.input))).length);
  ok(pr === "1", "새 항목이 들어간 요청");
});

await test(5, "실패 · 멈추기 — 지난 결과 그대로 · 다시 누름 · 요청 거둠", async () => {
  await home("#today/daily");
  await waitFor(`document.querySelector('.blg [data-act="blgrun"]') && !document.querySelector('.blg [data-act="blgrun"]').disabled`, 6000, "정리 단추 켜짐");
  /* 성공 한 번 → 못 읽는 답: 지난 결과 그대로 · 오류 한 줄 · 다시 누를 수 있음 (2/3번) */
  await run(); await waitFor(`document.querySelector('.blg-res')`, 8000, "정리 결과");
  const first = await ev(`document.querySelector('.blg-sum').textContent`);
  await ev(`localStorage.setItem("__blg_mode", "bad"), true`);
  await run(); await waitFor(`/AI 답을 읽지 못했어요/.test(document.querySelector('.blg').textContent)`, 8000, "실패 글");
  ok(await ev(`document.querySelector('.blg-sum').textContent === ${JSON.stringify(first)}`), "지난 결과가 사라짐");
  ok(/아래는 지난 정리예요/.test(await cardText()) && await ev(`!document.querySelector('.blg [data-act="blgrun"]').disabled`), "다시 누를 수 있어야 함");
  await ev(`localStorage.removeItem("__blg_mode"), true`);
  /* 멈추기 — 맥에 간 요청을 거두고 결과 · 오류는 그대로, 늦은 답 없음 (3/3번 → 이제 단추는 꺼지고 이유) */
  await ev(`localStorage.setItem("__ai_delay", "2500"), true`);
  await run();
  await waitFor(`document.querySelector('.blg [data-act="blgstop"]')`, 3000, "멈추기 단추");
  ok(/정리하는 중… 4건/.test(await cardText()), "도는 중 표시");
  await waitFor(`Object.entries(JSON.parse(localStorage.getItem("__fakedb") || "{}")).filter(([p, r]) => /^ai\\//.test(p) && r.data && /밀린 결산/.test(String(r.data.input))).length === 3`, 3000, "세 번째 요청이 맥에 감");
  await ev(`(document.querySelector('.blg [data-act="blgstop"]').click(), true)`);
  await sleep(3200);
  const t = await cardText();
  ok(/멈췄어요/.test(t) && !/AI 답을 읽지 못했어요/.test(t), "멈춤 글: " + t);
  ok(await ev(`document.querySelector('.blg-sum').textContent === ${JSON.stringify(first)}`), "멈춘 뒤 결과가 바뀜(늦은 답)");
  ok(await ev(`Object.entries(JSON.parse(localStorage.getItem("__fakedb") || "{}")).filter(([p, r]) => /^ai\\//.test(p) && r.data && r.data.status === "취소").length >= 1`), "요청 취소 안 됨");
  ok(await ev(`+localStorage.getItem("__blg_n")`) === 2, "멈춘 요청에 가짜 맥이 답함");
  ok(await ev(`document.querySelector('.blg [data-act="blgrun"]').disabled`) && /2시간에 3번까지/.test(t), "세 번 뒤 단추 · 이유: " + t);
  await ev(`localStorage.removeItem("__ai_delay"), true`);
});

await test(6, "같은 자료 2시간 3번 — 네 번째는 꺼짐 · 이유", async () => {
  await home("#today/confirm");
  await waitFor(`document.querySelector('.blg [data-act="blgrun"]') && !document.querySelector('.blg [data-act="blgrun"]').disabled`, 6000, "정리 단추 켜짐");
  for (let i = 1; i <= 3; i++) { await run(); await waitFor(`/가상 정리 ${i}회/.test(document.querySelector('.blg').textContent) && document.querySelector('.blg [data-act="blgrun"]')`, 8000, "정리 " + i); }
  ok(await ev(`document.querySelector('.blg [data-act="blgrun"]').disabled`), "네 번째 단추가 켜짐");
  ok(/2시간에 3번까지/.test(await cardText()), "이유 글");
  ok((await aiReqs()).length === 3, "보낸 수 " + (await aiReqs()).length);
  await ev(`document.querySelector('.blg-close').click(),true`);
  ok(await ev(`!document.querySelector('.blg-res') && document.querySelector('[data-act=blgrun]').disabled`), "결과를 닫은 뒤 제한 또는 표시");
});

await test(7, "폰 390 · 320(터치) — 가로 넘침 없음 · 단추 · 칩 44px", async () => {
  for (const w of [390, 320]) {
    await size(w, 844, true);
    await home("#today/daily");
    await waitFor(`document.querySelector('.blg [data-act="blgrun"]') && !document.querySelector('.blg [data-act="blgrun"]').disabled`, 6000, "정리 단추 켜짐");
    await run(); await waitFor(`document.querySelector('.blg-res')`, 8000, "정리 결과");
    await ev(`(document.querySelector('.blg details summary').click(), true)`);
    for (const h of ["#today/daily", "#notes/led", "#today/confirm"]) {
      await hop(h);
      const m = await ev(`(() => { const b = document.querySelector('.blg'); const r = b.getBoundingClientRect(); const VIS = e => e.getBoundingClientRect().height > 0; return { over: document.documentElement.scrollWidth - innerWidth, left: r.left, right: innerWidth - r.right, small: [...b.querySelectorAll('button, a.chip, summary')].filter(VIS).filter(e => e.getBoundingClientRect().height < 43.5).map(e => e.textContent.trim().slice(0, 20)), wide: [...b.querySelectorAll('*')].filter(e => e.getBoundingClientRect().right > innerWidth + 1).map(e => e.className || e.tagName).slice(0, 4) }; })()`);
      ok(m.over <= 1 && !m.wide.length, `${w} ${h} 가로 넘침 ${m.over} · ${JSON.stringify(m.wide)}`);
      ok(!m.small.length, `${w} ${h} 44px 안 되는 단추: ${JSON.stringify(m.small)}`);
    }
  }
  await size(1280, 900);
});

P.close(); chrome.close(); server.close();
const bad = results.filter(r => r[1] !== "통과");
console.log(`\n${results.length - bad.length}/${results.length} 통과`);
process.exit(bad.length ? 1 : 0);
