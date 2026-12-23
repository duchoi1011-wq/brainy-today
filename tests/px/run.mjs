#!/usr/bin/env node
/* ✨ 고른 글 바꿔 보기(src/pick-rewrite.js) 회귀 확인 — 실제로 조립한 앱(course/index.html · ad/index.html)을 머리 없는 Chrome 으로 연다.
   서버(Supabase)와 맥 AI 만 가짜(tests/px/fake-supabase.js)로 바꾸고, 앱 · 받침 shim.js · 고른 글 줄(learn-note.js)은 그대로 돈다.
   바깥 연결 없음(글꼴 · CDN 은 막음) · 돈 드는 호출 없음.
   돌리기: python3 build.py && node tests/px/run.mjs        (한 가지만: node tests/px/run.mjs 1)
   검수 1 자리 열쇠(강의 · 장) · 2 읽던 위치(창 · 안쪽 칸 · 탭 · 바로 새로고침) · 3 같은 문장 · 같은 낱말 · 겹침 · 4 저장/지우기 실패 되돌림 · 늦은 답 */
import http from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "./cdp.mjs";
import { SEED, REPEAT, WORD } from "./fixtures.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const FAKE = readFileSync(join(HERE, "fake-supabase.js"), "utf8");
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
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = ${JSON.stringify(SEED)}; window.confirm = function () { return !localStorage.getItem("__noconfirm"); };` });
await P.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });

const ev = (x) => P.evaluate(x);
async function waitFor(expr, ms = 8000, what = expr) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`)) return; } catch (e) {} await sleep(100); }
  throw new Error("기다려도 안 됨: " + what);
}
async function go(path, { fresh = false } = {}) {
  if (fresh) { await P.send("Page.navigate", { url: BASE + "/course/index.html" }); await sleep(300); await ev("localStorage.clear(), sessionStorage.clear(), true"); }
  await P.send("Page.navigate", { url: BASE + path }); await sleep(200);
}
async function reload() { await P.send("Page.reload", { ignoreCache: false }); await sleep(200); }
/* 진짜 고르기 — n 번째로 나오는 글(text)을 Range 로 고르고 selectionchange 를 기다린 뒤 고른 글 줄의 단추를 누른다 */
async function pick(text, nth = 0, scope = ".tb-doc") {
  return ev(`(() => {
    const root = document.querySelector(${JSON.stringify(scope)}); if (!root) return "no-root";
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n, k = 0;
    while ((n = tw.nextNode())) { let i = -1, from = 0; while ((i = n.nodeValue.indexOf(${JSON.stringify(text)}, from)) >= 0) {
      if (n.parentElement.closest(".px-new")) { from = i + 1; continue; }
      if (k++ === ${nth}) { const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + ${JSON.stringify(text)}.length); n.parentElement.scrollIntoView({ block: "center" }); const s = getSelection(); s.removeAllRanges(); s.addRange(r); return "ok"; }
      from = i + 1; } }
    return "not-found";
  })()`);
}
async function pickAndAsk(text, nth, kind = "easy", scope) {
  const r = await pick(text, nth, scope); if (r !== "ok") throw new Error("고르기 실패 " + r);
  await waitFor(`document.querySelector('.ln-pickbar') && !document.querySelector('.ln-pickbar').hidden && document.querySelector('[data-lnext="px-${kind}"]')`, 3000, "고른 글 줄");
  await ev(`document.querySelector('[data-lnext="px-${kind}"]').click(), true`);
}
const toastText = () => ev(`[...document.querySelectorAll('.ln-toast,#toast,[role=status]')].map(x => x.textContent).join(" | ")`);
const pxDocs = () => ev(`Object.entries(window.__fakeDocs()).filter(([p]) => p.startsWith("px.edit/")).map(([p, v]) => ({ p, ...v.data }))`);
async function createEasy(text, nth, scope) {
  await pickAndAsk(text, nth, "easy", scope);
  await waitFor(`document.querySelector('dialog.px-dlg [data-pxgo]')`, 3000, "만들기 창");
  await ev(`document.querySelector('dialog.px-dlg [data-pxgo]').click(), true`);
}
const results = [];
async function test(no, name, fn) {
  if (ONLY && ONLY !== String(no)) return;
  const t0 = Date.now(); logs.length = 0;
  try { await fn(); results.push([no, name, "통과", Date.now() - t0]); console.log(`✓ ${no}. ${name}`); }
  catch (e) { results.push([no, name, "실패: " + e.message, Date.now() - t0]); console.log(`✗ ${no}. ${name}\n   ${e.message}${logs.length ? "\n   콘솔: " + logs.slice(0, 5).join(" / ") : ""}`); }
}
const ok = (c, m) => { if (!c) throw new Error(m); };
const key = () => ev("window.PX && PX.page ? PX.page() : null");   // 옛 판(51ab4d4)에는 없다 — 그때는 동작만 본다
const okKey = async (want, m) => { const k = await key(); if (k !== null) ok(want instanceof RegExp ? want.test(k) : k === want, m + ": " + k); };
const openCourseBook = async (hash = "#book/0", fresh = true, cid = "cA") => {
  await go("/course/index.html", { fresh });
  await ev(`localStorage.setItem("cr.cid", ${JSON.stringify(cid)}), localStorage.setItem("__ai_delay", "300"), true`);
  await go("/course/index.html" + hash);
  await waitFor(`document.querySelector('.tb-doc') && window.PX && PX.apply && (!PX.page || PX.page())`, 10000, "참고서 화면");
};

