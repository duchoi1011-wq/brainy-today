#!/usr/bin/env node
/* 러닝 노트 ① 교과서(src/pl-book.js) 회귀 확인 — 실제로 조립한 palace/index.html 을 머리 없는 Chrome 으로 연다.
   서버(Supabase)와 맥 AI 만 가짜(tests/px/fake-supabase.js)로 바꾸고 앱 · 받침 shim.js · explain-rich.js 는 그대로 돈다. 바깥 연결 · 돈 드는 호출 없음.
   돌리기: python3 build.py && node tests/pl/run.mjs        (한 가지만: node tests/pl/run.mjs 3)
   검수 1 한 주제 한 번에(교과서 모양) · 2 ★ · ✓ 표시 · 취소 · 새로고침 복원 · 3 바로 이동 · 건너뛰기 · 4 즐겨찾기 모음 · 5 저장 실패 → 이 기기 보관 → 다시
        6 빈 해설 한 번에 받기 → 골라 한 번에 넣기(¶ · 600자) · 7 전체 새로 받기(빈 칸은 기존 값) · 8 앱에서 고친 줄을 표시가 따라감 · 9 볼트에서 고친 줄
        10 오늘 카드 ★ · 채점 단추 · 11 기억 방법 교과서 · 12 폰 390 · 13 줄바꿈 ¶ 바꾸기
        15 기본 단계는 ① · 16 ★ 만 보는 중 초안(보이는 것만 일괄) · 17 직접 쓰기 입력 즉시 갱신 · 18 보내기 실패 → 초안 되살림 · 19 줄 지움 뒤 초안 제자리 */
import http from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";
import { SEED, PAGE_A, FLOW_A } from "./fixtures.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const ONLY = process.argv[2] || "";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const server = http.createServer((q, s) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  const f = join(ROOT, p);
  if (!f.startsWith(ROOT) || !existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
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
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = ${JSON.stringify(SEED)}; window.confirm = function () { return true; };
  window.__AI_REPLY = function (req) { var f = localStorage.getItem("__ai_fn"); return f ? (new Function("req", f))(req) : JSON.stringify({ notes: [] }); };` });
const desk = () => P.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
await desk();

const ev = x => P.evaluate(x);
async function waitFor(expr, ms = 8000, what = expr) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`)) return; } catch (e) {} await sleep(100); }
  throw new Error("기다려도 안 됨: " + what);
}
let NAV = 0;
const H = id => "#learn/" + encodeURIComponent(id);
async function go(hash, { fresh = false } = {}) {
  if (fresh) { await P.send("Page.navigate", { url: BASE + "/palace/index.html#today" }); await sleep(300); await ev("localStorage.clear(), sessionStorage.clear(), true"); }
  await P.send("Page.navigate", { url: BASE + "/palace/index.html?r=" + (++NAV) + hash }); await sleep(250);   // 주소 끝(#)만 바뀌면 새로 안 읽으므로 매번 새 문서로
}
const reload = async () => { await P.send("Page.reload", { ignoreCache: false }); await sleep(250); };
const book = async (fresh = false) => { await go(H(PAGE_A) + "/1", { fresh }); await waitFor(`document.querySelectorAll('.lb-part').length >= 4`, 10000, "교과서 화면"); };
const click = sel => ev(`(() => { const b = document.querySelector(${JSON.stringify(sel)}); if (!b) return false; b.click(); return true; })()`);
const docs = pre => ev(`Object.entries(window.__fakeDocs()).filter(([p]) => p.startsWith(${JSON.stringify(pre)})).map(([p, v]) => ({ p, ...v.data }))`);
const markOf = async text => { const d = (await docs("pl.mark/"))[0]; if (!d) return null; return Object.values(d.marks || {}).filter(m => m.t === text && !m.gone).sort((a, b) => String(b.at).localeCompare(String(a.at)))[0] || null; };
const pressed = sel => ev(`document.querySelector(${JSON.stringify(sel)})?.getAttribute("aria-pressed")`);
const results = [];
async function test(no, name, fn) {
  if (ONLY && !ONLY.split(",").includes(String(no))) return;
  const t0 = Date.now(); logs.length = 0;
  try { await fn(); results.push([no, name, "통과", Date.now() - t0]); console.log(`✓ ${no}. ${name}`); }
  catch (e) { results.push([no, name, "실패: " + e.message, Date.now() - t0]); console.log(`✗ ${no}. ${name}\n   ${e.message}${logs.length ? "\n   콘솔: " + logs.slice(0, 5).join(" / ") : ""}`); }
}
const ok = (c, m) => { if (!c) throw new Error(m); };
const ALL = [];   // 모든 시험 동안의 콘솔 오류 · 예외 (마지막 시험이 본다)
P.on("Runtime.exceptionThrown", e => ALL.push("예외: " + (e.exceptionDetails.exception && e.exceptionDetails.exception.description || e.exceptionDetails.text)));
P.on("Runtime.consoleAPICalled", e => { if (e.type === "error") ALL.push(e.args.map(a => a.value || a.description || "").join(" ")); });
/* PL_SHOT=폴더 — 눈으로 볼 캡처를 남긴다(검수용, 기본은 안 남김) */
const SHOT = process.env.PL_SHOT || "";
async function shot(name, full = true) {
  if (!SHOT) return;
  const { writeFileSync } = await import("node:fs");
  const m = await P.send("Page.getLayoutMetrics"); const h = Math.min(6000, Math.ceil(m.cssContentSize.height));
  const r = await P.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: full, clip: full ? { x: 0, y: 0, width: m.cssLayoutViewport.clientWidth, height: h, scale: 1 } : undefined });
  writeFileSync(join(SHOT, name + ".png"), Buffer.from(r.data, "base64"));
}

