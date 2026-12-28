#!/usr/bin/env node
/* 🔄 처리함 — 조립한 홈을 머리 없는 Chrome 으로 (서버는 가짜 tests/px/fake-supabase.js · 맥 답은 __fakeRemoteSet 으로 흉내). 바깥 연결 없음.
   돌리기: python3 build.py && node tests/home/settle-ui.mjs      (한 가지만: node tests/home/settle-ui.mjs 2)
   1 프로젝트 탭 · 모든 태스크 「노트와 맞출 일」 — 기준 다 체크 할일 → 완료 단추 · 일부 체크 할일 → 진행 단추 · 보류는 안 나옴 · 결재 대기(업무 판 review)는 까닭만 ·
     다른 앱 반영 대기가 오래면 맥이 적은 까닭 · 폰 390 가로 넘침 없음 · 단추 44px
   2 누르면 작업실 기록을 다시 읽고 taskwork/st… 한 문서(읽은 상태 · 칸 수) → 「대조하는 중」 → 맥 멈춤 까닭 · 다시 처리 단추 → 다시 누름 → 맥 됨 → 단추 사라짐 · 다른 칸 · 다른 문서 그대로
   3 펼친 태스크 「남은 기준」 마무리 줄에도 같은 단추 · 결재 대기는 단추 없이 까닭
   4 업무진행 지금 할 일 — 이은 태스크가 끝으로 바뀌면 「✓ 처리함 — 이 줄 끝」 · 누르면 그 줄만 끝
   (2026-12-28 검수 뒤 — 동시 수정 · 옛 사본 격리 회귀)
   5 정본(작업실 기록)을 다시 읽다 실패하면 화면에 옛 사본이 있어도 안 보냄
   6 「진행」을 눌렀는데 다시 읽은 정본이 「완료」감이면 안 보내고 다시 고르게(그 뒤 완료 단추)
   7 완료 직전 업무판을 새로 읽음 — 못 읽음 · 실행 중이면 안 보냄
   8 반영 전 체크(다른 칸 문서)가 있으면 단추 없이 「반영 전」 까닭 · 다른 일은 그대로
   9 보내기만 하고 맥 답이 없는 처리함 문서는 상태에 안 합침 — 오늘 줄 「끝」 안내 · 업무판에서 빠짐 없음
   10 목록에 없는 일의 오래된 반영 대기도 까닭 · 방금 「진행」 맞춤은 「완료」 단추를 가리지 않되 옛 사본이면 안 보냄 */
import http from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const TSET = createRequire(import.meta.url)(join(ROOT, "src", "task-settle.js"));
const ONLY = process.argv[2] || "";
const ok = (c, m) => { if (!c) throw new Error(m); };
const results = [], logs = [];
async function test(no, name, fn) {
  if (ONLY && ONLY !== String(no)) return;
  logs.length = 0;
  try { await fn(); if (logs.length) throw new Error("콘솔 오류: " + logs.slice(0, 4).join(" / ")); results.push([no, "통과"]); console.log(`✓ ${no}. ${name}`); }
  catch (e) { results.push([no, "실패"]); console.log(`✗ ${no}. ${name}\n   ${e.message}${logs.length ? "\n   콘솔: " + logs.slice(0, 5).join(" / ") : ""}`); }
}