/* ── 1. 자리 열쇠: 강의를 바꾸면 #book/0 이 같아도 다른 강의 문장은 그대로 · #book 과 #book/0 은 같은 곳 ── */
await test(1, "강의·장 식별자 — 다른 강의 같은 주소엔 안 바뀌고, 기본 주소와 명시 주소는 같다", async () => {
  await openCourseBook("#book/0");
  await okKey(/^course:cA\|book:p1$/, "열쇠가 강의·장이 아님");
  await createEasy("1번째 문단입니다", 0);
  await waitFor(`document.querySelector('.px-new [data-pxsave]')`, 6000, "초안");
  await ev(`document.querySelector('.px-new [data-pxsave]').click(), true`);
  await waitFor(`!document.querySelector('.px-new [data-pxsave]')`, 3000, "저장");
  await sleep(400);
  const d = await pxDocs(); ok(d.length === 1 && d[0].status === "저장", "저장 문서: " + JSON.stringify(d.map(x => [x.pk, x.status])));
  // 강의나 로 바꾸기 — 같은 #book/0, 같은 글
  await ev(`document.querySelector('[data-course="cB"]').click(), true`); await sleep(600);
  await okKey("course:cB|book:p1", "강의를 바꿨는데 열쇠가 그대로");
  await waitFor(`document.querySelector('.tb-doc')`, 5000, "강의나 참고서 — " + (await ev(`location.hash + " " + (document.querySelector('main') || document.body).innerText.slice(0, 300)`)));
  await sleep(500);
  ok(!(await ev(`document.querySelector('.px-new')`)), "다른 강의(같은 #book/0)에서 바뀐 글이 보임");
  // 다른 장(#book/1)도 안 보임
  await ev(`document.querySelector('[data-course="cA"]').click(), true`); await sleep(300); await go("/course/index.html#book/1"); await waitFor(`document.querySelector(".tb-doc")`, 8000, "가 2장"); await sleep(500);
  await okKey("course:cA|book:p2", "장 열쇠가 다름");
  ok(!(await ev(`document.querySelector('.px-new')`)), "다른 장에 보임");
  // 기본 주소 #book = 지금 장(0) → 보여야 함
  await go("/course/index.html#book"); await waitFor(`document.querySelector('.tb-doc') && document.querySelector('.px-new')`, 8000, "#book 에서 바뀐 글");
  await okKey("course:cA|book:p1", "#book 과 #book/0 열쇠가 다름");
});

/* ── 3. 같은 문장 · 같은 낱말 · 겹침 ── */
await test(3, "같은 문장 두 번째를 골라도 두 번째에 · 같은 낱말 다른 자리는 허용 · 실제로 겹칠 때만 막음", async () => {
  await openCourseBook("#book/0");
  await createEasy(REPEAT, 1);   // 두 번째 반복 문장
  await waitFor(`document.querySelector('.px-orig')`, 4000, "끼움");
  const which = () => ev(`(() => { const o = document.querySelector('.px-orig'); const all = [...document.querySelectorAll('.tb-doc p')].filter(p => p.textContent.includes(${JSON.stringify(REPEAT)})); return all.findIndex(p => p.contains(o)); })()`);
  ok((await which()) === 1, "두 번째가 아니라 " + (await which()) + " 번째에 끼움");
  await waitFor(`document.querySelector('.px-new [data-pxsave]')`, 6000, "초안");
  await reload(); await waitFor(`document.querySelector('.px-orig')`, 8000, "새로고침 뒤 끼움");
  ok((await which()) === 1, "새로고침 뒤 첫 번째로 옮겨감");
  // 같은 낱말 — 첫 자리 바꾸고 두 번째 자리도 고를 수 있어야
  await createEasy(WORD, 0);
  await waitFor(`document.querySelectorAll('.px-new').length === 2`, 4000, "낱말 첫 자리");
  await pickAndAsk(WORD, 1);   // 두 번째 자리 (첫 자리는 이미 바꾼 원문 — 만드는 중이라 밑줄로 보인다)
  const opened = await ev(`!!document.querySelector('dialog.px-dlg [data-pxgo]')`);
  ok(opened, "다른 자리의 같은 낱말을 막음 — " + (await toastText()));
  await ev(`document.querySelector('dialog.px-dlg [data-pxgo]').click(), true`);
  await waitFor(`document.querySelectorAll('.px-new').length === 3`, 4000, "낱말 두 번째 자리");
  const wordSpots = await ev(`[...document.querySelectorAll('.px-orig')].map(o => o.textContent).filter(t => t.includes(${JSON.stringify(WORD)})).length`);
  ok(wordSpots === 2, "같은 낱말 두 자리 모두 바꿔야 하는데 " + wordSpots);
  // 실제 겹침 — 원문 보기로 펼친 뒤, 바꾼 원문을 걸쳐 고르면 막는다
  await waitFor(`!document.querySelector('.px-busy')`, 6000, "다 만들기");
  const id = await ev(`document.querySelector('.px-orig').dataset.px`);
  await ev(`document.querySelector('.px-new[data-px="${id}"] [data-pxview]').click(), true`); await sleep(300);
  await ev(`(() => { const o = document.querySelector('.px-orig[data-px="${id}"]'); const p = o.closest('p'); const r = document.createRange(); r.setStart(p.firstChild.nodeType === 3 ? p.firstChild : o.firstChild, 0); r.setEnd(p.lastChild, p.lastChild.nodeValue ? p.lastChild.nodeValue.length : p.lastChild.childNodes.length); const s = getSelection(); s.removeAllRanges(); s.addRange(r); return true; })()`);
  await waitFor(`document.querySelector('[data-lnext="px-easy"]') && !document.querySelector('.ln-pickbar').hidden`, 3000, "고른 글 줄");
  await ev(`document.querySelector('[data-lnext="px-easy"]').click(), true`); await sleep(200);
  ok(!(await ev(`!!document.querySelector('dialog.px-dlg')`)), "겹치는 고르기를 막지 않음");
  ok(/겹쳐요/.test(await toastText()), "겹침 안내가 없음");
});

