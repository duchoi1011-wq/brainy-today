#!/usr/bin/env node
/* 홈 아래 탭 개편(2026-12-27 다섯 칸 · 2026-12-29 💬 업무 대화 더해 여섯) 화면 시험 — 조립한 home/index.html 을 머리 없는 Chrome 으로, 서버만 가짜(tests/px/fake-supabase.js). 바깥 연결 없음.
   돌리기: python3 build.py && node tests/home/nav.mjs      (한 가지만: node tests/home/nav.mjs 3 · 화면 사진: SHOTS=폴더)
   1 아래 탭 여섯(2026-12-29 💬 업무 대화 맨 앞 · 주소 없이 열면 업무 대화) · #today = ▶ 업무진행 오늘 할 일 · 윗줄 칸 넷 · 옛 2단 탭 없음
   2 업무진행 ＋ 할 일 추가 — 중요도 고르고 담기 · 중요도 순 정렬(A 위) · 「내가 정한 순」 · 같은 일 막기 · 되돌리기
   3 루틴·기록 — 오늘 루틴 · 지난 기록 칸 · 다시 누르면 마지막 칸
   4 프로젝트·제안 — 프로젝트 목록 · 아침 · 저녁 · 확인 · 훅·예약(전체 · 거르기 · 줄 펼침 주소 · 뒤로)
   5 프로젝트에서 할 일 추가 — 미션 · 중요도 · 저장(프로젝트 지정) · 업무진행에 뜸 · 빼기 · 되돌리기 · 같은 일 막기
   6 옛 주소 — #notes/led · #notes/sug · #confirm · #today/ops · #notes/cal 이 맞는 탭 · 칸으로
   7 몸 · 학습 — 학습장 자료 칸 · 단어장 · 몸 가민 칸
   8 폰 390 · 320 — 가로 넘침 없음 · 아래 탭 · 윗줄 칸 44px · 글자 안 잘림
   9 업무진행 차례 — ☀️ 아침 확정(src 아침) 먼저 · 그 안에서 A~D · 직접 추가 A 는 뒤 · 하는 중은 맨 위 · 담은 순서
   10 아침 전체 승인(올림 · final) → 업무진행 「아침에 확정한 일」 — 대기 · 어제 문서는 안 보임 · 읽기만으론 안 바뀜 · 미룸 · 끝 · 보류 · 목록 밖 뺌 ·
      ＋ 담기 · ▶ 시작 · 안 함(day.out) · 모두 담기 · 오늘에서 빼면 다시 안 권함 · 되돌리기 · 폰 390/320
   11 「업무」 안 칸을 바꿔도 틀이 그대로 — 제안 일곱 칸은 제목 · 날짜 줄 · 오른쪽 단추 · 폭 · 윗줄 자리가 같고, 진행 · 프로젝트도 윗줄 폭이 같다(업무 대화만 두 칸이라 따로) (2026-12-29)
   12 화면 맨 위 줄의 🗂 조직도 — 모든 탭 · 대화 · 여섯 폭에서 보이고 눌리고(44px 터치) 한 개뿐, 줄이 안 겹치고 안 잘림 (2026-12-29)
   13 업무 세 보기(진행 · 프로젝트 · 제안)의 1단 · 2단 — 자리 · 높이 · 간격 · 모양 같음, 안 잘림, 2단 한 줄 · 폰 44px (2026-12-30)
   14 윗줄을 직접 누르면 제자리(늦은 위치 되돌리기로 안 튐 · 다시 와도 · 조금 내린 채 다른 보기 · 같은 칸 다시 · 작업실) · 아래 「업무」 탭은 맨 위 · 뒤로가기는 예전 자리 (2026-12-30)
   15 컴퓨터 업무 대화방 — 메시지 칸 넉넉(860 · 900 은 120 이상) · 쓰는 칸 · 보내기 아래 모서리까지 아래 탭 위(elementFromPoint) · 목적 카드 있는 방 · 없는 방 · 720 · 768 · 1050 (2026-12-30 검수 회귀) */