const { launch, openPage, sleep } = await import("../px/cdp.mjs");
const { SEED: BASE, TODAY } = await import("./fixtures.mjs");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const FULL = "따로 콘텐츠 대본 쓰기", PART = "하위 일 하나", HOLD = "하위 일 멈춤", LAGT = "어디에도 없는 일", REV = "이름 틀린 프로젝트 일";
const SEED = JSON.parse(JSON.stringify(BASE));
const pw = SEED["pw.data/main"];
const byName = n => pw.tasks.find(x => x.name === n);
byName(FULL).crit = [{ t: "대본 초안 쓰기", done: true, box: 0, sub: false }, { t: "검토본 저장", done: true, box: 1, sub: false }];
byName(PART).crit = [{ t: "자료 모으기", done: true, box: 0, sub: false }, { t: "정리하기", done: false, box: 1, sub: false }, { t: "보고하기", done: false, box: 2, sub: false }];
pw.tasks.push({ key: "k11", name: HOLD, project: "나하위", status: "보류", next: "", log: [], crit: [{ t: "기다림", done: true, box: 0, sub: false }] });
pw.tasks.push({ key: "k12", name: REV, project: "없는프로젝트", status: "할일", next: "", log: [], crit: [{ t: "자료 확정", done: true, box: 0, sub: false }] });
/* 결재 대기 — 업무 판에 같은 태스크가 「준비된 자료(review)」 */
SEED["ops.board/main"] = { version: 1, updatedAt: Date.now(), paused: false, items: [{ id: "t-rev", title: REV, project: "없는프로젝트", kind: "task", state: "review", step: "자료 검토", reason: "", href: "#today/ops", rev: "1", summary: "초안", text: "초안", updatedAt: Date.now() }], acks: {} };
/* 다른 앱(작업실)이 25분 전에 쓴 반영 대기 — 맥이 「노트 없음」 까닭을 적어 둠 */
const OLD = new Date(Date.now() - 25 * 60000).toISOString();
SEED["taskwork/pw-k9"] = { task: LAGT, from: "작업실", status: "진행", steps: {}, log: [], synced: false, updatedAt: OLD, res: { at: OLD, ok: false, wait: true, why: "「T-어디에도 없는 일」 노트를 32_태스크 · 39_보관에서 못 찾았어요" } };
SEED["sync/alerts"] = { ...SEED["sync/alerts"], updatedAt: new Date(Date.now() - 2 * 60000).toISOString() };

