#!/usr/bin/env node
/* 📌 다음에도 적용할 기준 화면 시험 (2026-12-29) — 꾸민 대화만 · 서버는 가짜(tests/px/fake-supabase.js) · 바깥 연결은 막음. 돌리기: python3 build.py && node tests/home/feedback.mjs [번호]
   1 누르지 않아도 감지 — 업무 대화 방의 원래 대화 아래 접힌 한 줄 · 근거 · 제외 · 범위 기본 이번 건 · AI 답 · /log 빼기 · 쓰기 없음
   2 범위 · 제안 글 준비 · 고친 글 유지 · 대화 칸 쓰던 글 뒤에 붙이기(보내지 않음 · 한 번만) · 「적용됨」 없음 · AI 호출 없음
   3 한글 조합 · 입력 방해 없음 — 다른 기기에서 대화가 바뀌어도 쓰는 칸 · 제안 글 칸의 글과 초점이 그대로
   4 빼기 · 되돌리기 · 돌아온 사용자(새로고침) — 고른 범위 · 뺀 것이 그대로
   5 주간 결산 — 서로 다른 일 묶음 · 날짜 · 근거 · 원래 일로 → 그 기준이 펼쳐짐 → ↩ 주간 결산으로 · 색인에 문장 없음
   6 돌아온 사용자 — 새 창에서 주간 결산만 열어도 묶음 그대로(대화를 새로 읽지 않음)
   7 다른 일로 옮기면 그 일 것만 — 일 번호 · 프로젝트가 섞이지 않음
   8 폭 1280 · 390 · 320 — 넘침 없음 · 누를 곳 44 (업무 대화 방 · 주간 결산) */
import http from "node:http";
import { readFileSync, existsSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";
import { SEED as HOME_SEED } from "./fixtures.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const ONLY = process.argv[2] || "", ONLYS = ONLY.split(","), SHOTS = process.env.SHOTS || "";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const server = http.createServer((q, s) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  if (p === "/__blank") { s.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" }); s.end("<!doctype html><title>blank</title>"); return; }
  const f = join(ROOT, p);
  if (!f.startsWith(ROOT + "/") || !existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream", "cache-control": "no-store" }); s.end(readFileSync(f));
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}`;

/* ---------- 꾸민 대화 ---------- */
const iso = (ms = 0) => new Date(Date.now() + ms).toISOString();
const U = (content, m) => ({ role: "user", content, at: iso(m * 60e3) }), A = (content, m) => ({ role: "assistant", content, at: iso(m * 60e3) });
const K10 = [U("썸네일 글자는 다음에도 크게 해 줘", -50), A("네, 다음에도 크게 할게요. 매번 그렇게 하겠습니다.", -49), U("이번만 제목을 두 줄로 하자", -40),
  U("매주 월요일마다 조회수 표 정리해 줘", -30), U("매번 그럴 필요는 없어", -20), U("/log 다음에도 남겨", -10), A("알겠어요", -5)];
const K8 = [U("썸네일 글자 항상 크게 키워 줘", -120), A("네 크게 할게요", -119)];
const TALKS = { "pw.talk/k10": { at: iso(-5 * 60e3), title: "", past: [], turns: K10 }, "pw.talk/k8": { at: iso(-119 * 60e3), title: "", past: [], turns: K8 } };
const HOME = Object.assign({}, HOME_SEED, TALKS);

const chrome = await launch({ width: 1280, height: 900 });
const P = await openPage(chrome.port);
let logs = [], outside = [];
P.on("Runtime.consoleAPICalled", e => { if (e.type === "error") logs.push(e.args.map(a => a.value || a.description || "").join(" ")); });
P.on("Runtime.exceptionThrown", e => logs.push("예외: " + (e.exceptionDetails.exception && e.exceptionDetails.exception.description || e.exceptionDetails.text)));
P.on("Page.javascriptDialogOpening", () => P.send("Page.handleJavaScriptDialog", { accept: true }).catch(() => {}));
P.on("Fetch.requestPaused", e => {
  const u = e.request.url;
  if (/supabase(\.min)?\.js/.test(u)) P.send("Fetch.fulfillRequest", { requestId: e.requestId, responseCode: 200, responseHeaders: [{ name: "content-type", value: "text/javascript" }], body: Buffer.from(FAKE).toString("base64") }).catch(() => {});
  else if (u.startsWith(BASE)) P.send("Fetch.continueRequest", { requestId: e.requestId }).catch(() => {});
  else { outside.push(u); P.send("Fetch.failRequest", { requestId: e.requestId, errorReason: "BlockedByClient" }).catch(() => {}); }
});
await P.send("Page.enable"); await P.send("Runtime.enable");
await P.send("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
await P.send("Emulation.setFocusEmulationEnabled", { enabled: true }).catch(() => {});
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = ${JSON.stringify(HOME)}; window.confirm = function () { return true; };
  try { const pt = JSON.parse(sessionStorage.getItem("__seedPatch") || "null"); if (pt) Object.keys(pt).forEach(k => { window.__SEED[k] = pt[k]; }); } catch (e) {}` });
