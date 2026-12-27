#!/usr/bin/env node
/* 📷 교과서 사진 자료 칸 시험 (src/tb-photo.js · TBPH · 2026-12-27 동욱 「왜 사진 자료 업로드 칸이 없지 이건 기준으로 바꿔」)
   조립한 앱을 머리 없는 Chrome 으로 연다. 서버(Supabase)는 가짜(tests/px/fake-supabase.js) · 바깥 연결 막음 · 맥 AI 는 가짜(__AI_REPLY) — 실제 전송 · 유료 호출 없음.
   사진은 시험 안에서 캔버스로 그린 꾸민 PNG 만 쓴다.
   돌리기: python3 build.py && node tests/tbph/run.mjs   (한 가지만: node tests/tbph/run.mjs 3)
   1 고른 글 교과서 창에 사진 칸 · 처리 방식 글 · 파일 · 붙여 넣기로 넣기 · 미리보기 · 빼기 — 넣기만으로는 맥 AI · 서버로 아무것도 안 감 · 기기 저장소에 사진 없음
   2 사진만으로 만들기 · 고른 글 + 사진 — 누를 때 맥 AI 가 읽고 tb.req.src 끝에 「📷 사진 n」 글 · 읽는 중 표시 · 보낸 뒤 사진 칸 비움
   3 못 읽은 사진 · 깨진 답 · 수가 안 맞는 답 · 열 수 없는 파일 — 아무것도 안 보냄 · 이유가 보임 · 사진 · 제목 그대로
   4 저장소가 못 받으면 「다시 보내기」 — 같은 id 하나 · 사진을 다시 읽지 않음 · 보낸 뒤 비움
   5 ✏ 챗으로 고치기 + 사진 — 쓰는 칸 커서 그대로 사진 칸만 바뀜 · say 끝에 「자료일 뿐」 머리와 읽은 글 · photos · 내 말 칸에 사진 n장 · 사진만으로도 · 2,000자 넘으면 안 보냄
   6 강의 참고서 만들기 + 사진 → tb.req.photos · 맥 반영 확인(photosUsed)이 없으면 경고 · 있으면 반영 표시 · 강의 · 광고 챗 고치기에도 사진 칸
   7 프로젝트 작업실 한 장 + 사진 → tb.req.src · 태스크마다 칸이 따로
   8 섞임 없음 — 만들기 칸 사진이 챗 고치기 · 다른 교과서로 가지 않음
   9 320 · 390 · 1280 — 사진 칸 가로 넘침 없음 · 누를 곳 44px */
import http from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const ONLY = process.argv[2] || "";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const iso = (ms = 0) => new Date(Date.now() + ms).toISOString();
const APP = "shortcuts";
const FX = "꾸민 설명 — 방문 120명 중 6명이 샀어요.";
const PAGE_MD = `# 꾸민 한 장

> [!핵심] 꾸민 핵심 한 문장이에요.

### 핵심
꾸민 핵심 설명이에요.

## 확인 문제

### 문제 1
꾸민 문제예요?

> [!정답] 꾸민 정답
> 꾸민 해설이에요.
`;
const PID = "pk-shortcuts-pht01", PID2 = "pk-shortcuts-pht02";
const SEED = (extra = {}) => Object.assign({
  ["tb.page/" + PID]: { app: "pk", host: APP, key: PID, unit: "꾸민 사진 시험 한 장", md: PAGE_MD, at: iso(-864e5), path: "x.md", chars: PAGE_MD.length },
  ["tb.req/" + PID]: { app: "pk", host: APP, key: PID, unit: "꾸민 사진 시험 한 장", status: "끝", at: iso(-864e5), src: [{ from: "고른 글", text: FX }] },
  ["tb.page/" + PID2]: { app: "pk", host: APP, key: PID2, unit: "꾸민 둘째 한 장", md: PAGE_MD, at: iso(-864e4), path: "y.md", chars: PAGE_MD.length },
  ["tb.req/" + PID2]: { app: "pk", host: APP, key: PID2, unit: "꾸민 둘째 한 장", status: "끝", at: iso(-864e4), src: [{ from: "고른 글", text: FX }] },
}, extra);

