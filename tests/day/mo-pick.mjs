#!/usr/bin/env node
/* ☀️ 아침 제안에서 바로 오늘로 고르기(src/home-day.js moPk* · brainy-home.html morningProposal) 확인 — 꾸민 자료만(실제 볼트 · 기록 · 사진 없음), 바깥 연결 없음.
   1 첫 화면(폰 390) — 제안 줄마다 고르기 칸 · 못 고르는 줄(끝 · 아침 live 완료 · 보류 · 목록에 없는 태스크)은 흐린 줄 + 이유 · 고르기만으론 저장 · 맥 명령 없음 · 다시 누르면 풀림
   2 「오늘 안 들어간 것」 — 이어진 태스크만 고르기 · 이미 오늘(하는 중)은 「진행 보기 →」 · 태스크 없는 줄은 글만
   3 「선택 n개 오늘에 담기」 — 고른 것만 · task key · src 아침 · 제안 시간/길이 · 오늘 할 부분 · 기존 줄의 순서 · 시간 · 상태 그대로 · 시간 순 자리 · 담긴 줄은 「📅 오늘에 있음」
   4 되돌리기 한 번 — 서버 값이 담기 전으로
   5 중복 — 다른 기기에서 먼저 같은 태스크를 넣으면 한 번만(고른 것에서 빠지거나 「이미 오늘」)
   6 저장 실패 — 아무것도 안 담고 고른 것 남김 · 알림 → 다시 누르면 한 번만 저장
   7 「진행 보기 →」 → #today/run 에 담은 줄 · 「응 — 이대로 진행」(전체 승인)은 그대로 따로
   8 · 9 폰 390 · 320 — 넘침 없음 · 누를 곳 44px · 고른 뒤 담기 막대가 아래 탭 줄 위에 보임 · 들어올 때 카드 제목이 위 고정 줄에 안 가림
   10 올린 뒤(오늘 계획) — 보이는 최종 줄에서 바로 고르기 · 접힌 제안은 그대로
   돌리기: python3 build.py && node tests/day/mo-pick.mjs        (한 가지만: node tests/day/mo-pick.mjs 3) */