/* ── 4. 저장 · 지우기 실패 되돌림 · 늦은 답 ── */
await test(4, "저장 실패 → 초안으로 되돌림 · 지우기 실패 → 그대로 · 지운 뒤 늦은 답 · 다른 기기 지움이 살아나지 않음", async () => {
  await openCourseBook("#book/0");
  const before = await ev(`JSON.stringify(Object.fromEntries(Object.entries(window.__fakeDocs()).filter(([p]) => !p.startsWith("px.edit/") && !p.startsWith("ai")).map(([p, v]) => [p, v.data])))`);
  await createEasy("2번째 문단입니다", 0);
  await waitFor(`document.querySelector('.px-new [data-pxsave]')`, 6000, "초안");
  // 저장 실패
  await ev(`localStorage.setItem("__fail", JSON.stringify({ upsert: "px.edit/" })), true`);
  await ev(`document.querySelector('.px-new [data-pxsave]').click(), true`); await sleep(500);
  ok(await ev(`!!document.querySelector('.px-new [data-pxsave]')`), "저장 실패인데 저장됨으로 보임");
  let d = await pxDocs(); ok(d.length === 1 && d[0].status === "초안", "서버 문서가 초안이 아님: " + JSON.stringify(d.map(x => x.status)));
  const local = await ev(`claude.use("db").then(db => db.doc("px.edit/${d[0].p.slice(8)}").get()).then(s => s.data().status)`);
  ok(local === "초안", "이 기기 사본이 되돌아가지 않음: " + local);
  // 지우기 실패
  await ev(`localStorage.setItem("__fail", JSON.stringify({ delete: "px.edit/" })), true`);
  await ev(`document.querySelector('.px-new [data-pxdel]').click(), true`); await sleep(500);
  ok(await ev(`!!document.querySelector('.px-new')`), "지우기 실패인데 사라짐");
  ok((await pxDocs()).length === 1, "서버 문서가 사라짐");
  await ev(`localStorage.removeItem("__fail"), true`);
  // 만드는 중에 지우기 → 늦은 답이 다시 살리지 않음
  await ev(`localStorage.setItem("__ai_delay", "1500"), true`);
  await createEasy("4번째 문단입니다", 0);
  await waitFor(`document.querySelector('.px-busy [data-pxdel]')`, 3000, "만드는 중");
  await sleep(300);
  await ev(`document.querySelector('.px-busy [data-pxdel]').click(), true`);
  await sleep(2500);
  d = await pxDocs(); ok(d.length === 1, "지운 뒤 늦은 답이 문서를 살림: " + d.length);
  ok((await ev(`document.querySelectorAll('.px-new').length`)) === 1, "지운 칸이 다시 보임");
  // 답(초안 저장)이 서버로 가는 중에 지우기 — 지우기가 마지막이어야
  await ev(`localStorage.setItem("__ai_delay", "200"), true`);
  await createEasy("6번째 문단입니다", 0);
  await waitFor(`document.querySelectorAll('.px-new').length === 2`, 3000);
  await ev(`localStorage.setItem("__lat", "900"), true`);
  await waitFor(`document.querySelector('.px-new.px-draft [data-pxdel]')`, 5000, "초안(서버로 가는 중)");
  await ev(`document.querySelector('.px-new.px-draft [data-pxdel]').click(), true`);
  await sleep(3000); await ev(`localStorage.setItem("__lat", "15"), true`);
  d = await pxDocs(); ok(d.length === 1, "늦게 닿은 저장이 지운 문서를 살림: " + d.length);
  await ev(`localStorage.setItem("__ai_delay", "1500"), true`);
  // 다른 기기에서 지움 — 만드는 중에 서버에서 사라지면, 답이 와도 살리지 않음
  await createEasy("5번째 문단입니다", 0);
  await waitFor(`document.querySelectorAll('.px-new').length === 2`, 3000);
  await sleep(200);
  const did = (await pxDocs()).find(x => x.status === "만드는 중");
  ok(did, "만드는 중 문서가 없음");
  await ev(`window.__fakeRemoteDelete(${JSON.stringify(did.p)}), true`);
  await sleep(2500);
  ok(!(await pxDocs()).some(x => x.p === did.p), "다른 기기에서 지운 문서가 늦은 답으로 살아남");
  ok((await ev(`document.querySelectorAll('.px-new').length`)) === 1, "다른 기기에서 지운 칸이 보임");
  const after = await ev(`JSON.stringify(Object.fromEntries(Object.entries(window.__fakeDocs()).filter(([p]) => !p.startsWith("px.edit/") && !p.startsWith("ai")).map(([p, v]) => [p, v.data])))`);
  ok(before === after, "바꿔 보기 말고 다른 문서(대화 · 사용자 자료)가 바뀜");
});

/* ── 2. 읽던 위치 — 창 · 안쪽 칸 따로, 곧바로 새로고침, 탭 ── */
await test(2, "강의 실습: 창 스크롤과 대화 칸(.wt-msgs) 스크롤을 따로 저장 · 곧바로 새로고침해도 돌아옴", async () => {
  await openCourseBook("#book/0");
  await waitFor(`document.querySelector('#wt .wt-msgs') && document.querySelector('#wt .wt-msgs').scrollHeight > document.querySelector('#wt .wt-msgs').clientHeight + 100`, 8000, "대화 칸 스크롤");
  await sleep(1500);
  await ev(`(() => { const p = [...document.querySelectorAll('.tb-doc p')].find(x => x.textContent.startsWith("20번째 문단")); window.scrollTo(0, p.getBoundingClientRect().top + scrollY - 200); return true; })()`);
  await ev(`(() => { const m = document.querySelector('#wt .wt-msgs'); m.scrollTop = Math.round(m.scrollHeight * 0.3); return true; })()`);
  await sleep(60);   // 0.4초 기다리지 않고 곧바로
  const want = await ev(`({ top: [...document.querySelectorAll('.tb-doc p')].find(x => x.textContent.startsWith("20번째 문단")).getBoundingClientRect().top, m: document.querySelector('#wt .wt-msgs').scrollTop })`);
  await reload();
  await waitFor(`document.querySelector('.tb-doc') && document.querySelector('#wt .wt-msgs') && document.querySelector('#wt .wt-msgs').scrollHeight > 600`, 8000);
  await sleep(3000);
  const got = await ev(`({ top: [...document.querySelectorAll('.tb-doc p')].find(x => x.textContent.startsWith("20번째 문단")).getBoundingClientRect().top, m: document.querySelector('#wt .wt-msgs').scrollTop })`);
  ok(Math.abs(got.top - want.top) < 12, `창 위치가 다름 ${want.top} → ${got.top}`);
  ok(Math.abs(got.m - want.m) < 40, `대화 칸 위치가 다름 ${want.m} → ${got.m}`);
});