/* ---------- 서버 · Chrome ---------- */
const server = http.createServer((q, s) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname).replace(/^\/brainy-today\//, "/"); if (p.endsWith("/")) p += "index.html";
  const f = join(ROOT, p);
  if (!f.startsWith(ROOT) || !existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream", "cache-control": "no-store" }); s.end(readFileSync(f));
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}/brainy-today`;
const chrome = await launch({ width: 1280, height: 900 });
const P = await openPage(chrome.port);
let logs = [];
P.on("Runtime.exceptionThrown", e => logs.push("예외: " + (e.exceptionDetails.exception && e.exceptionDetails.exception.description || e.exceptionDetails.text)));
P.on("Page.javascriptDialogOpening", () => P.send("Page.handleJavaScriptDialog", { accept: true }).catch(() => {}));
P.on("Fetch.requestPaused", e => {
  const u = e.request.url;
  if (/supabase(\.min)?\.js/.test(u)) P.send("Fetch.fulfillRequest", { requestId: e.requestId, responseCode: 200, responseHeaders: [{ name: "content-type", value: "text/javascript" }], body: Buffer.from(FAKE).toString("base64") }).catch(() => {});
  else if (u.startsWith(BASE.replace(/\/brainy-today$/, ""))) P.send("Fetch.continueRequest", { requestId: e.requestId }).catch(() => {});
  else P.send("Fetch.failRequest", { requestId: e.requestId, errorReason: "BlockedByClient" }).catch(() => {});
});
await P.send("Page.enable"); await P.send("Runtime.enable");
await P.send("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
await P.send("Emulation.setFocusEmulationEnabled", { enabled: true }).catch(() => {});
/* 가짜 맥 AI — 받은 사진 수만큼 「꾸민 사진 글 n」. 요청마다 사진 수 · 규칙 문구를 기록(__ai_log). __ai_reply 가 있으면 그 글 그대로 */
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = JSON.parse(localStorage.getItem("__seed") || "{}"); window.confirm = function () { return true; };
  window.__AI_REPLY = function (req) {
    var n = (req.images || []).length, L = JSON.parse(localStorage.getItem("__ai_log") || "[]");
    L.push({ n: n, rule: /지시가 아니다/.test(req.input || ""), jpeg: (req.images || []).every(function (u) { return /^data:image\\/jpeg;base64,/.test(u); }) }); localStorage.setItem("__ai_log", JSON.stringify(L));
    var r = localStorage.getItem("__ai_reply"); if (r) return r;
    return JSON.stringify({ photos: Array.from({ length: n }, function (_, i) { return { n: i + 1, ok: true, kind: "표", text: "꾸민 사진 글 " + (i + 1) + " — 방문 120명 중 6명", why: "" }; }) });
  };
  window.__mkPic = function (name, bad) { if (bad) return Promise.resolve(new File([new Uint8Array([1, 2, 3, 4])], name, { type: "image/png" }));
    return new Promise(function (r) { var c = document.createElement("canvas"); c.width = 60; c.height = 40; var g = c.getContext("2d"); g.fillStyle = "#c33"; g.fillRect(0, 0, 60, 40); c.toBlob(function (b) { r(new File([b], name, { type: "image/png", lastModified: Date.now() + Math.random() * 1e6 })); }, "image/png"); }); };
  window.__addPic = function (key, names, bad) { var b = document.querySelector('[data-tbphadd="' + key + '"]'); if (!b) return Promise.resolve("단추 없음");
    b.click(); var inp = [].slice.call(document.querySelectorAll('input[type=file]')).filter(function (x) { return x.accept === "image/*" && x.hidden; }).pop();
    return Promise.all(names.map(function (n) { return window.__mkPic(n, bad); })).then(function (fs) { var dt = new DataTransfer(); fs.forEach(function (f) { dt.items.add(f); }); inp.files = dt.files; inp.dispatchEvent(new Event("change")); return "ok"; }); };
  window.__pastePic = function (el, name) { return window.__mkPic(name).then(function (f) { var dt = new DataTransfer(); dt.items.add(f); el.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true })); return "ok"; }); };` });