import http from "node:http";
import { readFileSync, existsSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";
import { SEED, TODAY } from "../home/fixtures.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const ONLY = process.argv[2] || "", ONLYS = ONLY.split(","), SHOTS = process.env.SHOTS || "";
const results = [];
const ok = (c, m) => { if (!c) throw new Error(m); };
async function test(no, name, fn) {
  if (ONLY && !ONLYS.includes(String(no))) return;
  const t0 = Date.now(); if (globalThis.__logs) globalThis.__logs.length = 0;
  try { await fn(); const lg = globalThis.__logs || []; if (lg.length) throw new Error("콘솔 오류: " + lg.slice(0, 4).join(" / ")); results.push([no, name, "통과", Date.now() - t0]); console.log(`✓ ${no}. ${name}`); }
  catch (e) { results.push([no, name, "실패: " + e.message, Date.now() - t0]); console.log(`✗ ${no}. ${name}\n   ${e.message}`); }
}

/* ---------- 꾸민 자료 ---------- */
const pad = n => String(n).padStart(2, "0");
const TMR = (() => { const d = new Date(); const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1); return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`; })();
const main = JSON.parse(JSON.stringify(SEED["snapshot/main"]));
main.tasks.push({ title: "T-가상 끝난 일", project: "가방향", status: "완료", due: "", done: 2, total: 2, next: "" });
const MORNING = { date: TODAY, status: "대기", coach: "가상 아침 코치 한 줄.", calN: 0, updatedAt: TODAY + "T06:30:00+09:00",
  rows: [
    { time: "09:00~10:30", what: "가상 강의 Part 3 CH2까지", task: "T-강의 실습 마치기 Part 3" },   /* 진행 · 고름 → 오늘 할 부분 */
    { time: "11:00", what: "따로 콘텐츠 대본 쓰기", task: "T-따로 콘텐츠 대본 쓰기" },              /* 아침 live 완료 → 못 고름 */
    { time: "13:00", what: "가상 산책", task: "" },                                                  /* 태스크 없는 새 일 */
    { time: "", what: "가상 끝난 일", task: "T-가상 끝난 일" },                                       /* 볼트 완료 → 못 고름 */
    { time: "", what: "열린 목록에서 빠진 완료 제안", task: "T-이미 완료" },
    { time: "", what: "아침에 보류한 일", task: "T-가상 보류" },
    { time: "15:00", what: "하위 일 멈춤", task: "T-하위 일 멈춤" },                                  /* 보류 → 못 고름 */
    { time: "", what: "가상 이름만 비슷한 일", task: "T-목록에 없는 가상 태스크" }                     /* 목록에 없음 → 못 고름(비슷한 이름으로 안 이음) */
  ],
  skipped: [
    { what: "T-하위 일 하나", why: "가상 시간 부족", when: TMR },
    { what: "어디에도 없는 일", why: "가상 이유" },     /* 오늘 하는 중 → 진행 보기 */
    { what: "가상 미룬 메모", why: "가상 메모 이유" }      /* 이어진 태스크 없음 → 글만 */
  ],
  live: { date: TODAY, tasks: { "이미 완료": {status: "완료"}, "가상 보류": {status: "보류"}, "따로 콘텐츠 대본 쓰기": { status: "완료", done: 1, total: 1 } } } };
const DAY0 = { date: TODAY, items: [
  { id: "a1", text: "가상 아침 운동", time: "07:00", slot: "", dur: 0, how: "", app: "", t3: false, task: "", src: "확인", state: "done", at: TODAY + "T07:00:00Z", doneAt: TODAY + "T07:30:00Z", kind: "daily" },
  { id: "a2", text: "어디에도 없는 일", time: "08:00", slot: "", dur: 0, how: "", app: "", t3: false, task: "어디에도 없는 일", src: "고름", state: "doing", at: TODAY + "T07:40:00Z", startedAt: TODAY + "T08:00:00Z", kind: "task" },
  { id: "a3", text: "가상 저녁 약속", time: "19:00", slot: "", dur: 60, how: "", app: "", t3: false, task: "", src: "확인", state: "todo", at: TODAY + "T07:41:00Z", kind: "daily" }
], cur: "a2", updatedAt: TODAY + "T08:00:00Z" };
const DSEED = Object.assign({}, SEED, { "snapshot/main": main, "morning/main": MORNING, [`day/${TODAY}`]: DAY0 });

/* ---------- 브라우저 ---------- */
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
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
const chrome = await launch();
const P = await openPage(chrome.port);
const logs = globalThis.__logs = [];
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
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = ${JSON.stringify(DSEED)}; window.confirm = function () { return true; };` });
async function size(width, height, mobile = false) { await P.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile }); await P.send("Emulation.setTouchEmulationEnabled", { enabled: mobile }); }
const ev = (x) => P.evaluate(x);
async function waitFor(expr, ms = 8000, what = expr) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`)) return; } catch (e) {} await sleep(80); }
  throw new Error("기다려도 안 됨: " + what);
}
async function shot(name) { if (!SHOTS) return; mkdirSync(SHOTS, { recursive: true }); const r = await P.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false }); writeFileSync(join(SHOTS, name + ".png"), Buffer.from(r.data, "base64")); }
const homeReady = `document.querySelector('#app .head') && !/불러오는 중/.test(document.querySelector('#app').textContent.slice(0, 600))`;
const dayReady = `document.querySelector('#today-day') && !/서버에서 읽는 중/.test(document.querySelector('#today-day').textContent)`;
/* 새로 열기 — 꾸민 자료로 처음부터(기기 저장 비움). #today 에서 오늘 하루를 한 번 읽은 뒤 아침 칸으로 */
async function fresh() {
  await P.send("Page.navigate", { url: BASE + "/__blank" }); await sleep(150);
  await ev(`localStorage.clear(), sessionStorage.clear(), indexedDB.deleteDatabase("brainy-cache"), true`); await sleep(100);
  await P.send("Page.navigate", { url: BASE + "/home/index.html#today/run" }); await sleep(200);
  await waitFor(homeReady, 12000, "홈 화면"); await waitFor(dayReady, 8000, "오늘 하루 읽기");
  await ev(`location.hash = "#today/morning", true`);
  await waitFor(`document.querySelector('#today-settle .mopk-list')`, 6000, "아침 제안 고르기 목록");
  await sleep(200);
}
const click = (sel) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.scrollIntoView({ block: "center" }); e.click(); return true; })()`);
const selBtn = (name) => `[...document.querySelectorAll('#today-settle [data-act="daymo-sel"]')].find(b => b.querySelector('b').textContent === ${JSON.stringify(name)})`;
const pick = (name) => ev(`(() => { const b = ${selBtn(name)}; if (!b) return false; b.scrollIntoView({ block: "center" }); b.click(); return true; })()`);
const dayDoc = () => ev(`(window.__fakeDocs()["day/${TODAY}"] || {}).data || null`);
const items = () => ev(`[...document.querySelectorAll('#today-settle li.mopk-r')].map(li => ({ t: li.querySelector('b').textContent, btn: !!li.querySelector('button[data-act="daymo-sel"]'), on: li.querySelector('[aria-pressed="true"]') ? 1 : 0, no: (li.querySelector('[data-mopk-no]') || {}).getAttribute ? li.querySelector('[data-mopk-no]').getAttribute('data-mopk-no') : "", see: !!li.querySelector('a[href="#today/run"]'), skip: !!li.closest('.mopk-skip') }))`);
const foot = () => ev(`(() => { const g = document.querySelector('#today-settle [data-act="daymo-go"]'); const m = document.querySelector('#today-settle .mopk-msg'); return { go: g ? g.textContent.trim() : "", dis: g ? g.disabled : null, msg: m ? m.textContent.trim() : "" }; })()`);
const cmdDocs = () => ev(`Object.keys(window.__fakeDocs()).filter(k => /^cmd\\//.test(k)).length`);
const openSkip = async () => { if (await ev(`!document.querySelector('#today-settle .mopk-skip') || !document.querySelector('#today-settle .mopk-skip').getBoundingClientRect().height`)) { await click('#today-settle [data-act="fold"][data-k="moskip"]'); await sleep(250); } };

