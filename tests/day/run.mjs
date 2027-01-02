#!/usr/bin/env node
/* 🗓 오늘 하루(src/day-parse.js DAYP · src/home-day.js) 회귀 확인 — 꾸민 자료만(실제 볼트 · 기록 없음), 바깥 연결 · 돈 드는 호출 없음.
   1 말 읽기만(브라우저 없이) — 여러 일 · 시간 · 길이 · 방법(T3 · 앱 · 괄호) · 순서(먼저 · 마지막) · 「광고」 안 쪼갬 · 고치기 말(빼 · 내일로 · 끝냈어 · 지금 시작 · 4시로 옮겨)
   2 빈 오늘 — 맨 위 「오늘 하루」 입구 · 추천은 열린 태스크(프로젝트 밖 포함) + 이유 · 보류 · C 는 빼고 개수 · 예전 「지금 한 걸음」 그대로
   3 한 문장 → 계획 검토(저장 · 자동 연결 없음, 가짜 AI 실패 → 간단히 정리) → 후보 · 찾기로 고른 태스크 열쇠 · 오늘 할 부분 그대로 저장 · 확인한 줄만 · 같은 말 다시 = 중복 안 넣음
   4 중간에 고치기 — 빼 · 시간 옮기기는 대상 줄을 직접 골라 반영 · 되돌리기, 줄마다 ▶ 시작 · ✓ 완료 · ⏭ 미루기 · 다음 · ↑↓ · ✏ 고치기(이은 태스크 그대로)
   5 추천에서 고르기 — 넣기 · ▶ 바로 시작(지금 하는 일은 하나) · 자세히 · T3 → 프로젝트 탭 그 줄 열림 · 앱 그 자리 링크
   6 다시 들어오기 · 기기 사이 — 새로고침 그대로 · #today/day 로 바로 · 다른 기기에서 바뀐 것 반영 · 어제 못 한 일 가져오기
   7 저장 실패 — 되돌리고 알림 · 검토 · 확인한 것 남음 · 다시 반영하면 한 번만 저장
   8 말로 넣기(받아쓰기 흉내) · 폰 390 넘침 없음 · 누를 곳 44px · 어둡게
   9 끊어진 진입 없음 — 오늘 탭의 모든 링크(그 앱 · 탭 주소)가 실제로 열림
   10 미소속 일 상세 이동 · 끝낸 일 다시 안 권함
   11 다시 정리 — 미시작 말 입력 줄만 원문으로 검토 · 반영 전 보존 · 취소 · AI 대기 중 「간단히 정리」(늦은 답 버림) · 진행 · 끝 · 추천 줄 그대로 · 되돌리기 · 폰 가림 없음
   12 재진입 시 기존 말의 실행 차단 · 클릭 전 후보 · 제안 수정/삭제/추가 · 기존 태스크 보존
   가짜 AI: 페이지가 window.DAYINTENT 를 열면 propose 를 감싸 local 아닌 부름은 실패(기본) 또는 멈춤(__aiMode="hang") — local 은 진짜 모듈 그대로
   돌리기: python3 build.py && node tests/day/run.mjs        (한 가지만: node tests/day/run.mjs 3) */