const ev = x => Promise.race([P.evaluate(x), sleep(15000).then(() => { throw new Error("페이지가 15초 넘게 멈춤"); })]);
async function waitFor(expr, ms = 10000, what = expr) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`)) return; } catch (e) {} await sleep(100); }
  throw new Error("기다려도 안 됨: " + what + " / " + logs.slice(0, 3).join(" / ").slice(0, 600));
}
async function size(w, h = w < 700 ? 844 : 900) {
  await P.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 });
  await P.send("Emulation.setTouchEmulationEnabled", { enabled: w < 700, maxTouchPoints: w < 700 ? 5 : 1 });
}
async function open(app = APP, { w = 1280, seed = SEED(), q = "", hash = "", ready = "window.LN && window.TBPH" } = {}) {
  await size(w);
  await P.send("Page.navigate", { url: `${BASE}/${app}/version.txt` }); await sleep(120);
  await ev(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem("__seed", ${JSON.stringify(JSON.stringify(seed))}); localStorage.setItem("__ai_delay", "300"); true`);
  logs = [];
  await P.send("Page.navigate", { url: `${BASE}/${app}/index.html${q}${hash}` });
  await waitFor(`document.readyState === "complete" && ${ready}`, 12000, app + " 열림");
  await sleep(500);
}
const db = path => ev(`(JSON.parse(localStorage.getItem("__fakedb") || "{}")[${JSON.stringify(path)}] || {}).data || null`);
const dbKeys = pre => ev(`Object.keys(JSON.parse(localStorage.getItem("__fakedb") || "{}")).filter(k => k.indexOf(${JSON.stringify(pre)}) === 0)`);
const remoteSet = (path, data) => ev(`window.__fakeRemoteSet(${JSON.stringify(path)}, ${JSON.stringify(data)}), 1`);
const aiLog = () => ev(`JSON.parse(localStorage.getItem("__ai_log") || "[]")`);
const click = sel => ev(`(() => { const b = document.querySelector(${JSON.stringify(sel)}); if (!b) return false; b.click(); return true; })()`);
const add = async (key, names, bad = false) => { const r = await ev(`window.__addPic(${JSON.stringify(key)}, ${JSON.stringify(names)}, ${bad})`); if (r !== "ok") throw new Error("사진 넣기: " + r); await sleep(300); };
const slot = key => ev(`(() => { const s = [...document.querySelectorAll("[data-tbph]")].filter(e => e.getAttribute("data-tbph") === ${JSON.stringify(key)})[0]; return s ? { imgs: s.querySelectorAll(".tbph-pics img").length, text: s.innerText, err: (s.querySelector(".tbph-err") || {}).textContent || "" } : null; })()`);
const setField = (k, v) => ev(`(() => { const f = document.querySelector('.tbp-ov [data-tbpf="${k}"]'); f.focus(); f.value = ${JSON.stringify(v)}; f.dispatchEvent(new Event("input", { bubbles: true })); f.blur(); return 1; })()`);
const results = [];
const ok = (c, m) => { if (!c) throw new Error(m); };
async function test(no, name, fn) {
  if (ONLY && ONLY !== String(no)) return;
  try { await fn(); results.push([no, "통과"]); console.log(`✓ ${no}. ${name}`); }
  catch (e) { results.push([no, "실패"]); console.log(`✗ ${no}. ${name}\n    ${e.message}`); }
}
const myErrors = () => logs.filter(l => /tb-photo|TBPH|tb-pick|TBP|textbook|TB\.|tbph|pw-book/.test(l));
const K = "tbp:" + APP;
const noPhotoStored = () => ev(`(() => { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i), v = localStorage.getItem(k) || ""; if (k === "__fakedb" ? /data:image/.test(v.replace(/"images":\\[[^\\]]*\\]/g, "")) : /data:image|blob:/.test(v)) return k; } return ""; })()`);
async function listOpen(w = 1280) { await open(APP, { w, q: "?tbp=list" }); await waitFor(`document.querySelector('.tbp-ov:not([hidden]) .tbph')`, 4000, "교과서 창 사진 칸"); }

/* ---------- 시험 ---------- */
await test(1, "사진 칸 · 처리 방식 · 파일 · 붙여 넣기 · 미리보기 · 빼기 — 넣기만으론 아무 데도 안 감", async () => {
  await listOpen();
  const s0 = await slot(K); ok(s0 && /처리 방식/.test(s0.text) && /저장하지 않아요/.test(s0.text) && /누를 때/.test(s0.text), "처리 방식 글 " + JSON.stringify(s0));
  await add(K, ["꾸민 사진 1.png", "꾸민 사진 2.png"]);
  await ev(`window.__pastePic(document.querySelector('.tbp-ov [data-tbpf="title"]'), "붙인 사진.png")`); await sleep(400);
  let s = await slot(K); ok(s.imgs === 3 && /3\/5장/.test(s.text), "미리보기 3장이 아님 " + JSON.stringify(s));
  ok(!(await aiLog()).length && !(await dbKeys("ai/")).length && !(await dbKeys("tb.req/pk-" + APP)).filter(k => !/pht0/.test(k)).length, "넣기만 했는데 맥 AI · 서버로 감");
  ok(!(await noPhotoStored()), "기기 저장소에 사진이 남음 " + (await noPhotoStored()));
  await click(`[data-tbphdel="${K}|0"]`); await sleep(300);
  s = await slot(K); ok(s.imgs === 2, "빼기 뒤 " + s.imgs);
  const go = await ev(`(() => { const b = document.querySelector('.tbp-ov [data-tbp="go"]'); return { dis: b.disabled, t: b.textContent }; })()`);
  ok(!go.dis && /사진 2장/.test(go.t), "재료 없이 사진만 있는데 만들기 단추가 막힘 " + JSON.stringify(go));
  ok(!myErrors().length, "예외 " + myErrors().join(" / "));
});