await size(390, 844, true);

await test(1, "첫 화면(폰) — 줄마다 고르기 · 못 고르는 줄은 이유 · 고르기만으론 저장 안 함", async () => {
  await fresh();
  const it = (await items()).filter(x => !x.skip);
  ok(it.length === 8, "제안 줄 수: " + JSON.stringify(it));
  const by = Object.fromEntries(it.map(x => [x.t, x]));
  ok(by["가상 강의 Part 3 CH2까지"].btn && by["가상 산책"].btn, "고를 수 있는 줄에 고르기 칸 없음: " + JSON.stringify(it));
  ok(by["따로 콘텐츠 대본 쓰기"].no === "끝" && by["가상 끝난 일"].no === "끝", "끝(아침 live · 볼트) 줄을 고를 수 있음: " + JSON.stringify(it));
  ok(by["열린 목록에서 빠진 완료 제안"].no === "끝" && by["아침에 보류한 일"].no === "보류", "아침 상태 유실");
  ok(by["하위 일 멈춤"].no === "보류", "보류 줄: " + JSON.stringify(by["하위 일 멈춤"]));
  ok(by["가상 이름만 비슷한 일"].no === "태스크 목록에 없음", "목록에 없는 태스크가 이어지거나 고를 수 있음: " + JSON.stringify(by["가상 이름만 비슷한 일"]));
  const f0 = await foot(); ok(f0.dis && /선택 0개/.test(f0.go), "처음 담기 단추: " + JSON.stringify(f0));
  const before = JSON.stringify(await dayDoc()), c0 = await cmdDocs(), mo0 = await ev(`JSON.stringify(window.__fakeDocs()["morning/main"].data)`);
  await pick("가상 강의 Part 3 CH2까지"); await pick("가상 산책"); await sleep(200);
  const f1 = await foot(); ok(!f1.dis && f1.go === "선택 2개 오늘에 담기", "2개 고른 뒤 담기 단추: " + JSON.stringify(f1));
  ok((await items()).filter(x => x.on).length === 2, "고른 표시");
  await sleep(400);
  ok(JSON.stringify(await dayDoc()) === before, "고르기만으로 오늘 문서가 바뀜");
  ok((await cmdDocs()) === c0, "고르기만으로 맥 명령이 나감");
  ok(await ev(`JSON.stringify(window.__fakeDocs()["morning/main"].data)`) === mo0, "아침 제안 문서가 바뀜");
  await pick("가상 산책"); await sleep(150);
  ok((await foot()).go === "선택 1개 오늘에 담기", "다시 누르면 풀림");
  ok(await ev(`/응 — 이대로 진행/.test(document.querySelector('#today-settle [data-act="moyes"]').textContent)`), "전체 승인 단추가 사라짐");
  await shot("1-first-390");
});

