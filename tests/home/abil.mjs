#!/usr/bin/env node
/* 🧩 스킬·에이전트 — 화면 시험 (2026-12-25 목록 · 추천 · 후보 관리 첫 판 — 실행 · 설치 · AI 호출 없음)
   조립한 home/index.html 을 머리 없는 Chrome 으로, 서버는 가짜(tests/px/fake-supabase.js). 꾸민 자료만 · 바깥 연결 · 돈 드는 호출 없음. 맥 수집기는 __fakeRemoteSet 으로 흉내.
   돌리기: python3 build.py && node tests/home/abil.mjs        (한 가지만: node tests/home/abil.mjs 3)
   1 들어가기 — 업무 현황의 「🧩 스킬·에이전트」 줄 → #today/ops/skills · 위 탭은 업무 그대로 · 목록 없음 안내 · 뒤로 · 업무 항목으로 잘못 열지 않음
   2 목록 — 출처별 수 · 종류 칩 · 출처/도구/상태 개수(지금 거른 기준) · 찾기(목록만 다시 그림 · 커서 그대로) · 0개 안내 · 풀기 · 더 보기 · 틀린 줄 뺀 수
   3 상태 저장 · 다시 열기 — marks/abil 문서(계약 모양) · 새로고침 뒤 그대로 · 되돌리기 · 맥 목록 · 명령 문서는 안 씀
   4 검사 · 비용 · 메모 · 추천 끄기 — 저장 · 다시 열기 · 쓰던 메모는 다시 그려도 그대로
   5 추천 — 상황 → 최대 3개 · 볼트 선별본만 · 까닭 · 항목 끄기 · 전체 끄기(다시 열어도) · 억지로 안 채움
   6 후보 — 등록 · 틀린 입력 안내 · 조합(목록에서 담기) · 상태 · ✏ 고치기 · 🗑 확인 → 빼기 → 되돌리기 · 꾸밈 글 이름 · 다시 열기
   7 저장 실패 · 다른 기기 — 실패면 화면 그대로 · 다른 기기 기록은 덮지 않고 덧붙임 · 읽고 쓰는 사이 바뀌면 저장 안 함(다시 누르면 됨)
   8 변경내역 — 내가 고친 기록 · 직전 변경 되돌리기 · 맥 목록이 바뀐 것 · 뺀 것
   9 폰 390 · 320(터치) — 네 보기 모두 가로 넘침 없음 · 누를 곳 44px · 컴퓨터 1280
   10 연결 — 모르는 판 형식 · 맥이 새 목록을 올려도 스스로 받지 않음 · 「지금 다시 받기」로 반영
   11 판 · 출처에 묶기 — 기본은 기존 선별/검토 필요(무조건 승인 아님) · 검토 전엔 추천 안 함 · 승인하면 나옴 · 판이나 출처가 바뀌면 승인 · 검사 통과는 안 넘어오고 보류는 남음 · 다시 승인
   12 받는 때 — 일반 홈(#today · 업무 현황 · 업무 항목)에서는 맥 목록을 한 번도 안 받음 · 화면을 열 때 한 번 · 보기 바꿈 · 다녀오기는 받아 둔 것 · 다시 받기(겹쳐 눌러도 한 번) · 늦게 옴 · 실패하면 이전 목록 그대로 · 다시 열기
   13 맥 격리 현황 — 후보·조합 탭 · 상태 · 기준 시각 · 수 · 펼치면 종류 · 이유 · 사람이 적는 후보 카드와 따로 · 누르는 것은 펼치기뿐(서버에 아무것도 안 보냄) · 확인 불가 · 320
   ※ 2026-12-25 맥 목록(ops.abil/main)은 홈이 늘 받는 묶음에서 빠졌다 — 화면을 열 때 · 30분 뒤 · 「🔄 다시 받기」에만 문서 하나를 받는다(실시간으로 밀려오지 않음).
     그래서 맥이 새 목록을 올리는 걸음(__fakeRemoteSet) 뒤에는 refetch() 로 「다시 받기」를 누른다. 받은 횟수는 gets() 가 센다(가짜 서버의 ["get", path] 기록). */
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
/* 꾸민 목록 72줄 — 실제 이름이 아니다. [이름, 종류, 출처, 갈래, 도구, 판, 바뀐 날, 다른 출처] */
const ROWS = [
  ["demo-app-check", "skill", "common", "dev", "claude", "0a1b2c3d", "2026-12-01", "ecc"],
  ["demo-app-debug", "skill", "common", "dev", "claude", "11111111", "2026-12-02", ""],
  ["demo-content-check", "skill", "common", "verify", "both", "22222222", "2026-12-03", ""],
  ["demo-plan-research", "skill", "common", "common", "claude", "33333333", "2026-12-04", ""],
  ["demo-seo-script", "skill", "common", "content", "claude", "44444444", "2026-12-05", ""],
  ["demo-app-verifier", "agent", "common", "검증팀", "claude", "55555555", "2026-12-06", ""],
  ["demo-code-reviewer", "agent", "common", "개발팀", "claude", "66666666", "2026-12-07", ""],
  ["demo-vault-cmd", "command", "common", "dev", "claude", "77777777", "2026-12-08", ""],
  ["demo-code-pattern", "skill", "pick", "ecc", "claude", "88888888", "2026-12-09", ""],
  ["demo-market-seo", "skill", "pick", "ecc-marketing", "claude", "99999999", "2026-12-10", ""],
  ["demo-sales-pitch", "skill", "pick", "ecc-sales", "none", "aaaaaaaa", "2026-12-11", ""],
  ["demo-only-acct", "skill", "acct", "", "claude", "", "", ""]
].concat(Array.from({ length: 40 }, (_, i) => ["demo-ecc-skill-" + String(i).padStart(2, "0"), "skill", "ecc", "", "none", "bbbbbbbb", "2026-11-30", ""]),
  Array.from({ length: 10 }, (_, i) => ["demo-ecc-agent-" + i, "agent", "ecc", "", "none", "cccccccc", "2026-11-30", ""]),
  Array.from({ length: 10 }, (_, i) => ["demo-ecc-cmd-" + i, "command", "ecc", "", "none", "dddddddd", "2026-11-30", ""]));
/* 꾸민 맥 격리 현황 — 번호 · 낱말만(이름 · 경로 · 원문 없음) */
const GUARD = { v: 1, at: NOW - 2 * 3600000, state: "hold", pending: 3, blocked: 1, reviewed: 12, rollbacks: 2, extraAi: 0, items: [
  { id: "0a1b2c3d", kind: "skill", mode: "new", status: "pending", reason: "repeat" }, { id: "0a1b2c3d4e5f6071", kind: "agent", mode: "combine", status: "blocked", reason: "risk" }, { id: "ffffffff", kind: "skill", mode: "combine", status: "hold", reason: "quality" }] };
const CAT = { version: 1, health:{v:1,at:NOW,tested:NOW-1000,passed:true,trialMs:1763,bases:0,delta:null,issues:["beat"]}, guard: GUARD, updatedAt: NOW - 2 * 3600000, sig: "abcdef012345", items: ROWS.concat([["<img src=x onerror=window.__pwn=1>", "skill", "ecc", "", "none", "", "", ""]]),
  counts: { common: { skill: 5, agent: 2, command: 1 }, pick: { skill: 3, agent: 0, command: 0 }, acct: { skill: 1, agent: 0, command: 0 }, ecc: { skill: 41, agent: 10, command: 10 } },
  sources: { ecc: { rev: "deadbeef", ver: "1.2.3" } }, skipped: { bad: 1, dup: 1, big: 0, out: 1 }, missing: [],
  changes: [{ at: NOW - 2 * 3600000, op: "add", k: "skill", n: "demo-seo-script", s: "common" }, { at: NOW - 2 * 3600000, op: "chg", k: "agent", n: "demo-code-reviewer", s: "common" }], changeMore: 0 };
