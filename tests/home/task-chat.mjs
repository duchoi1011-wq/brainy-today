#!/usr/bin/env node
/* Brainy 홈 업무 카드 한눈에 · 「이 일 AI와 대화」 (2026-12-18 동욱 「미완 · 끝낸 칸 · 진행 사이 거대 공백 · 원문 링크 노출 · 중복 줄 · 업무를 열면 프로젝트 목표 → 이 일의 목적 → 바로 할 일 · 진척 · 이 일 AI와 대화」)
   돌리기: python3 build.py && node tests/home/task-chat.mjs        (한 가지만: node tests/home/task-chat.mjs 3)
   0 은 브라우저 없이 원본(src)만 — node tests/home/task-chat.mjs 0
   0 순수 함수 · 원본 — 바로 할 일과 기준 잇기(내용이 같을 때만 · 「중단」/「재개」 · CH2/CH3 안 이음) · 링크는 이름만 · 접힌 칸 높이 규칙 · 열기만 하고 안 보냄
   1 폰 390 — 펼친 업무 순서(프로젝트 목표 → 이 일의 목적 → 바로 할 일 → 진척 → 💬 대화 → 남은 기준) · 접힌 「끝낸 칸」 둘레 큰 빈칸 없음 · 가로 넘침 없음
   2 「이 일 AI와 대화」 — 대화창이 그 일로 열림 · 아무것도 안 보냄 · 맥락 칸(목표 · 목적 · 바로 할 일 · 진척)이 맨 위부터 보임 · 칩은 입력 칸에 넣기만
   3 쓰던 글 — 볼트 대화에서 쓰던 글과 이 일 대화에서 쓰던 글이 섞이지 않고 돌아오면 그대로
   4 보내면 — 고른 AI(엔진) 그대로 · 맥락에 프로젝트 · 이 일 · 남은 기준 · 바로 할 일 · 저장된 대화는 이 일(task)
   5 답 받는 중 — 다른 일 단추를 눌러도 대화가 안 바뀜(알림) · 「새 대화」를 눌러도 멈춘 답은 원래 대화에만 저장
   6 대화방 — 그 일의 말이 전부 이어 보임(마지막 한 쌍만 보이고 접히지 않음) · 보내도 · 닫았다 열어도 · 새로 받아도 같은 방 · 날짜 줄 (2026-12-27 동욱 「카톡방처럼 그일을 진행한 대화는 계속 이어져서」)
   7 앞의 말 — 50개를 넘으면 앞의 말을 앞 쪽 문서(chatold)로 옮기고 지우지 않음(전부 · 차례 그대로) · 옮기기 실패면 그대로 둠 · 다시 열면 「앞의 말 더 보기」로 차례대로 받음 
   8 한 방 지키기 — 답 받는 중 다른 곳에서 이어 쓴 말이 사라지지 않고 그 뒤에 이어짐 · 「듣기」를 눌러도 보던 자리 그대로 · 앞의 말을 못 찾으면 누른 단추 아래에 안내가 보임 */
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
  const dock = readFileSync(join(ROOT, "src", "home-pwdock.js"), "utf8");
  ctx.pwOf = t => t.record;
  ctx.projOf = () => null;
  vm.runInContext(fnSrc(dock, "sameProj") + "\n" + fnSrc(MAP, "purposeOf"), ctx);
  const whyFor = (project, proj) => ctx.purposeOf({proj,record:{project,why:"남긴 목적"}});
  ok(whyFor("", "가") === "남긴 목적" && whyFor("가","") === "남긴 목적", "옛 기록의 빈 소속");
  ok(whyFor("가","나") === "" && whyFor("가".normalize("NFD"),"가") === "남긴 목적", "소속과 한글 조합 대조");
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
  const goals = fnSrc(MAP, "taskGoals");
  ok(/tbRow\("프로젝트 목표"[\s\S]*tbRow\("이 일의 목표"/.test(goals),"프로젝트 목표 다음에 이 일의 목표");
  const tb = fnSrc(MAP, "taskBrief");
  const at = s => tb.indexOf(s);
  ok(at("dcTaskTop(") > 0 && at("dcTaskTop(") < at("taskChatBtn(t)") && at("taskGoals(t)") > 0 && at("taskGoals(t)") < at("dcTaskTop(") && !/foldHtml\("tkg:" \+ t\.key/.test(tb) && at("taskChatBtn(t)") < at('"남은 기준"'), "한눈에 순서(목표 · 목적은 접지 않고 맨 위)");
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
/* 방(작업실 태스크)이 있는 일은 2026-12-27 부터 톡방 링크로 간다(pwdock.mjs 9 · 10) — 여기선 방이 없는 일이 쓰는 홈 대화창 길(act taskchat)을 직접 누른다 */
const chatBtn = k => `(() => { const b = document.createElement("button"); b.hidden = true; b.setAttribute("data-act", "taskchat"); b.setAttribute("data-k", ${JSON.stringify(k)}); ${row(k)}.appendChild(b); return b; })()`;
const closeSheet = () => ev(`(() => { const b = document.querySelector('#sheet [data-act="chatclose"]'); if (!document.getElementById('sheet').hidden) b.click(); return true; })()`);

await test(1, "폰 390 — 업무 순서 · 대화 단추는 긴 기준 위 · 접힌 끝낸 칸 둘레 빈칸 없음", async () => {
  await size(390, 844, true);
  await home("#work/tasks");
  await openRow(KEY_A);
  const o = await ev(`(() => {
    const R = ${row(KEY_A)}, B = R.querySelector('.tk-brief'), ks = [...B.querySelectorAll(':scope > .tb-r > .tb-k')].map(x => x.textContent.trim());
    const kids = [...B.children], ci = kids.findIndex(x => x.classList.contains('tk-chat')), ri = kids.findIndex(x => x.classList.contains('tb-crit'));
    const rows = kids.filter(x => x.matches('.tb-r, .tk-chat, .tt, .tb-goals')).map(x => x.getBoundingClientRect());
    const gaps = rows.slice(1).map((r, i) => Math.round(r.top - rows[i].bottom));
    const dn = R.querySelector('.tb-dn'), dh = dn.querySelector('.fhead').getBoundingClientRect(), db = dn.getBoundingClientRect();
    const crit = B.querySelector('.tb-crit .tb-cl').getBoundingClientRect(), after = R.querySelector('.tb-go') || B;
    const belowDn = Math.round((after === B ? B.getBoundingClientRect().bottom : after.getBoundingClientRect().top) - db.bottom);
    return { ks, ci, ri, gaps, dn: Math.round(db.height), dh: Math.round(dh.height), aboveDn: Math.round(dh.top - crit.bottom), belowDn, next: B.querySelector('.tb-next').textContent, prog: B.querySelector('.tb-prog').textContent, progHtml: B.querySelector('.tb-prog').innerHTML, doc: document.documentElement.scrollWidth };
  })()`);
  ok(o.ks.join("|") === "🏁 끝나면|📍 어디서 왔나|🧭 단계|🖊 지금 정할 것|🙋 지금 내가 할 일|🤖 AI가 한 일|진척|남은 기준", "순서: " + o.ks.join("|"));
  ok(o.ci > 0 && o.ci < o.ri, "대화 단추가 남은 기준 위가 아님: " + o.ci + " / " + o.ri);
  /* 진짜 화면 — 목표 · 목적이 접힘 없이 맨 위에서 보이고 목적 전체가 잘리지 않는다 */
  const g = await ev(`(() => { const R = ${row(KEY_A)}, B = R.querySelector('.tk-brief'), G = B.querySelector('.tb-goals-top'); if (!G) return { none: true };
    const r = G.getBoundingClientRect(), first = B.firstElementChild === G, vis = r.height > 0 && r.width > 0 && !G.closest('[hidden], details:not([open])') && getComputedStyle(G).visibility !== 'hidden';
    const why = G.querySelector('.tb-why .tb-v'); return { first, vis, txt: G.textContent, whyFull: !!why && why.scrollWidth <= why.clientWidth + 1 && !/…$/.test(why.textContent.trim()), top: Math.round(r.top - B.getBoundingClientRect().top), inFold: !!G.closest('.tb-goals.fold') }; })()`);
  ok(!g.none && g.first && g.vis && !g.inFold, "목표 · 목적이 맨 위에 안 보임: " + JSON.stringify(g));
  ok(/프로젝트 목표/.test(g.txt) && /큰 방향 산출물/.test(g.txt) && /이 일의 목표/.test(g.txt) && /꾸민 이유 — 강의 3부를 실습으로 끝내야 다음 과정을 열 수 있다/.test(g.txt) && g.whyFull, "목적 전체: " + g.txt);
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

const fdb = `JSON.parse(localStorage.getItem("__fakedb") || "{}")`;
const msgs = () => ev(`document.getElementById('msgs-in').textContent`);
async function say(q) {
  const n = (await aiReqs()).length;
  await typeIn(q); await ev(`document.getElementById('chat-send').click(), true`);
  await waitFor(`${JSON.stringify(n)} < Object.entries(${fdb}).filter(([p, r]) => /^ai\\//.test(p) && r.data && Array.isArray(r.data.input)).length`, 5000, "요청");
  await waitFor(`document.getElementById('chat-send').getAttribute('data-act') === "chatsend"`, 8000, "답");
}
await test(6, "대화방 — 그 일의 말이 전부 이어 보임 · 보내도 · 닫았다 열어도 · 새로 받아도 같은 방 · 날짜 줄", async () => {
  await size(390, 844, true);
  await home("#work/tasks");
  const D = n => new Date(Date.now() - n * 86400000).toISOString();
  const turns = [1, 2, 3].flatMap(n => [{ role: "user", content: "방질문-0" + n, at: D(4 - n) }, { role: "assistant", content: "방답-0" + n, at: D(4 - n) }]);
  await ev(`(window.__fakeRemoteSet("chat/s5", ${JSON.stringify({ at: D(3), updatedAt: D(1), project: P_GA, task: KEY_A, ops: null, title: "방질문-01", turns })}), true)`); await sleep(400);
  await openRow(KEY_A);
  await ev(`${chatBtn(KEY_A)}.click(), true`); await waitFor(sheetOpen, 3000); await sleep(300);
  const all = async (what) => { const m = await msgs(); [1, 2, 3].forEach(n => ok(m.includes("방질문-0" + n) && m.includes("방답-0" + n), what + " — 앞의 말 " + n + "번이 안 보임: " + m.slice(0, 200))); ok(m.indexOf("방질문-01") < m.indexOf("방질문-03"), what + " — 차례"); return m; };
  await all("열었을 때");
  ok(await ev(`!document.querySelector('#msgs [data-act="thtoggle"][data-k="chat"]') && !/이전 대화 \\d+개 보기/.test(document.getElementById('msgs-in').textContent)`), "앞의 말이 「이전 대화 보기」로 접힘");
  ok(await ev(`document.querySelectorAll('#msgs .chatday').length >= 2`), "날이 바뀐 자리에 날짜 줄이 없음");
  ok(await ev(`(() => { const b = document.getElementById('msgs'); return b.scrollHeight - b.scrollTop - b.clientHeight < 40; })()`), "열면 가장 최근 말(맨 아래)이 아님");
  await say("방질문-04");
  const m4 = await all("보낸 뒤"); ok(m4.includes("방질문-04") && m4.includes("꾸민 답"), "새 말 · 답");
  await waitFor(`(${fdb}["chat/s5"] || { data: { turns: [] } }).data.turns.length === 8`, 4000, "같은 방에 저장");
  const docs = await ev(`Object.entries(${fdb}).filter(([p, r]) => /^chat\\//.test(p) && r.data && r.data.task === ${JSON.stringify(KEY_A)}).map(([p]) => p)`);
  ok(docs.length === 1 && docs[0] === "chat/s5", "이 일의 대화가 갈림: " + JSON.stringify(docs));
  await closeSheet(); await sleep(150);
  await ev(`${chatBtn(KEY_A)}.click(), true`); await waitFor(sheetOpen, 3000); await sleep(200);
  ok((await all("닫았다 열면")).includes("방질문-04"), "닫았다 열면 새 말이 없음");
  await closeSheet();
  await go("/__blank"); await home("#work/tasks", false);   /* 새로 받기(다른 기기 · 다음 날) — 빈 쪽을 거쳐야 진짜로 다시 받는다 */
  await openRow(KEY_A);
  await ev(`${chatBtn(KEY_A)}.click(), true`); await waitFor(sheetOpen, 3000); await sleep(300);
  ok((await all("새로 받은 뒤")).includes("방질문-04"), "새로 받으면 새 말이 없음");
  await closeSheet();
  await size(1280, 900);
});

await test(7, "앞의 말 — 넘치면 앞 쪽 문서로 옮기고 지우지 않음 · 실패면 그대로 · 다시 열면 「앞의 말 더 보기」", async () => {
  await home("#today/run");
  const pad2 = n => String(n).padStart(2, "0"), T = new Date().toISOString(), ANS = "확인했어요 — 꾸민 답";
  const turns = Array.from({ length: 25 }, (_, i) => [{ role: "user", content: "옛질문-" + pad2(i + 1), acts: [], err: "" }, { role: "assistant", content: "옛답-" + pad2(i + 1), acts: [], err: "" }]).flat();
  const WANT = turns.map(t => t.content).concat(["새질문-26", ANS, "새질문-27", ANS]);   /* 옮기기 전후 통틀어 있어야 할 말 전부 · 차례 그대로 */
  await ev(`(window.__fakeRemoteSet("chat/s6", ${JSON.stringify({ at: T, updatedAt: T, project: null, task: null, ops: null, title: "옛질문-01", turns })}), true)`); await sleep(400);
  const chatPaths = () => ev(`Object.keys(${fdb}).filter(p => /^chat\\//.test(p)).sort()`);
  const paths0 = await chatPaths();
  await ev(`document.getElementById('fab').click(), true`); await waitFor(sheetOpen, 3000); await sleep(300);
  ok((await msgs()).includes("옛질문-01") && (await msgs()).includes("옛답-25"), "가장 최근 대화방이 통째로 안 열림: " + (await msgs()).slice(0, 200));
  /* 옮기기가 실패하면 — 지금 문서에 그대로(아무 말도 안 사라짐) */
  await ev(`localStorage.setItem("__fail", JSON.stringify({ upsert: "chatold/" })), true`);
  await say("새질문-26");
  await waitFor(`(${fdb}["chat/s6"] || { data: { turns: [] } }).data.turns.length === 52`, 4000, "넘친 채 저장"); await sleep(400);
  ok(await ev(`!Object.keys(${fdb}).some(p => /^chatold\\//.test(p)) && (${fdb}["chat/s6"].data.old || []).length === 0 && ${fdb}["chat/s6"].data.turns[0].content === "옛질문-01"`), "옮기기 실패인데 앞의 말이 지금 문서에서 빠짐");
  /* 다시 되면 — 앞의 말은 앞 쪽 문서로, 지금 문서는 최근 30개 · 지금 문서가 그 쪽을 가리킴 */
  await ev(`localStorage.removeItem("__fail"), true`);
  await say("새질문-27");
  await waitFor(`(${fdb}["chat/s6"].data.old || []).length === 1 && ${fdb}["chat/s6"].data.turns.length === 30`, 5000, "앞 쪽으로 옮김");
  const st = await ev(`(() => { const d = ${fdb}, m = d["chat/s6"].data, pg = d["chatold/" + m.old[0]]; return { pid: m.old[0], old: pg ? pg.data.turns.map(t => t.content) : null, now: m.turns.map(t => t.content), title: m.title, oldT: m.oldT }; })()`);
  ok(st.old && /^s6-[a-z0-9]{6,}$/.test(st.pid), "지금 문서가 가리키는 앞 쪽 문서가 없음: " + st.pid);
  ok(JSON.stringify(st.old.concat(st.now)) === JSON.stringify(WANT), "옮긴 뒤 말이 빠지거나 겹치거나 차례가 바뀜: 앞 " + st.old.length + " · 지금 " + st.now.length + " · " + JSON.stringify(st.old.concat(st.now).filter((c, i) => c !== WANT[i]).slice(0, 4)));
  ok(st.old.length === 24 && st.now[0] === "옛질문-13" && st.oldT === 24 && st.title === "옛질문-01", "옮긴 자리 · 방 이름: " + JSON.stringify({ o: st.old.length, n0: st.now[0], t: st.oldT, title: st.title }));
  let m = await msgs(); ok(WANT.every(c => m.includes(c)) && m.indexOf("옛질문-01") < m.indexOf("옛질문-13") && m.indexOf("옛질문-13") < m.indexOf("새질문-27"), "옮긴 뒤 이 화면에서 앞의 말이 사라짐");
  /* 새로 받으면 — 최근 말만 먼저, 「앞의 말 더 보기」로 처음까지 */
  await closeSheet();
  await go("/__blank"); await home("#today/run", false);
  await ev(`document.getElementById('fab').click(), true`); await waitFor(sheetOpen, 3000); await sleep(300);
  m = await msgs(); ok(m.includes("옛질문-13") && m.includes("새질문-27") && !m.includes("옛질문-01") && !m.includes("옛답-12"), "새로 받았을 때 최근 말: " + m.slice(0, 160));
  ok(await ev(`(() => { const b = document.querySelector('#msgs [data-act="chatolder"]'); return !!b && b.getBoundingClientRect().height >= 44; })()`), "「앞의 말 더 보기」가 없거나 누르는 자리가 44px 보다 작음");
  await ev(`document.querySelector('#msgs [data-act="chatolder"]').click(), true`);
  await waitFor(`document.getElementById('msgs-in').textContent.includes("옛질문-01")`, 4000, "앞의 말 받기");
  m = await msgs(); let at = -1; ok(WANT.filter(c => c !== ANS).every(c => { const i = m.indexOf(c); const good = i > at; at = i; return good; }), "앞의 말 차례");
  ok(await ev(`!document.querySelector('#msgs [data-act="chatolder"]')`), "처음까지 받았는데 「더 보기」가 남음");
  /* 받아 본 앞의 말이 있는 채 이어 써도 지금 문서엔 최근 말만(앞 쪽이 다시 섞여 저장되지 않음) · 앞 쪽 문서는 그대로 */
  await say("새질문-28");
  await waitFor(`${fdb}["chat/s6"].data.turns.length === 32`, 4000, "이어 저장");
  const en = await ev(`(() => { const d = ${fdb}, m = d["chat/s6"].data; return { n0: m.turns[0].content, old: m.old, pages: Object.keys(d).filter(p => /^chatold\\//.test(p)), pg: d["chatold/" + m.old[0]].data.turns.map(t => t.content) }; })()`);
  ok(en.n0 === "옛질문-13" && en.old.length === 1 && en.old[0] === st.pid && en.pages.length === 1 && JSON.stringify(en.pg) === JSON.stringify(st.old), "받아 본 앞의 말이 지금 문서에 섞이거나 앞 쪽 문서가 바뀜: " + JSON.stringify({ n0: en.n0, old: en.old, pages: en.pages.length }));
  const paths1 = await chatPaths(); ok(paths0.every(p => paths1.includes(p)), "있던 대화 문서가 없어짐: " + JSON.stringify(paths0.filter(p => !paths1.includes(p))));
  await closeSheet();
});

await test(8, "한 방 지키기 — 답 받는 중 다른 곳에서 쓴 말이 남음 · 듣기 눌러도 보던 자리 · 앞의 말 못 찾으면 단추 아래 안내", async () => {
  await size(390, 844, true);
  await home("#today/run");
  const T = new Date(Date.now() - 60000).toISOString(), LONGA = "긴 답 ".repeat(40);
  const base = Array.from({ length: 8 }, (_, i) => [{ role: "user", content: "한방질문-" + (i + 1), acts: [], err: "" }, { role: "assistant", content: LONGA + (i + 1), acts: [], err: "" }]).flat();
  const doc = { at: T, updatedAt: T, project: null, task: null, ops: null, title: "한방질문-1", old: ["s9-nope"], oldT: 4, turns: base };
  await ev(`(window.__fakeRemoteSet("chat/s9", ${JSON.stringify(doc)}), true)`); await sleep(400);
  await ev(`document.getElementById('fab').click(), true`); await waitFor(sheetOpen, 3000); await sleep(300);
  /* 앞의 말을 못 찾으면 — 누른 단추 바로 아래 안내가 화면 안에 */
  await ev(`(document.getElementById('msgs').scrollTop = 0, true)`); await sleep(100);
  await ev(`document.querySelector('#msgs [data-act="chatolder"]').click(), true`);
  await waitFor(`/앞의 말 한 묶음을 찾지 못했어요/.test(document.getElementById('msgs-in').textContent)`, 4000, "못 찾음 안내");
  ok(await ev(`(() => { const n = document.querySelector('#msgs-in [role="status"]'), b = document.getElementById('msgs').getBoundingClientRect(), r = n.getBoundingClientRect(); return r.top >= b.top - 1 && r.bottom <= b.bottom + 1; })()`), "못 찾음 안내가 화면 밖");
  /* 「듣기」 — 보던 자리 그대로 */
  if (await ev(`!!document.querySelector('#msgs [data-act="chatsay"]')`)) {
    await ev(`(document.getElementById('msgs').scrollTop = 300, true)`); await sleep(100);
    const y0 = await ev(`document.getElementById('msgs').scrollTop`);
    await ev(`document.querySelector('#msgs [data-act="chatsay"]').click(), true`); await sleep(250);
    const y1 = await ev(`document.getElementById('msgs').scrollTop`);
    ok(Math.abs(y1 - y0) < 8, "「듣기」를 누르니 보던 자리가 튐: " + y0 + " → " + y1);
    await ev(`(window.speechSynthesis && window.speechSynthesis.cancel(), true)`);
  }
  /* 답 받는 중 다른 곳(폰)에서 이어 쓴 말 — 덮이지 않고 그 뒤에 이번 질문 · 답 */
  await ev(`localStorage.setItem("__ai_delay", "2500"), true`);
  await typeIn("여기질문"); await ev(`document.getElementById('chat-send').click(), true`);
  await waitFor(`document.getElementById('chat-send').getAttribute('data-act') === "chatstop"`, 3000, "답 받는 중");
  const T2 = new Date(Date.now() + 1000).toISOString();
  await ev(`(window.__fakeRemoteSet("chat/s9", ${JSON.stringify({ ...doc, updatedAt: T2, turns: base.concat([{ role: "user", content: "저쪽질문", acts: [], err: "" }, { role: "assistant", content: "저쪽답", acts: [], err: "" }]) })}), true)`);
  await waitFor(`document.getElementById('chat-send').getAttribute('data-act') === "chatsend"`, 8000, "답");
  await waitFor(`(${fdb}["chat/s9"].data.turns || []).some(t => t.content === "여기질문")`, 4000, "저장");
  await ev(`localStorage.removeItem("__ai_delay"), true`);
  const got = await ev(`${fdb}["chat/s9"].data.turns.map(t => t.content.slice(0, 12))`);
  const want = base.map(t => t.content.slice(0, 12)).concat(["저쪽질문", "저쪽답", "여기질문", "확인했어요 — 꾸민 답"]);
  ok(JSON.stringify(got) === JSON.stringify(want), "다른 곳에서 쓴 말이 빠지거나 차례가 다름: " + JSON.stringify(got.slice(-5)));
  const m = await msgs(); ok(m.includes("저쪽답") && m.indexOf("저쪽질문") < m.indexOf("여기질문"), "화면에 저쪽 말이 안 이어짐");
  ok(await ev(`Object.keys(${fdb}).filter(p => /^chat\\//.test(p) && (${fdb}[p].data.turns || []).some(t => t.content === "여기질문")).length === 1`), "대화가 갈림");
  await closeSheet();
  await size(1280, 900);
});

P.close(); chrome.close(); server.close();
summary();
function summary() {
  const bad = results.filter(r => r[1] !== "통과");
  console.log(`\n${results.length - bad.length}/${results.length} 통과`);
  process.exit(bad.length ? 1 : 0);
}
