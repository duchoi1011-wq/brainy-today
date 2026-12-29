#!/usr/bin/env node
/* 🛰 업무 화면 — 화면 시험 (2026-12-25 동욱이 실습 · 프로젝트를 함께 진행하고 검토 · 수정 지시 · 자료 확정만 홈에서)
   조립한 home/index.html 을 머리 없는 Chrome 으로, 서버는 가짜(tests/px/fake-supabase.js). 꾸민 자료만 · 바깥 연결 · 돈 드는 호출 없음. 맥 실행기는 __fakeRemoteSet 으로 흉내.
   돌리기: python3 build.py && node tests/home/ops.mjs        (한 가지만: node tests/home/ops.mjs 3)
   1 판 없음 — 첫 화면 한 줄 없음 · 업무 탭 빈 안내 · 기존 탭(진행 · 확인 · 루틴) 그대로
   2 첫 화면 한 줄 · 위 탭 배지 → 누르면 그 항목 자세히(#today/ops/<id>) · 뒤로
   3 거르기 — 네 칸 개수(지금 거른 기준) · 칸 누르기 · 찾기(목록만 다시 그림 · 커서 그대로) · 프로젝트 · 0개 안내 · 풀기
   4 확정 — ops.cmd 새 문서 하나(계약 모양) · 두 번 눌러도 하나 · 보냄 → 맥 접수(처리 중) → 반영 · 판은 안 씀
   5 수정 지시 — 쓰던 글이 새로고침 뒤에도 남음 · 쓰는 중 판이 바뀌면 「새 결과 보기」 전엔 못 보냄 · 이전 판 지시는 「지금 판에 쓰기」 뒤에만 · 보내기 실패면 글 그대로 · 거절되면 「지시 다시 쓰기」
   6 다시 시도 · 전체 일시정지/전체 다시 진행 · 위험한 주소 · 제목 꾸밈 글 · 원래 앱 링크
   7 연결 — 판 오래됨(진행 중) · 인터넷 끊김 안내 · 지금 다시 받기 · 모르는 판 형식
   8 폰 390 · 320(터치) — 위 탭 넷 안 잘림 · 가로 넘침 없음 · 단추 44px · 컴퓨터 1280 은 목록 | 자세히 두 칸
   9 개관 · 학습 — 이유→경과→지금 할 것→결정 차례 · 🧭 업무별 목표 묶음 누르면 그 일로 거름 · 다시 누르면 풂 · 📒 이 일 학습 노트 · 낱말 → 단어장 주소 · 없으면 일반 · 근거 경로는 접힘
   10 최신 판 꼴 결재서(폰 390 · 320) — 확인할 점(본문 「남은 결정·실행」 첫 둘) · 꾸밈 문법 · 배정 건수 없음 · 이유→경과→지금 할 것→결정할 것→안건→확인할 점→확정 범위→단추 차례 · 더 보기는 접힘 · ✎ 고칠 점 적기 → 수정 칸 */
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
/* 결재 한 장(ask) — 맥이 맥락을 확인해 올린 검토만 승인할 수 있다(계약 src/home-ops.js) */
const ASK_USE = { v: 1, kind: "use", ok: true, code: "", why: "", n: 1, of: 3, look: "가상 준비 자료", body: [], q: "이 자료를 그대로 쓰고 다음으로 넘어갈까요?", rec: "", then: "다음 단계를 준비해요", prev: null, made: null };
const it = (id, state, x) => Object.assign(state === "review" ? { ask: ASK_USE } : {}, { id, title: "가상 " + id, project: "가상 프로젝트", kind: "task", state, step: "다음 단계 " + id, reason: "", href: "", rev: "r1", summary: "", text: "", updatedAt: NOW - 60000 }, x || {});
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
// 가상 업무가 열린 뒤의 전체 태스크 목록으로 오인되지 않게 자료 순서를 고정한다.
SEED["snapshot/main"].tasksUpdatedAt = new Date(NOW - 86400000).toISOString();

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
    await home("#today/run"); await sleep(600);
    ok(!(await ev(`!!document.querySelector('#ops-strip')`)), "판 없는데 첫 화면 한 줄");
    ok(await ev(`document.querySelectorAll('.tabs .tab').length === 5 && !!document.querySelector('#sb-ops')`), "아래 탭 다섯(2026-12-29 「내 일」 = 업무 대화 + 업무진행) · 칸 줄의 맡긴 업무(2026-12-27)");
    ok(await ev(`!!document.querySelector('#sec-bar') && document.querySelector('#today-pane').getAttribute('data-pane') === 'run'`), "진행 칸 그대로");
    await click('#sb-ops'); await sleep(300);
    ok((await ev("location.hash")) === "#today/ops", "업무 탭 주소");
    ok(/아직 맥에서 업무 판이 올라오지 않았어요/.test(await txt("#today-ops")), "빈 안내");
    await hop("#today/confirm"); ok(await ev(`!!document.querySelector('#tab-confirm[aria-selected="true"]')`), "확인 탭");
    await hop("#today/routine"); ok(await ev(`document.querySelector('#today-pane') && document.querySelector('#today-pane').getAttribute('data-pane') === 'routine'`), "루틴 칸");
    await hop("#today/morning"); ok(await ev(`!!document.querySelector('#sb-morning[aria-selected="true"]')`), "프로젝트·제안 아침 칸");
  } finally { await reseed(SEED); }
});