const SEED_NO = JSON.parse(JSON.stringify(BASE_SEED));
const bit = (id, state, x) => Object.assign({ id, title: "가상 " + id, project: "가상 프로젝트", kind: "task", state, step: "다음 단계 " + id, reason: "", href: "", rev: "r1", summary: "", text: "", updatedAt: NOW - 60000 }, x || {});
const BOARD = { version: 1, updatedAt: NOW - 30000, paused: false, acks: {}, items: [bit("a-run", "running"), bit("b-rev", "review", { summary: "가상 요약", text: "가상 본문" }), bit("c-rev", "review", { project: "가상 실습" })] };
const SEED = JSON.parse(JSON.stringify(BASE_SEED)); SEED["ops.abil/main"] = CAT; SEED["ops.board/main"] = BOARD;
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
await P.send("Emulation.setFocusEmulationEnabled", { enabled: true });
await P.send("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
const boot = (seed) => `window.__SEED = ${JSON.stringify(seed)}; window.confirm = function () { window.__asked = (window.__asked || 0) + 1; return true; };`;
let initId = (await P.send("Page.addScriptToEvaluateOnNewDocument", { source: boot(SEED) })).identifier;
async function reseed(seed) {
  await P.send("Page.removeScriptToEvaluateOnNewDocument", { identifier: initId }).catch(() => {});
  initId = (await P.send("Page.addScriptToEvaluateOnNewDocument", { source: boot(seed) })).identifier;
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
  await P.send("Page.navigate", { url: BASE + "/__blank" }); await sleep(80);
  await P.send("Page.navigate", { url: BASE + path }); await sleep(200);
}
const homeReady = `document.querySelector('#app .head') && !/불러오는 중/.test(document.querySelector('#app').textContent.slice(0, 600))`;
/* 쓸 준비 — 목록 화면이 떴고 내 관리 기록을 서버에서 읽은 뒤(「읽는 중」 안내가 사라짐) · 맥 목록 받기가 끝난 뒤(「받는 중…」 단추가 다시 켜짐) */
const abReady = `document.querySelector('#today-abil') && !/읽는 중/.test(document.querySelector('.abil-top').textContent) && document.querySelector('[data-act="abilrefresh"]') && !document.querySelector('[data-act="abilrefresh"]').disabled`;
async function home(hash, fresh = true) { await go("/home/index.html" + hash, { fresh }); await waitFor(homeReady, 12000, "홈 화면"); await sleep(300); }
async function abil(sub = "", fresh = true) { await home("#today/ops/skills" + sub, fresh); await waitFor(abReady, 8000, "스킬·에이전트 화면"); await sleep(150); }
async function hop(hash) { await ev(`(location.hash = ${JSON.stringify(hash)}, true)`); await sleep(350); }
const ok = (c, m) => { if (!c) throw new Error(m); };
const results = [];
async function test(no, name, fn) {
  if (ONLY && ONLY !== String(no)) return;
  logs.length = 0;
  try { await fn(); if (logs.length) throw new Error("콘솔 오류: " + logs.slice(0, 4).join(" / ")); results.push([no, "통과"]); console.log(`✓ ${no}. ${name}`); }
  catch (e) { results.push([no, "실패"]); console.log(`✗ ${no}. ${name}\n   ${e.message}${logs.length ? "\n   콘솔: " + logs.slice(0, 5).join(" / ") : ""}`); }
}
const txt = (sel) => ev(`(document.querySelector(${JSON.stringify(sel)}) || {}).textContent || ""`);
const has = (sel) => ev(`!!document.querySelector(${JSON.stringify(sel)})`);
const click = (sel) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e || e.disabled) return false; e.click(); return true; })()`);
const must = async (sel) => { ok(await click(sel), "누를 곳이 없거나 꺼짐: " + sel); await sleep(60); };
const pick = (sel, v) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e || e.disabled) return false; e.value = ${JSON.stringify(v)}; e.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`);
const type = (sel, v) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.focus(); e.value = ${JSON.stringify(v)}; e.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
const mg = () => ev(`(() => { const r = window.__fakeDocs()["marks/abil"]; return r ? r.data : null; })()`);
const docsLike = (re) => ev(`Object.keys(window.__fakeDocs()).filter(p => ${re}.test(p)).length`);
let AI0 = 0;
/* 명령(ops.cmd · cmd) 문서는 0, AI 요청(ai/) 문서는 이 화면을 쓰기 전과 같은 수 — 홈이 켜질 때 스스로 만드는 것과 가른다 */
const others = async () => (await docsLike("/^(ops\\.cmd|cmd)\\//")) + Math.abs((await docsLike("/^(ai|ai_out)\\//")) - AI0);
const catSame = async () => JSON.stringify((await ev(`window.__fakeDocs()["ops.abil/main"].data`))) === JSON.stringify(CAT);
const writes = () => ev(`window.__FAKELOG.filter(x => x[0] === "upsert" || x[0] === "update" || x[0] === "insert").map(x => String(x[1]))`);
/* 홈은 켜질 때 스스로 쓰는 것이 있다(하루 결산 등 — 이 화면과 무관). 조용해진 뒤를 기준으로 삼고, 그 뒤 이 화면이 쓴 것만 본다 */
async function settle() { let n = -1; for (let i = 0; i < 20; i++) { const m = (await writes()).length; if (m === n) break; n = m; await sleep(400); } AI0 = await docsLike("/^(ai|ai_out)\\//"); return n; }
const since = async (n0) => (await writes()).slice(n0).filter(p => !/^dayend\//.test(p));
const onlyMine = (L) => L.length > 0 && L.every(p => p === "marks/abil");
const saved = async (re, what) => { try { await waitFor(`${re}.test((document.querySelector('.abil-msg') || {}).textContent || "")`, 6000, what || "저장 안내 " + re); } catch (e) { throw new Error(e.message + " — 지금 안내: 「" + (await txt(".abil-msg")) + "」 · 열린 줄: " + (await ev(`(document.querySelector('.abil-i.open .abil-head') || { getAttribute() { return "없음"; } }).getAttribute('data-k')`))); } };
const row = (k) => `[data-act="abilopen"][data-k="${k}"]`;
const names = () => ev(`[...document.querySelectorAll('#abil-list .abil-nm')].map(e => e.textContent)`);
/* 맥 목록 문서를 받은 횟수(이 쪽이 열린 뒤) — 홈이 통째로 받는 것에는 안 들어 있고, 문서 하나 받기만 센다 */
const GETS = `window.__FAKELOG.filter(x => x[0] === "get" && x[1] === "ops.abil/main").length`;
const gets = () => ev(GETS);
/* 「🔄 다시 받기」 — 요청이 나간 것을 보고 답이 실릴 틈을 준다(쓰는 중이면 화면은 미뤄 그리므로 단추 글로 기다리지 않는다) */
async function refetch() { const g0 = await gets(); await must('[data-act="abilrefresh"]'); await waitFor(`${GETS} === ${g0 + 1}`, 4000, "목록 다시 받기 요청 한 번"); await sleep(250); }

await test(1, "들어가기 — 업무 현황 줄 · 주소 · 목록 없음 안내 · 뒤로", async () => {
  await reseed(SEED_NO);
  try {
    await home("#today/ops"); await waitFor(`document.querySelector('#abil-go')`, 6000, "업무 현황의 들어가는 줄");
    ok(/스킬·에이전트/.test(await txt("#abil-go")) && /목록 · 추천 · 후보 관리/.test(await txt("#abil-go")) && (await ev(`document.querySelector('#abil-go').getAttribute('href')`)) === "#today/ops/skills" && await has(".ops-top > #abil-go.row"), "판이 없을 때 — 머리 아래 한 줄 · 주소");
    await must("#abil-go"); await waitFor(`document.querySelector('#today-abil')`, 6000, "스킬·에이전트 화면");
    ok((await ev("location.hash")) === "#today/ops/skills", "주소");
    ok(await ev(`(() => { const t = document.querySelector('#today-tabs [data-v="ops"]'); return !!t && (t.getAttribute('aria-selected') === 'true' || t.classList.contains('on') || t.getAttribute('aria-pressed') === 'true'); })()`), "위 탭은 업무가 켜진 채");
    await waitFor(`/아직 맥이 목록을 올리지 않았어요/.test(document.querySelector('#today-abil').textContent)`, 6000, "목록 없음 안내");
    ok(/실행 · 설치 · AI 호출은 하지 않아요/.test(await txt("#today-abil")), "하지 않는 것 안내");
    ok(!(await has("#today-ops")) && !(await has(".ops-inline")) && !(await has("#ops-side")), "업무 항목으로 열지 않음");
    ok((await ev(`document.querySelectorAll('.abil-tab').length`)) === 4, "보기 넷");
    await ev("history.back(), true"); await sleep(400);
    ok((await ev("location.hash")) === "#today/ops" && (await has("#today-ops")) && !(await has("#today-abil")), "뒤로 → 업무 현황");
    await hop("#today/ops/skills/cand"); ok(/아직 등록한 후보가 없어요/.test(await txt("#today-abil")), "목록이 없어도 후보 보기는 열림");
    await must('.abil-top a[href="#today/ops"]'); await sleep(350); ok(await has("#today-ops"), "← 업무 현황");
  } finally { await reseed(SEED); }
  /* 판이 있을 때 — 찾기 줄 오른쪽 단추 하나(머리 아래 줄은 없음) · 업무 항목 주소는 그대로 */
  await home("#today/ops"); await waitFor(`document.querySelector('.ops-find #abil-go')`, 6000, "찾기 줄의 들어가는 단추");
  ok((await ev(`document.querySelectorAll('#abil-go').length`)) === 1 && !(await has(".ops-top > #abil-go")) && /스킬·에이전트/.test(await ev(`document.querySelector('#abil-go').getAttribute('aria-label')`)), "단추 하나 · 이름");
  await must("#abil-go"); await waitFor(`document.querySelector('#today-abil')`, 6000, "스킬·에이전트 화면"); ok((await ev("location.hash")) === "#today/ops/skills", "주소");
  await hop("#today/ops/b-rev"); await waitFor(`document.querySelector('#ops-d-b-rev')`, 5000, "업무 항목 자세히");
  ok(!(await has("#today-abil")) && (await ev("location.hash")) === "#today/ops/b-rev", "업무 항목 주소는 그대로 그 항목을 엶");
});

await test(2, "목록 — 출처별 수 · 거르기 개수 · 찾기 · 풀기 · 더 보기", async () => {
  await abil();
  ok(/목록\s*72/.test(await txt('.abil-tab[aria-current="page"]')), "목록 수 " + await txt('.abil-tab[aria-current="page"]'));
  const src = await txt(".abil-src");
  ok(/볼트 공통\s*8/.test(src) && /볼트 선별\s*3/.test(src) && /계정에만\s*1/.test(src) && /ECC 원본\s*61/.test(src) && /스킬 41 · 에이전트 10 · 명령 10/.test(src), "출처별 수 " + src);
  ok(/합치기 전/.test(src) && /ECC 판 1\.2\.3 · deadbeef/.test(src), "합치기 전이라는 말 · ECC 판");
  ok(/모양이 틀린 줄 1개는 뺐어요/.test(await txt(".abil-top")) && !(await ev("window.__pwn")), "틀린 줄 뺀 수 · 꾸밈 글 안 돎");
  ok(/모두 72개/.test(await txt("#abil-n")) && !(await has('#abil-n [data-act="abilclear"]')), "안 거른 때 수");
  const chips = await ev(`[...document.querySelectorAll('.abil-kinds .abil-chip')].map(b => b.textContent.replace(/\\s+/g, " ").trim())`);
  ok(JSON.stringify(chips) === JSON.stringify(["전체 72", "스킬 49", "에이전트 12", "명령 11"]), "종류 칩 " + JSON.stringify(chips));
  const sto = await ev(`[...document.querySelectorAll('#abil-fst option')].map(o => o.textContent)`);
  ok(JSON.stringify(sto) === JSON.stringify(["모든 상태 (72)", "기존 선별 (8)", "승인 (0)", "검토 필요 (3)", "검토 중 (0)", "보류 (0)", "차단 (0)", "목록만 (61)"]), "상태 개수 — 볼트라도 무조건 승인이 아님 " + JSON.stringify(sto));
  ok((await ev(`document.querySelectorAll('#abil-list .abil-i').length`)) === 40 && /40 \/ 72/.test(await txt('[data-act="abilmore"]')), "처음 40줄 · 더 보기");
  await must('[data-act="abilmore"]'); ok((await ev(`document.querySelectorAll('#abil-list .abil-i').length`)) === 72 && !(await has('[data-act="abilmore"]')), "더 보기 → 전부");
  await must('.abil-kinds [data-v="agent"]'); await sleep(150);
  ok(/거른 결과 12개 \/ 모두 72개/.test(await txt("#abil-n")), "종류 거르기 수");
  const so = await ev(`[...document.querySelectorAll('#abil-fs option')].map(o => o.textContent)`);
  ok(JSON.stringify(so) === JSON.stringify(["모든 출처 (12)", "볼트 공통 (2)", "볼트 선별 (0)", "계정에만 (0)", "ECC 원본 (10)"]), "출처 개수는 지금 거른 기준 " + JSON.stringify(so));
  ok(await pick("#abil-fs", "common")); await sleep(200);
  ok(JSON.stringify(await names()) === JSON.stringify(["demo-app-verifier", "demo-code-reviewer"]), "종류 + 출처 " + JSON.stringify(await names()));
  ok((await ev(`document.querySelector('.abil-kinds [data-v="skill"]').textContent.replace(/\\s+/g, " ").trim()`)) === "스킬 5", "종류 칩도 출처 기준으로");
  await must('#abil-n [data-act="abilclear"]'); await sleep(150); ok(/모두 72개/.test(await txt("#abil-n")), "풀기");
  /* 찾기 — 목록만 다시 그린다(입력 칸은 그대로 · 커서 유지) */
  await ev(`(document.querySelector('#abil-q').__mark = 1, true)`);
  ok(await type("#abil-q", "ecc-agent")); await sleep(150);
  ok(/거른 결과 10개 \/ 모두 72개/.test(await txt("#abil-n")) && (await names()).every(n => /ecc-agent/.test(n)), "찾기 결과");
  ok(await ev(`document.querySelector('#abil-q').__mark === 1 && document.activeElement.id === 'abil-q' && document.querySelector('#abil-q').value === 'ecc-agent'`), "입력 칸을 다시 만들지 않음 · 커서 그대로");
  ok((await ev(`document.querySelector('.abil-kinds [data-v="agent"]').textContent.replace(/\\s+/g, " ").trim()`)) === "에이전트 10", "칩 개수도 찾는 말 기준");
  ok(await type("#abil-q", "없는이름zz")); await sleep(150);
  ok(/조건에 맞는 항목이 없어요/.test(await txt("#abil-list")) && /거른 결과 0개/.test(await txt("#abil-n")), "0개 안내");
  await must('#abil-list [data-act="abilclear"]'); await sleep(150); ok((await names()).length === 40, "0개 안내의 풀기");
  ok(await pick("#abil-ft", "none")); await sleep(200); ok(/거른 결과 61개/.test(await txt("#abil-n")), "연결 안 됨 61");
  ok(await pick("#abil-fst", "need")); await sleep(200); ok(JSON.stringify(await names()) === JSON.stringify(["demo-sales-pitch"]), "연결 안 됨 + 검토 필요 " + JSON.stringify(await names()));
  await home("#today/ops/skills", false); await waitFor(abReady); ok(/거른 결과 1개/.test(await txt("#abil-n")), "거르기는 이 기기에 남음(찾는 말은 빼고)");
});

await test(3, "상태 저장 · 다시 열기 — 계약 모양 · 되돌리기 · 맥 목록 · 명령은 안 씀", async () => {
  await abil(); const K = "skill:demo-plan-research"; const n0 = await settle();
  ok((await mg()) === null, "처음엔 관리 문서 없음");
  await must(row(K)); await waitFor(`document.querySelector('.abil-i.open .abil-d')`, 3000, "자세히");
  const d = await txt(".abil-i.open .abil-d");
  ok(/볼트 공통/.test(d) && /33333333 · 2026-12-04 바뀜/.test(d) && /Claude 대화에서 \/demo-plan-research/.test(d) && /추천 대상이에요/.test(d) && /승인한 기록은 아니에요/.test(d) && /맥에서 실행이 막히지 않아요/.test(d), "자세히 글 " + d.slice(0, 300));
  ok(/기존 선별/.test(await txt(`${row(K)} .abil-st`)) && await ev(`[...document.querySelectorAll('.abil-i.open [data-act="abilst"]')].every(b => b.getAttribute('aria-pressed') !== 'true')`), "기본은 기존 선별 — 승인 단추가 눌린 채가 아님");
  await must(`[data-act="abilst"][data-k="${K}"][data-v="hold"]`); await saved(/상태를 저장했어요/);
  const m1 = await mg();
  ok(m1 && m1.version === 1 && m1.recoOff === false && JSON.stringify(Object.keys(m1).sort()) === JSON.stringify(["cands", "log", "marks", "recoOff", "undo", "updatedAt", "version"]), "문서 칸 " + JSON.stringify(m1 && Object.keys(m1)));
  ok(m1.marks[K].st === "hold" && Object.keys(m1.marks).length === 1 && m1.log.length === 1 && m1.marks[K].sv === "common@33333333" && m1.log[0].from === "기존 선별" && m1.log[0].to === "보류" && m1.undo.key === K, "표시(적은 출처 · 판) · 기록 · 되돌릴 값");
  ok(/보류/.test(await txt(`${row(K)} .abil-st`)) && /상태가 「보류」/.test(await txt(".abil-i.open .abil-d")), "화면 — 알약 · 추천 안 나오는 까닭");
  ok(JSON.stringify(await since(n0)) === JSON.stringify(["marks/abil"]) && (await others()) === 0 && await catSame(), "이 화면이 쓴 것은 marks/abil 하나 · 명령 · AI 요청 0 · 맥 목록 그대로 " + JSON.stringify(await since(n0)));
  await home("#today/ops/skills", false); await waitFor(abReady);
  ok(/보류/.test(await txt(`${row(K)} .abil-st`)), "새로고침 뒤에도 보류");
  ok(await pick("#abil-fst", "hold")); await sleep(200); ok(JSON.stringify(await names()) === JSON.stringify(["demo-plan-research"]), "상태로 거르기");
  await must(row(K)); await must(`[data-act="abilst"][data-k="${K}"][data-v=""]`); await saved(/상태를 저장했어요/);
  ok(!(await mg()).marks[K], "기본으로 → 표시를 지움");
  ok(!(await has(row(K))) && /지금 거르기에 맞지 않아 목록에서 빠졌어요/.test(await txt(".abil-gone")) && await has('.abil-msg [data-act="abilundo"]'), "거르기에서 빠진 줄 — 안내와 되돌리기는 목록 위에 남음");
  await must('.abil-msg [data-act="abilundo"]'); await saved(/되돌렸어요/);
  const m2 = await mg(); ok(m2.marks[K].st === "hold" && m2.undo === null && m2.log[0].act === "되돌림" && m2.log.length === 3, "되돌리기 — 직전 값 · 한 번만 · 기록");
  ok(!(await has('.abil-msg [data-act="abilundo"]')), "되돌린 뒤엔 되돌리기 단추 없음");
  /* ECC 원본 — 승인으로 적어도 추천에는 안 나온다고 적는다 */
  await must('[data-act="abilclear"]'); ok(await type("#abil-q", "ecc-skill-00")); await sleep(150);
  const E = "skill:demo-ecc-skill-00"; await must(row(E)); await must(`[data-act="abilst"][data-k="${E}"][data-v="ok"]`); await saved(/상태를 저장했어요/);
  const de = await txt(".abil-i.open .abil-d");
  ok((await mg()).marks[E].sv === "ecc@bbbbbbbb" && /승인/.test(await txt(`${row(E)} .abil-st`)), "ECC 승인도 적은 출처 · 판에 묶임");
  ok(/추천에 안 나와요 — 볼트 선별본이 아니에요/.test(de) && /설치는 따로/.test(de) && /어느 도구에도 연결돼 있지 않아요/.test(de) && !(await has('.abil-i.open [data-act="abilreco"]')), "ECC 승인은 기록 · 설치 아님 · 추천 단추 없음");
});

await test(4, "검사 · 비용 · 메모 · 추천 끄기 — 저장 · 다시 열기", async () => {
  await abil(); const K = "skill:demo-app-check"; await settle();
  await must(row(K));
  ok(await pick(`select[data-abs="chk"][data-k="${K}"]`, "pass")); await saved(/검사 기록을 저장했어요/);
  ok(await pick(`select[data-abs="cost"][data-k="${K}"]`, "sub")); await saved(/비용 기록을 저장했어요/);
  ok(await type("#abil-memo", "주 1회 앱 점검에 씀 <b>굵게</b>")); await sleep(100);
  await ev(`window.__fakeRemoteSet("ops.abil/main", Object.assign({}, window.__fakeDocs()["ops.abil/main"].data, { updatedAt: Date.now() })), true`); await sleep(400);
  const g4 = await gets(); await refetch(); ok((await gets()) === g4 + 1 && (await ev(`document.activeElement.id`)) === "abil-memo", "쓰는 중에 맥 목록을 다시 받음(커서는 메모 칸에 둔 채 — 다음 줄이 쓰던 글을 봄)");
  ok((await ev(`document.querySelector('#abil-memo').value`)) === "주 1회 앱 점검에 씀 <b>굵게</b>" && (await ev(`document.activeElement.id`)) === "abil-memo", "쓰는 중 맥 목록이 와도 쓰던 메모 · 커서 그대로");
  await must(`[data-act="abilmemo"][data-k="${K}"]`); await saved(/메모를 저장했어요/);
  await must(`.abil-i.open [data-act="abilreco"]`); await saved(/추천에서 뺐어요/);
  const m = (await mg()).marks[K];
  ok(m.chk === "pass" && m.cost === "sub" && m.memo === "주 1회 앱 점검에 씀 <b>굵게</b>" && m.reco === false && m.st === undefined && m.cv === "common@0a1b2c3d", "저장된 값(검사는 적은 판과 함께) " + JSON.stringify(m));
  const meta = await txt(`${row(K)} .abil-meta`);
  ok(/검사 통과/.test(meta) && /추천 끔/.test(meta) && /메모/.test(meta) && /볼트 공통 \+1/.test(meta), "줄 꼬리표 " + meta);
  await home("#today/ops/skills", false); await waitFor(abReady); const n1 = await settle(); await must(row(K));
  ok((await ev(`document.querySelector('select[data-abs="chk"]').value + "|" + document.querySelector('select[data-abs="cost"]').value + "|" + document.querySelector('#abil-memo').value`)) === "pass|sub|주 1회 앱 점검에 씀 <b>굵게</b>", "다시 열어도 그대로");
  ok(!(await has(".abil-d b")) || !/굵게/.test(await txt(".abil-d b")), "메모의 꾸밈 글은 글자로만");
  ok(/추천 꺼짐 — 켜기/.test(await txt('.abil-i.open [data-act="abilreco"]')) && /꺼 뒀어요/.test(await txt(".abil-i.open .abil-d")), "추천 꺼짐 표시");
  ok(await pick(`select[data-abs="chk"][data-k="${K}"]`, "fail")); await saved(/검사 기록을 저장했어요/);
  ok(/검사 실패/.test(await txt(`${row(K)} .abil-meta`)), "검사 실패 꼬리표");
  ok((await others()) === 0 && onlyMine(await since(n1)), "명령 · AI 요청 0 · 이 화면이 쓴 것은 관리 기록뿐 " + JSON.stringify(await since(n1)));
});

await test(5, "추천 — 상황 → 최대 3개 · 기존 선별만(검토 전 것은 빠짐) · 끄기", async () => {
  await abil("/reco"); const n0 = await settle();
  ok(/상황을 고르거나 찾는 말을 적으면, 추천 대상 8개/.test(await txt("#abil-reco")), "고르기 전 안내 · 대상 수(새로 생긴 것 · 연결 안 된 것 · 명령은 빠짐) " + await txt("#abil-reco"));
  ok(/AI는 부르지 않아요/.test(await txt(".abil-recobar")) && /자동으로 넣지 않아요/.test(await txt(".abil-recobar")) && /다시 살펴보기 전엔 안 나와요/.test(await txt(".abil-recobar")), "규칙 추천 안내");
  await must('.abil-sits [data-v="dev"]'); await sleep(150);
  const rn = () => ev(`[...document.querySelectorAll('.abil-reco .abil-nm')].map(e => e.textContent)`);
  ok(JSON.stringify(await rn()) === JSON.stringify(["demo-app-debug", "demo-code-pattern", "demo-app-check"]), "개발 상황 3개 " + JSON.stringify(await rn()));
  ok(/갈래 dev · 이름에 app · debug/.test(await txt(".abil-reco")) && /Claude 대화에서 \/demo-app-debug/.test(await txt(".abil-reco")) && (await txt(".abil-reco .abil-rst")) === "기존 선별", "고른 까닭 · 쓰는 법 · 상태(승인이 아니라 기존 선별)");
  await must('.abil-sits [data-v="sales"]'); await sleep(150);
  ok((await rn()).length === 0 && /찾지 못했어요/.test(await txt("#abil-reco")), "영업 — 하나뿐인 선별본이 연결 안 됨(검토 전)이라 안 나옴 · 억지로 안 채움 " + JSON.stringify(await rn()));
  await must('.abil-sits [data-v="sales"]'); await sleep(100);
  ok(await type("#abil-sq", "ecc")); await sleep(150);
  ok((await rn()).length >= 1 && (await rn()).every(n => !/demo-ecc-/.test(n)), "찾는 말이 ECC 여도 ECC 원본은 안 나옴 " + JSON.stringify(await rn()));
  ok(await ev(`document.activeElement.id === 'abil-sq'`), "찾는 말 쓰는 중 커서 그대로");
  ok(await type("#abil-sq", "")); await must('.abil-sits [data-v="dev"]'); await sleep(150);
  await must('.abil-reco [data-act="abilreco"][data-k="skill:demo-app-debug"]'); await saved(/추천에서 뺐어요/);
  ok(JSON.stringify(await rn()) === JSON.stringify(["demo-code-pattern", "demo-app-check", "demo-code-reviewer"]) && (await mg()).marks["skill:demo-app-debug"].reco === false, "항목 추천 끄기 → 빠지고 다음 것이 올라옴 " + JSON.stringify(await rn()));
  await must('.abil-msg [data-act="abilundo"]'); await saved(/되돌렸어요/); ok((await rn())[0] === "demo-app-debug", "되돌리면 다시 나옴");
  await must('.abil-reco [data-act="abilsee"][data-k="skill:demo-code-pattern"]'); await sleep(400);
  ok((await ev("location.hash")) === "#today/ops/skills" && await has('.abil-i.open [data-k="skill:demo-code-pattern"]'), "목록에서 보기 → 그 줄이 열림");
  await hop("#today/ops/skills/reco");
  ok((await others()) === 0 && onlyMine(await since(n0)), "추천은 명령 · AI 요청을 만들지 않음 · 쓴 것은 관리 기록뿐 " + JSON.stringify(await since(n0)));
  await must('[data-act="abilrecoall"]'); await saved(/추천을 껐어요/);
  ok(/추천을 꺼 뒀어요/.test(await txt("#abil-reco")) && !(await has(".abil-sits")) && (await mg()).recoOff === true, "전체 끄기 — 상황 칩도 숨김");
  await home("#today/ops/skills/reco", false); await waitFor(abReady);
  ok(/추천을 꺼 뒀어요/.test(await txt("#abil-reco")) && (await ev(`document.querySelector('[data-act="abilrecoall"]').getAttribute('aria-checked')`)) === "false", "다시 열어도 꺼짐");
  await must('[data-act="abilrecoall"]'); await saved(/추천을 켰어요/); ok(await has(".abil-sits"), "다시 켜기");
  ok((await docsLike("/^(ops\\.cmd|cmd)\\//")) === 0, "명령 문서 0");
});

await test(6, "후보 — 등록 · 조합 · 상태 · 고치기 · 빼기 · 되돌리기", async () => {
  await abil("/cand"); await settle();
  ok(/만들거나 설치하지 않아요/.test(await txt("#today-abil")), "기록일 뿐이라는 안내");
  await must('[data-act="abilfnew"][data-v="skill"]'); await waitFor(`document.querySelector('#abil-form')`);
  await must('[data-act="abilfsave"]'); await sleep(150); ok(/이름을 적어 주세요/.test(await txt("#abil-form .abil-msg")) && (await mg()) === null, "빈 이름은 안 보냄");
  const XSS = "<img src=x onerror=window.__pwn=1>";
  ok(await type("#abil-fn", XSS)); ok(await type("#abil-fm", "왜 필요한지 <script>window.__pwn=2</script>"));
  await home("#today/ops/skills/cand", false); await waitFor(abReady);
  ok((await ev(`document.querySelector('#abil-fn').value`)) === XSS, "쓰던 후보는 새로고침 뒤에도 남음");
  await must('[data-act="abilfsave"]'); await saved(/후보로 등록했어요 — 만들거나 설치한 것은 아니에요/);
  let m = await mg(); const id1 = m.cands[0].id;
  ok(m.cands.length === 1 && /^c-[a-z0-9]{10}$/.test(id1) && m.cands[0].name === XSS && m.cands[0].kind === "skill" && m.cands[0].st === "cand" && m.cands[0].chk === "none" && m.cands[0].cost === "unknown", "등록된 후보 " + JSON.stringify(m.cands[0]));
  ok(!(await ev("window.__pwn")) && (await txt(".abil-c .abil-nm")) === XSS && !(await has(".abil-c img")) && !(await has("#abil-form")), "꾸밈 글 이름은 글자로만 · 폼 닫힘");
  /* 조합 — 목록에서 두 개 담아 등록 */
  await hop("#today/ops/skills"); await must(row("skill:demo-app-check")); await must('[data-act="abilpart"][data-k="skill:demo-app-check"]');
  ok(/조합 후보에 담았어요 \(1개\)/.test(await txt(".abil-i.open .abil-msg")) && /아직 저장 전/.test(await txt(".abil-i.open .abil-msg")), "담기 안내 — 저장 전이라고 적음");
  await must('[data-act="abilpart"][data-k="skill:demo-app-check"]'); ok(/이미 담겨 있어요/.test(await txt(".abil-i.open .abil-msg")), "두 번은 안 담김");
  await must(row("agent:demo-app-verifier")); await must('[data-act="abilpart"][data-k="agent:demo-app-verifier"]');
  await hop("#today/ops/skills/cand");
  ok((await ev(`document.querySelectorAll('.abil-pl li').length`)) === 2 && /묶을 항목 2 \/ 8/.test(await txt(".abil-parts")), "폼에 담긴 둘");
  await must('.abil-pl [data-act="abilpartx"][data-k="agent:demo-app-verifier"]'); ok(await type("#abil-fn", "앱 검수 묶음"));
  await must('[data-act="abilfsave"]'); await sleep(150); ok(/둘 이상/.test(await txt("#abil-form .abil-msg")), "조합은 둘 이상");
  await hop("#today/ops/skills"); await must(row("agent:demo-code-reviewer")); await must('[data-act="abilpart"][data-k="agent:demo-code-reviewer"]'); await hop("#today/ops/skills/cand");
  ok((await ev(`document.querySelector('#abil-fn').value`)) === "앱 검수 묶음", "쓰던 이름 그대로");
  await must('[data-act="abilfsave"]'); await saved(/후보로 등록했어요/);
  m = await mg(); const id2 = m.cands[0].id;
  ok(m.cands.length === 2 && m.cands[0].kind === "combo" && JSON.stringify(m.cands[0].parts) === JSON.stringify(["skill:demo-app-check", "agent:demo-code-reviewer"]), "조합 저장 " + JSON.stringify(m.cands[0]));
  ok(/묶음 · demo-app-check · demo-code-reviewer/.test(await txt(".abil-c")) && /후보·조합\s*2/.test(await txt('.abil-tab[aria-current="page"]')) && /후보 2개 · 후보 2/.test(await txt("#today-abil")), "화면 — 묶음 · 수");
  ok(await pick(`select[data-abc="st"][data-k="${id2}"]`, "review")); await saved(/후보 기록을 저장했어요/);
  ok(await pick(`select[data-abc="cost"][data-k="${id2}"]`, "paid")); await saved(/후보 기록을 저장했어요/);
  m = await mg(); ok(m.cands[0].st === "review" && m.cands[0].cost === "paid" && /검토 중/.test(await txt(".abil-c .ops-pill")), "상태 · 비용 저장");
  await must(`[data-act="abilced"][data-id="${id1}"]`); await waitFor(`document.querySelector('#abil-form')`);
  ok(/후보 고치기/.test(await txt("#abil-form")) && (await ev(`document.querySelector('#abil-fn').value`)) === XSS, "✏ → 폼에 옛 값");
  ok(await type("#abil-fn", "앱 검수 묶음")); await must('[data-act="abilfkind"][data-v="agent"]'); await must('[data-act="abilfsave"]'); await saved(/고친 내용을 저장했어요/);
  m = await mg(); ok(m.cands[1].name === "앱 검수 묶음" && m.cands[1].kind === "agent" && m.cands[1].id === id1, "고치기 저장(종류가 다르면 같은 이름 가능)");
  await must(`[data-act="abilcdel"][data-id="${id2}"]`); ok(/빼요\?/.test(await txt(".abil-c")) && (await mg()).cands.length === 2, "🗑 → 한 번 더 묻기(아직 안 뺌)");
  await must('[data-act="abilcdelno"]'); ok(!(await has('[data-act="abilcdelok"]')), "그대로");
  await must(`[data-act="abilcdel"][data-id="${id2}"]`); await must(`[data-act="abilcdelok"][data-id="${id2}"]`); await saved(/후보를 뺐어요/);
  ok((await mg()).cands.length === 1 && (await ev(`document.querySelectorAll('.abil-c').length`)) === 1, "빼기");
  await must('.abil-msg [data-act="abilundo"]'); await saved(/되돌렸어요/);
  m = await mg(); ok(m.cands.length === 2 && m.cands[0].id === id2 && m.cands[0].st === "review", "되돌리기 → 제자리 · 값 그대로");
  await home("#today/ops/skills/cand", false); await waitFor(abReady);
  ok((await ev(`document.querySelectorAll('.abil-c').length`)) === 2 && !(await has("#abil-form")), "새로고침 뒤에도 후보 둘 · 끝낸 폼은 안 남음");
  ok(!(await ev("window.__pwn")) && (await docsLike("/^(ops\\.cmd|cmd)\\//")) === 0 && await catSame(), "꾸밈 글 안 돎 · 명령 문서 0 · 맥 목록 그대로");
});

await test(7, "저장 실패 · 다른 기기 — 화면 그대로 · 덮지 않음 · 사이에 바뀌면 저장 안 함", async () => {
  await abil(); const K = "skill:demo-seo-script";
  await must(row(K));
  await ev(`localStorage.setItem("__fail", JSON.stringify({ insert: "marks/abil", update: "marks/abil", upsert: "marks/abil" })), true`);
  await must(`[data-act="abilst"][data-k="${K}"][data-v="block"]`); await saved(/저장하지 못했어요/);
  ok((await mg()) === null && /검토 필요/.test(await txt(`${row(K)} .abil-st`)) && (await ev(`document.querySelector('.abil-msg').classList.contains('err')`)), "실패 — 서버에 없음 · 화면은 그대로(새로 생긴 항목이라 검토 필요) · 경고색");
  await ev(`localStorage.removeItem("__fail"), true`);
  await must(`[data-act="abilst"][data-k="${K}"][data-v="block"]`); await saved(/상태를 저장했어요/); ok((await mg()).marks[K].st === "block", "다시 누르면 저장");
  /* 다른 기기가 다른 항목을 바꿈 → 내 저장은 그 위에 덧붙는다 */
  await ev(`(() => { const d = JSON.parse(JSON.stringify(window.__fakeDocs()["marks/abil"].data)); d.marks["agent:demo-app-verifier"] = { st: "hold", at: Date.now() }; d.cands = [{ id: "c-otherdev01", kind: "skill", name: "다른 기기 후보", memo: "", parts: [], st: "cand", chk: "none", cost: "unknown", at: 1, madeAt: 1 }]; window.__fakeRemoteSet("marks/abil", d); return true; })()`);
  await waitFor(`/보류/.test((document.querySelector('${row("agent:demo-app-verifier")} .abil-st') || {}).textContent || "")`, 4000, "다른 기기 변경이 화면에");
  await must(`[data-act="abilst"][data-k="${K}"][data-v="review"]`); await saved(/상태를 저장했어요/);
  let m = await mg(); ok(m.marks[K].st === "review" && m.marks["agent:demo-app-verifier"].st === "hold" && m.cands.length === 1, "다른 기기 기록을 덮지 않음");
  /* 읽고 쓰는 사이에 바뀜 — 쓰지 않고 알린다 */
  await ev(`(() => { const B = window.BRAINY, put = B.put; window.__realPut = put; B.put = function (p, d, at) { const cur = JSON.parse(JSON.stringify(window.__fakeDocs()["marks/abil"].data)); cur.marks["skill:demo-app-debug"] = { st: "hold", at: Date.now() }; window.__fakeRemoteSet("marks/abil", cur); B.put = put; return put(p, d, at); }; return true; })()`);
  await must(`[data-act="abilst"][data-k="${K}"][data-v="hold"]`); await saved(/다른 곳에서 먼저 바뀌어 저장하지 않았어요/);
  m = await mg(); ok(m.marks[K].st === "review" && m.marks["skill:demo-app-debug"].st === "hold", "사이에 바뀌면 내 것은 안 씀 · 다른 기기 값은 그대로");
  await waitFor(`/보류/.test((document.querySelector('${row("skill:demo-app-debug")} .abil-st') || {}).textContent || "")`, 4000, "최신 기록을 다시 받음");
  await must(`[data-act="abilst"][data-k="${K}"][data-v="hold"]`); await saved(/상태를 저장했어요/);
  m = await mg(); ok(m.marks[K].st === "hold" && m.marks["skill:demo-app-debug"].st === "hold" && m.marks["agent:demo-app-verifier"].st === "hold", "한 번 더 누르면 셋 다 남음");
  /* 맥 목록에서 사라진 항목 — 표시를 새로 못 단다 */
  await ev(`(() => { const d = JSON.parse(JSON.stringify(window.__fakeDocs()["ops.abil/main"].data)); d.items = d.items.filter(r => r[0] !== "demo-only-acct"); d.updatedAt = Date.now(); window.__fakeRemoteSet("ops.abil/main", d); return true; })()`);
  await refetch();
  await waitFor(`/목록\\s*71/.test(document.querySelector('.abil-tab[aria-current="page"]').textContent)`, 4000, "맥 새 목록 반영");
  ok(!(await has(row("skill:demo-only-acct"))), "사라진 항목은 목록에 없음");
  /* 이 화면이 모르는 새 판의 관리 기록 — 보기만, 쓰지 않는다 */
  const before = JSON.stringify(await mg());
  await ev(`(() => { const d = JSON.parse(${JSON.stringify(before)}); d.version = 2; d.future = { keep: "me" }; window.__fakeRemoteSet("marks/abil", d); return true; })()`);
  await waitFor(`/이 화면보다 새 판/.test(document.querySelector('.abil-top').textContent)`, 4000, "새 판 안내");
  ok(await ev(`[...document.querySelectorAll('.abil-i.open [data-act="abilst"], .abil-i.open select')].every(e => e.disabled)`), "새 판이면 저장 단추가 꺼짐");
  const now2 = await mg(); ok(now2.version === 2 && now2.future.keep === "me" && now2.marks[K].st === "hold", "모르는 칸을 지우지 않음");
});

await test(8, "변경내역 — 내 기록 · 직전 변경 되돌리기 · 맥 변화 · 뺀 것", async () => {
  await abil(); const K = "skill:demo-content-check";
  await must(row(K)); await must(`[data-act="abilst"][data-k="${K}"][data-v="review"]`); await saved(/상태를 저장했어요/);
  ok(await pick(`select[data-abs="cost"][data-k="${K}"]`, "paid")); await saved(/비용 기록을 저장했어요/);
  await hop("#today/ops/skills/log");
  const t = await txt("#today-abil");
  ok(/내가 고친 기록\s*2/.test(t) && /demo-content-check — 상태: 기존 선별 → 검토 중/.test(t) && /유료 호출/.test(t), "내 기록 " + t.slice(0, 300));
  ok(/맥 목록이 바뀐 것\s*2/.test(t) && /스킬 demo-seo-script — 새로 생김 \(볼트 공통\)/.test(t) && /에이전트 demo-code-reviewer — 내용 바뀜/.test(t), "맥 변화");
  ok(/이름 · 모양이 안 맞음 1 · 같은 출처 겹침 1/.test(t) && /너무 큼 0 · 출처 폴더 밖 1/.test(t), "뺀 것 수");
  ok(/직전 변경 · demo-content-check 상태/.test(await txt(".abil-undo")), "직전 변경 줄");
  await must('.abil-undo [data-act="abilundo"]'); await saved(/되돌렸어요/);
  const m = await mg(); ok(m.marks[K].cost === undefined && m.marks[K].st === "review" && m.undo === null && m.log.length === 3 && !(await has(".abil-undo")), "직전 한 번만 되돌림 · 기록에 남음");
  await home("#today/ops/skills/log", false); await waitFor(abReady); ok(/내가 고친 기록\s*3/.test(await txt("#today-abil")) && /되돌림/.test(await txt(".abil-log")), "다시 열어도 기록 그대로");
});

await test(9, "폰 390 · 320(터치) · 컴퓨터 1280 — 가로 넘침 없음 · 44px", async () => {
  try {
    await size(390, 844, true); await abil();
    await must(row("skill:demo-app-check")); await must('[data-act="abilst"][data-k="skill:demo-app-check"][data-v="review"]'); await saved(/상태를 저장했어요/);
    await must('[data-act="abilpart"][data-k="skill:demo-app-check"]'); await must(row("agent:demo-app-verifier")); await must('[data-act="abilpart"][data-k="agent:demo-app-verifier"]');
    await hop("#today/ops/skills/cand"); ok(await type("#abil-fn", "아주 긴 이름의 조합 후보 — 줄이 넘치지 않는지 보는 가상 이름입니다 가나다라마바사")); await must('[data-act="abilfsave"]'); await saved(/후보로 등록했어요/);
    await must('[data-act="abilfnew"][data-v="skill"]');
    const measure = () => ev(`(() => {
      const VIS = e => { const r = e.getBoundingClientRect(); return r.height > 0 && r.width > 0; };
      return { over: document.documentElement.scrollWidth - innerWidth, wide: [...document.querySelectorAll('#app .abil *')].filter(VIS).filter(e => e.getBoundingClientRect().right > innerWidth + 1).map(e => e.className || e.tagName).slice(0, 4),
        small: [...document.querySelectorAll('#app .abil button, #app .abil a.btn, #app .abil a.chip, #app .abil input, #app .abil select')].filter(VIS).filter(b => b.getBoundingClientRect().height < 43.5 || b.getBoundingClientRect().width < 43.5).map(b => (b.textContent.trim().slice(0, 16) || b.id || b.tagName) + " " + Math.round(b.getBoundingClientRect().width) + "x" + Math.round(b.getBoundingClientRect().height)),
        tabs: [...document.querySelectorAll('.abil-tab')].filter(VIS).length };
    })()`);
    for (const w of [390, 320]) {
      await size(w, w === 320 ? 640 : 844, true);
      for (const sub of ["", "/reco", "/cand", "/log"]) {
        await home("#today/ops/skills" + sub, false); await waitFor(abReady); await sleep(150);
        if (sub === "") { await must(row("skill:demo-app-check")); await sleep(100); }
        if (sub === "/reco") { await must('.abil-sits [data-v="dev"]'); await sleep(100); }
        const m = await measure();
        ok(m.over <= 1 && !m.wide.length, `${w} ${sub || "목록"} 가로 넘침 ${m.over} · ${JSON.stringify(m.wide)}`);
        ok(!m.small.length, `${w} ${sub || "목록"} 44px 안 되는 것: ${JSON.stringify(m.small)}`);
        ok(m.tabs === 4, `${w} ${sub || "목록"} 보기 넷`);
      }
      await home("#today/ops", false); await waitFor(`document.querySelector('.ops-find #abil-go')`);
      const g = await ev(`(() => { const r = document.querySelector('#abil-go').getBoundingClientRect(), q = document.querySelector('#ops-q').getBoundingClientRect(); return { h: r.height, w: r.width, right: r.right, top: r.top, qw: q.width, qtop: q.top, over: document.documentElement.scrollWidth - innerWidth }; })()`);
      ok(g.h >= 43.5 && g.w >= 43.5 && g.right <= w + 1 && g.over <= 1 && Math.abs(g.top - g.qtop) < 2 && g.qw >= 80, `${w} 찾기 줄의 들어가는 단추 — 44px · 안 넘침 · 찾기 칸과 한 줄 ${JSON.stringify(g)}`);
      /* 폰 첫 화면에 「내 결정」 첫 줄이 남는지는 tests/home/ops-board.mjs 3 이 본다(이 단추는 줄을 더하지 않는다) */
    }
    await size(1280, 900); await home("#today/ops/skills", false); await waitFor(abReady);
    const m = await measure(); ok(m.over <= 1 && !m.wide.length, `1280 가로 넘침 ${m.over} · ${JSON.stringify(m.wide)}`);
  } finally { await size(1280, 900); }
});

await test(10, "연결 — 모르는 판 형식 · 맥 새 목록은 스스로 안 받음 · 지금 다시 받기로 반영", async () => {
  const seed = JSON.parse(JSON.stringify(SEED)); seed["ops.abil/main"] = { version: 9, items: [] };
  await reseed(seed);
  try {
    await abil(); const n0 = await settle();
    ok(/목록 모양이 달라 읽지 못했어요/.test(await txt("#today-abil")) && !(await has("#abil-list")), "모르는 판 — 안내만");
    await hop("#today/ops/skills/reco"); ok(/목록 모양이 달라/.test(await txt("#today-abil")), "추천도 목록이 있어야");
    await hop("#today/ops/skills");
    const g0 = await gets(); ok(g0 === 1, "여기까지 목록은 화면을 열 때 한 번만 받음(보기를 바꿔도 그대로) — " + g0);
    await ev(`(() => { const d = ${JSON.stringify(CAT)}; d.updatedAt = Date.now(); window.__fakeRemoteSet("ops.abil/main", d); return true; })()`);
    await sleep(700);
    ok(/목록 모양이 달라 읽지 못했어요/.test(await txt("#today-abil")) && !(await has("#abil-list")) && (await gets()) === g0, "맥이 새 목록을 올려도 스스로 받지 않음(실시간으로 밀려오지 않음 — 하루 한 번 올라오는 목록이라 열 때 · 30분 뒤 · 다시 받기에만)");
    await refetch();
    await waitFor(`document.querySelector('#abil-list') && /목록\\s*72/.test(document.querySelector('.abil-tab[aria-current="page"]').textContent)`, 5000, "다시 받으면 맥이 올린 새 목록");
    ok(/맥 목록 .* 바뀜 · 방금/.test(await txt("#abil-age")), "기준 시각 " + await txt("#abil-age"));
    await must('[data-act="abilrefresh"]'); await waitFor(`!document.querySelector('[data-act="abilrefresh"]').disabled && /다시 받기/.test(document.querySelector('[data-act="abilrefresh"]').textContent)`, 5000, "다시 받기 끝");
    ok((await names()).length === 40 && (await since(n0)).length === 0, "다시 받기는 읽기만 " + JSON.stringify(await since(n0)));
    ok((await gets()) === g0 + 2, "누른 만큼만 받음(두 번) — " + await gets());
  } finally { await reseed(SEED); }
});

await test(11, "판 · 출처에 묶기 — 검토 전엔 추천 안 함 · 승인하면 나옴 · 판/출처가 바뀌면 다시 검토 · 보류는 남음", async () => {
  await abil(); const n0 = await settle();
  const S = "skill:demo-sales-pitch", N = "skill:demo-seo-script", D = "skill:demo-app-debug";
  const pill = (k) => txt(`${row(k)} .abil-st`), rn = () => ev(`[...document.querySelectorAll('.abil-reco .abil-nm')].map(e => e.textContent)`);
  const pressed = () => ev(`[...document.querySelectorAll('.abil-i.open [data-act="abilst"]')].filter(b => b.getAttribute('aria-pressed') === 'true').map(b => b.getAttribute('data-v'))`);
  const remote = async (fn) => { await ev(`(() => { const d = JSON.parse(JSON.stringify(window.__fakeDocs()["ops.abil/main"].data)); d.items.forEach(${fn}); d.updatedAt = Date.now(); window.__fakeRemoteSet("ops.abil/main", d); return true; })()`); await refetch(); };
  ok(/기존 선별/.test(await pill("skill:demo-app-check")) && /검토 필요/.test(await pill(N)) && /검토 필요/.test(await pill(S)) && /검토 필요/.test(await pill("command:demo-vault-cmd")) && /목록만/.test(await pill("skill:demo-only-acct")), "기본 상태 — 연결된 것만 기존 선별 · 새로 생김/연결 안 됨/명령은 검토 필요");
  await must(row(N)); ok(/맥 목록에 새로 생긴 항목/.test(await txt(".abil-i.open .abil-d")) && /추천에 안 나와요 — 검토 전/.test(await txt(".abil-i.open .abil-d")), "새로 생긴 항목 — 검토 전 추천 안 함");
  await must(row(S)); let d = await txt(".abil-i.open .abil-d");
  ok(/검토 전이에요 — 어느 도구에도 연결돼 있지 않아요/.test(d) && /「차단」해도 맥에서 실행이 막히지 않아요/.test(d) && (await pressed()).length === 0, "연결 안 된 선별 — 까닭 · 기록일 뿐이라는 말 · 눌린 상태 없음 " + d.slice(0, 200));
  await must(`[data-act="abilst"][data-k="${S}"][data-v="ok"]`); await saved(/상태를 저장했어요/);
  ok(await pick(`select[data-abs="chk"][data-k="${S}"]`, "pass")); await saved(/검사 기록을 저장했어요/);
  let m = (await mg()).marks[S]; d = await txt(".abil-i.open .abil-d");
  ok(m.st === "ok" && m.sv === "pick@aaaaaaaa" && m.chk === "pass" && m.cv === "pick@aaaaaaaa", "승인 · 검사는 그 출처 · 판과 함께 저장 " + JSON.stringify(m));
  ok(/승인/.test(await pill(S)) && /추천 대상이에요/.test(d) && /내가 이 판\(aaaaaaaa · 볼트 선별\)에 적은 승인/.test(d) && JSON.stringify(await pressed()) === JSON.stringify(["ok"]) && /검사 통과/.test(await txt(`${row(S)} .abil-meta`)), "화면 — 승인 · 추천 대상 · 검사 통과");
  await must(row(D)); await must(`[data-act="abilst"][data-k="${D}"][data-v="hold"]`); await saved(/상태를 저장했어요/);
  await hop("#today/ops/skills/reco"); await must('.abil-sits [data-v="sales"]'); await sleep(150);
  ok(JSON.stringify(await rn()) === JSON.stringify(["demo-sales-pitch"]) && (await txt(".abil-reco .abil-rst")) === "승인" && /아직 어느 도구에도 연결돼 있지 않아요/.test(await txt(".abil-reco")), "승인한 뒤에는 추천에 나옴(연결 안 됨은 그대로 적음) " + JSON.stringify(await rn()));
  /* 맥이 새 목록을 올림 — 이름은 같고 판만 바뀜 */
  await remote(`r => { if (r[0] === "demo-sales-pitch" || r[0] === "demo-app-debug") r[5] = "eeeeeeee"; }`);
  await waitFor(`/찾지 못했어요/.test(document.querySelector('#abil-reco').textContent)`, 5000, "판이 바뀌면 추천에서 빠짐");
  await hop("#today/ops/skills"); await waitFor(`/검토 필요/.test((document.querySelector('${row(S)} .abil-st') || {}).textContent || "")`, 4000, "판 바뀐 승인 → 검토 필요");
  ok(/판 바뀜/.test(await txt(`${row(S)} .abil-meta`)) && !/검사 통과/.test(await txt(`${row(S)} .abil-meta`)) && /보류/.test(await pill(D)), "꼬리표 — 판 바뀜 · 검사 통과는 안 넘어옴 · 보류는 판이 바뀌어도 남음");
  m = (await mg()).marks[S]; ok(m.st === "ok" && m.sv === "pick@aaaaaaaa" && onlyMine(await since(n0)), "서버 기록은 그대로(화면이 스스로 고쳐 쓰지 않음)");
  await must(row(S)); d = await txt(".abil-i.open .abil-d");
  ok(/승인을 적은 뒤 판이나 출처가 바뀌었어요/.test(d) && /다시 검토해 주세요/.test(d) && (await pressed()).length === 0 && (await ev(`document.querySelector('select[data-abs="chk"][data-k="${S}"]').value`)) === "none", "자세히 — 다시 검토 안내 · 승인 단추 안 눌림 · 검사 안 함 " + d.slice(0, 200));
  await must(`[data-act="abilst"][data-k="${S}"][data-v="ok"]`); await saved(/상태를 저장했어요/);
  const all = await mg(); m = all.marks[S];
  ok(m.sv === "pick@eeeeeeee" && m.cv === "pick@aaaaaaaa" && /판 바뀜/.test(all.log[0].from) && /^승인/.test(all.log[0].to) && /승인/.test(await pill(S)), "다시 승인 → 새 판에 묶임 · 기록에 판 바뀜 " + JSON.stringify(all.log[0]));
  ok((await ev(`document.querySelector('select[data-abs="chk"][data-k="${S}"]').value`)) === "none" && !/검사 통과/.test(await txt(`${row(S)} .abil-meta`)), "다시 승인해도 옛 판의 검사 통과는 안 살아남");
  await hop("#today/ops/skills/reco"); await waitFor(`document.querySelectorAll('.abil-reco .abil-nm').length === 1`, 4000, "다시 승인한 뒤 추천에 나옴");
  /* 판은 같고 출처만 바뀜(볼트 선별 → 볼트 공통) */
  await remote(`r => { if (r[0] === "demo-sales-pitch") r[2] = "common"; }`);
  await waitFor(`/찾지 못했어요/.test(document.querySelector('#abil-reco').textContent)`, 5000, "출처가 바뀌어도 추천에서 빠짐");
  await hop("#today/ops/skills"); ok(/검토 필요/.test(await pill(S)) && /보류/.test(await pill(D)), "출처 바뀐 승인 → 검토 필요 · 보류는 그대로");
  ok((await others()) === 0 && onlyMine(await since(n0)), "명령 · AI 요청 0 · 쓴 것은 관리 기록뿐 " + JSON.stringify(await since(n0)));
});

await test(12, "받는 때 — 일반 홈에서는 목록을 안 받음 · 열 때 한 번 · 다녀오기 · 다시 받기 · 늦게 옴 · 실패 · 다시 열기", async () => {
  /* ① 일반 홈 — 오늘 · 업무 현황 · 업무 항목. 맥이 그 사이 새 목록을 올려도 받지 않는다 */
  await home("#today"); const n0 = await settle();
  ok(!(await has("#today-abil")) && (await gets()) === 0, "#today — 목록 받기 0번 (" + await gets() + ")");
  ok(await ev(`!/["']ops\\.abil["']/.test(document.documentElement.outerHTML)`), "홈이 켤 때 통째로 받는 묶음에 맥 목록(ops.abil)이 없음");
  await hop("#today/ops"); await waitFor(`document.querySelector('#abil-go')`, 6000, "업무 현황의 들어가는 단추");
  await hop("#today/ops/b-rev"); await waitFor(`document.querySelector('#ops-d-b-rev')`, 5000, "업무 항목 자세히");
  await ev(`(() => { const d = JSON.parse(JSON.stringify(window.__fakeDocs()["ops.abil/main"].data)); d.updatedAt = Date.now(); window.__fakeRemoteSet("ops.abil/main", d); return true; })()`); await sleep(600);
  ok((await gets()) === 0 && !(await has("#today-abil")), "업무 현황 · 업무 항목 · 맥이 새 목록을 올림 — 여전히 0번 (" + await gets() + ")");
  /* ② 화면을 열면 한 번 */
  await hop("#today/ops/skills"); await waitFor(abReady, 8000, "스킬·에이전트 화면"); await sleep(150);
  ok((await gets()) === 1 && /목록\s*72/.test(await txt('.abil-tab[aria-current="page"]')) && (await names()).length === 40, "열 때 한 번 받아 목록 72 (" + await gets() + ")");
  /* ③ 보기 넷 · 다른 화면에 다녀와도 받아 둔 것을 씀 */
  for (const h of ["#today/ops/skills/reco", "#today/ops/skills/cand", "#today/ops/skills/log", "#today/ops/skills", "#today/ops", "#today", "#today/ops/skills"]) await hop(h);
  await waitFor(abReady); ok((await gets()) === 1 && /목록\s*72/.test(await txt('.abil-tab[aria-current="page"]')) && !/받는 중/.test(await txt("#abil-age")), "보기를 바꾸고 다녀와도 한 번 · 목록은 바로 보임 (" + await gets() + ")");
  /* ④ 다시 받기 — 겹쳐 눌러도 한 번. 늦게 오는 동안 목록은 그대로 보이고 단추만 꺼짐 */
  /* 가짜 서버의 get 기록은 지연이 끝난 뒤에 생긴다. 호출부터 응답 전까지는 시작 횟수를 따로 센다. */
  await ev(`(() => { const B=window.BRAINY; window.__oldFetch=B.fetch; window.__started=0;
    B.fetch=function(p){ if(p==="ops.abil/main") window.__started++; return window.__oldFetch.apply(B,arguments); };
    localStorage.setItem("__latp", JSON.stringify({ "ops.abil/main": 1200 })); return true; })()`);
  try {
    await ev(`(() => { for (let i = 0; i < 3; i++) { const b = document.querySelector('[data-act="abilrefresh"]'); if (b && !b.disabled) b.click(); } return true; })()`); await sleep(250);
    ok((await ev(`document.querySelector('[data-act="abilrefresh"]').disabled`)) && /받는 중/.test(await txt('[data-act="abilrefresh"]')) && (await names()).length === 40 && (await ev("window.__started")) === 1, "받는 동안 — 단추 꺼짐 · 목록 그대로 · 세 번 눌러도 요청 한 번 (" + await gets() + ")");
    await hop("#today/ops/skills/reco"); await hop("#today/ops/skills"); ok((await ev("window.__started")) === 1, "받는 중에 보기를 바꿔도 겹쳐 받지 않음");
    await waitFor(abReady, 5000, "늦게 온 답"); ok((await gets()) === 2 && /목록\s*72/.test(await txt('.abil-tab[aria-current="page"]')), "답이 오면 단추가 다시 켜짐");
  } finally { await ev(`window.BRAINY.fetch=window.__oldFetch, localStorage.removeItem("__latp"), true`); }
  /* ⑤ 실패 — 받아 둔 목록을 지우지 않고 알린다 · 스스로 되풀이해 받지 않는다 · 다시 누르면 풀림 */
  await ev(`(() => { const B = window.BRAINY, f = B.fetch; B.fetch = function (p) { if (p !== "ops.abil/main") return f.apply(B, arguments); B.fetch = f; window.__FAKELOG.push(["get", p]); return Promise.reject(Object.assign(new Error("가상 실패"), { code: "unavailable" })); }; return true; })()`);
  await must('[data-act="abilrefresh"]'); await waitFor(`/서버가 목록을 주지 않았어요 \\(unavailable\\)/.test(document.querySelector('.abil-top').textContent)`, 4000, "실패 안내");
  ok(/이전 자료예요/.test(await txt(".abil-top")) && (await names()).length === 40 && /목록\s*72/.test(await txt('.abil-tab[aria-current="page"]')) && !(await ev(`document.querySelector('[data-act="abilrefresh"]').disabled`)), "실패 — 이전 목록 그대로 · 언제 받은 것인지 알림 · 단추 켜짐");
  for (const h of ["#today/ops/skills/reco", "#today/ops/skills"]) await hop(h); await sleep(500);
  ok((await gets()) === 3, "실패 직후 다시 그려도 스스로 되풀이하지 않음 (" + await gets() + ")");
  await refetch(); await waitFor(`!/서버가 목록을 주지 않았어요/.test(document.querySelector('.abil-top').textContent)`, 4000, "다시 받으면 안내가 사라짐");
  ok((await gets()) === 4 && (await since(n0)).length === 0 && (await others()) === 0, "받기는 읽기만 — 쓴 것 · 명령 · AI 요청 0 " + JSON.stringify(await since(n0)));
  /* ⑥ 새로고침 — 그 쪽에서 다시 한 번(이 기기에 남겨 두지 않으므로) · 일반 홈으로 새로 열면 0 */
  await home("#today/ops/skills", false); await waitFor(abReady); ok((await gets()) === 1 && (await names()).length === 40, "새로고침 뒤 한 번 (" + await gets() + ")");
  await home("#today", false); await sleep(600); ok((await gets()) === 0, "일반 홈으로 다시 열면 0번 (" + await gets() + ")");
});

await test(13, "맥 격리 현황 — 후보·조합 탭 · 상태 · 시각 · 수 · 종류 · 이유 · 사람 후보와 따로 · 펼치기뿐 · 확인 불가 · 320", async () => {
  const G = "#abil-guard", gt = () => txt(G);
  const inside = () => ev(`(() => { const g = document.querySelector('#abil-guard'); return { acts: [...g.querySelectorAll('[data-act]')].map(e => e.getAttribute('data-act')), ctl: g.querySelectorAll('select, input, textarea, a, [data-k], [data-id], [data-abc], [data-abs]').length, cards: g.querySelectorAll('.abil-c').length, btn: g.querySelectorAll('button').length }; })()`);
  try {
    await abil("/cand"); const n0 = await settle(), g0 = await gets();
    let t = await gt();
    const health = await txt("#abil-health");
    ok(/주간 모의시험 13건 통과/.test(health) && /진행기 신호/.test(health) && /실제 재조합은 대기/.test(health), "실제 지연과 모의 통과 구분");
    ok(/맥 격리 현황/.test(t) && /맥 자동 기록 · 보기만/.test(t) && (await txt(G + " .ops-pill")) === "보류" && !/확인 불가/.test(t), "제목 · 딱지 · 상태 " + t.slice(0, 120));
    ok(/기준/.test(await txt("#abil-gt")) && /2시간 전/.test(await txt("#abil-gt")), "기준 시각 " + await txt("#abil-gt"));
    ok(/검토 대기\s*3/.test(t) && /막힘\s*1/.test(t) && /검토함\s*12/.test(t) && /되돌림\s*2/.test(t) && /추가 AI 호출\s*0/.test(t), "수 " + t);
    ok(/최근 3개 보기 — 종류 · 이유/.test(await txt(G + ' [data-act="abilguard"]')) && (await ev(`document.querySelector('#abil-guard [data-act="abilguard"]').getAttribute('aria-expanded')`)) === "false" && !(await has("#abil-gl")), "항목은 접혀 있음");
    ok(/보기만/.test(t) && /단추가 없어요/.test(t), "보기만이라는 말");
    let i = await inside(); ok(JSON.stringify(i.acts) === JSON.stringify(["abilguard"]) && i.ctl === 0 && i.cards === 0 && i.btn === 1, "카드 안 — 누르는 것은 펼치기 하나 · 고르기 · 쓰기 · 링크 · 항목 단추 없음 " + JSON.stringify(i));
    ok(await ev(`(() => { const g = document.querySelector('#abil-guard'), m = document.querySelector('.abil-mine'); return !!m && !!(g.compareDocumentPosition(m) & Node.DOCUMENT_POSITION_FOLLOWING) && getComputedStyle(g).borderTopStyle === "dashed"; })()`) && /내가 적은 후보\s*0/.test(await txt(".abil-mine")) && /아직 등록한 후보가 없어요/.test(await txt("#today-abil")), "맥 기록(점선 칸) 아래 「내가 적은 후보」 — 맥 항목 3개는 후보 수에 안 셈");
    await must(G + ' [data-act="abilguard"]'); t = await gt();
    ok((await ev(`document.querySelectorAll('#abil-gl li').length`)) === 3 && (await ev(`document.querySelector('#abil-guard [data-act="abilguard"]').getAttribute('aria-expanded')`)) === "true" && /최근 3개 접기/.test(t), "펼치면 세 줄");
    ok(/스킬 · 새로 만들기/.test(t) && /에이전트 · 조합/.test(t) && /막힘/.test(t) && /이유 · 위험 확인/.test(t) && /이유 · 같은 일이 되풀이됨/.test(t) && /이유 · 품질 보완/.test(t) && /번호 0a1b2c3d4e5f6071/.test(t), "종류 · 방식 · 상태 · 이유 · 번호 " + t.slice(0, 400));
    i = await inside(); ok(JSON.stringify(i.acts) === JSON.stringify(["abilguard"]) && i.ctl === 0 && i.btn === 1, "펼쳐도 항목마다 누르는 것이 없음 " + JSON.stringify(i));
    ok((await since(n0)).length === 0 && (await others()) === 0 && (await gets()) === g0 && (await mg()) === null && await catSame(), "펼치기는 서버에 아무것도 안 보냄 · 목록도 다시 안 받음 · 맥 목록 그대로 " + JSON.stringify(await since(n0)));
    /* 사람이 적는 후보를 하나 등록 — 맥 기록과 섞이지 않는다 */
    await must('[data-act="abilfnew"][data-v="skill"]'); await waitFor(`document.querySelector('#abil-form')`); ok(await type("#abil-fn", "사람이 적은 가상 후보")); await must('[data-act="abilfsave"]'); await saved(/후보로 등록했어요/);
    ok((await ev(`document.querySelectorAll('.abil-c').length`)) === 1 && /내가 적은 후보\s*1/.test(await txt(".abil-mine")) && /후보·조합\s*1/.test(await txt('.abil-tab[aria-current="page"]')) && (await mg()).cands.length === 1 && (await inside()).cards === 0 && !/사람이 적은 가상 후보/.test(await gt()), "사람 후보 1 · 맥 기록 칸은 그대로 따로");
    ok(await ev(`[...document.querySelectorAll('.abil-c select')].length === 3 && document.querySelectorAll('#abil-guard select').length === 0`), "상태 · 검사 · 비용 고르기는 사람 카드에만");
    await must(G + ' [data-act="abilguard"]'); ok(!(await has("#abil-gl")), "접기");
    /* 320(터치) — 펼친 채 가로 넘침 없음 · 44px */
    await size(320, 640, true); await home("#today/ops/skills/cand", false); await waitFor(abReady); await must(G + ' [data-act="abilguard"]'); await sleep(150);
    const m = await ev(`(() => { const VIS = e => { const r = e.getBoundingClientRect(); return r.height > 0 && r.width > 0; };
      return { over: document.documentElement.scrollWidth - innerWidth, wide: [...document.querySelectorAll('#app .abil *')].filter(VIS).filter(e => e.getBoundingClientRect().right > innerWidth + 1).map(e => e.className || e.tagName).slice(0, 4),
        small: [...document.querySelectorAll('#abil-guard button')].filter(VIS).filter(b => b.getBoundingClientRect().height < 43.5 || b.getBoundingClientRect().width < 43.5).length, rows: document.querySelectorAll('#abil-gl li').length }; })()`);
    ok(m.over <= 1 && !m.wide.length && m.small === 0 && m.rows === 3, "320 펼친 맥 격리 현황 — 가로 넘침 · 44px " + JSON.stringify(m));
    await size(1280, 900);
    /* 확인 불가 — 맥이 싣지 않음 · 파일 없음 · 오래됨 · 모양 다름(꾸밈 글). 수 · 항목 · 단추를 내지 않는다 */
    const cases = [[undefined, /아직 올리지 않았어요/], [{ v: 1, at: 0, state: "unknown", miss: "none" }, /파일이 없어요/], [Object.assign({}, GUARD, { at: NOW - 4 * 86400000 }), /4일 전/],
      [Object.assign({}, GUARD, { state: "<img src=x onerror=window.__pwn=3>", items: [Object.assign({}, GUARD.items[0], { reason: "<img src=x onerror=window.__pwn=4>" })] }), /모양이 약속과 달라요/]];
    for (const [gd, re] of cases) {
      const seed = JSON.parse(JSON.stringify(SEED)); if (gd === undefined) delete seed["ops.abil/main"].guard; else seed["ops.abil/main"].guard = gd;
      await reseed(seed); await abil("/cand"); t = await gt(); i = await inside();
      ok(/확인 불가/.test(await txt(G + " .ops-tag.t-warn")) && re.test(t) && i.acts.length === 0 && i.btn === 0 && !(await has(G + " .ops-pill")) && !(await has(G + " .abil-srcl")) && !(await has("#abil-gl")) && !(await has(G + " img")) && !(await ev("window.__pwn")), "확인 불가 " + re + " — " + t.slice(0, 160));
      await hop("#today/ops/skills"); ok(/목록\s*72/.test(await txt('.abil-tab[aria-current="page"]')), "격리 현황이 없어도 · 틀려도 목록은 그대로 " + re);
    }
  } finally { await size(1280, 900); await reseed(SEED); }
});

P.close(); chrome.close(); server.close();
const bad = results.filter(r => r[1] !== "통과");
console.log(`\n${results.length - bad.length}/${results.length} 통과`);
process.exit(bad.length ? 1 : 0);
