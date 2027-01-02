#!/usr/bin/env node
/* Brainy 홈 태스크 「한눈에」 · 실행 앱 잇기 · 돌아오면 맞추기 (2026-12-18 동욱 「테스크가 어떤 일인지에 대한 설명이 없어 … 컨텐츠 관제나 다른 앱에서 진행된다면 … 동기해도 반드시」)
   run.mjs 와 같은 틀 — 조립한 home/index.html 을 머리 없는 Chrome 으로, 서버만 가짜(tests/px/fake-supabase.js). 바깥 연결 · 돈 드는 호출 없음. 꾸민 자료만.
   돌리기: python3 build.py && node tests/home/brief.mjs        (한 가지만: node tests/home/brief.mjs 3)
   1 펼친 줄 한눈에 — AI가 한 일 → 지금 내가 할 일(기준 원문 + 번호 · 출처) → 정할 것 → 진척(상태 · 완료 기준 n/N · 최근 로그) → 프로젝트 목표 → 이 일의 목표(노트 「왜」) → 💬 이 일 AI와 대화 → 남은 기준(바로 할 일과 안 겹침) · 열 곳
   2 「왜」 없으면 목적은 「설명이 아직 없어요」(프로젝트 결과물은 위 프로젝트 목표 한 줄에만 — 되풀이 안 함) · 광고 실습 과 근거 · 오늘 탭 접힌 줄도 한눈에 · 대화 단추
   3 관제 — 펼치기 전엔 cw.data/main 안 읽음 · 채널 이름 → #b/<채널> · 편 제목 → #w/<채널>/<편> · 맞는 채널 없음 → 작업실(엉뚱한 채널 아님) · 직접 정한 관제는 첫 화면
   4 다른 앱에서 체크 · 상태 · 로그(taskwork synced:false) → 새로 안 읽어도 바로 보임(반영 대기 표시) · 밤 점검 「다음」이 끝났으면 다음 기준으로 · 완료로 바꾼 일은 끝 + 반영 대기
   5 볼트에 들어간 뒤(synced:true) 돌아오면 작업실 기록을 다시 읽어 반영 대기 표시가 사라짐
   6 폰 390 — 펼친 한눈에 가로 넘침 없음 */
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

/* 꾸민 자료 — fixtures 위에 관제 채널 · 작업실 「왜」 · 완료 기준을 더한다 */
const KEY_A = "강의 실습 마치기 Part 3", KEY_C = "광고 세트 만들기";
const T_BRAND = "예시채널 첫 대본 회차 돌리기", W_TITLE = "나무를 심을 때 준비할 도구 세 가지", T_WORK = W_TITLE + " 영상 마무리", W_KEY = "2026-11-20 " + W_TITLE;
const T_NOCH = "따로 콘텐츠 대본 쓰기";
const snap = BASE_SEED["snapshot/main"];
const SEED = JSON.parse(JSON.stringify(BASE_SEED));
SEED["snapshot/main"] = { ...snap, tasks: snap.tasks.concat([
  { title: "T-" + T_BRAND, project: "다따로", status: "할일", due: "", done: 0, total: 0, next: "" },
  { title: "T-" + T_WORK, project: "다따로", status: "할일", due: "", done: 0, total: 0, next: "" }]) };
SEED["pw.data/main"] = { ...BASE_SEED["pw.data/main"], projects: [{ name: "가 프로젝트 큰 방향", about: "개요 글", deliverable: "큰 방향 산출물" }], tasks: [
  { ...BASE_SEED["pw.data/main"].tasks[0], why: "", crit: [{ t: "세트 하나 만들기", done: false, box: 0, sub: false }] },
  { ...BASE_SEED["pw.data/main"].tasks[1], next: "", why: "꾸민 이유 — 강의 3부를 실습으로 끝내야 다음 과정을 열 수 있다", crit: [
    { t: "CH1 실습", done: true, box: 0, sub: false }, { t: "CH2 실습 칸 열기", done: false, box: 1, sub: false }, { t: "CH3 확인 문제", done: false, box: 2, sub: false }] }, ...BASE_SEED["pw.data/main"].tasks.slice(2)] };