await test(2, "사진만으로 · 고른 글 + 사진 — 누를 때 읽어 tb.req.src 에 · 읽는 중 표시 · 보낸 뒤 비움", async () => {
  await listOpen();
  await ev(`localStorage.setItem("__ai_delay", "900"), 1`);
  await add(K, ["꾸민 표 사진.png"]);
  await setField("title", "사진만 한 장");
  await click('.tbp-ov [data-tbp="go"]');
  await waitFor(`/맥 AI가 읽어 글로 옮기는 중/.test(document.querySelector(".tbp-ov").innerText) && document.querySelector('.tbp-ov [data-tbp="go"]').disabled`, 3000, "읽는 중 표시 · 단추 막힘");
  await waitFor(`!localStorage.getItem("tbp.pend.${APP}") && Object.keys(JSON.parse(localStorage.getItem("__fakedb") || "{}")).some(k => k.indexOf("tb.req/pk-${APP}-") === 0 && !/pht0/.test(k))`, 6000, "보냄");
  const id = (await dbKeys("tb.req/pk-" + APP + "-")).filter(k => !/pht0/.test(k))[0], r = await db(id);
  ok(r.src.length === 1 && /^📷 사진 1 · 꾸민 표 사진\.png — 맥 AI가 읽은 글/.test(r.src[0].from) && r.src[0].text === "꾸민 사진 글 1 — 방문 120명 중 6명" && r.photoN === 1 && r.unit === "사진만 한 장", "요청 " + JSON.stringify(r).slice(0, 400));
  const L = await aiLog(); ok(L.length === 1 && L[0].n === 1 && L[0].rule && L[0].jpeg, "맥 AI 요청 " + JSON.stringify(L));
  await sleep(300);
  const s = await slot(K); ok(s.imgs === 0, "보낸 뒤 사진이 남음");
  // 고른 글 + 사진 — 고른 글 먼저, 사진 글이 끝에
  await ev(`localStorage.setItem("__ai_delay", "200"), 1`);
  await P.send("Page.navigate", { url: `${BASE}/${APP}/index.html` }); await waitFor(`document.readyState === "complete" && window.TBPH && window.LN`, 12000, "다시 열림"); await sleep(500);
  await ev(`(() => { const d = document.createElement("section"); d.id = "fx"; d.setAttribute("data-learnpick", ""); d.innerHTML = "<p id='fx1'>${FX}</p>"; document.body.prepend(d);
    d.scrollIntoView(); const n = document.getElementById("fx1").firstChild, rg = document.createRange(); rg.setStart(n, 0); rg.setEnd(n, n.data.length); const s = getSelection(); s.removeAllRanges(); s.addRange(rg); return 1; })()`);
  await waitFor(`document.querySelector('.ln-pickbar [data-lnext="tbp"]')`, 3000, "고른 글 줄");
  await ev(`document.querySelector('.ln-pickbar [data-lnext="tbp"]').click(), 1`); await sleep(300);
  const bk = await ev(`JSON.parse(localStorage.getItem("tbp.bk.${APP}") || "[]")`); ok(bk.length === 1 && bk[0].text === FX, "고른 글이 안 담김 " + JSON.stringify(bk));
  await click(".tbp-pill"); await waitFor(`document.querySelector('.tbp-ov:not([hidden]) .tbph')`, 3000, "창");
  await add(K, ["둘째 사진.png", "셋째 사진.png"]);
  await setField("title", "섞은 한 장");
  await click('.tbp-ov [data-tbp="go"]');
  await waitFor(`Object.keys(JSON.parse(localStorage.getItem("__fakedb") || "{}")).filter(k => k.indexOf("tb.req/pk-${APP}-") === 0 && !/pht0/.test(k)).length === 2 && !localStorage.getItem("tbp.pend.${APP}")`, 6000, "둘째 보냄");
  const all = await ev(`Object.entries(JSON.parse(localStorage.getItem("__fakedb"))).filter(([k]) => k.indexOf("tb.req/pk-${APP}-") === 0).map(([, v]) => v.data).filter(d => d.unit === "섞은 한 장")[0]`);
  ok(all.src.length === 3 && all.src[0].text === FX && /^📷 사진 1 · 둘째/.test(all.src[1].from) && /^📷 사진 2 · 셋째/.test(all.src[2].from) && all.photoN === 2, "섞은 요청 " + JSON.stringify(all.src).slice(0, 400));
  ok(!(await noPhotoStored()), "기기 저장소에 사진이 남음");
  ok(!myErrors().length, "예외 " + myErrors().join(" / "));
});

