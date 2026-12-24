#!/usr/bin/env node
/* 🛰 업무 화면 — 화면 시험 (2026-12-25 동욱이 실습 · 프로젝트를 함께 진행하고 검토 · 수정 지시 · 자료 확정만 홈에서)
   조립한 home/index.html 을 머리 없는 Chrome 으로, 서버는 가짜(tests/px/fake-supabase.js). 꾸민 자료만 · 바깥 연결 · 돈 드는 호출 없음. 맥 실행기는 __fakeRemoteSet 으로 흉내.
   돌리기: python3 build.py && node tests/home/ops.mjs        (한 가지만: node tests/home/ops.mjs 3)
   1 판 없음 — 첫 화면 한 줄 없음 · 업무 탭 빈 안내 · 기존 탭(진행 · 확인 · 루틴) 그대로
   2 첫 화면 한 줄 · 위 탭 배지 → 누르면 그 항목 자세히(#today/ops/<id>) · 뒤로
   3 거르기 — 상태 칩 개수(지금 거른 기준) · 찾기(목록만 다시 그림 · 커서 그대로) · 프로젝트 · 0개 안내 · 풀기
   4 확정 — ops.cmd 새 문서 하나(계약 모양) · 두 번 눌러도 하나 · 보냄 → 맥 접수(처리 중) → 반영 · 판은 안 씀
   5 수정 지시 — 쓰던 글이 새로고침 뒤에도 남음 · 쓰는 중 판이 바뀌면 「새 결과 보기」 전엔 못 보냄 · 이전 판 지시는 「지금 판에 쓰기」 뒤에만 · 보내기 실패면 글 그대로 · 거절되면 「지시 다시 쓰기」
   6 다시 시도 · 전체 멈춤/다시 돌리기 · 위험한 주소 · 제목 꾸밈 글 · 원래 앱 링크
   7 연결 — 판 오래됨(진행 중) · 인터넷 끊김 안내 · 지금 다시 받기 · 모르는 판 형식
   8 폰 390 · 320(터치) — 위 탭 넷 안 잘림 · 가로 넘침 없음 · 단추 44px · 컴퓨터 1280 은 목록 | 자세히 두 칸
   9 개관 · 학습 — 🧭 업무별 목표 묶음 누르면 그 일로 거름 · 다시 누르면 풂 · 📒 이 일 학습 노트 · 낱말 → 단어장 주소 · 없으면 일반 · 근거 경로는 접힘 */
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
const NOW = Date.now();
const it = (id, state, x) => Object.assign({ id, title: "가상 " + id, project: "가상 프로젝트", kind: "task", state, step: "다음 단계 " + id, reason: "", href: "", rev: "r1", summary: "", text: "", updatedAt: NOW - 60000 }, x || {});
const LONG = Array.from({ length: 40 }, (_, i) => `${i + 1}. 가상 결과 본문 줄입니다 — 검토할 내용`).join("\n");
const BOARD = { version: 1, updatedAt: NOW - 30000, paused: false, acks: {}, items: [
  it("a-run", "running", { updatedAt: NOW - 5000 }),
  it("b-rev", "review", { title: "가상 대본 초안", summary: "가상 요약 한 줄", text: LONG, rev: "r7", kind: "course", project: "가상 실습", href: "../course/#c3" }),
  it("c-blk", "blocked", { title: "가상 자료 정리", reason: "가상 원본 파일이 없어요" }),
  it("d-acc", "accepted"),
  it("e-err", "error", { title: "<img src=x onerror=window.__pwn=1>", href: "javascript:window.__pwn=2" }),
  it("f-wait", "waiting", { project: "" })
] };
const SEED_NO = JSON.parse(JSON.stringify(BASE_SEED));
const SEED = JSON.parse(JSON.stringify(BASE_SEED)); SEED["ops.board/main"] = BOARD;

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
await P.send("Page.enable"); await P.send("Runtime.enable"); await P.send("Network.enable");
await P.send("Emulation.setFocusEmulationEnabled", { enabled: true });   /* 머리 없는 창도 초점 · 초점 잃음(focusout)이 실제처럼 — 쓰는 중 미룬 다시 그리기를 본다 */
await P.send("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
let initId = (await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = ${JSON.stringify(SEED)}; window.confirm = function () { window.__asked = (window.__asked || 0) + 1; return true; };` })).identifier;
async function reseed(seed) {
  await P.send("Page.removeScriptToEvaluateOnNewDocument", { identifier: initId }).catch(() => {});
  initId = (await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = ${JSON.stringify(seed)}; window.confirm = function () { window.__asked = (window.__asked || 0) + 1; return true; };` })).identifier;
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
async function hop(hash) { await ev(`(location.hash = ${JSON.stringify(hash)}, true)`); await sleep(350); }
const ok = (c, m) => { if (!c) throw new Error(m); };
const results = [];
async function test(no, name, fn) {
  if (ONLY && ONLY !== String(no)) return;
  logs.length = 0;
  try { await fn(); if (logs.length) throw new Error("콘솔 오류: " + logs.slice(0, 4).join(" / ")); results.push([no, "통과"]); console.log(`✓ ${no}. ${name}`); }
  catch (e) { results.push([no, "실패"]); console.log(`✗ ${no}. ${name}\n   ${e.message}${logs.length ? "\n   콘솔: " + logs.slice(0, 5).join(" / ") : ""}`); }
}
const cmds = () => ev(`Object.entries(window.__fakeDocs()).filter(([p]) => p.indexOf("ops.cmd/") === 0).map(([p, r]) => Object.assign({ id: p.slice(8) }, r.data)).sort((a, b) => a.at - b.at)`);
const boardWrites = () => ev(`window.__FAKELOG.filter(x => (x[0] === "upsert" || x[0] === "update" || x[0] === "insert") && String(x[1]).indexOf("ops.board") === 0).length`);
const remoteBoard = (patch) => ev(`(() => { const b = window.__fakeDocs()["ops.board/main"].data; const n = Object.assign({}, b, ${JSON.stringify(patch)}); n.updatedAt = Date.now(); window.__fakeRemoteSet("ops.board/main", n); return true; })()`);
const setItem = (id, patch, extra = {}) => ev(`(() => { const b = JSON.parse(JSON.stringify(window.__fakeDocs()["ops.board/main"].data)); b.items = b.items.map(x => x.id === ${JSON.stringify(id)} ? Object.assign(x, ${JSON.stringify(patch)}, { updatedAt: Date.now() }) : x); Object.assign(b, ${JSON.stringify(extra)}); if (b.ackFor) { b.acks = Object.assign({}, b.acks, b.ackFor); delete b.ackFor; } b.updatedAt = Date.now(); window.__fakeRemoteSet("ops.board/main", b); return true; })()`);
const txt = (sel) => ev(`(document.querySelector(${JSON.stringify(sel)}) || {}).textContent || ""`);
const click = (sel) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.click(); return true; })()`);
const opsReady = `document.querySelector('#today-ops') && document.querySelector('[data-act="opscmd"][data-a="pause"]') && !document.querySelector('[data-act="opscmd"][data-a="pause"]').disabled`;

await test(1, "판 없음 — 한 줄 없음 · 빈 안내 · 기존 탭 그대로", async () => {
  await reseed(SEED_NO);
  try {
    await home("#today"); await sleep(600);
    ok(!(await ev(`!!document.querySelector('#ops-strip')`)), "판 없는데 첫 화면 한 줄");
    ok(await ev(`document.querySelectorAll('#today-tabs .td-top').length === 4 && !!document.querySelector('#today-tabs [data-v="ops"]')`), "위 탭 넷");
    ok(await ev(`!!document.querySelector('#today-panes') && document.querySelector('#today-pane').getAttribute('data-pane') === 'run'`), "진행 칸 그대로");
    await click('#today-tabs [data-v="ops"]'); await sleep(300);
    ok((await ev("location.hash")) === "#today/ops", "업무 탭 주소");
    ok(/아직 맥에서 업무 판이 올라오지 않았어요/.test(await txt("#today-ops")), "빈 안내");
    await hop("#today/confirm"); ok(await ev(`!!document.querySelector('#tab-confirm[aria-selected="true"]')`), "확인 탭");
    await hop("#today/routine"); ok(await ev(`document.querySelector('#today-pane') && document.querySelector('#today-pane').getAttribute('data-pane') === 'routine'`), "루틴 칸");
    await hop("#today/morning"); ok(await ev(`!!document.querySelector('#today-sub')`), "브리핑 · 결산");
  } finally { await reseed(SEED); }
});

await test(2, "첫 화면 한 줄 · 위 탭 배지 → 그 항목 자세히 · 뒤로", async () => {
  await home("#today"); await waitFor(`document.querySelector('#ops-strip')`, 6000, "한 줄");
  const s = await txt("#ops-strip");
  ok(/자료 1/.test(s) && /처리 중 1/.test(s) && /대기 1/.test(s) && !/진행 2/.test(s) && !/내 결정/.test(s), "한 줄 글(처리 중 · 대기 · 자료를 나눔): " + s);
  ok((await ev(`document.querySelector('#today-tabs [data-v="ops"] .td-st').textContent`)) === "3", "위 탭 배지");
  ok(await ev(`document.querySelector('#ops-strip').getBoundingClientRect().top < document.querySelector('#today-panes').getBoundingClientRect().top`), "한 줄이 안쪽 탭 위");
  await click("#ops-strip"); await waitFor(`document.querySelector('#ops-d-b-rev')`, 4000, "자세히");
  ok((await ev("location.hash")) === "#today/ops/b-rev", "주소 " + (await ev("location.hash")));
  const d = await txt("#ops-d-b-rev");
  ok(/가상 요약 한 줄/.test(d) && /40\. 가상 결과 본문/.test(d) && /확정하면이 자료가 맞다고 정해요/.test(d.replace(/\n/g, "")) && /↗ 강의 실습 열기/.test(d), "결재서 — 준비된 자료 · 원문(펼쳐 보기) · 확정하면 · 앱 이름 열기");
  ok(await ev(`document.querySelector('#ops-d-b-rev a.btn[href="/course/#c3"]') !== null`), "원래 앱 링크");
  await ev("history.back()"); await sleep(500);
  ok((await ev("location.hash")) === "#today", "뒤로 → 첫 화면 " + (await ev("location.hash")));
});

await test(3, "거르기 — 상태 칩 개수 · 찾기 · 프로젝트 · 0개 안내 · 풀기", async () => {
  await size(390, 844, true);
  try {
    await home("#today/ops"); await waitFor(opsReady, 6000, "업무 화면");
    const chips = await ev(`[...document.querySelectorAll('[data-act="opsst"]')].map(b => b.textContent.replace(/\\s+/g, ""))`);
    ok(JSON.stringify(chips) === JSON.stringify(["전체6", "준비된자료1", "보류·오류2", "진행2", "확정1"]), "칩 " + JSON.stringify(chips));
    ok(await ev(`[...document.querySelectorAll('.ops-gh')].map(h => h.textContent).join("|")`).then(v => /^준비된 자료 1\|외부 단계 보류 · 오류 2\|처리 중 · 대기 2$/.test(v)), "묶음 차례");
    ok(await ev(`document.querySelector('.ops-row').getBoundingClientRect().top < innerHeight - 90`), "폰 390 — 첫 결정 줄이 첫 화면 안(아래 탭 위)");
    await click('[data-act="opsst"][data-v="stuck"]'); await sleep(200);
    ok((await ev(`document.querySelectorAll('.ops-row').length`)) === 2 && /거른 결과 2개/.test(await txt("#ops-n")), "막힘 거르기");
    await click('[data-act="opsclear"]'); await sleep(200);
    await ev(`(() => { const q = document.getElementById('ops-q'); q.focus(); q.value = '원본파일'; q.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`); await sleep(150);
    ok((await ev(`document.querySelectorAll('.ops-row').length`)) === 1 && (await ev(`document.activeElement && document.activeElement.id`)) === "ops-q", "찾기 · 커서 그대로");
    ok(/전체1/.test((await ev(`document.querySelector('[data-act="opsst"][data-v="all"]').textContent`)).replace(/\s+/g, "")), "칩 개수도 찾기 기준");
    await ev(`(() => { const q = document.getElementById('ops-q'); q.value = '없는말없는말'; q.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`); await sleep(150);
    ok(/조건에 맞는 항목이 없어요/.test(await txt("#ops-list")), "0개 안내");
    await click('#ops-list [data-act="opsclear"]'); await sleep(200);
    await ev(`(() => { const s = document.getElementById('ops-p'); s.value = '가상 실습'; s.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`); await sleep(200);
    ok((await ev(`document.querySelectorAll('.ops-row').length`)) === 1 && /거른 결과 1개/.test(await txt("#ops-n")), "프로젝트 거르기");
    await click('[data-act="opsclear"]'); await sleep(200);
    ok((await ev(`[...document.querySelectorAll('.ops-row')].filter(r => r.getBoundingClientRect().height > 0).length`)) === 5, "풀면 확정 묶음은 접힘(5줄)");
  } finally { await size(1280, 900); }
});

await test(4, "확정 — 새 문서 하나 · 두 번 눌러도 하나 · 보냄 → 접수 → 반영 · 판은 안 씀", async () => {
  await home("#today/ops/b-rev"); await waitFor(opsReady + ` && document.querySelector('#ops-d-b-rev [data-a="accept"]:not([disabled])')`, 6000, "확정 단추");
  await ev(`(() => { const b = document.querySelector('#ops-d-b-rev [data-a="accept"]'); b.click(); b.click(); return true; })()`); await sleep(400);
  await click('#ops-d-b-rev [data-a="accept"]'); await sleep(300);
  let C = await cmds();
  ok(C.length === 1, "명령 수 " + C.length);
  const c = C[0];
  ok(/^[A-Za-z0-9]+$/.test(c.id) && c.action === "accept" && c.itemId === "b-rev" && c.rev === "r7" && c.note === "" && typeof c.at === "number" && Object.keys(c).sort().join() === "action,at,id,itemId,note,rev", "모양 " + JSON.stringify(c));
  ok(await ev(`document.querySelector('#ops-d-b-rev [data-a="accept"]').disabled`), "보낸 뒤 꺼짐");
  ok(/맥이 받기를 기다리는 중/.test(await txt("#ops-d-b-rev .ops-cmds")), "보냄 표시");
  ok(/보냄/.test(await txt("#ops-i-b-rev .ops-rt")), "줄에도 보냄");
  /* 실제 맥: 확정을 받으면 같은 판에서 rev 를 올리고 곧바로 다음 단계(기다림 등)로 — ack 와 새 상태가 함께 온다 */
  await setItem("b-rev", { state: "waiting", rev: "r8" }, { ackFor: { [c.id]: { ok: true, message: "" } } }); await sleep(400);
  ok(/맥이 확정을 반영했어요 — 다음 단계로 넘어갔어요/.test(await txt("#ops-d-b-rev .ops-cmds")), "반영 · 다음 단계: " + (await txt("#ops-d-b-rev .ops-cmds")));
  ok(/보낸 「확정」이 반영돼 판이 바뀌었어요/.test(await txt("#ops-d-b-rev")) && !/보냄/.test(await txt("#ops-i-b-rev .ops-rt")), "내 명령 반영으로 판이 바뀜 안내 · 줄의 보냄 사라짐");
  await click('#ops-d-b-rev [data-act="opsseen"]'); await sleep(200);
  await setItem("b-rev", { state: "accepted" }); await sleep(400);
  ok(/반영했어요/.test(await txt("#ops-cmds, #ops-d-b-rev .ops-cmds")), "반영");
  ok(/결과 자료만 정했어요 — 발송 · 집행 · 태스크 완료는 아직이에요/.test(await txt("#ops-d-b-rev")), "확정 ≠ 완료 안내");
  ok((await boardWrites()) === 0, "판을 썼음");
  ok(!(await ev("window.__asked || 0")), "따로 묻는 창");
});

await test(5, "수정 지시 — 새로고침에도 글 남음 · 판 바뀌면 새 결과 보기 전엔 막힘 · 실패면 글 그대로 · 거절 → 다시 쓰기", async () => {
  await home("#today/ops/c-blk"); await waitFor(opsReady + ` && document.querySelector('#ops-n-c-blk')`, 6000, "지시 칸");
  ok(await ev(`document.querySelector('#ops-d-c-blk [data-a="revise"]').disabled`), "빈 글이면 꺼짐");
  await ev(`(() => { const t = document.getElementById('ops-n-c-blk'); t.focus(); t.value = '가상 자료는 폴더 B에 넣었어요'; t.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
  ok(!(await ev(`document.querySelector('#ops-d-c-blk [data-a="revise"]').disabled`)), "글 쓰면 켜짐");
  /* 쓰는 중 맥이 판을 바꿈 — 커서 · 글 그대로, 다시 그리기는 미룸 */
  await setItem("c-blk", { rev: "r2", reason: "가상 새 이유" }); await sleep(400);
  ok((await ev(`document.activeElement && document.activeElement.id`)) === "ops-n-c-blk" && (await ev(`document.getElementById('ops-n-c-blk').value`)) === "가상 자료는 폴더 B에 넣었어요", "쓰는 중 글 · 커서");
  await ev(`document.activeElement.blur(), true`); await sleep(500);
  ok(/맥이 결과를 새로 올렸어요/.test(await txt("#ops-d-c-blk")), "쓰기를 멈추면 새 판 알림");
  await P.send("Page.reload", { ignoreCache: true }); await sleep(300); await waitFor(opsReady + ` && document.querySelector('#ops-n-c-blk')`, 8000, "새로고침 뒤");
  ok((await ev(`document.getElementById('ops-n-c-blk').value`)) === "가상 자료는 폴더 B에 넣었어요", "새로고침 뒤 글 남음");
  ok(/이전 판\(r1\)/.test(await txt("#ops-d-c-blk .ops-rev")), "이전 판에서 쓴 지시 안내");
  /* 화면을 연 뒤 판이 바뀜 → 새 결과 보기 전엔 막힘 */
  await setItem("c-blk", { rev: "r3", reason: "가상 또 새 이유" }); await sleep(500);
  ok(/맥이 결과를 새로 올렸어요/.test(await txt("#ops-d-c-blk")) && (await ev(`document.querySelector('#ops-d-c-blk [data-a="revise"]').disabled`)), "새 판 — 막힘");
  ok(/새 판/.test(await txt("#ops-i-c-blk .ops-rt")), "줄에 새 판 표시");
  await click('#ops-d-c-blk [data-act="opsseen"]'); await sleep(200);
  /* 이전 판(r1)에서 쓴 지시는 새 판(r3)에 소리 없이 쓰지 않는다 — 사람이 「지금 판에 쓰기」를 눌러야 켜짐 */
  ok((await ev(`document.querySelector('#ops-d-c-blk [data-a="revise"]').disabled`)) && /가상 또 새 이유/.test(await txt("#ops-d-c-blk")) && /이전 판\(r1\)/.test(await txt("#ops-d-c-blk .ops-rev")), "새 결과 보기 뒤에도 이전 판 지시는 꺼짐");
  await click('#ops-d-c-blk [data-act="opsrebase"]'); await sleep(200);
  ok(!(await ev(`document.querySelector('#ops-d-c-blk [data-a="revise"]').disabled`)) && !/이전 판/.test(await txt("#ops-d-c-blk .ops-rev")), "「지금 판에 쓰기」 뒤 켜짐");
  /* 보내기 실패 */
  await ev(`localStorage.setItem("__fail", JSON.stringify({ upsert: "ops.cmd/" })), true`);
  await click('#ops-d-c-blk [data-a="revise"]'); await sleep(600);
  ok(/못 보냈어요/.test(await txt("#ops-d-c-blk")) && (await ev(`document.getElementById('ops-n-c-blk').value`)) === "가상 자료는 폴더 B에 넣었어요", "실패 — 글 그대로");
  ok((await cmds()).filter(c => c.itemId === "c-blk").length === 0, "실패 — 서버에 없음(읽어서 확인)");
  ok(!(await ev(`document.querySelector('#ops-d-c-blk [data-a="revise"]').disabled`)), "실패 뒤 다시 누를 수 있음");
  await ev(`localStorage.removeItem("__fail"), true`);
  await click('#ops-d-c-blk [data-a="revise"]'); await sleep(500);
  const C = (await cmds()).filter(c => c.itemId === "c-blk");
  ok(C.length === 1 && C[0].action === "revise" && C[0].rev === "r3" && C[0].note === "가상 자료는 폴더 B에 넣었어요", "보낸 지시 " + JSON.stringify(C));
  ok((await ev(`document.getElementById('ops-n-c-blk').value`)) === "", "보낸 뒤 칸 비움");
  await setItem("c-blk", {}, { ackFor: { [C[0].id]: { ok: false, message: "가상 판이 바뀜" } } }); await sleep(400);
  ok(/맥이 받지 않았어요 — 가상 판이 바뀜/.test(await txt("#ops-d-c-blk .ops-cmds")), "거절 이유");
  await click('#ops-d-c-blk [data-act="opsredo"]'); await sleep(200);
  ok((await ev(`document.getElementById('ops-n-c-blk').value`)) === "가상 자료는 폴더 B에 넣었어요", "지시 다시 쓰기");
});

await test(6, "다시 시도 · 전체 멈춤 · 위험한 주소 · 꾸밈 글", async () => {
  await home("#today/ops/e-err"); await waitFor(opsReady + ` && document.querySelector('#ops-d-e-err')`, 6000, "오류 항목");
  ok(!(await ev("window.__pwn")) && !(await ev(`!!document.querySelector('#today-ops img')`)) && /<img src=x/.test(await txt("#ops-i-e-err")), "제목은 글로만");
  ok(!(await ev(`[...document.querySelectorAll('#today-ops a')].some(a => /^javascript:/i.test(a.getAttribute('href') || ''))`)) && /안전하지 않아 링크를 뺐어요/.test(await txt("#ops-d-e-err")), "위험한 주소 뺌");
  await click('#ops-d-e-err [data-a="retry"]'); await sleep(400);
  let C = (await cmds()).filter(c => c.itemId === "e-err");
  ok(C.length === 1 && C[0].action === "retry" && C[0].rev === "r1", "다시 시도 " + JSON.stringify(C));
  await click('[data-act="opscmd"][data-a="pause"]'); await sleep(400);
  C = (await cmds()).filter(c => c.action === "pause");
  ok(C.length === 1 && C[0].itemId === "" && C[0].rev === "", "멈춤 = 판 전체 " + JSON.stringify(C));
  ok(await ev(`document.querySelector('[data-act="opscmd"][data-a="pause"]').disabled`), "보낸 뒤 꺼짐");
  await remoteBoard({ paused: true, acks: { [C[0].id]: { ok: true, message: "" } } }); await sleep(400);
  ok(/전체 멈춤 — 맥이 새 일을 시작하지 않아요/.test(await txt(".ops-top")) && !!(await ev(`document.querySelector('[data-act="opscmd"][data-a="resume"]:not([disabled])')`)), "멈춤 표시 · 다시 돌리기 켜짐");
  await hop("#today"); ok(/전체 멈춤/.test(await txt("#ops-strip")), "첫 화면 한 줄에도 멈춤");
});

await test(7, "연결 — 판 오래됨 · 인터넷 끊김 · 지금 다시 받기 · 모르는 판 형식", async () => {
  const z = JSON.parse(JSON.stringify(SEED)); z["ops.board/main"] = Object.assign({}, BOARD, { updatedAt: Date.now() - 25 * 60000 });
  await reseed(z);
  try {
    await home("#today/ops"); await waitFor(opsReady, 6000, "업무 화면");
    ok(/맥 소식이 25분 전부터 없어요/.test(await txt(".ops-top")), "오래된 판: " + (await txt(".ops-top")));
    await P.send("Network.emulateNetworkConditions", { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }); await sleep(400);
    ok(/인터넷이 끊겼어요/.test(await txt(".ops-top")), "끊김 안내");
    await P.send("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }); await sleep(400);
    ok(!/인터넷이 끊겼어요/.test(await txt(".ops-top")), "다시 이어짐");
    await ev(`(() => { const d = window.__fakeDocs(); d["ops.board/main"].data.items[0].title = "가상 몰래 바뀐 제목"; localStorage.setItem("__fakedb", JSON.stringify(d)); return true; })()`);
    await click('[data-act="opsrefresh"]'); await sleep(500);
    ok(/가상 몰래 바뀐 제목/.test(await txt("#ops-list")), "다시 받기");
    await remoteBoard({ version: 2 }); await sleep(400);
    ok(/새 형식\(2\)/.test(await txt("#today-ops")) && !(await ev(`!!document.querySelector('[data-act="opscmd"]:not([disabled])')`)), "모르는 판 — 단추 없음");
  } finally { await reseed(SEED); }
});

await test(8, "폰 390 · 320(터치) · 컴퓨터 1280 두 칸", async () => {
  for (const w of [390, 320]) {
    await size(w, w === 320 ? 640 : 844, true);
    for (const h of ["#today", "#today/ops/b-rev", "#today/ops/c-blk"]) {
      await home(h); await waitFor(h === "#today" ? `document.querySelector('#ops-strip')` : opsReady, 6000, "화면 " + h); await sleep(200);
      const m = await ev(`(() => {
        const VIS = e => { const r = e.getBoundingClientRect(); return r.height > 0 && r.width > 0; };
        const tabs = [...document.querySelectorAll('#today-tabs .td-top')].map(b => ({ t: b.textContent, cut: [...b.querySelectorAll('.td-l')].some(l => l.scrollWidth > l.clientWidth + 1), r: b.getBoundingClientRect().right }));
        return { over: document.documentElement.scrollWidth - innerWidth, tabs, wide: [...document.querySelectorAll('#app .ops *')].filter(VIS).filter(e => e.getBoundingClientRect().right > innerWidth + 1).map(e => e.className).slice(0, 4),
          small: [...document.querySelectorAll('#app .ops button, #app .ops a.btn, #app .ops .ops-head, #app .ops input, #app .ops select, #ops-strip')].filter(VIS).filter(b => b.getBoundingClientRect().height < 43.5).map(b => b.textContent.trim().slice(0, 20) || b.id) };
      })()`);
      ok(m.over <= 1 && !m.wide.length, `${w} ${h} 가로 넘침 ${m.over} · ${JSON.stringify(m.wide)}`);
      ok(!m.small.length, `${w} ${h} 44px 안 되는 것: ${JSON.stringify(m.small)}`);
      ok(m.tabs.length === 4 && !m.tabs.some(t => t.cut) && m.tabs.every(t => t.r <= w + 1), `${w} 위 탭 잘림 ${JSON.stringify(m.tabs)}`);
      if (h === "#today") { const sh = await ev(`Math.round(document.querySelector('#ops-strip').getBoundingClientRect().height)`); ok(sh <= 80, `${w} 첫 화면 한 줄 높이 ${sh} > 80`); }
      if (h === "#today/ops/b-rev") {
        ok(await ev(`(() => { const b = document.querySelector('#ops-d-b-rev [data-a="accept"]'), t = document.querySelector('#ops-d-b-rev .ops-text'), a = document.querySelector('#ops-d-b-rev .ops-app'); return !!b && !!t && !!a && t.getBoundingClientRect().height === 0 && a.getBoundingClientRect().top < b.getBoundingClientRect().top; })()`), `${w} 결재 칸 — 앱 열기 · 확정 단추가 보이고 긴 원문은 접힘`);
        await click('#ops-d-b-rev .ops-body .fhead'); await sleep(200);
        ok(await ev(`(() => { const b = document.querySelector('#ops-d-b-rev [data-a="accept"]'), t = document.querySelector('#ops-d-b-rev .ops-text'); return t.getBoundingClientRect().height > 0 && b.getBoundingClientRect().top < t.getBoundingClientRect().top; })()`), `${w} 원문을 펼치면 보이고 확정 단추가 원문보다 위`);
        await click('#ops-d-b-rev .ops-body .fhead'); await sleep(150);
      }
    }
  }
  await size(1280, 900);
  await home("#today/ops/b-rev"); await waitFor(opsReady + ` && document.querySelector('#ops-side #ops-d-b-rev')`, 6000, "오른쪽 칸 자세히");
  ok(!(await ev(`!!document.querySelector('.ops-inline')`)), "컴퓨터는 줄 아래에 안 펼침");
  await click('#ops-i-c-blk .ops-head'); await sleep(250);
  ok((await ev(`!!document.querySelector('#ops-side #ops-d-c-blk')`)) && (await ev("location.hash")) === "#today/ops/c-blk", "다른 줄 → 오른쪽 칸 바뀜 · 주소");
});

await test(9, "개관 · 학습 — 묶음 거르기 · 학습 노트 · 낱말 · 없으면 일반 · 근거 접힘", async () => {
  const z = JSON.parse(JSON.stringify(SEED));
  z["ops.board/main"].items = z["ops.board/main"].items.map(x => x.id === "b-rev" ? Object.assign({}, x, { goal: "강의 목적 — 가상 목적", why: "가상 근거", next: "가상 다음 행동", sources: [{ label: "가상 지도", path: "가상/폴더/지도.md" }] }) : x);
  z["ops.learn/main"] = { version: 1, updatedAt: Date.now(), items: { "b-rev": { noteHref: "../notes/#n/0123456789", terms: ["가상 말", "A&B"] } } };
  await reseed(z);
  try {
    await home("#today/ops/b-rev"); await waitFor(opsReady + ` && document.querySelector('#ops-d-b-rev')`, 6000, "자세히");
    const d = await txt("#ops-d-b-rev");
    ok(/목적가상목적/.test(d.replace(/\s+/g, "")) && /결정할 것/.test(d) && /가상 다음 행동/.test(d), "목표 · 결정할 것 · 다음: " + d.slice(0, 200));
    ok(await ev(`!!document.querySelector('#ops-d-b-rev a[href="../notes/#n/0123456789"]') && !!document.querySelector('#ops-d-b-rev a[href="../vocab/#list?term=A%26B"]')`), "학습 노트 · 낱말 주소");
    ok(await ev(`(() => { const p = [...document.querySelectorAll('#ops-d-b-rev .ops-src-p')]; return p.length === 1 && p[0].getBoundingClientRect().height === 0; })()`), "근거 경로는 접힘");
    await home("#today/ops/c-blk"); await waitFor(opsReady + ` && document.querySelector('#ops-d-c-blk')`, 6000, "다른 항목");
    ok(await ev(`!!document.querySelector('#ops-d-c-blk a[href="../notes/#today"]') && !!document.querySelector('#ops-d-c-blk a[href="../vocab/#list?area=learn"]')`), "없으면 일반 학습 노트 · 단어장");
    await home("#today/ops"); await waitFor(opsReady, 6000, "업무 화면");
    if (!(await ev(`!!document.querySelector('.ops-ovf.open')`))) await click('.ops-ovf .fhead');
    await sleep(150);
    await click('[data-act="opsgrp"][data-v="가상 실습"]'); await sleep(250);
    ok((await ev(`document.querySelectorAll('.ops-row').length`)) === 1 && /거른 결과 1개/.test(await txt("#ops-n")) && (await ev(`document.querySelector('[data-act="opsgrp"][data-v="가상 실습"]').getAttribute('aria-pressed')`)) === "true", "묶음 → 그 일만");
    await click('[data-act="opsgrp"][data-v="가상 실습"]'); await sleep(250);
    ok(!/거른 결과/.test(await txt("#ops-n")), "다시 누르면 풂");
  } finally { await reseed(SEED); }
});

P.close(); chrome.close(); server.close();
const bad = results.filter(r => r[1] !== "통과");
console.log(`\n${results.length - bad.length}/${results.length} 통과`);
process.exit(bad.length ? 1 : 0);