const ev = x => Promise.race([P.evaluate(x), sleep(15000).then(() => { throw new Error("페이지가 15초 넘게 멈춤"); })]);
async function waitFor(expr, ms = 10000, what = expr) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`)) return; } catch (e) {} await sleep(80); }
  throw new Error("기다려도 안 됨: " + what);
}
async function size(w, h = w < 700 ? 844 : 900) { await P.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 }); await P.send("Emulation.setTouchEmulationEnabled", { enabled: w < 700 }); }
let PATCH = null;
async function fresh() { await P.send("Page.navigate", { url: BASE + "/__blank" }); await sleep(150); await ev(`localStorage.clear(), sessionStorage.clear(), indexedDB.deleteDatabase("brainy-cache"), ${PATCH ? `sessionStorage.setItem("__seedPatch", ${JSON.stringify(JSON.stringify(PATCH))}),` : ""} true`); await sleep(100); }
async function go(hash, clear = true) { if (clear) await fresh(); await P.send("Page.navigate", { url: BASE + "/home/index.html" + hash }); await sleep(200); }
/* 업무 대화 첫 화면 — 고른 적 없으면 실제 대화 문서의 마지막 말이 가장 최근인 일(k10)이 열린다 */
async function hub(hash = "#work/talk", clear = true) {
  await go(hash, clear);
  await waitFor(`document.querySelector(".th-app") && document.getElementById("th-room") && !/찾는 중/.test(document.getElementById("th-room").textContent)`, 12000, "업무 대화 화면");
  if (await ev(`innerWidth < 900 && !!document.querySelector('.th-app[data-pane="list"]')`)) {
    await ev('document.querySelector(".th-toroom").click()');
    await waitFor('document.querySelector("#th-room").offsetWidth > 0');
  }
}
const roomReady = (doc, word) => waitFor(`typeof WT !== "undefined" && WT.cur() === ${JSON.stringify(doc)} && /${word}/.test((document.getElementById("wt-msgs") || {}).textContent || "") && document.querySelector("#fb-slot .fb-fold")`, 10000, doc + " 대화와 접힌 한 줄");
const click = sel => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.scrollIntoView({ block: "center" }); e.click(); return true; })()`);
const text = sel => ev(`(document.querySelector(${JSON.stringify(sel)}) || {}).textContent || ""`);
const ok = (c, m) => { if (!c) throw new Error(m); };
const liOf = w => `[...document.querySelectorAll("#fb-slot .fb-c")].find(li => li.querySelector(".fb-q").textContent.includes(${JSON.stringify(w)}))`;
const inLi = (w, sel) => ev(`(() => { const li = ${liOf(w)}; const e = li && li.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.scrollIntoView({ block: "center" }); e.click(); return true; })()`);
/* 문서 사진 — 홈이 원래 혼자 쓰는 것(표시 · 본 것 · 「클라우드 하루 결산」 자동 dayend/<날> 과 그 AI 요청)은 뺀다. 그 AI 요청에 대화 말이 실렸는지는 aiDocs 가 따로 본다 */
const docsSnap = () => ev(`JSON.stringify(Object.entries(window.__fakeDocs()).filter(([k]) => !/^(marks|ui|seen|use\\.|dayend\\/|ai(_out)?\\/)/.test(k)).map(([k, v]) => [k, JSON.stringify(v.data)]).sort())`);
const diffKeys = (a, b) => { const A = new Map(JSON.parse(a)), B = new Map(JSON.parse(b)); return [...new Set([...A.keys(), ...B.keys()])].filter(k => A.get(k) !== B.get(k)).join(", "); };
/* AI 요청 중 이 기능의 재료(꾸민 대화 말 · 제안 글)가 실린 것 — 0 이어야 한다 */
const aiDocs = () => ev(`Object.entries(window.__fakeDocs()).filter(([k, v]) => /^ai(_out)?\\//.test(k) && /썸네일|조회수|Brainy 기준 제안|다음에도 적용할 기준/.test(JSON.stringify(v.data))).length`);
const openFold = async () => { await waitFor(`document.getElementById("fb-fold")`, 5000, "접힌 한 줄"); if (!(await ev(`document.getElementById("fb-fold").open`))) { await click("#fb-fold > summary"); await sleep(150); } };
async function shot(name) { if (!SHOTS) return; mkdirSync(SHOTS, { recursive: true }); const r = await P.send("Page.captureScreenshot", { format: "png" }); writeFileSync(join(SHOTS, name + ".png"), Buffer.from(r.data, "base64")); }
const results = [];
async function test(no, name, fn) {
  if (ONLY && !ONLYS.includes(String(no))) return;
  const t0 = Date.now(); logs = []; outside = [];
  try {
    await fn();
    if (logs.length) throw new Error("콘솔 오류: " + logs.slice(0, 4).join(" / "));
    const odd = outside.filter(u => !/^https:\/\/(pixel\.itemscout\.io\/|cdn\.jsdelivr\.net\/npm\/(marked|dompurify)@|fonts\.(googleapis|gstatic)\.com\/)/.test(u));   /* 시험 브라우저 확장(아이템스카우트)이 스스로 보내는 것과 홈이 원래 싣는 글자 도구 · 글꼴 말고 바깥 연결이 있으면 실패(막아 둠) */
    if (odd.length) throw new Error("바깥 연결 시도: " + odd.slice(0, 3).join(" "));
    results.push([no, name, "통과", Date.now() - t0]); console.log(`✓ ${no}. ${name}`);
  } catch (e) { results.push([no, name, "실패: " + e.message, Date.now() - t0]); console.log(`✗ ${no}. ${name}\n   ${e.message}${logs.length ? "\n   콘솔: " + logs.slice(0, 5).join(" / ") : ""}`); }
}