await test(5, "광고 실습: 작업실 「교과서」 탭(.adbk) 열림 · 안쪽 스크롤 · 창 스크롤 복원, 과 번호 열쇠", async () => {
  await go("/ad/index.html", { fresh: true });
  await go("/ad/index.html#book/1-1");
  await waitFor(`window.PX && PX.apply && document.querySelector('#wt .adbk')`, 10000, "광고 작업실");
  await okKey("ad|book:1-1", "열쇠");
  await ev(`document.querySelector('#wt [data-wt-tab="book"]').click(), true`);
  await waitFor(`document.querySelector('#wt').dataset.tab === "book" && document.querySelector('#wt .adbk').scrollHeight > document.querySelector('#wt .adbk').clientHeight + 200`, 5000, "교과서 칸 스크롤");
  await ev(`(() => { const b = document.querySelector('#wt .adbk'); b.scrollTop = Math.round((b.scrollHeight - b.clientHeight) * 0.6); return true; })()`);
  await sleep(60);
  const want = await ev(`document.querySelector('#wt .adbk').scrollTop`);
  await reload();
  await waitFor(`document.querySelector('#wt .adbk')`, 10000);
  await sleep(3000);
  const got = await ev(`({ tab: document.querySelector('#wt').dataset.tab, y: document.querySelector('#wt .adbk').scrollTop })`);
  ok(got.tab === "book", "교과서 탭이 열리지 않음: " + got.tab);
  ok(Math.abs(got.y - want) < 40, `교과서 칸 위치 ${want} → ${got.y}`);
  // #book 만 열어도 지금 과(1-1, 저장된 과)와 같은 열쇠
  await go("/ad/index.html#book"); await sleep(800);
  await okKey("ad|book:1-1", "#book 열쇠가 다름");
});

/* ── 6 · 7. 이미 쉬운 말로 만든 칸 안에서 일부만 다시 쉽게 (2026-12-19) ── */
const WHOLE = "첫째 쉬운 문단입니다. **굵은 글** 이 들어 있어요.\n\n- 목록 하나\n- 목록 **둘**\n\n셋째 문단입니다. 같은 문구 반복입니다. 같은 문구 반복입니다.\n\n마지막 문단입니다.";
/* 맥 AI 가짜 — 칸 일부 요청(입력에 "before" 가 있음)은 window.__SUB() 가 정한 글(「bad」면 JSON 아님), 통째 요청은 WHOLE */
const setReply = () => ev(`window.__AI_REPLY = function (req) { var i = String(req.input || ""); if (i.indexOf('"before":') >= 0) { var f = window.__SUB && window.__SUB(i); return f === "bad" ? "JSON 이 아닌 답" : JSON.stringify({ text: f || "기본으로 다시 쓴 부분" }); } return JSON.stringify({ text: ${JSON.stringify(WHOLE)} }); }, true`);
/* 칸 안(.px-new .px-body)에서 고르기 — {block: 줄 번호}는 그 줄 안 전체(요소 끝점 · 굵은 글 걸침) · {text, nth}는 그 글을 nth 번째로 */
async function pickCard(spec) {
  return ev(`(() => {
    const body = document.querySelector('.px-new .px-body'); if (!body) return "no-body";
    const spec = ${JSON.stringify(spec)}, r = document.createRange();
    if (spec.block != null) { const el = body.querySelector('[data-pxl="' + spec.block + '"]'); if (!el) return "no-block"; r.selectNodeContents(el); }
    else { const tw = document.createTreeWalker(body, NodeFilter.SHOW_TEXT); let n, k = 0, hit = false;
      while (!hit && (n = tw.nextNode())) { let i = -1, from = 0; while ((i = n.nodeValue.indexOf(spec.text, from)) >= 0) { if (k++ === (spec.nth || 0)) { r.setStart(n, i); r.setEnd(n, i + spec.text.length); hit = true; break; } from = i + 1; } }
      if (!hit) return "not-found"; }
    (r.startContainer.nodeType === 1 ? r.startContainer : r.startContainer.parentElement).scrollIntoView({ block: "center" });
    const s = getSelection(); s.removeAllRanges(); s.addRange(r); return "ok";
  })()`);
}
async function waitDoc(pred, ms = 8000, what = "") {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { const d = await pxDocs(); if (d.length && pred(d[0])) return d[0]; await sleep(100); }
  throw new Error("문서가 기대대로 안 바뀜: " + what);
}
/* 칸 안 글을 골라 ✨ 쉬운 말로 → 「다시 쉽게 만들기」. reply = 맥 AI 가짜가 돌려줄 글 */
async function subRun(spec, reply, delay = 300, say = "") {
  await ev(`window.__SUB = function () { return ${JSON.stringify(reply)}; }, localStorage.setItem("__ai_delay", ${JSON.stringify(String(delay))}), true`);
  const r = await pickCard(spec); if (r !== "ok") throw new Error("칸 안 고르기 실패 " + r);
  await waitFor(`document.querySelector('.ln-pickbar') && !document.querySelector('.ln-pickbar').hidden && document.querySelector('[data-lnext="px-easy"]')`, 3000, "고른 글 줄");
  await ev(`document.querySelector('[data-lnext="px-easy"]').click(), true`);
  await waitFor(`document.querySelector('dialog.px-dlg [data-pxsubgo]')`, 3000, "일부만 다시 쉽게 창 — " + (await toastText()));
  if (say) await ev(`document.querySelector('dialog.px-dlg [data-pxsay]').value = ${JSON.stringify(say)}, true`);
  await ev(`document.querySelector('dialog.px-dlg [data-pxsubgo]').click(), true`);
}
const toastHas = (re) => waitFor(`${re}.test([...document.querySelectorAll('.ln-toast,#toast,[role=status]')].map(x => x.textContent).join(" "))`, 6000, "안내 " + re);