await test(2, "오늘 안 들어간 것 — 이어진 태스크만 고르기 · 오늘 하는 중은 진행 보기 · 나머지는 글만", async () => {
  await openSkip();
  const sk = (await items()).filter(x => x.skip), by = Object.fromEntries(sk.map(x => [x.t, x]));
  ok(sk.length === 3, "안 들어간 것 줄 수: " + JSON.stringify(sk));
  ok(by["하위 일 하나"].btn, "이어진 태스크를 못 고름: " + JSON.stringify(by["하위 일 하나"]));
  ok(!by["어디에도 없는 일"].btn && /하는 중/.test(by["어디에도 없는 일"].no) && by["어디에도 없는 일"].see, "오늘 하는 중 줄: " + JSON.stringify(by["어디에도 없는 일"]));
  ok(!by["가상 미룬 메모"].btn && !by["가상 미룬 메모"].see, "태스크 없는 줄에 고르기: " + JSON.stringify(by["가상 미룬 메모"]));
  ok(await ev(`/가상 시간 부족 · 미룬 날/.test(document.querySelector('#today-settle .mopk-skip').textContent)`), "안 들어간 이유 · 미룬 날이 안 보임");
  await pick("하위 일 하나"); await sleep(150);
  ok((await foot()).go === "선택 2개 오늘에 담기", "안 들어간 것에서 고른 수가 합쳐지지 않음: " + JSON.stringify(await foot()));
});

await test(3, "선택 n개 오늘에 담기 — 고른 것만 · 관계 · 시간 · 기존 줄 그대로", async () => {
  await click('#today-settle [data-act="daymo-go"]');
  await waitFor(`/오늘 진행에 2개 담았어요/.test((document.querySelector('#today-settle .mopk-msg') || {}).textContent || "")`, 4000, "담은 알림");
  const d = await dayDoc(), L = d.items;
  ok(L.length === 5, "줄 수: " + L.map(x => x.text).join("|"));
  ok(JSON.stringify(L.filter(x => /^a\d$/.test(x.id)).map(x => [x.id, x.time, x.state])) === JSON.stringify([["a1", "07:00", "done"], ["a2", "08:00", "doing"], ["a3", "19:00", "todo"]]), "기존 줄이 바뀜: " + JSON.stringify(L));
  ok(d.cur === "a2", "지금 하는 일이 바뀜: " + d.cur);
  const k = L.find(x => x.task === "강의 실습 마치기 Part 3"), h = L.find(x => x.task === "하위 일 하나");
  ok(k && k.src === "아침" && k.time === "09:00" && k.dur === 90 && k.part === "가상 강의 Part 3 CH2까지" && k.text === "강의 실습 마치기 Part 3" && k.state === "todo", "강의 줄: " + JSON.stringify(k));
  ok(h && h.src === "아침" && !h.time, "안 들어간 것에서 고른 줄: " + JSON.stringify(h));
  ok(!L.some(x => /산책/.test(x.text)), "풀어 둔 줄이 담김");
  ok(L.map(x => x.id).join(",").startsWith("a1,a2,") && L.indexOf(k) === 2 && L.indexOf(h) === 4, "넣은 자리(시간 순 · 없으면 끝): " + L.map(x => x.text).join("|"));
  const by = Object.fromEntries((await items()).map(x => [x.t, x]));
  ok(!by["가상 강의 Part 3 CH2까지"].btn && /오늘에 있음/.test(by["가상 강의 Part 3 CH2까지"].no) && by["가상 강의 Part 3 CH2까지"].see, "담긴 줄이 아직 고를 수 있음: " + JSON.stringify(by["가상 강의 Part 3 CH2까지"]));
  ok(!(await foot()).go && !(await items()).some(x => x.on), "담은 뒤 고른 것이 남음");
  ok(await ev(`(() => { const a = document.querySelector('.mopk-msg a'); const r = a.getBoundingClientRect(); return r.top > 0 && r.bottom < innerHeight && a.contains(document.elementFromPoint(r.left+r.width/2, r.top+r.height/2)); })()`), "진행 보기 가림");
  await shot("3-added-390");
});