await test(1, "누르지 않아도 감지 — 원래 대화 아래 접힌 한 줄 · 근거 · 제외 · 범위 기본 이번 건 · AI 답 · /log 빼기 · 쓰기 없음", async () => {
  await size(1280); await hub(); const before = await docsSnap();
  await roomReady("pw.talk/k10", "썸네일");
  ok(await ev(`!document.getElementById("fb-fold").open`), "처음부터 펼쳐짐");
  ok(await ev(`(() => { const c = document.querySelector("#th-room .th-conv"), f = document.getElementById("fb-slot"); return c && f && (c.compareDocumentPosition(f) & Node.DOCUMENT_POSITION_FOLLOWING) && f.closest("#th-room"); })()`), "대화 아래 자리가 아님");
  const sum = await text("#fb-fold > summary");
  ok(/다음에도 적용할 기준 2건/.test(sum) && /이번 건 1/.test(sum) && /제외 2/.test(sum) && /아직 적용 안 됨/.test(sum), "한 줄: " + sum);
  ok(await ev(`document.querySelector("#fb-fold > summary").getBoundingClientRect().height`) < 90, "한 줄이 너무 큼");
  await openFold(); await shot("fb-1-open");
  const L = await ev(`[...document.querySelectorAll("#fb-slot .fb-c .fb-q")].map(x => x.textContent)`);
  ok(L.length === 3 && L.some(x => x.includes("썸네일 글자는 다음에도 크게 해 줘")) && L.some(x => x.includes("조회수")) && L.some(x => x.includes("두 줄")), "후보: " + L.join(" / "));
  ok(!(await text("#fb-slot .fb-list")).includes("하겠습니다"), "AI 답이 후보에");
  const ex = await text("#fb-slot .fb-more");
  ok(/부정/.test(ex) && /명령/.test(ex), "제외 이유: " + ex);
  ok(await ev(`[...document.querySelectorAll("#fb-slot .fb-c")].every(li => li.querySelector('.fb-sc[aria-pressed="true"]').getAttribute("data-v") === "once")`), "범위 기본이 이번 건이 아님");
  ok(/추천/.test(await ev(`(${liOf("조회수")}).querySelector('.fb-sc[data-v="auto"]').textContent`)), "자동화 추천 표시");
  ok(/근거 \d+\/\d+ \d\d:\d\d 내 말 · 신호 「매주」/.test(await ev(`(${liOf("조회수")}).querySelector(".fb-ev").textContent`)), "근거 줄");
  await inLi("썸네일", ".fb-orig > summary"); await sleep(100);
  ok(/썸네일 글자는 다음에도 크게 해 줘/.test(await ev(`(${liOf("썸네일")}).querySelector(".fb-msg").textContent`)), "원래 입력");
  ok(!/적용됨|적용했어요|반영했어요|완료/.test(await text("#fb-slot")), "적용 과장");
  ok((await docsSnap()) === before, "보기만으로 문서가 바뀜: " + diffKeys(before, await docsSnap()));
  ok(await aiDocs() === 0, "AI 요청이 생김");
});