await test(6, "쉬운 말 칸 안 일부만 다시 쉽게 — 굵은 글 문단 · 앞뒤 서식 · 원문 유지 · 같은 문구 구분 · 실패 · 늦은 답 · 멈춤 · 되돌리기", async () => {
  await openCourseBook("#book/0");
  await setReply();
  await createEasy("2번째 문단입니다", 0);
  await waitFor(`document.querySelector('.px-new [data-pxsave]')`, 6000, "초안");
  await ev(`document.querySelector('.px-new [data-pxsave]').click(), true`);
  const d0 = await waitDoc(x => x.status === "저장" && x.out && x.out.text === WHOLE, 6000, "처음 칸 저장");
  const { p: path, ...data0 } = d0;
  // 앞서 「다시 만들기」가 실패해 예전 본문(오류 + 예전 글)이 보이는 칸
  await ev(`window.__fakeRemoteSet(${JSON.stringify(path)}, ${JSON.stringify({ ...data0, status: "오류", err: "가짜 실패", upd: new Date().toISOString() })}), true`);
  await waitFor(`document.querySelector('.px-new .px-err') && document.querySelector('.px-new .px-body p b')`, 4000, "오류 칸 + 예전 본문");
  // A. 굵은 글이 든 첫 문단을 통째로 골라 그 부분만 다시 쉽게 — 처리 중에는 그 글자만 표시
  const A = "첫 문단을 아주 쉽게 다시 썼어요. **굵게 유지**";
  await subRun({ block: 0 }, A, 900);
  await waitFor(`document.querySelector('.px-new .px-subwait') && document.querySelector('.px-new mark.px-sub')`, 3000, "처리 중 표시");
  const marked = await ev(`[...document.querySelectorAll('.px-new mark.px-sub')].map(m => m.textContent).join("")`);
  ok(marked === "첫째 쉬운 문단입니다. 굵은 글 이 들어 있어요.", "표시된 글이 고른 문단과 다름: " + marked);
  ok(await ev(`document.querySelector('.px-new .px-body p:last-child').textContent === "마지막 문단입니다."`), "고르지 않은 문단이 처리 중에 바뀜");
  const a = await waitDoc(x => x.out && x.out.text !== WHOLE, 6000, "A 저장");
  const afterA = A + WHOLE.slice(WHOLE.indexOf("\n\n"));
  ok(a.out.text === afterA, "A 결과가 고른 부분만 바뀐 글이 아님: " + JSON.stringify(a.out.text));
  ok(a.status === "저장" && !a.err, "A 뒤 상태: " + a.status + " / " + a.err);
  ok(a.orig === d0.orig && a.quote === d0.quote && a.pre === d0.pre && a.suf === d0.suf && a.pk === d0.pk && a.kind === "easy", "처음 원문 · 자리 표지가 바뀜");
  ok(a.undo && a.undo.text === WHOLE, "되돌리기용 전 글이 없음");
  await waitFor(`!document.querySelector('.px-new .px-subwait') && document.querySelector('.px-new .px-body p b') && /굵게 유지/.test(document.querySelector('.px-new .px-body p b').textContent) && !document.querySelector('.px-new .px-err')`, 4000, "A 뒤 화면(굵은 글 · 오류 안내 사라짐)");
  ok(await ev(`!!document.querySelector('.px-orig[data-px]')`), "처음 원문 자리가 사라짐");
  // B. 같은 문구가 두 번 — 두 번째만
  const B2 = "두 번째만 바뀐 문구입니다.";
  await subRun({ text: "같은 문구 반복입니다.", nth: 1 }, B2);
  const b = await waitDoc(x => x.out && x.out.text !== afterA, 6000, "B 저장");
  const k = afterA.lastIndexOf("같은 문구 반복입니다.");
  ok(b.out.text === afterA.slice(0, k) + B2 + afterA.slice(k + "같은 문구 반복입니다.".length), "두 번째 문구만 바뀌지 않음: " + JSON.stringify(b.out.text));
  ok(b.out.text.indexOf("같은 문구 반복입니다.") > 0, "첫 번째 문구가 사라짐");
  // C. 목록 한 줄 — 목록 모양 · 앞뒤 줄 그대로 / 연속으로 한 번 더(두 번째 되돌리기는 한 단계)
  await subRun({ block: 3 }, "새 항목");
  const c = await waitDoc(x => x.out && x.out.text.split("\n")[3] === "- 새 항목", 6000, "C 저장");
  ok(c.out.text.split("\n").filter((_, i) => i !== 3).join("\n") === b.out.text.split("\n").filter((_, i) => i !== 3).join("\n"), "목록 줄 밖이 바뀜");
  await waitFor(`document.querySelectorAll('.px-new .px-body li').length === 2 && !document.querySelector('.px-new .px-subwait')`, 3000, "C 뒤 화면");
  // D. 되돌리기 — 직전 한 단계
  await ev(`document.querySelector('.px-new [data-pxundo]').click(), true`);
  const dd = await waitDoc(x => x.out && x.out.text === b.out.text, 6000, "되돌리기");
  ok(!dd.undo, "되돌린 뒤에도 되돌리기가 남음");
  // E. AI 답이 JSON 이 아님 — 칸 그대로 · 표시 사라짐 · 안내
  await subRun({ block: 7 }, "bad");
  await toastHas(/다시 쓰지 못했어요/);
  await waitFor(`!document.querySelector('.px-new .px-subwait') && !document.querySelector('.px-new mark.px-sub')`, 3000, "실패 뒤 표시 정리");
  ok((await pxDocs())[0].out.text === b.out.text, "실패했는데 칸이 바뀜");
  // F. 늦은 답 — 기다리는 사이 다른 기기가 칸을 고침 → 늦게 온 답은 버림
  await subRun({ block: 7 }, "늦게 온 답", 1500);
  await waitFor(`document.querySelector('.px-new .px-subwait')`, 2000, "F 처리 중");
  const other = "다른 기기에서 고친 글입니다.";
  await ev(`window.__fakeRemoteSet(${JSON.stringify(path)}, ${JSON.stringify({ ...data0, status: "저장", err: "", out: { text: other }, upd: new Date().toISOString() })}), true`);
  await toastHas(/그사이 이 칸이 바뀌어/);
  ok((await pxDocs())[0].out.text === other, "늦은 답이 다른 기기의 고침을 덮음: " + (await pxDocs())[0].out.text);
  // G. 멈추기 — 칸 그대로, 뒤늦게 답이 와도 안 끼움
  await subRun({ block: 0 }, "멈춘 뒤에 온 답", 1500);
  await waitFor(`document.querySelector('.px-new [data-pxsubstop]')`, 2000, "멈추기 단추");
  await ev(`document.querySelector('.px-new [data-pxsubstop]').click(), true`);
  await sleep(2200);
  ok((await pxDocs())[0].out.text === other, "멈춘 뒤 늦은 답이 끼워짐");
  ok(!(await ev(`document.querySelector('.px-new .px-subwait') || document.querySelector('.px-new mark.px-sub')`)), "멈춘 뒤 표시가 남음");
  // H. 새로고침해도 저장돼 있음
  await ev(`localStorage.setItem("__ai_delay", "300"), true`);
  await reload(); await waitFor(`document.querySelector('.px-new .px-body')`, 8000, "새로고침 뒤 칸");
  ok((await ev(`document.querySelector('.px-new .px-body').textContent`)).includes(other), "새로고침 뒤 칸 글이 다름");
});

