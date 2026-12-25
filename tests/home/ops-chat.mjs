#!/usr/bin/env node
/* 💬 업무 바로 묻기 · 정하기 (2026-12-25 동욱 「브레이혼에서 태스크 진행하는것들 막히는 부분있으면 바로 챗에서 물어보면서 또는 결정하면서 진행하도록하자 실습앱들처럼 말야」)
   조립한 home/index.html 을 머리 없는 Chrome 으로, 서버는 가짜(tests/px/fake-supabase.js) · 맥 AI 흉내. 꾸민 자료만 — 바깥 연결 · 유료 호출 · 실제 업무 전송 없음.
   돌리기: python3 build.py && node tests/home/ops-chat.mjs        (한 가지만: node tests/home/ops-chat.mjs 3 · 0 은 브라우저 없이 원본만)
   0 원본 — 열기만(안 보냄) · 맥락은 데이터 앞 · 업무 대화엔 쓰기 도구 없음 · 넘기기는 업무 자세히와 같은 쓰던 글 · 같은 보내기(revise)
   1 폰 390 — 막힌 업무 자세히에 「💬 이 업무 묻기 · 정하기」(44px) → 대화창이 그 업무로 · 안 보냄 · 막힌 이유 · 안건 · 다음 걸음이 맨 위 · 넘기기 칸은 접힌 한 줄 · 가로 넘침 없음
   2 묻기 — 보낸 요청에 지금 판 맥락(막힌 이유 · 판) · 쓰기 도구 0 · 업무 명령(ops.cmd) 0 · 대화는 이 업무(ops)로 저장 · 판이 바뀌면 다음 질문엔 새 맥락
   3 넘기기 — 「Brainy 마지막 답 넣기」는 칸에 넣기만 · 업무 자세히 「✎ 수정 지시」와 같은 글 · 「업무로 보내기」 한 번 = revise 명령 하나(판 · 항목 · 글) · 두 번 눌러도 하나
   4 섞임 · 판 — 다른 업무 대화로 바꾸면 쓰던 글 · 넘길 글이 따로 · 돌아오면 그대로 · 판이 바뀌면 「새 판으로 보기」 전엔 못 보냄 · 이전 판 글은 「지금 판에 쓰기」 뒤에만
   5 원래 태스크 대화 — 짝 태스크(프로젝트 탭 「이 일 AI와 대화」)의 지난 대화를 이어서 열고, 맥락에 태스크 + 업무가 같이 감
   6 답 받는 중 — 다른 업무 단추로 대화가 안 바뀜(알림) · 확정한 업무는 넘기지 않음 · 컴퓨터 1280 옆 칸에서도 자세히와 같이 보임 */