await test(1, "한 주제 한 번에 — 부분마다 소제목 · 해설이 펼치지 않아도 보이고 표 · 형광펜 · 흐름 · 원문이 교과서 모양", async () => {
  await book(true);
  const r = await ev(`({ parts: document.querySelectorAll('.lb-part').length, toc: document.querySelectorAll('.lb-toc button').length,
    old: document.querySelectorAll('[data-le="open"]').length, table: !!document.querySelector('#lb-part-1 .er-t'), mark: !!document.querySelector('#lb-part-1 .er-mk'),
    lab: [...document.querySelectorAll('#lb-part-1 .lab')].map(x => x.textContent), flow: !!document.querySelector('#lb-part-1 .er-flow .er-box.end'),
    goal: !!document.querySelector('.er-co'), full: !!document.querySelector('#lb-part-0 h4.er-h') && !!document.querySelector('#lb-part-0 .er-mk'),
    raw: document.querySelector('#lb-part-1').textContent.includes('¶'), step: document.querySelector('.ln-steps a.on')?.textContent || "" })`);
  ok(r.parts === 5 && r.toc === 5, "부분 · 차례 수: " + JSON.stringify(r));
  ok(!r.old, "옛 줄마다 펼치기 단추가 남음");
  ok(r.table && r.mark && r.flow, "표 · 형광펜 · 흐름 도식: " + JSON.stringify(r));
  ok(r.lab.join("|") === "왜 그런지|예시|원래 맥락", "칸 머리말: " + r.lab.join("|"));
  ok(r.goal && r.full, "학습 목표 · 설명 그대로");
  ok(!r.raw, "¶ 가 화면에 그대로 보임");
  await shot("1-교과서-데스크톱");
  ok(r.step.includes("① 교과서"), "단계 이름: " + r.step);
});

await test(2, "★ 즐겨찾기 · ✓ 이미 앎 — 표시 · 취소 · 서버 저장 · 새로고침 복원", async () => {
  await book(true);
  await click('#lb-part-2 [data-bk="fav"]');
  await waitFor(`document.querySelector('#lb-part-2 [data-bk="fav"]').getAttribute("aria-pressed") === "true"`, 3000, "★ 눌림");
  await sleep(300);
  ok((await markOf(FLOW_A[1]))?.fav === true, "서버에 ★ 없음: " + JSON.stringify(await docs("pl.mark/")));
  await click('#lb-part-3 [data-bk="known"]');
  await waitFor(`document.querySelector('#lb-part-3 .lb-fold')`, 3000, "아는 부분 접힘");
  ok(await ev(`document.querySelectorAll('.lb-toc button')[2].textContent.includes('✓ 앎')`), "차례에 ✓ 없음");
  await click('#lb-part-2 [data-bk="fav"]');   // 취소
  await waitFor(`document.querySelector('#lb-part-2 [data-bk="fav"]').getAttribute("aria-pressed") === "false"`, 3000, "★ 취소");
  await sleep(300);
  ok((await markOf(FLOW_A[1]))?.fav === false, "취소가 서버에 안 감");
  ok(!(await ev(`localStorage.getItem("pl.mark.pend") && Object.keys(JSON.parse(localStorage.getItem("pl.mark.pend"))).length`)), "올린 뒤에도 이 기기 대기가 남음");
  await reload(); await waitFor(`document.querySelectorAll('.lb-part').length >= 4`, 10000);
  ok(await ev(`!!document.querySelector('#lb-part-3 .lb-fold')`) && (await pressed('#lb-part-2 [data-bk="fav"]')) === "false", "새로고침 뒤 표시가 다름");
  await click('[data-bk="skip"]');   // 건너뛰기 끄면 펼쳐 보임
  await waitFor(`!document.querySelector('#lb-part-3 .lb-fold') && document.querySelector('#lb-part-3 .lb-body')`, 3000, "건너뛰기 끄기");
  await click('[data-bk="skip"]');
  await waitFor(`document.querySelector('#lb-part-3 .lb-fold')`, 3000, "건너뛰기 켜기");
  await click('#lb-part-3 [data-bk="peek"]');
  await waitFor(`document.querySelector('#lb-part-3 .lb-body')`, 3000, "펼쳐 보기");
});

await test(3, "바로 이동 — 차례를 누르면 그 부분으로 · 「다음 부분」은 아는 부분을 건너뜀", async () => {
  await book();
  if ((await pressed('#lb-part-3 [data-bk="known"]')) !== "true") { await click('#lb-part-3 [data-bk="known"]'); await sleep(300); }
  await ev(`window.scrollTo(0, 0), true`);
  // 공통 이동의 위치 복원은 사용자가 마우스나 키보드를 누를 때 멈춘다. click()만 부르면 복원이 계속된다.
  await ev(`document.querySelector('.lb-toc button[data-i="4"]').dispatchEvent(new MouseEvent("mousedown", { bubbles: true }))`);
  await click('.lb-toc button[data-i="4"]');
  await waitFor(`document.getElementById('lb-part-4').getBoundingClientRect().top < 320`, 3000, "차례에서 4번으로 이동");
  const r = await ev(`(() => { const el = document.getElementById("lb-part-4"), t = el.getBoundingClientRect().top; return { t, focus: document.activeElement === el }; })()`);
  ok(r.t >= 0 && r.t < 320 && r.focus, "4번으로 안 감: " + JSON.stringify(r));
  const nx = await ev(`document.querySelector('#lb-part-2 .lb-foot [data-bk="go"]')?.dataset.i`);
  ok(nx === "4", "2번 다음이 아는 3번을 건너뛰지 않음: " + nx);
});

await test(4, "★ 즐겨찾기 모음 — 체화 탭에서 눌러 그 교과서 부분으로", async () => {
  await book();
  await click('#lb-part-4 [data-bk="fav"]'); await sleep(400);
  await go("#learn"); await waitFor(`[...document.querySelectorAll('h2')].some(h => h.textContent.includes('★ 즐겨찾기'))`, 5000, "즐겨찾기 모음");
  const href = await ev(`[...document.querySelectorAll('a.row')].find(a => a.textContent.includes(${JSON.stringify(FLOW_A[3])}))?.getAttribute("href")`);
  ok(href && href.endsWith("/1/4"), "모음 주소: " + href);
  ok(await ev(`[...document.querySelectorAll('a.row')].some(a => a.textContent.includes(${JSON.stringify(PAGE_A)}) && a.textContent.includes('★ 1'))`), "목록에 ★ 수 없음");
  await click(`a.row[href="${href}"]`);
  await waitFor(`document.getElementById("lb-part-4") && document.activeElement === document.getElementById("lb-part-4")`, 5000, "그 부분으로 이동");
  const t = await ev(`document.getElementById("lb-part-4").getBoundingClientRect().top`);
  ok(t >= 0 && t < 320, "화면에 안 보임 " + t);
});