await test(4, "되돌리기 한 번 — 담기 전으로", async () => {
  const other = await dayDoc();
  other.items.push({ ...other.items[0], text: "다른 기기에서 새로 넣은 일", id: "a4" });
  other.updatedAt = new Date().toISOString();
  await ev(`(window.__fakeRemoteSet(${JSON.stringify(`day/${TODAY}`)}, ${JSON.stringify(other)}), true)`); await sleep(400);
  ok(await click('#today-settle [data-act="daymo-undo"]'), "되돌리기 단추 없음");
  await waitFor(`/되돌렸어요/.test((document.querySelector('#today-settle .mopk-msg') || {}).textContent || "")`, 4000, "되돌림 알림");
  const L = (await dayDoc()).items;
  ok(L.map(x => x.id).join(",") === "a1,a2,a3,a4", "되돌린 뒤 서버 값: " + L.map(x => x.text).join("|"));
  ok(!(await ev(`!!document.querySelector('#today-settle [data-act="daymo-undo"]')`)), "되돌리기가 두 번 됨");
});

await test(5, "중복 — 다른 기기에서 먼저 넣은 태스크는 한 번만", async () => {
  await pick("가상 강의 Part 3 CH2까지"); await pick("가상 산책"); await sleep(150);
  const cur = await dayDoc();
  const other = JSON.parse(JSON.stringify(cur)); other.items.push({ id: "o1", text: "강의 실습 마치기 Part 3", time: "", slot: "", dur: 0, how: "", app: "", t3: false, task: "강의 실습 마치기 Part 3", src: "고름", state: "todo", at: new Date().toISOString(), kind: "task" });
  other.updatedAt = new Date().toISOString();
  await ev(`(window.__fakeRemoteSet(${JSON.stringify(`day/${TODAY}`)}, ${JSON.stringify(other)}), true)`); await sleep(400);
  const f = await foot(); ok(f.go === "선택 1개 오늘에 담기", "다른 기기에서 넣은 일이 고른 것에 남음: " + JSON.stringify(f));
  await click('#today-settle [data-act="daymo-go"]');
  await waitFor(`/1개 담았어요/.test((document.querySelector('#today-settle .mopk-msg') || {}).textContent || "")`, 4000, "담은 알림");
  const L = (await dayDoc()).items;
  ok(L.filter(x => x.task === "강의 실습 마치기 Part 3").length === 1, "같은 태스크가 두 번: " + L.map(x => x.text).join("|"));
  ok(L.filter(x => x.text === "가상 산책" && x.time === "13:00" && !x.task && x.kind === "daily").length === 1, "새 일 줄: " + JSON.stringify(L));
  ok(L.findIndex(x => x.text === "가상 산책") < L.findIndex(x => x.id === "a3"), "13시 줄이 19시 줄 뒤로 감");
  /* 같은 글 새 일도 다시 못 고름 */
  ok(/오늘에 있음/.test((await items()).find(x => x.t === "가상 산책").no), "담은 새 일을 다시 고를 수 있음");
  /* 처음 목록으로 되돌림 — 다른 기기가 방금 쓴 것처럼 새 시각(옛 시각이면 앱이 막 쓴 자기 사본을 지키느라 안 받는다 — 그게 맞는 동작) */
  await ev(`(() => { const d = ${JSON.stringify(DAY0)}; d.updatedAt = new Date().toISOString(); window.__fakeRemoteSet(${JSON.stringify(`day/${TODAY}`)}, d); return true; })()`); await sleep(400);
});