SEED["cw.data/main"] = { brands: [
  { id: "demo-channel", name: "예시채널", alias: "", plan: { scripts: [{ title: "대본 하나" }, { title: "대본 둘" }] }, works: [
    { key: W_KEY, title: W_TITLE, next: "② 대본 — 팀이 쓰는 중", finished: false },
    { key: "2026-11-20 꽃씨를 심은 날", title: "꽃씨를 심은 날", next: "", finished: true }] },
  { id: "sample-two", name: "다른 주제 채널", alias: "", plan: { scripts: [] }, works: [] }] };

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
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = ${JSON.stringify(SEED)}; window.confirm = function () { return true; };` });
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
const ok = (c, m) => { if (!c) throw new Error(m); };
const results = [];
async function test(no, name, fn) {
  if (ONLY && ONLY !== String(no)) return;
  logs.length = 0;
  try { await fn(); if (logs.length) throw new Error("콘솔 오류: " + logs.slice(0, 4).join(" / ")); results.push([no, "통과"]); console.log(`✓ ${no}. ${name}`); }
  catch (e) { results.push([no, "실패"]); console.log(`✗ ${no}. ${name}\n   ${e.message}${logs.length ? "\n   콘솔: " + logs.slice(0, 5).join(" / ") : ""}`); }
}
const row = k => `[...document.querySelectorAll('.tk.tk-c')].find(t => t.getAttribute('data-k') === ${JSON.stringify(k)})`;
async function openRow(k) {
  await waitFor(`${row(k)}`, 6000, "줄 " + k);
  if (!(await ev(`${row(k)}.classList.contains('open')`))) await ev(`(() => { const b = document.querySelector('.tk-h[data-k=${JSON.stringify(k)}]'); b.scrollIntoView({ block: "center" }); b.click(); return true; })()`);
  await waitFor(`${row(k)}.classList.contains('open')`, 3000, "열림 " + k);
}
/* 태스크 안 대화 칸(.tt)은 자기 완료 기준을 따로 보여 준다 — 한눈에 글만 본다 */
const brief = k => ev(`(() => { const b = ${row(k)}.querySelector('.tk-brief'); if (!b) return ""; const c = b.cloneNode(true); c.querySelectorAll('.tt').forEach(e => e.remove()); return c.textContent; })()`);
const href = k => ev(`(() => { const a = ${row(k)}.querySelector('a.specialist') || ${row(k)}.querySelector('a.tk-chatb'); return a ? a.getAttribute('href') : ""; })()`);
const gets = p => ev(`window.__FAKELOG.filter(x => x[0] === "get" && x[1] === ${JSON.stringify(p)}).length`);
const putDoc = (p, data) => ev(`(window.__fakeRemoteSet(${JSON.stringify(p)}, ${JSON.stringify(data)}), true)`);

await test(1, "펼친 줄 한눈에 — 프로젝트 목표 · 이 일의 목적 · 바로 할 일 · 진척 · 대화 · 남은 기준 · 열 곳", async () => {
  await home("#work/tasks");
  await openRow(KEY_A);
  await waitFor(`/꾸민 이유/.test((${row(KEY_A)}.querySelector('.tk-brief') || {}).textContent || "")`, 5000, "작업실 「왜」");
  const b = await brief(KEY_A);
  ok(/프로젝트 목표\s*「가 프로젝트 큰 방향」 큰 방향 산출물/.test(b), "프로젝트 목표: " + b);
  ok(/이 일의 목표\s*꾸민 이유 — 강의 3부를 실습으로/.test(b), "이 일의 목적: " + b);
  ok(/완료 기준\s*1\/3/.test(b), "완료 기준 수: " + b);
  ok(/남은 기준\s*3\. CH3 확인 문제/.test(b) && (b.match(/CH2 실습 칸 열기/g) || []).length === 1, "남은 기준(바로 할 일과 겹치면 안 됨): " + b);
  ok(/진척\s*진행 · 완료 기준 1\/3.*꾸민 진행 로그/.test(b) && !/진행 · \S+ 진행 꾸민/.test(b), "진척 · 최근 로그(상태 말 되풀이 없이): " + b);
  ok(/지금 내가 할 일\s*2\. CH2 실습 칸 열기 \(남은 첫 완료 기준\)/.test(b), "바로 할 일 · 기준 원문 · 번호 · 출처: " + b);
  const ord = await ev(`(() => { const B = ${row(KEY_A)}.querySelector('.tk-brief'), k = [...B.children]; return { ks: [...B.querySelectorAll(':scope > .tb-r > .tb-k')].map(x => x.textContent.trim()).join("|"), chat: k.findIndex(x => x.classList.contains('tk-chat')), crit: k.findIndex(x => x.classList.contains('tb-crit')) }; })()`);
  ok(ord.ks === "🏁 끝나면|📍 어디서 왔나|🧭 단계|🖊 지금 정할 것|🙋 지금 내가 할 일|🤖 AI가 한 일|진척|남은 기준" && ord.chat > 0 && ord.chat < ord.crit, "순서 · 대화 단추는 긴 기준 위: " + JSON.stringify(ord));
  ok(/열 곳: 강의 실습 — 같은 이름의 태스크/.test(b), "열 곳 근거: " + b);
  ok(await ev(`/기준 할 일 3 · 완료 1 · 남음 2/.test(${row(KEY_A)}.querySelector('.tk-h').textContent)`), "한 줄 기준 수");
});

await test(2, "「왜」 없으면 목적 비움(목표 한 줄만) · 광고 실습 과 근거 · 오늘 탭 접힌 줄에도", async () => {
  await home("#work/tasks");
  await openRow(KEY_C);
  await waitFor(`/설명이 아직 없어요/.test((${row(KEY_C)}.querySelector('.tk-brief') || {}).textContent || "")`, 5000, "「왜」 없음");
  const b = await brief(KEY_C);
  ok(/프로젝트 목표\s*「가 프로젝트 큰 방향」 큰 방향 산출물/.test(b) && /이 일의 목표\s*설명이 아직 없어요/.test(b) && (b.match(/큰 방향 산출물/g) || []).length === 1, "목표 한 줄 · 목적 비움(되풀이 없이): " + b);
  ok(/지금 내가 할 일\s*C1 과 실습 칸 열기 \(태스크 노트 「다음 한 걸음」\)/.test(b), "노트 다음 한 걸음: " + b);
  ok(await ev(`!${row(KEY_C)}.querySelector('.tb-next .tb-ck') && ${row(KEY_C)}.querySelectorAll('.tb-crit .tb-ck[aria-label="세트 하나 만들기"]').length === 1`), "내용이 다른 바로 할 일에 체크 칸 · 기준 원문이 남은 기준에 없음");
  ok(/열 곳: 광고 실습 C1 과 — 작업실이 이 태스크와 이어 둔 과/.test(b), "광고 과 근거: " + b);
  /* 오늘 탭 — 「아직 A~D 안 정한 일」 줄(다 펼친 모양)도 한눈에 · A·B 태스크는 ☀️ 추천 탭(2026-12-23 안쪽 탭) */
  await home("#today/pick", false);
  await waitFor(`document.querySelector('#today-prio .tk-brief')`, 5000, "오늘 탭 한눈에");
  ok(await ev(`!!document.querySelector('#today-prio .tk-brief .tk-chatb')`), "오늘 탭 줄에 이 일 톡방 · 대화 단추");
});

await test(3, "관제 — 펼칠 때만 읽기 · 채널 → #b · 편 → #w · 맞는 채널 없음 → 작업실 · 직접 정한 관제", async () => {
  await home("#work/tasks");
  await sleep(600);
  ok((await gets("cw.data/main")) === 0, "펼치기 전에 관제 문서를 읽음");
  ok(await ev(`${row(T_BRAND)}.querySelectorAll(':scope > .fbody *').length <= 2`), "닫힌 줄의 속까지 미리 그림(램)");   /* 속은 펼칠 때 그린다 (2027-01-02) */
  await openRow(T_BRAND);
  await waitFor(`${row(T_BRAND)}.querySelector('a.specialist').getAttribute('href') === "../cw/#b/demo-channel"`, 5000, "채널 주소");
  ok((await gets("cw.data/main")) === 1, "관제 문서 읽은 수: " + (await gets("cw.data/main")));
  let b = await brief(T_BRAND);
  ok(/관제 「예시채널」 채널 — 편은 정해지지 않았어요. 편 2개\s*\(끝 1\) · 대본 후보 2개/.test(b), "관제 진행: " + b);
  ok(/열 곳: 콘텐츠 관제 「예시채널」 채널 — 편은 정해지지 않았어요/.test(b), "열 곳 근거: " + b);
  ok(await ev(`/콘텐츠 관제 · 예시채널 새 탭에서 열기/.test(${row(T_BRAND)}.querySelector('a.specialist').textContent)`), "단추 이름");
  await openRow(T_WORK); b = await brief(T_WORK);
  ok((await href(T_WORK)) === "../cw/#w/demo-channel/" + encodeURIComponent(W_KEY), "편 주소: " + (await href(T_WORK)));
  ok(/관제 편 「나무를 심을 때 준비할 도구 세 가지」 — ② 대본 — 팀이 쓰는 중/.test(b), "편 진행: " + b);
  await openRow(T_NOCH); b = await brief(T_NOCH);
  ok((await href(T_NOCH)) === "#work/pw/t/" + encodeURIComponent(T_NOCH), "맞는 채널 없는 일 → 작업실: " + (await href(T_NOCH)));
  ok(/콘텐츠 관제에서 이 일의 채널 · 편을 못 찾았어요/.test(b), "못 찾은 근거: " + b);
  ok((await gets("cw.data/main")) === 1, "관제 문서를 또 읽음: " + (await gets("cw.data/main")));
  /* 직접 정한 관제 — 맞는 채널이 없어도 그 앱(첫 화면) */
  await ev(`(() => { document.querySelector('[data-act="tkappopen"][data-k=${JSON.stringify(T_NOCH)}]').click(); return true; })()`);
  await waitFor(`document.querySelector('select[data-tkapp=${JSON.stringify(T_NOCH)}]')`, 3000, "앱 고르기");
  await ev(`(() => { const s = document.querySelector('select[data-tkapp=${JSON.stringify(T_NOCH)}]'); s.value = "cw"; s.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`);
  await waitFor(`${row(T_NOCH)}.querySelector('a.specialist').getAttribute('href') === "../cw/"`, 4000, "직접 정한 관제");
  b = await brief(T_NOCH); ok(/열 곳: 콘텐츠 관제 — 직접 정한 앱/.test(b), "직접 정함 근거: " + b);
});

await test(4, "다른 앱에서 누른 것 — 새로 안 읽어도 바로(반영 대기) · 밤 점검 다음이 끝났으면 다음 기준 · 완료로 바꾼 일", async () => {
  await home("#work/tasks");
  await openRow(KEY_A);
  await waitFor(`/꾸민 이유/.test((${row(KEY_A)}.querySelector('.tk-brief') || {}).textContent || "")`, 5000);
  const n0 = await gets("pw.data/main"), at = new Date().toISOString();
  await putDoc("taskwork/pw-k2", { task: KEY_A, from: "프로젝트 작업실", status: "", steps: { 1: true }, log: [{ at, text: "CH2 끝냄" }], synced: false, updatedAt: at });
  await waitFor(`/완료 기준\\s*2\\/3/.test((${row(KEY_A)}.querySelector('.tk-brief') || {}).textContent || "")`, 5000, "체크 반영");
  const b = await brief(KEY_A);
  ok(/앱에서 체크 · 볼트 반영 대기/.test(b), "반영 대기 표시: " + b);
  ok(/지금 내가 할 일\s*3\. CH3 확인 문제 \(남은 첫 완료 기준 · 앱에서 체크한 것 반영\)/.test(b), "다음 기준으로: " + b);
  ok(/CH2 끝냄 \(반영 대기\)/.test(b), "앱 로그: " + b);
  ok(await ev(`/기준 할 일 3 · 완료 2 · 남음 1/.test(${row(KEY_A)}.querySelector('.tk-h').textContent)`), "한 줄 기준 수");
  ok((await gets("pw.data/main")) === n0, "작업실 문서를 다시 읽음(받는 묶음만으로 돼야)");
  /* 다른 앱에서 완료로 — 끝 + 반영 대기(노트에 들어간 것처럼 보이지 않게) */
  await putDoc("taskwork/cr-x1", { task: "하위 일 하나", from: "강의 실습", status: "완료", steps: {}, log: [], synced: false, updatedAt: new Date().toISOString() });
  await waitFor(`!${row("하위 일 하나")}`, 5000, "열린 것 목록에서 빠짐");
  await ev(`document.querySelector('.chips [data-act="tkfilter"][data-st="done"]').click(), true`);
  await waitFor(`${row("하위 일 하나")} && ${row("하위 일 하나")}.classList.contains('st-done')`, 5000, "끝 칸에");
  await openRow("하위 일 하나");
  ok(/진척\s*끝 강의 실습에서 바꿈 · 볼트 반영 대기/.test(await brief("하위 일 하나")), "완료 반영 대기: " + (await brief("하위 일 하나")));
});

await test(5, "볼트에 들어간 뒤 돌아오면 작업실 기록을 다시 읽음 — 반영 대기 표시 사라짐", async () => {
  await home("#work/tasks");
  const at = new Date().toISOString();
  await putDoc("taskwork/pw-k2", { task: KEY_A, from: "프로젝트 작업실", steps: { 1: true }, log: [], synced: false, updatedAt: at });
  await openRow(KEY_A);
  await waitFor(`/반영 대기/.test((${row(KEY_A)}.querySelector('.tk-brief') || {}).textContent || "")`, 5000, "반영 대기");
  const n0 = await gets("pw.data/main");
  /* 맥이 노트에 넣음: taskwork synced:true · 작업실 문서에 체크 */
  const pw = JSON.parse(JSON.stringify(SEED["pw.data/main"])); pw.updatedAt = new Date().toISOString(); pw.tasks[1].crit[1].done = true; pw.tasks[1].log = pw.tasks[1].log.concat([`[${TODAY}] 체크 | CH2 실습 칸 열기 — 맥이 넣음`]);
  await putDoc("pw.data/main", pw);
  await putDoc("taskwork/pw-k2", { task: KEY_A, from: "프로젝트 작업실", steps: {}, log: [], synced: true, updatedAt: new Date().toISOString() });
  await sleep(15500);   /* 돌아온 지 15초 안에는 다시 읽지 않는다 */
  await ev(`document.dispatchEvent(new Event("visibilitychange")), true`);
  await waitFor(`/맥이 넣음/.test((${row(KEY_A)}.querySelector('.tk-brief') || {}).textContent || "")`, 6000, "다시 읽은 로그");
  const b = await brief(KEY_A);
  ok((await gets("pw.data/main")) === n0 + 1, "작업실 문서 다시 읽은 수: " + (await gets("pw.data/main")) + " / " + n0);
  ok(/완료 기준\s*2\/3/.test(b) && !/반영 대기/.test(b), "들어간 뒤: " + b);
});

await test(6, "폰 390 — 펼친 한눈에 가로 넘침 없음", async () => {
  await size(390, 844, true);
  await home("#work/tasks");
  for (const k of [KEY_A, T_BRAND, T_WORK]) await openRow(k);
  await sleep(500);
  const w = await ev(`({ doc: document.documentElement.scrollWidth, wide: [...document.querySelectorAll('.tk.open .tk-brief')].filter(e => e.getBoundingClientRect().right > 391).length })`);
  ok(w.doc <= 390 && w.wide === 0, "폰 넘침: " + JSON.stringify(w));
  await size(1280, 900);
});

await test(7, "T3 초안에 실제 남은 기준만, 웹에는 번호만 · 체크 변경 뒤 재확인", async () => {
  await home("#work/tasks");
  await openRow(KEY_A);
  await waitFor(`/꾸민 이유/.test(${row(KEY_A)}.querySelector('.tk-brief').textContent)`);
  const hit = act => ev(`${row(KEY_A)}.querySelector('[data-act="${act}"]').click(),true`);
  await hit("t3open");
  const links = () => ev(`[...document.querySelectorAll('.t3conf [data-act="t3go"]')].map(a => new URL(a.href).searchParams.get("prompt"))`);
  await waitFor("document.querySelectorAll('.t3conf [data-act=t3go]').length===2");
  const [app, web] = await links();
  ok(/남은 완료 기준 2\/3/.test(app) && !app.includes("CH1 실습") && app.includes("CH3 확인 문제") && (app.match(/CH2 실습 칸 열기/g) || []).length === 1, "남은 기준 누락 또는 중복");
  ok(!web.includes(KEY_A) && !/CH[123]/.test(web) && [app,web].every(s => s.includes("실제 결과") && s.includes("막힌 이유") && s.includes("자동으로 완료 처리하지")), "전송 범위 또는 마감 검증 안내");
  await putDoc("taskwork/cr-k2", { task: KEY_A, steps: {1:true,2:true}, synced:false, updatedAt:new Date().toISOString() });
  await waitFor("document.querySelector('.t3conf [data-act=t3ok]')");
  ok(!(await links()).length, "체크가 바뀌었는데 예전 링크 유지");
  await hit("t3ok");
  const after = (await links())[0];
  ok(after.includes("전부 체크") && after.includes("마무리") && !after.includes("CH3 확인 문제"), "모두 체크했을 때 재확인");
});

await test(8, "남은 칸 전체 · 본문 번호로 저장과 해제 · 마무리 확인 · 실패 복원", async () => {
  await size(390,844,true);
  await home("#work/tasks");
  const R = row(KEY_A), one = b => R + '.querySelector(\'.tb-ck[data-b="' + b + '"]\')';
  const check = b => ev(one(b) + ".click(),true");
  const ready = () => waitFor(`${R} && ${one(9)}`, 5000, "마지막 칸");
  const pw = JSON.parse(JSON.stringify(SEED["pw.data/main"]));
  const t = pw.tasks[1];
  t.crit = [0,3,5,7,9].map((box,i) => ({box, t:"단계별로 원문이 같은 긴 기준을 구분 " + i, done:false, sub:i===3}));
  t.next = t.crit[4].t;
  pw.updatedAt = `${TODAY}T23:59:00+09:00`;   /* 시험 자료의 밤 점검이 22시라 낮에 돌리면 늘 실패했다 */
  await putDoc("pw.data/main", pw);
  // 같은 주소로 다시 이동하면 본문의 새 완료 기준을 읽지 않고 앞 화면이 남는다.
  await go("/__blank");
  await home("#work/tasks",false);
  await openRow(KEY_A); await ready();
  ok(await ev(`[...${R}.querySelectorAll('.tb-ck[aria-checked=false]')].filter(e => !e.closest('#wt')).length===5 && ${R}.querySelector('.tb-next .tb-ck').dataset.b==="9"`), "같은 앞부분 때문에 다른 칸이 다음 행동으로 표시됨");
  await check(9);
  await waitFor(`Object.values(window.__fakeDocs()).some(r=>r.data?.task===${JSON.stringify(KEY_A)} && r.data.steps?.[9]===true && !r.data.status)`);
  ok(await ev(`${one(9)}.getAttribute("aria-checked")==="true" && ${one(0)}.getAttribute("aria-checked")==="false"`), "잘못된 원문 번호");
  await ev(`${R}.querySelector('.tb-dn .fhead').click(),true`);
  await check(9);
  await waitFor(`Object.values(window.__fakeDocs()).some(r=>r.data?.task===${JSON.stringify(KEY_A)} && r.data.steps?.[9]===false)`);
  await ev('localStorage.setItem("__fail",JSON.stringify({upsert:"taskwork/"})),true');
  await check(0);
  await waitFor(`${R}.querySelector('.tb-err') && ${one(0)}.getAttribute("aria-checked")==="false"`,4000,"실패 복원");
  await ev('localStorage.removeItem("__fail"),true');
  for (const box of [0,3,5,7,9]) await check(box);
  await waitFor(`${R}.querySelector(".tb-fin") && [...${R}.querySelectorAll(".tb-ck[aria-checked=true]")].filter(e=>!e.closest("#wt")).length===5`,4000,"마무리 확인");
  ok(await ev(`${R}.classList.contains("st-doing") && document.documentElement.scrollWidth<=390`),"조기 완료 또는 가로 넘침");
  await ev('document.querySelector("[data-cr=full]").click(),true');
  await ready();
  ok(await ev(`[...document.querySelectorAll(".tk.tk-c")].every(x=>x.querySelector(".tb-fin"))`),"마무리 확인 필터");
  await ev('document.querySelector("[data-cr=left]").click(),true');
  ok(!await ev(`!!${R}`),"다 채운 일이 남은 기준 있음에 표시됨");
  await size(1280,900);
});

P.close(); chrome.close(); server.close();
const bad = results.filter(r => r[1] !== "통과");
console.log(`\n${results.length - bad.length}/${results.length} 통과`);
process.exit(bad.length ? 1 : 0);