await test(5, "표시 저장 실패 → 이 기기에 남김 · 경고 · 새로고침해도 보임 → 연결되면 저절로 올림", async () => {
  await book();
  const other = [await markOf(FLOW_A[2]), await markOf(FLOW_A[3])].map(m => JSON.stringify(m && { fav: m.fav, known: m.known }));
  await ev(`localStorage.setItem("__fail", JSON.stringify({ upsert: "pl.mark/" })), true`);
  await click('#lb-part-1 [data-bk="fav"]');
  await waitFor(`document.querySelector('.lb-head .note')?.textContent.includes('못 올렸어요')`, 4000, "경고 줄");
  ok(await ev(`Object.keys(JSON.parse(localStorage.getItem("pl.mark.pend") || "{}")).length === 1`), "이 기기 대기 없음");
  ok((await markOf(FLOW_A[0]))?.fav !== true, "실패했는데 서버에 있음");
  await reload(); await waitFor(`document.querySelectorAll('.lb-part').length >= 4`, 10000);
  ok((await pressed('#lb-part-1 [data-bk="fav"]')) === "true", "새로고침 뒤 표시가 사라짐");
  await ev(`localStorage.removeItem("__fail"), window.dispatchEvent(new Event("online")), true`);
  await waitFor(`!Object.keys(JSON.parse(localStorage.getItem("pl.mark.pend") || "{}")).length`, 5000, "다시 올림");
  ok((await markOf(FLOW_A[0]))?.fav === true, "다시 올렸는데 서버에 없음");
  const after = [await markOf(FLOW_A[2]), await markOf(FLOW_A[3])].map(m => JSON.stringify(m && { fav: m.fav, known: m.known }));
  ok(JSON.stringify(after) === JSON.stringify(other), "다른 줄 표시가 덮임: " + JSON.stringify([other, after]));
  await waitFor(`!document.querySelector('.lb-head .note')`, 3000, "경고 사라짐");
});

const AI_EMPTY = `var m = /\\[해설할 줄\\] ([0-9, ]+)/.exec(req.input), L = m[1].split(",").map(Number);
  return JSON.stringify({ notes: L.map(function (i) { return i === 3 ? { i: i, why: "길어요", ex: "가".repeat(700), ctx: "" }
    : { i: i, why: i + "번은 **핵심**이에요.\\n| 전 | 후 |\\n|---|---|\\n| 1 | 2 |\\n→ 볼 곳: 차이", ex: "예를 들어 " + i, ctx: "[[광고 지표]]" }; }) });`;
await test(6, "빈 해설 한 번에 받기 → 부분마다 미리보기 · 고르기 · 고치기 → 한 번에 넣기 (¶ · 600자)", async () => {
  await book();
  await ev(`localStorage.setItem("__ai_fn", ${JSON.stringify(AI_EMPTY)}), true`);
  await click('[data-bk="askempty"]');
  await waitFor(`document.querySelectorAll('.lb-draft').length === 3`, 20000, "초안 3개 — " + JSON.stringify(await ev(`({ d: document.querySelectorAll(".lb-draft").length, ask: LE.ask, err: document.querySelector(".lb-part .note")?.textContent || "" })`)));
  const r = await ev(`({ table: !!document.querySelector('#lb-part-2 .lb-draft .er-t'), over: document.querySelector('#lb-part-3 .lb-draft input[data-bk="pick"]').disabled,
    note: document.querySelector('#lb-part-3 .lb-draft .note')?.textContent || "", bar: document.querySelector('.lb-bar')?.textContent || "" })`);
  ok(r.table, "초안 미리보기에 표 없음");
  ok(r.over && r.note.includes("600"), "600자 넘는 초안이 막히지 않음: " + JSON.stringify(r));
  ok(/고른 2개/.test(r.bar), "넣기 막대: " + r.bar);
  ok(await ev(`!document.querySelector('#lb-part-3 .lb-fold')`), "초안이 있는 아는 부분이 접혀 초안이 안 보임");
  await shot("6-초안-한번에");
  await ev(`(() => { const c = document.querySelector('#lb-part-4 input[data-bk="pick"]'); c.click(); return true; })()`);
  await waitFor(`/고른 1개/.test(document.querySelector('.lb-bar').textContent)`, 3000, "고르기 빼기");
  await click('#lb-part-2 [data-bk="dedit"]');
  await waitFor(`document.querySelector('#lb-part-2 textarea[data-ld="why"]')`, 3000, "고치기 칸");
  await ev(`(() => { const t = document.querySelector('#lb-part-2 textarea[data-ld="why"]'); t.focus(); t.value = "고친 첫 줄\\n둘째 줄"; t.dispatchEvent(new Event("input", { bubbles: true })); t.blur(); return true; })()`);
  await sleep(150);
  await click('[data-bk="putall"]'); await sleep(400);
  const e = (await docs("pl.edit/")).filter(x => x.kind === "learn-note");
  ok(e.length === 1 && e[0].i === 2, "넣은 고침: " + JSON.stringify(e.map(x => x.i)));
  ok(e[0].why === "고친 첫 줄 ¶ 둘째 줄" && !/\n/.test(e[0].ex + e[0].ctx) && e[0].line === FLOW_A[1], "보낸 값: " + JSON.stringify(e[0]));
  ok(JSON.stringify(e[0].before) === JSON.stringify({ why: "", ex: "", ctx: "" }), "before: " + JSON.stringify(e[0].before));
  ok(await ev(`document.querySelectorAll('.lb-draft').length === 2 && !document.querySelector('#lb-part-2 .lb-draft')`), "넣은 초안이 안 빠지거나 남은 초안이 사라짐");
  ok(await ev(`document.querySelector('#lb-part-2 .lb-er')?.textContent.includes('고친 첫 줄')`), "넣는 중 화면에 먼저 얹히지 않음");
});

await test(7, "전체 새로 받기 — 기존 해설은 넣기 전까지 그대로 · 빈 칸은 기존 값 유지 · before = 볼트 원래 값", async () => {
  await book();
  await ev(`localStorage.setItem("__ai_fn", "return JSON.stringify({ notes: [{ i: 1, why: '새 왜', ex: '', ctx: '' }] })"), true`);
  await click('[data-bk="askall"]');
  await waitFor(`document.querySelector('#lb-part-1 .lb-draft')`, 10000, "1번 초안");
  ok(await ev(`document.querySelector('#lb-part-1 .lb-draft').textContent.includes('광고 지표') && document.querySelector('#lb-part-1 .lb-draft').textContent.includes('새 왜')`), "기존 맥락이 빠짐");
  const before = (await docs("pl.edit/")).length;
  await click('#lb-part-1 [data-bk="one"]'); await sleep(400);
  const e = (await docs("pl.edit/")).filter(x => x.kind === "learn-note" && x.i === 1);
  ok((await docs("pl.edit/")).length === before + 1 && e.length === 1, "한 부분만 넣기");
  ok(e[0].why === "새 왜" && e[0].ctx === "[[광고 지표]] 판정 절" && e[0].ex.startsWith("```흐름 ¶ 노출"), "값: " + JSON.stringify(e[0]));
  ok(e[0].before.why === SEED["pl.data/learn"].pages[0].notes["1"].why, "before 가 볼트 원래 값이 아님");
});