import http from "node:http";
import { createRequire } from "node:module";
import { readFileSync, existsSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";
import { SEED, TODAY } from "../home/fixtures.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const require = createRequire(import.meta.url);
const DAYP = require(join(ROOT, "src", "day-parse.js"));
const ONLY = process.argv[2] || "", ONLYS = ONLY.split(","), SHOTS = process.env.SHOTS || "";
const results = [];
const ok = (c, m) => { if (!c) throw new Error(m); };
async function test(no, name, fn) {
  if (ONLY && !ONLYS.includes(String(no))) return;
  const t0 = Date.now(); if (globalThis.__logs) globalThis.__logs.length = 0;
  try { await fn(); const lg = globalThis.__logs || []; if (lg.length) throw new Error("콘솔 오류: " + lg.slice(0, 4).join(" / ")); results.push([no, name, "통과", Date.now() - t0]); console.log(`✓ ${no}. ${name}`); }
  catch (e) { results.push([no, name, "실패: " + e.message, Date.now() - t0]); console.log(`✗ ${no}. ${name}\n   ${e.message}`); }
}

const APPS = [{ key: "cw", name: "콘텐츠 관제" }, { key: "course", name: "강의 실습" }, { key: "ad", name: "광고 실습" }];
await test(1, "말 읽기 — 여러 일 · 시간 · 길이 · 방법 · 순서 · 고치기 말", async () => {
  const p = s => DAYP.parse(s, { apps: APPS });
  const a = p("오늘은 10시에 운동 30분 하고, 점심 먹고 콘텐츠 대본 T3로 쓰고 그다음 3시에 광고 점검, 저녁엔 단어 복습 20분");
  ok(a.map(x => x.text).join("|") === "운동|점심 먹기|콘텐츠 대본 쓰기|광고 점검|단어 복습", "줄 이름: " + a.map(x => x.text).join("|"));
  ok(a[0].time === "10:00" && a[0].dur === 30, "운동 시간 · 길이: " + JSON.stringify(a[0]));
  ok(a[2].t3 === true, "T3 방법");
  ok(a[3].time === "15:00", "3시 = 오후 3시: " + a[3].time);
  ok(a[4].slot === "저녁" && a[4].dur === 20, "저녁 · 20분");
  const b = p("먼저 메일 정리하고 2시부터 4시까지 강의 실습 Part 3 할 거야 마지막으로 일기 쓰기");
  ok(b.length === 3 && b[0].pos === "first" && b[0].text === "메일 정리", "먼저: " + JSON.stringify(b[0]));
  ok(b[1].text === "강의 실습 Part 3" && b[1].app === "course" && b[1].time === "14:00" && b[1].dur === 120, "범위 · 앱 이름은 이름에 남김: " + JSON.stringify(b[1]));
  ok(b[2].pos === "last" && b[2].text === "일기 쓰기", "마지막: " + JSON.stringify(b[2]));
  const c = p("산책 1시간 반 (음악 들으면서), 오후 3시 반 엄마 전화, 밤 11시 책 읽을 거야, 블로그 글 노트북으로 할게, 아침에 기도하고 광고 세트 정리");
  ok(c[0].dur === 90 && c[0].how === "음악 들으면서", "괄호 방법 · 1시간 반: " + JSON.stringify(c[0]));
  ok(c[1].time === "15:30" && c[1].text === "엄마 전화", "3시 반: " + JSON.stringify(c[1]));
  ok(c[2].time === "23:00" && c[2].text === "책 읽기", "읽을 거야 → 읽기: " + JSON.stringify(c[2]));
  ok(c[3].text === "블로그 글" && c[3].how === "노트북으로", "…으로 할게 → 방법: " + JSON.stringify(c[3]));
  ok(c[4].text === "기도" && c[4].slot === "아침", "기도(도 안 떼임) · 아침: " + JSON.stringify(c[4]));
  ok(c[5].text === "광고 세트 정리", "「광고」 안 쪼갬: " + JSON.stringify(c[5]));
  const ops = ["운동은 빼줘", "단어 복습 내일로", "대본 쓰기 끝냈어", "광고 세트 만들기 지금 시작", "광고 점검 4시로 옮겨"].map(s => p(s)[0]);
  ok(ops.map(x => x.op).join("|") === "del|later|done|now|edit", "고치기 말: " + ops.map(x => x.op).join("|"));
  ok(ops[4].find === "광고 점검" && ops[4].time === "16:00", "옮기기: " + JSON.stringify(ops[4]));
  const back = DAYP.parse(DAYP.toLine({ text: "광고 점검", time: "16:30", dur: 45, t3: true, how: "폰으로", app: "cw" }, APPS), { apps: APPS })[0];
  ok(back.text === "광고 점검" && back.time === "16:30" && back.dur === 45 && back.t3 && back.app === "cw" && back.how === "폰으로", "고치기 칸 글을 다시 읽으면 같은 줄: " + JSON.stringify(back));
  ok(DAYP.best("콘텐츠 대본", [{ n: "따로 콘텐츠 대본 쓰기" }, { n: "광고 세트 만들기" }], x => x.n, 0.72), "이름 일부로 태스크 찾기");
  ok(!DAYP.best("광고 점검", [{ n: "광고 세트 만들기" }], x => x.n, 0.72), "앞 낱말만 같은 태스크와 잇지 않음");
});

/* ---------- 브라우저 ---------- */
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const server = http.createServer((q, s) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  if (p === "/__blank") { s.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" }); s.end("<!doctype html><title>blank</title>"); return; }
  const CPR = join(ROOT, "..", "content-plan"), cp = p.startsWith("/content-plan/");
  const f = cp ? join(CPR, p.slice("/content-plan".length)) : join(ROOT, p);
  if (!f.startsWith((cp ? CPR : ROOT) + "/") || !existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream", "cache-control": "no-store" }); s.end(readFileSync(f));
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const chrome = await launch();
const P = await openPage(chrome.port);
const logs = globalThis.__logs = [];
P.on("Runtime.consoleAPICalled", e => { if (e.type === "error") logs.push(e.args.map(a => a.value || a.description || "").join(" ")); });
P.on("Runtime.exceptionThrown", e => logs.push("예외: " + (e.exceptionDetails.exception && e.exceptionDetails.exception.description || e.exceptionDetails.text)));
P.on("Fetch.requestPaused", e => {
  const u = e.request.url;
  if (/supabase(\.min)?\.js/.test(u)) P.send("Fetch.fulfillRequest", { requestId: e.requestId, responseCode: 200, responseHeaders: [{ name: "content-type", value: "text/javascript" }], body: Buffer.from(FAKE).toString("base64") }).catch(() => {});
  else if (u.startsWith(BASE)) P.send("Fetch.continueRequest", { requestId: e.requestId }).catch(() => {});
  else P.send("Fetch.failRequest", { requestId: e.requestId, errorReason: "BlockedByClient" }).catch(() => {});
});
const pad = n => String(n).padStart(2, "0");
const YDAY = (() => { const d = new Date(); const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1); return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`; })();
const DSEED = Object.assign({}, SEED, { [`day/${YDAY}`]: { date: YDAY, items: [
  { id: "y1", text: "어제 남은 장보기", state: "todo", time: "", slot: "", dur: 0, how: "", app: "", t3: false, task: "", src: "말", at: YDAY + "T09:00:00Z" },
  { id: "y2", text: "어제 끝낸 일", state: "done", time: "", slot: "", dur: 0, how: "", app: "", t3: false, task: "", src: "말", at: YDAY + "T09:00:00Z" }] } });
await P.send("Page.enable"); await P.send("Runtime.enable");
await P.send("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
/* 받아쓰기 흉내 — start 하면 「8시 기도」를 들려주고 끝난다(마이크 · 바깥 연결 없음) */
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = ${JSON.stringify(DSEED)}; window.confirm = function () { return true; };
  window.__aiMode = "fail"; window.__aiCalls = [];
  (function () { var real; Object.defineProperty(window, "DAYINTENT", { configurable: true, get: function () { return real; }, set: function (v) {
    if (!v || typeof v.propose !== "function") { real = v; return; }
    var w = Object.create(v), p0 = v.propose.bind(v);
    w.propose = function (t, c, o) {
      window.__aiCalls.push({ local: !!(o && o.local), text: t, tasks: c && c.tasks ? c.tasks.length : -1, signal: !!(o && o.signal) });
      if (o && o.local) return p0(t, c, o);
      if (window.__aiMode === "hang") return new Promise(function (res, rej) { if (o && o.signal) o.signal.addEventListener("abort", function () { rej(new Error("aborted")); }); });
      return Promise.reject(new Error("가짜 AI 꺼짐"));
    };
    real = w; } }); })();
  window.SpeechRecognition = window.webkitSpeechRecognition = function () { var r = this; r.start = function () { setTimeout(function () { r.onresult && r.onresult({ results: [[{ transcript: "8시 기도" }]] }); r.onend && r.onend(); }, 60); }; r.stop = function () { r.onend && r.onend(); }; };` });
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
const dayReady = `document.querySelector('#today-day') && !/서버에서 읽는 중/.test(document.querySelector('#today-day').textContent)`;
async function home(hash, fresh = true) { await go("/home/index.html" + hash, { fresh }); await waitFor(homeReady, 12000, "홈 화면"); await waitFor(dayReady, 8000, "오늘 하루 읽기"); await sleep(250); }
const clickNow = (sel) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.scrollIntoView({ block: "center" }); e.click(); return true; })()`);
/* 누를 것이 지금 칸에 없으면 사람처럼 오늘 실행 탭을 차례로 눌러 찾는다(진행 → 기록 → 추천 → 루틴) — 못 찾으면 원래 칸으로 */
async function click(sel) {
  if (await clickNow(sel)) return true;
  if (!(await ev(`!!document.getElementById('today-pane')`))) return false;   /* 2026-12-27 — 옛 #today-panes 줄 대신 아래 탭 · 윗줄(#sec-bar) — 칸이 있는 화면이면 다른 칸도 찾아본다 */
  const was = await paneNow();
  for (const p of ["run", "day", "pick", "routine"]) {
    if (p === was) continue;
    await pane(p);
    if (await ev(`!!document.querySelector(${JSON.stringify(sel)})`)) return clickNow(sel);
  }
  if (was) await pane(was);
  return false;
}
async function shot(name) { if (!SHOTS) return; mkdirSync(SHOTS, { recursive: true }); const r = await P.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false }); writeFileSync(join(SHOTS, name + ".png"), Buffer.from(r.data, "base64")); }
const dayDoc = () => ev(`(window.__fakeDocs()["day/${TODAY}"] || {}).data || null`);
/* 2026-12-23 오늘 실행 안쪽 탭 — 진행 · 루틴 · 기록 · 추천은 고른 칸 하나만 그린다. 읽고 누르기 전에 사람처럼 그 탭을 누른다(상태는 S 에 남아 탭을 오가도 그대로) */
const paneNow = () => ev(`document.getElementById('today-pane')?.getAttribute('data-pane') || ""`);
async function pane(p) {
  if (await paneNow() === p) return;
  /* 2026-12-27 — 루틴은 🔁 루틴·기록 탭, 나머지는 ▶ 업무진행 탭의 칸(#sb-run · #sb-add · #sb-pick) */
  if (p === "routine") ok(await clickNow('#tab-rec'), "루틴·기록 탭 없음");
  /* 2027-01-01 — 「오늘 할 일」만 업무진행 옆 고정 칸. 제안 담기 · 말로 추가는 세부에 접혀 있어 그 칸 주소로 연다(화면 안 링크와 같은 주소) */
  else await ev(`location.hash = ${JSON.stringify({ run: "#today/run", pick: "#today/pick", day: "#today/day" }[p])}, true`);
  await waitFor(`document.getElementById('today-pane')?.getAttribute('data-pane') === "${p}"`, 3000, p + " 탭");
}
const rowsNow = () => ev(`[...document.querySelectorAll('#today-run ol.dq-list > li')].map(li => ({ id: li.getAttribute('data-id'), t: li.querySelector('.dq-tx b').textContent, m: li.querySelector('.dq-meta').textContent, cur: li.classList.contains('cur'), st: li.className }))`);
async function rows() { await pane("run"); return rowsNow(); }
const recsNow = () => ev(`[...document.querySelectorAll('#today-day ol.dq-recs > li')].map(li => ({ k: li.getAttribute('data-k'), t: li.querySelector('.dq-tx b').textContent, why: li.querySelector('.dq-meta').textContent }))`);
async function recs() { await pane("pick"); return recsNow(); }
async function say(s) {
  await pane("day");
  await ev(`(() => { const t = document.getElementById("day-input"); t.focus(); t.value = ${JSON.stringify(s)}; t.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
  await ev(`document.getElementById("day-input").dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })), true`);
  await sleep(350);
}
/* 계획 검토 — 말 → 검토 칸(저장 없음) → 줄마다 고르기 · 확인 → 반영 */
const PLAN = "#day-plan", PREADY = `document.querySelector('#day-plan[data-st="ready"]')`;
async function plan(s) { await say(s); await waitFor(PREADY, 6000, "계획 검토 칸"); }
async function planRows() { await pane("day"); return planRowsNow(); }
const planRowsNow = () => ev(`[...document.querySelectorAll('#day-plan li.dqp-r')].map(li => ({ i: li.getAttribute('data-row'), t: li.querySelector('.dqp-title')?.value ?? li.querySelector('.dqp-mtt')?.textContent, op: li.querySelector('.dqp-op.accent')?.textContent || '새 일',
  need: li.classList.contains('need'), cands: [...li.querySelectorAll('[data-act="dayp-pick"]')].map(b => b.getAttribute('data-k')), targets: [...li.querySelectorAll('[data-act="dayp-target"]')].map(b => ({ id: b.getAttribute('data-id'), t: b.querySelector('b').textContent })) }))`);
const rowSel = (i) => `#day-plan li.dqp-r[data-row="${i}"]`;
async function pickTask(i, key) {
  if (await click(`${rowSel(i)} [data-act="dayp-pick"][data-k="${key}"]`)) return "후보";
  ok(await ev(`(() => { const s = document.querySelector('${rowSel(i)} [data-dp="q"]'); if (!s) return false; s.value = ${JSON.stringify(key.slice(0, 6))}; s.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`), "찾기 칸 없음");
  ok(await click(`${rowSel(i)} [data-act="dayp-pick"][data-k="${key}"]`), "찾기로 태스크를 못 고름: " + key);
  return "찾기";
}
/* links: { 줄 제목 일부: 태스크 열쇠 } · targets: { 줄 제목 · 찾을 이름 일부: 오늘 줄 이름 } — 나머지는 새 일(필요하면 「오늘만 새 일」, 아니면 ✓ 확인) */
async function confirmAll({ links = {}, targets = {} } = {}) {
  const how = {};
  for (const r of await planRows()) {
    const sel = rowSel(r.i);
    if (r.op === "새 일") {
      const w = Object.keys(links).find(k => r.t.includes(k)); if (w) { how[r.i] = await pickTask(r.i, links[w]); continue; }
      if (r.need) ok(await click(`${sel} [data-act="dayp-pick"][data-k="__new"]`), "오늘만 새 일 단추 없음");
      else ok(await click(`${sel} [data-act="dayp-ok"]`), "✓ 확인 단추 없음");
    } else {
      const w = Object.keys(targets).find(k => r.t.includes(k)), tg = (w && r.targets.find(x => x.t === targets[w])) || r.targets[0];
      ok(tg, "대상 줄 후보 없음: " + JSON.stringify(r));
      await click(`${sel} [data-act="dayp-target"][data-id="${tg.id}"]`);
    }
  }
  return how;
}
async function apply() { await pane("day"); ok(await click('#day-plan [data-act="dayp-apply"]:not([disabled])'), "반영 단추가 꺼져 있음"); await sleep(400); }
const SENT = "10시에 운동 30분 하고, 점심 먹고 따로 콘텐츠 대본 T3로 쓰고, 3시에 광고 점검, 저녁엔 단어 복습 20분";

await test(2, "빈 오늘 — 맨 위 입구 · 열린 태스크 추천과 이유 · 보류 · C 뺌 · 예전 지금 한 걸음 그대로", async () => {
  await home("#today/run");
  /* 2026-12-23 — 그냥 들어오면 ▶ 진행 칸 하나(오늘 담은 일이 없으면 ☀️ 추천 · ✍ 기록 탭으로 가는 안내), 루틴 · 기록 · 추천은 탭을 눌러 제자리에서 */
  const t0 = await ev(`({ pane: document.getElementById('today-pane')?.getAttribute('data-pane'), first: document.querySelector('#today-pane > section')?.id, run: !!document.getElementById('today-run'), others: ["today-checks", "today-write", "today-pick"].filter(x => document.getElementById(x)), go: [...document.querySelectorAll('#today-run .dz-empty a[data-act="tdpane"]')].map(a => a.getAttribute('data-p')).join() })`);
  ok(t0.pane === "run" && t0.first === "today-day" && t0.run && !t0.others.length, "#today 첫 칸이 ▶ 진행 하나가 아님: " + JSON.stringify(t0));
  ok(t0.go === "pick" && await ev(`!!document.getElementById('day-add')`), "빈 오늘 할 일 — ☀️ 제안 담기 안내 · 바로 아래 ＋ 추가 칸(2026-12-27 — 「말로 추가」 안내는 ＋ 칸 옆 링크)이 없음: " + t0.go);
  await pane("day");
  const tIn = await ev(`!!document.getElementById('day-input')`);
  await pane("pick");
  const t = await ev(`({ input: ${tIn}, step: !!document.querySelector('#today-pick .stepnow'), back: (document.querySelector('.dq-back') || {}).textContent || "" })`);
  ok(t.input, "입력 칸 없음");
  ok(t.step, "비었을 때 예전 지금 한 걸음이 사라짐");
  const r = await recs(), names = r.map(x => x.t);
  ok(names[0] === "강의 실습 마치기 Part 3" && /진행 중/.test(r[0].why) && /기한 2일 지남/.test(r[0].why), "첫 추천 · 이유: " + JSON.stringify(r[0]));
  ok(!names.includes("광고 세트 만들기") && !names.includes("하위 일 멈춤"), "C · 보류가 추천에 있음: " + names);
  const all = await ev(`[...document.querySelectorAll('#today-day ol.dq-recs > li .dq-tx b')].map(b => b.textContent)`);
  /* 미소속 · 미분류 일은 자동 D(직접 안 정함)라 추천에서 빠지고 「추천에서 뺀 일」 목록으로 접근 — 총수 = 추천 + 제외 */
  ok(!all.includes("어디에도 없는 일") && !all.includes("이름 틀린 프로젝트 일"), "자동 D 인 미소속 · 미분류 일이 추천 목록에 있음: " + all);
  const sk = await ev(`[...document.querySelectorAll(".dq-sk [data-act=daydetail]")].map(b => ({ k: b.getAttribute("data-k"), t: b.textContent }))`);
  ok(sk.some(x => x.k === "어디에도 없는 일") && sk.some(x => x.k === "이름 틀린 프로젝트 일"), "미소속 · 미분류 일이 추천 제외 목록에 없음: " + JSON.stringify(sk));
  ok(sk.some(x => /보류/.test(x.t)) && sk.some(x => /C/.test(x.t)), "보류 · C 가 추천 제외 목록에 없음: " + JSON.stringify(sk));
  ok(await ev(`document.querySelector(".dq-back .fhead")?.getAttribute("aria-expanded") === "false" && !document.querySelector(".dq-sk [data-act=daypick]")`), "추천 제외 목록은 접힘 · 바로 시작 없음");
  ok(sk.length === 4 && /4개/.test(t.back), "뺀 개수: " + t.back + " / 목록 " + sk.length);
  ok(r.length >= 1 && !r.some(x => sk.some(y => x.k === "t:" + y.k)), "추천과 제외 목록이 겹침 — 추천 " + r.length + " · 제외 " + sk.length);
  /* 업무 대화 진입 — 추천 상세 열면 버튼 하나 */
  await click(`.dq-rec:first-child [data-act="daymore"]`);
  /* 2026-12-26 톡방(c6cbff3) 뒤 — 작업실에 방이 있으면 「💬 톡방에서 바로 진행」 링크, 없으면 「💬 이 일 AI와 대화」 단추. 어느 쪽이든 대화 입구는 하나 */
  const chats = await ev(`[...document.querySelectorAll('.dq-rec:first-child [data-act="taskchat"], .dq-rec:first-child a[href^="#work/pw/t/"], .dq-rec:first-child a[href^="#work/talk/"]')].filter(e => /💬/.test(e.textContent)).map(e => e.textContent.trim())`);
  /* 2027-01 — 상세를 열면 대화창이 그 자리에 바로 펼쳐진다 */
  ok(chats.length === 1 || await ev(`/여기서 대화하며 진행/.test(document.querySelector('.dq-rec:first-child .dq-more').textContent) && !!document.querySelector('.dq-rec:first-child #wt')`), "추천 상세에 이 일 AI와 대화 입구가 하나가 아님: " + JSON.stringify(chats));
});

await test(3, "말 → 계획 검토 — 저장 · 연결 없이 제안 · 고른 태스크 열쇠 · 오늘 할 부분 그대로 · 확인한 줄만 · 중복 안 넣음", async () => {
  await home("#today/run");
  await plan(SENT);
  const d0 = await dayDoc();
  ok(!d0 || !(d0.items || []).length, "검토 전에 저장됨: " + JSON.stringify(d0).slice(0, 200));
  ok(!(await rows()).length, "검토 전에 오늘 목록에 줄이 생김");
  await pane("day");   /* 검토는 ✍ 기록 탭에 그대로 남아 있음 */
  const calls = await ev(`window.__aiCalls`);
  ok(calls.length >= 2 && calls[0].local === false && calls[calls.length - 1].local === true && calls[0].tasks > 0 && calls[0].signal, "AI 먼저 → 실패하면 간단히 정리(DAYINTENT 를 window 로 열어야 가짜 AI가 끼워짐): " + JSON.stringify(calls));
  ok(/AI 정리가 안 돼서 간단히 정리/.test(await ev(`document.querySelector('${PLAN}').textContent`)), "간단히 정리 안내 없음");
  ok(await ev(`document.querySelector('#day-plan [data-act="dayp-apply"]').disabled`), "아무것도 확인 안 했는데 반영 단추가 켜짐");
  const pr = await planRows();
  ok(pr.length >= 4 && pr.some(r => /운동/.test(r.t)) && pr.some(r => /콘텐츠 대본/.test(r.t)), "검토 줄: " + JSON.stringify(pr.map(r => r.t)));
  const rCont = pr.find(r => /콘텐츠 대본/.test(r.t));
  const how = await confirmAll({ links: { "콘텐츠 대본": "따로 콘텐츠 대본 쓰기" } });
  ok(await ev(`(() => { const h = document.querySelector('#day-plan [data-dp="part"]'); if (!h) return false;
    h.value = "내용이 긴 단계도 고치는 동안 전부 보이는지 확인하기 ".repeat(6).trim();
    h.dispatchEvent(new Event("input", {bubbles:true})); return h.clientHeight >= h.scrollHeight - 1; })()`), "오늘 할 부분을 고칠 때 긴 내용이 가려짐");
  const part = await ev(`(document.querySelector('${rowSel(rCont.i)} [data-dp="part"]') || {}).value || ""`);
  ok(!((await dayDoc()) || { items: [] }).items.length, "반영 전에 저장됨");
  await apply();
  await waitFor(`!document.querySelector('${PLAN}')`, 4000, "반영 뒤 검토 칸이 닫힘");
  const d = await dayDoc();
  ok(d && d.date === TODAY && d.items.length === pr.length, "확인한 줄 수만큼 저장: " + JSON.stringify(d && d.items.map(x => x.text)));
  const c = d.items.find(x => x.task === "따로 콘텐츠 대본 쓰기");
  ok(c && c.src === "확인" && (c.part || "") === part, "고른 태스크 열쇠 · 오늘 할 부분(" + how[rCont.i] + "): " + JSON.stringify(c));
  ok(d.items.filter(x => x.task).length === 1, "고르지 않은 줄이 태스크와 이어짐(자동 연결): " + JSON.stringify(d.items.filter(x => x.task)));
  const msg3 = await ev(`document.querySelector('#today-write .dq-msg').textContent`);   /* 알림 · 입력 칸은 반영한 ✍ 기록 탭에 */
  ok(/넣음/.test(msg3) && /고른 태스크와 이음/.test(msg3), "알림: " + msg3);
  ok(await ev(`document.getElementById("day-input").value === ""`), "반영 뒤 입력 글이 남음");
  const r = await rows();
  ok(r.length === pr.length && r[0].cur, "오늘 목록 · 지금 할 일: " + JSON.stringify(r.map(x => x.t)));
  ok(!(await ev(`!!document.querySelector('#today-run .stepnow')`)), "지금 한 걸음이 진행에 같이 뜸(두 장)");
  const recs3 = (await recs()).map(x => x.t);
  ok(!(await ev(`!!document.querySelector('#today-pick .stepnow')`)), "담은 일이 있는데 추천 칸에 지금 한 걸음이 뜸");
  ok(!recs3.includes("따로 콘텐츠 대본 쓰기"), "넣은 태스크가 추천에 또 있음");
  await ev(`scrollTo(0, 0), true`); await shot("3-day-pc");
  /* 같은 말 다시 — 확인해도 중복으로 안 넣음 */
  const n = d.items.length;
  await plan("운동 30분, 단어 복습");
  await confirmAll(); await apply();
  const d2 = await dayDoc(), m2 = await ev(`document.querySelector('#today-write .dq-msg').textContent`);
  ok(d2.items.length === n, "같은 말을 또 넣음: " + d2.items.length);
  ok(/이미 있어요/.test(m2), "중복 알림: " + m2);
});

await test(4, "중간에 고치기 — 먼저 · 빼 · 옮기기 · 되돌리기 · 시작 · 완료 · 미루기 · 다음 · 순서 · ✏", async () => {
  await home("#today/run", false);
  await plan("먼저 메일 정리");
  await confirmAll(); await apply();
  let r = await rows(); ok(r.some(x => x.t === "메일 정리하기"), "넣기: " + r.map(x => x.t));
  const ad0 = r.find(x => x.t === "광고 점검하기"), n0 = r.length; ok(ad0, "광고 점검 줄 없음: " + r.map(x => x.t));
  await plan("운동은 빼줘, 광고 점검 9시로 옮겨");
  const pr = await planRows();
  ok(pr.some(x => x.op === "빼기") && pr.some(x => x.op === "고치기"), "고치기 말의 뜻: " + JSON.stringify(pr.map(x => x.op + ":" + x.t)));
  ok(await ev(`document.querySelector('#day-plan [data-act="dayp-apply"]').disabled`), "대상 줄을 안 골랐는데 반영 가능");
  ok((await rows()).length === n0, "검토만 했는데 줄이 바뀜");
  await confirmAll({ targets: { "운동": "운동", "광고": "광고 점검하기" } }); await apply();
  r = await rows();
  ok(!r.some(x => x.t === "운동"), "운동이 안 빠짐");
  const ad = r.find(x => x.t === "광고 점검하기"); ok(ad && /09:00/.test(ad.m), "옮긴 시간: " + JSON.stringify(ad));
  await click('.dq-msg [data-act="dayundo"]'); await sleep(300);
  r = await rows();
  ok(r.some(x => x.t === "운동") && r.find(x => x.t === "광고 점검하기").m === ad0.m, "되돌리기: " + r.map(x => x.t + x.m));
  /* ▶ 시작 — 둘째 줄 */
  const second = r[1];
  await click(`#today-day li[data-id="${second.id}"] [data-act="daystart"]`); await sleep(300);
  let d = await dayDoc(); ok(d.items.find(x => x.id === second.id).state === "doing" && d.cur === second.id, "시작 저장");
  ok(/하는 중/.test(await ev(`document.querySelector('#today-day .dq-now').textContent`)), "지금 카드가 하는 중이 아님");
  /* 다른 줄 시작하면 앞 줄은 할 일로 — 하는 일은 하나 */
  await click(`#today-day li[data-id="${r[0].id}"] [data-act="daystart"]`); await sleep(300);
  d = await dayDoc(); ok(d.items.filter(x => x.state === "doing").length === 1 && d.items.find(x => x.id === r[0].id).state === "doing", "하는 일이 둘");
  /* ✓ 완료 (지금 카드) */
  await click('#today-day .dq-now [data-act="daydone"]'); await sleep(300);
  d = await dayDoc(); ok(d.items.find(x => x.id === r[0].id).state === "done", "완료 저장");
  ok(/끝낸 것 1/.test(await ev(`document.getElementById('today-day').textContent`)), "끝낸 것 접기");
  ok(/✓ 1\//.test(await ev(`document.querySelector('#today-run .progress-row .pill').textContent`)), "진행 수");
  /* 다음 → */
  const before = (await ev(`document.querySelector('#today-day .dq-now .stept').textContent`));
  await click('#today-day .dq-now [data-act="daynext"]'); await sleep(300);
  const after = (await ev(`document.querySelector('#today-day .dq-now .stept').textContent`));
  ok(before !== after, "다음이 안 바뀜: " + before);
  /* ⏭ 미루기 */
  await click('#today-day .dq-now [data-act="daylater"]'); await sleep(300);
  d = await dayDoc(); ok(d.items.some(x => x.state === "later" && x.text === after), "미루기 저장");
  /* ↓ 순서 · ✏ 고치기 — 2026-12-27 기본은 「중요도 순」, ↑↓ 는 「담은 순서」를 고른 뒤 ⋯ 안에 */
  r = await rows();
  ok(await click('#today-run .dq-sort [data-act="daysort"][data-v="mine"]'), "「담은 순서」 칩 없음"); await sleep(200);
  r = await rows();
  await click(`#today-day li[data-id="${r[0].id}"] [data-act="daymore"]`); await sleep(200);
  await click(`#today-day li[data-id="${r[0].id}"] [data-act="daydown"]`); await sleep(300);
  let r2 = await rows(); ok(r2[1].id === r[0].id, "↓ 순서: " + r2.map(x => x.t));
  const tgt = r2.find(x => x.t === "광고 점검하기");
  await click(`#today-day li[data-id="${tgt.id}"] [data-act="daymore"]`); await sleep(200);
  await click(`#today-day li[data-id="${tgt.id}"] [data-act="dayed"]`); await sleep(200);
  await ev(`(() => { document.getElementById('day-ed-${tgt.id}').value = "광고 점검"; document.getElementById('day-ew-${tgt.id}').value = "4시 30분 45분"; document.getElementById('day-e3-${tgt.id}').checked = true; return true; })()`);
  await click(`#today-day li[data-id="${tgt.id}"] [data-act="dayedsave"]`);
  await sleep(350);
  d = await dayDoc(); const e = d.items.find(x => x.id === tgt.id);
  ok(e.time === "16:30" && e.dur === 45 && e.t3 === true && e.text === "광고 점검", "고치기 저장: " + JSON.stringify(e));
  const before4 = (await dayDoc()).items.find(x => x.task);
  if (before4) {   /* ✏ 고치기는 이은 태스크를 이름으로 다시 맞추지 않음 */
    await click(`#today-day li[data-id="${before4.id}"] [data-act="daymore"]`); await sleep(200);
    await click(`#today-day li[data-id="${before4.id}"] [data-act="dayed"]`); await sleep(200);
    await ev(`(() => { const i = document.querySelector('[data-dayed="${before4.id}"]'); if (!i) return false; i.value = "전혀 다른 이름 5시"; i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })); return true; })()`);
    await sleep(350);
    ok((await dayDoc()).items.find(x => x.id === before4.id).task === before4.task, "✏ 고치기가 이은 태스크를 바꿈");
  }
});

await test(5, "추천에서 고르기 — 넣기 · ▶ 바로 시작 · 자세히 · T3 → 프로젝트 탭 그 줄 · 앱 그 자리", async () => {
  await home("#today/run", false);
  const r0 = await recs(), first = r0.find(x => x.t === "강의 실습 마치기 Part 3"), other = r0.find(x => x.t === "하위 일 하나");
  ok(first && other, "추천 후보: " + r0.map(x => x.t));
  await click(`#today-day li[data-k="${other.k}"] [data-act="dayadd"]`); await sleep(300);
  let d = await dayDoc(), it = d.items.find(x => x.task === "하위 일 하나");
  ok(it && it.src === "추천" && it.state === "todo", "넣기 저장: " + JSON.stringify(it));
  ok(!(await recs()).some(x => x.t === "하위 일 하나"), "넣은 것이 추천에 남음");
  await click(`#today-day li[data-k="${first.k}"] [data-act="daypick"]`); await sleep(300);
  d = await dayDoc(); it = d.items.find(x => x.task === "강의 실습 마치기 Part 3");
  ok(it && it.state === "doing" && d.cur === it.id && d.items.filter(x => x.state === "doing").length === 1, "바로 시작: " + JSON.stringify(it));
  const now = await ev(`({ t: document.querySelector('#today-day .dq-now .stept').textContent, a: [...document.querySelectorAll('#today-day .dq-now a.btn')].map(a => a.getAttribute('href') + " " + a.textContent) })`);
  ok(now.t === "강의 실습 마치기 Part 3", "지금 카드: " + now.t);
  ok(now.a.some(x => /course\/#task\//.test(x) && /강의 실습에서 진행/.test(x)), "강의 실습 그 칸 링크: " + now.a);
  /* 자세히 · T3 → 프로젝트 탭 모든 태스크에서 그 줄이 열림 */
  await click(`#today-day li[data-id="${it.id}"] [data-act="daymore"]`); await sleep(200);
  ok(await ev(`!!document.querySelector('#today-day li[data-id="${it.id}"] .tk-brief')`), "펼친 줄에 한눈에(무슨 일 · 진행) 없음");
  await click(`#today-day li[data-id="${it.id}"] [data-act="daydetail"]`);
  await waitFor(`location.hash === "#work/tasks" && document.querySelector('.tk.tk-c.open[data-k="강의 실습 마치기 Part 3"]')`, 4000, "프로젝트 탭 그 줄 열림");
  ok(await ev(`!!document.querySelector('.tk.tk-c.open[data-k="강의 실습 마치기 Part 3"] [data-act="t3open"]')`), "T3 단추 없음");
  await ev(`history.back(), true`); await waitFor(`location.hash.startsWith("#today") && document.getElementById('today-day')`, 4000, "뒤로 오늘");
});

await test(6, "다시 들어오기 · 기기 사이 — 새로고침 · #today/day · 다른 기기 변경 · 어제 못 한 일", async () => {
  await home("#today/run", false);
  const n0 = (await rows()).length;
  await P.send("Page.reload", {}); await waitFor(homeReady, 10000); await waitFor(dayReady, 6000); await sleep(300);
  ok((await rows()).length === n0, "새로고침 뒤 줄 수가 다름");
  await go("/home/index.html#today/day"); await waitFor(homeReady, 10000); await waitFor(dayReady, 6000); await sleep(400);
  ok(await ev(`document.activeElement && document.activeElement.id === "day-input"`), "#today/day 에서 입력에 초점 없음");
  const top = await ev(`document.getElementById('today-pane').getAttribute('data-pane') + "/" + Math.round(document.getElementById('day-input').getBoundingClientRect().top) + "/" + Math.round(document.getElementById('sec-bar').getBoundingClientRect().top) + "/" + innerHeight`);   /* 2026-12-27 — 탭 줄은 #sec-bar */
  { const [pn, inp, bar, ih] = top.split("/"); ok(pn === "day" && +inp > 0 && +inp < +ih - 100 && +bar >= 0, "#today/day 에서 ✍ 기록 탭 · 입력 칸이 첫 화면에 안 보임: " + top); }
  await pane("run");
  /* 다른 기기에서 한 줄 더함 */
  const d = await dayDoc(), nd = JSON.parse(JSON.stringify(d));
  nd.items.push({ id: "rm1", text: "다른 기기에서 넣은 일", state: "todo", time: "", slot: "", dur: 0, how: "", app: "", t3: false, task: "", src: "확인", at: new Date().toISOString() }); nd.updatedAt = new Date(Date.now() + 1000).toISOString();
  await ev(`(window.__fakeRemoteSet("day/${TODAY}", ${JSON.stringify(nd)}), true)`);
  await waitFor(`[...document.querySelectorAll('#today-day .dq-tx b')].some(b => b.textContent === "다른 기기에서 넣은 일")`, 4000, "다른 기기 변경 반영");
  /* 어제 못 한 일 */
  ok(/어제 못 한 일 1개/.test(await ev(`document.getElementById('today-day').textContent`)), "어제 못 한 일 안내 없음");
  await click('[data-act="daycarry"]'); await sleep(300);
  const d2 = await dayDoc();
  ok(d2.carried === true && d2.items.some(x => x.text === "어제 남은 장보기" && x.src === "어제") && !d2.items.some(x => x.text === "어제 끝낸 일"), "가져오기: " + JSON.stringify(d2.items.map(x => x.text)));
  ok(!/어제 못 한 일/.test(await ev(`document.getElementById('today-day').textContent`)), "가져온 뒤에도 안내가 남음");
});

await test(7, "저장 실패 — 되돌리고 알림 · 글 남음 · 다음엔 저장", async () => {
  await home("#today/run", false);
  const n0 = (await dayDoc()).items.length;
  await ev(`localStorage.setItem("__fail", JSON.stringify({ upsert: "day/" })), true`);
  await plan("6시 저녁 장보기 실패 시험");
  await confirmAll(); await apply();
  await waitFor(`/저장하지 못해 되돌렸어요/.test(document.getElementById('today-day').textContent)`, 4000, "실패 알림");
  ok((await dayDoc()).items.length === n0, "서버에 실패 값");
  ok(!(await rows()).some(x => /실패 시험/.test(x.t)), "화면에 실패 줄이 남음");
  await pane("day");
  ok(/실패 시험/.test(await ev(`document.getElementById("day-input").value`)), "말한 글이 사라짐");
  await waitFor(PREADY, 3000, "실패 뒤 검토 칸이 남음");
  ok(await ev(`!!document.querySelector('#day-plan li.dqp-r.ok') && !document.querySelector('#day-plan [data-act="dayp-apply"]').disabled`), "실패 뒤 확인한 것이 사라짐");
  await ev(`localStorage.removeItem("__fail"), true`);
  await apply();
  await click('#day-plan [data-act="dayp-apply"]:not([disabled])'); await sleep(400);   /* 두 번 눌러도 한 번만 */
  ok((await dayDoc()).items.filter(x => /실패 시험/.test(x.text)).length === 1, "다시 반영: 저장 안 됨 또는 두 번 들어감");
});

await test(8, "말로 넣기 · 폰 390 넘침 없음 · 누를 곳 44px · 어둡게", async () => {
  await home("#today/run", false);
  await pane("day");
  ok(await ev(`!!document.querySelector('[data-act="daymic"]')`), "받아쓰기 단추 없음");
  await click('[data-act="daymic"]'); await sleep(400);
  const mv = await ev(`document.getElementById("day-input").value + " | " + (document.querySelector('.dq-msg') || {}).textContent + " | " + typeof window.webkitSpeechRecognition`);
  ok(/8시 기도/.test(mv), "받아쓴 글이 칸에 없음: " + mv);
  await waitFor(PREADY, 6000, "마이크 종료 후 추가 클릭 없이 검토");
  ok(!((await dayDoc())?.items || []).some(x => x.text === "기도"), "검토 전에 받아쓴 말이 저장됨");
  await confirmAll(); await apply();
  ok((await dayDoc()).items.some(x => x.text === "기도" && x.time === "08:00"), "받아쓴 말로 세팅 안 됨");
  for (const dark of [false, true]) {
    await P.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: dark ? "dark" : "light" }] });
    await size(390, 844, true); await home("#today/run", false);
    for (const pn of ["run", "day", "pick"]) {   /* 오늘 실행 탭마다 — 진행 · 기록 · 추천 */
      await pane(pn);
      if (pn === "run") { await click('#today-run ol.dq-list > li [data-act="daymore"]'); await sleep(700); }
      const ph = await ev(`(() => { const V = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
        const bs = [...document.querySelectorAll('#today-day button.btn, #today-day .dq-ck, #today-day a.btn, #sec-bar a.tj')].filter(V);
        return { w: document.documentElement.scrollWidth, small: bs.filter(b => b.getBoundingClientRect().height < 43.5).map(b => b.textContent.trim()).slice(0, 5),
          over: [...document.querySelectorAll('#today-day *, #sec-bar *')].filter(V).filter(e => e.getBoundingClientRect().right > 391).map(e => e.className || e.tagName).slice(0, 5) }; })()`);
      await ev(`scrollTo(0, 0), true`); await shot("8-day-phone-" + pn + (dark ? "-dark" : ""));
      ok(ph.w <= 390 && !ph.over.length, (dark ? "어둡게 " : "") + pn + " 폰 넘침: " + JSON.stringify(ph));
      ok(!ph.small.length, pn + " 44px 안 되는 단추: " + ph.small);
    }
  }
  await P.send("Emulation.setEmulatedMedia", { features: [] });
  await size(1280, 900);
});

await test(9, "끊어진 진입 없음 — 오늘 탭 링크가 모두 열림", async () => {
  await home("#today/run", false);
  const all = new Set();
  for (const pn of ["run", "routine", "day", "pick"]) {   /* 오늘 실행 탭마다 링크를 모은다(고른 칸 하나만 그림) */
    await pane(pn);
    await ev(`[...document.querySelectorAll('#today-day [data-act="daymore"][aria-expanded="false"]')].slice(0, 4).forEach(b => b.click()), true`); await sleep(300);
    (await ev(`[...document.querySelectorAll('#app a[href]')].map(a => a.getAttribute('href'))`)).forEach(h => all.add(h));
  }
  const hrefs = [...all];
  ok(hrefs.length >= 3, "링크가 너무 적음: " + hrefs);
  const bad = [];
  for (const h of hrefs) {
    if (/^https?:|^t3code:|^mailto:|^javascript:/.test(h)) continue;
    if (h.startsWith("#")) { if (!/^#(today|confirm|notes|work|body|wiki)(\/|$)/.test(h)) bad.push(h); continue; }
    const u = new URL(h, BASE + "/home/index.html"); const path = u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname;
    const st = await ev(`fetch(${JSON.stringify(path)}, { cache: "no-store" }).then(r => r.status).catch(() => 0)`);
    if (st !== 200 && !path.startsWith("/content-plan/")) bad.push(h + " → " + st);
  }
  ok(!bad.length, "끊어진 링크: " + bad.join(", "));
});

await test(10, "미소속 일로 이동하면 접힌 묶음이 열리고 완료한 마지막 일은 오늘 다시 권하지 않음", async () => {
  await home("#today/run");
  await click('.dq-rec:first-child [data-act="daypick"]');
  await waitFor("document.querySelector('.dq-now [data-act=daydone]')");
  await click('.dq-now [data-act="daydone"]');
  await waitFor("document.querySelector('.dq-r.st-done')");
  await pane("pick");
  ok(await ev("!document.querySelector('.stepnow')"), "완료한 일의 예전 추천이 다시 나타남");
  const key = "어디에도 없는 일";   /* 자동 D 라 추천이 아니라 「추천에서 뺀 일」 목록에서 상세로 */
  await click('.dq-back .fhead');
  await click(`.dq-sk [data-act="daydetail"][data-k="${key}"]`);
  await waitFor("location.hash === '#work/tasks' && document.querySelector('.tk-c.open[data-k=\"어디에도 없는 일\"]')");
  await sleep(400);
  ok(await ev(`(() => { const h = document.querySelector('.tk-c.open[data-k="어디에도 없는 일"] .tk-h'), r = h.getBoundingClientRect(); return getComputedStyle(h).visibility === "visible" && r.top > 0 && r.bottom < innerHeight; })()`), "미소속 태스크가 접혔거나 화면 밖에 있음");
});

await test(11, "다시 정리 — 미시작 말 입력만 원문으로 · 반영 전 보존 · 취소 · 간단히 정리 · 진행·끝·추천 줄 그대로 · 되돌리기 · 폰 가림 없음", async () => {
  await home("#today/run");
  const T0 = TODAY + "T01:00:00Z", base = { time: "", slot: "", dur: 0, how: "", app: "", t3: false, at: T0 };
  const bad = ["오전 회의", "점심 약속도", "다녀와서 사진 정리", "정리 앱으로 편집 진행", "그렇게 진행", "연습 한 개 정도", "보고서 하나 진행"].map((t, i) =>
    Object.assign({}, base, { id: "b" + i, text: t, raw: "그리고 " + t, task: i === 3 ? "하위 일 하나" : "", src: "말", state: "todo" }));
  const keep = [Object.assign({}, base, { id: "k1", text: "하는 중인 일", raw: "하는 중인 일", task: "", src: "말", state: "doing", startedAt: T0 }),
    Object.assign({}, base, { id: "k2", text: "끝낸 일", raw: "끝낸 일", task: "", src: "말", state: "done", doneAt: T0 }),
    Object.assign({}, base, { id: "k3", text: "강의 실습 마치기 Part 3", task: "강의 실습 마치기 Part 3", src: "추천", state: "todo" })];
  const doc = { date: TODAY, items: keep.slice(0, 1).concat(bad, keep.slice(1)), cur: "k1", updatedAt: new Date(Date.now() + 1000).toISOString() };
  await ev(`(window.__fakeRemoteSet("day/${TODAY}", ${JSON.stringify(doc)}), true)`);
  await home("#today/run", false);
  /* 2026-12-23 — 그냥 들어오면 ▶ 진행 칸: 미확인 말은 진행에 안 넣고 맨 위 한 줄로 알림 → 「✍ 기록에서 확인」이면 검토가 이미 펼쳐져 있음 */
  await waitFor(`/말로 넣은 줄 7개가 확인을 기다려요/.test(document.querySelector('#today-run .dq-held')?.textContent || "")`, 6000, "진행 칸에 말 입력 정리 대기 안내");
  ok((await rows()).every(x => !bad.some(b => b.id === x.id)), "미확인 말이 실행 목록에 노출");
  ok(await ev(`document.querySelector('.dq-now .stept')?.innerText === '하는 중인 일'`), "진행 중인 일이 사라짐");
  await click('#today-run .dq-held a[data-p="day"]');
  await waitFor(PREADY, 6000, "버튼을 누르기 전 기존 받아쓰기 검토(✍ 기록 탭)");
  ok(!await ev(`window.__aiCalls.some(x => !x.local)`), "진입만으로 AI 호출");
  /* 취소 — 아무것도 안 바뀜 */
  ok(await ev(`document.querySelectorAll('#day-plan .dqp-old li').length`) === 7, "바꿀 줄 표시");
  ok((await dayDoc()).items.length === 10, "검토만 했는데 문서가 바뀜");
  await click('#day-plan [data-act="dayp-cancel"]'); await sleep(200);
  ok(await ev(`!!document.querySelector('[data-act="dayp-open"]')`) && (await dayDoc()).items.length === 10, "검토 닫기 후 원본과 요약 보존");
  /* AI 가 멈춤 → 「간단히 정리」 · 늦은 답은 버림 */
  await ev(`window.__aiMode = "hang", true`);
  ok((await rows()).every(x=>!bad.some(b=>b.id===x.id)), "접기만 했는데 원문이 실행 목록에 다시 노출");
  await click('#today-day [data-act="dayp-open"]');
  await click('#today-day [data-act="dayp-retry"]');
  await waitFor(`document.querySelector('#day-plan[data-st="wait"] [data-act="dayp-local"]')`, 3000, "AI 기다리는 중 간단히 정리 단추");
  await click('#day-plan [data-act="dayp-local"]'); await waitFor(PREADY, 6000, "간단히 정리 결과");
  await ev(`window.__aiMode = "fail", true`);
  const last = await ev(`window.__aiCalls.slice(-2)`);
  ok(last[0].local === false && last[1].local === true && /오전 회의/.test(last[1].text) && !/하는 중인 일|끝낸 일/.test(last[1].text), "원문으로 다시 정리: " + JSON.stringify(last));
  ok((await dayDoc()).items.length === 10, "반영 전에 바뀜");
  const firstRow = (await planRows())[0], pick = rowSel(firstRow.i) + (firstRow.need ? ' [data-k="__new"]' : ' [data-act="dayp-ok"]');
  ok(await click(pick), "첫 제안 선택");
  ok(await ev(`document.querySelector('#day-plan [data-act="dayp-apply"]').disabled`) && (await dayDoc()).items.length === 10, "일부 확인으로 원래 목록이 사라질 수 있음");
  await click(rowSel(firstRow.i) + ' [data-act="dayp-ok"]');
  await confirmAll(); await apply();
  await waitFor(`!document.querySelector('${PLAN}')`, 4000, "반영 뒤 검토 닫힘");
  const d = await dayDoc(), ids = d.items.map(x => x.id);
  ok(!bad.some(b => ids.includes(b.id)), "바꿀 줄이 남음: " + ids);
  ok(keep.every(k => { const x = d.items.find(y => y.id === k.id); return x && x.state === k.state && (x.task || "") === (k.task || ""); }), "진행 · 끝 · 추천 줄이 바뀜: " + JSON.stringify(d.items));
  ok(d.items.filter(x => x.src === "확인").every(x => !x.task), "고르지 않았는데 태스크와 이어짐: " + JSON.stringify(d.items.filter(x => x.task)));
  ok(d.cur === "k1" && d.items.find(x => x.id === "k1").state === "doing", "하는 중인 일이 흔들림");
  ok(/되돌리기/.test(await ev(`document.querySelector('.dq-msg').textContent`)), "되돌리기 없음");
  await click('.dq-msg [data-act="dayundo"]'); await sleep(400);
  const u = await dayDoc();
  ok(bad.every(b => u.items.some(x => x.id === b.id && x.task === b.task)) && u.items.length === 10, "되돌리기: " + JSON.stringify(u.items.map(x => x.id)));
  /* 폰 — 검토 칸이 위 고정 단추에 안 가림 */
  await size(390, 844, true); await go("/__blank"); await home("#today/day", false);
  await waitFor(PREADY, 6000, "폰 첫 화면 검토");
  await sleep(200);
  const ph = await ev(`(() => { const p = document.getElementById('day-plan').getBoundingClientRect(), f = document.getElementById('anav-fix'), fr = f ? f.getBoundingClientRect() : { bottom: 0 };
    return { top: p.top, fb: fr.bottom, w: document.documentElement.scrollWidth, small: [...document.querySelectorAll('#day-plan button.btn')].filter(b => b.getBoundingClientRect().height > 0 && b.getBoundingClientRect().height < 43.5).map(b => b.textContent.trim()).slice(0, 4) }; })()`);
  await shot("11-plan-phone");
  ok(ph.top >= ph.fb - 1 && ph.w <= 390, "폰 검토 칸이 가리거나 넘침: " + JSON.stringify(ph));
  ok(!ph.small.length, "44px 안 되는 단추: " + ph.small);
  ok(await ev(`document.querySelector('[data-act=dayp-apply]').getBoundingClientRect().bottom <= document.querySelector('.tabs').getBoundingClientRect().top`), "반영 단추와 아래 탭 겹침");
  await click('#day-plan [data-act="dayp-cancel"]'); await size(1280, 900);
});

await test(12, "저장된 말만 있는 폰 첫 화면에서 실행 전 제안 확인·수정·삭제·복원·추가·태스크 연결", async () => {
  await size(390, 844, true);
  await home("#today/run");
  const source = ["오늘 사에이치 회의 할 거야","점심도 먹을 거고","갔다 와서 찍어 둔 영상 편집할 거야","편집 씨 앱 이용해서 편집 진행 할 거고","그렇게 진행할 거야","강의 실습 마치기 Part 3","광고 실습 하나"];
  const items = source.map((raw, i) => ({ id:"old"+i, text:raw, raw, src:"말", state:"todo" }));
  const doc = { date:TODAY, items, cur:"old0", updatedAt:new Date().toISOString() };
  await ev(`(window.__fakeRemoteSet("day/${TODAY}", ${JSON.stringify(doc)}), true)`);
  await home("#today/day", false);
  await waitFor(PREADY, 6000, "재진입 직후 제안");
  const key = "강의 실습 마치기 Part 3";
  const before = await ev(`JSON.stringify(window.__fakeDocs()["pw.data/main"])`);
  const titles = (await planRows()).map(x=>x.t);
  ok(await ev(`(() => { const t = document.querySelector("#day-plan").getBoundingClientRect().top; return t > 0 && t < innerHeight - 200 && scrollY < 40; })()`), "새로 연 화면(✍ 기록 탭)의 첫 화면에 검토 칸이 안 보임 — 스크롤 없이");
  ok(titles.length === 5 && !titles.some(t=>/그렇게|갔다 와서/.test(t)), "방법·맞장구를 별도로 세었음 " + JSON.stringify(titles));
  ok(!(await rows()).length && !await ev(`!!document.querySelector(".dq-now")`), "미확인 원문이 현재 일이나 순서에 노출됨");
  await pane("day");
  ok(await ev(`document.querySelector("#day-plan").innerText.includes("${key}")`), "버튼을 누르기 전에 기존 태스크 후보가 보이지 않음");
  const select = (i,act) => click(rowSel(i) + ' [data-act="dayp-'+act+'"]');
  const field = async (i,f,v) => {
    const q = rowSel(i) + ' [data-dp="'+f+'"]';
    ok(await ev(`(() => { const t=document.querySelector('${q}'); if (!t) return false; t.value=${JSON.stringify(v)}; t.dispatchEvent(new Event("input",{bubbles:true})); return true; })()`), f+" 수정 칸 없음");
  };
  await select(1,"skip");
  ok(await ev(`document.querySelector('${rowSel(1)}').classList.contains("skip")`), "삭제 상태 없음");
  await select(1,"skip");
  ok(!await ev(`document.querySelector('${rowSel(1)}').classList.contains("skip")`), "되살리지 못함");
  await select(1,"skip");
  const ai = titles.findIndex(x=>x.includes("강의"));
  await select(ai,"row");
  await pickTask(ai,key);
  await field(ai,"text","강의 예제 1개 따라 해 보고 결과 남기기");
  await field(ai,"part","두 번째 예제로 내 문서 요약하기");
  await field(ai,"how","노트북에서 GPT 사용");
  await click('[data-act="dayp-addrow"]');
  await field(5,"text","친구한테 전화하고 주말 약속 정하기");
  ok(!await ev(`window.__FAKELOG.some(x=>x[0]==='upsert' && x[1].startsWith('day/'))`), "제안 수정 중 저장됨");
  ok(JSON.stringify((await dayDoc()).items) === JSON.stringify(items), "검토 중 원본 변경");
  for (const r of await planRows()) {
    if (r.i === "1" || await ev(`document.querySelector('${rowSel(r.i)}').classList.contains("ok")`)) continue;
    if (r.need && +r.i !== ai) await pickTask(r.i,"__new");
    else await select(r.i,"ok");
  }
  await apply();
  const d = await dayDoc(), linked = d.items.find(x=>x.task === key);
  ok(d.items.length === 5 && d.items.some(x=>/주말 약속/.test(x.text)) && !d.items.some(x=>/점심/.test(x.text)), "삭제·추가한 내용과 다름 " + JSON.stringify(d.items.map(x=>x.text)));
  ok(linked && linked.text === "강의 예제 1개 따라 해 보고 결과 남기기" && linked.how === "노트북에서 GPT 사용" && linked.part === "두 번째 예제로 내 문서 요약하기", "수정한 대로 반영되지 않음 "+JSON.stringify(linked));
  const target = '#today-day li[data-id="'+linked.id+'"]';
  await click(target+' [data-act=daymore]');
  await click(target+' [data-act=dayed]');
  await ev(`(() => { document.getElementById("day-ed-${linked.id}").value = "실습 확인하고 다음 과제 준비"; document.getElementById("day-ep-${linked.id}").value = "내 예제로 다시 풀기"; return true; })()`);
  await click(target+' [data-act=dayedsave]'); await sleep(350);
  const edited = (await dayDoc()).items.find(x=>x.id===linked.id);
  ok(edited.text === "실습 확인하고 다음 과제 준비" && edited.task===key && edited.part==="내 예제로 다시 풀기" && edited.how===linked.how, "저장된 제목을 다시 잘랐거나 단계 수정 누락");
  if (!await ev(`!!document.querySelector('${target} [data-act=daydel]')`)) await click(target+' [data-act=daymore]');
  await click(target+' [data-act=daydel]'); await sleep(350);
  ok(!(await dayDoc()).items.some(x=>x.task===key), "오늘에서 삭제되지 않음");
  ok(before === await ev(`JSON.stringify(window.__fakeDocs()["pw.data/main"])`), "원본 태스크가 바뀜");
  await click('.dq-msg [data-act=dayundo]'); await sleep(350);
  ok((await dayDoc()).items.some(x=>x.id===linked.id && x.part===edited.part), "삭제한 단계 복원 실패");
  await size(1280,900);
});

await test(13, "상단 🎤 오늘 할 일 말하기 · 말 끝 즉시 정리 · 프로젝트/미션 새 태스크 분류 · 한 번에 컨펌", async () => {
  await home("#today/run");
  /* 1. 상단 첫 화면에 주요 🎤 오늘 할 일 말하기 단추 */
  const topBtn = await ev(`(() => { const b = document.querySelector('[data-act="dayquickmic"]'); if (!b) return null; const r = b.getBoundingClientRect(); return { t: b.textContent.trim(), top: r.top, h: r.height }; })()`);
  ok(topBtn && /오늘 할 일 말하기/.test(topBtn.t) && topBtn.top < 260 && topBtn.h >= 44, "상단 주요 음성 단추 없음/위치/크기: " + JSON.stringify(topBtn));

  /* 2. continuous 음성 녹음 흉내 — 듣는 중 배너 + 「✓ 말 끝 · 정리하기」 누르면 즉시 정리(취소는 정리 안 함) */
  await ev(`(() => {
    window.__recInst = null;
    window.SpeechRecognition = window.webkitSpeechRecognition = function () {
      var r = this; window.__recInst = r;
      r.start = function () {
        setTimeout(function () {
          if (r.__stopped) return;
          r.onresult && r.onresult({ results: [[{ transcript: window.__sayNext || "저녁 장보기" }]] });
        }, 40);
      };
      r.stop = function () { r.__stopped = true; r.onend && r.onend(); };
    };
    window.__sayNext = "취소할 메모";
  })()`);
  await click('[data-act="dayquickmic"]'); await sleep(120);
  ok(await ev(`!!document.querySelector('.dq-live') && !!document.querySelector('[data-act="daymic-cancel"]')`), "듣는 중 안내 · 취소 단추 없음");
  await click('[data-act="daymic-cancel"]'); await sleep(150);
  ok(!(await ev(`!!document.querySelector('#day-plan')`)), "취소했는데 계획 검토가 열림");
  await ev(`(() => { const el = document.getElementById("day-input"); el.value = ""; el.dispatchEvent(new Event("input", { bubbles: true })); window.__sayNext = "가 프로젝트 큰 방향 브로슈어 초안 만들기, 저녁 장보기"; })()`);
  await click('[data-act="daymic"]'); await sleep(120);
  ok(/큰 방향/.test(await ev(`document.getElementById("day-input").value`)), "받아쓰기 글이 칸에 없음");
  /* 듣는 중에 「✓ 말 끝 · 정리하기」(daymic) 클릭 → 즉시 계획 검토로 이동! */
  await click('[data-act="daymic"]');
  await waitFor(PREADY, 6000, "「✓ 말 끝 · 정리하기」 클릭 뒤 계획 검토가 안 열림");
  const pr = await planRows();
  ok(pr.length === 2, "2줄 정리: " + JSON.stringify(pr.map(x => x.t)));
  /* 프로젝트 매칭(가 프로젝트 큰 방향) + 일상 새 일(저녁 장보기) 확인 */
  const projRow = pr.find(x => /큰 방향/.test(x.t));
  ok(projRow, "큰 방향 줄 없음");
  const projPicked = await ev(`(() => { const s = document.querySelector('#day-plan li.dqp-r[data-row="${projRow.i}"] [data-dp="proj"]'); return s ? s.value : ""; })()`);
  ok(projPicked === "가 프로젝트 큰 방향", "프로젝트 자동 분류 안 됨: " + projPicked);
  /* 3. 한 번에 전부 컨펌 단추로 오늘 할 일에 저장 */
  ok(await ev(`!!document.querySelector('#day-plan [data-act="dayp-allgo"]')`), "한 번에 컨펌 단추(dayp-allgo) 없음");
  await click('#day-plan [data-act="dayp-allgo"]');
  await waitFor(`!document.querySelector('${PLAN}')`, 4000, "전부 컨펌 뒤 검토 닫힘");
  const d = await dayDoc();
  const savedP = d.items.find(x => /큰 방향/.test(x.text));
  const savedD = d.items.find(x => /장보기/.test(x.text));
  ok(savedP && savedP.proj === projPicked && savedP.kind === "project", "프로젝트 새 태스크 저장 안 됨: " + JSON.stringify(savedP));
  ok(savedD && !savedD.proj && savedD.kind === "daily", "일상 새 일 저장 안 됨: " + JSON.stringify(savedD));
  await pane("run");   /* 컨펌한 줄은 ▶ 진행 탭에 */
  const metaTxt = await ev(`document.querySelector('#today-day li[data-id="${savedP.id}"] .dq-meta').textContent`);
  ok(metaTxt.includes(projPicked), "오늘 목록에 프로젝트 배지 없음: " + metaTxt);
  /* 4. 폰 390px 상단 음성 버튼 · 검토 드롭다운 넘침 0 · 44px */
  await size(390, 844, true); await home("#today/run", false);
  await plan("가 프로젝트 큰 방향 안내문 초안 만들기");
  const ph = await ev(`(() => {
    const top = document.querySelector('[data-act="dayquickmic"]').getBoundingClientRect();
    const sel = document.querySelector('#day-plan [data-dp="proj"]');
    const allgo = document.querySelector('#day-plan [data-act="dayp-allgo"]');
    return { w: document.documentElement.scrollWidth, topH: top.height, selH: sel ? sel.getBoundingClientRect().height : 0, allgoH: allgo ? allgo.getBoundingClientRect().height : 0 };
  })()`);
  ok(ph.w <= 390 && ph.topH >= 43.5 && ph.selH >= 43.5 && ph.allgoH >= 43.5, "폰 390 레이아웃/44px 미달: " + JSON.stringify(ph));
  await click('#day-plan [data-act="dayp-cancel"]');
  await size(1280, 900);
});

P.close(); chrome.close(); server.close();
const bad = results.filter(r => !r[2].startsWith("통과"));
console.log(`\n${results.length - bad.length}/${results.length} 통과`);
process.exit(bad.length ? 1 : 0);