const server = http.createServer((q, s) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  if (p === "/__blank") { s.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" }); s.end("<!doctype html><title>blank</title>"); return; }
  const f = join(ROOT, p);
  if (!f.startsWith(ROOT + "/") || !existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream", "cache-control": "no-store" }); s.end(readFileSync(f));
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const BASEU = `http://127.0.0.1:${server.address().port}`;
const chrome = await launch();
const P = await openPage(chrome.port);
P.on("Runtime.consoleAPICalled", e => { if (e.type === "error") logs.push(e.args.map(a => a.value || a.description || "").join(" ")); });
P.on("Runtime.exceptionThrown", e => logs.push("예외: " + (e.exceptionDetails.exception && e.exceptionDetails.exception.description || e.exceptionDetails.text)));
P.on("Fetch.requestPaused", e => {
  const u = e.request.url;
  if (/supabase(\.min)?\.js/.test(u)) P.send("Fetch.fulfillRequest", { requestId: e.requestId, responseCode: 200, responseHeaders: [{ name: "content-type", value: "text/javascript" }], body: Buffer.from(FAKE).toString("base64") }).catch(() => {});
  else if (u.startsWith(BASEU)) P.send("Fetch.continueRequest", { requestId: e.requestId }).catch(() => {});
  else P.send("Fetch.failRequest", { requestId: e.requestId, errorReason: "BlockedByClient" }).catch(() => {});
});
await P.send("Page.enable"); await P.send("Runtime.enable");
await P.send("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = ${JSON.stringify(SEED)}; window.confirm = function () { return true; };` });
async function size(width, height, mobile = false) { await P.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile }); await P.send("Emulation.setTouchEmulationEnabled", { enabled: mobile }); }
await size(1280, 900);
const ev = x => P.evaluate(x);
async function waitFor(expr, ms = 8000, what = expr) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`)) return; } catch (e) {} await sleep(80); }
  throw new Error("기다려도 안 됨: " + what);
}
async function home(hash) {
  await P.send("Page.navigate", { url: BASEU + "/home/index.html#today" }); await sleep(250);
  await P.send("Page.navigate", { url: BASEU + "/__blank" }); await sleep(150);
  await ev(`localStorage.clear(), sessionStorage.clear(), indexedDB.deleteDatabase("brainy-cache"), true`); await sleep(100);
  await P.send("Page.navigate", { url: BASEU + "/home/index.html" + hash }); await sleep(200);
  await waitFor(`document.querySelector('#app .head') && !/불러오는 중/.test(document.querySelector('#app').textContent.slice(0, 600))`, 12000, "홈 화면");
  await sleep(300);
}
const card = `document.querySelector('#app .st-card')`;
const rowOf = n => `[...document.querySelectorAll('#app .st-card .st-row')].find(r => r.querySelector('a b') && r.querySelector('a b').textContent === ${JSON.stringify(n)})`;
const docs = () => ev(`window.__fakeDocs()`);
const settleDocs = async () => Object.entries(await docs()).filter(([p, r]) => /^taskwork\/st/.test(p)).map(([p, r]) => ({ path: p, ...r.data }));

await test(1, "맞출 일 칸 — 완료 · 진행 단추, 보류 빠짐, 결재 대기 까닭, 늦은 반영 대기 까닭, 폰 넘침 없음", async () => {
  await home("#work/tasks");
  await waitFor(`${card} && ${rowOf(FULL)} && /처리함 → 완료/.test(${rowOf(FULL)}.textContent)`, 8000, "완료 줄");
  ok(/처리함 → 진행/.test(await ev(`${rowOf(PART)}.textContent`)), "진행 줄");
  ok(/1\/3 체크 · 상태는 아직 「할일」/.test(await ev(`${rowOf(PART)}.textContent`)), "진행 까닭");
  ok(!(await ev(`!!${rowOf(HOLD)}`)), "보류가 맞출 일에 나옴");
  ok(/2\/2 다 체크/.test(await ev(`${rowOf(FULL)}.textContent`)), "완료 까닭");
  const lag = await ev(`(${rowOf(LAGT)} || {}).textContent || ""`);
  ok(/맥이 못 넣었어요 — 「(T-)?어디에도 없는 일」 노트를/.test(lag), "늦은 반영 대기 까닭: " + lag);
  /* 결재 대기는 「맞출 일」 목록엔 단추가 없고 펼친 태스크에서 까닭 — 목록에는 안 넣는다(op 없음) */
  ok(!(await ev(`!!${rowOf(REV)}`)), "결재 대기가 단추 목록에 나옴");
  await size(390, 800, true); await sleep(300);
  ok(await ev(`document.documentElement.scrollWidth <= 391`), "폰 가로 넘침");
  const hb = await ev(`Math.round(${rowOf(FULL)}.querySelector('[data-act=tksettle]').getBoundingClientRect().height)`);
  ok(hb >= 44, "단추 높이 " + hb);
  await size(1280, 900);
});

await test(2, "누르면 읽은 상태와 함께 한 문서 → 대조 중 → 멈춤 까닭 · 다시 → 됨 → 단추 사라짐", async () => {
  await home("#work/tasks");
  await waitFor(`${rowOf(FULL)} && ${rowOf(FULL)}.querySelector('[data-act=tksettle]')`, 8000, "단추");
  const before = await docs();
  await ev(`${rowOf(FULL)}.querySelector('[data-act=tksettle]').click(), true`);
  let D = [];
  const t0 = Date.now(); while (Date.now() - t0 < 6000 && !(D = await settleDocs()).length) await sleep(100);
  ok(D.length === 1, "처리함 문서 수 " + D.length);
  const d = D[0];
  ok(d.task === FULL && d.kind === "settle" && d.status === "완료" && d.synced === false, "문서 " + JSON.stringify(d));
  ok(JSON.stringify(d.expect) === JSON.stringify({ status: "할일", crit: 2 }), "읽은 상태 " + JSON.stringify(d.expect));
  ok(JSON.stringify(d.steps) === "{}", "반영 대기 체크가 없으니 steps 비어야 " + JSON.stringify(d.steps));
  const after = await docs();
  const changed = Object.keys(after).filter(p => !/^(dayend|ai|ai_out)\//.test(p) && JSON.stringify(after[p].data) !== JSON.stringify((before[p] || {}).data));   /* 홈이 저절로 쓰는 어제 결산(dayend)은 이 시험과 무관 */
  ok(changed.length === 1 && changed[0] === d.path, "다른 문서가 바뀜: " + changed.join(", "));
  await waitFor(`/맥이 노트와 대조하는 중/.test(document.querySelector('#app').textContent)`, 4000, "대조 중");
  /* 맥 멈춤 흉내 — 닫고 까닭 */
  await ev(`window.__fakeRemoteSet(${JSON.stringify(d.path)}, Object.assign({}, ${JSON.stringify(d)}, { synced: true, steps: {}, status: "", res: { at: ${JSON.stringify(d.updatedAt)}, ok: false, why: "노트에는 체크 안 된 완료 기준이 1개 남아 있어요 — 다 체크한 뒤 처리해 주세요", now: "할일", doneAt: new Date().toISOString() } })), true`);
  await waitFor(`${rowOf(FULL)} && /맥이 멈췄어요 — 노트에는 체크 안 된 완료 기준이 1개/.test(${rowOf(FULL)}.textContent) && ${rowOf(FULL)}.querySelector('[data-act=tksettle]')`, 5000, "멈춤 까닭 + 다시 단추");
  /* 다시 누름 → 새 시각 같은 문서 */
  await ev(`${rowOf(FULL)}.querySelector('[data-act=tksettle]').click(), true`);
  let d2 = null; const t1 = Date.now();
  while (Date.now() - t1 < 6000) { const x = (await settleDocs())[0]; if (x && x.synced === false && x.updatedAt !== d.updatedAt) { d2 = x; break; } await sleep(100); }
  ok(d2 && (await settleDocs()).length === 1, "다시 보낸 문서");
  /* 맥 됨 흉내 + 작업실 기록도 완료로 다시 올라옴 */
  const pw2 = JSON.parse(JSON.stringify((await docs())["pw.data/main"].data)); pw2.tasks.find(x => x.name === FULL).status = "완료"; pw2.updatedAt = new Date().toISOString();
  await ev(`window.__fakeRemoteSet("pw.data/main", ${JSON.stringify(pw2)}), window.__fakeRemoteSet(${JSON.stringify(d2.path)}, Object.assign({}, ${JSON.stringify(d2)}, { synced: true, steps: {}, status: "", syncedAt: new Date().toISOString(), res: { at: ${JSON.stringify(d2.updatedAt)}, ok: true, now: "완료", doneAt: new Date().toISOString() } })), true`);
  try { await waitFor(`!${rowOf(FULL)}`, 6000, "맞춘 일이 목록에서 빠짐"); }
  catch (e) { throw new Error(e.message + " · 줄: " + (await ev(`(${rowOf(FULL)} || {}).textContent`)) + " · 문서: " + JSON.stringify((await settleDocs())[0])); }
  ok(await ev(`!!${rowOf(PART)}`), "다른 일은 그대로 남음");
});

await test(3, "펼친 태스크 마무리 줄에도 같은 단추 · 결재 대기는 까닭만", async () => {
  await home("#work/tasks/" + encodeURIComponent(FULL));
  await waitFor(`[...document.querySelectorAll('#app .tk-brief .tb-fin')].some(e => e.querySelector('[data-act=tksettle]'))`, 8000, "마무리 줄 단추");
  await home("#work/tasks/" + encodeURIComponent(REV));
  await waitFor(`[...document.querySelectorAll('#app .tk-brief')].some(e => /결재 대기 — 준비된 자료가 검토를 기다려요/.test(e.textContent) && !e.querySelector('[data-act=tksettle]'))`, 8000, "결재 대기 까닭 · 단추 없음");
});

await test(4, "업무진행 지금 할 일 — 이은 태스크가 끝이면 「✓ 처리함 — 이 줄 끝」", async () => {
  const day = { date: TODAY, items: [{ id: "d1", text: "따로 콘텐츠 대본 쓰기", task: FULL, state: "doing", at: new Date().toISOString(), startedAt: new Date().toISOString() }], cur: "d1", updatedAt: new Date().toISOString() };
  await home("#today/run");
  await ev(`window.__fakeRemoteSet("day/${TODAY}", ${JSON.stringify(day)}), true`);
  const pw2 = JSON.parse(JSON.stringify((await docs())["pw.data/main"].data)); pw2.tasks.find(x => x.name === FULL).status = "완료"; pw2.updatedAt = new Date().toISOString();
  await ev(`window.__fakeRemoteSet("pw.data/main", ${JSON.stringify(pw2)}), true`);
  /* 맥이 노트를 완료로 넣은 뒤 — 열린 일 목록(snapshot/main)이 새로 올라오며 그 태스크가 「완료」 */
  const sm = JSON.parse(JSON.stringify((await docs())["snapshot/main"].data));
  sm.tasks.forEach(x => { if (x.title === "T-" + FULL) x.status = "완료"; }); sm.tasksUpdatedAt = new Date(Date.now() + 1000).toISOString();
  await home("#today/run");
  await ev(`window.__fakeRemoteSet("day/${TODAY}", ${JSON.stringify(day)}), window.__fakeRemoteSet("snapshot/main", ${JSON.stringify(sm)}), true`);
  try { await waitFor(`/이은 태스크가 끝으로 바뀌었어요/.test(document.querySelector('#app').textContent)`, 8000, "끝 안내"); }
  catch (e) { throw new Error(e.message + " · 화면: " + (await ev(`document.querySelector('#app').textContent.slice(0, 900)`)) + " · day: " + JSON.stringify(((await docs())["day/" + TODAY] || {}).data)); }
  await ev(`[...document.querySelectorAll('#app [data-act=daydone]')].find(b => /처리함 — 이 줄 끝/.test(b.textContent)).click(), true`);
  await waitFor(`(window.__fakeDocs()["day/${TODAY}"] || {}).data && window.__fakeDocs()["day/${TODAY}"].data.items[0].state === "done"`, 5000, "그 줄 끝");
});

/* 이 화면의 BRAINY.fetch 한 경로만 바꿔치기 — fail: 연결 실패 · 그 밖: 그 자료를 돌려줌 (실시간으로 안 오는 문서를 「새로 읽은 값」으로) */
const fakeFetch = (path, data) => ev(`(function () { var f0 = window.BRAINY.fetch; window.BRAINY.fetch = function (p) { if (p === ${JSON.stringify(path)}) return ${data === "fail" ? 'Promise.reject({ code: "offline" })' : "Promise.resolve(" + JSON.stringify(data) + ")"}; return f0.apply(this, arguments); }; return true; })()`);
const pressIn = n => ev(`${rowOf(n)}.querySelector('[data-act=tksettle]').click(), true`);
const pwNow = async (fn) => { const d = JSON.parse(JSON.stringify((await docs())["pw.data/main"].data)); fn(d); d.updatedAt = new Date().toISOString(); return d; };
const noSend = async (what) => { await sleep(500); const D = await settleDocs(); ok(D.length === 0, what + " — 처리함 문서가 써짐: " + JSON.stringify(D)); };

await test(5, "정본을 다시 못 읽으면 옛 사본이 있어도 안 보냄", async () => {
  await home("#work/tasks");
  await waitFor(`${rowOf(FULL)} && ${rowOf(FULL)}.querySelector('[data-act=tksettle]')`, 8000, "단추");
  await fakeFetch("pw.data/main", "fail");
  await pressIn(FULL);
  await waitFor(`/화면에 남은 옛 기록으로는 보내지 않아요/.test(${rowOf(FULL)}.textContent)`, 6000, "못 읽음 까닭");
  await noSend("못 읽음");
});

await test(6, "진행을 눌렀는데 다시 읽은 정본이 완료감 — 안 보내고 다시 고르게", async () => {
  await home("#work/tasks");
  await waitFor(`${rowOf(PART)} && /처리함 → 진행/.test(${rowOf(PART)}.textContent)`, 8000, "진행 단추");
  await fakeFetch("pw.data/main", await pwNow(d => d.tasks.find(x => x.name === PART).crit.forEach(c => { c.done = true; })));
  await pressIn(PART);
  await waitFor(`/진행으로 누른 걸 완료로 보내지 않아요/.test(${rowOf(PART)}.textContent)`, 6000, "다시 고르라는 까닭");
  await noSend("진행 → 완료");
  ok(/처리함 → 완료/.test(await ev(`${rowOf(PART)}.textContent`)), "다시 읽은 뒤 완료 단추로 바뀜");
});

await test(7, "완료 직전 업무판 — 못 읽음 · 실행 중이면 안 보냄", async () => {
  await home("#work/tasks");
  await waitFor(`${rowOf(FULL)} && ${rowOf(FULL)}.querySelector('[data-act=tksettle]')`, 8000, "단추");
  await fakeFetch("ops.board/main", "fail");
  await pressIn(FULL);
  await waitFor(`/실행 기록.을 다시 읽지 못해 결재 대기인지 확인하지 못했어요/.test(${rowOf(FULL)}.textContent)`, 6000, "업무판 못 읽음 까닭");
  await noSend("업무판 못 읽음");
  const B = JSON.parse(JSON.stringify(SEED["ops.board/main"]));
  B.items.push({ id: "t-full", title: "T-" + FULL, project: "", kind: "task", state: "running", step: "만드는 중", reason: "", href: "#today/ops", rev: "1", summary: "", text: "", updatedAt: Date.now() });
  await fakeFetch("ops.board/main", B);
  await pressIn(FULL);
  await waitFor(`/결재 대기 — 맥이 지금 이 일을 하고 있어요/.test(${rowOf(FULL)}.textContent)`, 6000, "실행 중 까닭");
  await noSend("실행 중");
});

await test(8, "반영 전 체크가 있으면 단추 없이 까닭", async () => {
  await home("#work/tasks");
  await waitFor(`${rowOf(PART)} && /처리함 → 진행/.test(${rowOf(PART)}.textContent)`, 8000, "진행 단추");
  const at = new Date().toISOString();
  for (const b of [1, 2]) await ev(`window.__fakeRemoteSet("taskwork/hck-${b}", ${JSON.stringify({ task: PART, from: "Brainy 홈", kind: "crit", box: b, steps: { [b]: true }, log: [], synced: false, updatedAt: at })}), true`);
  await waitFor(`${rowOf(PART)} && /앱에서 바꾼 완료 기준 2칸이 아직 노트에 반영 전이에요/.test(${rowOf(PART)}.textContent) && !${rowOf(PART)}.querySelector('[data-act=tksettle]')`, 6000, "반영 전 까닭 · 단추 없음");
  ok(await ev(`!!${rowOf(FULL)}.querySelector('[data-act=tksettle]')`), "다른 일 단추는 그대로");
});

await test(9, "맥 답 없는 처리함 문서는 상태에 안 합침 — 오늘 줄 · 업무판 그대로", async () => {
  const day = { date: TODAY, items: [{ id: "d1", text: "따로 콘텐츠 대본 쓰기", task: FULL, state: "doing", at: new Date().toISOString(), startedAt: new Date().toISOString() }], cur: "d1", updatedAt: new Date().toISOString() };
  const B = JSON.parse(JSON.stringify(SEED["ops.board/main"]));
  B.items.push({ id: "t-full", title: FULL, project: "", kind: "task", state: "ready", step: "대본 다듬기", reason: "", href: "#today/ops", rev: "1", summary: "", text: "", updatedAt: Date.now() });
  const at = new Date().toISOString();
  const sd = { task: FULL, from: "Brainy 홈 · 처리함", kind: "settle", status: "완료", expect: { status: "할일", crit: 2 }, steps: {}, log: [], synced: false, updatedAt: at };
  await home("#today/run");
  await ev(`window.__fakeRemoteSet("day/${TODAY}", ${JSON.stringify(day)}), window.__fakeRemoteSet("ops.board/main", ${JSON.stringify(B)}), window.__fakeRemoteSet("taskwork/${TSET.idOf(FULL)}", ${JSON.stringify(sd)}), true`);
  await waitFor(`/따로 콘텐츠 대본 쓰기/.test(document.querySelector('#app').textContent)`, 8000, "오늘 줄");
  await sleep(800);
  const tx = await ev(`document.querySelector('#app').textContent`);
  ok(!/이은 태스크가 끝으로 바뀌었어요|태스크 끝 · 이 줄 처리함 대기/.test(tx), "답 없는 처리함으로 오늘 줄 끝 안내가 뜸");
  await P.send("Page.navigate", { url: BASEU + "/home/index.html#today/ops" });
  await waitFor(`document.querySelector('#app') && /대본 다듬기|${FULL}/.test(document.querySelector('#app').textContent)`, 8000, "업무판에 그 일");
  ok(!/볼트에서 끝낸 일/.test(await ev(`document.querySelector('#app').textContent`)), "답 없는 처리함으로 업무판에서 빠짐");
});

await test(10, "목록에 없는 일의 반영 대기 까닭 · 방금 진행 맞춤은 완료 단추를 안 가림 · 옛 사본이면 안 보냄", async () => {
  await home("#work/tasks");
  await waitFor(`${rowOf(FULL)} && ${rowOf(FULL)}.querySelector('[data-act=tksettle]')`, 8000, "단추");
  const why = "「T-사라진 노트 일」 노트를 32_태스크 · 39_보관에서 못 찾았어요";
  const u = new Date(Date.now() - 2 * 60000).toISOString(), done = `${TODAY}T23:59:00+09:00`;
  const sd = { task: FULL, from: "Brainy 홈 · 처리함", kind: "settle", status: "", expect: { status: "할일", crit: 2 }, steps: {}, log: [], synced: true, syncedAt: done, updatedAt: u, res: { at: u, ok: true, now: "진행", doneAt: done } };
  await ev(`window.__fakeRemoteSet("taskwork/pw-gone", ${JSON.stringify({ task: "사라진 노트 일", from: "작업실", status: "진행", steps: {}, log: [], synced: false, updatedAt: OLD, res: { at: OLD, ok: false, wait: true, why } })}), window.__fakeRemoteSet("taskwork/${TSET.idOf(FULL)}", ${JSON.stringify(sd)}), true`);
  try { await waitFor(`[...document.querySelectorAll('#app .st-card .st-orphan')].some(r => /사라진 노트 일/.test(r.textContent) && /맥이 못 넣었어요 — 「(T-)?사라진 노트 일」 노트를/.test(r.textContent))`, 6000, "목록 밖 까닭"); }
  catch (e) { throw new Error(e.message + " · 칸: " + (await ev(`(document.querySelector('#app .st-card') || {}).textContent`))); }
  await waitFor(`${rowOf(FULL)} && /처리함 → 완료/.test(${rowOf(FULL)}.textContent)`, 4000, "진행 맞춤 뒤에도 완료 단추");
  await pressIn(FULL);
  await waitFor(`/아직 새로 올라오지 않았어요/.test(${rowOf(FULL)}.textContent)`, 6000, "옛 사본 까닭");
  await sleep(400);
  const D = await settleDocs();
  ok(D.length === 1 && D[0].updatedAt === u && D[0].synced === true, "옛 사본으로 보냄: " + JSON.stringify(D));
});

function summary() {
  const f = results.filter(r => r[1] !== "통과").length;
  console.log(`\n${results.length - f} 통과 · ${f} 실패`);
  try { chrome.kill(); } catch (e) {}
  server.close();
  process.exit(f ? 1 : 0);
}
summary();