await test(8, "② 외울 부분에서 줄을 고치면 ★ 표시가 고친 줄을 따라감", async () => {
  await book(true);
  await click('#lb-part-2 [data-bk="fav"]'); await sleep(400);
  await go(H(PAGE_A) + "/2"); await waitFor(`document.querySelector('[data-le="ledit"][data-i="2"]')`, 5000, "외울 부분");
  ok(await ev(`document.querySelectorAll('.ln-line')[1].textContent.includes('★')`), "외울 부분에 ★ 없음");
  await click('[data-le="ledit"][data-i="2"]');
  await waitFor(`document.getElementById("leTx")`, 3000);
  const NEW = "전환율 = 결제 ÷ 방문";
  await ev(`(() => { const t = document.getElementById("leTx"); t.value = ${JSON.stringify(NEW)}; return true; })()`);
  await click('[data-le="lsave"][data-i="2"]'); await sleep(500);
  ok((await docs("pl.edit/")).some(x => x.kind === "learn-line" && x.text === NEW), "줄 고침 안 감");
  ok((await markOf(NEW))?.fav === true, "새 줄 열쇠로 ★ 안 옮겨짐: " + JSON.stringify(await docs("pl.mark/")));
  // 맥이 넣은 뒤 — 새 자료 + 고침 끝
  await ev(`(() => { const d = window.__fakeDocs(); const L = JSON.parse(JSON.stringify(d["pl.data/learn"].data)); L.pages[0].flow[1] = ${JSON.stringify(NEW)};
    Object.entries(d).filter(([p, v]) => p.startsWith("pl.edit/") && v.data.kind === "learn-line").forEach(([p, v]) => window.__fakeRemoteSet(p, { ...v.data, status: "끝", doneAt: new Date().toISOString() }));
    window.__fakeRemoteSet("pl.data/learn", L); return true; })()`);
  await go(H(PAGE_A) + "/1"); await waitFor(`document.querySelectorAll('.lb-part').length >= 4`, 5000);
  ok((await pressed('#lb-part-2 [data-bk="fav"]')) === "true", "맥 반영 뒤 ★ 가 사라짐");
});

await test(9, "볼트에서 직접 고친 줄 — 줄 수가 같으면 같은 번호의 표시를 이어 보임 · 누르면 새 열쇠로", async () => {
  await book();
  await click('#lb-part-3 [data-bk="known"]'); await sleep(400);
  await ev(`(() => { const L = JSON.parse(JSON.stringify(window.__fakeDocs()["pl.data/learn"].data)); L.pages[0].flow[2] = "예산은 손익분기 안에서만 쓴다"; window.__fakeRemoteSet("pl.data/learn", L); return true; })()`);
  await waitFor(`document.querySelector('#lb-part-3 h4').textContent.includes('안에서만')`, 4000, "새 줄 글");
  ok(await ev(`!!document.querySelector('#lb-part-3 .lb-fold')`), "고친 줄의 ✓ 가 사라짐");
  await click('#lb-part-3 [data-bk="fav"]'); await sleep(400);
  const m = await markOf("예산은 손익분기 안에서만 쓴다");
  ok(m && m.fav === true && m.known === true, "새 열쇠로 옮겨 쓰지 않음: " + JSON.stringify(m));
});

await test(10, "오늘 카드 — 즐겨찾기 줄에 ★ · 채점 단추 그대로", async () => {
  await go(H("외우는 주제") + "/1"); await waitFor(`document.querySelectorAll('.lb-part').length === 2`, 6000, "외우는 주제 교과서");
  await click('#lb-part-1 [data-bk="fav"]'); await sleep(300);
  await go("#today"); await waitFor(`document.querySelector('[data-ln="open"]')`, 6000, "오늘 카드");
  await click('[data-ln="open"]');
  await waitFor(`document.querySelector('.ln-flow')`, 3000);
  ok(await ev(`document.querySelector('.ln-flow li').textContent.startsWith('★')`), "오늘 흐름에 ★ 없음");
  ok(await ev(`document.querySelectorAll('[data-lngrade]').length === 3`), "채점 단추");
});

await test(11, "기억 방법 — 교과서 모양(소제목 · 굵게 · 문장 스테이지 표 + 해석)", async () => {
  await go("#place"); await waitFor(`document.querySelector('details.mt')`, 6000, "기억 방법 칸");
  const r = await ev(`(() => { const d = document.querySelector('details.mt'); d.open = true; return { h: d.querySelectorAll('h4.er-h').length, t: !!d.querySelector('.er-t'), b: !!d.querySelector('.er b'), read: d.textContent.includes('볼 곳') }; })()`);
  ok(r.h >= 3 && r.t && r.b && r.read, JSON.stringify(r));
});

await test(12, "폰 390 — 가로 밀림 없음 · 누를 곳 44px", async () => {
  await P.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await book();
  await ev(`localStorage.setItem("__ai_fn", ${JSON.stringify(AI_EMPTY)}), true`);
  const r = await ev(`({ w: document.scrollingElement.scrollWidth, toc: Math.min(...[...document.querySelectorAll('.lb-toc button')].map(b => b.getBoundingClientRect().height)),
    mk: Math.min(...[...document.querySelectorAll('.lb-mk .chip')].map(b => b.getBoundingClientRect().height)) })`);
  ok(r.w <= 391, "가로 밀림 " + r.w);
  ok(r.toc >= 44 && r.mk >= 44, "누를 곳 높이 " + JSON.stringify(r));
  await shot("12-폰-교과서");
  await go("#learn"); await waitFor(`document.querySelector('.er-flow')`, 5000); await shot("12-폰-체화탭");
  await desk();
});

await test(13, "해설 칸 줄바꿈 ¶ — 보내고 되돌리기 · 맥과 같은 글자 수", async () => {
  await book();
  const r = await ev(`(() => { const s = "첫 줄\\n| a | b |\\n|---|---|\\n\\n\\n\\n끝  줄  "; const e = LB_ENC(s);
    return { e, back: LB_DEC(e), n: lbLen(s), oneline: !/\\n/.test(e) }; })()`);
  ok(r.oneline && r.e === "첫 줄 ¶ | a | b | ¶ |---|---| ¶ ¶ 끝 줄", "바꾼 글: " + JSON.stringify(r.e));
  ok(r.back === "첫 줄\n| a | b |\n|---|---|\n\n끝 줄", "되돌린 글: " + JSON.stringify(r.back));
  ok(r.n === r.e.replace(/\s+/g, " ").length, "글자 수");
});

