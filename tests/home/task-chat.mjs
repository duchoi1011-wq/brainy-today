#!/usr/bin/env node
/* Brainy 홈 업무 카드 한눈에 · 「이 일 AI와 대화」 (2026-12-18 동욱 「미완 · 끝낸 칸 · 진행 사이 거대 공백 · 원문 링크 노출 · 중복 줄 · 업무를 열면 프로젝트 목표 → 이 일의 목적 → 바로 할 일 · 진척 · 이 일 AI와 대화」)
   돌리기: python3 build.py && node tests/home/task-chat.mjs        (한 가지만: node tests/home/task-chat.mjs 3)
   0 은 브라우저 없이 원본(src)만 — node tests/home/task-chat.mjs 0
   0 순수 함수 · 원본 — 바로 할 일과 기준 잇기(내용이 같을 때만 · 「중단」/「재개」 · CH2/CH3 안 이음) · 링크는 이름만 · 접힌 칸 높이 규칙 · 열기만 하고 안 보냄
   1 폰 390 — 펼친 업무 순서(프로젝트 목표 → 이 일의 목적 → 바로 할 일 → 진척 → 💬 대화 → 남은 기준) · 접힌 「끝낸 칸」 둘레 큰 빈칸 없음 · 가로 넘침 없음
   2 「이 일 AI와 대화」 — 대화창이 그 일로 열림 · 아무것도 안 보냄 · 맥락 칸(목표 · 목적 · 바로 할 일 · 진척)이 맨 위부터 보임 · 칩은 입력 칸에 넣기만
   3 쓰던 글 — 볼트 대화에서 쓰던 글과 이 일 대화에서 쓰던 글이 섞이지 않고 돌아오면 그대로
   4 보내면 — 고른 AI(엔진) 그대로 · 맥락에 프로젝트 · 이 일 · 남은 기준 · 바로 할 일 · 저장된 대화는 이 일(task)
   5 답 받는 중 — 다른 일 단추를 눌러도 대화가 안 바뀜(알림) · 「새 대화」를 눌러도 멈춘 답은 원래 대화에만 저장 */
import http from "node:http";
import vm from "node:vm";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const ONLY = process.argv[2] || "";
const ok = (c, m) => { if (!c) throw new Error(m); };
const results = [];
const logs = [];
async function test(no, name, fn) {
  if (ONLY && ONLY !== String(no)) return;
  logs.length = 0;
  try { await fn(); if (logs.length) throw new Error("콘솔 오류: " + logs.slice(0, 4).join(" / ")); results.push([no, "통과"]); console.log(`✓ ${no}. ${name}`); }
  catch (e) { results.push([no, "실패"]); console.log(`✗ ${no}. ${name}\n   ${e.message}${logs.length ? "\n   콘솔: " + logs.slice(0, 5).join(" / ") : ""}`); }
}