await test(7, "광고 실습 교과서 칸 안에서도 일부만 다시 쉽게(공통 부품)", async () => {
  await go("/ad/index.html", { fresh: true });
  await go("/ad/index.html#book/1-1");
  await waitFor(`window.PX && PX.apply && document.querySelector('#wt .adbk') && PX.page && PX.page()`, 10000, "광고 작업실");
  await ev(`localStorage.setItem("__ai_delay", "300"), document.querySelector('#wt [data-wt-tab="book"]').click(), true`);
  await setReply();
  await createEasy("1-1 과 한눈에 3번 줄", 0, "#wt .adbk");
  await waitFor(`document.querySelector('.px-new [data-pxsave]')`, 6000, "광고 초안");
  await ev(`document.querySelector('.px-new [data-pxsave]').click(), true`);
  await waitDoc(x => x.status === "저장" && x.out && x.out.text === WHOLE, 6000, "광고 칸 저장");
  await subRun({ block: 0 }, "광고 칸 첫 문단만 쉽게");
  const a = await waitDoc(x => x.out && x.out.text !== WHOLE, 6000, "광고 일부 저장");
  ok(a.out.text === "광고 칸 첫 문단만 쉽게" + WHOLE.slice(WHOLE.indexOf("\n\n")), "광고에서 고른 부분만 바뀌지 않음: " + JSON.stringify(a.out.text));
  ok(a.status === "저장" && a.undo && a.undo.text === WHOLE && a.app === "ad", "광고 칸 상태: " + a.status);
});

/* ── 8. 바꾼 칸이 기존 틀(용어/설명 줄 · 표 · 목록)을 깨지 않음 — 2026-12-24 동욱 「기존 문서의 형식을 유지하도록」 ── */
const TERMS = [["비즈니스 포트폴리오", "메타에서 사업 자산을 묶어 두는 자리"], ["광고 계정", "광고비를 쓰고 관리하는 자리"], ["캠페인", "광고 한 묶음"], ["픽셀", "페이지 안 행동을 알리는 코드"]];
const STRUCT = () => `<div id="st-wrap"><section class="ln-gloss"><dl class="ln-gl">${TERMS.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join("")}</dl></section>` +
  `<table id="st-tb"><thead><tr><th>용어</th><th>뜻</th></tr></thead><tbody>${TERMS.map(([t, d]) => `<tr><td>${t}</td><td>${d}</td></tr>`).join("")}</tbody></table>` +
  `<ul id="st-ul"><li>첫째 항목 글입니다</li><li>둘째 항목 글입니다</li><li>셋째 항목 글입니다</li></ul></div>`;