await test(6, "저장 실패 — 아무것도 안 담고 고른 것 남김 → 다시 누르면 한 번만", async () => {
  await ev(`localStorage.setItem("__fail", JSON.stringify({ upsert: "day/" })), true`);
  await pick("가상 강의 Part 3 CH2까지"); await sleep(150);
  await click('#today-settle [data-act="daymo-go"]');
  await waitFor(`/저장하지 못해 아무것도 담지 않았어요/.test(document.getElementById('today-settle').textContent)`, 4000, "실패 알림");
  ok((await dayDoc()).items.length === 3, "실패했는데 서버 값이 바뀜");
  const f = await foot(); ok(f.go === "선택 1개 오늘에 담기" && !f.dis, "실패 뒤 고른 것이 사라짐: " + JSON.stringify(f));
  ok((await items()).find(x => x.t === "가상 강의 Part 3 CH2까지").btn, "실패 뒤 줄이 오늘에 있다고 보임");
  await ev(`localStorage.removeItem("__fail"), true`);
  await click('#today-settle [data-act="daymo-go"]');
  await waitFor(`/1개 담았어요/.test((document.querySelector('#today-settle .mopk-msg') || {}).textContent || "")`, 4000, "다시 담기");
  ok((await dayDoc()).items.filter(x => x.task === "강의 실습 마치기 Part 3").length === 1, "다시 눌러 두 번 저장됨");
});

await test(7, "진행 보기 → #today/run 에 담은 줄 · 전체 승인은 따로", async () => {
  ok(await ev(`/응 — 이대로 진행/.test((document.querySelector('#today-settle [data-act="moyes"]') || {}).textContent || "")`), "전체 승인 단추가 사라짐");
  const c0 = await cmdDocs();
  ok(await click('#today-settle .mopk-msg a[href="#today/run"]'), "진행 보기 링크 없음");
  await waitFor(`location.hash === "#today/run" && document.querySelector('#today-run ol.dq-list')`, 5000, "진행 칸");
  await sleep(300);
  const t = await ev(`[...document.querySelectorAll('#today-run ol.dq-list > li')].map(li => li.textContent).join(" | ")`);
  ok(/강의 실습 마치기 Part 3/.test(t) && /가상 강의 Part 3 CH2까지/.test(t), "진행 칸에 담은 줄(오늘 할 부분)이 없음: " + t);
  /* 2026-12-23 — #today/run = 오늘 실행 ▶ 진행 탭(제자리 교체 · 스크롤 없이 첫 화면) */
  const top = await ev(`({ t: Math.round(document.getElementById('today-run').getBoundingClientRect().top), h: innerHeight, p: document.getElementById('today-pane')?.getAttribute('data-pane'), sel: document.querySelector('#sb-run')?.getAttribute('aria-selected') })`);
  ok(top.p === "run" && top.sel === "true" && top.t > -5 && top.t < top.h - 200, "진행 칸으로 안 감: " + JSON.stringify(top));
  ok((await cmdDocs()) === c0, "담기가 맥 명령을 보냄");
});

