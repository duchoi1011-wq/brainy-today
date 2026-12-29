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
   12 화면 맨 위 줄의 🗂 조직도 — 모든 탭 · 대화 · 여섯 폭에서 보이고 눌리고(44px 터치) 한 개뿐, 줄이 안 겹치고 안 잘림 (2026-12-29) */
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
  await go("/home/index.html", { fresh: true }); await waitFor(`!!document.querySelector(".th-app #th-room")`, 12000, "주소 없이 연 첫 화면"); await sleep(300);
  ok(await ev(`location.hash === "#work/talk" && !!document.querySelector(".th-app")`) && await tabSel() === "run" && await subSel() === "sb-talk", "주소 없이 열면 업무 · 대화: " + await ev("location.hash") + " " + await tabSel() + " " + await subSel());
  ok(await ev(`[...document.querySelectorAll('.tabs .tab')].map(b => b.getAttribute('data-sec')).join() === "run,rec,body,wiki" && !document.getElementById('tab-talk')`), "아래 탭 네 칸 순서");
  ok(await ev(`[...document.querySelectorAll('#sec-bar a.tj')].map(a => a.getAttribute('href')).join() === "#work/talk,#work,#today/morning"`), "업무 윗줄 세 주소: " + await ev(`[...document.querySelectorAll('#sec-bar a.tj')].map(a => a.getAttribute('href')).join()`));
  ok(await ev(`!!document.getElementById('th-nowc') && /내 일/.test(document.querySelector('#th-side .th-h').textContent) && /업무/.test(document.querySelector('#tab-run .tb-lb').textContent)`), "첫 탭 「내 일」 · 지금 할 일 한 건");
  await click('#sec-bar a[href="#today/run"]'); await waitFor(`location.hash === "#today/run" && !!document.getElementById('today-run')`, 4000, "윗줄 → 오늘 할 일");
  ok(await tabSel() === "run" && await subSel() === "sb-run", "오늘 할 일도 업무 탭: " + await tabSel() + " " + await subSel());
  await click('#tab-rec'); await waitFor(`location.hash === "#today/routine"`, 4000, "루틴 탭");
  await click('#tab-run'); await waitFor(`location.hash === "#work/talk"`, 4000, "업무 탭 = 진행 목록");
  await click('#sec-bar a[href="#work/talk"]'); await waitFor(`location.hash === "#work/talk" && !!document.querySelector(".th-app")`, 4000, "윗줄 → 대화");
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
  await click('#tab-run'); await waitFor(`location.hash === "#work/talk"`, 3000, "업무진행");
  await click('#tab-rec'); await waitFor(`location.hash.startsWith("#notes/cal")`, 3000, "다시 누르면 마지막 칸(지난 기록)");
  await ev(`history.back(), true`); await waitFor(`location.hash === "#work/talk"`, 3000, "뒤로 → 업무진행");
});

await test(4, "프로젝트·제안 — 목록 · 아침 · 저녁 · 확인 · 훅·예약", async () => {
  await home("#today/run");
  await click('#sv-proj'); await waitFor(`location.hash === "#work" && !!document.querySelector('#sec-bar')`, 4000, "프로젝트·제안 → 프로젝트 목록");
  ok(await tabSel() === "run" && await subSel() === "sv-proj", "프로젝트 칸: " + await subSel());
  ok(await ev(`[...document.querySelectorAll('#sec-bar a.tj')].map(a => a.getAttribute('href')).join() === "#work/talk,#work,#today/morning"`), "업무 공통 세 보기");
  await click('#sv-sug'); await waitFor(`location.hash === "#today/morning" && !!document.getElementById('today-settle')`, 4000, "아침");
  ok(await tabSel() === "run" && await subSel() === "sb-morning", "아침 칸 표시");
  await click('.sb-more summary'); await click('#sb-daily'); await waitFor(`location.hash === "#today/daily"`, 3000, "저녁");
  await click('#tab-confirm'); await waitFor(`location.hash === "#today/confirm" && !!document.getElementById('today-confirm')`, 4000, "확인");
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
  await click('#tab-run'); await waitFor(`location.hash === "#work/talk"`, 3000, "업무진행");
  await click('#sv-sug'); await waitFor(`location.hash === "#today/auto"`, 3000, "다시 누르면 마지막 칸(훅·예약)");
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
  await click('#tab-run'); await waitFor(`location.hash.startsWith("#today") || location.hash.startsWith("#work/talk")`, 4000, "업무 탭"); await ev(`location.hash = "#today/run", true`); await waitFor(`location.hash === "#today/run" && /가상 프로젝트 할 일/.test(document.querySelector('#today-run')?.textContent || "")`, 4000, "업무진행에 뜸");
  ok(/📁/.test(await ev(`[...document.querySelectorAll('#today-run ol.dq-list > li')].filter(l => /가상 프로젝트 할 일/.test(l.textContent)).map(l => l.textContent).join()`)), "업무진행 줄에 프로젝트 표시");
  await shot("nav-5-proj-1280");
});

await test(6, "옛 주소 — 맞는 탭 · 칸", async () => {
  const M = [["#notes/led", "run", "tab-confirm"], ["#notes/sug", "run", ""], ["#confirm", "run", "tab-confirm"], ["#today/ops", "run", "sb-ops"], ["#notes/cal", "rec", "sb-cal"], ["#today/pick", "run", "sb-pick"], ["#today/day", "run", "sb-add"], ["#today/weekly", "run", "sb-weekly"], ["#work/tasks", "run", "sv-proj"]];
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

P.close(); chrome.close(); server.close();
const bad = results.filter(r => !r[2].startsWith("통과"));
console.log(`\n${results.length - bad.length}/${results.length} 통과`);
process.exit(bad.length ? 1 : 0);