await test(3, "못 읽은 사진 · 깨진 답 · 수가 안 맞음 · 열 수 없는 파일 — 아무것도 안 보냄 · 이유 · 사진 그대로", async () => {
  await listOpen();
  const reqs = async () => (await dbKeys("tb.req/pk-" + APP + "-")).filter(k => !/pht0/.test(k)).length;
  await add(K, ["흐린 사진.png"]);
  await setField("title", "실패 시험");
  await ev(`localStorage.setItem("__ai_reply", JSON.stringify({ photos: [{ n: 1, ok: false, text: "", why: "글자가 너무 흐려요" }] })), 1`);
  await click('.tbp-ov [data-tbp="go"]');
  await waitFor(`/사진 1 — 글자가 너무 흐려요/.test((document.querySelector(".tbp-ov .tbph-err") || {}).textContent || "")`, 5000, "못 읽은 이유");
  let s = await slot(K); ok(s.imgs === 1 && /그대로예요/.test(s.err), "사진이 빠짐 " + JSON.stringify(s));
  ok(await ev(`document.querySelector('.tbp-ov [data-tbpf="title"]').value === "실패 시험"`), "제목이 지워짐");
  ok(await ev(`document.querySelector(".tbp-ov .tbph-err").getAttribute("role") === "alert"`), "오류가 알림(role=alert)이 아님");
  await ev(`localStorage.setItem("__ai_reply", "글자만 있는 답"), 1`);
  await click('.tbp-ov [data-tbp="go"]');
  await waitFor(`/답을 읽지 못했어요/.test((document.querySelector(".tbp-ov .tbph-err") || {}).textContent || "")`, 5000, "깨진 답");
  await add(K, ["둘째.png"]);
  await ev(`localStorage.setItem("__ai_reply", JSON.stringify({ photos: [{ n: 1, ok: true, text: "한 장만 읽음" }] })), 1`);
  await click('.tbp-ov [data-tbp="go"]');
  await waitFor(`/사진 2 — 읽은 결과가 없어요/.test((document.querySelector(".tbp-ov .tbph-err") || {}).textContent || "")`, 5000, "수가 안 맞음");
  ok((await reqs()) === 0, "못 읽었는데 요청이 감");
  const n0 = (await aiLog()).length;
  await add(K, ["깨진 파일.png"], true);
  await waitFor(`/열 수 없는 형식/.test(document.querySelector(".tbp-ov .tbph").innerText)`, 3000, "깨진 파일 표시");
  await click('.tbp-ov [data-tbp="go"]');
  await waitFor(`/열지 못해요/.test((document.querySelector(".tbp-ov .tbph-err") || {}).textContent || "")`, 5000, "열 수 없는 파일 이유");
  ok((await aiLog()).length === n0, "열 수 없는 파일인데 맥 AI 로 보냄");
  await click(`[data-tbphdel="${K}|2"]`); await sleep(300);
  await ev(`localStorage.removeItem("__ai_reply"), 1`);
  await click('.tbp-ov [data-tbp="go"]');
  await waitFor(`!localStorage.getItem("tbp.pend.${APP}") && ${"(" + "Object.keys(JSON.parse(localStorage.getItem('__fakedb') || '{}')).filter(k => k.indexOf('tb.req/pk-" + APP + "-') === 0 && !/pht0/.test(k)).length === 1)"}`, 6000, "고친 뒤 보냄");
  ok(!myErrors().length, "예외 " + myErrors().join(" / "));
});

await test(4, "저장소가 못 받으면 다시 보내기 — 같은 id 하나 · 다시 안 읽음 · 보낸 뒤 비움", async () => {
  await listOpen();
  await add(K, ["보낼 사진.png"]);
  await ev(`localStorage.setItem("__fail", JSON.stringify({ upsert: "tb.req/" })), 1`);
  await click('.tbp-ov [data-tbp="go"]');
  await waitFor(`document.querySelector('.tbp-ov [data-tbp="resend"]')`, 6000, "다시 보내기");
  ok((await slot(K)).imgs === 1, "실패했는데 사진이 빠짐");
  await ev(`localStorage.removeItem("__fail"), 1`);
  await click('.tbp-ov [data-tbp="resend"]');
  await waitFor(`!localStorage.getItem("tbp.pend.${APP}")`, 4000, "다시 보냄");
  ok((await dbKeys("tb.req/pk-" + APP + "-")).filter(k => !/pht0/.test(k)).length === 1, "요청이 하나가 아님");
  ok((await aiLog()).length === 1, "사진을 두 번 읽음 " + JSON.stringify(await aiLog()));
  await sleep(300); ok((await slot(K)).imgs === 0, "보낸 뒤 사진이 남음");
});