for (const W of [390, 320]) {
  await test(W === 390 ? 8 : 9, `폰 ${W} — 넘침 없음 · 44px · 담기 막대 보임 · 제목 안 가림`, async () => {
    await size(W, W === 390 ? 844 : 640, true);
    await fresh();
    const head = await ev(`(() => { const h = document.querySelector('#today-settle .card h2'); const r = h.getBoundingClientRect();
      const cov = [...document.elementsFromPoint(Math.min(r.left + 20, innerWidth - 2), r.top + r.height / 2)]; return { top: r.top, bottom: r.bottom, hit: cov[0] === h || h.contains(cov[0]) }; })()`);
    ok(head.hit && head.top >= 0, "카드 제목이 위 고정 줄에 가림: " + JSON.stringify(head));
    await openSkip();
    await pick("가상 강의 Part 3 CH2까지"); await sleep(150);
    await ev(`document.querySelector('#today-settle .mopk-list li').scrollIntoView({ block: "start" }), true`); await sleep(200);
    const ph = await ev(`(() => { const V = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
      const bs = [...document.querySelectorAll('#today-settle .mopk-list button, #today-settle .mopk-foot button, #today-settle .mopk-msg button, #today-settle .mopk-msg a.btn, #today-settle a.mopk-see')].filter(V);
      const go = document.querySelector('#today-settle [data-act="daymo-go"]'), gr = go.getBoundingClientRect(), tabs = document.querySelector('.tabs'), tr = tabs ? tabs.getBoundingClientRect() : { top: innerHeight };
      const hit = document.elementFromPoint(gr.left + gr.width / 2, gr.top + gr.height / 2);
      return { w: document.documentElement.scrollWidth, small: bs.filter(b => b.getBoundingClientRect().height < 43.5).map(b => b.textContent.trim()).slice(0, 5),
        over: [...document.querySelectorAll('#today-settle *')].filter(V).filter(e => e.getBoundingClientRect().right > ${W + 1}).map(e => e.className || e.tagName).slice(0, 5),
        go: { top: gr.top, bottom: gr.bottom, tabsTop: tr.top, hit: hit === go || go.contains(hit) } }; })()`);
    await shot(`8-phone-${W}`);
    ok(ph.w <= W && !ph.over.length, "넘침: " + JSON.stringify(ph));
    ok(!ph.small.length, "44px 안 되는 단추: " + ph.small);
    ok(ph.go.hit && ph.go.bottom <= ph.go.tabsTop + 1 && ph.go.top > 0, "담기 막대가 안 보이거나 가림: " + JSON.stringify(ph.go));
  });
}

await test(10, "올린 뒤(오늘 계획) — 보이는 최종 줄에서 바로 고르기 · 접힌 제안은 그대로", async () => {
  await size(390, 844, true);
  await fresh();
  const up = Object.assign({}, MORNING, { status: "올림", final: [{ time: "10:00", what: "가상 최종 산책", task: "" }, { time: "", what: "광고 세트 만들기", task: "T-광고 세트 만들기" }] });
  await ev(`(window.__fakeRemoteSet("morning/main", ${JSON.stringify(up)}), true)`);
  await waitFor(`/오늘 계획/.test(document.querySelector('#today-settle .card h2').textContent)`, 4000, "올림 카드");
  const vis = await ev(`[...document.querySelectorAll('#today-settle .card > ul.mopk-list li.mopk-r')].map(li => li.querySelector('b').textContent)`);
  ok(JSON.stringify(vis) === JSON.stringify(["가상 최종 산책", "광고 세트 만들기"]), "보이는 최종 줄: " + JSON.stringify(vis));
  ok(await ev(`!document.querySelector('#today-settle [data-k="moFull"]').closest('.fold').classList.contains('open')`), "제안 접기가 열려 있음");
  await pick("가상 최종 산책"); await pick("광고 세트 만들기"); await sleep(150);
  ok((await foot()).go === "선택 2개 오늘에 담기", "담기 막대: " + JSON.stringify(await foot()));
  await click('#today-settle [data-act="daymo-go"]');
  await waitFor(`/2개 담았어요/.test((document.querySelector('#today-settle .mopk-msg') || {}).textContent || "")`, 4000, "담은 알림");
  const L = (await dayDoc()).items;
  ok(L.some(x => x.text === "가상 최종 산책" && x.time === "10:00") && L.some(x => x.task === "광고 세트 만들기" && x.src === "아침"), "최종 줄 담기: " + JSON.stringify(L));
  await shot("10-up-390");
});

console.log(`\n${results.filter(r => r[2] === "통과").length}/${results.length} 통과`);
chrome.close(); server.close();
process.exit(results.every(r => r[2] === "통과") ? 0 : 1);