const injectStruct = () => ev(`(() => { const old = document.getElementById("st-wrap"); if (old) old.remove(); const d = document.querySelector(".tb-doc"); d.insertAdjacentHTML("beforeend", ${JSON.stringify(STRUCT())}); return true; })()`);
async function pickBetween(a, b) {   // a 칸의 첫 글자부터 b 칸의 끝 글자까지 고르고 「쉬운 말로」
  const r = await ev(`(() => {
    const A = document.querySelector(${JSON.stringify(a)}), B = document.querySelector(${JSON.stringify(b)}); if (!A || !B) return "no-el";
    const first = (el) => { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); return w.nextNode(); }, last = (el) => { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n, l; while ((n = w.nextNode())) l = n; return l; };
    const f = first(A), l = last(B), r = document.createRange(); r.setStart(f, 0); r.setEnd(l, l.nodeValue.length);
    A.scrollIntoView({ block: "center" }); const s = getSelection(); s.removeAllRanges(); s.addRange(r); return "ok";
  })()`);
  if (r !== "ok") throw new Error("고르기 실패 " + r);
  await waitFor(`document.querySelector('.ln-pickbar') && !document.querySelector('.ln-pickbar').hidden && document.querySelector('[data-lnext="px-easy"]')`, 3000, "고른 글 줄");
  await ev(`document.querySelector('[data-lnext="px-easy"]').click(), true`);
  await waitFor(`document.querySelector('dialog.px-dlg [data-pxgo]')`, 3000, "만들기 창");
  await ev(`document.querySelector('dialog.px-dlg [data-pxgo]').click(), true`);
  await waitFor(`document.querySelector('.px-new [data-pxsave]')`, 6000, "초안");
  await ev(`document.querySelector('.px-new [data-pxsave]').click(), true`);
  await waitFor(`!document.querySelector('.px-new [data-pxsave]')`, 3000, "저장");
}
const rectOf = (sel) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const r = e.getBoundingClientRect(); return { l: Math.round(r.left), w: Math.round(r.width), t: Math.round(r.top) }; })()`);
await test(8, "용어/설명 줄 · 표 · 목록을 바꿔도 그 틀 그대로(한 줄은 같은 줄 모양, 원문으로·원문 보기, 저장된 것도 자동)", async () => {
  await openCourseBook("#book/0");
  await setReply();
  await sleep(600); await injectStruct(); await sleep(300);
  ok(await ev(`!!document.getElementById("st-wrap")`), "넣은 본문이 바로 사라짐(앱이 다시 그림)");
  const base = await ev(`document.getElementById("st-wrap").innerHTML`);
  const dtL = (await rectOf(".ln-gl > div:nth-child(2) > dt")).l, ddL = (await rectOf(".ln-gl > div:nth-child(2) > dd")).l;
  // A. 용어 풀이 첫 줄 한 줄(왼쪽 용어 + 오른쪽 설명)을 통째로
  await pickBetween(".ln-gl > div:nth-child(1) > dt", ".ln-gl > div:nth-child(1) > dd");
  await waitFor(`document.querySelector('dl.ln-gl > .px-new.px-row')`, 4000, "용어 줄이 줄 모양으로 안 그려짐: " + (await ev(`document.querySelector('.ln-gl').outerHTML.slice(0, 600)`)));
  const row = await ev(`(() => { const b = document.querySelector('dl.ln-gl > .px-new'); return { tag: b.tagName, term: b.querySelector(':scope > dt.px-term') && b.querySelector(':scope > dt.px-term').textContent, def: !!b.querySelector(':scope > dd.px-def .px-bar') && !!b.querySelector(':scope > dd.px-def .px-body'), grid: getComputedStyle(b).display, cols: getComputedStyle(b).gridTemplateColumns.split(" ").length, rows: [...document.querySelectorAll('.ln-gl > div')].filter(x => x.offsetParent).length }; })()`);
  ok(row.tag === "DIV" && row.term === TERMS[0][0] && row.def && row.grid === "grid" && row.cols === 2, "한 줄 모양이 아님: " + JSON.stringify(row));
  ok(row.rows === TERMS.length, "보이는 줄 수가 다름(원문 줄이 안 숨었거나 두 번 보임): " + row.rows);
  const bt = (await rectOf(".ln-gl > .px-new > dt")).l, bd = (await rectOf(".ln-gl > .px-new > dd")).l;
  ok(bt === dtL && bd === ddL, `칸 위치가 다른 줄과 다름 dt ${bt}/${dtL} dd ${bd}/${ddL}`);
  // 원문 보기 · 바꾼 글 보기 · 단추 보존
  ok((await ev(`['pxview','pxedit','pxdel'].every(k => document.querySelector('.ln-gl > .px-new [data-' + k + ']'))`)), "원문 보기·고치기·원문으로 단추가 없음");
  await ev(`document.querySelector('.ln-gl > .px-new [data-pxview]').click(), true`); await sleep(300);
  ok((await ev(`document.querySelector('.ln-gl > .px-orig, .ln-gl .px-orig') && getComputedStyle(document.querySelector('.ln-gl > div:not(.px-new)')).display !== "none"`)), "원문 보기에서 원문 줄이 안 보임");
  const vis = (sel, t) => ev(`[...document.querySelectorAll(${JSON.stringify(sel)})].filter(x => x.offsetParent && x.textContent.trim() === ${JSON.stringify(t)}).length`);
  ok((await vis(".ln-gl dt, .ln-gl .px-term", TERMS[0][0])) === 1, "원문 보기에서 용어가 두 번 보임");
  ok((await ev(`document.querySelectorAll('.ln-gl > .px-new.px-row').length`)) === 0 && (await ev(`document.querySelectorAll('.ln-gl > div').length`)) === TERMS.length + 1 && (await ev(`!!document.querySelector('.ln-gl > .px-new [data-pxview]')`)), "원문 보기에서 전체폭 조작부가 아님");
  await ev(`document.querySelector('.ln-gl > .px-new [data-pxview]').click(), true`); await sleep(300);
  // 이미 저장된 바꾼 곳이 다시 그려진 본문에도 자동으로 같은 줄 모양으로
  await injectStruct();
  await waitFor(`document.querySelector('dl.ln-gl > .px-new.px-row')`, 4000, "다시 그린 뒤 줄 모양");
  ok((await ev(`document.querySelectorAll('.ln-gl .px-new').length`)) === 1, "다시 그린 뒤 바꾼 칸이 둘 이상");
  // B. 표 — 한 줄(두 칸) → 같은 줄 모양
  await pickBetween("#st-tb tbody tr:nth-child(1) td:nth-child(1)", "#st-tb tbody tr:nth-child(1) td:nth-child(2)");
  await waitFor(`document.querySelector('#st-tb tr.px-new.px-row')`, 4000, "표 한 줄이 줄 모양으로 안 그려짐: " + (await ev(`document.getElementById('st-tb').outerHTML.slice(0, 700)`)));
  const tr = await ev(`(() => { const b = document.querySelector('#st-tb tr.px-new'); return { par: b.parentElement.tagName, cells: b.children.length, first: b.children[0].textContent, bar: !!b.children[1].querySelector('.px-bar'), span: b.children[1].colSpan }; })()`);
  ok(tr.par === "TBODY" && tr.cells === 2 && tr.first === TERMS[0][0] && tr.bar && tr.span === 1, "표 줄 모양이 아님: " + JSON.stringify(tr));
  const c0 = (await rectOf("#st-tb tbody tr:nth-child(3) td:nth-child(1)")).l, c1 = (await rectOf("#st-tb tbody tr:nth-child(3) td:nth-child(2)")).l;
  ok((await rectOf("#st-tb tr.px-new > :nth-child(1)")).l === c0 && (await rectOf("#st-tb tr.px-new > :nth-child(2)")).l === c1, "표 칸 위치가 다른 줄과 다름");
  await ev(`document.querySelector('#st-tb tr.px-new [data-pxview]').click(), true`); await sleep(300);
  ok((await vis("#st-tb td, #st-tb th", TERMS[0][0])) === 1 && (await ev(`document.querySelectorAll('#st-tb tr.px-new.px-row').length`)) === 0, "표 원문 보기에서 용어가 두 번 보임");
  await ev(`document.querySelector('#st-tb tr.px-new [data-pxview]').click(), true`); await sleep(300);
  // 표 여러 줄(2~3줄) → 표 안에서 한 칸을 넓게(표 밖으로 안 나감)
  await pickBetween("#st-tb tbody tr:nth-child(3) td:nth-child(1)", "#st-tb tbody tr:nth-child(4) td:nth-child(2)");
  await waitFor(`document.querySelectorAll('#st-tb tr.px-new').length === 2`, 4000, "표 여러 줄 칸");
  const multi = await ev(`(() => { const b = [...document.querySelectorAll('#st-tb tr.px-new')][1]; return { par: b.parentElement.tagName, cells: b.children.length, span: b.children[0].colSpan, row: b.classList.contains('px-row'), inTable: !!b.closest('table') && !document.querySelector('#st-wrap > .px-new') }; })()`);
  ok(multi.par === "TBODY" && multi.cells === 1 && multi.span === 2 && !multi.row && multi.inTable, "표 여러 줄이 표 틀을 깸: " + JSON.stringify(multi));
  // C. 목록 항목 하나 → 목록 안 항목으로
  await pickBetween("#st-ul li:nth-child(2)", "#st-ul li:nth-child(2)");
  await waitFor(`document.querySelector('#st-ul > li.px-new')`, 4000, "목록 항목 칸");
  ok((await ev(`document.querySelectorAll('#st-ul > div').length === 0 && document.querySelectorAll('#st-ul > li').length === 4`)), "목록 안에 항목이 아닌 칸이 생김");
  // D. 용어 풀이 여러 줄 → 같은 목록 안에서 줄 전체 폭(두 칸 나누기에 안 끼임)
  await pickBetween(".ln-gl > div:nth-child(4) > dt", ".ln-gl > div:nth-child(5) > dd");
  await waitFor(`document.querySelectorAll('.ln-gl .px-new').length === 2`, 4000, "여러 줄 용어 칸");
  const wide = await ev(`(() => { const b = [...document.querySelectorAll('.ln-gl > .px-new')].find(x => !x.classList.contains('px-row')); if (!b) return null; const r = b.getBoundingClientRect(), p = document.querySelector('.ln-gl').getBoundingClientRect(); return { display: getComputedStyle(b).display, full: Math.abs(r.width - p.width) < 3 }; })()`);
  ok(wide && wide.display === "block" && wide.full, "여러 줄 칸이 전체 폭이 아님: " + JSON.stringify(wide));
  // E. 설명(dd)만 통째로 → 원래 용어(dt)는 제자리, 새 설명은 같은 줄 안 dd 로
  const outer0 = await ev(`document.querySelectorAll('.ln-gl > .px-new').length`);
  await pickBetween(".ln-gl > div:nth-child(3) > dd", ".ln-gl > div:nth-child(3) > dd");
  await waitFor(`document.querySelector('.ln-gl > div:nth-child(3) > dd.px-new')`, 4000, "설명만 고른 칸");
  const only = await ev(`(() => { const d = document.querySelector('.ln-gl > div:nth-child(3)'), dt = d.querySelector(':scope > dt'); return { dtShown: !!dt.offsetParent && dt.textContent === ${JSON.stringify(TERMS[1][0])}, news: d.querySelectorAll(':scope > dd.px-new').length, bar: !!d.querySelector(':scope > dd.px-new .px-bar'), outside: document.querySelectorAll('.ln-gl > .px-new').length, dds: [...d.querySelectorAll(':scope > dd')].filter(x => x.offsetParent).length }; })()`);
  ok(only.dtShown && only.news === 1 && only.bar && only.outside === outer0 && only.dds === 1, "설명만 고른 칸이 같은 줄 dd 안이 아님: " + JSON.stringify(only));
  // 전부 「🗑 원문으로」 → 본문이 처음 그대로
  await ev(`document.querySelectorAll('#st-wrap .px-new [data-pxdel]').forEach(b => b.click()), true`);
  await waitFor(`!document.querySelector('#st-wrap .px-new')`, 4000, "원문으로");
  ok(!(await ev(`!!document.querySelector('#st-wrap .px-new, #st-wrap .px-orig, #st-wrap .px-gone')`)), "원문으로 뒤에도 바꾼 칸이 남음");
  ok(await ev(`!!document.getElementById("st-wrap")`), "원문으로 뒤에 본문(넣은 틀)이 사라짐");
  const after = await ev(`document.getElementById("st-wrap").innerHTML`);
  ok(after === base, "원문으로 돌린 뒤 본문이 처음과 다름: " + (() => { let i = 0; while (i < base.length && base[i] === after[i]) i++; return `…${base.slice(Math.max(0, i - 40), i + 60)} ≠ ${after.slice(Math.max(0, i - 40), i + 60)}`; })());
});

P.close(); chrome.close(); server.close();
const bad = results.filter(r => !r[2].startsWith("통과"));
console.log(`\n${results.length - bad.length}/${results.length} 통과`);
process.exit(bad.length ? 1 : 0);