await test(2, "첫 화면 한 줄 · 위 탭 배지 → 그 항목 자세히 · 뒤로", async () => {
  await home("#today/run"); await waitFor(`document.querySelector('#ops-strip')`, 6000, "한 줄");
  const s = await txt("#ops-strip");
  ok(/직접 3/.test(s) && /AI 준비 1/.test(s) && /처리 중 1/.test(s) && /대기 1/.test(s) && !/진행 2/.test(s) && !/내 결정/.test(s), "한 줄 글 — 네 칸과 같은 셈(결정 0이면 결정 알약 없음 · 직접 · AI 준비 · 처리 중 · 대기 나눔): " + s);
  ok(/최근 자료 · 가상 대본 초안/.test(await txt("#ops-s-latest")) && (await ev(`document.querySelector('#ops-s-latest').getAttribute('href')`)) === "#today/ops/b-rev", "오류가 첫 줄이어도 최근 자료 링크 유지");
  /* 배지는 오류만(준비된 자료를 「내 결정」으로 부풀리지 않음 — OPS.tabInfo) · 한 줄을 누르면 오류부터 */
  ok((await ev(`document.querySelector('#sb-ops .td-st').textContent`)) === "꺼짐" && (await ev(`document.querySelector('#sb-ops .td-st').className`)).indexOf("warn") >= 0, "위 탭 배지 — 자동 진행 상태 · 오류면 경고색: " + await ev(`document.querySelector('#sb-ops').textContent`));
  ok(/오류 ·/.test(s) && /<img src=x/.test(s), "한 줄 둘째 줄 — 오류 먼저: " + s);
  ok(await ev(`document.querySelector('#sec-bar').getBoundingClientRect().top < document.querySelector('#ops-strip').getBoundingClientRect().top && document.querySelector('#ops-strip').getBoundingClientRect().top < document.querySelector('#today-run').getBoundingClientRect().top`), "한 줄이 칸 줄 아래 · 오늘 할 일 위(2026-12-27)");
  await click("#ops-strip"); await waitFor(`document.querySelector('#ops-d-e-err')`, 4000, "오류 자세히");
  ok((await ev("location.hash")) === "#today/ops/e-err", "주소 — 오류 우선 " + (await ev("location.hash")));
  ok(/다시 시도할지/.test(await txt("#ops-d-e-err")) && !!(await ev(`document.querySelector('#ops-d-e-err [data-a="retry"]')`)), "오류 결재서 — 결정할 것 · 다시 시도");
  await ev("history.back()"); await sleep(500);
  ok((await ev("location.hash")) === "#today/run", "뒤로 → 첫 화면 " + (await ev("location.hash")));
  /* 실제 준비 자료는 따로 열어 본다 */
  await hop("#today/ops/b-rev"); await waitFor(`document.querySelector('#ops-d-b-rev')`, 4000, "준비된 자료 자세히");
  const d = await txt("#ops-d-b-rev");
  ok(/가상 요약 한 줄/.test(d) && /40\. 가상 결과 본문/.test(d) && /확정하면이 자료가 맞다고 정해요/.test(d.replace(/\n/g, "")) && /확정 전에도자료는 지금 바로 써도 되고, 다른 업무는 계속 진행돼요/.test(d.replace(/\n/g, "")) && /↗ 강의 실습에서 이어 하기/.test(d), "결재서 — 준비된 자료 · 원문(펼쳐 보기) · 확정하면 · 확정 범위 · 앱 이름 열기");
  ok(await ev(`document.querySelectorAll('#ops-d-b-rev .ops-go a[href="/course/#c3"]').length === 1`), "같은 강의 실습으로 가는 버튼은 하나만");
  await ev("history.back()"); await sleep(500);
  ok((await ev("location.hash")) === "#today/run", "뒤로 → 첫 화면 " + (await ev("location.hash")));
});