await test(15, "단계 없이 열면 늘 ① 교과서 — 해설이 다 차고 기반이 없어도 ③으로 안 튐 · 명시한 /3 은 그대로", async () => {
  await book(true);
  await ev(`(() => { const L = JSON.parse(JSON.stringify(window.__fakeDocs()["pl.data/learn"].data)); const pg = L.pages[0];
    pg.flow.forEach((_, k) => { pg.notes[k + 1] = { why: "왜 " + (k + 1), ex: "", ctx: "" }; }); pg.base = null; window.__fakeRemoteSet("pl.data/learn", L); return true; })()`);
  await go(H(PAGE_A)); await waitFor(`document.querySelector('.ln-steps a.on')`, 6000, "단계 줄");
  ok((await ev(`document.querySelector('.ln-steps a.on').textContent`)).includes("① 교과서"), "기본 단계가 ① 아님");
  await reload(); await waitFor(`document.querySelector('.ln-steps a.on')`, 6000);
  ok((await ev(`document.querySelector('.ln-steps a.on').textContent`)).includes("① 교과서"), "다시 열었더니 ① 아님");
  await go(H(PAGE_A) + "/3"); await waitFor(`document.querySelector('.ln-steps a.on')`, 6000);
  ok((await ev(`document.querySelector('.ln-steps a.on').textContent`)).includes("③"), "명시한 /3 이 안 지켜짐");
});

await test(16, "★ 만 보는 중 초안 — 새 초안은 전체 보기로 · 일괄 넣기/버리기는 보이는 것만 · 마지막 ★ 취소 뒤 「다음 부분」 정상", async () => {
  await book(true);
  await click('#lb-part-2 [data-bk="fav"]'); await sleep(300);
  await click('[data-bk="only"][data-v="fav"]');
  await waitFor(`document.querySelectorAll('.lb-part').length === 1`, 3000, "★ 만 보기");
  await ev(`localStorage.setItem("__ai_fn", ${JSON.stringify(AI_EMPTY)}), true`);
  await click('[data-bk="askempty"]');
  await waitFor(`document.querySelectorAll('.lb-draft').length === 3`, 20000, "새 초안 — 전체 보기로");
  ok((await pressed('[data-bk="only"][data-v=""]')) === "true", "초안이 왔는데 전체 보기가 아님");
  await click('[data-bk="only"][data-v="fav"]');
  await waitFor(`document.querySelectorAll('.lb-draft').length === 1`, 3000, "★ 만 — 초안 하나");
  ok(/숨은 초안 2/.test(await ev(`document.querySelector('.lb-bar').textContent`)), "숨은 초안 안내 없음");
  const n0 = (await docs("pl.edit/")).filter(x => x.kind === "learn-note").length;
  await click('[data-bk="putall"]'); await sleep(400);
  const e = (await docs("pl.edit/")).filter(x => x.kind === "learn-note");
  ok(e.length === n0 + 1 && e[e.length - 1].i === 2, "보이는 2번만 넣어야 함: " + JSON.stringify(e.map(x => x.i)));
  await click('#lb-part-2 [data-bk="fav"]');   // 마지막 ★ 취소
  await waitFor(`document.querySelectorAll('.lb-part').length >= 4`, 3000, "전체 보기로 돌아옴");
  ok(await ev(`document.querySelectorAll('.lb-draft').length === 2`), "숨은 초안이 넣기 · 버리기에 섞임");
  ok(await ev(`!!document.querySelector('#lb-part-1 .lb-foot [data-bk="go"]')`), "마지막 ★ 취소 뒤 「다음 부분」 없음");
  await click('[data-bk="dropall"]'); await sleep(200);
  ok(await ev(`!document.querySelector('.lb-draft')`), "보이는 초안 버리기");
});