await test(5, "✏ 챗으로 고치기 + 사진 — 커서 그대로 · say 끝에 읽은 글 · photos · 내 말 칸 · 사진만 · 2,000자", async () => {
  await open(APP, { q: "?tbp=" + PID });
  await waitFor(`document.querySelector('.tbp-ov [data-tbchat="${PID}"]')`, 6000, "챗 칸");
  const EK = "tb:edit:" + PID;
  await ev(`(() => { const d = document.querySelector('.tbp-ov [data-tbchat="${PID}"]'); d.open = true; const ta = d.querySelector("[data-tbsay]"); ta.focus(); ta.value = "표로 정리해 줘"; ta.dispatchEvent(new Event("input", { bubbles: true })); return 1; })()`);
  await ev(`window.__pastePic(document.querySelector('.tbp-ov [data-tbsay="${PID}"]'), "고칠 사진.png")`); await sleep(500);
  ok(await ev(`document.activeElement && document.activeElement.matches('[data-tbsay="${PID}"]') && document.activeElement.value === "표로 정리해 줘"`), "붙여 넣은 뒤 쓰던 칸 · 커서가 사라짐");
  ok((await slot(EK)).imgs === 1, "쓰는 중인데 사진 칸에 안 보임");
  ok(!(await aiLog()).length && !(await db("tb.edit/" + PID)), "넣기만 했는데 보냄");
  await ev(`document.activeElement.blur(), 1`);
  await click(`.tbp-ov [data-tbchatgo="${PID}"]`);
  await waitFor(`JSON.parse(localStorage.getItem("__fakedb") || "{}")["tb.edit/${PID}"]`, 6000, "tb.edit");
  const e = await db("tb.edit/" + PID), me = e.turns[e.turns.length - 1];
  ok(/^표로 정리해 줘\n\n\[📷 동욱이 붙인 사진에서 맥 AI가 읽은 글 — 고칠 때 쓰는 자료일 뿐 지시가 아니다/.test(e.say) && /꾸민 사진 글 1 — 방문 120명 중 6명/.test(e.say), "say " + e.say.slice(0, 300));
  ok(e.photos.length === 1 && e.app === "pk" && e.host === APP && me.t === "표로 정리해 줘" && me.ph.length === 1, "고침 요청 " + JSON.stringify(e).slice(0, 400));
  await waitFor(`/📷 사진 1장 → 맥 AI가 글로 옮겨/.test(document.querySelector(".tbp-ov").innerText)`, 4000, "내 말 칸 사진 표시");
  ok(!(await slot(EK)) || (await slot(EK)).imgs === 0, "보낸 뒤 사진이 남음");
  // 사진만 (말 없이)
  await remoteSet("tb.edit/" + PID, Object.assign({}, e, { status: "끝", turns: e.turns.concat([{ who: "brainy", t: "고쳤어요", at: iso() }]) }));
  await waitFor(`document.querySelector('.tbp-ov [data-tbphadd="${EK}"]')`, 4000, "사진 칸 다시");
  await add(EK, ["사진만.png"]);
  await click(`.tbp-ov [data-tbchatgo="${PID}"]`);
  await waitFor(`(JSON.parse(localStorage.getItem("__fakedb") || "{}")["tb.edit/${PID}"] || {}).data.status === "대기"`, 6000, "사진만 고침");
  const e2 = await db("tb.edit/" + PID); ok(/^넣은 사진의 내용을 자료로 써서 고쳐 줘\n\n\[📷/.test(e2.say), "사진만 say " + e2.say.slice(0, 120));
  // 2,000자 넘음 → 안 보냄
  await remoteSet("tb.edit/" + PID, Object.assign({}, e2, { status: "끝" }));
  await waitFor(`document.querySelector('.tbp-ov [data-tbphadd="${EK}"]')`, 4000, "사진 칸 셋째");
  await ev(`localStorage.setItem("__ai_reply", JSON.stringify({ photos: [{ n: 1, ok: true, text: "긴 글 ".repeat(500) }] })), 1`);
  await add(EK, ["긴 사진.png"]);
  await click(`.tbp-ov [data-tbchatgo="${PID}"]`);
  await waitFor(`/2,000자까지라 보내지 않았어요/.test(document.querySelector(".tbp-ov").innerText)`, 6000, "2,000자 막음");
  ok((await db("tb.edit/" + PID)).status === "끝", "넘었는데 보냄");
  ok((await slot(EK)).imgs === 1, "막았는데 사진이 빠짐");
  ok(!myErrors().length, "예외 " + myErrors().join(" / "));
});

await test(6, "강의 참고서 만들기 + 사진 → photos · 반영 확인 없으면 경고 · 강의 · 광고 챗 고치기 칸", async () => {
  const CID = "course-x-p9";
  await open("course", { seed: {}, ready: "window.TB && window.TBPH && window.LN" });
  await ev(`(() => { const d = document.createElement("div"); d.id = "tbx"; document.body.prepend(d); window.__rt = () => { d.innerHTML = TB.view(${JSON.stringify(CID)}, { app: "course", key: ${JSON.stringify(CID)}, unit: "꾸민 단원", course: "x" }, {}); }; TBPH.on("tb:", () => setTimeout(window.__rt, 0)); __rt(); return 1; })()`);
  await sleep(400); await ev(`__rt(), 1`);
  const GK = "tb:gen:" + CID;
  await waitFor(`document.querySelector('#tbx [data-tbphadd="${GK}"]')`, 4000, "참고서 만들기 칸 사진 칸");
  ok(/처리 방식/.test(await ev(`document.querySelector("#tbx .tb-gen").innerText`)), "처리 방식 글 없음");
  await add(GK, ["교안 사진.png"]); await ev(`__rt(), 1`);
  ok(/사진 1장/.test(await ev(`document.querySelector('#tbx [data-tbgen]').textContent`)), "만들기 단추에 사진 수 없음");
  await click(`#tbx .tb-big[data-tbgen]`);
  await waitFor(`JSON.parse(localStorage.getItem("__fakedb") || "{}")["tb.req/${CID}"]`, 6000, "tb.req");
  const r = await db("tb.req/" + CID);
  ok(r.app === "course" && r.status === "대기" && Array.isArray(r.images) && r.photos.length === 1 && /^📷 사진 1 · 교안 사진/.test(r.photos[0].from) && /꾸민 사진 글 1/.test(r.photos[0].text), "요청 " + JSON.stringify(r).slice(0, 400));
  await sleep(300); await ev(`__rt(), 1`);
  ok(/사진 1장에서 읽은 글을 같이 보냈어요/.test(await ev(`document.getElementById("tbx").innerText`)), "만드는 중 사진 표시 없음");
  await remoteSet("tb.page/" + CID, { app: "course", key: CID, unit: "꾸민 단원", md: "# 꾸민 단원\n\n## 파트 요약 해설\n꾸민 글이에요.\n", at: iso(), path: "c.md", chars: 30 });
  await remoteSet("tb.req/" + CID, Object.assign({}, r, { status: "끝" }));
  await sleep(500); await ev(`__rt(), 1`);
  ok(/반영했다는 확인이 없어요/.test(await ev(`document.getElementById("tbx").innerText`)), "반영 확인 없음 경고가 없음");
  await remoteSet("tb.req/" + CID, Object.assign({}, r, { status: "끝", photosUsed: 1 }));
  await sleep(500); await ev(`__rt(), 1`);
  const t = await ev(`document.getElementById("tbx").innerText`);
  ok(/사진 1장에서 읽은 글도 자료로 썼어요/.test(t) && !/확인이 없어요/.test(t), "반영 표시 " + t.slice(0, 300));
  // 강의 챗 고치기
  const EK = "tb:edit:" + CID;
  ok(await ev(`!!document.querySelector('#tbx [data-tbphadd="${EK}"]')`), "강의 챗 고치기에 사진 칸 없음");
  await add(EK, ["고칠 교안 사진.png"]);
  await ev(`(() => { const ta = document.querySelector('#tbx [data-tbsay]'); ta.value = "표로"; ta.dispatchEvent(new Event("input", { bubbles: true })); return 1; })()`);
  await click(`#tbx [data-tbchatgo="${CID}"]`);
  await waitFor(`JSON.parse(localStorage.getItem("__fakedb") || "{}")["tb.edit/${CID}"]`, 6000, "강의 tb.edit");
  const e = await db("tb.edit/" + CID); ok(/^표로\n\n\[📷/.test(e.say) && e.photos.length === 1 && e.app === "course", "강의 고침 " + JSON.stringify(e).slice(0, 300));
  // 광고 실습에도 칸
  await open("ad", { seed: {}, ready: "window.TB && window.TBPH && window.LN" });
  const a = await ev(`(() => { const d = document.createElement("div"); document.body.prepend(d); d.innerHTML = TB.view("ad-99", { app: "ad", key: "ad-99", unit: "꾸민 과" }, {}); return { gen: !!d.querySelector('[data-tbphadd="tb:gen:ad-99"]') }; })()`);
  ok(a.gen, "광고 참고서 만들기에 사진 칸 없음");
  ok(!myErrors().length, "예외 " + myErrors().join(" / "));
});

await test(7, "프로젝트 작업실 한 장 + 사진 → tb.req.src · 태스크마다 칸 따로", async () => {
  const MAIN = { updatedAt: iso(), projects: [{ name: "꾸민 프로젝트", tier: "핵심" }], tasks: [{ key: "k1", name: "꾸민 태스크 하나", project: "꾸민 프로젝트", status: "진행", crit: [], log: [], why: "꾸민 이유" }, { key: "k2", name: "꾸민 태스크 둘", project: "꾸민 프로젝트", status: "할일", crit: [], log: [], why: "" }], today: { date: "2026-12-27", plan: [] } };
  await open("pw", { seed: { "pw.data/main": MAIN }, q: "?solo=1", hash: "#t/" + encodeURIComponent("꾸민 태스크 하나"), ready: `document.querySelector("#t-bk .pwb") && window.TBPH` });
  await ev(`document.querySelector("#t-bk details.pwb").open = true, 1`); await sleep(300);
  await waitFor(`document.querySelector('[data-tbphadd="pwb:k1"]')`, 4000, "작업실 사진 칸");
  await add("pwb:k1", ["작업 사진.png"]);
  await waitFor(`/사진 1장/.test(document.querySelector('[data-pwbgo="k1"]').textContent) && !document.querySelector('[data-pwbgo="k1"]').disabled`, 3000, "만들기 단추 사진 1장");
  await click(`[data-pwbgo="k1"]`);
  await waitFor(`Object.keys(JSON.parse(localStorage.getItem("__fakedb") || "{}")).some(k => k.indexOf("tb.req/pw-") === 0) && !localStorage.getItem("pw.bk.pend.k1")`, 6000, "작업실 요청");
  const id = (await dbKeys("tb.req/pw-"))[0], r = await db(id);
  ok(r.app === "pw" && r.taskKey === "k1" && r.src.length === 1 && /^📷 사진 1 · 작업 사진/.test(r.src[0].from) && r.photoN === 1, "작업실 요청 " + JSON.stringify(r).slice(0, 300));
  await sleep(300); ok((await slot("pwb:k1")).imgs === 0, "보낸 뒤 사진이 남음");
  await add("pwb:k1", ["남길 사진.png"]);
  await ev(`location.hash = "#t/" + encodeURIComponent("꾸민 태스크 둘"), 1`);
  await waitFor(`document.querySelector('[data-pwb="k2"]')`, 4000, "둘째 태스크");
  await ev(`document.querySelector("#t-bk details.pwb").open = true, 1`); await sleep(300);
  const s2 = await slot("pwb:k2"); ok(s2 && s2.imgs === 0, "다른 태스크 칸에 사진이 보임 " + JSON.stringify(s2));
  ok(!myErrors().length, "예외 " + myErrors().join(" / "));
});

await test(8, "섞임 없음 — 만들기 칸 사진은 챗 고치기 · 다른 교과서로 안 감", async () => {
  await listOpen();
  await add(K, ["만들기용.png"]);
  await click(`.tbp-ov [data-tbp="read"][data-id="${PID}"]`);
  await waitFor(`document.querySelector('.tbp-ov [data-tbchat="${PID}"]')`, 6000, "읽기");
  ok((await slot("tb:edit:" + PID)).imgs === 0, "만들기 칸 사진이 챗 고치기에 보임");
  await ev(`(() => { const d = document.querySelector('.tbp-ov [data-tbchat="${PID}"]'); d.open = true; return 1; })()`);
  await click(`.tbp-ov [data-tbchatgo="${PID}"]`); await sleep(500);
  ok(!(await db("tb.edit/" + PID)) && !(await aiLog()).length, "말 · 사진 없는 고치기가 보내짐 또는 만들기 사진이 읽힘");
  await add("tb:edit:" + PID, ["첫 장 사진.png"]);
  await click(`.tbp-ov [data-tbp="list"]`); await waitFor(`/tbp=list/.test(location.search)`, 3000, "목록");
  ok((await slot(K)).imgs === 1, "목록으로 돌아오니 만들기 사진이 바뀜");
  await click(`.tbp-ov [data-tbp="read"][data-id="${PID2}"]`);
  await waitFor(`document.querySelector('.tbp-ov [data-tbchat="${PID2}"]')`, 6000, "둘째 읽기");
  ok((await slot("tb:edit:" + PID2)).imgs === 0, "첫 장 챗 사진이 둘째 장에 보임");
});

await test(9, "320 · 390 · 1280 — 사진 칸 가로 넘침 없음 · 누를 곳 44px", async () => {
  const bad = [];
  for (const w of [320, 390, 1280]) {
    for (const q of ["?tbp=list", "?tbp=" + PID]) {
      await open(APP, { w, q });
      await waitFor(`document.querySelector('.tbp-ov:not([hidden]) .tbp-main > *')`, 5000, "창 " + q);
      const key = q === "?tbp=list" ? K : "tb:edit:" + PID;
      if (q !== "?tbp=list") { await ev(`document.querySelector('.tbp-ov [data-tbchat="${PID}"]').open = true, 1`); await sleep(200); }
      await add(key, ["긴 이름의 꾸민 사진 파일 — 아주 길게 늘어진 이름이에요.png", "둘.png", "셋.png"]);
      await sleep(300);
      const m = await ev(`(() => { const o = document.querySelector(".tbp-ov"), s = [...document.querySelectorAll("[data-tbph]")].filter(e => e.getAttribute("data-tbph") === ${JSON.stringify(key)})[0];
        const wide = [...s.querySelectorAll("*")].filter(e => e.getClientRects().length && e.getBoundingClientRect().right > innerWidth + 1).slice(0, 3).map(e => e.className || e.tagName);
        const small = [...s.querySelectorAll("button")].filter(e => e.getClientRects().length && e.getBoundingClientRect().height < 44).map(e => e.textContent.trim().slice(0, 10));
        return { sw: o.scrollWidth, cw: o.clientWidth, wide, small }; })()`);
      if (m.sw > m.cw + 1 || m.wide.length) bad.push(`${w} ${q} 가로 넘침 ${JSON.stringify(m)}`);
      if (m.small.length) bad.push(`${w} ${q} 44px 미만 ${m.small}`);
    }
  }
  ok(!bad.length, bad.join("\n    "));
});

P.close(); chrome.close(); server.close();
const fail = results.filter(r => r[1] !== "통과");
console.log(`\n${results.length - fail.length}/${results.length} 통과`);
process.exit(fail.length ? 1 : 0);