await test(2, "범위 · 제안 글 준비 · 고친 글 유지 · 쓰던 글 뒤에 붙이기(보내지 않음 · 한 번만) · 「적용됨」 없음", async () => {
  await size(1280); await hub(); await roomReady("pw.talk/k10", "썸네일"); await openFold();
  const before = await docsSnap(), nTurns = await ev(`WT.turns().length`);
  await ev(`(() => { const ta = document.getElementById("wt-in"); ta.value = "쓰던 글 그대로"; ta.dispatchEvent(new Event("input")); })()`);
  await inLi("썸네일", '.fb-sc[data-v="project"]'); await sleep(150);
  ok(await ev(`(${liOf("썸네일")}).querySelector('.fb-sc[aria-pressed="true"]').getAttribute("data-v")`) === "project", "범위가 안 바뀜");
  await inLi("썸네일", '[data-fbact="prep"]'); await sleep(150);
  const proj = await ev(`document.getElementById("fb-slot").dataset.proj`);
  let d = await ev(`(${liOf("썸네일")}).querySelector("textarea.fb-draft").value`);
  ok(/^\/log 제안/.test(d) && d.includes("- 범위: 프로젝트 한정 — " + (proj || "(프로젝트 없음")) && d.includes("「썸네일 글자는 다음에도 크게 해 줘」") && d.includes("Brainy 기준 제안") && d.includes("아직 적용 안 됨"), "제안 글: " + d);
  ok(/제안 글 준비 · 아직 적용 안 됨/.test(await ev(`(${liOf("썸네일")}).querySelector(".fb-st").textContent`)), "상태 글");
  /* 고친 글은 두고 범위 줄만 */
  await ev(`(() => { const ta = (${liOf("썸네일")}).querySelector("textarea.fb-draft"); ta.value += "\\n- 내 메모: 꾸민 메모"; ta.dispatchEvent(new Event("input", { bubbles: true })); })()`);
  await inLi("썸네일", '.fb-sc[data-v="skill"]'); await sleep(150);
  d = await ev(`(${liOf("썸네일")}).querySelector("textarea.fb-draft").value`);
  ok(d.includes("- 내 메모: 꾸민 메모") && /- 범위: 공통 스킬 — /.test(d) && !/프로젝트 한정/.test(d), "고친 글 · 범위 줄: " + d);
  await inLi("썸네일", '[data-fbact="append"]'); await sleep(250);
  const w = await ev(`document.getElementById("wt-in").value`);
  ok(w.startsWith("쓰던 글 그대로") && w.includes("/log 제안") && w.includes("- 내 메모: 꾸민 메모"), "대화 칸: " + w);
  ok(/보내지 않았어요/.test(await ev(`(${liOf("썸네일")}).querySelector(".fb-st").textContent`)), "붙임 상태");
  await inLi("썸네일", '[data-fbact="append"]'); await sleep(200);   /* 1.5초 안 연타 */
  await sleep(1600); await inLi("썸네일", '[data-fbact="append"]'); await sleep(250);   /* 같은 글은 다시 안 붙음 */
  const w2 = await ev(`document.getElementById("wt-in").value`);
  ok(w2.split("/log 제안").length === 2, "두 번 붙음: " + w2.split("/log 제안").length);
  ok(await ev(`WT.turns().length`) === nTurns && (await docsSnap()) === before && await aiDocs() === 0, "보냈거나 문서를 바꿈");
  ok(!/적용됨|적용했어요|반영했어요/.test(await text("#fb-slot")), "적용 과장");
  /* 붙인 글이 대화 칸에 있어도 다시 거두지 않음 — 후보 수 그대로 */
  ok(/기준 2건/.test(await text("#fb-fold > summary")), "후보 수가 바뀜");
});