/* ---------- 0 원본만 ---------- */
const MAP = readFileSync(join(ROOT, "src", "home-map.js"), "utf8");
const CSS = readFileSync(join(ROOT, "src", "home-map.css"), "utf8");
const HOME = readFileSync(join(ROOT, "src", "brainy-home.html"), "utf8");
const COMMON = readFileSync(join(ROOT, "src", "common.js"), "utf8");
function fnSrc(src, name) {
  const i = src.indexOf("function " + name + "(");
  if (i < 0) throw new Error("함수 없음: " + name);
  let d = 0, j = src.indexOf("{", i);
  for (; j < src.length; j++) { if (src[j] === "{") d++; else if (src[j] === "}" && --d === 0) break; }
  return src.slice(i, j + 1);
}
await test(0, "순수 함수 · 원본 — 같은 내용만 잇기 · 링크 이름만 · 접힌 칸 규칙 · 열기만", async () => {
  const ctx = { URL };
  vm.createContext(ctx);
  vm.runInContext([
    fnSrc(COMMON, "esc"), fnSrc(HOME, "noT"),
    fnSrc(MAP, "normTx"), fnSrc(MAP, "critMatch"),
    (MAP.match(/var RICH_RE = .*;\n/) || [""])[0], fnSrc(MAP, "urlHost"), fnSrc(MAP, "richTx"), fnSrc(MAP, "plainTx"),
    "this.R = { critMatch, richTx, plainTx };"].join("\n"), ctx);
  const { critMatch, richTx, plainTx } = ctx.R;
  const C = (...ts) => ts.map((t, i) => ({ t, done: false, box: i }));
  /* 내용이 같으면(원문 그대로 · 띄어쓰기 · 마크다운만 다름) 그 칸 */
  let cs = C("CH1 실습", "CH2 실습 칸 열기", "CH3 확인 문제");
  ok(critMatch("CH2 실습 칸 열기", cs) === cs[1], "원문 그대로");
  cs = C("`~/demo/folder` 새 창에서 목록 확인", "다른 일");
  ok(critMatch("~/demo/folder 새 창에서  목록 확인", cs) === cs[0], "마크다운 · 띄어쓰기만 다름");
  /* 닮기만 하면 잇지 않음 — 반대말 · 다른 숫자 · 풀어 쓴 글(캡처 예) */
  cs = C("편집 작업 중단 알리기", "편집 작업 재개 알리기");
  ok(critMatch("편집 작업 재개하기 알리기", cs) === null, "「중단」/「재개」를 닮음으로 이음");
  ok(critMatch("편집 작업 재개 알리기", cs) === cs[1], "같은 글은 그 칸");
  cs = C("CH2 실습 칸 열기", "CH3 실습 칸 열기");
  ok(critMatch("CH4 실습 칸 열기", cs) === null, "다른 숫자를 이음");
  cs = C("예시 노트북을 켠 뒤 `~/demo/folder` 새 창에서 예시 도구·예시 목록 확인");
  ok(critMatch("예시 노트북을 켠 뒤 ~/demo/folder 새 창을 열고 예시 도구와 예시 목록(sample_list)이 메뉴에 보이는지 확인하기.", cs) === null, "풀어 쓴 다음 걸음을 기준 칸에 이음");
  /* 같은 내용이 둘이면 원문까지 같은 첫 칸, 아니면 안 이음 · 끝낸 칸은 안 봄 */
  cs = C("세트 하나 만들기", "세트  하나 만들기");
  ok(critMatch("세트 하나 만들기", cs) === cs[0], "원문이 같은 첫 칸");
  ok(critMatch("세트하나만들기", cs) === null, "같은 내용 둘인데 이음");
  cs = C("끝낸 일"); cs[0].done = true;
  ok(critMatch("끝낸 일", cs) === null, "끝낸 칸에 이음");
  /* 링크 — 주소를 글로 늘어놓지 않음 */
  const r1 = richTx("진행 [예시 비교 시안](https://demo.example.net/page.html#p=abc&s=direct)에 새 판 저장");
  ok(/<a href="https:\/\/demo\.example\.net\/page\.html#p=abc&amp;s=direct" target="_blank" rel="noopener noreferrer">예시 비교 시안<\/a>/.test(r1), "마크다운 링크: " + r1);
  ok(!/\]\(|demo\.example\.net|https?:/.test(r1.replace(/href="[^"]*"/g, "")), "주소가 글로 보임: " + r1);
  const r2 = richTx("결과 https://www.example.com/a/b?c=1. 끝");
  ok(/>example\.com<\/a>\. 끝$/.test(r2), "맨 주소는 사이트 이름만 · 끝 마침표는 글로: " + r2);
  ok(!/<a/.test(richTx("[나쁜](javascript:alert(1)) <b>x</b>")) && /&lt;b&gt;/.test(richTx("<b>x</b>")), "http(s) 아닌 링크 · 꺾쇠");
  ok(/<code>~\/demo\/folder<\/code>/.test(richTx("`~/demo/folder` 열기")), "코드");
  const r3 = richTx("앞글 [아주 긴 링크 이름입니다](https://example.com/x) 뒤글", 8);
  ok(r3 === '앞글 <a href="https://example.com/x" target="_blank" rel="noopener noreferrer">아주 </a>…' || /…$/.test(r3) && !/example\.com\/x"[^>]*>[^<]{6,}/.test(r3), "보이는 글 기준 자르기: " + r3);
  ok(plainTx("[시안](https://a.example/x) 확인") === "시안 (https://a.example/x) 확인", "대화 맥락엔 이름 + 주소");
  /* 접힌 칸 — 속(.fbody)은 display: none 으로 레이아웃에서 통째로 빠지고, 펼친 속은 보통 흐름(block). 0fr/1fr · 높이 0 · size 담기 · visibility 덧댐이 남지 않음 */
  ok(/\n\.fbody \{ display: none; \}/.test(HOME), "접힌 속이 레이아웃에서 안 빠짐");
  ok(/\.fold\.open > \.fbody, \.crow\.open > \.fbody, \.tk\.tk-c\.open > \.fbody \{ display: block; \}/.test(HOME), "펼친 속 단순 흐름(접기 · 오늘 체크 줄 · 업무 줄)");
  const FOLD_CSS = (HOME.match(/<style>[\s\S]*?<\/style>/g) || []).join("\n") + "\n" + CSS + "\n" + readFileSync(join(ROOT, "src", "home-day.css"), "utf8");
  ok(!/grid-template-rows: [01]fr|contain: size|max-height: 0|--fold-t|\.fbody[^{}]*\{[^}]*visibility/.test(FOLD_CSS), "옛 접기 덧댐(0fr/1fr · 높이 0 · size 담기 · visibility)이 남음");
  ok(/"✓ 끝낸 칸 " \+ dn\.length \+ "개"/.test(MAP) && !/펼쳐서 확인 · 해제/.test(MAP), "끝낸 칸 머리에 펼치기와 겹치는 안내");
  ok(/class="card fcard">' \+ foldHtml\("tdCD"/.test(MAP) && /class="card fcard holdbox" id="today-hold"/.test(MAP), "오늘 C·D · 보류 접기 카드 얇은 여백");
  const TODAY = readFileSync(join(ROOT, "src/home-today.js"), "utf8"), T3 = readFileSync(join(ROOT, "src/home-t3.js"), "utf8");
  ok(/class="card fcard">' \+ foldHtml\("tdBrief"/.test(TODAY) && /class="card fcard">' \+ foldHtml\("tdNote"/.test(TODAY) && /class="card fcard">' \+ foldHtml\("t3pick"/.test(T3) && /class="card fcard">' \+ foldHtml\("wTodayTw"/.test(MAP), "단독 접기 카드(브리핑 · 기록 · t3pick · 오늘 태스크)도 fcard");
  /* 한눈에 순서 · 대화 단추 자리(긴 기준 목록 위) */
  const tb = fnSrc(MAP, "taskBrief");
  const at = s => tb.indexOf(s);
  ok(at('"프로젝트 목표"') < at('"이 일의 목적"') && at('"이 일의 목적"') < at('"▶ 바로 할 일"') && at('"▶ 바로 할 일"') < at('"진척"') && at('"진척"') < at("taskChatBtn(t)") && at("taskChatBtn(t)") < at('"남은 기준"'), "한눈에 순서");
  ok(/taskBrief\(t, ta, \{ chat: true \}\)/.test(fnSrc(MAP, "taskRow")), "업무 줄에 대화 단추");
  /* 열기만 — 이 일 대화 · 칩 넣기는 보내지 않는다 */
  ok(!/sendChat|chatQuick/.test(fnSrc(HOME, "openTaskChat")), "이 일 대화를 열면서 보냄");
  ok(/act === "chatfill"\) \{[^\n]*\}/.test(HOME) && !/act === "chatfill"\) \{[^\n]*sendChat/.test(HOME), "칩 넣기가 보냄");
  ok(/S\.chat\.task \? "\\n" \+ taskChatCtx\(S\.chat\.task\)/.test(fnSrc(HOME, "chatRules")), "맥락은 데이터 자르기(200000) 앞에");
  ok(/saveChat\(c\)/.test(fnSrc(HOME, "sendChat")) && /if \(S\.chat !== c\) return;/.test(fnSrc(HOME, "sendChat")), "답은 물은 대화에만");
});
if (ONLY === "0") { summary(); }

/* ---------- 1~5 실제 조립한 홈 (머리 없는 Chrome + 가짜 Supabase · 맥 AI 흉내) ---------- */
const { launch, openPage, sleep } = await import("../px/cdp.mjs");
const { SEED: BASE_SEED } = await import("./fixtures.mjs");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const KEY_A = "강의 실습 마치기 Part 3", KEY_C = "광고 세트 만들기", P_GA = "가 프로젝트 큰 방향";
const LONG = "끝낸 칸 원문이 아주 길어서 폰에서 여러 줄로 감기는 완료 기준 — 이 칸들이 접혀 있을 때 둘레에 큰 빈칸이 생기면 안 된다 ";
const SEED = JSON.parse(JSON.stringify(BASE_SEED));
SEED["config/engine-default"] = { engine: "gpt" };   /* 고른 AI 를 그대로 쓰는지 — 기본(Claude)이 아닌 값 */
SEED["pw.data/main"] = { ...BASE_SEED["pw.data/main"], projects: [{ name: P_GA, about: "개요 글", deliverable: "큰 방향 산출물" }], tasks: [
  { ...BASE_SEED["pw.data/main"].tasks[0], why: "", crit: [{ t: "세트 하나 만들기", done: false, box: 0, sub: false }] },
  { ...BASE_SEED["pw.data/main"].tasks[1], next: "", why: "꾸민 이유 — 강의 3부를 실습으로 끝내야 다음 과정을 열 수 있다",
    log: [`[2026-12-16] 진행 | [예시 비교 시안](https://demo.example.net/page.html#p=abc&s=direct)에 새 판 저장`],
    crit: [0, 1, 2, 3].map(i => ({ t: LONG + (i + 1), done: true, box: 10 + i, sub: false })).concat([
      { t: "CH2 실습 칸 열기", done: false, box: 1, sub: false }, { t: "CH3 확인 문제", done: false, box: 2, sub: false }]) }] };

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
await P.send("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = ${JSON.stringify(SEED)}; window.confirm = function () { return true; }; window.__AI_REPLY = function () { return "확인했어요 — 꾸민 답"; };` });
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
const row = k => `[...document.querySelectorAll('.tk.tk-c')].find(t => t.getAttribute('data-k') === ${JSON.stringify(k)})`;
async function openRow(k) {
  await waitFor(`${row(k)}`, 6000, "줄 " + k);
  if (!(await ev(`${row(k)}.classList.contains('open')`))) await ev(`(() => { const b = document.querySelector('.tk-h[data-k=${JSON.stringify(k)}]'); b.scrollIntoView({ block: "center" }); b.click(); return true; })()`);
  await waitFor(`${row(k)}.classList.contains('open')`, 3000, "열림 " + k);
  await waitFor(`/꾸민 이유|설명이 아직 없어요/.test((${row(k)}.querySelector('.tk-brief') || {}).textContent || "")`, 5000, "작업실 기록 " + k);
}
/* 대화 요청만(input 이 대화 배열) — 홈이 저절로 보내는 결산(dayEndAuto · input 글 한 덩이) 같은 요청은 빼고 본다 */
const aiReqs = () => ev(`Object.entries(JSON.parse(localStorage.getItem("__fakedb") || "{}")).filter(([p, r]) => /^ai\\//.test(p) && r.data && Array.isArray(r.data.input)).map(([p, r]) => r.data)`);
const sheetOpen = `!document.getElementById('sheet').hidden`;
const input = () => ev(`document.getElementById('chat-input').value`);
const typeIn = v => ev(`(() => { const el = document.getElementById('chat-input'); el.focus(); el.value = ${JSON.stringify(v)}; el.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
const chatBtn = k => `${row(k)}.querySelector('[data-act="taskchat"]')`;
const closeSheet = () => ev(`(() => { const b = document.querySelector('#sheet [data-act="chatclose"]'); if (!document.getElementById('sheet').hidden) b.click(); return true; })()`);

await test(1, "폰 390 — 업무 순서 · 대화 단추는 긴 기준 위 · 접힌 끝낸 칸 둘레 빈칸 없음", async () => {
  await size(390, 844, true);
  await home("#work/tasks");
  await openRow(KEY_A);
  const o = await ev(`(() => {
    const R = ${row(KEY_A)}, B = R.querySelector('.tk-brief'), ks = [...B.querySelectorAll(':scope > .tb-r > .tb-k')].map(x => x.textContent.trim());
    const kids = [...B.children], ci = kids.findIndex(x => x.classList.contains('tk-chat')), ri = kids.findIndex(x => x.classList.contains('tb-crit'));
    const rows = kids.filter(x => x.matches('.tb-r, .tk-chat')).map(x => x.getBoundingClientRect());
    const gaps = rows.slice(1).map((r, i) => Math.round(r.top - rows[i].bottom));
    const dn = R.querySelector('.tb-dn'), dh = dn.querySelector('.fhead').getBoundingClientRect(), db = dn.getBoundingClientRect();
    const crit = B.querySelector('.tb-crit .tb-cl').getBoundingClientRect(), after = R.querySelector('.tb-go') || B;
    const belowDn = Math.round((after === B ? B.getBoundingClientRect().bottom : after.getBoundingClientRect().top) - db.bottom);
    return { ks, ci, ri, gaps, dn: Math.round(db.height), dh: Math.round(dh.height), aboveDn: Math.round(dh.top - crit.bottom), belowDn, next: B.querySelector('.tb-next').textContent, prog: B.querySelector('.tb-prog').textContent, progHtml: B.querySelector('.tb-prog').innerHTML, doc: document.documentElement.scrollWidth };
  })()`);
  ok(o.ks.join("|") === "프로젝트 목표|이 일의 목적|▶ 바로 할 일|진척|남은 기준", "순서: " + o.ks.join("|"));
  ok(o.ci > 0 && o.ci < o.ri, "대화 단추가 남은 기준 위가 아님: " + o.ci + " / " + o.ri);
  ok(o.gaps.every(g => g < 40), "줄 사이 큰 빈칸: " + o.gaps.join(","));
  ok(o.dh >= 44 && o.dn - o.dh <= 2 && o.aboveDn < 16 && o.belowDn < 16, "접힌 끝낸 칸 둘레 빈칸: " + JSON.stringify(o));
  ok(/2\. CH2 실습 칸 열기|5\. CH2 실습 칸 열기/.test(o.next) && /남은 첫 완료 기준/.test(o.next), "바로 할 일(기준 원문 + 번호): " + o.next);
  ok(/진행 · 완료 기준 4\/6/.test(o.prog) && !/진행 · \d+\/\d+ 진행/.test(o.prog), "진척 · 상태 말 되풀이: " + o.prog);
  ok(/>예시 비교 시안<\/a>/.test(o.progHtml) && !/\]\(https?:/.test(o.progHtml) && !/https?:\/\//.test(o.prog), "원문 링크 노출: " + o.prog);
  ok(o.doc <= 390, "가로 넘침: " + o.doc);
  /* 끝낸 칸 펼치면 원문 그대로(글 길이만큼) · 접으면 처음 높이로 */
  const dnH = () => ev(`Math.round(${row(KEY_A)}.querySelector('.tb-dn').getBoundingClientRect().height)`);
  await ev(`${row(KEY_A)}.querySelector('.tb-dn .fhead').click(), true`); await sleep(150);
  const open = await ev(`(() => { const d = ${row(KEY_A)}.querySelector('.tb-dn'), f = d.querySelector('.fbody'), r = d.getBoundingClientRect(), b = f.getBoundingClientRect(); return { h: Math.round(r.height), body: Math.round(b.height), tail: Math.round(r.bottom - b.bottom), disp: getComputedStyle(f).display, t: d.textContent }; })()`);
  ok(open.disp === "block" && open.h > 120 && open.tail <= 1 && open.t.includes("폰에서 여러 줄로 감기는 완료 기준") && open.t.includes("4."), "펼친 끝낸 칸(원문 · 번호 · 글 길이만큼): " + JSON.stringify({ ...open, t: undefined }));
  await ev(`${row(KEY_A)}.querySelector('.tb-dn .fhead').click(), true`); await sleep(150);
  ok((await dnH()) === o.dn, "다시 접은 높이가 처음과 다름: " + (await dnH()) + " / " + o.dn);
  ok(await ev(`(() => { const d = ${row(KEY_A)}.querySelector('.tb-dn'); return getComputedStyle(d.querySelector('.fbody')).display === "none" && d.querySelector('.fhead').getAttribute('aria-expanded') === "false"; })()`), "접힌 속이 레이아웃에 남음");
  /* 속 글 길이 · 앞뒤 내용이 달라도 접힌 높이는 머리줄 그대로 */
  const same = await ev(`(() => { const d = ${row(KEY_A)}.querySelector('.tb-dn'), fin = d.querySelector('.fin'), keep = fin.innerHTML, prev = d.previousElementSibling, ph = prev ? prev.innerHTML : "", hs = [];
    fin.innerHTML = keep.repeat(6); hs.push(Math.round(d.getBoundingClientRect().height));
    fin.innerHTML = ""; hs.push(Math.round(d.getBoundingClientRect().height));
    if (prev) { prev.innerHTML = ph + ph + ph; hs.push(Math.round(d.getBoundingClientRect().height)); prev.innerHTML = ph; }
    fin.innerHTML = keep; return hs; })()`);
  ok(same.every(h => h === o.dn), "속 글 · 앞 내용에 따라 접힌 높이가 바뀜: " + same.join(",") + " / " + o.dn);
  /* 오늘 탭 — 접기 하나만 담은 카드(C·D · 보류)는 머리줄 + 얇은 여백, 접기 머리는 44px · A·B 태스크는 ☀️ 추천 탭(2026-12-23 안쪽 탭) */
  await home("#today/pick");
  const td = await ev(`(() => ({ cards: [...document.querySelectorAll('.card.fcard')].filter(c => c.querySelector(':scope > .fold:not(.open)')).map(c => [Math.round(c.getBoundingClientRect().height), Math.round(c.querySelector(':scope > .fold > .fhead').getBoundingClientRect().height)]),
    heads: [...document.querySelectorAll('.fold.flat > .fhead')].filter(x => x.offsetParent).map(x => Math.round(x.getBoundingClientRect().height)), doc: document.documentElement.scrollWidth }))()`);
  ok(td.cards.length >= 1 && td.cards.every(([c, h]) => h >= 44 && c >= 46 && c <= 52), "오늘 접힌 카드 겉 높이(46~52): " + JSON.stringify(td.cards));
  ok(td.heads.every(h => h >= 44), "오늘 접기 머리 터치 44px: " + td.heads.join(","));
  ok(td.doc <= 390, "오늘 가로 넘침: " + td.doc);
  await size(1280, 900);
});

await test(2, "이 일 AI와 대화 — 그 일로 열림 · 안 보냄 · 맥락이 맨 위부터 · 칩은 넣기만", async () => {
  await size(390, 844, true);
  await home("#work/tasks");
  await openRow(KEY_A);
  await ev(`${chatBtn(KEY_A)}.click(), true`);
  await waitFor(sheetOpen, 3000, "대화창");
  await sleep(300);
  const s = await ev(`({ ctx: document.getElementById('chat-ctx').textContent, msgs: document.getElementById('msgs-in').textContent, top: document.getElementById('msgs').scrollTop, ph: document.getElementById('chat-input').placeholder, eng: document.getElementById('home-ai-engine').textContent })`);
  ok(s.ctx.includes(KEY_A) && s.ctx.includes(P_GA), "대화창 맥락 줄: " + s.ctx);
  ok(/프로젝트 목표\s*「가 프로젝트 큰 방향」 큰 방향 산출물/.test(s.msgs) && /목적\s*꾸민 이유/.test(s.msgs) && /바로 할 일\s*CH2 실습 칸 열기/.test(s.msgs) && /진척\s*완료 기준 4\/6 · 남은 2개/.test(s.msgs), "연결된 맥락: " + s.msgs);
  ok(s.top === 0, "빈 일 대화가 맨 위부터 안 보임: " + s.top);
  ok(/이 일에 대해/.test(s.ph) || s.ph === "바로 할 일, 지금 어떻게 시작하면 돼?", "입력 칸 안내(또는 이 일의 다음 말 미리 보기 — 12-24 ghost-suggest.js): " + s.ph);
  ok((await aiReqs()).length === 0, "열기만 했는데 보냄");
  ok(/GPT|Claude/.test(s.eng), "답할 AI 줄이 없음: " + s.eng);
  await ev(`document.querySelector('#msgs [data-act="chatfill"]').click(), true`); await sleep(200);
  ok(/바로 할 일, 지금 어떻게 시작하면 돼\?/.test(await input()), "칩이 입력 칸에 안 들어감");
  ok((await aiReqs()).length === 0, "칩을 누르자 보냄");
  /* 키보드가 올라온 동안엔 답할 AI · 모델 줄이 입력 칸을 가리지 않게 접힘 */
  await ev(`document.getElementById('sheet').classList.add('kb'), true`);
  ok(await ev(`getComputedStyle(document.getElementById('home-ai-engine')).display === "none"`), "키보드 위 AI 줄");
  await ev(`document.getElementById('sheet').classList.remove('kb'), true`);
  await closeSheet();
  await size(1280, 900);
});

await test(3, "쓰던 글 — 볼트 대화 · 이 일 대화가 섞이지 않고 돌아오면 그대로", async () => {
  await home("#work/tasks");
  await ev(`document.getElementById('fab').click(), true`); await waitFor(sheetOpen, 3000, "볼트 대화");
  await typeIn("볼트 대화에 쓰던 글");
  await closeSheet();
  await openRow(KEY_A);
  await ev(`${chatBtn(KEY_A)}.click(), true`); await waitFor(sheetOpen, 3000);
  ok((await input()) === "", "이 일 대화에 다른 대화의 글이 섞임: " + (await input()));
  await typeIn("이 일에 쓰던 글");
  await closeSheet();
  await openRow(KEY_C);
  await ev(`${chatBtn(KEY_C)}.click(), true`); await waitFor(sheetOpen, 3000);
  ok((await input()) === "", "다른 일 대화에 글이 섞임: " + (await input()));
  ok(await ev(`document.getElementById('chat-ctx').textContent.includes(${JSON.stringify(KEY_C)})`), "다른 일로 안 바뀜");
  await closeSheet();
  await ev(`${chatBtn(KEY_A)}.click(), true`); await waitFor(sheetOpen, 3000);
  ok((await input()) === "이 일에 쓰던 글", "돌아왔는데 쓰던 글이 없음: " + (await input()));
  await closeSheet();
  await ev(`document.getElementById('fab').click(), true`); await waitFor(sheetOpen, 3000);
  ok((await input()) === "볼트 대화에 쓰던 글", "볼트 대화 글이 없어짐: " + (await input()));
  ok((await aiReqs()).length === 0, "오가는 동안 보냄");
  await closeSheet();
});

await test(4, "보내면 — 고른 AI 그대로 · 맥락(프로젝트 · 이 일 · 남은 기준 · 바로 할 일) · 이 일 대화로 저장", async () => {
  await home("#work/tasks");
  await openRow(KEY_A);
  await ev(`${chatBtn(KEY_A)}.click(), true`); await waitFor(sheetOpen, 3000);
  await typeIn("남은 기준 순서 알려 줘");
  await ev(`document.getElementById('chat-send').click(), true`);
  await waitFor(`/꾸민 답/.test(document.getElementById('msgs-in').textContent)`, 8000, "답");
  const rq = (await aiReqs()).filter(r => r && r.status !== "취소");
  ok(rq.length === 1, "보낸 수: " + rq.length);
  const sys = String((rq[0].input || [])[0] && rq[0].input[0].content || "");
  ok(rq[0].engine === "gpt", "고른 AI 대신 다른 엔진: " + rq[0].engine);
  ok(sys.includes("## 지금 같이 보는 일") && sys.includes("- 일: " + KEY_A) && sys.includes("목표: 큰 방향 산출물") && sys.includes("- 이 일의 목적: 꾸민 이유") && /바로 할 일: CH2 실습 칸 열기/.test(sys) && sys.includes("- [ ] CH3 확인 문제") && sys.includes("완료 기준 4/6"), "맥락: " + sys.slice(sys.indexOf("## 지금 같이 보는 일"), sys.indexOf("## 지금 같이 보는 일") + 900));
  ok(sys.indexOf("## 지금 같이 보는 일") < sys.indexOf("=== 데이터 ==="), "맥락이 데이터 뒤(잘릴 수 있음)");
  ok(String(rq[0].input[rq[0].input.length - 1].content) === "남은 기준 순서 알려 줘", "질문");
  await waitFor(`Object.entries(JSON.parse(localStorage.getItem("__fakedb") || "{}")).some(([p, r]) => /^chat\\//.test(p) && r.data && r.data.task === ${JSON.stringify(KEY_A)} && r.data.turns.length === 2)`, 5000, "이 일 대화 저장");
  await closeSheet();
});

await test(5, "답 받는 중 — 다른 일 단추로 안 바뀜 · 새 대화 눌러도 멈춘 답은 원래 대화에만", async () => {
  await home("#work/tasks");
  await ev(`localStorage.setItem("__ai_delay", "2500"), true`);
  await openRow(KEY_A);
  await ev(`${chatBtn(KEY_A)}.click(), true`); await waitFor(sheetOpen, 3000);
  await ev(`document.querySelector('#sheet [data-act="chatnew"]').click(), true`);
  await typeIn("느린 질문");
  await ev(`document.getElementById('chat-send').click(), true`);
  await waitFor(`document.getElementById('chat-send').getAttribute('data-act') === "chatstop"`, 3000, "답 받는 중");
  await closeSheet();
  await openRow(KEY_C);
  await ev(`${chatBtn(KEY_C)}.click(), true`); await waitFor(sheetOpen, 3000);
  ok(await ev(`document.getElementById('chat-ctx').textContent.includes(${JSON.stringify(KEY_A)})`), "답 받는 중에 다른 일로 바뀜");
  ok(await ev(`/답을 받는 중이라/.test(document.getElementById('msgs-in').textContent)`), "알림 없음");
  /* 새 대화 — 멈추고 새로. 멈춘 질문은 원래(이 일) 대화에만 */
  await ev(`document.querySelector('#sheet [data-act="chatnew"]').click(), true`);
  await sleep(3200);
  const chats = await ev(`Object.entries(JSON.parse(localStorage.getItem("__fakedb") || "{}")).filter(([p]) => /^chat\\//.test(p)).map(([p, r]) => r.data)`);
  const slow = chats.filter(c => (c.turns || []).some(t => t.content === "느린 질문"));
  ok(slow.length === 1 && slow[0].task === KEY_A, "멈춘 대화 저장: " + JSON.stringify(slow.map(c => c.task)));
  ok(await ev(`!/느린 질문|꾸민 답/.test(document.getElementById('msgs-in').textContent)`), "새 대화에 앞 대화가 섞임");
  ok(await ev(`document.getElementById('chat-ctx').textContent.includes(${JSON.stringify(KEY_A)})`), "새 대화가 이 일을 잃음");
  await ev(`localStorage.removeItem("__ai_delay"), true`);
  await closeSheet();
});

P.close(); chrome.close(); server.close();
summary();
function summary() {
  const bad = results.filter(r => r[1] !== "통과");
  console.log(`\n${results.length - bad.length}/${results.length} 통과`);
  process.exit(bad.length ? 1 : 0);
}