await test(17, "직접 쓰기 — 입력하자마자 넣기 단추 · 막대 개수가 바뀜 (미리보기 안 눌러도)", async () => {
  await book(true);
  await click('#lb-part-2 [data-bk="edit"]');
  await waitFor(`document.querySelector('#lb-part-2 textarea[data-ld="why"]')`, 3000, "직접 쓰기 칸");
  ok(await ev(`document.querySelector('#lb-part-2 [data-bk="one"]').disabled`), "빈 초안인데 넣기가 켜짐");
  await ev(`(() => { const t = document.querySelector('#lb-part-2 textarea[data-ld="why"]'); t.value = "직접 쓴 해설"; t.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
  ok(await ev(`!document.querySelector('#lb-part-2 [data-bk="one"]').disabled && /고른 1개/.test(document.querySelector('.lb-bar').textContent)`), "입력해도 넣기 · 개수가 그대로");
  ok(await ev(`document.activeElement === document.querySelector('#lb-part-2 textarea[data-ld="why"]')`), "입력 중 글 칸 자리를 잃음");
  await ev(`(() => { const t = document.querySelector('#lb-part-2 textarea[data-ld="why"]'); t.value = "가".repeat(700); t.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
  ok(await ev(`document.querySelector('#lb-part-2 [data-bk="one"]').disabled && !document.querySelector('#lb-part-2 [data-lover]').hidden`), "600자 넘김이 바로 안 막힘");
});

await test(18, "보내지 못한 넣기는 초안을 되살림", async () => {
  await book(true);
  await click('#lb-part-2 [data-bk="edit"]');
  await waitFor(`document.querySelector('#lb-part-2 textarea[data-ld="why"]')`, 3000);
  await ev(`(() => { const t = document.querySelector('#lb-part-2 textarea[data-ld="why"]'); t.value = "살아남을 해설"; t.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
  await ev(`localStorage.setItem("__fail", JSON.stringify({ upsert: "pl.edit/" })), true`);
  await click('#lb-part-2 [data-bk="one"]');
  await waitFor(`document.querySelector('#lb-part-2 .lb-draft')?.textContent.includes('되살렸어요')`, 4000, "초안 되살림");
  await ev(`localStorage.removeItem("__fail"), true`);
});

await test(19, "초안 뒤 ② 에서 앞줄을 지워도 초안은 제 줄로 — 다른 줄 해설로 안 들어감", async () => {
  await book(true);
  await click('#lb-part-3 [data-bk="edit"]');
  await waitFor(`document.querySelector('#lb-part-3 textarea[data-ld="why"]')`, 3000);
  await ev(`(() => { const t = document.querySelector('#lb-part-3 textarea[data-ld="why"]'); t.value = "예산 줄 해설"; t.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
  await ev(`(() => { const d = window.__fakeDocs(); const L = JSON.parse(JSON.stringify(d["pl.data/learn"].data)); L.pages[0].flow.splice(1, 1); window.__fakeRemoteSet("pl.data/learn", L); return true; })()`);   // 볼트에서 2번 줄이 빠짐
  // 입력 중에는 새 자료가 와도 화면을 다시 그리지 않는다. 편집을 마친 다음 바뀐 줄 번호를 확인한다.
  await waitFor(`pendingRender && document.activeElement?.value === "예산 줄 해설"`, 4000, "자료가 바뀌어도 입력 중인 초안 유지");
  await P.send("Emulation.setFocusEmulationEnabled", { enabled: true });   // 창이 앞에 없으면 초점 떠남 신호가 안 온다
  await ev(`document.activeElement.blur(), true`);
  await waitFor(`document.querySelector('#lb-part-2 .lb-draft')`, 4000, "초안이 2번(같은 글)으로 옮김");
  ok(!(await ev(`!!document.querySelector('#lb-part-3 .lb-draft')`)), "초안이 3번(다른 줄)에 남음");
  await click('#lb-part-2 [data-bk="one"]'); await sleep(400);
  const e = (await docs("pl.edit/")).filter(x => x.kind === "learn-note").pop();
  ok(e && e.i === 2 && e.line === FLOW_A[2] && e.why === "예산 줄 해설", "넣은 자리: " + JSON.stringify(e));
});

/* 2026-12-19 남은 낮음 고침 · 나라는 사람의 우선순위 — 꾸민 자료만 */
const putDocs = o => ev(`(() => { const D = JSON.parse(localStorage.getItem("__fakedb")); Object.entries(${JSON.stringify(o)}).forEach(([p, v]) => { D[p] = { data: v, updated_at: new Date().toISOString() }; }); localStorage.setItem("__fakedb", JSON.stringify(D)); return true; })()`);
const learnWith = (pages, extra = {}) => ({ "pl.data/learn": { ...SEED["pl.data/learn"], pages: SEED["pl.data/learn"].pages.concat(pages) }, ...extra });
const waitPg = (o = {}) => ({ id: o.id, title: o.id, why: "", state: "대기", rank: 5, created: "2026-12-01", dueLine: "", due: [], tasks: [], flow: ["한 줄"], ask: [], look: [], from: [], log: [], notes: {}, base: null, full: [], ...o });

await test(20, "나라는 사람의 우선순위 — 같은 순위의 대기 페이지는 홈에서 A 로 정한 일과 이어진 것이 먼저 · 못 읽으면 원래 순서", async () => {
  await go("#learn", { fresh: true });
  const pages = [waitPg({ id: "가 주제", tasks: ["T-가 일"] }), waitPg({ id: "나 주제", tasks: ["T-나 일"] })];
  await putDocs(learnWith(pages)); await reload();
  await waitFor(`document.body.textContent.includes("나 주제")`, 8000, "대기 페이지");
  const order = () => ev(`[...document.querySelectorAll('.ln-st.wait')].map(x => x.closest('.row')?.querySelector('b')?.textContent).filter(Boolean).join("|")`);
  ok((await order()).startsWith("판정 흐름 연습|가 주제|나 주제"), "A~D 없을 때 원래 순서: " + await order());
  await putDocs({ "marks/prio": { p: { "나 일": "A", "가 일": "D" } } }); await reload();
  await waitFor(`document.body.textContent.includes("홈 A")`, 8000, "홈 A 표시");
  ok((await order()).startsWith("판정 흐름 연습|나 주제|가 주제"), "A 일과 이어진 페이지가 같은 순위 안에서 먼저(순위 1 은 그대로 앞): " + await order());
  ok(await ev(`document.body.textContent.includes("홈에서 A로 정한 일")`), "곧 필요한 학습에 이유 한 줄");
});

await test(21, "② 줄 고치기 — Esc 로 저장 없이 닫고 그 줄 「✎ 고치기」로 돌아감", async () => {
  await go(H(PAGE_A) + "/2", { fresh: true });
  await waitFor(`document.querySelector('[data-le="ledit"][data-i="2"]')`, 8000, "② 화면");
  await click('[data-le="ledit"][data-i="2"]');
  await waitFor(`document.getElementById("leTx")`, 3000, "고치기 칸");
  await ev(`(() => { const t = document.getElementById("leTx"); t.value = "바꾼 글"; t.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); return true; })()`);
  await waitFor(`!document.getElementById("leTx")`, 3000, "Esc 로 닫힘");
  ok(await ev(`document.activeElement?.matches('[data-le="ledit"][data-i="2"]')`), "닫은 뒤 그 줄 고치기 단추에 초점");
  ok(!(await docs("pl.edit/")).some(x => x.kind === "learn-line"), "Esc 인데 볼트로 보냄");
});

await test(22, "③ 기반에 놓기 — 짝지을 면이 없는 줄에는 결합 칸 · 단추가 없음", async () => {
  await go("#learn", { fresh: true });
  const small = { name: "궁전-작은", cat: "", for: "", goal: 2, chapters: [{ n: 1, name: "책상", slots: [{ no: "1-1", name: "의자", memo: "" }, { no: "1-2", name: "서랍", memo: "" }] }] };
  await putDocs({ ...learnWith([waitPg({ id: "면 모자란 주제", rank: 1, flow: ["줄 하나", "줄 둘", "줄 셋"], base: { name: "궁전-작은", from: "1-1" } })]),
    "vo.data/palace": { palaces: SEED["vo.data/palace"].palaces.concat([small]) } });
  await go(H("면 모자란 주제") + "/3");
  await waitFor(`document.getElementById("leBind1")`, 8000, "③ 화면");
  const r = await ev(`({ b1: !!document.getElementById("leBind1"), b2: !!document.getElementById("leBind2"), b3: !!document.getElementById("leBind3"),
    s3: !!document.querySelector('[data-le="bindsave"][data-i="3"]'), a3: !!document.querySelector('[data-le="bindask"][data-i="3"]'), note: document.body.textContent.includes("짝지을 면이 없어요") })`);
  ok(r.b1 && r.b2 && !r.b3 && !r.s3 && !r.a3 && r.note, "짝 없는 줄: " + JSON.stringify(r));
});

await test(23, "#proj/<프로젝트>/<번호> — 면에 놓인 항목은 그 면으로, 아니면 프로젝트 화면에 이유 한 줄", async () => {
  await go("#today", { fresh: true });
  await putDocs({ "pl.data/mem": { projects: [{ id: "시험 프로젝트", name: "시험 프로젝트", base: "궁전-집", goal: 3, items: [{ n: 1, text: "하나", face: "1-2" }, { n: 2, text: "둘", face: "" }] }] } });
  await go("#proj/" + encodeURIComponent("시험 프로젝트") + "/1");
  await waitFor(`decodeURIComponent(location.hash) === "#place/궁전-집/1-2/시험 프로젝트-1"`, 8000, "그 면으로 옮김");
  await waitFor(`document.querySelector('.mi.mi-on')`, 8000, "그 항목 카드가 펼쳐짐");
  await go("#proj/" + encodeURIComponent("시험 프로젝트") + "/2");
  await waitFor(`document.body.textContent.includes("2번 항목은 아직 면에 놓이지 않았어요")`, 8000, "면 없는 항목 안내");
  await go("#proj/" + encodeURIComponent("시험 프로젝트") + "/9");
  await waitFor(`document.body.textContent.includes("9번 항목이 이 프로젝트에 없어요")`, 8000, "없는 번호 안내");
});

await test(24, "③ 에서 「＋ 즉석 기반」 — 만든 뒤 그 체화 페이지 ③ 으로 돌아오고 새 기반이 골라져 있음", async () => {
  await go(H(PAGE_A) + "/3", { fresh: true });
  await waitFor(`document.querySelector('a[href="#place/new"][data-back]')`, 8000, "즉석 기반 칩");
  await click('a[href="#place/new"][data-back]');
  await waitFor(`document.querySelector('[data-base-save]')`, 8000, "기반 만들기 화면");
  ok(await ev(`document.body.textContent.includes("체화 페이지") && document.querySelector('[data-base-save]').textContent.includes("이 기반에 놓으러 돌아가기")`), "돌아갈 곳 표시");
  await ev(`(() => { const i = document.querySelector('[data-base-field="name"]'); i.value = "시험 즉석"; i.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
  await click('[data-base-save]'); await sleep(300);
  ok((await docs("pl.edit/")).some(x => x.kind === "base-new" && x.name === "시험 즉석"), "base-new 안 보냄");
  await ev(`(() => { const d = window.__fakeDocs()["vo.data/palace"].data; const P = JSON.parse(JSON.stringify(d)); P.palaces.push({ name: "궁전-시험 즉석", kind: "즉석", cat: "", for: "", goal: 10, chapters: [{ n: 1, name: "시험", slots: Array.from({ length: 10 }, (_, k) => ({ no: "1-" + (k + 1), name: "", memo: "" })) }] }); window.__fakeRemoteSet("vo.data/palace", P); return true; })()`);
  await waitFor(`decodeURIComponent(location.hash) === "#learn/${PAGE_A}/3"`, 8000, "체화 ③ 으로 돌아옴");
  await waitFor(`document.querySelector('[data-le="bsel"][data-b="궁전-시험 즉석"].on') && document.querySelector('[data-le="bsave"][data-b="궁전-시험 즉석"]')`, 8000, "새 기반이 골라짐");
});

await test(25, "섞인 자료에서 실제 첫 대상 — 오늘 떠올리기는 날짜 → 순위 → (같은 순위일 때만) 홈 A · 옛 자료 tasks 가 글자여도 안 깨짐", async () => {
  await go("#today", { fresh: true });
  const kd = n => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10);
  const dd = n => [{ md: kd(n).slice(5), iso: kd(n), mark: "" }, { md: kd(n + 5).slice(5), iso: kd(n + 5), mark: "" }];
  const on = o => waitPg({ state: "외우는 중", ask: [o.id + " 말해 봐"], ...o });
  await putDocs({ ...learnWith([
    on({ id: "오늘 낮은 순위 A", rank: 9, due: dd(0), tasks: ["T-에이 일"] }),
    on({ id: "오늘 높은 순위", rank: 1, due: dd(0) }),
    on({ id: "오늘 같은 순위 연결 없음", rank: 9, due: dd(0), tasks: "T-옛 글자 일" }),
    on({ id: "오늘 같은 순위 A", rank: 9, due: dd(0), tasks: ["T-에이 일"] }),
    on({ id: "밀린 낮은 순위", rank: 9, due: dd(-2) }),
    waitPg({ id: "옛 자료 대기", tasks: null })]),
    "marks/prio": { p: { "에이 일": "A", "옛 글자 일": "D" } } });
  await reload();
  await waitFor(`document.querySelector('.ln-card') && typeof lnDue === "function" && lnDue().length >= 6`, 8000, "오늘 떠올리기");
  await waitFor(`LN_PRIO`, 8000, "홈 A~D 읽음");
  const first = await ev(`document.querySelector('.ln-card > p.small.muted')?.textContent`);
  ok(first === "밀린 낮은 순위", "첫 카드는 더 일찍 밀린 것(낮은 순위라도): " + first);
  const order = await ev(`lnDue().filter(x => x.it.src === "learn").map(x => x.it.title).join("|")`);
  ok(order === "밀린 낮은 순위|오늘 높은 순위|외우는 주제|오늘 낮은 순위 A|오늘 같은 순위 A|오늘 같은 순위 연결 없음", "날짜 → 순위 → 홈 A: " + order);
  await go("#learn");
  await waitFor(`document.body.textContent.includes("옛 자료 대기")`, 8000, "tasks 없는 옛 페이지도 목록에 뜸");
  await go(H("오늘 같은 순위 연결 없음"));
  await waitFor(`document.body.textContent.includes("T-옛 글자 일")`, 8000, "글자 tasks 가 칩 하나로 뜸");
});

await test(26, "③ 결합 추천 — 저장된 옛 기반이 있어도 화면에서 고른 새 기반 · 그 면 이름으로 AI 에 물음 (놓기 누르기 전)", async () => {
  await go("#learn", { fresh: true });
  const yard = { name: "궁전-마당", kind: "즉석", cat: "", for: "", goal: 3, chapters: [{ n: 1, name: "마당", slots: [{ no: "1-1", name: "새 자리 우물", memo: "" }, { no: "1-2", name: "새 자리 담장", memo: "" }, { no: "1-3", name: "새 자리 대문", memo: "" }] }] };
  await putDocs({ ...learnWith([waitPg({ id: "결합 시험 주제", rank: 1, flow: ["줄 하나", "줄 둘"], base: { name: "궁전-집", from: "1-1" } })]),
    "vo.data/palace": { palaces: SEED["vo.data/palace"].palaces.concat([yard]) } });
  await go(H("결합 시험 주제") + "/3");
  await waitFor(`document.querySelector('[data-le="bsel"][data-b="궁전-마당"]')`, 8000, "③ 기반 고르기");
  await click('[data-le="bsel"][data-b="궁전-마당"]');
  await waitFor(`document.querySelector('[data-le="bsel"][data-b="궁전-마당"].on') && document.querySelector('[data-le="bindask"][data-i="1"]')`, 8000, "새 기반 골라짐");
  await ev(`(() => { window.__askP = ""; window.claude = { ...(window.claude || {}), use: () => ({ json: p => { window.__askP = p; return new Promise(() => {}); } }) }; return true; })()`);
  await click('[data-le="bindask"][data-i="1"]');
  await waitFor(`window.__askP`, 5000, "추천 물음");
  const p = await ev(`window.__askP`);
  ok(p.includes("「궁전-마당」") && p.includes("새 자리") && !p.includes("「궁전-집」") && !p.includes("자리1 "), "화면에서 고른 기반으로: " + p.split("\n").filter(l => /궁전|면 이름/.test(l)).join(" / "));
});

const yardPal = () => ({ name: "궁전-마당", kind: "즉석", cat: "", for: "", goal: 3, chapters: [{ n: 1, name: "마당", slots: [{ no: "1-1", name: "우물", memo: "" }, { no: "1-2", name: "담장", memo: "" }, { no: "1-3", name: "대문", memo: "" }] }] });
const fakeAI = scene => ev(`(() => { window.__askP = ""; window.__askN = 0; window.claude = { ...(window.claude || {}), use: () => ({ json: p => { window.__askP = p; window.__askN++; return Promise.resolve({ scene: ${JSON.stringify(scene)}, tip: "떠올려요" }); } }) }; return true; })()`);

await test(27, "③ 결합 추천 — 저장된 기반이 없고 자동으로 골라진 첫 기반 그대로 눌러도 화면에 보이는 기반 · 면 이름으로 물음", async () => {
  await go("#learn", { fresh: true });
  await putDocs({ ...learnWith([waitPg({ id: "기반 없는 주제", rank: 1, flow: ["줄 하나", "줄 둘"], base: null })]),
    "vo.data/palace": { palaces: [yardPal()].concat(SEED["vo.data/palace"].palaces) } });
  await go(H("기반 없는 주제") + "/3");
  await waitFor(`document.querySelector('[data-le="bsel"].on') && document.querySelector('[data-le="bindask"][data-i="1"]')`, 8000, "③ 자동 선택");
  const scr = await ev(`({ pal: document.querySelector('[data-le="bsel"].on').dataset.b, face: document.querySelector('.ln-line p.small a')?.textContent })`);
  await fakeAI("꾸민 장면");
  await click('[data-le="bindask"][data-i="1"]');
  await waitFor(`window.__askP`, 5000, "추천 물음");
  const p = await ev(`window.__askP`), faceName = (scr.face || "").split(" · ")[1] || "";
  ok(p.includes("「" + scr.pal + "」") && faceName && p.includes("면 이름: " + faceName) && !p.includes("「」") && !p.includes("(빈칸)"),
    "화면 " + JSON.stringify(scr) + " / 물음 " + p.split("\n").filter(l => /궁전|면 이름/.test(l)).join(" / "));
});

await test(28, "③ 우물에서 추천 받은 뒤 다른 기반(집)으로 바꾸면 우물 장면이 식탁 칸에 남지 않고 저장도 안 됨", async () => {
  await go("#learn", { fresh: true });
  await putDocs({ ...learnWith([waitPg({ id: "바꾸는 주제", rank: 1, flow: ["줄 하나", "줄 둘"], base: null })]),
    "vo.data/palace": { palaces: [yardPal()].concat(SEED["vo.data/palace"].palaces) } });
  await go(H("바꾸는 주제") + "/3");
  await waitFor(`document.querySelector('[data-le="bsel"][data-b="궁전-마당"]')`, 8000, "③ 화면");
  await click('[data-le="bsel"][data-b="궁전-마당"]');
  await waitFor(`document.querySelector('[data-le="bsel"][data-b="궁전-마당"].on') && document.querySelector('[data-le="bindask"][data-i="1"]')`, 8000, "마당 골라짐");
  await fakeAI("우물에 빠진 장면");
  await click('[data-le="bindask"][data-i="1"]');
  await waitFor(`document.getElementById("leBind1")?.value === "우물에 빠진 장면"`, 5000, "우물 추천이 칸에 들어옴");
  await click('[data-le="bsel"][data-b="궁전-집"]');
  await waitFor(`document.querySelector('[data-le="bsel"][data-b="궁전-집"].on')`, 8000, "집으로 바뀜");
  const r = await ev(`({ v: document.getElementById("leBind1")?.value, note: [...document.querySelectorAll(".ln-line .note")].some(x => x.textContent.includes("다른 면 추천이라 다시 받아야 해요")) })`);
  ok(r.v !== "우물에 빠진 장면" && r.note, "집 칸에 우물 장면이 남음: " + JSON.stringify(r));
  await ev(`(() => { const t = document.getElementById("leBind1"); t.value = "우물에 빠진 장면"; return true; })()`);
  await click('[data-le="bindsave"][data-i="1"]'); await sleep(300);
  ok(!(await docs("pl.edit/")).some(x => x.kind === "learn-note" && x.bind === "우물에 빠진 장면"), "다른 면 추천을 볼트로 보냄");
  await click('[data-le="bindask"][data-i="1"]');
  await waitFor(`window.__askN === 2 && document.getElementById("leBind1")?.value === "우물에 빠진 장면" && ![...document.querySelectorAll(".ln-line .note")].some(x => x.textContent.includes("다른 면 추천이라"))`, 5000, "집에서 다시 받으면 그 면 추천으로 칸에 들어옴");
  ok((await ev(`window.__askP`)).includes("「궁전-집」"), "다시 받은 물음은 집 기반");
});

await test(14, "모든 시험 동안 콘솔 오류 · 예외 없음", async () => {
  const bad = ALL.filter(x => !/Failed to load resource|ERR_BLOCKED_BY_CLIENT|fonts\.googleapis/.test(x));
  ok(!bad.length, bad.slice(0, 5).join(" / "));
});

P.close(); chrome.close(); server.close();
const bad = results.filter(r => !r[2].startsWith("통과"));
console.log(`\n${results.length - bad.length}/${results.length} 통과`);
process.exit(bad.length ? 1 : 0);