await test(3, "한글 조합 · 입력 방해 없음 — 다른 기기에서 대화가 바뀌어도 쓰는 칸 · 제안 글 칸의 글과 초점이 그대로", async () => {
  await size(390); await hub(); await roomReady("pw.talk/k10", "썸네일"); await openFold();
  await ev(`(() => { const ta = document.getElementById("wt-in"); ta.focus(); ta.dispatchEvent(new CompositionEvent("compositionstart")); ta.value = "한글 조합 중ㅎ"; ta.dispatchEvent(new InputEvent("input", { isComposing: true })); })()`);
  const add = (t, m) => ev(`(() => { const d = window.__fakeDocs()["pw.talk/k10"].data; const v = JSON.parse(JSON.stringify(d)); v.turns.push(${JSON.stringify(U("x", 0))}); v.turns[v.turns.length - 1].content = ${JSON.stringify(t)}; v.turns[v.turns.length - 1].at = new Date(Date.now() + ${m}).toISOString(); v.at = new Date(Date.now() + ${m}).toISOString(); window.__fakeRemoteSet("pw.talk/k10", v); })()`);
  await add("자막은 앞으로 흰 글씨로 해 줘", 1000);
  await waitFor(`/흰 글씨/.test(document.getElementById("wt-msgs").textContent)`, 6000, "다른 기기 말");
  await sleep(700);
  ok(await ev(`document.getElementById("wt-in").value`) === "한글 조합 중ㅎ" && await ev(`document.activeElement && document.activeElement.id`) === "wt-in", "쓰는 칸이 흔들림");
  ok(/기준 3건/.test(await text("#fb-fold > summary")), "새 말을 누르지 않아도 감지: " + await text("#fb-fold > summary"));
  await ev(`document.getElementById("wt-in").dispatchEvent(new CompositionEvent("compositionend"))`);
  /* 제안 글 칸에서 조합 중이면 그 칸을 다시 그리지 않음 */
  await inLi("썸네일 글자", '[data-fbact="prep"]'); await sleep(150);
  await ev(`(() => { const ta = (${liOf("썸네일 글자")}).querySelector("textarea.fb-draft"); ta.focus(); ta.dispatchEvent(new CompositionEvent("compositionstart")); ta.value += " 고치는 중ㄱ"; ta.dispatchEvent(new InputEvent("input", { bubbles: true, isComposing: true })); })()`);
  await add("썸네일 배경은 항상 노란색으로", 2000);
  await waitFor(`/노란색/.test(document.getElementById("wt-msgs").textContent)`, 6000, "두 번째 말"); await sleep(700);
  ok(await ev(`document.activeElement && document.activeElement.classList.contains("fb-draft") && / 고치는 중ㄱ$/.test(document.activeElement.value)`), "제안 글 칸이 흔들림");
  ok(/기준 3건/.test(await text("#fb-fold > summary")), "고치는 중에 다시 그림");
  await ev(`document.activeElement.dispatchEvent(new CompositionEvent("compositionend")); document.activeElement.blur()`); await sleep(300);
  ok(/기준 4건/.test(await text("#fb-fold > summary")), "칸을 떠난 뒤 새로: " + await text("#fb-fold > summary"));
  ok(/ 고치는 중ㄱ$/.test(await ev(`(${liOf("썸네일 글자")}).querySelector("textarea.fb-draft").value`)), "고친 글을 잃음");
});

await test(4, "빼기 · 되돌리기 · 돌아온 사용자(새로고침) — 고른 범위 · 뺀 것이 그대로", async () => {
  await size(1280); await hub(); await roomReady("pw.talk/k10", "썸네일"); await openFold();
  await inLi("썸네일", '.fb-sc[data-v="project"]'); await sleep(120);
  await inLi("조회수", '[data-fbact="skip"]'); await sleep(150);
  ok(/기준 1건/.test(await text("#fb-fold > summary")) && /뺌 1/.test(await text("#fb-fold > summary")), "빼기: " + await text("#fb-fold > summary"));
  ok(!(await ev(`!!${liOf("조회수")}`)), "뺀 줄이 목록에 남음");
  await go("#work/talk", false);
  await waitFor(`document.querySelector(".th-app") && typeof WT !== "undefined" && WT.cur() === "pw.talk/k10" && document.querySelector("#fb-slot .fb-fold")`, 12000, "새로고침 뒤 같은 일");
  ok(/기준 1건/.test(await text("#fb-fold > summary")) && /뺌 1/.test(await text("#fb-fold > summary")), "새로고침 뒤: " + await text("#fb-fold > summary"));
  await openFold();
  ok(await ev(`(${liOf("썸네일")}).querySelector('.fb-sc[aria-pressed="true"]').getAttribute("data-v")`) === "project", "고른 범위를 잃음");
  ok(!(await ev(`localStorage.getItem("brainy-fb-sel") || ""`)).includes("썸네일"), "고른 값 저장에 글이 들어감");
  await click('#fb-slot .fb-more[data-fbsub="gone"] > summary'); await sleep(100);
  await click('#fb-slot [data-fbact="unskip"]'); await sleep(150);
  ok(/기준 2건/.test(await text("#fb-fold > summary")), "되돌리기");
});