import http from "node:http";
import { readFileSync, existsSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { launch, openPage, sleep } from "../px/cdp.mjs";
import { SEED, TODAY } from "./fixtures.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const ONLY = process.argv[2] || "", ONLYS = ONLY.split(","), SHOTS = process.env.SHOTS || "";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const server = http.createServer((q, s) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  if (p === "/__blank") { s.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" }); s.end("<!doctype html><title>blank</title>"); return; }   /* 저장소 지우기용 빈 쪽 */
  const CPR = join(ROOT, "..", "content-plan"), cp = p.startsWith("/content-plan/");
  const f = cp ? join(CPR, p.slice("/content-plan".length)) : join(ROOT, p);
  if (!f.startsWith((cp ? CPR : ROOT) + "/") || !existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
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
    /* 앱이 없는 같은 주소의 빈 쪽에서 지운다 — 앱 화면에서 지우면 떠날 때(pagehide) 앱이 펼침 · 연 줄을 다시 써서 앞 시험의 상태가 남는다 */
    await P.send("Page.navigate", { url: BASE + "/__blank" }); await sleep(150);
    await ev(`localStorage.clear(), sessionStorage.clear(), indexedDB.deleteDatabase("brainy-cache"), true`); await sleep(100);
  }
  await P.send("Page.navigate", { url: BASE + path }); await sleep(200);
}
const homeReady = `document.querySelector('#app .head') && !/불러오는 중/.test(document.querySelector('#app').textContent.slice(0, 600))`;
async function home(hash, fresh = true) { await go("/home/index.html" + hash, { fresh }); await waitFor(homeReady, 12000, "홈 화면"); await sleep(300); }
const click = (sel) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.scrollIntoView({ block: "center" }); e.click(); return true; })()`);
/* 2026-12-23 오늘 실행 안쪽 탭 — 고른 칸 하나만 그린다. 루틴 · 기록 칸(QnA · 운동 · 식단)은 #today/routine, A·B 태스크 · 지금 한 걸음은 #today/pick 으로 들어간다 */
const doc = (p) => ev(`(window.__fakeDocs()[${JSON.stringify(p)}] || {}).data || null`);
const text = (sel) => ev(`(document.querySelector(${JSON.stringify(sel)}) || {}).textContent || ""`);
async function shot(name) {
  if (!SHOTS) return;
  mkdirSync(SHOTS, { recursive: true });
  const r = await P.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
  writeFileSync(join(SHOTS, name + ".png"), Buffer.from(r.data, "base64"));
}
const results = [];
async function test(no, name, fn) {
  if (ONLY && !ONLYS.includes(String(no))) return;
  const t0 = Date.now(); logs.length = 0;
  try { await fn(); if (logs.length) throw new Error("콘솔 오류: " + logs.slice(0, 4).join(" / ")); results.push([no, name, "통과", Date.now() - t0]); console.log(`✓ ${no}. ${name}`); }
  catch (e) { results.push([no, name, "실패: " + e.message, Date.now() - t0]); console.log(`✗ ${no}. ${name}\n   ${e.message}${logs.length ? "\n   콘솔: " + logs.slice(0, 5).join(" / ") : ""}`); }
}
const ok = (c, m) => { if (!c) throw new Error(m); };

const tabSel = () => ev(`[...document.querySelectorAll('.tabs .tab')].filter(b => b.getAttribute('aria-selected') === 'true').map(b => b.getAttribute('data-sec')).join()`);
const subSel = () => ev(`[...document.querySelectorAll('#sec-bar .sb-s, #sec-bar:not(.sb-work) .tj, #sv-proj')].filter(a => a.getAttribute('aria-selected') === 'true').map(a => a.id).join()`);
const dayItems = () => ev(`((window.__fakeDocs()["day/${TODAY}"] || {}).data || {}).items || []`);
const type = (sel, v) => ev(`(() => { const t = document.querySelector(${JSON.stringify(sel)}); if (!t) return false; t.focus(); t.value = ${JSON.stringify(v)}; t.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
const HUB = "가 프로젝트 큰 방향";

await test(1, "아래 탭 넷(「내 일」 맨 앞 = 업무 대화 + 업무진행) · 주소 없이 열면 업무 대화 · 업무 세 보기 · #today/run 도 업무", async () => {
  /* 2026-12-30 업무 세 탭 — 주소 없이 열면 업무진행 첫 화면(#work/now) · 윗줄 「제안 | 업무진행 | 업무파악」 · 옛 칸은 세부 */
  await go("/home/index.html", { fresh: true }); await waitFor(`!!document.getElementById("wt-now")`, 12000, "주소 없이 연 첫 화면"); await sleep(300);
  ok(await ev(`location.hash === "#work/now"`) && await tabSel() === "run" && await ev(`document.getElementById('sv-go').getAttribute('aria-selected') === 'true'`), "주소 없이 열면 업무진행: " + await ev("location.hash") + " " + await tabSel());
  ok(await ev(`[...document.querySelectorAll('.tabs .tab')].map(b => b.getAttribute('data-sec')).join() === "run,rec,body,wiki" && !document.getElementById('tab-talk')`), "아래 탭 네 칸 순서");
  ok(await ev(`[...document.querySelectorAll('#sec-bar a.tj')].map(a => a.getAttribute('href')).join() === "#work/sug,#work/now,#work"`), "업무 윗줄 세 주소: " + await ev(`[...document.querySelectorAll('#sec-bar a.tj')].map(a => a.getAttribute('href')).join()`));
  ok(await subSel() === "sb-now" && await ev(`!!document.querySelector('#sb-run') && /업무/.test(document.querySelector('#tab-run .tb-lb').textContent)`), "첫 화면에도 2단(업무진행 · 오늘 할 일) · 아래 탭 업무");
  await ev(`location.hash = "#today/run", true`); await waitFor(`location.hash === "#today/run" && !!document.getElementById('today-run')`, 4000, "세부 → 오늘 할 일");
  ok(await tabSel() === "run" && await subSel() === "sb-run" && await ev(`!!document.querySelector('#sec-bar .sb-subs a[href="#work/now"]')`), "오늘 할 일도 업무 탭 · 첫 화면 길: " + await tabSel() + " " + await subSel());
  await click('#tab-rec'); await waitFor(`location.hash === "#today/routine"`, 4000, "루틴 탭");
  await click('#tab-run'); await waitFor(`location.hash === "#work/now"`, 4000, "업무 탭 = 업무진행");
  await click('#sec-bar a[href="#work/sug"]'); await waitFor(`location.hash === "#work/sug" && !!document.getElementById("wt-sug")`, 4000, "윗줄 → 제안");
  await home("#today/run");
  ok(await tabSel() === "run" && await subSel() === "sb-run", "기본 업무 · 오늘 할 일: " + await tabSel() + " " + await subSel());
  ok(await ev(`!document.getElementById('today-tabs') && !document.getElementById('today-sub') && !document.getElementById('today-panes') && document.querySelectorAll('#sec-bar').length === 1`), "옛 2단 탭이 남음");
  ok(await ev(`!!document.getElementById('day-add') && !!document.getElementById('today-run')`), "오늘 할 일 · ＋ 추가 칸");
  await shot("nav-1-run-1280");
});

await test(2, "업무진행 ＋ 할 일 추가 · 중요도 순 · 같은 일 막기 · 되돌리기", async () => {
  await home("#today/run");
  await type("#day-add", "가상 바로 추가 C 일"); await click('[data-act="dayaddpr"][data-v="C"]'); await click('[data-act="dayaddone"]');
  await waitFor(`(window.__fakeDocs()["day/${TODAY}"]?.data?.items || []).some(x => x.text === "가상 바로 추가 C 일" && x.pr === "C" && x.src === "직접")`, 4000, "C 일 저장");
  await type("#day-add", "가상 바로 추가 A 일"); await click('[data-act="dayaddpr"][data-v="A"]'); await click('[data-act="dayaddone"]');
  await waitFor(`(window.__fakeDocs()["day/${TODAY}"]?.data?.items || []).some(x => x.text === "가상 바로 추가 A 일" && x.pr === "A")`, 4000, "A 일 저장");
  await waitFor(`!!document.querySelector('[data-act="daysort"]')`, 3000, "정렬 칩");
  const order = await ev(`[...document.querySelectorAll('#today-run ol.dq-list > li .dq-tx')].map(e => e.textContent).join("|")`);
  ok(order.indexOf("A 일") >= 0 && order.indexOf("A 일") < order.indexOf("C 일"), "중요도 순이 아님: " + order);
  ok(await ev(`(window.__fakeDocs()["day/${TODAY}"].data.items.map(x => x.text).join("|")).indexOf("C 일") < window.__fakeDocs()["day/${TODAY}"].data.items.map(x => x.text).join("|").indexOf("A 일")`), "저장 순서는 담은 순서 그대로");
  await click('[data-act="daysort"][data-v="mine"]'); await sleep(200);
  const mine = await ev(`[...document.querySelectorAll('#today-run ol.dq-list > li .dq-tx')].map(e => e.textContent).join("|")`);
  ok(mine.indexOf("C 일") < mine.indexOf("A 일"), "내가 정한 순: " + mine);
  const aid = await ev(`window.__fakeDocs()["day/${TODAY}"].data.items.filter(x => x.text === "가상 바로 추가 A 일")[0].id`);
  await click(`#today-run [data-act="daymore"][data-id="${aid}"]`);
  await waitFor(`!!document.querySelector('#today-run [data-act="dayup"][data-id="${aid}"]')`, 3000, "내가 정한 순 ⋯ 안 ↑↓");
  await click(`#today-run [data-act="dayup"][data-id="${aid}"]`);
  await waitFor(`window.__fakeDocs()["day/${TODAY}"].data.items.map(x => x.id).indexOf("${aid}") < window.__fakeDocs()["day/${TODAY}"].data.items.findIndex(x => x.text === "가상 바로 추가 C 일")`, 3000, "↑ 로 저장 순서 바뀜");
  await click('[data-act="daysort"][data-v="prio"]'); await sleep(150);
  const n0 = (await dayItems()).length;
  await type("#day-add", "가상 바로 추가 A 일"); await click('[data-act="dayaddone"]'); await sleep(300);
  ok((await dayItems()).length === n0 && /이미 오늘 할 일에 있어요/.test(await text('#today-run')), "같은 일 막기");
  await type("#day-add", "가상 되돌릴 일"); await click('[data-act="dayaddone"]');
  await waitFor(`(window.__fakeDocs()["day/${TODAY}"]?.data?.items || []).some(x => x.text === "가상 되돌릴 일")`, 4000, "저장");
  await click('#today-run [data-act="dayundo"]');
  await waitFor(`!(window.__fakeDocs()["day/${TODAY}"]?.data?.items || []).some(x => x.text === "가상 되돌릴 일")`, 4000, "되돌리기");
});

await test(3, "루틴·기록 — 오늘 루틴 · 지난 기록 · 마지막 칸", async () => {
  await home("#today/run");
  await click('#tab-rec'); await waitFor(`location.hash === "#today/routine" && !!document.querySelector('#today-checks')`, 4000, "루틴·기록 → 오늘 루틴");
  ok(await tabSel() === "rec" && await subSel() === "sb-routine", "루틴 칸 표시");
  await click('#sb-cal'); await waitFor(`location.hash.startsWith("#notes/cal") && !!document.querySelector('#sec-bar')`, 4000, "지난 기록");
  ok(await tabSel() === "rec" && await subSel() === "sb-cal", "지난 기록 칸 표시: " + await subSel());
  await click('#tab-run'); await waitFor(`location.hash === "#work/now"`, 3000, "업무진행");
  await click('#tab-rec'); await waitFor(`location.hash.startsWith("#notes/cal")`, 3000, "다시 누르면 마지막 칸(지난 기록)");
  await ev(`history.back(), true`); await waitFor(`location.hash === "#work/now"`, 3000, "뒤로 → 업무진행");
});

await test(4, "프로젝트·제안 — 목록 · 아침 · 저녁 · 확인 · 훅·예약", async () => {
  await home("#today/run");
  await click('#sv-proj'); await waitFor(`location.hash === "#work" && !!document.querySelector('#sec-bar')`, 4000, "프로젝트·제안 → 프로젝트 목록");
  ok(await tabSel() === "run" && await subSel() === "sv-proj,sb-proj", "프로젝트 칸: " + await subSel());
  ok(await ev(`[...document.querySelectorAll('#sec-bar a.tj')].map(a => a.getAttribute('href')).join() === "#work/sug,#work/now,#work"`), "업무 공통 세 보기");
  await click('#sv-sug'); await waitFor(`location.hash === "#work/sug" && !!document.getElementById('wt-sug')`, 4000, "제안 첫 화면");
  ok(await ev(`!!document.querySelector('#sb-sug[aria-selected="true"]') && !!document.querySelector('.sb-more-in #sb-pick') && !document.querySelector('.sb-more-in #sb-morning')`), "제안 첫 화면 2단(결산은 미리보기에만)");
  await ev(`location.hash = "#today/morning", true`); await waitFor(`location.hash === "#today/morning" && !!document.getElementById('today-settle')`, 4000, "아침(세부)");
  ok(await tabSel() === "run" && await subSel() === "sb-morning", "아침 칸 표시");
  await click('.sb-more summary'); await click('#sb-daily'); await waitFor(`location.hash === "#today/daily"`, 3000, "저녁");
  await click('.sb-more summary'); await click('#tab-confirm'); await waitFor(`location.hash === "#today/confirm" && !!document.getElementById('today-confirm')`, 4000, "확인");
  await click('.sb-more summary'); await click('#sb-auto'); await waitFor(`location.hash === "#today/auto" && !!document.getElementById('today-auto')`, 4000, "훅·예약");
  ok(await subSel() === "sb-auto" && await ev(`document.querySelectorAll('#au-list .cf-row').length === 3`), "훅·예약 줄 3(정상 포함)");
  ok(await ev(`[...document.querySelectorAll('#au-list .cf-row b')].map(e => e.textContent).join() === "다 정산,나 아침 제안,가 백업"`), "문제 먼저 · 정상 뒤: " + await ev(`[...document.querySelectorAll('#au-list .cf-row b')].map(e => e.textContent).join()`));
  ok(/맥 예약 · 매일 23:30/.test(await text('#au-list')), "종류 · 시점 표시");
  /* 배지는 하나 — 문제 경고는 ✅ 확인 칸, 훅·예약은 전체 개수 숫자만(2026-12-27 Codex 검수) */
  ok(await ev(`!document.querySelector('#sb-auto .sb-b') && (document.querySelector('#sb-auto .sb-n')?.textContent || "") === "3" && !!document.querySelector('#tab-confirm .sb-b')`), "훅·예약 = 전체 3 숫자만 · 문제 경고 배지는 확인 칸 하나: " + await ev(`document.getElementById('sb-auto').outerHTML.slice(0, 400)`));
  await click('[data-act="autof"][data-v="bad"]'); await sleep(200);
  ok(await ev(`document.querySelectorAll('#au-list .cf-row').length === 2`), "문제만 2");
  await click('[data-act="autof"][data-v="hook"]'); await sleep(200);
  ok(/이 종류는 없어요/.test(await text('#au-list')), "후크 없음 안내");
  await click('[data-act="autof"][data-v=""]'); await sleep(200);
  await click('#au-list [data-act="cfopen"][data-id="launchd:a"]');
  await waitFor(`location.hash === "#today/auto/launchd%3Aa" && !!document.getElementById('cf-d-launchd:a') && !!document.getElementById('today-auto')`, 3000, "줄 펼침 — 훅·예약 칸 그대로");
  ok(/무엇을 하나/.test(await text('#cf-d-launchd\\:a')), "자세히 내용");
  await click('#tab-run'); await waitFor(`location.hash === "#work/now"`, 3000, "업무진행");
  await click('#sv-sug'); await waitFor(`location.hash === "#work/sug"`, 3000, "제안은 늘 첫 화면(세부는 세부 ▾ 에서)");
  await shot("nav-4-auto-1280");
});

await test(5, "프로젝트에서 할 일 추가 · 업무진행에 뜸 · 빼기 · 되돌리기", async () => {
  await home("#work/p/" + encodeURIComponent(HUB));
  await waitFor(`!!document.getElementById('proj-add')`, 4000, "＋ 이 프로젝트 할 일 칸");
  await type("#day-prj", "가상 프로젝트 할 일"); await click('#proj-add [data-act="dayprjpr"][data-v="B"]');
  ok(await ev(`document.getElementById('day-prj').value === "가상 프로젝트 할 일"`), "중요도 고른 뒤 쓴 글 남음");
  const hasMis = await ev(`!!document.getElementById('day-prj-mis') && document.getElementById('day-prj-mis').options.length > 1`);
  let mis = "";
  if (hasMis) { mis = await ev(`(() => { const s = document.getElementById('day-prj-mis'); s.value = s.options[1].value; s.dispatchEvent(new Event("change", { bubbles: true })); return s.value; })()`); }
  await click('#proj-add [data-act="dayprjadd"]');
  await waitFor(`(window.__fakeDocs()["day/${TODAY}"]?.data?.items || []).some(x => x.text === "가상 프로젝트 할 일" && x.proj === ${JSON.stringify(HUB)} && x.kind === "project" && x.pr === "B" && (x.mission || "") === ${JSON.stringify(mis)})`, 4000, "프로젝트 지정해 저장");
  await waitFor(`/가상 프로젝트 할 일/.test(document.querySelector('#proj-add .dq-pa-l')?.textContent || "") && document.getElementById('day-prj').value === ""`, 3000, "목록에 뜸 · 칸 비움");
  const n0 = (await dayItems()).length;
  await type("#day-prj", "가상 프로젝트 할 일"); await click('#proj-add [data-act="dayprjadd"]'); await sleep(300);
  ok((await dayItems()).length === n0 && /이미 오늘 할 일에 있어요/.test(await text('#proj-add')), "같은 일 막기");
  await type("#day-prj", "");
  const id = await ev(`window.__fakeDocs()["day/${TODAY}"].data.items.filter(x => x.text === "가상 프로젝트 할 일")[0].id`);
  await click(`#proj-add [data-act="daydel"][data-id="${id}"]`);
  await waitFor(`!(window.__fakeDocs()["day/${TODAY}"]?.data?.items || []).some(x => x.text === "가상 프로젝트 할 일")`, 4000, "빼기");
  await click('#proj-add [data-act="dayundo"]');
  await waitFor(`(window.__fakeDocs()["day/${TODAY}"]?.data?.items || []).some(x => x.text === "가상 프로젝트 할 일")`, 4000, "되돌리기");
  await click('#tab-run'); await waitFor(`location.hash.startsWith("#today") || location.hash.startsWith("#work/now")`, 4000, "업무 탭"); await ev(`location.hash = "#today/run", true`); await waitFor(`location.hash === "#today/run" && /가상 프로젝트 할 일/.test(document.querySelector('#today-run')?.textContent || "")`, 4000, "업무진행에 뜸");
  ok(/📁/.test(await ev(`[...document.querySelectorAll('#today-run ol.dq-list > li')].filter(l => /가상 프로젝트 할 일/.test(l.textContent)).map(l => l.textContent).join()`)), "업무진행 줄에 프로젝트 표시");
  await shot("nav-5-proj-1280");
});

await test(6, "옛 주소 — 맞는 탭 · 칸", async () => {
  const M = [["#notes/led", "run", "tab-confirm"], ["#notes/sug", "run", ""], ["#confirm", "run", "tab-confirm"], ["#today/ops", "run", "sb-ops"], ["#notes/cal", "rec", "sb-cal"], ["#today/pick", "run", "sb-pick"], ["#today/day", "run", "sb-add"], ["#today/weekly", "run", "sb-weekly"], ["#work/tasks", "run", "sv-proj,sb-tasks"]];
  for (const [h, t, s] of M) {
    await home(h, false); await sleep(200);
    ok(await tabSel() === t && await subSel() === s, h + " → " + await tabSel() + " / " + await subSel() + " (기대 " + t + " / " + s + ")");
  }
});

await test(7, "학습 · 몸", async () => {
  await home("#wiki");
  ok(await tabSel() === "wiki" && await ev(`!!document.getElementById('learn-book') && /학습장 자료/.test(document.getElementById('learn-book').textContent)`), "학습장 자료 칸");
  ok(await ev(`[...document.querySelectorAll('#learn-book a')].some(a => a.getAttribute('href') === "#today/ops/learn/week")`), "모아보기 링크");
  await click('#tab-body'); await waitFor(`location.hash === "#body"`, 3000, "몸");
  ok(await tabSel() === "body" && /가민/.test(await text('#app .head')), "몸 머리 — 가민");
});

await test(8, "폰 390 · 320 — 넘침 · 44px · 안 잘림", async () => {
  for (const w of [390, 320]) {
    await size(w, 844, true);
    for (const h of ["#today", "#today/run", "#today/routine", "#work", "#today/morning", "#today/auto", "#work/p/" + encodeURIComponent(HUB), "#wiki"]) {
      await home(h, false); await sleep(250); await ev(`document.fonts.ready.then(() => true)`);
      const R = await ev(`({ over: document.documentElement.scrollWidth - innerWidth,
        tab: [...document.querySelectorAll('.tabs .tab')].filter(b => b.getBoundingClientRect().height < 44 || [...b.querySelectorAll('.tb-lb')].some(l => l.scrollWidth > l.clientWidth + 1)).map(b => b.textContent.trim()),
        sub: [...document.querySelectorAll('#sec-bar .tj')].filter(a => a.getBoundingClientRect().height < 44 || [...a.querySelectorAll('.tj-l')].some(l => l.scrollWidth > l.clientWidth + 1)).map(a => a.textContent.trim()),
        wide: [...document.querySelectorAll('#app *')].filter(e => { if (!e.offsetParent || e.getBoundingClientRect().right <= innerWidth + 1) return false; for (let p = e.parentElement; p && p.id !== "app"; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (o === "auto" || o === "scroll" || o === "hidden") return false; } return true; }).slice(0, 3).map(e => e.tagName + "." + e.className + "<" + e.parentElement.className) })`);   /* 가로로 넘기는 줄(overflow auto) 안은 뺀다 */
      ok(R.over <= 0 && !R.tab.length && !R.sub.length && !R.wide.length, w + "px " + h + ": " + JSON.stringify(R));
      if (w === 390 && /^#(today|work)$|auto|morning/.test(h)) await shot("nav-8-" + w + "-" + h.replace(/[^a-z]/g, ""));
    }
  }
  await size(1280, 900);
});

/* ---------- 2026-12-27 Codex 검수 ① · ② ---------- */
const setDoc = (path, data) => ev(`(() => { const d = ${JSON.stringify(data)}; d.updatedAt = new Date().toISOString(); window.__fakeRemoteSet(${JSON.stringify(path)}, d); return true; })()`);
const runRows = () => ev(`[...document.querySelectorAll('#today-run ol.dq-list > li .dq-tx b')].map(b => b.textContent)`);
const finRows = () => ev(`[...document.querySelectorAll('#day-final li.dq-fin-r b')].map(b => b.textContent)`);
const finBtn = (name, act) => ev(`(() => { const li = [...document.querySelectorAll('#day-final li.dq-fin-r')].find(l => l.querySelector('b').textContent === ${JSON.stringify(name)}); const b = li && li.querySelector('[data-act="${act}"]'); if (!b) return false; b.scrollIntoView({ block: "center" }); b.click(); return true; })()`);
const it0 = (id, text, src, extra = {}) => Object.assign({ id, text, time: "", slot: "", dur: 0, how: "", app: "", t3: false, task: "", src, state: "todo", at: TODAY + "T07:00:00Z", kind: "daily" }, extra);

await test(9, "업무진행 차례 — 아침 확정 먼저 · 그 안에서 A~D · 직접 추가 A 는 뒤 · 하는 중은 맨 위 · 담은 순서", async () => {
  await home("#today/run");
  await setDoc("day/" + TODAY, { date: TODAY, cur: "", items: [
    it0("p1", "가상 직접 A", "직접", { pr: "A" }), it0("p2", "가상 아침 안 정함", "아침"), it0("p3", "가상 아침 C", "아침", { pr: "C" }), it0("p4", "가상 아침 B", "아침", { pr: "B" }), it0("p5", "가상 직접 안 정함", "직접") ] });
  await waitFor(`document.querySelectorAll('#today-run ol.dq-list > li').length === 5`, 5000, "다섯 줄");
  let r = await runRows();
  ok(r.join("|") === "가상 아침 B|가상 아침 C|가상 아침 안 정함|가상 직접 A|가상 직접 안 정함", "아침 확정 먼저 · 그 안에서 B→C→안 정함 · 직접 A 는 뒤: " + r.join("|"));
  ok(/아침 확정 먼저/.test(await text('#today-run .dq-sort')), "차례 설명");
  await click('#today-run [data-act="daystart"][data-id="p1"]');
  await waitFor(`(window.__fakeDocs()["day/${TODAY}"]?.data?.items || []).some(x => x.id === "p1" && x.state === "doing")`, 4000, "직접 A 시작 저장");
  await sleep(200); r = await runRows();
  ok(r[0] === "가상 직접 A" && r.slice(1).join("|") === "가상 아침 B|가상 아침 C|가상 아침 안 정함|가상 직접 안 정함", "하는 중은 맨 위 · 나머지는 그 차례: " + r.join("|"));
  await click('[data-act="daysort"][data-v="mine"]'); await sleep(200); r = await runRows();
  ok(r.slice(1).join("|") === "가상 아침 안 정함|가상 아침 C|가상 아침 B|가상 직접 안 정함", "담은 순서: " + r.join("|"));
  await click('[data-act="daysort"][data-v="prio"]'); await sleep(150);
});

await test(10, "아침 전체 승인(올림) 최종 줄 → 업무진행 — 미확정 · 다른 날 안 보임 · 읽기만으론 안 바뀜 · 담기 · 바로 시작 · 안 함 · 모두 담기 · 뺀 일 다시 안 권함", async () => {
  await home("#today/run");
  const yd = (() => { const d = new Date(); d.setDate(d.getDate() - 1); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); })();
  const FINAL = [
    { what: "가상 확정 새 일", task: "", time: "10:00" }, { what: "가상 미룬 확정", task: "" }, { what: "가상 끝낸 확정", task: "" },
    { what: "하위 일 멈춤 이어 하기", task: "T-하위 일 멈춤" }, { what: "가상 확정 둘째", task: "" }, { what: "가상 안 할 확정", task: "" },
    { what: "강의 실습 마치기 Part 3", task: "T-강의 실습 마치기 Part 3" }, { what: "가상 목록 밖 태스크", task: "T-목록에 없는 가상 태스크" } ];
  await setDoc("day/" + TODAY, { date: TODAY, cur: "", items: [it0("f1", "가상 미룬 확정", "아침", { state: "later" }), it0("f2", "가상 끝낸 확정", "아침", { state: "done", doneAt: TODAY + "T08:00:00Z" })] });
  await setDoc("morning/main", { date: TODAY, status: "대기", rows: FINAL, final: FINAL });
  await sleep(600);
  ok(!(await ev(`!!document.getElementById('day-final')`)), "승인 전(대기)인데 확정 칸이 보임");
  await setDoc("morning/main", { date: yd, status: "올림", rows: FINAL, final: FINAL });
  await sleep(600);
  ok(!(await ev(`!!document.getElementById('day-final')`)), "어제 승인한 것이 오늘 확정 칸에 보임");
  const before = JSON.stringify(await ev(`window.__fakeDocs()["day/${TODAY}"].data`));
  await setDoc("morning/main", { date: TODAY, status: "올림", rows: FINAL, final: FINAL });
  await waitFor(`!!document.getElementById('day-final')`, 5000, "올림 뒤 확정 칸");
  let f = await finRows();
  ok(f.join("|") === "가상 확정 새 일|가상 확정 둘째|가상 안 할 확정|강의 실습 마치기 Part 3", "확정 칸 줄(미룸 · 끝 · 보류 · 목록 밖 뺌): " + f.join("|"));
  ok(JSON.stringify(await ev(`window.__fakeDocs()["day/${TODAY}"].data`)) === before, "읽고 그리기만 했는데 오늘 하루가 바뀜");
  ok(await ev(`document.getElementById('day-final').getBoundingClientRect().top < document.getElementById('day-add').getBoundingClientRect().top`), "확정 칸이 업무진행 목록 위가 아님");
  /* 안 함 — 저장 · 줄 빠짐 · 오늘 줄은 그대로 */
  ok(await finBtn("가상 안 할 확정", "dayfin-out"), "안 함 단추");
  await waitFor(`((window.__fakeDocs()["day/${TODAY}"]?.data || {}).out || []).length === 1`, 4000, "안 함 저장");
  ok((await ev(`window.__fakeDocs()["day/${TODAY}"].data.items.length`)) === 2 && !(await finRows()).includes("가상 안 할 확정"), "안 함 뒤 줄");
  /* ▶ 시작 — 태스크 줄 · src 아침 · 하는 중 · 맨 위 */
  ok(await finBtn("강의 실습 마치기 Part 3", "dayfin-start"), "시작 단추");
  await waitFor(`(window.__fakeDocs()["day/${TODAY}"]?.data?.items || []).some(x => x.task === "강의 실습 마치기 Part 3" && x.src === "아침" && x.state === "doing")`, 4000, "시작 저장");
  await sleep(200);
  ok((await runRows())[0] === "강의 실습 마치기 Part 3" && await ev(`window.__fakeDocs()["day/${TODAY}"].data.cur === window.__fakeDocs()["day/${TODAY}"].data.items.find(x => x.task === "강의 실습 마치기 Part 3").id`), "시작한 줄이 지금 할 일");
  /* 모두 담기 — 남은 둘 · 시간 그대로 · 확정 칸 사라짐 */
  ok(await click('#day-final [data-act="dayfin-all"]'), "모두 담기 단추");
  await waitFor(`!document.getElementById('day-final')`, 4000, "다 담으면 확정 칸 없음");
  await waitFor(`(window.__fakeDocs()["day/${TODAY}"]?.data?.items || []).length === 5`, 4000, "모두 담기 서버 저장");
  const L = await dayItems();
  ok(L.filter(x => x.text === "가상 확정 새 일" && x.src === "아침" && x.time === "10:00").length === 1 && L.filter(x => x.text === "가상 확정 둘째").length === 1 && L.length === 5, "모두 담기 저장: " + JSON.stringify(L.map(x => x.text + ":" + x.src + ":" + x.state)));
  /* 오늘에서 빼기 → 다시 권하지 않음 · 되돌리면 다시 */
  const id2 = L.find(x => x.text === "가상 확정 둘째").id;
  await click(`#today-run [data-act="daymore"][data-id="${id2}"]`); await sleep(150);
  ok(await click(`#today-run [data-act="daydel"][data-id="${id2}"]`), "오늘에서 빼기");
  await waitFor(`!(window.__fakeDocs()["day/${TODAY}"]?.data?.items || []).some(x => x.id === "${id2}")`, 4000, "빼기 저장");
  await sleep(200);
  ok(!(await ev(`!!document.getElementById('day-final')`)), "뺀 확정 일을 다시 권함");
  await click('#today-run [data-act="dayundo"]');
  await waitFor(`(window.__fakeDocs()["day/${TODAY}"]?.data?.items || []).some(x => x.id === "${id2}")`, 4000, "되돌리기");
  /* 폰 390 · 320 — 확정 칸 넘침 없음 · 44px */
  await setDoc("day/" + TODAY, { date: TODAY, cur: "", items: [] });
  for (const w of [390, 320]) {
    await size(w, 800, true); await sleep(400);
    await waitFor(`!!document.getElementById('day-final')`, 4000, "폰 확정 칸 " + w);
    const m = await ev(`({ over: document.documentElement.scrollWidth - innerWidth, small: [...document.querySelectorAll('#day-final button')].filter(b => b.getBoundingClientRect().height < 44).map(b => b.textContent), wide: [...document.querySelectorAll('#day-final *')].filter(e => e.getBoundingClientRect().right > innerWidth + 1).length })`);
    ok(m.over <= 0 && !m.small.length && !m.wide, w + " 폰 확정 칸: " + JSON.stringify(m));
    if (w === 390) { await ev(`document.getElementById('day-final').scrollIntoView({ block: "start" }), true`); await shot("nav-10-final-390"); }
  }
  await size(1280, 900);
});

await test(11, "업무 칸을 바꿔도 틀이 그대로 — 제목 · 폭 · 윗줄 자리", async () => {
  const frame = () => ev(`(() => { const b = document.getElementById("sec-bar").getBoundingClientRect(), v = document.getElementById("sv-go").getBoundingClientRect(), h = document.querySelector("#app .head"); return { t: h ? h.querySelector("h1").textContent : "", sub: h ? h.querySelector(".sub").textContent : "", act: h ? [...h.querySelectorAll("button")].map(x => x.textContent).join() : "", x: Math.round(b.left), w: Math.round(b.width), y: Math.round(v.top + scrollY), over: document.documentElement.scrollWidth - innerWidth }; })()`);
  const SUG = ["#today/pick", "#today/morning", "#today/confirm", "#today/daily", "#today/weekly", "#today/monthly", "#today/auto"], REST = ["#work", "#today/run", "#today/ops", "#today", "#today/day", "#work/talk"];
  const errs = [];
  const WS = (process.env.WIDTHS || "1600,1280,1050,820,390,320").split(",").map(Number);   /* WIDTHS=1600,1280 처럼 나눠 동시에 돌릴 수 있다 */
  for (const w of WS) {
    const mob = w < 600;
    await size(w, 900, mob); let base = null;
    for (const h of [...SUG, ...REST]) {
      await go("/home/index.html" + h, { fresh: !base }); await waitFor(`location.hash === "${h}" && !!document.getElementById("sv-go")`, 12000, h); if (h !== "#work/talk") await waitFor(homeReady, 12000, h); await sleep(300);
      const f = await frame(); if (process.env.FRAME) console.log(w, h, JSON.stringify(f));
      if (w !== 390 || h === "#today/pick" || h === "#today/morning") await shot("nav-11-" + w + h.replace(/[#/]/g, "_"));
      if (!base) base = f;
      if (f.over > 0) errs.push(`${w} ${h} 가로 넘침 ${f.over}`);
      if (h !== "#work/talk" && (f.x !== base.x || f.w !== base.w)) errs.push(`${w} ${h} 윗줄 ${f.x}+${f.w} ≠ ${base.x}+${base.w}`);
      if (SUG.includes(h) && (f.t !== "제안" || f.sub !== base.sub || f.act !== base.act || f.y !== base.y)) errs.push(`${w} ${h} 머리 ${JSON.stringify([f.t, f.sub, f.act, f.y])}`);
    }
  }
  await size(1280, 900);
  ok(!errs.length, errs.length + "곳 다름:\n   " + errs.join("\n   "));
});

await test(12, "맨 위 줄 🗂 조직도 — 모든 탭에서 한 개 · 눌림 · 안 잘림", async () => {
  const errs = [], WS = (process.env.WIDTHS || "1280,1050,820,430,390,375,360,320").split(",").map(Number);
  for (const w of WS) {
    await size(w, 900, w < 600); let first = true;
    for (const h of ["#work/talk", "#today/pick", "#today/morning", "#work", "#today/routine", "#body", "#wiki"]) {
      await go("/home/index.html" + h, { fresh: first }); first = false;
      await waitFor(`location.hash === "${h}" && !!document.querySelector("#app .head, #app .th-app") && !!document.querySelector("#hm-top #hm-org") && !document.getElementById("bsync").hidden`, 12000, w + h); await sleep(250);
      const m = await ev(`(() => { const o = document.getElementById("hm-org"), r = o.getBoundingClientRect(), ks = [...document.querySelectorAll("#hm-top > *")].filter(k => k.getClientRects().length).map(k => ({ k: k.id || k.className, a: k.getBoundingClientRect() })).sort((p, q) => p.a.left - q.a.left); return { n: [...document.querySelectorAll('[data-act="thorg"]')].length, hit: o.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)), h: r.height, w: r.width, lap: ks.some((k, i) => i && k.a.left < ks[i - 1].a.right - .5), cut: ks.some(k => k.a.left < -.5 || k.a.right > innerWidth + .5), clip: ks.some(k => { const e = document.getElementById(k.k); return e && e.scrollWidth > e.clientWidth + 1; }), row: ks.map(k => k.k + ":" + Math.round(k.a.width) + "x" + Math.round(k.a.height)).join(" ") }; })()`);
      if (process.env.FRAME && h === "#today/pick") console.log(w, h, JSON.stringify(m));
      if (h === "#today/pick") for (const t of ["맥 꺼짐 17:05", "반영 12/34", "연결 안 됨", "반영 멈춤"]) {
        const b = await ev(`(() => { const b = document.getElementById("bsync"), x = b.querySelector(".bs-tx"), keep = x.innerHTML; x.innerHTML = '<span class="bs-l">${t}</span><span class="bs-s">${t}</span>'; const v = [...x.children].find(e => e.getClientRects().length), r = b.getBoundingClientRect(), q = v && v.getBoundingClientRect(); const o = { see: !!q && q.width > 0 && q.left >= r.left && q.right <= r.right + .5 && q.top >= r.top - .5 && q.bottom <= r.bottom + .5, h: Math.round(r.height), left: Math.round(r.left), right: Math.round(document.getElementById("hm-top").getBoundingClientRect().right) }; x.innerHTML = keep; return o; })()`);
        if (!b.see || b.h > 48 || b.left < 0 || b.right > w) errs.push(w + " 동기화 「" + t + "」 " + JSON.stringify(b));
      }
      if (m.n !== 1 || !m.hit || m.lap || m.cut || m.clip || (w < 600 && (m.h < 44 || m.w < 44))) errs.push(w + h + " " + JSON.stringify(m));
      await click("#hm-org"); await waitFor(`!!document.querySelector(".tho-dlg[open] .tho-room")`, 5000, w + h + " 조직도 열림");
      if (h === "#body" || h === "#today/pick") await shot("nav-12-" + w + h.replace(/[#/]/g, "_"));
      await click(".tho-x"); await waitFor(`!document.querySelector(".tho-dlg[open]") && location.hash === "${h}"`, 3000, w + h + " 닫힘");
      if (h === "#today/pick") await shot("nav-12-top-" + w);
    }
  }
  await size(1280, 900);
  ok(!errs.length, errs.length + "곳:\n   " + errs.join("\n   "));
});

/* 13 · 14 (2026-12-30 동욱 「업무 탭 누를 때마다 위치가 바뀐다 · 그래 탭은 통일성있게 잡아」) — 업무 세 보기의 1단(진행 · 프로젝트 · 제안) · 2단(보기 안 칸) 자리 · 높이 · 간격 · 모양이 같고,
   직접 누를 때 늦은 위치 되돌리기로 튀지 않으며 뒤로가기는 예전 자리로 */
const WORK_HS = ["#work/now", "#work/sug", "#work/talk", "#today/run", "#today/ops", "#work", "#work/tasks", "#work/pw", "#today/pick", "#today/morning", "#today/confirm"];
const barM = () => ev(`(() => {
  const r = (e) => { const a = e.getBoundingClientRect(); return { t: Math.round(a.top + scrollY), vt: Math.round(a.top), h: Math.round(a.height), x: Math.round(a.left), w: Math.round(a.width) }; };
  const bar = document.getElementById("sec-bar"), v1 = document.getElementById("sv-go"), sub = bar && bar.querySelector(".sb-subs");
  if (!bar || !v1 || !sub || !bar.getClientRects().length) return { none: true, bar: !!bar, sub: !!sub };
  const chips = [...sub.querySelectorAll(":scope > .sb-s, :scope > .sb-more > summary")].filter(e => e.getClientRects().length);
  const views = [...bar.querySelectorAll(".sb-v")];
  const cut = [...views, ...chips].filter(e => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1 || [...e.querySelectorAll("span")].some(s => s.getClientRects().length && s.scrollWidth > s.clientWidth + 1 && getComputedStyle(s).overflow !== "visible")).map(e => e.textContent.trim().slice(0, 12));
  const cs = getComputedStyle(sub), rs = chips.map(r);
  return { bar: r(bar), v1: r(v1), vh: views.map(e => Math.round(e.getBoundingClientRect().height)).join(), sub: r(sub), n: chips.length,
    ch: [...new Set(rs.map(c => c.h))].join(), rows: [...new Set(rs.map(c => c.vt))].length, gap: cs.rowGap + "/" + cs.columnGap, disp: cs.display, rad: chips[0] ? getComputedStyle(chips[0]).borderRadius : "",
    gapTop: Math.round(sub.getBoundingClientRect().top - v1.getBoundingClientRect().bottom), cut, over: document.documentElement.scrollWidth - innerWidth,
    sel: [...bar.querySelectorAll('[aria-selected="true"]')].map(e => e.id).join() };
})()`);
await test(13, "업무 세 보기 — 1단 · 2단 자리 · 높이 · 간격 · 모양이 같고 안 잘림(폰 390 · 320 · 낮은 폰 · 컴퓨터)", async () => {
  const errs = [], SZ = (process.env.SIZES || "1600x900,1280x900,1050x800,820x900,390x844,390x664,320x568").split(",").map(x => x.split("x").map(Number));
  for (const [w, hgt] of SZ) {
    await size(w, hgt, w < 600); let base = null, first = true;
    for (const h of WORK_HS) {
      await go("/home/index.html" + h, { fresh: first }); first = false;
      await waitFor(`location.hash.startsWith("${h}") && !!document.querySelector("#sec-bar .sb-subs")`, 12000, w + h); await sleep(h === "#work/pw" ? 700 : 350);
      const m = await barM(); if (process.env.FRAME) console.log(w + "x" + hgt, h, JSON.stringify(m));
      if (m.none) { errs.push(`${w}x${hgt} ${h} 윗줄 없음 ${JSON.stringify(m)}`); continue; }
      await shot("nav-13-" + w + "x" + hgt + h.replace(/[#/]/g, "_"));
      if (m.over > 0) errs.push(`${w}x${hgt} ${h} 가로 넘침 ${m.over}`);
      if (m.cut.length) errs.push(`${w}x${hgt} ${h} 잘림 ${m.cut.join("|")}`);
      if (m.rows !== 1) errs.push(`${w}x${hgt} ${h} 2단이 ${m.rows}줄`);
      if (w < 600 && +m.ch < 44) errs.push(`${w}x${hgt} ${h} 2단 칸 높이 ${m.ch}`);
      const key = (o) => JSON.stringify([o.bar.t, o.bar.x, o.bar.w, o.v1.t, o.v1.h, o.vh, o.sub.t, o.sub.h, o.sub.x, o.sub.w, o.ch, o.gap, o.disp, o.rad, o.gapTop]);
      if (!base) base = m; else if (key(m) !== key(base)) errs.push(`${w}x${hgt} ${h} ≠ ${WORK_HS[0]}: ${key(m)} / ${key(base)}`);
    }
  }
  await size(1280, 900);
  ok(!errs.length, errs.length + "곳:\n   " + errs.join("\n   "));
});
await test(14, "직접 누르면 윗줄이 제자리 · 늦은 위치 되돌리기로 안 튐 · 다시 와도 같음 · 아래 「업무」 탭은 맨 위 · 뒤로가기는 예전 자리", async () => {
  const errs = [], SZ = (process.env.SIZES14 || "390x844,320x568,1280x900").split(",").map(x => x.split("x").map(Number));
  /* 진행 → 프로젝트 → 모든 태스크 → 제안 → 아침 → 진행(다시) → 프로젝트(다시) → 작업실 → 단계별 보기 → 오늘 할 일 → 맡긴 업무 → 제안 담기 */
  const STEPS = process.env.STEPS14 ? process.env.STEPS14.split(",") : ["#sv-proj", "#sb-tasks", "#sv-sug", "#sv-go", "#sv-proj", "#sb-proj", "#sv-go", "#sv-sug", "#sv-proj"]   /* 2026-12-30 세 탭 — 제안 · 업무진행 첫 화면엔 2단이 없고, 업무파악 2단은 단계별 보기 · 모든 태스크 */;
  for (const [w, hgt] of SZ) {
    await size(w, hgt, w < 600);
    await go("/home/index.html#work", { fresh: true }); await waitFor(`!!document.querySelector("#sec-bar") && !!document.querySelector(".ol-tree, .card")`, 12000, w + " #work"); await sleep(400);
    /* 프로젝트에서 멀리 내려간 채 아래 「업무」 탭으로 진행에 감(ANAV 가 #work 를 그 자리로 기억) → 윗줄 「프로젝트」로 다시 옴 — 예전엔 늦게(최대 4초) 그 자리로 튀었다 */
    await ev(`scrollTo(0, 900), 1`); await sleep(400);
    await ev(`document.querySelector('.tabs .tab[data-sec="run"]').click(), 1`); await waitFor(`location.hash === "#work/now"`, 5000, w + " 진행"); await sleep(1200);
    for (const s of STEPS) {
      const before = await ev(`(() => { const e = document.querySelector(${JSON.stringify(s)}); if (!e || !e.getClientRects().length) return null; const b = document.getElementById("sec-bar").getBoundingClientRect(); return { vt: Math.round(b.top), y: Math.round(scrollY) }; })()`);
      if (!before) { errs.push(`${w}x${hgt} ${s} 단추 없음`); continue; }
      await ev(`document.querySelector(${JSON.stringify(s)}).click(), 1`);
      await waitFor(`(() => { const e = document.querySelector(${JSON.stringify(s)}); return !!e && e.getAttribute("aria-selected") === "true"; })()`, 5000, w + s + " 고름"); await sleep(120);
      const at = []; for (let i = 0; i < 9; i++) { at.push(await ev(`(() => { const b = document.getElementById("sec-bar"); return b && b.getClientRects().length ? Math.round(b.getBoundingClientRect().top) : null; })()`)); await sleep(200); }
      const moved = at.filter(v => v !== before.vt);
      if (moved.length) errs.push(`${w}x${hgt} ${s} 윗줄 ${before.vt} → ${at.join(",")}`);
    }
    /* 깊이 내려간 자리에서 아래 「업무」 탭 → 맨 위(늦게 튀지 않음) · 뒤로 → 예전 자리 */
    await ev(`location.hash = "#work/tasks", 1`); await waitFor(`location.hash === "#work/tasks" && !!document.querySelector("#sb-tasks[aria-selected=true]")`, 5000, w + " 모든 태스크"); await sleep(500);
    const deep = await ev(`(() => { const m = document.documentElement.scrollHeight - innerHeight; scrollTo(0, Math.min(500, m)); return Math.round(scrollY); })()`); await sleep(500);
    await ev(`document.querySelector('.tabs .tab[data-sec="run"]').click(), 1`); await waitFor(`location.hash === "#work/now"`, 5000, w + " 아래 업무 탭");
    const ys = []; for (let i = 0; i < 9; i++) { ys.push(await ev(`Math.round(scrollY)`)); await sleep(200); }
    if (ys.some(v => v > 2)) errs.push(`${w}x${hgt} 아래 업무 탭 뒤 스크롤 ${ys.join(",")}`);
    await ev(`history.back(), 1`); await waitFor(`location.hash === "#work/tasks"`, 5000, w + " 뒤로"); await sleep(1500);
    const back = await ev(`Math.round(scrollY)`);
    if (deep > 40 && Math.abs(back - deep) > 4) errs.push(`${w}x${hgt} 뒤로가기 자리 ${back} ≠ ${deep}`);
    /* 조금 내린 채(윗줄 머리는 화면 위 고정 줄 밑으로 안 들어감) 보이는 칸을 누름 — 다른 보기 · 이미 고른 칸 다시(#work/talk · #work) · 작업실(짧은 화면)도 윗줄 제자리 · 스크롤 안 풀림.
       2026-12-30 검수 — 390×844 scrollY 60 에서 64 → 108(scroll-padding 짐작) · 작업실 108 → 124 · 같은 칸 다시 누르면 맨 위로 튐 */
    const Y = w < 600 ? 60 : 40, STEPS2 = ["#sv-proj", "#sv-proj", "#sv-go", "#sv-go", "#sv-proj", "#sb-tasks", "#sb-proj", "#sv-sug", "#sv-sug", "#sv-proj", "#sb-proj", "#sv-go"];
    await go("/home/index.html#work", { fresh: false }); await waitFor(`location.hash === "#work" && !!document.querySelector("#sec-bar .sb-subs")`, 12000, w + " #work 다시"); await sleep(500);
    let tapped = 0;
    for (const s of STEPS2) {
      /* 누를 수 있는 자리(가운데 · 오른쪽 · 아래) — 폰은 조금 내리면 ▶ 진행 왼쪽이 뒤로 · 앞으로 줄(붙음) 밑이라 보이는 데를 누른다. 짧은 화면(작업실)은 내릴 수 있는 만큼 */
      const before = await ev(`(() => { scrollTo(0, ${Y}); const e = document.querySelector(${JSON.stringify(s)}), b = document.getElementById("sec-bar"); if (!e || !e.getClientRects().length || !b) return null; const r = e.getBoundingClientRect();
        const pt = [[.5, .5], [.85, .5], [.5, .85], [.85, .85]].map(([fx, fy]) => [r.left + r.width * fx, r.top + r.height * fy]).find(([x, y]) => y > 0 && e.contains(document.elementFromPoint(x, y)));
        return { vt: Math.round(b.getBoundingClientRect().top), y: Math.round(scrollY), pt: pt || null, h: location.hash }; })()`);
      await sleep(250);
      /* 못 누르는 단추(그 보기에 없음 · 뒤로 줄 밑에 다 가림 — 320 의 ▶ 진행)는 건너뛰고, 아래에서 몇 번 눌렀는지 센다 */
      if (!before || !before.pt) { if (process.env.FRAME) console.log(w + "x" + hgt, "건너뜀", s, before ? "가림 · 윗줄 " + before.vt : "없음"); continue; }
      tapped++;
      await ev(`document.querySelector(${JSON.stringify(s)}).click(), 1`);
      await waitFor(`(() => { const e = document.querySelector(${JSON.stringify(s)}); return !!e && e.getAttribute("aria-selected") === "true"; })()`, 5000, w + " 조금 내림 " + s + " 고름"); await sleep(120);
      const at = [], ys = []; for (let i = 0; i < 9; i++) { at.push(await ev(`(() => { const b = document.getElementById("sec-bar"); return b && b.getClientRects().length ? Math.round(b.getBoundingClientRect().top) : null; })()`)); ys.push(await ev(`Math.round(scrollY)`)); await sleep(200); }
      if (process.env.FRAME) console.log(w + "x" + hgt, before.h, "→", s, "윗줄", before.vt, "→", at.join(","), "스크롤", before.y, "→", ys.join(","));
      if (at.some(v => v === null || Math.abs(v - before.vt) > 1)) errs.push(`${w}x${hgt} 조금 내림 ${before.h} → ${s} 윗줄 ${before.vt} → ${at.join(",")} (스크롤 ${before.y} → ${ys.join(",")})`);
    }
    if (tapped < STEPS2.length - (w <= 320 ? 5 : 3))   /* 320 은 제안 · ▶ 진행이 붙박이 줄 밑 — 맨 위로 올리면 눌린다 */ errs.push(`${w}x${hgt} 조금 내림 — ${STEPS2.length} 중 ${tapped} 번만 누름`);
  }
  await size(1280, 900);
  ok(!errs.length, errs.length + "곳:\n   " + errs.join("\n   "));
});

/* 15 (2026-12-30 검수 회귀) — 컴퓨터 업무 대화방: 윗줄이 대화 위 한 줄이 된 뒤에도 메시지 칸이 넉넉하고, 쓰는 칸 · 보내기 단추의 아래 모서리까지
   아래 탭 위에 있어 실제로 그 자리를 누르면 쓰는 칸 · 단추가 눌린다(elementFromPoint). 목적 카드(th-brief) 있는 방 · 없는 방 둘 다 */
const roomM = () => ev(`(() => {
  const q = (s) => document.querySelector(s), R = (e) => e && e.getBoundingClientRect();
  const ta = q("#th-room #wt-in"), go = q("#th-room #wt-go"), fm = q("#th-room #wt-form"), ms = q("#th-room #wt-msgs"), bd = q("#th-room #wt .wt-body"), tabs = q(".tabs");
  if (!ta || !go || !fm || !ms || !bd) return { none: true };
  const tr = R(tabs), lim = tr && tr.height ? tr.top : innerHeight, a = R(ta), f = R(fm), g = R(go), m = R(ms);
  const hit = (e, x, y) => { const h = document.elementFromPoint(x, y); return !!h && (h === e || e.contains(h)) ? "" : (h ? (h.id || (typeof h.className === "string" && h.className) || h.tagName) : "없음") + "@" + Math.round(x) + "," + Math.round(y); };
  /* 아래 모서리 — 둥근 모서리 안쪽 12px · 아래 끝 2px 위. 쓰는 칸(글 칸 · 틀) · 보내기 단추 */
  const bad = [hit(ta, a.left + 12, a.bottom - 2), hit(ta, a.right - 12, a.bottom - 2), hit(fm, f.left + 12, f.bottom - 2), hit(fm, f.right - 12, f.bottom - 2),
    hit(go, g.left + 12, g.bottom - 2), hit(go, g.right - 12, g.bottom - 2), hit(go, g.left + g.width / 2, g.bottom - 2)].filter(Boolean);
  return { brief: !!q("#th-room .th-brief"), msgs: Math.round(m.height), msgTop: Math.round(m.top), inB: Math.round(f.bottom), goB: Math.round(g.bottom), boxB: Math.round(R(bd).bottom), tabs: Math.round(lim), y: Math.round(scrollY), bad };
})()`);
await test(15, "컴퓨터 업무 대화방 — 메시지 칸 넉넉 · 쓰는 칸 · 보내기 아래 모서리까지 아래 탭 위(실제로 눌림) · 목적 카드 있는 방 · 없는 방", async () => {
  /* 2026-12-30 검수 회귀 — 3efb2d5 에서 업무 윗줄이 대화 위 한 줄이 되며 1280×860 목적 카드 방의 메시지 칸이 120 → 30, 쓰는 칸 아래가 아래 탭(798) 밑(809)이었다.
     크기마다 광고 세트 만들기(목적 카드 + 「다른 방에도」 줄) · 강의 실습(목적 카드) · 같은 방에서 목적 카드를 지운 뒤(다시 잰 높이) */
  const errs = [], SZ = (process.env.SIZES15 || "1280x860,1280x720,1280x768,1280x900,1440x900,1050x800,1920x1080").split(",").map(x => x.split("x").map(Number));
  const MIN = { 720: 60, 768: 60, 860: 120, 900: 120 };   /* 메시지 칸 — 860 · 900 은 예전(93d6505 · 860 에서 120) 이상. 720 · 768도 메시지 한 줄 이상 */
  for (const [w, hgt] of SZ) {
    await size(w, hgt, false); let first = true;
    for (const [name, drop] of [["광고 세트 만들기", false], ["강의 실습 마치기 Part 3", false], ["강의 실습 마치기 Part 3", true]]) {
      await go("/home/index.html#work/talk", { fresh: first }); first = false;
      await waitFor(`!!document.querySelector(".th-app #th-list .th-row")`, 12000, w + " 목록"); await sleep(300);
      for (let i = 0; i < 30; i++) { const n = await ev(`(() => { const b = document.querySelector("#th-list .fold:not(.open) > .fhead"); if (!b) return 0; b.click(); return 1; })()`); if (!n) break; await sleep(50); }
      const okp = await ev(`(() => { const r = [...document.querySelectorAll("#th-list .th-row:not(.th-nowr)")].find(r => !r.classList.contains("th-also") && r.querySelector(".th-t") && r.querySelector(".th-t").textContent.trim() === ${JSON.stringify(name)}); if (!r) return false; r.click(); return true; })()`);
      if (!okp) { errs.push(`${w}x${hgt} 줄 없음 ${name}`); continue; }
      await waitFor(`document.querySelector("#th-room .th-tt") && document.querySelector("#th-room .th-tt").textContent.trim() === ${JSON.stringify(name)} && !!document.querySelector("#th-room #wt-in")`, 6000, w + " 방 " + name);
      await ev(`scrollTo(0, 0), 1`); await sleep(400);
      if (drop) { await ev(`document.querySelector("#th-room .th-brief").remove(), 1`); await sleep(400); }
      const m = await roomM(), tag = `${w}x${hgt} ${name}${drop ? "(목적 카드 없음)" : ""}`;
      if (process.env.FRAME) console.log(tag, JSON.stringify(m));
      if (process.env.DUMP15) console.log(await ev(readFileSync(process.env.DUMP15, "utf8")));
      await shot("nav-15-" + w + "x" + hgt + "-" + (drop ? "nocard" : name === "광고 세트 만들기" ? "ad" : "card"));
      if (m.none) { errs.push(`${tag} 쓰는 칸 없음`); continue; }
      if (m.inB > m.tabs || m.goB > m.tabs || m.boxB > m.tabs) errs.push(`${tag} 쓰는 칸 아래 ${m.inB} · 단추 ${m.goB} · 대화 칸 ${m.boxB} > 아래 탭 위 ${m.tabs} (스크롤 ${m.y})`);
      if (m.bad.length) errs.push(`${tag} 누르면 다른 것: ${m.bad.join(" | ")}`);
      if (MIN[hgt] && m.msgs < MIN[hgt]) errs.push(`${tag} 메시지 칸 ${m.msgs} < ${MIN[hgt]}`);
      if (hgt >= 720 && Math.abs(m.tabs - 8 - m.boxB) > 3) errs.push(`${tag} 대화 칸 아래 ${m.boxB} 가 아래 탭 위 8px(${m.tabs - 8})에 안 맞음 — 잰 높이`);
      if (w === 1280 && hgt === 860 && name === "광고 세트 만들기") {
        // 새 대화 단추가 숨은 방에서도 상태 표시는 보인다.
        const hidden = await ev(`(() => {
          const head = document.querySelector("#th-room #wt-head"), marker = document.createElement("span");
          head.append(marker);
          const lost = ["wt-live", "wt-mine", "wt-stop"].filter(cls => {
            marker.className = cls; marker.textContent = cls;
            return !marker.getClientRects().length;
          });
          marker.remove(); return lost;
        })()`);
        if (hidden.length) errs.push(tag + " 숨은 대화 상태 " + hidden.join(", "));
      }
    }
  }
  await size(1280, 900);
  ok(!errs.length, errs.length + "곳:\n   " + errs.join("\n   "));
});

P.close(); chrome.close(); server.close();
const bad = results.filter(r => !r[2].startsWith("통과"));
console.log(`\n${results.length - bad.length}/${results.length} 통과`);
process.exit(bad.length ? 1 : 0);