import http from "node:http";
import vm from "node:vm";
import { readFileSync, writeFileSync, existsSync, statSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const ONLY = process.argv[2] || "";
const ok = (c, m) => { if (!c) throw new Error(m); };
const results = [], logs = [];
async function test(no, name, fn) {
  if (ONLY && ONLY !== String(no)) return;
  logs.length = 0;
  try { await fn(); if (logs.length) throw new Error("콘솔 오류: " + logs.slice(0, 4).join(" / ")); results.push([no, "통과"]); console.log(`✓ ${no}. ${name}`); }
  catch (e) { results.push([no, "실패"]); console.log(`✗ ${no}. ${name}\n   ${e.message}${logs.length ? "\n   콘솔: " + logs.slice(0, 5).join(" / ") : ""}`); }
}
function summary() {
  const bad = results.filter(r => r[1] !== "통과");
  console.log(`\n${results.length - bad.length}/${results.length} 통과`);
  process.exit(bad.length ? 1 : 0);
}

/* ---------- 0 원본만 ---------- */
const HOME = readFileSync(join(ROOT, "src", "brainy-home.html"), "utf8");
const CHAT = readFileSync(join(ROOT, "src", "home-ops-chat.js"), "utf8");
const VIEW = readFileSync(join(ROOT, "src", "home-ops-view.js"), "utf8");
function fnSrc(src, name) {
  const i = src.indexOf("function " + name + "(");
  if (i < 0) throw new Error("함수 없음: " + name);
  let d = 0, j = src.indexOf("{", i);
  for (; j < src.length; j++) { if (src[j] === "{") d++; else if (src[j] === "}" && --d === 0) break; }
  return src.slice(i, j + 1);
}
await test(0, "원본 — 열기만 · 맥락은 데이터 앞 · 업무 대화엔 쓰기 도구 없음 · 넘기기는 같은 쓰던 글 · 같은 보내기", async () => {
  ok(/\/\*@include home-ops-view\.js\*\/\n\/\*@include home-ops-chat\.js\*\//.test(HOME), "home-ops-chat.js 가 업무 화면 뒤에 안 끼워짐");
  ok(!/sendChat|chatQuick|opsSend|BRAINY\.put/.test(fnSrc(CHAT, "openOpsChat")), "업무 대화를 열면서 보내거나 명령을 씀");
  ok(!/sendChat|opsSend|BRAINY\.put/.test(fnSrc(CHAT, "opsChatFill")), "칸 채우기가 보냄");
  const rules = fnSrc(HOME, "chatRules");
  ok(rules.indexOf('S.chat.ops ? "\\n" + opsChatCtx(S.chat.ops)') > 0 && rules.indexOf('S.chat.ops ? "\\n" + opsChatCtx') < rules.indexOf("=== 데이터 ==="), "업무 맥락이 데이터 앞(자르기 전)에 없음");
  ok(/S\.toolsOK && !c\.ops\) opts\.tools = chatTools\(\)/.test(fnSrc(HOME, "sendChat")), "업무 대화에 쓰기 도구가 감");
  ok(/c && c\.ops \? "o:" \+ c\.ops/.test(fnSrc(HOME, "chatKeyOf")), "대화 열쇠가 업무 항목 먼저가 아님(섞임)");
  ok(/ops: c\.ops \|\| null/.test(fnSrc(HOME, "saveChat")) && /ops: x\.ops \|\| null/.test(fnSrc(HOME, "resumeChat")), "업무 대화 저장 · 이어 열기에 업무 항목이 안 남음");
  ok(/!S\.chat\.ops && !q\)/.test(fnSrc(HOME, "openChat")) && /S\.chat\.task \|\| S\.chat\.ops\)\)/.test(fnSrc(HOME, "openChat")), "빈 업무 대화가 다른 프로젝트 대화로 바뀌거나 Brainy 단추가 업무 대화를 물려받음");
  const bar = fnSrc(CHAT, "opsChatBar");
  ok(/opsReviseBox\(x, can, stale, busy, now, \{ fid: "ops-cn-"/.test(bar), "넘기기 칸이 업무 자세히 수정 지시 칸(같은 쓰던 글 · 같은 보내기)을 안 씀");
  ok(/data-act="opscmd" data-a="revise"/.test(fnSrc(VIEW, "opsReviseBox")) && /S\.opsDraft\[x\.id\]/.test(fnSrc(VIEW, "opsReviseBox")), "수정 지시 칸 보내기 · 쓰던 글이 바뀜");
  ok(/box\.contains\(a\) && a\.tagName === "TEXTAREA"/.test(bar), "쓰는 중 다시 그려 글 · 커서를 잃음");
  ok(!/data-a="(?!revise")|opsSend\(|newCmd\(/.test(CHAT), "넘기기 칸이 수정 지시 말고 다른 명령(확정 · 다시 시도 · 자동 진행 · 멈춤)을 씀");
  /* 맥락 — 판에 없으면 지어내지 않고 빠졌다고만 */
  const ctx = { S: { ops: { ok: true, items: [] } }, OPS: { itemOf: () => null } };
  vm.createContext(ctx); vm.runInContext(fnSrc(CHAT, "opsChatCtx") + "\nthis.R = opsChatCtx('z-1');", ctx);
  ok(/지금 업무 판에 없다/.test(ctx.R) && /업무로 넘길 수 없다/.test(ctx.R), "판에 없는 업무 맥락: " + ctx.R);
});
if (ONLY === "0") summary();

/* ---------- 1~6 실제 조립한 홈 ---------- */
const { launch, openPage, sleep } = await import("../px/cdp.mjs");
const { SEED: BASE_SEED } = await import("./fixtures.mjs");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const NOW = Date.now(), KEY_A = "강의 실습 마치기 Part 3", P_GA = "가 프로젝트 큰 방향";
const it = (id, state, x) => Object.assign({ id, title: "가상 " + id, project: "가상 프로젝트", kind: "task", state, step: "다음 단계 " + id, reason: "", href: "", rev: "r1", summary: "", text: "", updatedAt: NOW - 60000 }, x || {});
const BOARD = { version: 1, updatedAt: NOW - 30000, paused: false, acks: {}, caps: ["delegate", "itemPause", "context", "refresh"], items: [
  it("c-blk", "blocked", { title: "가상 자료 정리", reason: "가상 원본 파일이 없어요", next: "원본 파일을 받으면 정리표를 다시 만들어요", text: "1. 가상 준비 절차 줄", summary: "가상 준비 절차" }),
  it("b-rev", "review", { title: "가상 대본 초안", summary: "가상 요약 한 줄", text: "가상 대본 본문", rev: "r7" }),
  it("k-tsk", "blocked", { title: KEY_A, project: P_GA, reason: "가상 실습 화면을 직접 열어야 해요" }),
  it("d-acc", "accepted", { title: "가상 확정한 일" })
] };
const SEED = JSON.parse(JSON.stringify(BASE_SEED));
SEED["ops.board/main"] = BOARD;
SEED["chat/s3"] = { at: new Date(NOW - 86400000).toISOString(), updatedAt: new Date(NOW - 86400000).toISOString(), project: P_GA, task: KEY_A, title: "예전 태스크 대화", turns: [{ role: "user", content: "예전 태스크 대화 질문" }, { role: "assistant", content: "예전 태스크 대화 답" }] };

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
P.on("Runtime.consoleAPICalled", e => { if (e.type === "error") logs.push(e.args.map(a => a.value || a.description || "").join(" ")); });
P.on("Runtime.exceptionThrown", e => logs.push("예외: " + (e.exceptionDetails.exception && e.exceptionDetails.exception.description || e.exceptionDetails.text)));
P.on("Fetch.requestPaused", e => {
  const u = e.request.url;
  if (/supabase(\.min)?\.js/.test(u)) P.send("Fetch.fulfillRequest", { requestId: e.requestId, responseCode: 200, responseHeaders: [{ name: "content-type", value: "text/javascript" }], body: Buffer.from(FAKE).toString("base64") }).catch(() => {});
  else if (u.startsWith(BASE)) P.send("Fetch.continueRequest", { requestId: e.requestId }).catch(() => {});
  else P.send("Fetch.failRequest", { requestId: e.requestId, errorReason: "BlockedByClient" }).catch(() => {});
});
await P.send("Page.enable"); await P.send("Runtime.enable");
await P.send("Emulation.setFocusEmulationEnabled", { enabled: true });
await P.send("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = ${JSON.stringify(SEED)}; window.confirm = function () { return true; }; window.__AI_REPLY = function () { return "추천: 원본 파일을 다시 받아 정리표를 만들기 — 꾸민 답"; };` });
async function size(width, height, mobile = false) { await P.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile }); await P.send("Emulation.setTouchEmulationEnabled", { enabled: mobile }); }
const ev = (x) => P.evaluate(x);
/* 화면 확인용 — SHOTS=폴더 를 주면 그 자리 화면을 PNG 로 남긴다(검사는 그대로) */
async function shot(name) { if (!process.env.SHOTS) return; const r = await P.send("Page.captureScreenshot", { format: "png" }); writeFileSync(join(process.env.SHOTS, name + ".png"), Buffer.from(r.data, "base64")); }
async function waitFor(expr, ms = 8000, what = expr) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`)) return; } catch (e) {} await sleep(80); }
  throw new Error("기다려도 안 됨: " + what);
}
async function home(hash) {
  await P.send("Page.navigate", { url: BASE + "/home/index.html#today" }); await sleep(250);
  await P.send("Page.navigate", { url: BASE + "/__blank" }); await sleep(150);
  await ev(`localStorage.clear(), sessionStorage.clear(), indexedDB.deleteDatabase("brainy-cache"), true`); await sleep(100);
  await P.send("Page.navigate", { url: BASE + "/home/index.html" + hash }); await sleep(200);
  await waitFor(`document.querySelector('#app .head') && !/불러오는 중/.test(document.querySelector('#app').textContent.slice(0, 600))`, 12000, "홈 화면"); await sleep(300);
}
async function hop(hash) { await ev(`(location.hash = ${JSON.stringify(hash)}, true)`); await sleep(350); }
const detail = id => `document.getElementById('ops-d-${id}')`;
async function openDetail(id) { await hop("#today/ops/" + id); await waitFor(`${detail(id)} && ${detail(id)}.querySelector('[data-act="opschat"]')`, 6000, "자세히 " + id); }
const chatBtn = id => `${detail(id)}.querySelector('[data-act="opschat"]')`;
const sheetOpen = `!document.getElementById('sheet').hidden`;
const input = () => ev(`document.getElementById('chat-input').value`);
const typeIn = v => ev(`(() => { const el = document.getElementById('chat-input'); el.focus(); el.value = ${JSON.stringify(v)}; el.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
const closeSheet = () => ev(`(() => { const b = document.querySelector('#sheet [data-act="chatclose"]'); if (!document.getElementById('sheet').hidden) b.click(); return true; })()`);
const aiReqs = () => ev(`Object.entries(JSON.parse(localStorage.getItem("__fakedb") || "{}")).filter(([p, r]) => /^ai\\//.test(p) && r.data && Array.isArray(r.data.input) && r.data.status !== "취소").map(([p, r]) => r.data)`);
const cmds = () => ev(`Object.entries(window.__fakeDocs()).filter(([p]) => p.indexOf("ops.cmd/") === 0).map(([p, r]) => Object.assign({ id: p.slice(8) }, r.data)).sort((a, b) => a.at - b.at)`);
const chats = () => ev(`Object.entries(JSON.parse(localStorage.getItem("__fakedb") || "{}")).filter(([p]) => /^chat\\//.test(p)).map(([p, r]) => Object.assign({ path: p }, r.data))`);
const setItem = (id, patch) => ev(`(() => { const b = JSON.parse(JSON.stringify(window.__fakeDocs()["ops.board/main"].data)); b.items = b.items.map(x => x.id === ${JSON.stringify(id)} ? Object.assign(x, ${JSON.stringify(patch)}, { updatedAt: Date.now() }) : x); b.updatedAt = Date.now(); window.__fakeRemoteSet("ops.board/main", b); return true; })()`);
const bar = `document.getElementById('chat-ops')`;
async function barOpen() { if (!(await ev(`${bar}.querySelector('#ops-ch-b')`))) { await ev(`${bar}.querySelector('[data-act="opschbar"]').click(), true`); await sleep(120); } await waitFor(`${bar}.querySelector('#ops-ch-b')`, 2000, "넘기기 칸 펼침"); }
async function ask(q) {
  const n = (await aiReqs()).length;
  await typeIn(q); await ev(`document.getElementById('chat-send').click(), true`);
  await waitFor(`(${JSON.stringify(n)} < Object.entries(JSON.parse(localStorage.getItem("__fakedb") || "{}")).filter(([p, r]) => /^ai\\//.test(p) && r.data && Array.isArray(r.data.input)).length)`, 5000, "요청");
  await waitFor(`document.getElementById('chat-send').getAttribute('data-act') === "chatsend" && /꾸민 답/.test(document.getElementById('msgs-in').textContent)`, 8000, "답");
  return (await aiReqs()).slice(-1)[0];
}

await test(1, "폰 390 — 막힌 업무에서 「💬 이 업무 묻기 · 정하기」 → 그 업무 대화 · 안 보냄 · 막힌 이유 · 안건 · 다음 걸음이 맨 위", async () => {
  await size(390, 844, true);
  await home("#today/ops");
  await openDetail("c-blk");
  const b = await ev(`(() => { const r = ${chatBtn("c-blk")}.getBoundingClientRect(); return { h: Math.round(r.height), hot: ${chatBtn("c-blk")}.classList.contains('ops-chatgo-hot'), inActs: !!${chatBtn("c-blk")}.closest('.ops-acts'), t: ${chatBtn("c-blk")}.textContent }; })()`);
  ok(b.h >= 44 && b.inActs && b.hot && /이 업무 묻기 · 정하기/.test(b.t), "단추(결재 칸 · 44px · 막힘 강조): " + JSON.stringify(b));
  await ev(`${chatBtn("c-blk")}.click(), true`);
  await waitFor(sheetOpen, 3000, "대화창"); await sleep(300);
  const s = await ev(`({ ctx: document.getElementById('chat-ctx').textContent, msgs: document.getElementById('msgs-in').textContent, top: document.getElementById('msgs').scrollTop, ph: document.getElementById('chat-input').placeholder,
    bar: ${bar}.hidden ? null : ${bar}.textContent, barH: Math.round(${bar}.getBoundingClientRect().height), doc: document.documentElement.scrollWidth, sheetW: document.getElementById('sheet').scrollWidth - document.getElementById('sheet').clientWidth })`);
  ok(/업무: 가상 자료 정리 · 외부 단계 보류/.test(s.ctx), "대화창 맥락 줄: " + s.ctx);
  ok(/막힌 이유\s*가상 원본 파일이 없어요/.test(s.msgs) && /안건\s*다음 단계 c-blk/.test(s.msgs) && /다음 걸음\s*원본 파일을 받으면 정리표를 다시 만들어요/.test(s.msgs), "연결된 업무 맥락: " + s.msgs.slice(0, 400));
  ok(/정한 답은 아래 「📤 정한 답 업무로 넘기기」/.test(s.msgs), "묻기와 넘기기 구분 안내 없음");
  ok(s.top === 0, "빈 업무 대화가 맨 위부터 안 보임: " + s.top);
  ok(/이 업무/.test(s.ph) || /막혔|방법|추천/.test(s.ph), "입력 칸 안내: " + s.ph);
  ok(s.bar && /정한 답 업무로 넘기기/.test(s.bar) && s.barH <= 60 && !(await ev(`${bar}.querySelector('textarea')`)), "넘기기 칸은 접힌 한 줄: " + JSON.stringify([s.bar, s.barH]));
  ok(s.doc <= 390 && s.sheetW <= 0, "가로 넘침: " + JSON.stringify([s.doc, s.sheetW]));
  ok((await aiReqs()).length === 0 && (await cmds()).length === 0, "열기만 했는데 보냄 · 명령");
  await shot("1-phone-open");
  await ev(`document.querySelector('#msgs [data-act="chatfill"]').click(), true`); await sleep(150);
  ok(/막혔/.test(await input()) && (await aiReqs()).length === 0, "칩 넣기 · 안 보냄: " + (await input()));
  await closeSheet();
  ok(await ev(`document.getElementById('chat-ops').hidden`), "대화창을 닫아도 넘기기 칸이 남음");
  await size(1280, 900);
});

await test(2, "묻기 — 지금 판 맥락 · 쓰기 도구 0 · 업무 명령 0 · 이 업무 대화로 저장 · 판이 바뀌면 새 맥락", async () => {
  await size(390, 844, true);
  await home("#today/ops");
  await openDetail("c-blk");
  await ev(`${chatBtn("c-blk")}.click(), true`); await waitFor(sheetOpen, 3000);
  const rq = await ask("어떻게 풀면 돼?");
  const sys = String(rq.input[0].content || "");
  ok(sys.includes("## 지금 같이 보는 업무") && sys.includes("- 업무: 가상 자료 정리") && /판 r1/.test(sys) && sys.includes("막힌 이유: 가상 원본 파일이 없어요") && sys.includes("다음 걸음: 원본 파일을 받으면"), "업무 맥락: " + sys.slice(sys.indexOf("## 지금 같이 보는 업무"), sys.indexOf("## 지금 같이 보는 업무") + 700));
  ok(sys.indexOf("## 지금 같이 보는 업무") < sys.indexOf("=== 데이터 ==="), "맥락이 데이터 뒤");
  ok(/앱 · 볼트에 쓰지 않고/.test(sys) && !/check_item, write_today/.test(sys), "업무 대화에 쓰기 규칙이 남음");
  ok(Array.isArray(rq.tools) && rq.tools.length === 0, "쓰기 도구가 감: " + JSON.stringify((rq.tools || []).map(t => t.name)));
  ok((await cmds()).length === 0, "묻기만 했는데 업무 명령이 감");
  await waitFor(`Object.entries(JSON.parse(localStorage.getItem("__fakedb") || "{}")).some(([p, r]) => /^chat\\//.test(p) && r.data && r.data.ops === "c-blk" && r.data.turns.length === 2)`, 5000, "업무 대화 저장");
  /* 판이 바뀜(맥이 이유를 고침) → 다음 질문 맥락은 새 값 */
  await setItem("c-blk", { reason: "가상 새 이유 — 권한이 필요해요", rev: "r2" }); await sleep(500);
  const rq2 = await ask("지금은?");
  const sys2 = String(rq2.input[0].content || "");
  ok(sys2.includes("막힌 이유: 가상 새 이유 — 권한이 필요해요") && /판 r2/.test(sys2) && !sys2.includes("가상 원본 파일이 없어요"), "판이 바뀐 뒤 맥락이 옛 값");
  ok((await cmds()).length === 0, "업무 명령이 감");
  await closeSheet();
  await size(1280, 900);
});

await test(3, "넘기기 — 칸에 넣기만 · 업무 자세히와 같은 글 · 「업무로 보내기」 한 번 = revise 하나 · 두 번 눌러도 하나", async () => {
  await size(390, 844, true);
  await home("#today/ops");
  await openDetail("c-blk");
  await ev(`${chatBtn("c-blk")}.click(), true`); await waitFor(sheetOpen, 3000);
  await ask("원본 파일 다시 받는 쪽으로 하자");
  await barOpen();
  ok(await ev(`!!${bar}.querySelector('#ops-cn-c-blk') && ${bar}.querySelector('[data-act="opscmd"][data-a="revise"]').disabled`), "빈 글인데 보내기가 켜짐");
  await ev(`${bar}.querySelector('[data-act="opschfill"][data-w="ai"]').click(), true`); await sleep(150);
  const v1 = await ev(`document.getElementById('ops-cn-c-blk').value`);
  ok(/^Brainy와 정한 것: 추천: 원본 파일을 다시 받아/.test(v1), "마지막 답 넣기: " + v1);
  await ev(`${bar}.querySelector('[data-act="opschfill"][data-w="me"]').click(), true`); await sleep(150);
  const v2 = await ev(`document.getElementById('ops-cn-c-blk').value`);
  ok(v2.startsWith(v1) && /\n정한 것: 원본 파일 다시 받는 쪽으로 하자$/.test(v2), "내 말 넣기가 덮거나 안 이음: " + v2);
  ok((await cmds()).length === 0 && (await aiReqs()).length === 1, "넣기만 했는데 보냄");
  /* 업무 자세히 「✎ 수정 지시」와 같은 쓰던 글 */
  ok(await ev(`(document.getElementById('ops-n-c-blk') || {}).value === document.getElementById('ops-cn-c-blk').value`), "업무 자세히 수정 지시 칸과 글이 다름");
  await ev(`(() => { const el = document.getElementById('ops-cn-c-blk'); el.focus(); el.value = el.value + " · 끝"; el.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
  ok(await ev(`!${bar}.querySelector('[data-act="opscmd"][data-a="revise"]').disabled`), "글이 있는데 보내기가 꺼짐");
  await ev(`document.activeElement && document.activeElement.blur(), true`); await sleep(100); await shot("3-phone-fill");
  const fit = await ev(`(() => { const s = document.getElementById('sheet').getBoundingClientRect(), c = document.querySelector('#sheet .composer2').getBoundingClientRect(), m = document.getElementById('msgs').getBoundingClientRect(), o = document.getElementById('chat-ops').getBoundingClientRect(); return { sheet: [s.top, s.bottom], comp: [c.top, c.bottom], msgs: m.height, ops: [o.top, o.bottom] }; })()`);
  ok(fit.comp[1] <= fit.sheet[1] + 1 && fit.comp[1] - fit.comp[0] >= 44 && fit.msgs >= 90, "넘기기 칸을 펴면 입력 칸이 밀려나거나 대화가 안 보임: " + JSON.stringify(fit));
  ok(/정한 답 · 지시/.test(await ev(`${bar}.textContent`)) && /확정 · 태스크 완료 · 발송 · 보안 허가가 아니에요/.test(await ev(`${bar}.textContent`)), "넘기기 범위 안내 없음");
  await ev(`(() => { const b = ${bar}.querySelector('[data-act="opscmd"][data-a="revise"]'); b.click(); b.click(); return true; })()`);
  await waitFor(`window.__fakeDocs && Object.keys(window.__fakeDocs()).some(p => p.indexOf("ops.cmd/") === 0)`, 4000, "명령 저장");
  await sleep(600);
  await ev(`(() => { const b = ${bar}.querySelector('[data-act="opscmd"][data-a="revise"]'); if (b) b.click(); return true; })()`); await sleep(400);
  const L = await cmds();
  ok(L.length === 1 && L[0].action === "revise" && L[0].itemId === "c-blk" && L[0].rev === "r1" && /^Brainy와 정한 것: /.test(L[0].note) && /정한 것: 원본 파일 다시 받는 쪽으로 하자 · 끝$/.test(L[0].note), "보낸 명령: " + JSON.stringify(L));
  ok(Object.keys(L[0]).sort().join(",") === "action,at,id,itemId,note,rev", "계약 밖 칸: " + Object.keys(L[0]).join(","));
  const t = await ev(`${bar}.textContent`);
  ok(/보냈어요|맥이 받기를 기다리는 중/.test(t) && /지시: Brainy와 정한 것/.test(t), "보낸 뒤 상태 줄: " + t.slice(-300));
  ok(await ev(`(document.getElementById('ops-cn-c-blk') || { value: "" }).value === ""`), "보낸 글이 칸에 남음");
  await shot("3-phone-sent");
  /* 업무 자세히에도 같은 보낸 명령 · 새 명령 막힘 */
  await closeSheet(); await sleep(200);
  ok(await ev(`/지시: Brainy와 정한 것/.test(${detail("c-blk")}.textContent) && ${detail("c-blk")}.querySelector('[data-act="opscmd"][data-a="revise"]').disabled`), "업무 자세히에 보낸 명령이 안 보이거나 다시 보낼 수 있음");
  await size(1280, 900);
});

await test(4, "섞임 · 판 — 업무마다 쓰던 글 · 넘길 글 따로 · 판이 바뀌면 새 판 보기 · 이전 판 글은 「지금 판에 쓰기」 뒤에만", async () => {
  await size(390, 844, true);
  await home("#today/ops");
  await openDetail("c-blk");
  await ev(`${chatBtn("c-blk")}.click(), true`); await waitFor(sheetOpen, 3000);
  await typeIn("가 업무에 쓰던 질문");
  await barOpen();
  await ev(`(() => { const el = document.getElementById('ops-cn-c-blk'); el.focus(); el.value = "가 업무 넘길 글"; el.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
  await closeSheet();
  await openDetail("b-rev");
  await ev(`${chatBtn("b-rev")}.click(), true`); await waitFor(sheetOpen, 3000); await sleep(200);
  ok((await input()) === "", "다른 업무 대화에 쓰던 질문이 섞임: " + (await input()));
  ok(/업무: 가상 대본 초안/.test(await ev(`document.getElementById('chat-ctx').textContent`)), "다른 업무로 안 바뀜");
  await barOpen();
  ok(await ev(`!document.getElementById('ops-cn-c-blk') && document.getElementById('ops-cn-b-rev').value === ""`), "다른 업무 넘기기 칸에 글이 섞임");
  await closeSheet();
  await openDetail("c-blk");
  await ev(`${chatBtn("c-blk")}.click(), true`); await waitFor(sheetOpen, 3000); await sleep(200);
  ok((await input()) === "가 업무에 쓰던 질문", "돌아왔는데 쓰던 질문이 없음: " + (await input()));
  ok(await ev(`(document.getElementById('ops-cn-c-blk') || {}).value === "가 업무 넘길 글"`), "돌아왔는데 넘길 글이 없음(쓴 글이 있으면 펼쳐 둠)");
  /* 쓰는 중 판이 바뀜 → 칸 다시 그리기를 미루고(글 · 초점 그대로), 초점을 놓으면 「새 판으로 보기」 전엔 못 보냄 */
  await ev(`document.getElementById('ops-cn-c-blk').focus(), true`);
  await setItem("c-blk", { rev: "r5", reason: "가상 판 바뀜" }); await sleep(600);
  ok(await ev(`document.activeElement && document.activeElement.id === 'ops-cn-c-blk' && document.activeElement.value === "가 업무 넘길 글"`), "쓰는 중 다시 그려 글 · 초점을 잃음");
  await ev(`document.activeElement.blur(), true`); await sleep(500);
  const st = await ev(`({ t: ${bar}.textContent, off: ${bar}.querySelector('[data-act="opscmd"][data-a="revise"]').disabled })`);
  ok(/판이 바뀌었어요\(r1 → r5\)/.test(st.t) && st.off, "판이 바뀌었는데 그대로 보낼 수 있음: " + JSON.stringify(st));
  await ev(`${bar}.querySelector('[data-act="opsseen"]').click(), true`); await sleep(300);
  const st2 = await ev(`({ t: ${bar}.textContent, off: ${bar}.querySelector('[data-act="opscmd"][data-a="revise"]').disabled, re: !!${bar}.querySelector('[data-act="opsrebase"]') })`);
  ok(st2.off && st2.re && /이전 판\(r1\)을 보며 썼어요/.test(st2.t), "이전 판 글을 「지금 판에 쓰기」 없이 보낼 수 있음: " + JSON.stringify(st2));
  await ev(`${bar}.querySelector('[data-act="opsrebase"]').click(), true`); await sleep(300);
  ok(await ev(`!${bar}.querySelector('[data-act="opscmd"][data-a="revise"]').disabled`), "「지금 판에 쓰기」 뒤에도 못 보냄");
  ok((await cmds()).length === 0 && (await aiReqs()).length === 0, "오가는 동안 보냄");
  await closeSheet();
  await size(1280, 900);
});

await test(5, "원래 태스크 대화 — 짝 태스크의 지난 대화를 이어 열고 맥락에 태스크 + 업무", async () => {
  await size(390, 844, true);
  await home("#today/ops");
  await openDetail("k-tsk");
  await ev(`${chatBtn("k-tsk")}.click(), true`); await waitFor(sheetOpen, 3000); await sleep(300);
  const m = await ev(`document.getElementById('msgs-in').textContent`);
  ok(/예전 태스크 대화 답/.test(m), "짝 태스크의 지난 대화가 안 이어짐: " + m.slice(0, 300));
  ok(/업무: 강의 실습 마치기 Part 3/.test(await ev(`document.getElementById('chat-ctx').textContent`)), "업무 맥락 줄");
  await barOpen();
  ok(await ev(`!!document.getElementById('ops-cn-k-tsk')`), "넘기기 칸이 이 업무가 아님");
  const rq = await ask("이어서 뭐 하면 돼?");
  const sys = String(rq.input[0].content || "");
  ok(sys.includes("## 지금 같이 보는 일") && sys.includes("- 일: " + KEY_A) && sys.includes("## 지금 같이 보는 업무") && sys.includes("막힌 이유: 가상 실습 화면을 직접 열어야 해요"), "태스크 + 업무 맥락");
  ok(rq.input.some(x => x.content === "예전 태스크 대화 질문"), "지난 대화가 이어 보내지지 않음");
  const saved = (await chats()).filter(c => c.path === "chat/s3")[0];
  ok(saved && saved.ops === "k-tsk" && saved.task === KEY_A && saved.turns.length === 4, "원래 태스크 대화에 이어 저장되지 않음: " + JSON.stringify(saved && { ops: saved.ops, task: saved.task, n: saved.turns.length }));
  ok((await chats()).length === 1, "대화가 따로 하나 더 생김");
  await closeSheet();
  await size(1280, 900);
});

await test(6, "답 받는 중 다른 업무로 안 바뀜 · 확정한 업무는 넘기지 않음 · 컴퓨터 1280 옆 칸", async () => {
  await size(1280, 900);
  await home("#today/ops");
  await ev(`localStorage.setItem("__ai_delay", "2000"), true`);
  await openDetail("c-blk");
  await ev(`${chatBtn("c-blk")}.click(), true`); await waitFor(sheetOpen, 3000);
  await typeIn("느린 질문"); await ev(`document.getElementById('chat-send').click(), true`);
  await waitFor(`document.getElementById('chat-send').getAttribute('data-act') === "chatstop"`, 3000, "답 받는 중");
  await openDetail("b-rev");
  await ev(`${chatBtn("b-rev")}.click(), true`); await sleep(300);
  ok(/업무: 가상 자료 정리/.test(await ev(`document.getElementById('chat-ctx').textContent`)) && /답을 받는 중이라/.test(await ev(`document.getElementById('msgs-in').textContent`)), "답 받는 중에 다른 업무로 바뀜");
  await waitFor(`document.getElementById('chat-send').getAttribute('data-act') === "chatsend"`, 6000, "답 끝");
  await ev(`localStorage.removeItem("__ai_delay"), true`);
  /* 컴퓨터 — 옆 칸 대화창과 자세히가 같이 보이고 넘기기 칸은 대화창 안 */
  const lay = await ev(`(() => { const s = document.getElementById('sheet').getBoundingClientRect(), d = ${detail("b-rev")}.getBoundingClientRect(), b = document.getElementById('chat-ops').getBoundingClientRect(); return { dock: document.documentElement.classList.contains('chat-dock'), overlap: d.right > s.left + 1, inSheet: b.left >= s.left && b.right <= s.right && b.bottom <= s.bottom + 1 }; })()`);
  ok(lay.dock && !lay.overlap && lay.inSheet, "컴퓨터 옆 칸 배치: " + JSON.stringify(lay));
  await barOpen(); await shot("6-desktop");
  /* 확정한 업무 — 묻기는 되고 넘기기는 안 함 */
  await openDetail("d-acc");
  await ev(`${chatBtn("d-acc")}.click(), true`); await sleep(300);
  await barOpen();
  ok(/확정한 결과라 더 넘기지 않아요/.test(await ev(`${bar}.textContent`)) && !(await ev(`${bar}.querySelector('[data-act="opscmd"]')`)), "확정한 업무를 넘길 수 있음");
  ok((await cmds()).length === 0, "업무 명령이 감");
  await closeSheet();
});

P.close(); chrome.close(); server.close();
summary();