await test(3, "거르기 — 네 칸(내 결정 · 직접 할 일 · AI 처리 · 참고) 개수 · 칸 누르기 · 찾기 · 프로젝트 · 0개 안내 · 풀기", async () => {
  await size(390, 844, true);
  try {
    await home("#today/ops"); await waitFor(opsReady, 6000, "업무 화면");
    const cells = await ev(`[...document.querySelectorAll('.ops-lc')].map(b => b.querySelector('.ops-lc-h').textContent.replace(/\\s+/g, "") + b.querySelector('.ops-lc-n').textContent)`);
    ok(JSON.stringify(cells) === JSON.stringify(["🖊내결정0", "✋직접할일3", "🤖AI가처리한일3", "📎참고자료0"]), "네 칸 " + JSON.stringify(cells));
    ok(/오류 1 · 밖에서 할 일 1 · 실습 1/.test(await txt('.ops-lc.l-do')) && /확정 1 · 진행 중 1 · 대기 1/.test(await txt('.ops-lc.l-ai')), "작은 묶음 — 실습 · 보류 · 오류는 결정이 아님");
    ok(await ev(`[...document.querySelectorAll('.ops-lane')].map(s => s.id).join("|")`).then(v => v === "ops-lane-do|ops-lane-ai"), "칸 차례(빈 칸은 안 그림)");
    ok(await ev(`[...document.querySelectorAll('#ops-lane-ai .ops-row')].every(r => r.getBoundingClientRect().height === 0)`), "AI 처리는 접힘");
    ok(await ev(`document.querySelector('.ops-lc.l-do').getBoundingClientRect().bottom < innerHeight - 60`), "폰 390 — 네 칸이 첫 화면 안(아래 탭 위)");
    await click('.ops-lc.l-do'); await sleep(200);
    ok((await ev(`document.querySelectorAll('.ops-row').length`)) === 3 && /거른 결과 3개/.test(await txt("#ops-n")) && (await ev(`document.querySelector('.ops-lc.l-do').getAttribute('aria-pressed')`)) === "true", "직접 할 일만");
    await click('.ops-lc.l-do'); await sleep(200);
    ok(!/거른 결과/.test(await txt("#ops-n")), "다시 누르면 전체");
    await click('.ops-lc.l-ai'); await sleep(200);
    ok((await ev(`[...document.querySelectorAll('.ops-row')].filter(r => r.getBoundingClientRect().height > 0).length`)) === 3, "AI 칸을 고르면 펼침");
    await click('[data-act="opsclear"]'); await sleep(200);
    await ev(`(() => { const q = document.getElementById('ops-q'); q.focus(); q.value = '원본파일'; q.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`); await sleep(150);
    ok((await ev(`document.querySelectorAll('.ops-row').length`)) === 1 && (await ev(`document.activeElement && document.activeElement.id`)) === "ops-q", "찾기 · 커서 그대로");
    ok(/전체1/.test((await ev(`document.querySelector('.ops-lnote [data-act="opsst"][data-v="all"]').textContent`)).replace(/\s+/g, "")) && /^1$/.test((await txt('.ops-lc.l-do .ops-lc-n')).trim()), "칸 개수도 찾기 기준");
    await ev(`(() => { const q = document.getElementById('ops-q'); q.value = '없는말없는말'; q.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`); await sleep(150);
    ok(/조건에 맞는 항목이 없어요/.test(await txt("#ops-list")), "0개 안내");
    await click('#ops-list [data-act="opsclear"]'); await sleep(200);
    await ev(`(() => { const s = document.getElementById('ops-p'); s.value = '가상 실습'; s.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`); await sleep(200);
    ok((await ev(`document.querySelectorAll('.ops-row').length`)) === 1 && /거른 결과 1개/.test(await txt("#ops-n")), "프로젝트 거르기");
    await click('[data-act="opsclear"]'); await sleep(200);
    ok((await ev(`[...document.querySelectorAll('.ops-row')].filter(r => r.getBoundingClientRect().height > 0).length`)) === 3, "풀면 AI 처리 칸은 다시 접힘(3줄)");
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

await test(6, "다시 시도 · 전체 일시정지 · 위험한 주소 · 꾸밈 글", async () => {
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
  ok(/전체 일시정지 새 일 시작 안 함/.test(await txt(".ops-top")) && !!(await ev(`document.querySelector('[data-act="opscmd"][data-a="resume"]:not([disabled])')`)), "일시정지 표시 · 전체 다시 진행 켜짐");
  await hop("#today/run"); ok(/전체 일시정지/.test(await txt("#ops-strip")), "첫 화면 한 줄에도 일시정지");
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
    for (const h of ["#today/run", "#today/ops/b-rev", "#today/ops/c-blk"]) {
      await home(h); await waitFor(h === "#today/run" ? `document.querySelector('#ops-strip')` : opsReady, 6000, "화면 " + h); await sleep(200);
      const m = await ev(`(() => {
        const VIS = e => { const r = e.getBoundingClientRect(); return r.height > 0 && r.width > 0; };
        const tabs = [...document.querySelectorAll('.tabs .tab, #sec-bar .tj')].map(b => ({ t: b.textContent, cut: [...b.querySelectorAll('.tb-lb, .tj-l')].some(l => l.scrollWidth > l.clientWidth + 1), r: b.getBoundingClientRect().right }));
        return { over: document.documentElement.scrollWidth - innerWidth, tabs, wide: [...document.querySelectorAll('#app .ops *')].filter(VIS).filter(e => e.getBoundingClientRect().right > innerWidth + 1).map(e => e.className).slice(0, 4),
          small: [...document.querySelectorAll('#app .ops button, #app .ops a.btn, #app .ops .ops-head, #app .ops input, #app .ops select, #ops-strip')].filter(VIS).filter(b => b.getBoundingClientRect().height < 43.5).map(b => b.textContent.trim().slice(0, 20) || b.id) };
      })()`);
      ok(m.over <= 1 && !m.wide.length, `${w} ${h} 가로 넘침 ${m.over} · ${JSON.stringify(m.wide)}`);
      ok(!m.small.length, `${w} ${h} 44px 안 되는 것: ${JSON.stringify(m.small)}`);
      ok(m.tabs.length === 11 && !m.tabs.some(t => t.cut) && m.tabs.every(t => t.r <= w + 1), `${w} 위 탭 잘림 ${JSON.stringify(m.tabs)}`);
      if (h === "#today/run") { const sh = await ev(`Math.round(document.querySelector('#ops-strip').getBoundingClientRect().height)`); ok(sh <= 80, `${w} 첫 화면 한 줄 높이 ${sh} > 80`); }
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
    const dn = d.replace(/\s+/g, "");
    ok(/왜시작했나목표가상목적/.test(dn) && /그동안한일.*가상요약한줄/.test(dn) && /지금필요한것실습.*직접해볼단계/.test(dn) && dn.indexOf("왜시작했나") < dn.indexOf("그동안한일") && dn.indexOf("그동안한일") < dn.indexOf("지금필요한것") && dn.indexOf("결정할것") < dn.indexOf("왜시작했나") && /가상 다음 행동/.test(d), "결정할 것 → (접힌) 이유 → 경과(요약) → 지금 할 것(실습) · 다음: " + d.slice(0, 300));   /* 2026-12-27 — 맥락은 결정 · 단추 아래 접기 */
    ok(!/그동안 한 일[\s\S]{0,80}원문 \d+줄|손대지 않았/.test(d), "경과에 원문 줄 수 · 손대지 않음 말 없음");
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

await test(10, "최신 판 꼴 결재서 — 확인할 점 먼저 · 꾸밈 · 배정 건수 없음 · 차례 · 더 보기 접힘 · 고칠 점 적기", async () => {
  const z = JSON.parse(JSON.stringify(SEED));
  const TEXT = ["> 가상 초안 · 12-25", "", "## 지금 단계", "1-5 회의록 정리", "", "## 초안", "### 1. 순서", "- 초안 안의 목록", "",
    "## 남은 결정·실행 (가상)", "- 결정: 회의록으로 만들 **녹음 1건**을 고르고 전사가 맞는지 확인해 주세요.", "- 확인: 녹음에 나온 사람에게 기록 [동의](https://x.test/c)를 받았는지 확인해 주세요.", "- 실행(바깥 일): `표 양식`에 붙여 넣기", "",
    "## 근거로 쓴 자료", "- 가상 노트", "## 출처", "- 가상"].join("\n");
  z["ops.board/main"].items.push(it("q-new", "review", { title: "가상 강의 · 자동화 실습", project: "가상 강의", kind: "course", href: "../course/#c9", updatedAt: NOW - 1000,
    step: "1-5 회의록 정리 — ⏳ 녹음 전사 있음, 정리는 0건 · 📎 가상 녹음 2건 · 🔑 가상 계정 로그인",
    reason: "후속 1단계까지 미리 준비 · 내부 준비자료라 자료 자체는 따로 확정할 필요 없어요 — 가상 몫은 「남은 결정·실행」 3건 · 컨펌은 다음 단계로 넘길 때만",
    next: "초안은 바로 써도 돼요 — 다음 단계로 넘길 때 컨펌 → 다음 단계: 1-6 표로 옮기기 — ⏳ 양식만 있음 · 고칠 점은 의견으로(단계당 3번)",
    summary: "녹음 1건을 표 회의록으로 만드는 순서와 붙여 넣을 양식 초안입니다.", text: TEXT,
    goal: "강의 목적 — 가상학원 「가상 강의」 · 쓰는 프로젝트 「가상」: 수강하는 강의를 학습해서 내 일을 자동화한다 (2026-11-25 가상). 확보한 시간을 상담에 쓴다. 1월 31일까지 실습을 마친다.",
    why: "남은 실습 칸 26개 · 업무 판정 배정 · 기준판 abc" }));
  await reseed(z);
  try {
    for (const w of [390, 320]) {
      await size(w, w === 320 ? 640 : 844, true);
      await home("#today/ops/q-new"); await waitFor(opsReady + ` && document.querySelector('#ops-d-q-new')`, 6000, "자세히 " + w); await sleep(300);
      const doc = await txt("#ops-d-q-new .ops-doc");
      ok(/실습에서 정할 것회의록으로 만들 녹음 1건을 고르고 전사가 맞는지 확인해 주세요/.test(doc.replace(/\n/g, "")) && /기록 동의를 받았는지 확인해 주세요/.test(doc) && /표 양식에 붙여 넣기/.test(doc) && !/그 밖에 \d개/.test(doc), `${w} 정할 것 먼저(결정 줄) · 확인할 점 나머지 둘(동의 · 붙여 넣기): ` + doc.slice(0, 300));
      ok(!/\*\*|\]\(|`|3건|「남은 결정·실행」|기준판|업무 판정|2026-11-25/.test(doc), `${w} 첫 칸에 꾸밈 문법 · 배정 건수 · 기술 조각 없음: ` + doc.slice(0, 160));
      ok(/1월 31일까지 실습을 마친다/.test(doc) && !/가상학원/.test(doc) && /확정 전에도자료는 지금 바로 써도 되고/.test(doc.replace(/\n/g, "")) && /「1-6 표로 옮기기」/.test(doc), `${w} 목적(기한 남김 · 출처 뗌) · 확정 범위 · 다음 단계`);
      const m = await ev(`(() => {
        const D = document.querySelector('#ops-d-q-new'), dts = [...D.querySelectorAll('.ops-doc dt')], y = t => { const e = dts.find(d => d.textContent === t); return e ? Math.round(e.getBoundingClientRect().top) : -1; };
        const top = s => { const e = D.querySelector(s); return e ? Math.round(e.getBoundingClientRect().top) : -1; };
        const why = [...D.querySelectorAll('.ops-bg dt')].find(d => d.textContent === '판단 이유');
        const ctxDt = [...D.querySelectorAll('.ops-ctx dt')].find(d => d.textContent === '왜 시작했나');
        return { ys: [top('.ops-doc-k'), y('안건'), y('실습에서 정할 것'), y('확인할 점'), y('확정하면'), y('확정 전에도'), top('[data-a="accept"]'), top('[data-act="opsfix"]'), top('.ops-ctx .fhead'), top('.ops-bg'), top('.ops-body'), top('.ops-rev')],
          head: top('.ops-doc-k'), ctxHidden: !!ctxDt && ctxDt.getBoundingClientRect().height === 0, ih: innerHeight, moreHidden: !!why && why.getBoundingClientRect().height === 0,
          over: document.documentElement.scrollWidth - innerWidth, wide: [...document.querySelectorAll('#app .ops *')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.right > innerWidth + 1; }).map(e => e.className).slice(0, 3) };
      })()`);
      ok(m.ys.every((v, i) => v > 0 && (!i || (i === 7 ? v >= m.ys[i - 1] : v > m.ys[i - 1]))), /* 확정 · 고칠 점 적기는 한 줄 */ `${w} 차례 결정할 것→안건→정할 것→확인할 점→확정하면→확정 전에도→확정→고칠 점 적기→이유 · 경과(접힘)→더 보기→원문→수정 칸 ` + JSON.stringify(m.ys));
      ok(m.head > 0 && m.head < m.ih - 40 && m.ctxHidden, `${w} 첫 화면에 지금 할 일 · 결정(맥락은 접힘) ${m.head} / ${m.ih}`);   /* 2026-12-27 동욱 「우선 지금 할 일 … 이유 · 경과는 필요시 펼침」 */
      ok(m.moreHidden, `${w} 판단 이유(배정 근거)는 접힌 더 보기`);
      ok(m.over <= 1 && !m.wide.length, `${w} 가로 넘침 ${m.over} ${JSON.stringify(m.wide)}`);
      await click('#ops-d-q-new [data-act="opsfix"]'); await sleep(300);
      ok((await ev(`document.activeElement && document.activeElement.id`)) === "ops-n-q-new", `${w} ✎ 고칠 점 적기 → 수정 칸에 커서`);
    }
  } finally { await size(1280, 900); await reseed(SEED); }
});

/* 강의 = 미션 (2026-12-25) + 폰 뒤로 · 홈이 미션 고르기를 덮던 것(첨부 · 검수 390×844) */
await test(11, "강의 미션 — 업무 줄 「강의」 표지 한 번 · 프로젝트 › 미션 · 강의 지도 링크 · 폰 이동 줄이 미션 고르기를 안 덮음 · #work 강의 표지", async () => {
  const HUB = "가 프로젝트 큰 방향", seed = JSON.parse(JSON.stringify(SEED));
  seed["proj/p1"].body += "\n## 미션\n### 가상 강의 마스터하기\n[[C-가상 강의 수강·실습 분류|강의 지도]]\n### 빈 강의 마스터하기\n[[C-빈 강의 수강·실습 분류|강의 지도]]\n## 로그\n";
  seed["ops.board/main"] = JSON.parse(JSON.stringify(BOARD));
  seed["ops.board/main"].items.push(it("k-crs", "review", { title: "강의 · 가상 강의", project: HUB, kind: "course", summary: "가상 실습 결과", href: "../course/#cell/cA/s1" }));
  for (let i = 0; i < 8; i++) seed["ops.board/main"].items.push(it("z-" + i, "waiting", { title: "가상 채움 " + i }));   /* 고르기를 위로 밀어 올릴 만큼 길게 */
  await reseed(seed);
  try {
    await size(390, 844, true);
    await home("#today/ops"); await waitFor(`document.querySelector('#ops-i-k-crs') && document.querySelector('#ops-m')`, 10000, "강의 줄 · 미션 고르기");
    const row = await ev(`(() => { const r = document.querySelector('#ops-i-k-crs'); return { unit: [...r.querySelectorAll('.ops-ul')].map(e => e.textContent), b: r.querySelector('.ops-tk b').textContent, t: r.querySelector('.ops-head').textContent }; })()`);
    ok(row.unit.join("|") === "강의" && row.b === "가상 강의" && !/강의 실습|강의 · 가상/.test(row.t), "줄 — 「강의」 표지 한 번 · 강의 이름만: " + JSON.stringify(row));
    ok(/프로젝트/.test(row.t) && /🎯 가상 강의 마스터하기/.test(row.t), "줄 — 프로젝트 · 미션: " + row.t);
    const opts = await ev(`[...document.querySelectorAll('#ops-m option')].map(o => o.textContent)`);
    ok(opts.some(t => t.indexOf("🎯 가상 강의 마스터하기 (1)") >= 0), "미션 고르기에 강의 미션: " + JSON.stringify(opts));
    /* 이동 줄(뒤로 · 앞으로 · 홈) 단추 가운데가 미션 고르기 위에 오게 스크롤 — 고르기가 눌려야 하고, 가려진 이동 단추는 왼쪽 아래 보조 묶음으로 */
    const navAt = () => ev(`[...document.querySelectorAll('.anav-line [data-anav-go]')].map(b => { const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })`);
    let nav = await navAt();
    ok(nav.length === 3, "이동 단추 셋");
    for (let k = 0; k < 3; k++) {   /* 이동 줄은 스크롤하면 위에 붙어 자리가 바뀐다 — 붙은 자리를 다시 재며 맞춘다 */
      await ev(`(() => { const r = document.querySelector('#ops-m').getBoundingClientRect(); window.scrollBy(0, r.top + r.height / 2 - ${nav[0].y}); return true; })()`); await sleep(300);
      nav = await navAt();
    }
    await sleep(300);
    const hit = await ev(`(() => { const s = document.querySelector('#ops-m'), r = s.getBoundingClientRect(), y = r.top + r.height / 2, xs = [0.08, 0.18, 0.29].map(f => innerWidth * f);
      return { y: Math.round(y), sel: xs.map(x => { const e = document.elementFromPoint(x, y); return !!e && (e === s || s.contains(e)); }), nav: ${JSON.stringify(nav)}.map(p => { const e = document.elementFromPoint(p.x, p.y); return !!(e && e.closest('.anav-line')); }) }; })()`);
    ok(Math.abs(hit.y - nav[0].y) <= 6, "고르기가 이동 줄 높이에 옴: " + JSON.stringify({ hit, nav }));
    ok(hit.sel.every(Boolean), "미션 고르기 왼쪽 8 · 18 · 29% 가 고르기를 누름: " + JSON.stringify(hit));
    ok(!hit.nav.some(Boolean), "덮인 이동 줄은 안 눌림(고르기가 위): " + JSON.stringify(hit));
    await waitFor(`document.querySelector('#anav-mini.on')`, 3000, "가려진 이동 단추 — 왼쪽 아래 보조 묶음");
    /* 자세히 — 강의 지도 · 실습 결과 링크 */
    await click('#ops-i-k-crs .ops-head'); await sleep(400);
    ok(await ev(`!!document.querySelector('#ops-d-k-crs a.ops-crs[href$="#course/' + encodeURIComponent("가상 강의") + '"]')`), "자세히 — 강의 지도 · 실습 결과 링크");
    ok((await txt('#ops-d-k-crs .ops-dt')) === "가상 강의", "자세히 제목 — 강의 이름만");
    /* #work 허브 자세히 — 강의 미션 「강의」 표지 · 태스크 없는 강의 미션도 강의 지도 길 */
    await hop("#work/p/" + encodeURIComponent(HUB)); await sleep(500);
    const w = await ev(`(() => { const t = [...document.querySelectorAll('.tkm-crs')].map(e => e.textContent); const a = [...document.querySelectorAll('a.crs-go')].map(e => e.getAttribute('href')); return { t, a }; })()`);
    ok(w.t.length === 2 && w.t.every(x => /강의/.test(x) && /연결 태스크 없음/.test(x)), "태스크 없는 강의 미션 두 줄: " + JSON.stringify(w));
    ok(w.a.some(h => /#course\/%EA%B0%80%EC%83%81%20%EA%B0%95%EC%9D%98$/.test(h)) && w.a.some(h => /#course\/%EB%B9%88%20%EA%B0%95%EC%9D%98$/.test(h)), "강의 지도 링크 — 강의 이름 주소: " + JSON.stringify(w.a));
  } finally { await size(1280, 900); await reseed(SEED); }
});

await test(12, "업무 학습 — 목록 「📒 N」 · 자세히 뜻 · 노트 제목 · 상태 · 모아보기 오늘/이번 주/전체 · 같은 자료 한 번 · 실시간 · 폰 320 · 프로젝트 탭 태스크", async () => {
  const HUB = "가 프로젝트 큰 방향", kst = (n) => new Date(n + 9 * 3600000).toISOString().slice(0, 10), today = kst(Date.now());
  const dow = new Date(today + "T00:00:00Z").getUTCDay(), mon = kst(Date.parse(today + "T00:00:00Z") - ((dow + 6) % 7) * 86400000 - 9 * 3600000);
  const NH = "../notes/#n/" + "d".repeat(10), seed = JSON.parse(JSON.stringify(SEED));
  seed["ops.board/main"] = JSON.parse(JSON.stringify(BOARD));
  seed["ops.board/main"].items.push(it("m-ad", "review", { title: "광고 세트 만들기", project: HUB, summary: "가상 광고 자료" }));
  /* 1차 검수 보완 — 강의만 있는 미션(태스크 없음 · 업무 판 강의 항목만) · 광고 태스크 미션 */
  seed["proj/p1"].body += "\n## 미션\n### 가상 광고 미션\n- [[T-광고 세트 만들기]]\n### 가상 강의 미션\n[[C-가상 강의 수강·실습 분류|강의 지도]]\n## 로그\n";
  seed["ops.board/main"].items.push(it("k-crs", "waiting", { title: "강의 · 가상 강의", project: HUB, kind: "course" }));
  const learn = (extra) => ({ version: 1, updatedAt: Date.now(), items: Object.assign({
    "k-crs": { noteHref: "../notes/#n/" + "f".repeat(10), noteTitle: "가상 강의 학습 노트", noteDate: "2026-01-05", noteStatus: "existing" },
    "m-ad": { noteHref: NH, noteTitle: "가상 광고 학습 노트", noteSummary: "가상 요점 — 세트 구조", noteDate: today, noteStatus: "added",
      words: [{ term: "가상롤백", meaning: "되돌리기", date: today, status: "added" }, { term: "가상캐시", meaning: "임시 저장", date: mon, status: "added" }, { term: "가상예정", meaning: "곧 넣음", date: "", status: "pending" }] },
    "c-blk": { noteHref: NH, noteTitle: "가상 광고 학습 노트", noteDate: today, noteStatus: "existing", words: [{ term: "가상롤백", meaning: "", date: today, status: "existing" }] },
    "b-rev": { noteHref: "../notes/#n/" + "e".repeat(10), terms: ["가상 옛말"] }
  }, extra || {}) });
  seed["ops.learn/main"] = learn();
  await reseed(seed);
  try {
    await size(1280, 900);
    await home("#today/ops"); await waitFor(opsReady + ` && document.querySelector('#ops-i-m-ad')`, 10000, "업무 화면");
    ok(/📒 업무 학습/.test(await txt("#lrn-go")) && (await ev(`document.querySelector('#lrn-go a[href="#today/ops/learn/today"]').textContent`)).replace(/\s/g, "") === "오늘2", "머리 아래 한 줄 — 오늘 넣음 수: " + (await txt("#lrn-go")));
    ok((await ev(`(document.querySelector('#ops-i-m-ad .lrn-pill') || {}).textContent`)).replace(/\s/g, "") === "📒4" && (await ev(`(document.querySelector('#ops-i-c-blk .lrn-pill') || {}).textContent`)).replace(/\s/g, "") === "📒2", "목록 줄 — 이 일 학습 자료 수");
    ok(!(await ev(`!!document.querySelector('#ops-i-a-run .lrn-pill')`)), "학습 없는 줄엔 표시 없음");
    await hop("#today/ops/m-ad"); await waitFor(`document.querySelector('#ops-learn-m-ad')`, 4000, "자세히 학습 칸");
    const d = await txt("#ops-learn-m-ad");
    ok(/가상 광고 학습 노트/.test(d) && /가상 요점 — 세트 구조/.test(d) && /되돌리기/.test(d) && /넣음/.test(d) && /넣을 예정/.test(d) && /같은 자료가 붙은 다른 일/.test(d), "자세히 — 노트 제목 · 요점 · 뜻 · 상태 · 다른 일: " + d.slice(0, 200));
    ok(await ev(`!!document.querySelector('#ops-learn-m-ad a[href="${NH}"]') && !!document.querySelector('#ops-learn-m-ad a[href="../vocab/#list?term=' + encodeURIComponent("가상롤백") + '"]') && !!document.querySelector('#ops-learn-m-ad a[href="#today/ops/c-blk"]')`), "내 노트함 · 단어장 · 다른 일 링크");
    await click('#lrn-go a[href="#today/ops/learn/today"]'); await waitFor(`document.querySelector('#today-learn')`, 4000, "모아보기");
    ok((await ev("location.hash")) === "#today/ops/learn/today", "주소 — 오늘");
    const L1 = await ev(`(() => { const r = document.querySelector('#today-learn'); return { notes: [...r.querySelectorAll('.lrn-day .lrn-n .lrn-t')].map(e => e.textContent), words: [...r.querySelectorAll('.lrn-day .lrn-w .lrn-term')].map(e => e.textContent), cur: r.querySelector('[aria-current="page"]').textContent, rest: (r.querySelector('.lrn-rest') || {}).textContent || "" }; })()`);
    ok(JSON.stringify(L1.notes) === JSON.stringify(["가상 광고 학습 노트"]) && L1.words.indexOf("가상롤백") >= 0 && L1.words.filter(w => w === "가상롤백").length === 1, "오늘 — 같은 노트 · 낱말은 한 번: " + JSON.stringify(L1));
    ok(/넣을 예정 1개/.test(L1.rest) && /미확인 2개/.test(L1.rest), "예정 · 미확인은 따로: " + L1.rest);
    ok(await ev(`!!document.querySelector('#today-learn .lrn-day a[href="#today/ops/m-ad"]') && !!document.querySelector('#today-learn .lrn-day a[href="#today/ops/c-blk"]')`), "연결된 업무 둘");
    await click('#today-learn a[href="#today/ops/learn/week"]'); await sleep(350);
    ok((await ev(`[...document.querySelectorAll('#today-learn .lrn-day .lrn-w .lrn-term')].map(e => e.textContent).indexOf("가상캐시") >= 0`)), "이번 주 — 월요일 날짜 자료까지");
    await click('#today-learn a[href="#today/ops/learn/all"]'); await sleep(350);
    const all = await txt("#today-learn");
    ok(/⏳ 넣을 예정/.test(all) && /❔ 날짜 · 상태 미확인/.test(all), "전체 — 예정 · 미확인 칸");
    /* 종류 고르기 — 낱말만 → 전체로 */
    const num = (x) => +x.replace(/\D/g, "");
    const tc = await ev(`[...document.querySelectorAll('#today-learn .lrn-ty')].map(a => a.textContent.replace(/\\s/g, ""))`);
    ok(tc.length === 3 && /^전체\d+$/.test(tc[0]) && /^📒노트\d+$/.test(tc[1]) && /^🔤낱말\d+$/.test(tc[2]) && num(tc[0]) === num(tc[1]) + num(tc[2]), "종류 칩 — 전체 = 노트 + 낱말: " + JSON.stringify(tc));
    await click('#today-learn a[href="#today/ops/learn/all/word"]'); await sleep(350);
    ok((await ev("location.hash")) === "#today/ops/learn/all/word" && (await ev(`document.querySelectorAll('#today-learn .lrn-n').length`)) === 0 && (await ev(`document.querySelectorAll('#today-learn .lrn-w').length`)) === num(tc[2]), "낱말만 — 노트 없음 · 칩 수만큼");
    await click('#today-learn .lrn-range a[href="#today/ops/learn/all"]'); await sleep(350);
    ok((await ev("location.hash")) === "#today/ops/learn/all" && (await ev(`document.querySelectorAll('#today-learn .lrn-n').length`)) > 0, "전체로 복귀");
    /* 실시간 — 맥이 새 낱말을 넣으면 새로고침 없이 */
    await ev(`(window.__fakeRemoteSet("ops.learn/main", ${JSON.stringify(learn({ "a-run": { words: [{ term: "가상새말", meaning: "방금 넣음", date: today, status: "added" }] } }))}), true)`);
    await hop("#today/ops/learn/today"); await waitFor(`/가상새말/.test(document.querySelector('#today-learn').textContent)`, 5000, "실시간으로 새 낱말");
    ok((await ev(`document.querySelector('#today-learn [aria-current="page"]').textContent`)).replace(/\s/g, "") === "오늘3", "칩 수도 바뀜");
    /* 폰 320 — 가로 넘침 없음 · 누를 곳 44px */
    await size(320, 700, true); await sleep(400);
    const ph = await ev(`(() => { const tabs = [...document.querySelectorAll('#today-learn .lrn-tabs a')].map(a => Math.round(a.getBoundingClientRect().height)); const terms = [...document.querySelectorAll('#today-learn .lrn-term')].map(a => Math.round(a.getBoundingClientRect().height)); return { sw: document.documentElement.scrollWidth, iw: innerWidth, tabs, terms }; })()`);
    ok(ph.sw <= ph.iw && ph.tabs.every(h => h >= 44) && ph.terms.every(h => h >= 44), "폰 320 — 넘침 없음 · 44px: " + JSON.stringify(ph));
    ok(await ev(`(() => { const t = [...document.querySelectorAll('#today-learn .lrn-tabs a')].map(a => Math.round(a.getBoundingClientRect().top)); return t.length === 3 && t.every(y => y === t[0]); })()`), "기간 칩 셋이 한 줄");
    await hop("#today/ops"); await sleep(400);
    ok((await ev(`document.documentElement.scrollWidth <= innerWidth`)) && (await ev(`(() => { const b = document.querySelector('.lrn-gob'), g = document.querySelector('#lrn-go'); return !!b && b.getBoundingClientRect().height >= 44 && g.getBoundingClientRect().height === 0; })()`)), "폰 업무 화면 — 머리 줄 대신 찾기 줄 📒 단추 · 넘침 없음");
    await size(1280, 900); await sleep(300);
    /* 프로젝트 탭 — 같은 태스크 줄 「📒 N」 · 펼치면 학습 칸 */
    await hop("#work/p/" + encodeURIComponent(HUB)); await sleep(600);
    const row = await ev(`(() => { const r = [...document.querySelectorAll('.tk.tk-c')].filter(e => /광고 세트 만들기/.test(e.querySelector('.tk-t').textContent))[0]; return r ? { pill: (r.querySelector('.tk-h .lrn-pill') || {}).textContent || "", k: r.getAttribute('data-k') } : null; })()`);
    ok(row && row.pill.replace(/\s/g, "") === "📒4", "프로젝트 탭 태스크 줄 — 📒 4: " + JSON.stringify(row));
    await ev(`(() => { const r = [...document.querySelectorAll('.tk.tk-c')].filter(e => /광고 세트 만들기/.test(e.querySelector('.tk-t').textContent))[0]; if (!r.classList.contains('open')) r.querySelector('.tk-h').click(); return true; })()`); await sleep(400);
    ok(/가상 광고 학습 노트/.test(await ev(`(() => { const r = [...document.querySelectorAll('.tk.tk-c')].filter(e => /광고 세트 만들기/.test(e.querySelector('.tk-t').textContent))[0]; return (r.querySelector('.tb-learn') || {}).textContent || ""; })()`)), "태스크 자세히 — 학습 칸");
    /* 허브 미션 — 미션 머리 📒 · 「학습 자료 자세히」(기본 접힘) · 강의만 있는 미션도 */
    const mf = await ev(`[...document.querySelectorAll('.lrn-mf')].map(f => ({ head: f.querySelector('.fhead').textContent.replace(/\\s+/g, " "), open: f.querySelector('.fold').classList.contains('open'), body: f.querySelector('.fbody').textContent }))`);
    ok(mf.length === 2 && mf.every(f => !f.open), "허브 미션 둘 — 학습 자료 자세히 기본 접힘: " + JSON.stringify(mf.map(f => f.head)));
    ok(mf.some(f => /노트 1 · 낱말 3/.test(f.head) && /가상 광고 학습 노트/.test(f.body)) && mf.some(f => /노트 1/.test(f.head) && /가상 강의 학습 노트/.test(f.body)), "광고 미션 · 강의만 있는 미션 — 수와 같은 본문");
    ok((await ev(`(() => { const r = [...document.querySelectorAll('.tkm-crs')].filter(e => /가상 강의 미션/.test(e.textContent))[0]; return r ? (r.querySelector('.lrn-pill') || {}).textContent || "" : ""; })()`)).replace(/\s/g, "") === "📒1", "강의만 있는 미션 줄 — 📒 1");
    /* #today/ops 고른 미션 — 요약에 학습 자료 자세히 */
    await hop("#today/ops"); await sleep(400);
    await ev(`(() => { const b = [...document.querySelectorAll('.ops-mis-b')].filter(e => /가상 강의 미션/.test(e.textContent))[0]; b.click(); return true; })()`); await sleep(400);
    ok(/가상 강의 학습 노트/.test(await ev(`(document.querySelector('#ops-mis .lrn-mf .fbody') || {}).textContent || ""`)) && !(await ev(`document.querySelector('#ops-mis .lrn-mf .fold').classList.contains('open')`)), "고른 미션(강의만) — 학습 자료 자세히 · 접힘");
    await click('[data-act="opsmisclear"]'); await sleep(200);
  } finally { await size(1280, 900); await reseed(SEED); }
});

await test(13, "결재 한 장 — 소속 · 이어진 까닭 · 물음 · 단추 둘 · 승인은 이 단계 한 번만 · 대본 컨펌 전엔 대본 열기만 · 폰 390 · 320 · 1280", async () => {
  const z = JSON.parse(JSON.stringify(SEED)), F = { kind: "direction", why: "가상 방향 정하기", next: "", needs: [] };
  z["ops.board/main"].caps = ["ask", "itemPause"];
  z["ops.board/main"].items.push(
    it("k-ask", "review", { title: "가상 안내문 정하기", step: "안내문 하나로 정한다", text: LONG, summary: "가상 요약", flow: F, context: { why: "손님이 헷갈리지 않게 한 장으로 줄이려고" }, href: "../course/#c3",
      ask: Object.assign({}, ASK_USE, { kind: "decide", n: 2, of: 4, look: "가상 안내문 초안", body: ["첫 줄은 시간과 장소", "둘째 줄은 준비물 두 가지"], q: "이 안내문으로 정할까요?", rec: "이대로 — 묻는 전화가 줄어들어요", then: "다음 단계 「가상 인쇄 목록」을 준비해요", prev: { how: "step", title: "가상 문구 모으기" }, made: { date: "2026-01-05", text: "가상 회의에서 남은 일을 옮김" } }) }),
    it("k-scr", "waiting", { title: "가상 영상 찍는 방식 정하기", step: "친구와 찍을지 혼자 찍을지 정한다", flow: F, context: { why: "가상 대본이 올라와 있다" }, workHref: "https://duchoi1011-wq.github.io/content-plan/?b=x&sc=y#script", href: "../pw/#t/%EA%B0%80%EC%83%81",
      ask: Object.assign({}, ASK_USE, { kind: "script", ok: false, code: "script", why: "대본부터 정할 차례예요", look: "「가상 대본」 대본", body: ["가상 장면 하나 → 가상 장면 둘"], q: "이 대본대로 진행할까요?", then: "그다음 단계 자료를 이 대본에 맞춰 준비해요", src: LONG }) }));
  await reseed(z);
  try {
    for (const w of [390, 320, 1280]) {
      await size(w, w === 320 ? 640 : w === 390 ? 844 : 900, w !== 1280);
      for (const id of ["k-ask", "k-scr"]) {
        await home("#today/ops/" + id); await waitFor(opsReady + ` && document.querySelector('#ops-d-${id}')`, 6000, id); await sleep(200);
        const m = await ev(`(() => { const D = document.querySelector('#ops-d-${id}'), VIS = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
          const dt = [...D.querySelectorAll('.ops-doc dt')].filter(VIS).map(e => e.textContent), acts = [...D.querySelectorAll('.ops-ask-2 button')].map(e => e.textContent);
          return { dt, acts, acc: D.querySelectorAll('[data-a="accept"]').length, rev: D.querySelectorAll('textarea, [data-act="opsfix"]').length, t: D.querySelector('.ops-doc').innerText, over: document.documentElement.scrollWidth - innerWidth,
            wide: [...D.querySelectorAll('*')].filter(VIS).filter(e => e.getBoundingClientRect().right > innerWidth + 1).map(e => e.className).slice(0, 3), small: [...D.querySelectorAll('button, a.btn')].filter(VIS).filter(b => b.getBoundingClientRect().height < 43.5).map(b => b.textContent.slice(0, 20)) }; })()`);
        ok(m.over <= 1 && !m.wide.length && (w === 1280 || !m.small.length), `${w} ${id} 넘침 · 44px ${JSON.stringify([m.over, m.wide, m.small])}`);
        ok(JSON.stringify(m.dt.slice(0, 4)) === JSON.stringify(["프로젝트", "미션", "태스크", "지금 단계"]), `${w} ${id} 소속 이름표 ${JSON.stringify(m.dt)}`);
        if (id === "k-ask") ok(JSON.stringify(m.dt.slice(4, 9)) === JSON.stringify(["볼 것", "내용", "물음", "추천", "승인하면"]) && m.acts.length === 2 && m.acc === 1 && /앞서 승인한 「가상 문구 모으기」/.test(m.t), `${w} 다섯 줄 · 단추 둘 ${JSON.stringify([m.dt, m.acts, m.acc])}`);
        else ok(m.acc === 0 && m.rev === 0 && !/혼자 찍을지/.test(m.t) && /대본 열고 정하기/.test(m.t), `${w} 대본부터 — 뒤 단계 없음 ${JSON.stringify([m.acc, m.rev])} ${m.t.slice(0, 200)}`);
        if (process.env.SHOTS) { const r = await P.send("Page.captureScreenshot", { format: "png" }); (await import("fs")).writeFileSync(join(process.env.SHOTS, `ask-${id}-${w}.png`), Buffer.from(r.data, "base64")); }
      }
    }
    await home("#today/ops/k-ask"); await waitFor(opsReady + ` && document.querySelector('#ops-d-k-ask [data-a="accept"]:not([disabled])')`, 6000, "승인 단추"); const n0 = (await cmds()).length;
    await ev(`(() => { const b = document.querySelector('#ops-d-k-ask [data-a="accept"]'); b.click(); b.click(); return true; })()`); await sleep(600);
    const c = (await cmds()).slice(n0); ok(c.length === 1 && c[0].action === "accept" && c[0].itemId === "k-ask" && c[0].rev === "r1", "승인 한 번 " + JSON.stringify(c));
  } finally { await size(1280, 900); await reseed(SEED); }
});

P.close(); chrome.close(); server.close();
const bad = results.filter(r => r[1] !== "통과");
console.log(`\n${results.length - bad.length}/${results.length} 통과`);
process.exit(bad.length ? 1 : 0);