await test(5, "주간 결산 — 서로 다른 일 묶음 · 날짜 · 근거 · 원래 일로 → 그 기준이 펼쳐짐 → ↩ 주간 결산으로 · 색인에 문장 없음", async () => {
  await size(1280); await hub(); await roomReady("pw.talk/k10", "썸네일");
  const before = await docsSnap();
  const idx = await ev(`localStorage.getItem("brainy-fb-idx") || ""`);
  ok(idx && !/다음에도 크게 해 줘|항상 크게 키워 줘|조회수 표 정리해 줘/.test(idx), "색인에 문장: " + idx.slice(0, 200));
  ok(/"wk":"wk-[0-9a-f]{8}"/.test(idx) && (idx.match(/"doc":"pw\.talk\/k8"/g) || []).length === 1, "k8 대화(처음 고를 일을 찾으며 이미 읽은 문서)가 색인에 없음");
  await ev(`location.hash = "#today/weekly"`);
  await waitFor(`document.getElementById("fb-week")`, 8000, "주간 카드");
  await shot("fb-5-week");
  const W = await text("#fb-week");
  ok(/되풀이된 기준 1묶음/.test(W), "묶음 수: " + W.slice(0, 120));
  const links = await ev(`[...document.querySelectorAll("#fb-week a.fb-go")].map(a => a.textContent + "→" + a.getAttribute("href"))`);
  ok(links.length === 2 && links.some(x => /따로 콘텐츠 대본 쓰기→#work\/talk\/id\/wk-[0-9a-f]{8}$/.test(x)) && links.some(x => /하위 일 하나→#work\/talk\/id\/wk-/.test(x)), "원래 일 링크: " + links);
  ok(/썸네일/.test(W) && /글자/.test(W) && /\d+\/\d+~\d+\/\d+/.test(W) && /신호 「항상」/.test(W) && /신호 「다음에도」/.test(W), "근거 · 날짜: " + W);
  const d = await ev(`document.querySelector("#fb-week textarea.fb-draft").value`);
  ok(/^\/log 제안 — 여러 일에서 되풀이된 기준/.test(d) && /재검증/.test(d) && /아직 적용 안 됨/.test(d) && (d.match(/wk-[0-9a-f]{8}/g) || []).length >= 2, "주간 제안 글: " + d);
  await ev(`[...document.querySelectorAll("#fb-week a.fb-go")].find(a => /하위 일 하나/.test(a.textContent)).click()`);
  await waitFor(`typeof WT !== "undefined" && WT.cur() === "pw.talk/k8" && document.getElementById("fb-fold") && document.getElementById("fb-fold").open && document.querySelector("#fb-slot .fb-c.fb-hit")`, 10000, "원래 일에서 그 기준이 펼쳐짐");
  ok(/항상 크게 키워 줘/.test(await text("#fb-slot .fb-c.fb-hit")), "짚은 줄");
  await click("#fb-slot .fb-back a"); await waitFor(`location.hash === "#today/weekly" && document.getElementById("fb-week")`, 6000, "↩ 주간 결산으로");
  ok((await docsSnap()) === before && await aiDocs() === 0, "주간 결산이 문서를 바꾸거나 AI 를 부름");
});

await test(6, "돌아온 사용자 — 새 창에서 주간 결산만 열어도 묶음 그대로(대화를 새로 읽지 않음)", async () => {
  await size(1280); await hub(); await roomReady("pw.talk/k10", "썸네일");
  /* 대화 문서를 서버에서 지운 뒤(다른 기기 흉내) 새 창 — 색인은 이 기기에 남아 있다 */
  await ev(`window.__fakeRemoteDelete("pw.talk/k8")`); await sleep(200);
  await P.send("Page.navigate", { url: BASE + "/__blank" }); await sleep(100); await ev(`sessionStorage.clear(), true`);
  await go("#today/weekly", false);
  await waitFor(`document.getElementById("fb-week")`, 10000, "주간 카드");
  ok(/되풀이된 기준 1묶음/.test(await text("#fb-week")), "돌아온 뒤 묶음: " + (await text("#fb-week")).slice(0, 100));
  ok(await ev(`!window.__fakeDocs()["pw.talk/k8"]`), "지운 문서가 다시 생김");
});

await test(7, "다른 일로 옮기면 그 일 것만 — 일 번호 · 프로젝트가 섞이지 않음", async () => {
  await size(1280); await hub(); await roomReady("pw.talk/k10", "썸네일");
  const wk10 = await ev(`document.getElementById("fb-slot").dataset.wk`);
  await ev(`location.hash = "#work/talk/id/" + JSON.parse(localStorage.getItem("brainy-fb-idx")).items[Object.keys(JSON.parse(localStorage.getItem("brainy-fb-idx")).items).find(k => JSON.parse(localStorage.getItem("brainy-fb-idx")).items[k].doc === "pw.talk/k8")].wk`);
  await roomReady("pw.talk/k8", "키워");
  ok(await ev(`document.getElementById("fb-slot").dataset.wk`) !== wk10, "같은 일 번호");
  ok(/기준 1건/.test(await text("#fb-fold > summary")), "k8 한 줄: " + await text("#fb-fold > summary"));
  await openFold();
  const L = await text("#fb-slot .fb-list");
  ok(/항상 크게 키워 줘/.test(L) && !/다음에도 크게 해 줘|조회수|두 줄/.test(L), "다른 일 말이 섞임: " + L);
  const I = await ev(`JSON.parse(localStorage.getItem("brainy-fb-idx")).items`);
  const byDoc = {}; Object.values(I).forEach(it => { (byDoc[it.doc] = byDoc[it.doc] || new Set()).add(it.wk + "|" + it.proj); });
  ok(Object.values(byDoc).every(s => s.size === 1), "한 문서에 일 번호 · 프로젝트가 둘");
});

await test(8, "폭 1280 · 390 · 320 — 넘침 없음 · 누를 곳 44 (업무 대화 방 · 주간 결산)", async () => {
  for (const w of [1280, 390, 320]) {
    await size(w); await hub(); await roomReady("pw.talk/k10", "썸네일"); await openFold();
    await inLi("썸네일", '[data-fbact="prep"]'); await sleep(150);
    await shot("fb-8-room-" + w);
    const over = await ev(`document.documentElement.scrollWidth - window.innerWidth`); ok(over <= 1, w + " 가로 넘침 " + over);
    const small = await ev(`[...document.querySelectorAll("#fb-slot button, #fb-slot summary, #fb-slot a")].filter(e => e.offsetParent && e.getBoundingClientRect().height < 44).map(e => e.textContent.trim().slice(0, 20))`);
    ok(!small.length, w + " 44 미만: " + small.join(" / "));
    const wide = await ev(`[...document.querySelectorAll("#fb-slot *")].filter(e => e.getBoundingClientRect().right > window.innerWidth + 1).map(e => e.className).slice(0, 5)`);
    ok(!wide.length, w + " 칸 밖: " + wide.join(","));
    await ev(`location.hash = "#today/weekly"`); await waitFor(`document.getElementById("fb-week")`, 8000, "주간");
    await shot("fb-8-week-" + w);
    const o2 = await ev(`document.documentElement.scrollWidth - window.innerWidth`); ok(o2 <= 1, w + " 주간 가로 넘침 " + o2);
    const s2 = await ev(`[...document.querySelectorAll("#fb-week button, #fb-week summary, #fb-week a")].filter(e => e.offsetParent && e.getBoundingClientRect().height < 44).map(e => e.textContent.trim().slice(0, 20))`);
    ok(!s2.length, w + " 주간 44 미만: " + s2.join(" / "));
  }
});

P.close(); chrome.close(); server.close();
const bad = results.filter(r => r[2] !== "통과"); console.log(`\n${results.length - bad.length}/${results.length} 통과`); process.exit(bad.length ? 1 : 0);
